import { useState, useEffect, useRef, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getScellcareLead, updateScellcareLead, listSalesExecutives, getSalesExecutive, generateScellcareLeadReport } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { createRazorpayOrder, razorpayCallback, listUserServerSettings } from "@/redux/Action/action";
import { format, startOfDay } from "date-fns";
import { CalendarIcon, Check, Phone, Upload, FileCheck, X, Eye, Loader2, Download, Clock, MapPin, Info } from "lucide-react";
import "../index.css";
import type { ScellcareLead } from "@/services/types";
import type { RootState } from "@/redux/Reducer/root-reducer";
import { uploadFile, fileUploadApi } from "@/services/api/fileUpload";
 
// Stage progression mapping
const stageOrder = [
  "Telecalling & Sales",
  "Sales Engagement",
  "Package Approval",
  "Payment",
  "Documents",
  "Paramedic Assignment",
  "Sample Collection",
  "Technical Processing",
  "Generated PDF"
];

const DOCUMENTS_STAGE_INDEX = stageOrder.indexOf("Documents");
const PARAMEDIC_ASSIGNMENT_STAGE_INDEX = stageOrder.indexOf("Paramedic Assignment");
const PACKAGE_APPROVAL_STAGE_INDEX = stageOrder.indexOf("Package Approval");

const ScellCareWorkflow = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch<AppDispatch>();
  
  // Lead data state
  const [currentLead, setCurrentLead] = useState<ScellcareLead | null>(null);
  const [isLoadingLead, setIsLoadingLead] = useState(true);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const currentStageIndex = currentLead ? stageOrder.indexOf(currentLead.status || "Telecalling & Sales") : 0;

  /** Case-insensitive stage index; aligns with completion useEffect when status is unknown. */
  const normalizedLeadStageIndex = useMemo(() => {
    if (!currentLead) return -1;
    const currentStatus = (currentLead.status || "Telecalling & Sales").trim().toLowerCase();
    const idx = stageOrder.findIndex((stage) => stage.toLowerCase() === currentStatus);
    return idx >= 0 ? idx : 0;
  }, [currentLead]);
  
  // Refs for scrolling to incomplete sections
  const telecallingRef = useRef<HTMLDivElement>(null);
  const packageRef = useRef<HTMLDivElement>(null);
  const paymentRef = useRef<HTMLDivElement>(null);
  const documentsRef = useRef<HTMLDivElement>(null);
  const paramedicRef = useRef<HTMLDivElement>(null);
  const sampleCollectionRef = useRef<HTMLDivElement>(null);
  const technicalProcessingRef = useRef<HTMLDivElement>(null);

  // General Error State
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Step completion states - Initialize to false, will be set when lead loads
  const [telecallingCompleted, setTelecallingCompleted] = useState(false);
  const [salesEngagementCompleted, setSalesEngagementCompleted] = useState(false);
  const [packageCompleted, setPackageCompleted] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [documentsCompleted, setDocumentsCompleted] = useState(false);
  const [paramedicCompleted, setParamedicCompleted] = useState(false);
  const [sampleCollectionCompleted, setSampleCollectionCompleted] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const reportGenerationLoading = useSelector((state: RootState) => state.scellcare.reportGenerating);
  const reportInfo = useSelector((state: RootState) => state.scellcare.reportInfo);
  const [reportLink, setReportLink] = useState<string | null>(null);
  // const [reportFilename, setReportFilename] = useState<string>("Client Report");
  const [showRemainingPaymentDialog, setShowRemainingPaymentDialog] = useState(false);

  const technicalEditOverrideRef = useRef(false);

  const isTechnicalViewMode = reportGenerated && !technicalEditOverrideRef.current;

  const remainingAmountValue = useMemo(() => {
    const raw = (currentLead as any)?.remaining_amount;
    const n = typeof raw === "string" ? Number(raw) : (raw as number);
    return Number.isFinite(n) ? n : 0;
  }, [currentLead]);

  const hasRemainingPaymentDue = useMemo(() => {
    const paymentType = (currentLead as any)?.payment_type;
    const paymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";

    // For Partial Payment, check the remaining_amount field
    if (paymentType === "PARTIAL_PAYMENT") {
      return remainingAmountValue > 0;
    }

    // For Pay Later, the remaining_amount field might be missing/0; check status
    if (paymentType === "PAY_LATER") {
      return paymentStatus !== "PAID";
    }

    return false;
  }, [currentLead, remainingAmountValue]);

  const handleViewReportClick = async () => {
    if (!reportLink) return;
    const paymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
    // Show remaining-payment blocking popup only for ScellCare Lead.
    // Other roles can still view the report link.
    if (isScellcareLead && (hasRemainingPaymentDue || paymentStatus !== "PAID")) {
      setShowRemainingPaymentDialog(true);
      return;
    }
    window.open(reportLink, "_blank", "noopener,noreferrer");

    // Track report download only for ScellCare Lead
    if (!isScellcareLead || !id) return;
    try {
      const payload: any = { is_client_downloaded_technical_report: true };
      await (dispatch(updateScellcareLead(id, payload)) as any);
      setCurrentLead((prev) => (prev ? ({ ...prev, ...payload } as any) : prev));
    } catch (e) {
      // Non-blocking: user already got the report
      console.error("Failed to update technical report download flag:", e);
    }
  };

  const handleDownloadAgreementClick = async () => {
    const link = (currentLead as any)?.client_agreement_pdf_link as string | undefined;
    if (!link) return;

    window.open(link, "_blank", "noopener,noreferrer");

    // Track download only for ScellCare Lead
    if (!isScellcareLead || !id) return;
    try {
      const payload: any = { is_client_downloaded_agreement_pdf: true };
      await (dispatch(updateScellcareLead(id, payload)) as any);
      setCurrentLead((prev) => (prev ? ({ ...prev, ...payload } as any) : prev));
    } catch (e) {
      // Non-blocking: user already got the file
      console.error("Failed to update agreement download flag:", e);
    }
  };

  // Get user role from localStorage
  const userRole = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser?.role;
      }
      return null;
    } catch (error) {
      console.error("Failed to parse user from storage:", error);
      return null;
    }
  }, []);

  console.log("user role", userRole);
  const currentUserId = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (!storedUser) return "";
      const parsedUser = JSON.parse(storedUser);
      const id = parsedUser?.id ?? parsedUser?.user_id ?? "";
      return id != null && String(id).trim() !== "" ? String(id) : "";
    } catch (error) {
      console.error("Failed to parse user id from storage:", error);
      return "";
    }
  }, []);

  // Check if user is SCELLCARE_LEAD
  const isScellcareLead = userRole === "SCELLCARE_LEAD";
  // Check if user is SALES_EXECUTIVE
  const isSalesExecutive = userRole === "SALES_EXECUTIVE";
  const isLeadCreatedBySalesExecutive = useMemo(() => {
    const createdByRole = String((currentLead as any)?.created_by_role || "").trim().toUpperCase();
    return createdByRole === "SALES_EXECUTIVE";
  }, [currentLead]);

  const isSalesHead = userRole === "SALES_HEAD";
  const isCounsellor = userRole === "COUNSELLOR";
  const isTerritoryManager = userRole === "TERRITORY_MANAGER";
  const canViewCompletedStages = isSalesHead || isCounsellor || isTerritoryManager;
  // Check if user is SCELLCARE_TECHNICAL
  const isScellcareTechnical = userRole === "SCELLCARE_TECHNICAL";
  // Check if user is ADMIN or MASTER
  const isAdmin = userRole === "ADMIN" || userRole === "MASTER";

  // Check if lead status is Rejected
  const isLeadRejected = useMemo(() => {
    return currentLead?.status?.toLowerCase() === "rejected";
  }, [currentLead?.status]);

  // Check if telecalling section should be shown
  const shouldShowTelecalling = useMemo(() => {
    const telecallingRequiredValue = (currentLead as any)?.tele_calling_required;
    const isDirectEnrollment = !!(currentLead as any)?.is_direct_enrollment;
    const isAllowedRole =
      userRole === "ADMIN" ||
      userRole === "TELE_CALLER" ||
      (isSalesExecutive && isLeadCreatedBySalesExecutive);
    
    // For SCELLCARE_LEAD, never show the telecalling section (they only see waiting message or rejected popup)
    if (isScellcareLead) {
      return false;
    }
    
    // For ADMIN/TELE_CALLER and eligible SALES_EXECUTIVE, show section if:
    // 1. tele_calling_required is "yes" OR "no"
    // 2. OR direct enrollment is enabled (telecalling skipped, sales engagement only)
    // 3. OR lead status is "Rejected" (to show view-only data)
    if (isAllowedRole) {
      const isRejected = currentLead?.status?.toLowerCase() === "rejected";
      return telecallingRequiredValue === "yes" || telecallingRequiredValue === "no" || isDirectEnrollment || isRejected;
    }

    return canViewCompletedStages && telecallingCompleted;
  }, [currentLead, userRole, isScellcareLead, isSalesExecutive, isLeadCreatedBySalesExecutive, canViewCompletedStages, telecallingCompleted]);

  // Check if telecalling is required (direct enrollment behaves like telecalling_required = "no")
  const telecallingRequired = (currentLead as any)?.tele_calling_required === "yes" && !(currentLead as any)?.is_direct_enrollment;
  const isDirectEnrollmentLead = !!(currentLead as any)?.is_direct_enrollment;
  const canUseDirectEnrollmentPaymentOptions =
    isDirectEnrollmentLead && (isScellcareLead || isSalesExecutive || isAdmin);

    console.log("canUseDirectEnrollmentPaymentOptions", canUseDirectEnrollmentPaymentOptions);
  const shouldShowOnlyDirectEnrollmentPaymentOptionsForRole =
    isDirectEnrollmentLead && !isScellcareLead && (isSalesExecutive || isAdmin);

    console.log("shouldShowOnlyDirectEnrollmentPaymentOptionsForRole", shouldShowOnlyDirectEnrollmentPaymentOptionsForRole);

  // Update completion states when lead loads
  useEffect(() => {
    if (currentLead) {
      const currentStatus = (currentLead.status || "Telecalling & Sales").trim().toLowerCase();
      const stageIndex = stageOrder.findIndex((stage) => stage.toLowerCase() === currentStatus);

      const effectiveStage = stageIndex >= 0 ? stageIndex : 0;

      const telecallingRequired = (currentLead as any)?.tele_calling_required === "yes" && !(currentLead as any)?.is_direct_enrollment;
      const isAllowedRole = userRole === "ADMIN" || userRole === "TELE_CALLER";
      
      // For SCELLCARE_LEAD: if status is "new" and tele_calling_required is "no", treat telecalling as completed
      // Otherwise, if status is "new" and tele_calling_required is "yes", telecalling is not completed (waiting)
      if (isScellcareLead) {
        const isNewStatus = currentStatus === "new";
        if (isNewStatus && !telecallingRequired) {
          // Status is new and telecalling not required - skip telecalling
          setTelecallingCompleted(true);
        } else if (isNewStatus && telecallingRequired) {
          // Status is new and telecalling required - waiting for telecalling
          setTelecallingCompleted(false);
        } else {
          // Status is not new - use normal logic
          setTelecallingCompleted(effectiveStage >= 1);
        }
      } else {
        // For ADMIN/TELE_CALLER: mark as completed only based on stage, not on whether telecalling is required
        // The section should be editable when tele_calling_required is "no"
        setTelecallingCompleted(effectiveStage >= 1);
      }
      // Sales Engagement is at index 1, so completed when moved past it (stage >= 2, i.e., Package Approval or later)
      setSalesEngagementCompleted(effectiveStage >= 2);
      // Package Approval is at index 2, so completed when moved past it (stage >= 3, i.e., Payment or later)
      setPackageCompleted(effectiveStage >= 3);
      // Payment is at index 3, so completed when moved past it (stage >= 4, i.e., Documents or later)
      setPaymentCompleted(effectiveStage >= 4);
      // Documents is at index 4, so completed when moved past it (stage >= 5, i.e., Paramedic Assignment or later)
      setDocumentsCompleted(effectiveStage >= 5);
      // Paramedic Assignment is at index 5, so completed when moved past it (stage >= 6, i.e., Sample Collection or later)
      setParamedicCompleted(effectiveStage >= 6);

      const sampleData = (currentLead as any)?.sample_collection;
      const hasSampleData = !!sampleData && Object.values(sampleData).some((val) => val !== undefined && val !== null && val !== "");
      // Sample Collection is at index 6, so completed when moved past it (stage >= 7, i.e., Technical Processing or later) OR if data exists
      setSampleCollectionCompleted(effectiveStage >= 7 || hasSampleData);

      const technicalProcessing = (currentLead as any)?.technical_processing || {};
      const hasTechnicalData = Object.entries(technicalProcessing).some(([key, val]) => {
        return val !== undefined && val !== null && val !== "";
      });
      const technicalReportLink = (currentLead as any)?.technical_report_link;
      const reportGeneratedFlag = currentStatus === "generated pdf" && Boolean(technicalReportLink);
      if (!technicalEditOverrideRef.current) {
        // Technical Processing is at index 7, so completed when moved past it (stage >= 8, i.e., Generated PDF or later) OR if data/report exists
        setTechnicalDataSaved(effectiveStage >= 8 || hasTechnicalData || reportGeneratedFlag);
      }
      setReportGenerated(reportGeneratedFlag);

      if (technicalProcessing?.report_link) {
        setReportLink(technicalProcessing.report_link);
      } else if ((currentLead as any)?.technical_report_link) {
        setReportLink((currentLead as any).technical_report_link);
      } else {
        setReportLink(null);
      }

    } else {
      setTelecallingCompleted(false);
      setPackageCompleted(false);
      setPaymentCompleted(false);
      setDocumentsCompleted(false);
      setParamedicCompleted(false);
      setSampleCollectionCompleted(false);
      setTechnicalDataSaved(false);
      setReportGenerated(false);
      setReportLink(null);
      technicalEditOverrideRef.current = false;
    }
  }, [currentLead, userRole]);

  useEffect(() => {
    if (reportInfo?.link) {
      setReportLink(reportInfo.link);
    } else if (!reportInfo) {
      setReportLink((currentLead as any)?.technical_report_link || null);
    }
  }, [reportInfo, currentLead]);

  useEffect(() => {
    setReportLink(null);
  }, [id]);

  // Populate form fields when lead data loads
  useEffect(() => {
    if (currentLead) {
      // Telecalling data
      setPhoneNumber(currentLead.mobile_number || "");
      setTelecallingRemarks((currentLead as any).call_remarks || "");
      setCallOutcome((currentLead as any).call_outcome || "");
      if ((currentLead as any).follow_up_date) {
        const d = new Date((currentLead as any).follow_up_date);
        if (!isNaN(d.getTime())) setFollowUpDate(d);
      }
      const assignedSalesExecutive = (currentLead as any).assigned_sales_executive;
      const createdByRole = String((currentLead as any)?.created_by_role || "").trim().toUpperCase();
      if (assignedSalesExecutive) {
        setSalesExecutive(String(assignedSalesExecutive));
      } else if (createdByRole === "SALES_EXECUTIVE" && isSalesExecutive && currentUserId) {
        setSalesExecutive(String(currentUserId));
      }
      if ((currentLead as any).appointment_date) {
        const d = new Date((currentLead as any).appointment_date);
        if (!isNaN(d.getTime())) setAppointmentDate(d);
      }
      if ((currentLead as any).appointment_time) {
        setAppointmentTime((currentLead as any).appointment_time);
      }
      if ((currentLead as any).appointment_type) {
        setAppointmentType((currentLead as any).appointment_type);
      }
      const apptAddr = (currentLead as any).appointment_address;
      if (apptAddr?.full_address) {
        setAppointmentPlace(apptAddr.full_address);
      } else if (currentLead?.address) {
        // Construct address from new structure
        const addr = currentLead.address;
        const fullAddr = `${addr.street_no || ''} ${addr.block || ''} ${addr.area || ''} ${addr.city || ''} ${addr.state || ''} ${addr.pincode || ''}`.trim();
        if (fullAddr) {
          setAppointmentPlace(fullAddr);
        }
      }

      // Prepopulate Payment Package Selection & Approval from lead
      const leadPaymentPackage = (currentLead as any).payment_package;
      if (typeof leadPaymentPackage === "string" && leadPaymentPackage) {
        setPackageType(leadPaymentPackage);
      }
      const leadRequested = (currentLead as any).package_amount_requested;
      const leadAmount = (currentLead as any).package_amount;
      if (leadRequested !== undefined && leadRequested !== null && String(leadRequested) !== "") {
        setFinalPrice(String(leadRequested));
        setPriceEdited(false);
      } else if (leadAmount !== undefined && leadAmount !== null && String(leadAmount) !== "") {
        setFinalPrice(String(leadAmount));
        setPriceEdited(false);
      }

      // Amount approval status
      const amtStatus = (currentLead as any).amount_approval_status;
      if (typeof amtStatus === "string") {
        setAmountApprovalStatus(amtStatus);
      }

      hydrateOptionalPackageChargesFromLead(currentLead);

      // Client status remarks
      const clientStatusRemarksValue = (currentLead as any)?.client_status_remarks || "";
      setClientStatusRemarks(clientStatusRemarksValue);

      // Payment data - pre-fill partialAmount and remainingAmount based on payment_status
      const paymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
      const remainingAmt = (currentLead as any)?.remaining_amount;
      const emiDetails = (currentLead as any)?.emi_payment_details || {};
      if ((currentLead as any)?.payment_type === "PAID_VIA_EMI") {
        setPaymentType("emi");
      }
      if (emiDetails.amount !== undefined && emiDetails.amount !== null) {
        setEmiAmount(String(emiDetails.amount));
      }
      if (emiDetails.loan_id) {
        setEmiLoanId(String(emiDetails.loan_id));
      }
      if (emiDetails.date) {
        setEmiDate(String(emiDetails.date).slice(0, 10));
      }
      
      // Pre-fill remainingAmount if available
      if (remainingAmt !== undefined && remainingAmt !== null && remainingAmt > 0) {
        setRemainingAmount(String(remainingAmt));
      }
      
      if (remainingAmt !== undefined && remainingAmt !== null && remainingAmt > 0) {
        setPartialAmount(String(remainingAmt));
      } else {
        setPartialAmount("10000");
      }

      // Paramedic data
      if (currentLead.paramedic_details) {
        setDeliveryDate(currentLead.paramedic_details.delivery_date ? new Date(currentLead.paramedic_details.delivery_date) : undefined );
        setHospitalName(currentLead.paramedic_details.hospital_name || (currentLead.hospital_info as any)?.name || "");
        setParamedicName(currentLead.paramedic_details.paramedic_name || "");
        setParamedicEmail(currentLead.paramedic_details.email || "");
        setContactNumber1(currentLead.paramedic_details.contact_number_1 || "");
        setContactNumber2(currentLead.paramedic_details.contact_number_2 || "");
        setSmsSent(currentLead.paramedic_details.sms_sent || false);
        setDoctorName(currentLead.paramedic_details.doctor_name || "");
        setHospitalLocation(currentLead.paramedic_details.hospital_location || "");
        setKitboxNumber(currentLead.paramedic_details.kitbox_number || "");
        setTimeOfDelivery(currentLead.paramedic_details.time_of_delivery || "");
        setObstetricianName(currentLead.paramedic_details.obstetrician_name || "");
        setSampleDispatchMethod(currentLead.paramedic_details.sample_dispatch_method || "");
        setSampleDispatchDetails(currentLead.paramedic_details.sample_dispatch_details || "");
      }

      // Sample collection data - with fallback to paramedic_details
      if (currentLead.sample_collection) {
        setDateOfDelivery(currentLead.sample_collection.date_of_delivery ? new Date(currentLead.sample_collection.date_of_delivery) : undefined);
        setTimeOfDelivery(currentLead.sample_collection.time_of_delivery || "");
        setTimeInterval(currentLead.sample_collection.time_interval || "");
        setNatureOfDelivery(currentLead.sample_collection.nature_of_delivery || "");
        setNatureOfCollection(currentLead.sample_collection.nature_of_collection || "");
        setSexOfBaby(currentLead.sample_collection.sex_of_baby || "");
        setBabyWeight(currentLead.sample_collection.baby_weight || "");
        setDeliveryHospitalName(currentLead.sample_collection.hospital_name || currentLead.paramedic_details?.hospital_name || "");
        setHospitalCity(currentLead.sample_collection.hospital_city || currentLead.paramedic_details?.hospital_location || currentLead.address?.city || "");
      } else if (currentLead.paramedic_details) {
        // Fallback to paramedic_details if sample_collection doesn't exist
        setDateOfDelivery(currentLead.paramedic_details.delivery_date ? new Date(currentLead.paramedic_details.delivery_date) : undefined);
        setTimeOfDelivery(currentLead.paramedic_details.time_of_delivery || "");
        setDeliveryHospitalName(currentLead.paramedic_details.hospital_name || "");
        setHospitalCity(currentLead.paramedic_details.hospital_location || currentLead.address?.city || "");
      }

      // Technical processing data
      setMotherName(currentLead.mother_name || "");
      setFatherName(currentLead.father_name || "");
      setSampleProcessedDate(currentLead.sample_processed_date ? new Date(currentLead.sample_processed_date) : undefined);
      setSampleReceivedDate(currentLead.sample_received_date ? new Date(currentLead.sample_received_date) : undefined);
      if (currentLead.technical_processing) {
        setCd34CellCount(currentLead.technical_processing.cd34_cell_count || "");
        setCd34Viability(currentLead.technical_processing.cd34_viability || "");
        setCryopreservationDate(currentLead.technical_processing.cryopreservation_date ? new Date(currentLead.technical_processing.cryopreservation_date) : undefined);
        setCryopreservationExpiry(currentLead.technical_processing.cryopreservation_expiry || "");
        setCryopreservationRemarks(currentLead.technical_processing.cryopreservation_remarks || "");
        setHivTest(currentLead.technical_processing.hiv_test || "");
        setHbsagTest(currentLead.technical_processing.hbsag_test || "");
        setHcvTest(currentLead.technical_processing.hcv_test || "");
        setVdrlTest(currentLead.technical_processing.vdrl_test || "");
        setCmvIgMTest(currentLead.technical_processing.cmv_igm_test || "");
        setHtlvTest(currentLead.technical_processing.htlv_test || "");
        setInterpretationRemarks(currentLead.technical_processing.interpretation_remarks || "");
        setMalariaTest(currentLead.technical_processing.malaria_test || "");
        setPreSterilityTest(currentLead.technical_processing.pre_sterility_test || "");
        setPostSterilityTest(currentLead.technical_processing.post_sterility_test || "");
        setTotalCellCount(currentLead.technical_processing.total_cell_count || "");
        setCollectedVolume(currentLead.technical_processing.collected_volume || "");
        setFinalStorageVolume(currentLead.technical_processing.final_storage_volume || "");
        // storagePlan is derived from payment package (not editable)
        // It will be set in a dedicated effect below.
        setStorageTankNo(currentLead.technical_processing.storage_tank_no || "");
        setStorageQuadrantNo(currentLead.technical_processing.storage_quadrant_no || "");
        setStorageFrameNo(currentLead.technical_processing.storage_frame_no || "");
        setStorageSlotNo(currentLead.technical_processing.storage_slot_no || "");
        // Sample reception fields
        setSampleReceivedDateTime(currentLead.technical_processing.sample_received_date_time || "");
        setReceivedBy(currentLead.technical_processing.received_by || "");
        setSourceReceivedBy(currentLead.technical_processing.source_received_by || "");
        setKitboxTemperature(currentLead.technical_processing.kitbox_temperature || "");
        setKitboxNumber(
          currentLead.technical_processing.kitbox_number ||
          currentLead.paramedic_details?.kitbox_number ||
          ""
        );
        // Contents fields
        setBloodBag(currentLead.technical_processing.blood_bag || false);
        setGelPacks(currentLead.technical_processing.gel_packs || false);
        setCordTissue(currentLead.technical_processing.cord_tissue || false);
        setMaternalBlood(currentLead.technical_processing.maternal_blood || false);
        setChecklistDulyFilled(currentLead.technical_processing.checklist_duly_filled || false);
        setSampleStatus(currentLead.technical_processing.sample_status || 'accepted');
        setEdta(!!currentLead.technical_processing.edta);
        setSerumVial(!!currentLead.technical_processing.serum_vial);
      }

      // Documents
      if (currentLead.documents) {
        setDocuments({
          aadhaarFather: { 
            uploaded: !!currentLead.documents.aadhaar_father, 
            file: null, 
            fileLink: currentLead.documents.aadhaar_father || "",
            timestamp: currentLead.documents.aadhaar_father ? "Uploaded" : "" 
          },
          aadhaarMother: { 
            uploaded: !!currentLead.documents.aadhaar_mother, 
            file: null, 
            fileLink: currentLead.documents.aadhaar_mother || "",
            timestamp: currentLead.documents.aadhaar_mother ? "Uploaded" : "" 
          },
          photo: { 
            uploaded: !!currentLead.documents.photo, 
            file: null, 
            fileLink: currentLead.documents.photo || "",
            timestamp: currentLead.documents.photo ? "Uploaded" : "" 
          },
          clientAgreement: { 
            uploaded: !!(currentLead.agreement_signatures?.mother_signature && currentLead.agreement_signatures?.father_signature),
            file: null, 
            fileLink: "",
            timestamp: (currentLead.agreement_signatures?.mother_signature && currentLead.agreement_signatures?.father_signature) ? "Signed" : ""
          },
        });
      }
    }
  }, [currentLead, currentUserId, isSalesExecutive]);

  const [technicalDataSaved, setTechnicalDataSaved] = useState(false);

  const adminStageVisibility = useMemo(() => ({
    package: isAdmin && packageCompleted,
    payment: isAdmin && paymentCompleted,
    // Admin should see Document Collection only after lead has completed documents.
    documents: isAdmin && documentsCompleted,
    paramedic: isAdmin && paramedicCompleted,
    sample: isAdmin && sampleCollectionCompleted,
    technical: isAdmin && technicalDataSaved,
    report: isAdmin && reportGenerated,
  }), [
    isAdmin,
    packageCompleted,
    paymentCompleted,
    documentsCompleted,
    paramedicCompleted,
    sampleCollectionCompleted,
    technicalDataSaved,
    reportGenerated,
  ]);

  // In Documents stage, only ScellCare Lead can edit document uploads/removals and proceed.
  const canEditDocuments = isScellcareLead && !documentsCompleted;

  const agreementFullySignedOnLead = (() => {
    if (!currentLead) return false;
    const leadData = currentLead;
    if (!leadData.agreement_date) return false;

    const client = leadData.agreement_client_party || {};
    const mother = leadData.agreement_mother_details || {};
    const father = leadData.agreement_father_details || {};
    const delivery = leadData.agreement_delivery_details || {};
    const health = leadData.agreement_health_questionnaire || {};
    const signatures = leadData.agreement_signatures || {};

    const requiredClient = ["client_full_name", "client_title", "relation_name", "relation_title", "residence", "city", "state"];
    const requiredMother = ["client_name", "surname", "expected_delivery_date", "occupation", "cell_phone_1", "email_1", "scheduled_cesarean", "multiple_births", "permanent_address"];
    const requiredFather = ["first_name", "surname", "occupation", "cell_phone", "email_1"];
    const requiredDelivery = ["hospital_name", "hospital_location", "contact_no"];
    const requiredHealth = ["feeling_healthy_today", "complications_this_pregnancy", "complications_other_pregnancy", "prior_health_issues", "maternal_medications", "donor_conception", "previous_cord_blood_attempt", "received_growth_hormones", "aware_of_cord_stem_cell", "blood_disorder", "seizures", "malaria_rabies", "blood_donor_refused", "infections_or_surgery", "hepatitis_jaundice", "hla_typed", "hiv_test", "aids_complications"];
    const requiredSignatures = ["mother_name", "mother_signature", "mother_signature_date", "father_name", "father_signature", "father_signature_date"];

    const clientComplete = requiredClient.every(field => !!client[field] && String(client[field]).trim() !== '');
    const motherComplete = requiredMother.every(field => {
      if (field === 'permanent_address') {
        const permAddr = mother[field];
        if (!permAddr || typeof permAddr !== 'object' || Object.keys(permAddr).length === 0) return false;
        return Object.values(permAddr).every((v: any) => v && String(v).trim() !== '');
      }
      return !!mother[field] && String(mother[field]).trim() !== '';
    });
    const fatherComplete = requiredFather.every(field => !!father[field] && String(father[field]).trim() !== '');
    const deliveryComplete = requiredDelivery.every(field => !!delivery[field] && String(delivery[field]).trim() !== '');
    const healthComplete = requiredHealth.every(field => !!health[field] && String(health[field]).trim() !== '');
    const signaturesComplete = requiredSignatures.every(field => !!signatures[field] && String(signatures[field]).trim() !== '');

    return clientComplete && motherComplete && fatherComplete && deliveryComplete && healthComplete && signaturesComplete;
  })();

  /** Open agreement editor: admin only after Documents stage; lead only until agreement is signed in Documents. */
  const canNavigateToAgreement =
    (isAdmin && normalizedLeadStageIndex >= PARAMEDIC_ASSIGNMENT_STAGE_INDEX) ||
    (isScellcareLead && !agreementFullySignedOnLead && canEditDocuments);

  // Fetch lead data on mount and when section changes
  useEffect(() => {
    const fetchLead = async () => {
      if (!id) {
        setLeadError("No lead ID provided");
        setIsLoadingLead(false);
        return;
      }

      try {
        setIsLoadingLead(true);
        // Use Redux to fetch and then set local state from result to preserve existing logic
        const response = await (dispatch(getScellcareLead(id)) as any);
        setCurrentLead(response.data);
        setLeadError(null);
      } catch (error: any) {
        const errorMessage = error?.message || "Failed to load lead data";
        setLeadError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setIsLoadingLead(false);
      }
    };

    fetchLead();
  }, [id, searchParams]); // Include searchParams to trigger refetch when section changes

  // Telecalling states - Initialize from lead data
  const [phoneNumber, setPhoneNumber] = useState(currentLead?.mobile_number || ""); // Store only 10 digits
  const [callOutcome, setCallOutcome] = useState("");
  const [followUpDate, setFollowUpDate] = useState<Date>();
  const [salesExecutive, setSalesExecutive] = useState("");
  const [selectedExecutiveName, setSelectedExecutiveName] = useState("");
  const [selectedExecutivePackages, setSelectedExecutivePackages] = useState<{ emerald?: number; sapphire?: number; diamond?: number } | null>(null);
  const [telecallingRemarks, setTelecallingRemarks] = useState(currentLead?.remarks || "");
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState<Date>();
  const [appointmentTime, setAppointmentTime] = useState("");
  const [appointmentPlace, setAppointmentPlace] = useState("");
  const [appointmentType, setAppointmentType] = useState("");

  // Sales Executives from Redux
  const salesExecLoading = useSelector((state: RootState) => state.salesExecutive.loading);
  const salesExecList = useSelector((state: RootState) => state.salesExecutive.list);
  const [salesExecSearch, setSalesExecSearch] = useState("");
  useEffect(() => {
    // Load all sales executives to populate dropdown
    dispatch(listSalesExecutives({ per_page: -1 } as any) as any);
  }, [dispatch]);
  // Fetch selected executive details when selection changes
  useEffect(() => {
    if (!salesExecutive) {
      setSelectedExecutiveName("");
      setSelectedExecutivePackages(null);
      return;
    }
    // Optimistic set from list for faster UI
    const fromList = salesExecList?.find((se: any) => String(se.id) === String(salesExecutive));
    if (fromList) {
      setSelectedExecutiveName(fromList.full_name || "");
      const pkg = (fromList as any).payment_packages || (fromList as any).payment__packages || null;
      if (pkg) {
        setSelectedExecutivePackages({
          emerald: typeof pkg.emerald === "number" ? pkg.emerald : Number(pkg.emerald) || undefined,
          sapphire: typeof pkg.sapphire === "number" ? pkg.sapphire : Number(pkg.sapphire) || undefined,
          diamond: typeof pkg.diamond === "number" ? pkg.diamond : Number(pkg.diamond) || undefined,
        });
      } else {
        setSelectedExecutivePackages(null);
      }
    }
    // Authoritative fetch by id
    (async () => {
      try {
        const res: any = await (dispatch(getSalesExecutive(Number(salesExecutive))) as any);
        const data = res?.data || {};
        setSelectedExecutiveName(data.full_name || "");
        const pkg2 = (data as any).payment_packages || (data as any).payment__packages || null;
        if (pkg2) {
          setSelectedExecutivePackages({
            emerald: typeof pkg2.emerald === "number" ? pkg2.emerald : Number(pkg2.emerald) || undefined,
            sapphire: typeof pkg2.sapphire === "number" ? pkg2.sapphire : Number(pkg2.sapphire) || undefined,
            diamond: typeof pkg2.diamond === "number" ? pkg2.diamond : Number(pkg2.diamond) || undefined,
          });
        }
      } catch (_e) {
        // ignore; keep optimistic name if available
      }
    })();
  }, [salesExecutive, dispatch, salesExecList]);
  // Debounced search for executives
  useEffect(() => {
    const handle = setTimeout(() => {
      const params: any = { page_no: 1, per_page: -1, is_active: true };
      if (salesExecSearch.trim()) {
        params.full_name = salesExecSearch.trim();
      }
      dispatch(listSalesExecutives(params) as any);
    }, 400);
    return () => clearTimeout(handle);
  }, [salesExecSearch, dispatch]);

  // Payment Package states - Initialize from lead data
  const [packageType, setPackageType] = useState("");
  const [finalPrice, setFinalPrice] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("pending");
  const [amountApprovalStatus, setAmountApprovalStatus] = useState<string>("");
  const [priceEdited, setPriceEdited] = useState(false);
  const [isEditingPackage, setIsEditingPackage] = useState(false);

  /** Optional package-stage charges (not mandatory). Mirrors TransVidhan online fields when ONLINE. */
  const [initialChargeMode, setInitialChargeMode] = useState<"" | "CASH" | "ONLINE">("");
  const [initialChargeAmount, setInitialChargeAmount] = useState("");
  const [initialChargeTxnId, setInitialChargeTxnId] = useState("");
  const [initialChargeDate, setInitialChargeDate] = useState("");
  const [initialChargeTime, setInitialChargeTime] = useState("");
  const [initialChargeReceiptFile, setInitialChargeReceiptFile] = useState<File | null>(null);
  const [initialChargeReceiptName, setInitialChargeReceiptName] = useState("");
  const [initialChargeReceiptLink, setInitialChargeReceiptLink] = useState("");

  const [doctorChargeMode, setDoctorChargeMode] = useState<"" | "CASH" | "ONLINE">("");
  const [doctorChargeAmount, setDoctorChargeAmount] = useState("");
  const [doctorChargeTxnId, setDoctorChargeTxnId] = useState("");
  const [doctorChargeDate, setDoctorChargeDate] = useState("");
  const [doctorChargeTime, setDoctorChargeTime] = useState("");
  const [doctorChargeReceiptFile, setDoctorChargeReceiptFile] = useState<File | null>(null);
  const [doctorChargeReceiptName, setDoctorChargeReceiptName] = useState("");
  const [doctorChargeReceiptLink, setDoctorChargeReceiptLink] = useState("");

  const packageSectionLocked =
    !isSalesExecutive ||
    packageCompleted;

  const hydrateOptionalPackageChargesFromLead = (lead: any) => {
    if (!lead) return;
    const initDetails = (lead.initial_payment_details || {}) as any;
    const initMode = (lead.initial_payment_mode ||
      initDetails.payment_mode) as "CASH" | "ONLINE" | undefined;
    if (initMode === "CASH" || initMode === "ONLINE") {
      setInitialChargeMode(initMode);
    } else {
      setInitialChargeMode("");
    }
    const initAmt =
      lead.initial_payment_amount != null
        ? lead.initial_payment_amount
        : initDetails.payment_amount;
    setInitialChargeAmount(
      initAmt !== undefined && initAmt !== null && String(initAmt) !== "" ? String(initAmt) : ""
    );
    setInitialChargeTxnId(
      lead.initial_payment_transaction_id || initDetails.payment_transaction_id || ""
    );
    const initDt =
      lead.initial_payment_transaction_datetime || initDetails.payment_transaction_datetime;
    if (initDt) {
      const d = new Date(initDt);
      if (!Number.isNaN(d.getTime())) {
        setInitialChargeDate(d.toISOString().slice(0, 10));
        setInitialChargeTime(d.toISOString().slice(11, 16));
      }
    } else {
      setInitialChargeDate("");
      setInitialChargeTime("");
    }
    setInitialChargeReceiptLink(
      lead.initial_payment_receipt_link || initDetails.payment_receipt_link || ""
    );
    setInitialChargeReceiptFile(null);
    setInitialChargeReceiptName("");

    const doctorDetails = (lead.doctor_collection_charge_payment_details || {}) as any;
    const docMode = (lead.doctor_collection_charge_mode ||
      lead.doctor_collection_payment_mode ||
      doctorDetails.payment_mode) as "CASH" | "ONLINE" | undefined;
    if (docMode === "CASH" || docMode === "ONLINE") {
      setDoctorChargeMode(docMode);
    } else {
      setDoctorChargeMode("");
    }
    const docAmt =
      lead.doctor_collection_payment_amount != null
        ? lead.doctor_collection_payment_amount
        : doctorDetails.payment_amount;
    setDoctorChargeAmount(
      docAmt !== undefined && docAmt !== null && String(docAmt) !== "" ? String(docAmt) : ""
    );
    setDoctorChargeTxnId(
      lead.doctor_collection_payment_transaction_id ||
        doctorDetails.payment_transaction_id ||
        ""
    );
    const docDt =
      lead.doctor_collection_payment_transaction_datetime ||
      doctorDetails.payment_transaction_datetime;
    if (docDt) {
      const d2 = new Date(docDt);
      if (!Number.isNaN(d2.getTime())) {
        setDoctorChargeDate(d2.toISOString().slice(0, 10));
        setDoctorChargeTime(d2.toISOString().slice(11, 16));
      }
    } else {
      setDoctorChargeDate("");
      setDoctorChargeTime("");
    }
    setDoctorChargeReceiptLink(
      lead.doctor_collection_payment_receipt_link ||
        doctorDetails.payment_receipt_link ||
        ""
    );
    setDoctorChargeReceiptFile(null);
    setDoctorChargeReceiptName("");
  };

  // Client Status states
  const [clientStatusRemarks, setClientStatusRemarks] = useState((currentLead as any)?.client_status_remarks || "");
  const [showRejectRemarks, setShowRejectRemarks] = useState(false);

  // Product Storage Plan is derived from payment package and is not editable.
  // sapphire/diamond => Life Time, else => today + 21 years (YYYY-MM-DD)
  const computeStoragePlan = (pkg?: string | null) => {
    const p = (pkg || "").toLowerCase();
    if (p === "sapphire" || p === "diamond") return "Life Time";
    const d = new Date();
    d.setFullYear(d.getFullYear() + 21);
    return format(d, "yyyy-MM-dd");
  };

  const formatDateForApi = (date?: Date) => {
    if (!date) return undefined;
    return format(date, "yyyy-MM-dd");
  };

  useEffect(() => {
    // Prefer currently selected packageType, fallback to lead payment_package
    const pkg = (packageType || (currentLead as any)?.payment_package || "") as string;
    if (!pkg) return;
    const plan = computeStoragePlan(pkg);
    setStoragePlan(plan);
    // Keep cryopreservation expiry derived from the same package rule (non-editable)
    setCryopreservationExpiry(plan);
    clearError("storagePlan");
    clearError("cryopreservationExpiry");
  }, [packageType, currentLead]);

  // Selected package amount from executive packages
  const selectedPackageAmount = useMemo(() => {
    const pkg = selectedExecutivePackages;
    if (!pkg) return undefined;
    if (packageType === "emerald") return pkg.emerald;
    if (packageType === "sapphire") return pkg.sapphire;
    if (packageType === "diamond") return pkg.diamond;
    return undefined;
  }, [selectedExecutivePackages, packageType]);

  const initialChargeDeduction = useMemo(() => {
    if (initialChargeMode !== "CASH" && initialChargeMode !== "ONLINE") return 0;
    const amt = Number(initialChargeAmount || 0);
    return Number.isFinite(amt) && amt > 0 ? amt : 0;
  }, [initialChargeMode, initialChargeAmount]);

  const doctorChargeDeduction = useMemo(() => {
    if (doctorChargeMode !== "CASH" && doctorChargeMode !== "ONLINE") return 0;
    const amt = Number(doctorChargeAmount || 0);
    return Number.isFinite(amt) && amt > 0 ? amt : 0;
  }, [doctorChargeMode, doctorChargeAmount]);

  const wouldRemainingBecomeNegative = (nextInitialAmount: string, nextDoctorAmount: string) => {
    const negotiatedBase =
      finalPrice !== ""
        ? Number(finalPrice || 0)
        : selectedPackageAmount != null
          ? Number(selectedPackageAmount)
          : 0;
    if (!Number.isFinite(negotiatedBase) || negotiatedBase < 0) return false;
    const parsedInitial =
      (initialChargeMode === "CASH" || initialChargeMode === "ONLINE")
        ? Number(nextInitialAmount || 0)
        : 0;
    const parsedDoctor =
      (doctorChargeMode === "CASH" || doctorChargeMode === "ONLINE")
        ? Number(nextDoctorAmount || 0)
        : 0;
    return negotiatedBase - parsedInitial - parsedDoctor < 0;
  };

  // Auto-compute final price (negotiated price) from selected package amount when not manually edited.
  useEffect(() => {
    if (selectedPackageAmount === undefined || selectedPackageAmount === null) {
      if (!packageCompleted) {
        setFinalPrice("");
      }
      return;
    }
    if (!priceEdited) {
      setFinalPrice(String(Number(selectedPackageAmount)));
    }
  }, [selectedPackageAmount, packageCompleted, priceEdited]);

  // Validate entered amount against selected package amount
  useEffect(() => {
    setErrors((prev) => {
      const next = { ...prev };
      if (finalPrice && selectedPackageAmount !== undefined) {
        const entered = Number(finalPrice);
        if (!Number.isNaN(entered) && entered > selectedPackageAmount) {
          next.finalPrice = "Amount cannot be greater than the package amount";
        } else {
          if (next.finalPrice === "Amount cannot be greater than the package amount") {
            next.finalPrice = "";
          }
        }
      } else {
        if (next.finalPrice === "Amount cannot be greater than the package amount") {
          next.finalPrice = "";
        }
      }
      return next;
    });
  }, [finalPrice, selectedPackageAmount]);

  // Keep deduction-based final-price error in sync (set when non-positive, clear when valid).
  useEffect(() => {
    setErrors((prev) => {
      const next = { ...prev };
      const deductionError = "Final amount cannot be 0 or less after deductions";
      const hasAnyChargeMode =
        initialChargeMode === "CASH" ||
        initialChargeMode === "ONLINE" ||
        doctorChargeMode === "CASH" ||
        doctorChargeMode === "ONLINE";

      const negotiatedBase =
        finalPrice !== ""
          ? Number(finalPrice || 0)
          : selectedPackageAmount != null
            ? Number(selectedPackageAmount)
            : 0;

      const computedAfterDeductions =
        negotiatedBase - initialChargeDeduction - doctorChargeDeduction;

      const shouldShowDeductionError =
        selectedPackageAmount !== undefined &&
        hasAnyChargeMode &&
        computedAfterDeductions < 0;

      if (shouldShowDeductionError) {
        next.finalPrice = deductionError;
      } else if (next.finalPrice === deductionError) {
        next.finalPrice = "";
      }
      return next;
    });
  }, [
    selectedPackageAmount,
    finalPrice,
    initialChargeMode,
    doctorChargeMode,
    initialChargeDeduction,
    doctorChargeDeduction,
  ]);

  // Payment Process states - Initialize from lead data
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [partialAmount, setPartialAmount] = useState("");
  const [remainingAmount, setRemainingAmount] = useState("");
  const [emiAmount, setEmiAmount] = useState("");
  const [emiLoanId, setEmiLoanId] = useState("");
  const [emiDate, setEmiDate] = useState("");
  const [paymentHistory, setPaymentHistory] = useState<Array<{date: string, mode: string, amount: string, status: string}>>([]);
  const [transactionId, setTransactionId] = useState("");
  const [paymentDate, setPaymentDate] = useState<Date>();

  // Helper: Check if all required agreement fields are filled (based on ClientAgreementForm validation)
  function isAgreementFullyFilled(lead: any): boolean {
    if (!lead) return false;
    const ag = lead;
    // Agreement Date
    if (!ag.agreement_date) return false;
    
    // Client Party Info
    const cp = ag.agreement_client_party || {};
    if (!cp.client_title || !cp.client_full_name || !cp.relation_title || !cp.relation_name || !cp.residence || !cp.city || !cp.state) return false;
    
    // Mother Info
    const m = ag.agreement_mother_details || {};
    if (!m.client_name || !m.surname || !m.expected_delivery_date || !m.occupation || !m.cell_phone_1 || !m.email_1 || !m.scheduled_cesarean || !m.multiple_births || !m.permanent_address) return false;
    
    // Father Info
    const f = ag.agreement_father_details || {};
    if (!f.first_name || !f.surname || !f.occupation || !f.cell_phone || !f.email_1) return false;
    
    // Delivery Info
    const d = ag.agreement_delivery_details || {};
    if (!d.hospital_name || !d.hospital_location || !d.contact_no) return false;
    
    // Health Questionnaire - check required fields
    const h = ag.agreement_health_questionnaire || {};
    const healthRequired = [
      'feeling_healthy_today','complications_this_pregnancy','complications_other_pregnancy','prior_health_issues','maternal_medications','donor_conception','previous_cord_blood_attempt','received_growth_hormones','aware_of_cord_stem_cell','blood_disorder','seizures','malaria_rabies','blood_donor_refused','infections_or_surgery','hepatitis_jaundice','hla_typed','hiv_test','aids_complications'
    ];
    
    for (const field of healthRequired) {
      if (!h[field]) return false;
    }
    
    // Signatures
    const s = ag.agreement_signatures || {};
    if (!s.mother_name || !s.mother_signature || !s.mother_signature_date || !s.father_name || !s.father_signature || !s.father_signature_date) return false;
    
    return true;
  }

  // Helper: Check if agreement is signed (signatures present)
  function isAgreementSigned(lead: any): boolean {
    if (!lead) return false;
    
    // Check if all required fields are filled
    if (!isAgreementFullyFilled(lead)) return false;
    
    // Check if both signatures are present (indicates agreement was signed)
    return !!(lead.agreement_signatures?.mother_signature && lead.agreement_signatures?.father_signature);
    //return false
  }

  // Document Collection states - Initialize from lead data
  const [documents, setDocuments] = useState({
    aadhaarFather: { 
      uploaded: !!currentLead?.documents?.aadhaar_father, 
      file: null as File | null, 
      fileLink: currentLead?.documents?.aadhaar_father || "",
      timestamp: "" 
    },
    aadhaarMother: { 
      uploaded: !!currentLead?.documents?.aadhaar_mother, 
      file: null as File | null, 
      fileLink: currentLead?.documents?.aadhaar_mother || "",
      timestamp: "" 
    },
    photo: { 
      uploaded: !!(currentLead?.documents?.photo), 
      file: null as File | null, 
      fileLink: currentLead?.documents?.photo || "",
      timestamp: (currentLead?.documents?.photo) ? "Uploaded" : "" 
    },
    clientAgreement: { 
      uploaded: isAgreementSigned(currentLead),
      file: null, 
      fileLink: currentLead?.client_agreement_pdf_link || "",
      timestamp: isAgreementSigned(currentLead) ? new Date().toLocaleString() : ""
    },
  });
  const [documentsLocked, setDocumentsLocked] = useState(currentStageIndex > 3);
    // Update clientAgreement uploaded status when currentLead changes
    useEffect(() => {
      setDocuments((prev) => ({
        ...prev,
        clientAgreement: {
          ...prev.clientAgreement,
          uploaded: isAgreementSigned(currentLead),
          timestamp: isAgreementSigned(currentLead) ? new Date().toLocaleString() : ""
        }
      }));
    }, [currentLead]);
  
  // Image preview modal state
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [showImagePreview, setShowImagePreview] = useState(false);

  // Paramedic Assignment states - Initialize from lead data
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(
    currentLead?.paramedic_details?.delivery_date ? new Date(currentLead.paramedic_details.delivery_date) : undefined
  );
  const [hospitalName, setHospitalName] = useState(currentLead?.paramedic_details?.hospital_name || (currentLead?.hospital_info as any)?.name || "");
  const [paramedicName, setParamedicName] = useState(currentLead?.paramedic_details?.paramedic_name || "");
  const [paramedicEmail, setParamedicEmail] = useState(currentLead?.paramedic_details?.email || "");
  const [contactNumber1, setContactNumber1] = useState(currentLead?.paramedic_details?.contact_number_1 || "");
  const [contactNumber2, setContactNumber2] = useState(currentLead?.paramedic_details?.contact_number_2 || "");
  const [smsSent, setSmsSent] = useState(currentLead?.paramedic_details?.sms_sent || false);
  const [obstetricianName, setObstetricianName] = useState(currentLead?.paramedic_details?.obstetrician_name || "");
  
  // New paramedic fields
  const [doctorName, setDoctorName] = useState(currentLead?.paramedic_details?.doctor_name || "");
  const [hospitalLocation, setHospitalLocation] = useState(currentLead?.paramedic_details?.hospital_location || "");
  const [kitboxNumber, setKitboxNumber] = useState(currentLead?.paramedic_details?.kitbox_number || "");
  const [timeOfDelivery, setTimeOfDelivery] = useState(currentLead?.paramedic_details?.time_of_delivery || "");
  const [sampleDispatchMethod, setSampleDispatchMethod] = useState(currentLead?.paramedic_details?.sample_dispatch_method || "");
  const [sampleDispatchDetails, setSampleDispatchDetails] = useState(currentLead?.paramedic_details?.sample_dispatch_details || "");

  // Sample Collection states - Initialize from lead data (fallback to paramedic_details if sample_collection not available)
  const [dateOfDelivery, setDateOfDelivery] = useState<Date | undefined>(
    currentLead?.sample_collection?.date_of_delivery 
      ? new Date(currentLead.sample_collection.date_of_delivery) 
      : currentLead?.paramedic_details?.delivery_date 
        ? new Date(currentLead.paramedic_details.delivery_date) 
        : undefined
  );
  const [sampleCollectionTimeOfDelivery, setSampleCollectionTimeOfDelivery] = useState(
    currentLead?.sample_collection?.time_of_delivery || currentLead?.paramedic_details?.time_of_delivery || ""
  );
  const [timeInterval, setTimeInterval] = useState(currentLead?.sample_collection?.time_interval || "");
  const [natureOfDelivery, setNatureOfDelivery] = useState(currentLead?.sample_collection?.nature_of_delivery || "");
  const [natureOfCollection, setNatureOfCollection] = useState(currentLead?.sample_collection?.nature_of_collection || "");
  const [sexOfBaby, setSexOfBaby] = useState(currentLead?.sample_collection?.sex_of_baby || "");
  const [babyWeight, setBabyWeight] = useState(currentLead?.sample_collection?.baby_weight || "");
  const [deliveryHospitalName, setDeliveryHospitalName] = useState(
    currentLead?.sample_collection?.hospital_name || currentLead?.paramedic_details?.hospital_name || ""
  );
  const [hospitalCity, setHospitalCity] = useState(
    currentLead?.sample_collection?.hospital_city || currentLead?.paramedic_details?.hospital_location || currentLead?.address?.city || ""
  );

  // Technical Team Processing states - Initialize from lead data
  const [motherName, setMotherName] = useState(currentLead?.mother_name || "");
  const [fatherName, setFatherName] = useState(currentLead?.father_name || "");
  const [clientUniqueId, setClientUniqueId] = useState(currentLead?.client_unique_id || `CB-${new Date().getFullYear()}-00${currentLead?.id || 'X'}`);
  const [sampleProcessedDate, setSampleProcessedDate] = useState<Date | undefined>(
    currentLead?.sample_processed_date ? new Date(currentLead.sample_processed_date) : undefined
  );
  const [sampleReceivedDate, setSampleReceivedDate] = useState<Date | undefined>(
    currentLead?.sample_received_date ? new Date(currentLead.sample_received_date) : undefined
  );
  const [cd34CellCount, setCd34CellCount] = useState(currentLead?.technical_processing?.cd34_cell_count || "");
  const [cd34Viability, setCd34Viability] = useState(currentLead?.technical_processing?.cd34_viability || "");
  const [cryopreservationDate, setCryopreservationDate] = useState<Date | undefined>(
    currentLead?.technical_processing?.cryopreservation_date ? new Date(currentLead.technical_processing.cryopreservation_date) : undefined
  );
  const [cryopreservationExpiry, setCryopreservationExpiry] = useState(currentLead?.technical_processing?.cryopreservation_expiry || "");
  const [cryopreservationRemarks, setCryopreservationRemarks] = useState(currentLead?.technical_processing?.cryopreservation_remarks || "");
  
  // Screening Tests - Initialize from lead data
  const [hivTest, setHivTest] = useState(currentLead?.technical_processing?.hiv_test || "");
  const [hbsagTest, setHbsagTest] = useState(currentLead?.technical_processing?.hbsag_test || "");
  const [hcvTest, setHcvTest] = useState(currentLead?.technical_processing?.hcv_test || "");
  const [vdrlTest, setVdrlTest] = useState(currentLead?.technical_processing?.vdrl_test || "");
  const [cmvIgMTest, setCmvIgMTest] = useState(currentLead?.technical_processing?.cmv_igm_test || "");
  const [htlvTest, setHtlvTest] = useState(currentLead?.technical_processing?.htlv_test || "");
  const [interpretationRemarks, setInterpretationRemarks] = useState(currentLead?.technical_processing?.interpretation_remarks || "");
  const [malariaTest, setMalariaTest] = useState(currentLead?.technical_processing?.malaria_test || "");
  const [preSterilityTest, setPreSterilityTest] = useState(currentLead?.technical_processing?.pre_sterility_test || "");
  const [postSterilityTest, setPostSterilityTest] = useState(currentLead?.technical_processing?.post_sterility_test || "");
  const [totalCellCount, setTotalCellCount] = useState(currentLead?.technical_processing?.total_cell_count || "");
  
  // Storage Details - Initialize from lead data
  const [collectedVolume, setCollectedVolume] = useState(currentLead?.technical_processing?.collected_volume || "");
  const [finalStorageVolume, setFinalStorageVolume] = useState(currentLead?.technical_processing?.final_storage_volume || "");
  const [storagePlan, setStoragePlan] = useState(currentLead?.technical_processing?.storage_plan || "");
  const [storageTankNo, setStorageTankNo] = useState(currentLead?.technical_processing?.storage_tank_no || "");
  const [storageQuadrantNo, setStorageQuadrantNo] = useState(currentLead?.technical_processing?.storage_quadrant_no || "");
  const [storageFrameNo, setStorageFrameNo] = useState(currentLead?.technical_processing?.storage_frame_no || "");
  const [storageSlotNo, setStorageSlotNo] = useState(currentLead?.technical_processing?.storage_slot_no || "");

  // Sample Reception fields - Initialize from lead data
  const [sampleReceivedDateTime, setSampleReceivedDateTime] = useState(currentLead?.technical_processing?.sample_received_date_time || "");
  const [receivedBy, setReceivedBy] = useState(currentLead?.technical_processing?.received_by || "");
  const [sourceReceivedBy, setSourceReceivedBy] = useState(currentLead?.technical_processing?.source_received_by || "");
  const [kitboxTemperature, setKitboxTemperature] = useState(currentLead?.technical_processing?.kitbox_temperature || "");

  // Contents fields - Initialize from lead data
  const [bloodBag, setBloodBag] = useState(currentLead?.technical_processing?.blood_bag || false);
  const [gelPacks, setGelPacks] = useState(currentLead?.technical_processing?.gel_packs || false);
  const [cordTissue, setCordTissue] = useState(currentLead?.technical_processing?.cord_tissue || false);
  const [maternalBlood, setMaternalBlood] = useState(currentLead?.technical_processing?.maternal_blood || false);
  const [checklistDulyFilled, setChecklistDulyFilled] = useState(currentLead?.technical_processing?.checklist_duly_filled || false);
  const [edta, setEdta] = useState(currentLead?.technical_processing?.edta || false);
  const [serumVial, setSerumVial] = useState(currentLead?.technical_processing?.serum_vial || false);
  const [sampleStatus, setSampleStatus] = useState<'accepted' | 'rejected'>(currentLead?.technical_processing?.sample_status || 'accepted');
  const [receivedVolume, setReceivedVolume] = useState(currentLead?.technical_processing?.received_volume || "");

  // Sync mother/father names from agreement details when available, else from currentLead
  useEffect(() => {
    if (!currentLead) return;
    const m = currentLead.agreement_mother_details;
    const motherFromAgreement =
      m && (m.client_name != null || m.surname != null)
        ? [m.client_name, m.surname].filter(Boolean).join(" ").trim() || null
        : null;
    setMotherName(motherFromAgreement ?? currentLead.mother_name ?? "");

    const f = currentLead.agreement_father_details;
    const fatherFromAgreement =
      f && (f.first_name != null || f.surname != null)
        ? [f.first_name, f.middle_name, f.surname].filter(Boolean).join(" ").trim() || null
        : null;
    setFatherName(fatherFromAgreement ?? currentLead.father_name ?? "");
  }, [currentLead]);

  // Validation functions
  const validatePhone = (phone: string) => {
    // Check if exactly 10 digits and all are numbers
    return /^\d{10}$/.test(phone);
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  // Clears a specific error
  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleCallLead = () => {
    // Navigate to in-app call flow (Voice reference)
    if (!id) return;
    navigate(`/scellcare/call/${id}`);
  };

  const handleScheduleAppointment = async () => {
    if (!appointmentDate || !appointmentTime || !appointmentPlace || !appointmentType) {
      toast.error("Please fill all appointment details");
      return;
    }
    try {
      const payload: any = {
        appointment_date: format(appointmentDate, "yyyy-MM-dd"),
        appointment_time: appointmentTime,
        appointment_type: appointmentType,
        appointment_address: {
          street_no: appointmentPlace,
        }
      };

      const existingHistory = Array.isArray((currentLead as any)?.appointment_history)
        ? [...(currentLead as any).appointment_history]
        : [];
      
      const newHistoryEntry = {
        appointment_date: payload.appointment_date,
        appointment_time: payload.appointment_time,
        appointment_type: payload.appointment_type,
        appointment_place: appointmentPlace,
        created_at: new Date().toISOString()
      };
      
      payload.appointment_history = [...existingHistory, newHistoryEntry];

      await (dispatch(updateScellcareLead(id!, payload)) as any);
      const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
      if (refreshedLead?.data) {
        setCurrentLead(refreshedLead.data);
      }
      toast.success("Appointment scheduled successfully");
      setShowScheduleModal(false);
    } catch(err: any) {
      toast.error(err?.message || "Failed to schedule appointment");
    }
  };

  const handleReceiptUpload = async (file: File, type: "initial" | "doctor") => {
    const toastId = toast.loading("Uploading receipt...");
    try {
      const url = await uploadFile(file, "documents");
      if (type === "initial") {
        setInitialChargeReceiptLink(url);
        setInitialChargeReceiptName(file.name);
        setInitialChargeReceiptFile(null);
      } else {
        setDoctorChargeReceiptLink(url);
        setDoctorChargeReceiptName(file.name);
        setDoctorChargeReceiptFile(null);
      }
      toast.success("Receipt uploaded successfully", { id: toastId });
    } catch (error: any) {
      toast.error(error?.message || "Failed to upload receipt", { id: toastId });
    }
  };

  // Razorpay integration
  const loadScript = async (src: string) => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    }) as Promise<boolean>;
  };

  const handleRazorpayPayment = async (overridePartialAmount?: number) => {
    try {
      // Check if we're in remaining payment flow
      const leadPaymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
      const leadPaymentType = (currentLead as any)?.payment_type;
      const leadRemainingNumRaw = Number((currentLead as any)?.remaining_amount);
      const remainingAmountBase =
        Number.isFinite(leadRemainingNumRaw) && leadRemainingNumRaw > 0
          ? leadRemainingNumRaw
          : Number(finalPrice || 0);
      const isRemainingPayment = 
        (leadPaymentStatus === "PARTIALLY_PAID" || leadPaymentStatus === "PAID") && 
        (leadPaymentType === "PARTIAL_PAYMENT" || leadPaymentType === "PAID_VIA_EMI") && 
        (currentLead as any)?.remaining_amount > 0;
      const isPayLaterRemainingPayment =
        !!(currentLead as any)?.is_direct_enrollment &&
        leadPaymentType === "PAY_LATER" &&
        (currentLead as any)?.remaining_amount > 0;
      
      // Use partialAmount if in remaining payment flow or if paymentType is partial
      const partialAmountToUse = overridePartialAmount ?? Number(partialAmount || 0);
      const total =
        overridePartialAmount !== undefined
          ? partialAmountToUse
          : ((isRemainingPayment || isPayLaterRemainingPayment || paymentType === "partial")
              ? partialAmountToUse
              : remainingAmountBase);

      if (paymentType === "full") {
        if (!remainingAmountBase || remainingAmountBase <= 0) {
          toast.error("No remaining amount available for full payment.");
          return;
        }
      }
      if ((isRemainingPayment || isPayLaterRemainingPayment || paymentType === "partial")) {
        if (!partialAmountToUse || partialAmountToUse <= 0) {
          toast.error("Enter a valid partial amount.");
          return;
        }
        if (partialAmountToUse > remainingAmountBase) {
          toast.error("Partial amount cannot be greater than remaining amount.");
          return;
        }
      }
      const toastId = toast.loading("Please wait...");

      // Create Razorpay order via Redux
      const orderResponse: any = await dispatch(createRazorpayOrder({
        amount: Number((total * 100)?.toPrecision(12)),
        category: "SCELLCARE",
      }) as any);

      if (orderResponse?.data?.id) {
        toast.success("Payment started");
        const isLoaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
        if (!isLoaded) {
          toast.error("Razorpay SDK failed to load. Are you online?");
          return;
        }

        let razorKey = import.meta.env.VITE_RAZORPAY_KEY as string;
        try {
          const settingsRes: any = await dispatch(listUserServerSettings({ page_no: 1, per_page: 100, setting_type: "PAYMENT_GATEWAY" }) as any);
          if (settingsRes?.data?.resp && settingsRes.data.resp.length > 0) {
            const razorpaySetting = settingsRes.data.resp.find((r: any) => r.code === "RAZOR_PAY" && r.is_active);
            if (razorpaySetting) {
              for (const section of razorpaySetting.sections || []) {
                const keyField = section.fields?.find((f: any) => f.field_key === "razor_pay_key_id");
                if (keyField && keyField.value) {
                  razorKey = keyField.value;
                  break;
                }
              }
            }
          }
        } catch (error) {
          console.error("Failed to fetch payment gateway settings, falling back to env var", error);
        }
        const options: any = {
          key: razorKey,
          amount: orderResponse.data.amount,
          currency: orderResponse.data.currency,
          name: currentLead?.mother_name || '',
          description: "Payment for your order",
          order_id: orderResponse.data.id,
          handler: async (response: any) => {
            try {
              const callbackResponse: any = await dispatch(razorpayCallback({
                payment_transaction_id: orderResponse.data.id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: orderResponse.data.id,
                razorpaySignature: response.razorpay_signature,
              }) as any);
              if (callbackResponse?.meta?.status || callbackResponse?.success) {
                toast.success("Payment Successful!", { duration: 2000 });
                try {
                  // Determine payment_type and payment_status
                  const leadPaymentType = (currentLead as any)?.payment_type;
                  const isPayLaterDirectEnrollmentFlow =
                    isDirectEnrollmentLead && leadPaymentType === "PAY_LATER";
                  const paymentTypeValue = isPayLaterDirectEnrollmentFlow
                    ? "PAY_LATER"
                    : (paymentType === "full" ? "FULL_PAYMENT" : "PARTIAL_PAYMENT");
                  
                  const updatePayload: any = {
                    // Only include payment_type if it's missing from the current lead
                    ...(!leadPaymentType ? { payment_type: paymentTypeValue } : {}),
                  };
                  const leadStatus = (currentLead as any)?.status;
                  const leadStageIndex = stageOrder.indexOf(leadStatus);
                  const documentsStageIndex = stageOrder.indexOf("Documents");
                  const canMoveToDocuments =
                    documentsStageIndex !== -1 && (leadStageIndex === -1 || leadStageIndex < documentsStageIndex);

                  if (paymentType === "full") {
                    // Full payment - set status to PAID and move to Documents
                    updatePayload.payment_status = "PAID";
                    updatePayload.remaining_amount = 0;
                    if (!isPayLaterDirectEnrollmentFlow) {
                      updatePayload.status = "Documents";
                    }
                  } else {
                    // Partial payment - calculate remaining_amount and move to Documents
                    const partialAmountValue = overridePartialAmount ?? Number(partialAmount || 0);
                    const currentRemaining = (currentLead as any)?.remaining_amount;
                    
                    // If there's already a remaining_amount, subtract from it (subsequent payment)
                    // Otherwise, subtract from finalPrice (first partial payment)
                    const baseAmount = (currentRemaining !== undefined && currentRemaining !== null && currentRemaining > 0) 
                      ? Number(currentRemaining) 
                      : remainingAmountBase;
                    
                    const newRemainingAmount = baseAmount - partialAmountValue;
                    updatePayload.remaining_amount = Math.max(0, newRemainingAmount);
                    
                    // If remaining amount becomes 0, payment is complete
                    if (updatePayload.remaining_amount === 0) {
                      updatePayload.payment_status = "PAID";
                    } else {
                      // Still has remaining amount
                      updatePayload.payment_status = "PARTIALLY_PAID";
                    }
                    // Move to Documents only if lead isn't already in later stages.
                    if (!isPayLaterDirectEnrollmentFlow && canMoveToDocuments) updatePayload.status = "Documents";
                  }

                  await (dispatch(updateScellcareLead(id!, updatePayload)) as any);
                  
                  // Set paymentCompleted and move to documents for both full and partial payments
                  setPaymentCompleted(true);
                  setCurrentLead((prev) => prev ? { ...prev, ...updatePayload } : null);
                  setRemainingAmount(String(updatePayload.remaining_amount || 0));
                  // Scroll to documents section after a short delay
                  setTimeout(() => {
                    documentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 500);
                  
                  if (updatePayload.payment_status === "PAID") {
                    toast.success("Payment completed successfully. Notification sent to Finance & Sales Head.");
                  } else {
                    toast.success("Partial payment successful. Remaining amount: ₹" + updatePayload.remaining_amount.toLocaleString("en-IN") + ". Notification sent to Finance & Sales Head.");
                  }
                } catch (updateError: any) {
                  console.error("Failed to update lead status:", updateError);
                  toast.error("Payment successful but failed to update status. Please refresh the page.");
                }
              } else {
                toast.error("Payment verification failed!", { duration: 2000 });
              }
            } catch (err) {
              console.error("Payment callback error:", err);
              toast.error("Payment verification failed!");
            }
          },
          prefill: {
            name: currentLead?.mother_name || '',
            email: currentLead?.email || '',
            contact: currentLead?.mobile_number || '',
          },
          theme: { color: "#4F46E5" },
          modal: { ondismiss: function() { toast.error("Payment cancelled"); } }
        };
        const rz = new (window as any).Razorpay(options);
        rz.open();
        toast.dismiss(toastId);
      } else {
        toast.dismiss(toastId);
        toast.error("Failed to initialize payment", { duration: 3000 });
      }
    } catch (error) {
      console.error("Error in Razorpay payment:", error);
      toast.error("Failed to initialize payment");
    }
  };

  const handlePayLater = async () => {
    try {
      if (!id) return;

      const leadStatus = (currentLead as any)?.status;
      const leadStageIndex = stageOrder.indexOf(leadStatus);
      const documentsStageIndex = stageOrder.indexOf("Documents");
      const canMoveToDocuments =
        documentsStageIndex !== -1 && (leadStageIndex === -1 || leadStageIndex < documentsStageIndex);

      const totalAmount = Number(finalPrice || 0);
      const existingPaymentType = (currentLead as any)?.payment_type;
      const updatePayload: any = {
        ...(!existingPaymentType ? { payment_type: "PAY_LATER" } : {}),
        payment_status: "NOT-PAID",
        // paid_amount: 0,
        // remaining_amount: totalAmount,
      };

      if (canMoveToDocuments) {
        updatePayload.status = "Documents";
      }

      await (dispatch(updateScellcareLead(id, updatePayload)) as any);
      setPaymentCompleted(true);
      setCurrentLead((prev) => (prev ? ({ ...prev, ...updatePayload } as any) : prev));
      setRemainingAmount(String(totalAmount));

      setTimeout(() => {
        documentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 500);

      toast.success("Moved to Documents. Payment marked as Pay Later with paid amount ₹0.");
    } catch (error: any) {
      console.error("Failed to update pay later status:", error);
      toast.error(error?.message || "Failed to proceed with Pay Later. Please try again.");
    }
  };

  const handlePaidViaEmi = async () => {
    try {
      if (!id) return;
      const newErrors: Record<string, string> = {};
      const maxEmiAmount = Number(
        (currentLead as any)?.remaining_amount ??
        (currentLead as any)?.package_amount_requested ??
        finalPrice ??
        0
      );

      if (!emiAmount || Number(emiAmount) <= 0) {
        newErrors.emiAmount = "EMI amount is required";
      } else if (Number(emiAmount) > maxEmiAmount) {
        newErrors.emiAmount = "EMI amount cannot be greater than payable amount";
      }
      if (!emiLoanId.trim()) {
        newErrors.emiLoanId = "Loan ID is required";
      }
      if (!emiDate) {
        newErrors.emiDate = "EMI date is required";
      }

      setErrors((prev) => ({ ...prev, ...newErrors }));
      if (Object.keys(newErrors).length > 0) {
        toast.error(newErrors.emiAmount || "Please fill EMI payment details");
        return;
      }

      const leadStatus = (currentLead as any)?.status;
      const leadStageIndex = stageOrder.indexOf(leadStatus);
      const documentsStageIndex = stageOrder.indexOf("Documents");
      const canMoveToDocuments =
        documentsStageIndex !== -1 && (leadStageIndex === -1 || leadStageIndex < documentsStageIndex);

      const packageAmountRequested = Number(
        (currentLead as any)?.package_amount_requested ??
        finalPrice ??
        0
      );
      const currentRemaining = (currentLead as any)?.remaining_amount;
      const baseAmount =
        currentRemaining !== undefined &&
        currentRemaining !== null &&
        Number(currentRemaining) > 0
          ? Number(currentRemaining)
          : packageAmountRequested;

      const emiAmtNum = Number(emiAmount);
      const newRemainingAmount = Math.max(0, baseAmount - emiAmtNum);

      const existingPaymentType = (currentLead as any)?.payment_type;
      const updatePayload: any = {
        ...(!existingPaymentType ? { payment_type: "PAID_VIA_EMI" } : {}),
        payment_status: newRemainingAmount === 0 ? "PAID" : "PARTIALLY_PAID",
        paid_amount: emiAmtNum,
        remaining_amount: newRemainingAmount,
        emi_payment_details: {
          amount: emiAmtNum,
          loan_id: emiLoanId.trim(),
          date: emiDate,
        },
      };

      if (canMoveToDocuments) {
        updatePayload.status = "Documents";
      }

      await (dispatch(updateScellcareLead(id, updatePayload)) as any);
      setPaymentCompleted(true);
      setCurrentLead((prev) => (prev ? ({ ...prev, ...updatePayload } as any) : prev));
      setRemainingAmount(String(newRemainingAmount));

      setTimeout(() => {
        documentsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 500);

      toast.success("EMI payment saved successfully.");
    } catch (error: any) {
      console.error("Failed to save EMI payment:", error);
      toast.error(error?.message || "Failed to save EMI payment");
    }
  };

  const handleMarkTelecallingDone = async () => {
    const newErrors: Record<string, string> = {};
    const telecallingRequiredValue = (currentLead as any)?.tele_calling_required === "yes" && !(currentLead as any)?.is_direct_enrollment;

    // Validation
    if (telecallingRequiredValue) {
      // When telecalling IS required, validate base telecalling fields
      if (!phoneNumber.trim()) {
        newErrors.phoneNumber = "Phone number is required";
      } else if (!validatePhone(phoneNumber)) {
        newErrors.phoneNumber = "Phone number must be exactly 10 digits";
      }
      if (!callOutcome) {
        newErrors.callOutcome = "Call outcome is required";
      }
      if (callOutcome === "follow-up" && !followUpDate) {
        newErrors.followUpDate = "Follow-up date is required";
      }
      if (callOutcome === "rejected" && !telecallingRemarks.trim()) {
        newErrors.telecallingRemarks = "Remarks are mandatory when Rejected is selected";
      }
      if (telecallingRemarks.length > 500) {
        newErrors.telecallingRemarks = "Remarks must be 500 characters or less";
      }

      // When telecalling is required AND outcome is interested, appointment fields become mandatory
      if (callOutcome === "interested") {
        if (!salesExecutive) {
          newErrors.salesExecutive = "Sales executive allocation is required";
        }
        if (!appointmentDate) {
          newErrors.appointmentDate = "Appointment date is required";
        }
        if (!appointmentTime) {
          newErrors.appointmentTime = "Appointment time is required";
        }
        if (!appointmentPlace.trim()) {
          newErrors.appointmentPlace = "Appointment place is required";
        }
        if (!appointmentType) {
          newErrors.appointmentType = "Appointment type is required";
        }
      }
    } else {
      // When telecalling is NOT required, only the scheduling/allocation fields are mandatory
      if (!salesExecutive) {
        newErrors.salesExecutive = "Sales executive allocation is required";
      }
      // For direct enrollment leads, schedule appointment is skipped.
      if (!isDirectEnrollmentLead) {
        if (!appointmentDate) {
          newErrors.appointmentDate = "Appointment date is required";
        }
        if (!appointmentTime) {
          newErrors.appointmentTime = "Appointment time is required";
        }
        if (!appointmentPlace.trim()) {
          newErrors.appointmentPlace = "Appointment place is required";
        }
        if (!appointmentType) {
          newErrors.appointmentType = "Appointment type is required";
        }
      }
      if (telecallingRemarks.length > 500) {
        newErrors.telecallingRemarks = "Remarks must be 500 characters or less";
      }
    }
    
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      console.log(newErrors);
      toast.error("Please fill in all required fields correctly");
      return;
    }
    
    try {
      // Build telecalling update payload (new schema)
      const payload: any = {
        call_outcome: callOutcome || undefined,
        call_remarks: telecallingRemarks || undefined,
      };

    if (telecallingRequiredValue) {
        // When telecalling is required, use callOutcome logic
        if (callOutcome === 'follow-up' && followUpDate) {
          payload.follow_up_date = format(followUpDate, "yyyy-MM-dd");
          
          // Handle follow_up_details array - always push new entry when follow-up date is updated
          const existingFollowUpDetails = Array.isArray((currentLead as any)?.follow_up_details) 
            ? [...(currentLead as any).follow_up_details] 
            : [];
          
          const newFollowUpEntry = {
            follow_up_date: format(followUpDate, "yyyy-MM-dd"),
            follow_up_updated_date: new Date().toISOString(),
            follow_up_remarks: telecallingRemarks || ""
          };
          
          // Always push new entry to the array (tracking history of follow-up updates)
          payload.follow_up_details = [...existingFollowUpDetails, newFollowUpEntry];
        }

        if (callOutcome === 'interested') {
          if (salesExecutive) {
            payload.assigned_sales_executive = Number(salesExecutive);
          }
          if (appointmentDate) {
            payload.appointment_date = format(appointmentDate, "yyyy-MM-dd");
          }
          if (appointmentTime) {
            payload.appointment_time = appointmentTime;
          }
          if (appointmentPlace) {
            payload.appointment_address = {
              full_address: appointmentPlace,
              city: currentLead?.address?.city || "",
              state: currentLead?.address?.state || "",
              postal_code: (currentLead?.address as any)?.postal_code || "",
            };
          }
          payload.status = "Sales Engagement";
          // Lead status mapping when telecalling is required and outcome is interested
          payload.lead_status = "interested";
        }
      } else {
        // When telecalling is not required, save scheduling info directly
        if (salesExecutive) {
          payload.assigned_sales_executive = Number(salesExecutive);
        }
        if (!isDirectEnrollmentLead) {
          if (appointmentDate) {
            payload.appointment_date = format(appointmentDate, "yyyy-MM-dd");
          }
          if (appointmentTime) {
            payload.appointment_time = appointmentTime;
          }
          if (appointmentType) {
            payload.appointment_type = appointmentType;
          }
          if (appointmentPlace) {
            payload.appointment_address = {
              street_no: currentLead?.address?.street_no || "",
              block: currentLead?.address?.block || "",
              area: currentLead?.address?.area || "",
              city: currentLead?.address?.city || "",
              state: currentLead?.address?.state || "",
              pincode: currentLead?.address?.pincode || "",
            };
          }
        }
        // Update status if appointment is scheduled
        if (appointmentDate || salesExecutive) {
          payload.status = "Sales Engagement";
        }

        // Lead status mapping when telecalling is NOT required
        payload.lead_status = "interested";
      }

      // If call outcome is rejected, mark overall lead status as Rejected
      if (callOutcome === "rejected") {
        payload.status = "Rejected";
        payload.lead_status = "rejected";
      }

      // Save call outcome and remarks = "Package Approval";

      // Update lead with telecalling data
      await (dispatch(updateScellcareLead(id!, payload)) as any);
       const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
      if (refreshedLead?.data) {
        setCurrentLead(refreshedLead.data);
      }
      setTelecallingCompleted(true);
      toast.success("Telecalling completed successfully. Notification sent to Executive and Sales Head.");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save telecalling data");
    }
  };

  const handleFileUpload = async (docType: keyof typeof documents, file: File) => {
    try {
      toast.info("Uploading file...");
      
      // Upload file to microservice
      const fileLink = await uploadFile(file, 'documents');
      
      // Update state
      setDocuments(prev => ({
        ...prev,
        [docType]: {
          uploaded: true,
          file: file,
          fileLink: fileLink, // Store the GCP link
          timestamp: new Date().toLocaleString()
        }
      }));
      
      // Immediately save to database using dot notation to avoid replacing entire documents object
      const docFieldMap: Record<keyof typeof documents, string> = {
        aadhaarFather: 'documents.aadhaar_father',
        aadhaarMother: 'documents.aadhaar_mother',
        photo: 'documents.photo',
        clientAgreement: 'documents.client_agreement'
      };
      
      const updatePayload = {
        [docFieldMap[docType]]: fileLink
      };
      
      await (dispatch(updateScellcareLead(id!, updatePayload)) as any);
      
      // Clear error for this specific document on upload
      clearError(docType);
      toast.success(`${file.name} uploaded and saved successfully`);
    } catch (error: any) {
      console.error("File upload failed:", error);
      toast.error(error.message || "Failed to upload file");
    }
  };

  const handleRemoveFile = async (docType: keyof typeof documents) => {
    try {
      // Update state
      setDocuments(prev => ({
        ...prev,
        [docType]: { uploaded: false, file: null, fileLink: "", timestamp: "" }
      }));
      
      // Immediately remove from database using dot notation
      const docFieldMap: Record<keyof typeof documents, string> = {
        aadhaarFather: 'documents.aadhaar_father',
        aadhaarMother: 'documents.aadhaar_mother',
        photo: 'documents.photo',
        clientAgreement: 'documents.client_agreement'
      };
      
      const updatePayload = {
        [docFieldMap[docType]]: ""
      };
      
      await (dispatch(updateScellcareLead(id!, updatePayload)) as any);
      
      toast.info("File removed");
    } catch (error: any) {
      console.error("File removal failed:", error);
      toast.error("Failed to remove file from database");
    }
  };

  const handleProceedToParamedic = async () => {
    const newErrors: Record<string, string> = {};
    let allUploaded = true;

    // Check each document
    (Object.keys(documents) as Array<keyof typeof documents>).forEach(docKey => {
        if (!documents[docKey].uploaded) {
            allUploaded = false;
            // Generate a user-friendly error message
            const docLabel = docKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
            newErrors[docKey] = `${docLabel} is required. Please upload.`;
        }
    });

    setErrors(newErrors); // Update errors state

    if (!allUploaded) {
        toast.error("Please upload all required documents");
        return;
    }
    
    try {
      // Generate PDF before proceeding to paramedic assignment
      if (!currentLead?.client_agreement_pdf_link) {
        toast.info("Generating Client Agreement PDF...");
        setIsGeneratingPDF(true); // Start loading animation
        
        try {
          const pdfResult = await fileUploadApi.generateClientAgreementPDF(id!);
          console.log("PDF generated successfully:", pdfResult);
          
          // Update the lead with the PDF link
          console.log("Updating lead with PDF link:", pdfResult.link);
          await (dispatch(updateScellcareLead(id!, { 
            client_agreement_pdf_link: pdfResult.link 
          })) as any);
          
          console.log("PDF link saved to database");
          toast.success("Client Agreement PDF generated successfully. Scroll to top to download agreement.");
          
          // Refresh current lead data to show download button immediately
          setCurrentLead(prev => ({
            ...prev,
            client_agreement_pdf_link: pdfResult.link
          }));
        } catch (pdfError: any) {
          console.error("PDF generation error:", pdfError);
          toast.error("PDF generation failed, but proceeding to paramedic assignment");
        } finally {
          setIsGeneratingPDF(false); // Stop loading animation
        }
      }

      await (dispatch(updateScellcareLead(id!, {
        status: "Paramedic Assignment",
        documents: {
          aadhaar_father: documents.aadhaarFather.fileLink || undefined,
          aadhaar_mother: documents.aadhaarMother.fileLink || undefined,
          photo: documents.photo.fileLink || undefined,
        },
      })) as any);
      
      setDocumentsCompleted(true);
      setDocumentsLocked(true);
      toast.success("Proceeding to Paramedic Assignment");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save documents");
    }
  };

  const handleRegenerateAgreement = async () => {
    if (!id) return;
    
    try {
      toast.info("Regenerating Client Agreement PDF...");
      setIsGeneratingPDF(true);
      
      const pdfResult = await fileUploadApi.generateClientAgreementPDF(id);
      console.log("PDF regenerated successfully:", pdfResult);
      
      const updatePayload = { 
        client_agreement_pdf_link: pdfResult.link,
        is_client_downloaded_agreement_pdf: false
      };
      
      await (dispatch(updateScellcareLead(id, updatePayload)) as any);
      
      toast.success("Client Agreement PDF regenerated successfully. Scroll to top to download agreement.");
      
      setCurrentLead(prev => (prev ? {
        ...prev,
        ...updatePayload
      } : prev));
    } catch (error: any) {
      console.error("PDF regeneration error:", error);
      toast.error("Failed to regenerate agreement PDF");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleProceedToSampleCollection = async () => {
    const newErrors: Record<string, string> = {};

    // Validation for paramedic assignment
    if (!deliveryDate) {
      newErrors.deliveryDate = "Delivery due date is required";
    }
    if (!paramedicName.trim()) {
      newErrors.paramedicName = "Paramedic name is required";
    }
    if (!paramedicEmail.trim()) {
      newErrors.paramedicEmail = "Paramedic email is required";
    } else if (!validateEmail(paramedicEmail)) {
      newErrors.paramedicEmail = "Enter a valid email address";
    }
    if (!contactNumber1.trim()) {
      newErrors.contactNumber1 = "Paramedic contact number is required";
    }
    if (!doctorName.trim()) {
      newErrors.doctorName = "Doctor name is required";
    }
    if (!hospitalName.trim()) {
      newErrors.hospitalName = "Hospital name is required";
    }
    if (!hospitalLocation.trim()) {
      newErrors.hospitalLocation = "Hospital location is required";
    }
    if (!kitboxNumber.trim()) {
      newErrors.kitboxNumber = "Kitbox number is required";
    }
    if (!timeOfDelivery.trim()) {
      newErrors.timeOfDelivery = "Time of delivery is required";
    }
    if (!obstetricianName.trim()) {
      newErrors.obstetricianName = "Obstetrician name is required";
    }
    if (!sampleDispatchMethod.trim()) {
      newErrors.sampleDispatchMethod = "Sample dispatch method is required";
    } else if (!validatePhone(contactNumber1)) {
      newErrors.contactNumber1 = "Contact number 1 must be exactly 10 digits";
    }
    if (contactNumber2 && !validatePhone(contactNumber2)) {
      newErrors.contactNumber2 = "Contact number 2 must be exactly 10 digits";
    }
    
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }
    
    try {
      await (dispatch(updateScellcareLead(id!, {
        status: "Sample Collection",
        paramedic_details: {
          delivery_date: formatDateForApi(deliveryDate),
          hospital_name: hospitalName,
          paramedic_name: paramedicName,
          email: paramedicEmail,
          contact_number_1: contactNumber1,
          contact_number_2: contactNumber2,
          doctor_name: doctorName,
          hospital_location: hospitalLocation,
          kitbox_number: kitboxNumber,
          time_of_delivery: timeOfDelivery,
          obstetrician_name: obstetricianName,
          sample_dispatch_method: sampleDispatchMethod,
          sample_dispatch_details: sampleDispatchDetails,
          sms_sent: true,
        },
      })) as any);
      
      setSmsSent(true);
      setParamedicCompleted(true);
      toast.success("SMS sent to Paramedic and Client. Proceeding to Sample Collection.");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save paramedic details");
    }
  };

  const handleProceedToTechnicalTeam = async () => {
    const newErrors: Record<string, string> = {};

    // Validation for sample collection
    if (!dateOfDelivery) {
      newErrors.dateOfDelivery = "Date of delivery is required";
    }
    if (!timeOfDelivery.trim()) {
      newErrors.timeOfDelivery = "Time of delivery is required";
    }
    if (!timeInterval.trim()) {
      newErrors.timeInterval = "Time interval is required";
    }
    if (!natureOfDelivery) {
      newErrors.natureOfDelivery = "Nature of delivery is required";
    }
    if (!natureOfCollection) {
      newErrors.natureOfCollection = "Nature of collection is required";
    }
    if (!sexOfBaby) {
      newErrors.sexOfBaby = "Gender of baby is required";
    }
    if (!babyWeight.trim()) {
      newErrors.babyWeight = "Baby weight is required";
    } else {
        // Additional check for the format XX.XXXX
        const weightRegex = /^\d{1,2}(\.\d{1,4})?$/;
        if (!weightRegex.test(babyWeight)) {
            newErrors.babyWeight = "Format must be XX.XXXX (e.g., 3.2500 or 10.5)";
        }
    }
    if (!deliveryHospitalName.trim()) {
      newErrors.deliveryHospitalName = "Delivery hospital name is required";
    }
    if (!hospitalCity.trim()) {
      newErrors.hospitalCity = "Hospital name & city is required";
    }
    
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }
    
    try {
      const payload: any = {
        status: "Technical Processing",
        sample_collection: {
          date_of_delivery: formatDateForApi(dateOfDelivery),
          time_of_delivery: timeOfDelivery,
          time_interval: timeInterval,
          nature_of_delivery: natureOfDelivery,
          nature_of_collection: natureOfCollection,
          sex_of_baby: sexOfBaby,
          baby_weight: babyWeight,
          hospital_name: deliveryHospitalName,
          hospital_city: hospitalCity,
        },
      };

      // Only include sample_collected_date_time when current status is "Paramedic Assignment"
      if (currentLead?.status === "Sample Collection") {
        payload.sample_collected_date_time = new Date().toISOString();
      }

      await (dispatch(updateScellcareLead(id!, payload)) as any);
      
      setSampleCollectionCompleted(true);
      toast.success("Sample collection data saved. Mail sent to Technical & Sales Head. Proceeding to Technical Team Processing.");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save sample collection data");
    }
  };

  // Handler for Baby Weight input change
  const handleBabyWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers and a single decimal point
    // Limit digits before decimal to 2, and after decimal to 4
    const regex = /^\d{0,2}(\.\d{0,4})?$/; 
    
    if (value === "" || regex.test(value)) {
        setBabyWeight(value);
        clearError("babyWeight");
    }
  };

  const handleSaveTechnicalData = async () => {
    const newErrors: Record<string, string> = {};

    // Validation for technical data
    if (!motherName.trim()) {
      newErrors.motherName = "Mother name is required";
    } else if (motherName.length > 100) {
      newErrors.motherName = "Mother name must be 100 characters or less";
    }
    if (!fatherName.trim()) {
      newErrors.fatherName = "Father name is required";
    } else if (fatherName.length > 100) {
      newErrors.fatherName = "Father name must be 100 characters or less";
    }
    if (!sampleProcessedDate) {
      newErrors.sampleProcessedDate = "Sample processed date is required";
    }
    if (!sampleReceivedDate) {
      newErrors.sampleReceivedDate = "Sample received date is required";
    }
    if (!cd34CellCount.trim()) {
      newErrors.cd34CellCount = "CD34+ cell count is required";
    }
    if (!cd34Viability.trim()) {
      newErrors.cd34Viability = "CD34+ viability is required";
    }
    if (!cryopreservationDate) {
      newErrors.cryopreservationDate = "Cryopreservation date is required";
    }
    
    // Validate cryopreservation remarks if more than 72 hours from sample_collected_date_time
    // Only check if status is "Technical Processing" and sample_collected_date_time exists
    if (currentLead?.status === "Technical Processing" && (currentLead as any)?.sample_collected_date_time && cryopreservationDate) {
      const seventyTwoHours = 72 * 60 * 60 * 1000;
      const sampleCollectedDateTime = new Date((currentLead as any).sample_collected_date_time);
      const currentTime = new Date();
      
      // Check if current time is more than 72 hours from sample_collected_date_time
      const timeDiffFromCollection = currentTime.getTime() - sampleCollectedDateTime.getTime();
      const isCurrentTimeMoreThan72Hrs = timeDiffFromCollection > seventyTwoHours;
      
      // Check if selected cryopreservation date is more than 72 hours from sample_collected_date_time
      const selectedDateStart = new Date(cryopreservationDate);
      selectedDateStart.setHours(0, 0, 0, 0);
      const collectionDateStart = new Date(sampleCollectedDateTime);
      collectionDateStart.setHours(0, 0, 0, 0);
      const dateDiff = selectedDateStart.getTime() - collectionDateStart.getTime();
      const isSelectedDateMoreThan72Hrs = dateDiff > seventyTwoHours;
      
      if ((isCurrentTimeMoreThan72Hrs || isSelectedDateMoreThan72Hrs) && !cryopreservationRemarks.trim()) {
        newErrors.cryopreservationRemarks = "Remarks are required when cryopreservation is more than 72 hours from sample collection date";
      }
    }
    
    if (!cryopreservationExpiry.trim()) {
      newErrors.cryopreservationExpiry = "Cryopreservation expiry is required";
    }
    if (!hivTest) {
      newErrors.hivTest = "HIV test result is required";
    }
    if (!hbsagTest) {
      newErrors.hbsagTest = "HBsAg test result is required";
    }
    if (!hcvTest) {
      newErrors.hcvTest = "HCV test result is required";
    }
    if (!vdrlTest) {
      newErrors.vdrlTest = "VDRL test result is required";
    }
    if (!cmvIgMTest) {
      newErrors.cmvIgMTest = "CMV IgM test result is required";
    }
    if (!htlvTest) {
      newErrors.htlvTest = "HTLV test result is required";
    }
    if (!malariaTest) {
      newErrors.malariaTest = "Malaria test result is required";
    }
    if (!preSterilityTest) {
      newErrors.preSterilityTest = "Pre sterility test result is required";
    }
    if (!postSterilityTest) {
      newErrors.postSterilityTest = "Post sterility test result is required";
    }
    if (!totalCellCount.trim()) {
      newErrors.totalCellCount = "Total cell count is required";
    }
    if (!collectedVolume.trim()) {
      newErrors.collectedVolume = "Collected volume is required";
    }
    if (!finalStorageVolume.trim()) {
      newErrors.finalStorageVolume = "Final storage volume is required";
    }
    if (!storagePlan.trim()) {
      newErrors.storagePlan = "Storage plan is required";
    }
    if (!storageTankNo.trim()) {
      newErrors.storageTankNo = "Storage tank number is required";
    }
    if (!storageQuadrantNo.trim()) {
      newErrors.storageQuadrantNo = "Storage quadrant number is required";
    }
    if (!storageFrameNo.trim()) {
      newErrors.storageFrameNo = "Storage frame number is required";
    }
    if (!storageSlotNo.trim()) {
      newErrors.storageSlotNo = "Storage slot number is required";
    }
    
    // Validation for new sample reception fields
    if (!sampleReceivedDateTime.trim()) {
      newErrors.sampleReceivedDateTime = "Sample received date and time is required";
    }
    if (!receivedBy.trim()) {
      newErrors.receivedBy = "Received by is required";
    } else if (receivedBy.length > 100) {
      newErrors.receivedBy = "Received by name must be 100 characters or less";
    }
    if (!sourceReceivedBy.trim()) {
      newErrors.sourceReceivedBy = "Source received by is required";
    } else if (sourceReceivedBy.length > 100) {
      newErrors.sourceReceivedBy = "Source received by name must be 100 characters or less";
    }
    if (!kitboxTemperature.trim()) {
      newErrors.kitboxTemperature = "Kitbox temperature is required";
    }
    if (!kitboxNumber.trim()) {
      newErrors.kitboxNumber = "Kitbox number is required";
    }
    if (!sampleStatus) {
      newErrors.sampleStatus = "Sample status (Accepted/Rejected) is required";
    }
    // Contents section mandatory
    const hasAnyContent = bloodBag || gelPacks || cordTissue || maternalBlood || checklistDulyFilled || edta || serumVial;
    if (!hasAnyContent) {
      newErrors.contents = "At least one content item must be selected";
    }
    if (!receivedVolume.trim()) {
      newErrors.receivedVolume = "Received volume is required";
    } else if (receivedVolume.length > 50) {
      newErrors.receivedVolume = "Received volume must be 50 characters or less";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }
    
    try {
      await (dispatch(updateScellcareLead(id!, {
        mother_name: motherName,
        father_name: fatherName,
        sample_processed_date: formatDateForApi(sampleProcessedDate),
        sample_received_date: formatDateForApi(sampleReceivedDate),
        technical_processing: {
          cd34_cell_count: cd34CellCount,
          cd34_viability: cd34Viability,
          cryopreservation_date: formatDateForApi(cryopreservationDate),
          cryopreservation_remarks: cryopreservationRemarks || undefined,
          cryopreservation_expiry: cryopreservationExpiry,
          hiv_test: hivTest,
          hbsag_test: hbsagTest,
          hcv_test: hcvTest,
          vdrl_test: vdrlTest,
          cmv_igm_test: cmvIgMTest,
          htlv_test: htlvTest,
          interpretation_remarks: interpretationRemarks || undefined,
          malaria_test: malariaTest,
          pre_sterility_test: preSterilityTest,
          post_sterility_test: postSterilityTest,
          total_cell_count: totalCellCount,
          collected_volume: collectedVolume,
          final_storage_volume: finalStorageVolume,
          storage_plan: storagePlan,
          storage_tank_no: storageTankNo,
          storage_quadrant_no: storageQuadrantNo,
          storage_frame_no: storageFrameNo,
          storage_slot_no: storageSlotNo,
          // Sample reception fields
          sample_received_date_time: sampleReceivedDateTime,
          received_by: receivedBy,
          source_received_by: sourceReceivedBy,
          kitbox_temperature: kitboxTemperature,
          kitbox_number: kitboxNumber || undefined,
          // Contents fields
          blood_bag: bloodBag,
          gel_packs: gelPacks,
          cord_tissue: cordTissue,
          maternal_blood: maternalBlood,
          checklist_duly_filled: checklistDulyFilled,
          edta,
          serum_vial: serumVial,
          sample_status: sampleStatus,
          received_volume: receivedVolume || undefined,
          report_generated: false,
        },
      })) as any);
      const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
      if (refreshedLead?.data) {
        setCurrentLead(refreshedLead.data);
      }
      technicalEditOverrideRef.current = false;
      setTechnicalDataSaved(true);
      setTechnicalDataSaved(true);
      toast.success("Technical data saved successfully");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save technical data");
    }
  };

  const handleGeneratePDF = async () => {
    if (!id) return;
    try {
      setReportLink(null);
      const response: any = await (dispatch(generateScellcareLeadReport(id)) as any);
      const link = response?.data?.link || response?.link;
      if (link) {
        setReportLink(link);
      }
      const updatedTechnicalProcessing = {
        ...(currentLead?.technical_processing || {}),
        report_generated: true,
        ...(link ? { report_link: link } : {}),
      };
      const updatePayload: any = {
        status: "Generated PDF",
        // technical_processing: updatedTechnicalProcessing,
      };
      if (link) {
        updatePayload.technical_report_link = link;
      }
      await (dispatch(updateScellcareLead(id!, updatePayload)) as any);
      setCurrentLead((prev) =>
        prev
          ? {
              ...prev,
              status: "Generated PDF",
              // technical_processing: updatedTechnicalProcessing,
              ...(link ? { technical_report_link: link } : {}),
            }
          : prev
      );
      technicalEditOverrideRef.current = false;
      setReportGenerated(true);
      toast.success("Report generated successfully - Sent to sales and client");
    } catch (error: any) {
      toast.error(error?.message || "Failed to generate report");
    }
  };

  /** Optional package-stage charges for BE; validates ONLINE like TransVidhan payment step. */
  const buildOptionalPackageChargePayload = async (): Promise<{ partial: Record<string, unknown>; error: string | null }> => {
    const partial: Record<string, unknown> = {};

    const validateOnline = (
      label: string,
      mode: "" | "CASH" | "ONLINE",
      amount: string,
      txn: string,
      date: string,
      time: string,
    ): string | null => {
      if (mode !== "ONLINE") return null;
      if (!txn.trim()) return `${label}: transaction ID is required for online payment.`;
      if (!date || !time) return `${label}: transaction date and time are required for online payment.`;
      const amtNum = Number(amount || 0);
      const negotiatedBase = Number(finalPrice || 0);
      if (!amount.trim() || (amtNum <= 0 && negotiatedBase > 0)) {
        return `${label}: amount is required and must be greater than 0 for online payment.`;
      }
      return null;
    };
    const validateCash = (
      label: string,
      mode: "" | "CASH" | "ONLINE",
      amount: string,
    ): string | null => {
      if (mode !== "CASH") return null;
      const amtNum = Number(amount || 0);
      const negotiatedBase = Number(finalPrice || 0);
      if (!amount.trim() || (amtNum <= 0 && negotiatedBase > 0)) {
        return `${label}: amount is required and must be greater than 0 for cash payment.`;
      }
      return null;
    };

    let err = validateOnline(
      "Initial payment",
      initialChargeMode,
      initialChargeAmount,
      initialChargeTxnId,
      initialChargeDate,
      initialChargeTime,
    );
    if (err) return { partial: {}, error: err };
    err = validateCash("Initial payment", initialChargeMode, initialChargeAmount);
    if (err) return { partial: {}, error: err };
    err = validateOnline(
      "Doctor collection charges",
      doctorChargeMode,
      doctorChargeAmount,
      doctorChargeTxnId,
      doctorChargeDate,
      doctorChargeTime,
    );
    if (err) return { partial: {}, error: err };
    err = validateCash("Doctor collection charges", doctorChargeMode, doctorChargeAmount);
    if (err) return { partial: {}, error: err };

    let initReceipt = initialChargeReceiptLink;
    if (initialChargeMode === "ONLINE" && initialChargeReceiptFile) {
      try {
        initReceipt = await uploadFile(initialChargeReceiptFile, "documents");
        setInitialChargeReceiptLink(initReceipt);
        setInitialChargeReceiptFile(null);
        setInitialChargeReceiptName("");
      } catch (e: any) {
        return { partial: {}, error: e?.message || "Failed to upload initial payment receipt" };
      }
    }

    let docReceipt = doctorChargeReceiptLink;
    if (doctorChargeMode === "ONLINE" && doctorChargeReceiptFile) {
      try {
        docReceipt = await uploadFile(doctorChargeReceiptFile, "documents");
        setDoctorChargeReceiptLink(docReceipt);
        setDoctorChargeReceiptFile(null);
        setDoctorChargeReceiptName("");
      } catch (e: any) {
        return { partial: {}, error: e?.message || "Failed to upload doctor collection receipt" };
      }
    }

    if (initialChargeMode === "CASH") {
      const paymentAmount =
        initialChargeAmount.trim() && Number(initialChargeAmount) > 0
          ? Number(initialChargeAmount)
          : undefined;
      partial.initial_payment_mode = "CASH";
      partial.initial_payment_details = {
        payment_mode: "CASH",
        ...(paymentAmount != null ? { payment_amount: paymentAmount } : {}),
      };
    } else if (initialChargeMode === "ONLINE") {
      partial.initial_payment_mode = "ONLINE";
      partial.initial_payment_details = {
        payment_mode: "ONLINE",
        payment_amount: Number(initialChargeAmount),
        payment_transaction_id: initialChargeTxnId.trim(),
        payment_transaction_datetime: `${initialChargeDate}T${initialChargeTime}:00.000Z`,
        ...(initReceipt ? { payment_receipt_link: initReceipt } : {}),
      };
    }

    if (doctorChargeMode === "CASH") {
      const paymentAmount =
        doctorChargeAmount.trim() && Number(doctorChargeAmount) > 0
          ? Number(doctorChargeAmount)
          : undefined;
      partial.doctor_collection_charge_mode = "CASH";
      partial.doctor_collection_charge_payment_details = {
        payment_mode: "CASH",
        ...(paymentAmount != null ? { payment_amount: paymentAmount } : {}),
      };
    } else if (doctorChargeMode === "ONLINE") {
      partial.doctor_collection_charge_mode = "ONLINE";
      partial.doctor_collection_charge_payment_details = {
        payment_mode: "ONLINE",
        payment_amount: Number(doctorChargeAmount),
        payment_transaction_id: doctorChargeTxnId.trim(),
        payment_transaction_datetime: `${doctorChargeDate}T${doctorChargeTime}:00.000Z`,
        ...(docReceipt ? { payment_receipt_link: docReceipt } : {}),
      };
    }

    return { partial, error: null };
  };

  const handleSendForApproval = async () => {
    if (!isSalesExecutive) {
      toast.error("Only Sales Executive can update package approval.");
      return;
    }
    const newErrors: Record<string, string> = {};

    if (!packageType) {
      newErrors.packageType = "Package type is required";
    }
    const finalPriceNum = Number(finalPrice || 0);
    if (finalPrice === "" || isNaN(finalPriceNum) || finalPriceNum < 0) {
      newErrors.finalPrice = "Valid final price is required";
    }

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    try {
      const { partial: optionalCharges, error: optErr } = await buildOptionalPackageChargePayload();
      if (optErr) {
        toast.error(optErr);
        return;
      }

      const pkgAmount = Number(selectedPackageAmount ?? 0);
      const requested = Number(finalPrice || pkgAmount);
      const approvalPayload: any = {
        payment_package: packageType,
        package_amount: pkgAmount,
        package_amount_requested: requested,
        amount_approval_status: "PENDING",
        ...optionalCharges,
      };
      await (dispatch(updateScellcareLead(id!, approvalPayload) as any) as any);
      setCurrentLead((prev) => (prev ? ({ ...prev, ...optionalCharges } as any) : prev));
      setAmountApprovalStatus("PENDING");
      setIsEditingPackage(false); // Exit edit mode when sending for approval
      toast.success("Package details sent to Sales Head for approval");
    } catch (error: any) {
      toast.error(error?.message || "Failed to send for approval");
    }
  };

  const handleApprove = async () => {
    if (!isSalesExecutive) {
      toast.error("Only Sales Executive can finalize package details.");
      return;
    }
    const newErrors: Record<string, string> = {};

    if (!packageType) {
      newErrors.packageType = "Package type is required";
    }
    const finalPriceNum = Number(finalPrice || 0);
    if (finalPrice === "" || isNaN(finalPriceNum) || finalPriceNum < 0) {
      newErrors.finalPrice = "Valid final price is required";
    } else if (selectedPackageAmount !== undefined && finalPriceNum > Number(selectedPackageAmount)) {
      newErrors.finalPrice = "Amount cannot be greater than the package amount";
    }

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }
    
    try {
      const { partial: optionalCharges, error: optErr } = await buildOptionalPackageChargePayload();
      if (optErr) {
        toast.error(optErr);
        return;
      }

      // Check if package fields are missing from current lead
      const hasPackageAmount = (currentLead as any)?.package_amount !== undefined && (currentLead as any)?.package_amount !== null;
      const hasPackageAmountRequested = (currentLead as any)?.package_amount_requested !== undefined && (currentLead as any)?.package_amount_requested !== null;
      const hasPaymentPackage = (currentLead as any)?.payment_package !== undefined && (currentLead as any)?.payment_package !== null && (currentLead as any)?.payment_package !== "";

      const negotiatedBase = finalPriceNum;
      const remainingAfterCharges = Math.max(
        0,
        negotiatedBase - initialChargeDeduction - doctorChargeDeduction
      );

      const updatePayload: any = {
        status: remainingAfterCharges === 0 ? "Documents" : "Payment",
        remaining_amount: remainingAfterCharges,
        ...optionalCharges,
      };

      if (remainingAfterCharges === 0) {
        updatePayload.payment_status = "PAID";
        updatePayload.payment_type = "EARLY_PAYMENT";
      }

      // Only include fields if they're missing from the current lead
      if (!hasPaymentPackage) {
        updatePayload.payment_package = packageType;
      }
      if (!hasPackageAmount && selectedPackageAmount !== undefined) {
        updatePayload.package_amount = Number(selectedPackageAmount);
      }
      if (!hasPackageAmountRequested) {
        updatePayload.package_amount_requested = Number(finalPrice);
      }

      await (dispatch(updateScellcareLead(id!, updatePayload)) as any);

      setCurrentLead((prev) => (prev ? ({ ...prev, ...updatePayload } as any) : prev));
      setApprovalStatus("approved");
      setAmountApprovalStatus("APPROVED");
      setPackageCompleted(true);
      setIsEditingPackage(false); // Exit edit mode when proceeding to payment
      toast.success("Package approved successfully");
    } catch (error: any) {
      toast.error(error?.message || "Failed to approve package");
    }
  };

  const handleInitiatePayment = async () => {
    const newErrors: Record<string, string> = {};

    // Validation for payment
    if (!paymentMethod) {
      newErrors.paymentMethod = "Payment method is required";
    }
    if (!paymentType) {
      newErrors.paymentType = "Payment type is required";
    }
    if (paymentType === "partial") {
      if (!partialAmount || Number(partialAmount) <= 0) {
        newErrors.partialAmount = "Valid partial amount is required";
      } else if (Number(partialAmount) >= Number(finalPrice)) {
        newErrors.partialAmount = "Partial amount must be less than the final price";
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    const newPayment = {
      date: new Date().toLocaleDateString(),
      mode: paymentMethod,
      amount: paymentType === "full" ? finalPrice : partialAmount,
      status: "Completed"
    };

    setPaymentHistory([...paymentHistory, newPayment]);
    
    try {
      if (paymentType === "full") {
        await (dispatch(updateScellcareLead(id!, {
          status: "Documents",
        })) as any);
        
        setPaymentCompleted(true);
        setTransactionId(`TXN${Date.now()}`);
        setPaymentDate(new Date());
        toast.success("Payment completed successfully. Notification sent to Finance & Sales Head.");
      } else {
        setPartialAmount(""); // Clear partial amount after submission
        toast.success("Partial payment recorded. Remaining amount pending.");
      }
    } catch (error: any) {
      toast.error(error?.message || "Failed to process payment");
    }
  };

  const handleSaveDraft = async () => {
    try {
      // Build draft payload - save current form data without validation
      const payload: any = {};
      
      // Save phone number if entered
      if (phoneNumber.trim()) {
        payload.mobile_number = phoneNumber.trim();
      }
      
      // Save call outcome if selected
      if (callOutcome) {
        payload.call_outcome = callOutcome;
      }
      
      // Save call remarks if entered
      if (telecallingRemarks.trim()) {
        payload.call_remarks = telecallingRemarks.trim();
      }
      
      // Save follow-up date if selected and call outcome is follow-up
      if (callOutcome === 'follow-up' && followUpDate) {
        payload.follow_up_date = format(followUpDate, "yyyy-MM-dd");
      }
      
      // Save sales executive if selected (for interested leads)
      if (callOutcome === 'interested' && salesExecutive) {
        payload.assigned_sales_executive = Number(salesExecutive);
      }
      
      // Save appointment details if entered (for interested leads, except direct enrollment)
      if (callOutcome === 'interested' && !isDirectEnrollmentLead) {
        if (appointmentDate) {
          payload.appointment_date = format(appointmentDate, "yyyy-MM-dd");
        }
        if (appointmentTime) {
          payload.appointment_time = appointmentTime;
        }
        if (appointmentType) {
          payload.appointment_type = appointmentType;
        }
        if (appointmentPlace) {
          payload.appointment_address = {
            street_no: currentLead?.address?.street_no || "",
            block: currentLead?.address?.block || "",
            area: currentLead?.address?.area || "",
            city: currentLead?.address?.city || "",
            state: currentLead?.address?.state || "",
            pincode: currentLead?.address?.pincode || "",
          };
        }
      }
      
      // Only update if there's data to save
      if (Object.keys(payload).length > 0) {
        await (dispatch(updateScellcareLead(id!, payload)) as any);
        const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
        if (refreshedLead?.data) {
          setCurrentLead(refreshedLead.data);
        }
        toast.success("Draft saved successfully");
      } else {
        toast.info("No data to save");
      }
    } catch (error: any) {
      toast.error(error?.message || "Failed to save draft");
    }
  };

  // Helper function to scroll to section based on status
  const scrollToSectionByStatus = (status: string) => {
    const statusToRefMap: Record<string, React.RefObject<HTMLDivElement>> = {
      "new": telecallingRef,
      "Telecalling & Sales": telecallingRef,
      "Package Approval": packageRef,
      "Payment": paymentRef,
      "Documents": documentsRef,
      "Paramedic Assignment": paramedicRef,
      "Sample Collection": sampleCollectionRef,
      "Technical Processing": technicalProcessingRef,
      "Generated PDF": technicalProcessingRef,
    };

    const targetRef = statusToRefMap[status];
    if (targetRef?.current) {
      // Scroll immediately and also with a delay to ensure rendering is complete
      setTimeout(() => {
        targetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        // Try again after a longer delay to ensure it worked
        setTimeout(() => {
          targetRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
        }, 500);
      }, 100);
    }
  };

  // Scroll to section based on URL param or current status
  useEffect(() => {
    if (!isLoadingLead && currentLead) {
      // Check if there's a section parameter in URL
      const sectionParam = searchParams.get('section');
      
      if (sectionParam) {
        // Scroll to specified section from URL
        console.log('Scrolling to section from URL:', sectionParam);
        scrollToSectionByStatus(sectionParam);
      } else if (currentLead.status) {
        // Scroll to current status section
        console.log('Scrolling to current status:', currentLead.status);
        scrollToSectionByStatus(currentLead.status);
      } else {
        // Fallback: scroll to first incomplete section
        const scrollToFirstIncomplete = () => {
          if (!telecallingCompleted && telecallingRef.current) {
            telecallingRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!packageCompleted && packageRef.current) {
            packageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!paymentCompleted && paymentRef.current) {
            paymentRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!documentsCompleted && documentsRef.current) {
            documentsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!paramedicCompleted && paramedicRef.current) {
            paramedicRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!sampleCollectionCompleted && sampleCollectionRef.current) {
            sampleCollectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (!reportGenerated && technicalProcessingRef.current) {
            technicalProcessingRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };
        setTimeout(scrollToFirstIncomplete, 300);
      }
    }
  }, [isLoadingLead, currentLead?.status, searchParams]); // Run when lead loads or params change

  // Show loading state while fetching lead data
  if (isLoadingLead) {
    return (
      <div className="container mx-auto p-3 sm:p-4 md:p-6 flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-4 border-primary"></div>
          <p className="text-lg text-muted-foreground">Loading lead data...</p>
        </div>
      </div>
    );
  }

  // Show error state if lead failed to load
  if (leadError) {
    return (
      <div className="container mx-auto p-3 sm:p-4 md:p-6 flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-foreground">Failed to Load Lead</h2>
          <p className="text-muted-foreground">{leadError}</p>
          <Button onClick={() => navigate("/scellcare")} variant="outline">
            Back to Lead List
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
      <Dialog open={showRemainingPaymentDialog} onOpenChange={setShowRemainingPaymentDialog}>
        <DialogContent className="w-[95vw] max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Payment Pending</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-muted-foreground">
              Complete the remaining payment amount to view the report.
            </p>
            <p className="text-xs sm:text-sm font-semibold">
              Remaining Amount: ₹{Math.max(0, Math.round(remainingAmountValue)).toLocaleString("en-IN")}
            </p>
            <div className="flex flex-col xs:flex-row gap-2 justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs sm:text-sm"
                onClick={() => {
                  setShowRemainingPaymentDialog(false);
                  paymentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                Go to Payment
              </Button>
              <Button size="sm" className="text-xs sm:text-sm" onClick={() => setShowRemainingPaymentDialog(false)}>OK</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Sticky Header */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b pb-3 mb-4 -mx-3 sm:-mx-4 md:-mx-6 px-3 sm:px-4 md:px-6">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">ScellCare Lead Workflow</h1>
                {currentLead?.client_agreement_pdf_link &&
                  (!isScellcareLead || !(currentLead as any)?.is_client_downloaded_agreement_pdf) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadAgreementClick}
                    className="gap-1 bg-green-600 text-white hover:bg-green-700 text-xs sm:text-sm shrink-0"
                  >
                    <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span className="hidden xs:inline">Download</span> Agreement
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 xs:grid-cols-2 md:flex md:flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
                <span className="text-muted-foreground truncate"><strong>Mother:</strong> {currentLead?.mother_name}</span>
                <span className="text-muted-foreground truncate"><strong>Email:</strong> {currentLead?.email || "N/A"}</span>
                <span className="text-muted-foreground"><strong>Mobile:</strong> {currentLead?.mobile_number || "N/A"}</span>
                <span className="text-muted-foreground truncate"><strong>Client ID:</strong> {currentLead?.client_unique_id}</span>
              </div>
            </div>
            <div className="flex flex-row sm:flex-col md:flex-row gap-2 w-full sm:w-auto">
              {reportLink &&
                (!isScellcareLead || !(currentLead as any)?.is_client_downloaded_technical_report) && (
                <Button
                  variant="secondary"
                  onClick={handleViewReportClick}
                  className="flex-1 sm:flex-none sm:w-full md:w-auto text-xs sm:text-sm"
                  size="sm"
                >
                  View Report
                </Button>
              )}
              <Button 
                variant="outline" 
                onClick={() => navigate("/scellcare")} 
                className="flex-1 sm:flex-none sm:w-full md:w-auto text-xs sm:text-sm"
                size="sm"
              >
                Back to List
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Show client status message when client_status is accepted or rejected */}
      {isSalesExecutive && 
       telecallingCompleted && 
       (currentLead as any)?.assigned_sales_executive &&
       ((currentLead as any)?.client_status === "accepted" || (currentLead as any)?.client_status === "rejected") && (
        <Card className={`mb-6 ${
          (currentLead as any)?.client_status === "accepted"
            ? "border-green-300 bg-green-50 dark:bg-green-950/20"
            : "border-red-300 bg-red-50 dark:bg-red-950/20"
        }`}>
          <CardContent className="p-4 md:p-6">
            <div className={`flex items-center gap-3 ${
              (currentLead as any)?.client_status === "accepted"
                ? "text-green-800 dark:text-green-300"
                : "text-red-800 dark:text-red-300"
            }`}>
              {(currentLead as any)?.client_status === "accepted" ? (
                <>
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
                    <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-semibold">
                      Client Status: Accepted
                    </p>
                    <p className="text-xs sm:text-sm text-green-700 dark:text-green-400 mt-1">
                      The client has been approved and can proceed with the service.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
                    <X className="h-6 w-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-base sm:text-lg font-semibold">
                      Client Status: Rejected
                    </p>
                    <p className="text-xs sm:text-sm text-red-700 dark:text-red-400 mt-1">
                      The client has been rejected and will not proceed with the service.
                    </p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Cards for SALES_EXECUTIVE - Show only after telecalling is completed and client is accepted */}
      {false && isSalesExecutive && currentLead && telecallingCompleted && (currentLead as any)?.client_status === "accepted" && (!packageCompleted || !paymentCompleted || !documentsCompleted) && (
        <div className="mb-6">
          <Card className="border-2 max-w-2xl mx-auto">
            <CardContent className="p-6 text-center space-y-4">
              <div className="flex justify-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  (!packageCompleted || !paymentCompleted || !documentsCompleted) 
                    ? "bg-yellow-100 dark:bg-yellow-900/30" 
                    : "bg-green-100 dark:bg-green-900/30"
                }`}>
                  {(!packageCompleted || !paymentCompleted || !documentsCompleted) ? (
                    <Clock className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
                  ) : (
                    <Check className="h-8 w-8 text-green-600 dark:text-green-400" />
                  )}
                </div>
              </div>
              <div>
                {!packageCompleted ? (
                  <>
                    <h3 className="text-lg font-bold text-foreground mb-2">
                      Package Approval Pending
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Package approval, payment, and document collection are currently pending. Please wait for these steps to be completed.
                    </p>
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Package Approval</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Payment</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Documents</span>
                      </div>
                    </div>
                  </>
                ) : !paymentCompleted ? (
                  <>
                    <h3 className="text-lg font-bold text-foreground mb-2">
                      Payment Pending
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Payment and document collection are currently pending. Please wait for these steps to be completed.
                    </p>
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Package Approval (Completed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Payment</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Documents</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-bold text-foreground mb-2">
                      Documents Pending
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Document collection is currently pending. Please wait for the documents to be completed.
                    </p>
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Package Approval (Completed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Payment (Completed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Documents</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <Button 
                variant="outline" 
                onClick={() => navigate("/scellcare")}
                className="w-full mt-4"
              >
                Back to List
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Rejected Status Card for SCELLCARE_LEAD and SALES_EXECUTIVE */}
      {((isScellcareLead || isSalesExecutive) && isLeadRejected) && (
        <div className="mb-6">
          <Card className="border-2 border-red-200 max-w-2xl mx-auto">
            <CardContent className="p-6 text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full flex items-center justify-center bg-red-100 dark:bg-red-900/30">
                  <X className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2">
                  Lead Rejected
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  This lead has been rejected.
                </p>
                {(() => {
                  const clientStatusRemarks = (currentLead as any)?.client_status_remarks;
                  const callRemarks = (currentLead as any)?.call_remarks;
                  const remarksToShow = clientStatusRemarks || callRemarks;
                  
                  if (!remarksToShow) return null;
                  
                  return (
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      <div className="flex items-start gap-2">
                        <span className="text-sm font-semibold text-foreground">Remarks:</span>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {remarksToShow}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
              {/* <Button 
                variant="outline" 
                onClick={() => navigate("/scellcare")}
                className="w-full mt-4"
              >
                Back to List
              </Button> */}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Telecalling Section - Show for ADMIN/TELE_CALLER and SALES_EXECUTIVE when lead was created by SALES_EXECUTIVE */}
      {shouldShowTelecalling && (
      <Card ref={telecallingRef} className={
        isLeadRejected 
          ? "border-red-200 bg-red-50/30 dark:bg-red-950/10" 
          : telecallingCompleted 
            ? "border-green-200 bg-green-50/30 dark:bg-green-950/10" 
            : ""
      }>
        <CardHeader>
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2">
              {telecallingRequired ? "Telecalling & Sales Engagement" : "Sales Engagement"}
              {isLeadRejected ? (
                <>
                  <X className="w-5 h-5 text-red-500" />
                  <span className="text-xs font-normal text-red-600 dark:text-red-400 ml-auto">(Rejected - View Only)</span>
                </>
              ) : telecallingCompleted && (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-xs font-normal text-green-600 dark:text-green-400 ml-auto">(Completed - View Only)</span>
                </>
              )}
            </CardTitle>
            {isLeadRejected && (currentLead as any)?.client_status_remarks && (
              <div className="mt-2 p-3 rounded-md bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-800">
                <p className="text-xs font-semibold text-red-700 dark:text-red-300 mb-1">Rejection Remarks:</p>
                <p className="text-xs text-red-600 dark:text-red-400 whitespace-pre-wrap">
                  {(currentLead as any).client_status_remarks}
                </p>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
          {/* Section 1: Cold Calling Data Insertion - Only show if telecalling is required */}
          {telecallingRequired && (
          <div className="space-y-3 md:space-y-4">
            <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Cold Calling Data Insertion</h3>
            
            {/* Phone Number with Call Button */}
            <div className="space-y-2">
              <Label className="font-semibold text-sm sm:text-base">Phone Number <span className="text-red-500">*</span></Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-9">
                      +91
                    </span>
                    <Input
                      value={currentLead?.mobile_number || ""}
                      readOnly
                      disabled
                      placeholder="9876543210"
                      className="flex-1 h-9 rounded-l-none bg-muted cursor-not-allowed"
                    />
                  </div>
                  {errors.phoneNumber && (
                    <p className="text-sm text-red-500 mt-1">{errors.phoneNumber}</p>
                  )}
                </div>
                <Button 
                  onClick={handleCallLead}
                  disabled={telecallingCompleted || isLeadRejected}
                  size="sm"
                  className="gap-2 w-full sm:w-auto h-9"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Lead</span>
                </Button>
              </div>
            </div>

            {/* Source of Data removed as per requirement */}

            <div className="space-y-2">
              <Label className="font-semibold text-sm sm:text-base">Call Outcome <span className="text-red-500">*</span></Label>
              <RadioGroup 
                value={callOutcome} 
                onValueChange={(value) => {
                  setCallOutcome(value);
                  clearError("callOutcome");
                }} 
                disabled={telecallingCompleted || isLeadRejected}
                className={errors.callOutcome ? "rounded-lg border border-red-500 p-2" : ""}
              >
                <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                  <RadioGroupItem value="interested" id="interested" />
                  <Label htmlFor="interested" className="cursor-pointer flex-1 text-sm sm:text-base">Interested</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                  <RadioGroupItem value="rejected" id="rejected" />
                  <Label htmlFor="rejected" className="cursor-pointer flex-1 text-sm sm:text-base">Rejected</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                  <RadioGroupItem value="follow-up" id="follow-up" />
                  <Label htmlFor="follow-up" className="cursor-pointer flex-1 text-sm sm:text-base">Follow-up</Label>
                </div>
              </RadioGroup>
              {errors.callOutcome && (
                <p className="text-sm text-red-500 mt-1">{errors.callOutcome}</p>
              )}
            </div>
          </div>
          )}

          {/* Follow-up History - Show if follow_up_details exists (show first, recent first) */}
          {Array.isArray((currentLead as any)?.follow_up_details) && (currentLead as any)?.follow_up_details?.length > 0 && (
            <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
              <h3 className="text-lg font-semibold border-b pb-2 text-primary">Follow-up History</h3>
              <div 
                className={`space-y-3 ${(currentLead as any).follow_up_details.length > 2 ? 'max-h-[400px] overflow-y-auto pr-2' : ''}`}
              >
                {[...(currentLead as any).follow_up_details].reverse().map((followUp: any, index: number) => {
                  const originalIndex = (currentLead as any).follow_up_details.length - 1 - index;
                  return (
                    <Card key={originalIndex} className="bg-background">
                      <CardContent className="pt-4 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">Entry #{originalIndex + 1}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {followUp.follow_up_updated_date && (
                              <span>
                                Updated: {format(new Date(followUp.follow_up_updated_date), "PPP 'at' p")}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          {followUp.follow_up_date && (
                            <div className="flex items-center gap-2">
                              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">Follow-up Date:</span>
                              <span className="text-sm">{format(new Date(followUp.follow_up_date), "PPP")}</span>
                            </div>
                          )}
                          {followUp.follow_up_remarks && (
                            <div className="mt-2 pt-2 border-t">
                              <p className="text-xs font-semibold text-muted-foreground mb-1">Remarks:</p>
                              <p className="text-sm text-foreground whitespace-pre-wrap">{followUp.follow_up_remarks}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}


          {/* Section 2: Received Client Data Follow-up */}
          {callOutcome === "follow-up" && (
            <div className="space-y-4 p-4 bg-accent/20 rounded-lg border">
              <h3 className="text-lg font-semibold border-b pb-2 text-primary">Follow-up Details</h3>
              <div className="space-y-2">
                <Label className="font-semibold">Follow-up Date <span className="text-red-500">*</span></Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className={`w-full justify-start h-9 ${errors.followUpDate ? "border-red-500" : ""}`} 
                        disabled={telecallingCompleted}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {followUpDate ? format(followUpDate, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar 
                        mode="single" 
                        selected={followUpDate} 
                        onSelect={(date) => {
                          setFollowUpDate(date);
                          clearError("followUpDate");
                        }} 
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0)) || telecallingCompleted || isLeadRejected
                        }
                        initialFocus 
                        className="pointer-events-auto" 
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.followUpDate && (
                    <p className="text-sm text-red-500 mt-1">{errors.followUpDate}</p>
                  )}
              </div>
            </div>
          )}

          {/* Section 3: Scheduling and Allocation (show when interested OR when telecalling is not required) */}
          {(callOutcome === "interested" || !telecallingRequired) && (
          <div className="space-y-4">
            <h3 className="text-sm sm:text-base md:text-lg font-semibold border-b pb-2 text-primary">
              {isDirectEnrollmentLead
                ? "Redirection/Allocation to the respective Sales Executive"
                : "Scheduling the appointment of client and redirection/Allocation to the respective Sales Executive"}
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-2">
                <Label className="font-semibold">Allocate to Sales Executive <span className="text-red-500">*</span></Label>
                <Select 
                  value={salesExecutive} 
                  onValueChange={(value) => {
                    setSalesExecutive(value);
                    // Best-effort immediate name update from current list
                    const se = salesExecList?.find((x: any) => String(x.id) === String(value));
                    setSelectedExecutiveName(se?.full_name || "");
                    clearError("salesExecutive");
                  }} 
                  disabled={
                    telecallingCompleted ||
                    isLeadRejected ||
                    (isLeadCreatedBySalesExecutive && isSalesExecutive)
                  }
                >
                  <SelectTrigger className={`h-9 ${errors.salesExecutive ? "border-red-500" : ""}`}>
                    <SelectValue placeholder="Select executive" />
                  </SelectTrigger>
                  <SelectContent>
                    <div className="p-2 sticky top-0 bg-white">
                      <Input
                        placeholder="Search executive name..."
                        value={salesExecSearch}
                        onChange={(e) => setSalesExecSearch(e.target.value)}
                        className="h-8"
                      />
                    </div>
                    {salesExecLoading && (
                      <SelectItem value="loading" disabled>Loading...</SelectItem>
                    )}
                    {!salesExecLoading && salesExecList?.length === 0 && (
                      <SelectItem value="none" disabled>No executives found</SelectItem>
                    )}
                    {!salesExecLoading && salesExecList?.map((se: any) => (
                      <SelectItem key={se.id} value={String(se.id)}>
                        {se.full_name || `Executive #${se.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.salesExecutive && (
                  <p className="text-sm text-red-500 mt-1">{errors.salesExecutive}</p>
                )}
              </div>

              {!isDirectEnrollmentLead && (
                <div className="flex items-end">
                  {!telecallingCompleted ? (
                    <Button onClick={() => setShowScheduleModal(true)} disabled={isLeadRejected} size="sm" className="w-full h-9">
                      Schedule Appointment
                    </Button>
                  ) : (
                    (isAdmin || isSalesExecutive || userRole === "TELE_CALLER") && (
                      <Button onClick={() => setShowScheduleModal(true)} disabled={isLeadRejected} variant="outline" size="sm" className="w-full h-9">
                        Reschedule Appointment
                      </Button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
          )}

          {/* Section 4: Allocated To Executive Name, Place, Date and Time */}
          {(callOutcome === "interested" || !telecallingRequired) && appointmentDate && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 text-primary">Allocated To Executive Name, Place, Date and Time</h3>
              <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Executive Name:</span>
                    <span>{selectedExecutiveName || salesExecutive}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Place:</span>
                    <span>{appointmentPlace}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Date:</span>
                    <span>{format(appointmentDate, "PPP")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Time:</span>
                    <span>{appointmentTime}</span>
                  </div>

                  {/* Appointment History (Compact) */}
                  {Array.isArray((currentLead as any)?.appointment_history) && (currentLead as any)?.appointment_history?.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-primary/20">
                      <p className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5" />
                        Appointment History
                      </p>
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                        {[...(currentLead as any).appointment_history].reverse().map((appointment: any, idx: number) => (
                          <div key={idx} className="text-[11px] sm:text-xs bg-white/50 dark:bg-black/20 p-2 rounded border border-primary/10">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-0.5">
                              <div className="flex gap-1.5 flex-wrap">
                                <span className="font-semibold text-primary shrink-0">Schedule:</span>
                                <span className="text-muted-foreground">{format(new Date(appointment.appointment_date), "MMM d, yyyy")} at {appointment.appointment_time}</span>
                              </div>
                              <div className="flex gap-1.5 flex-wrap md:justify-end">
                                <span className="font-semibold text-primary shrink-0">Created:</span>
                                <span className="text-muted-foreground">
                                  {appointment.created_at ? format(new Date(appointment.created_at), "MMM d, yyyy 'at' p") : "N/A"}
                                </span>
                              </div>
                              <div className="flex gap-1.5 flex-wrap">
                                <span className="font-semibold text-primary shrink-0">Type:</span>
                                <span className="text-muted-foreground capitalize">{appointment.appointment_type?.replace('-', ' ')}</span>
                              </div>
                              <div className="flex gap-1.5 flex-wrap md:justify-end">
                                <span className="font-semibold text-primary shrink-0">Place:</span>
                                <span className="text-muted-foreground truncate max-w-[150px]">{appointment.appointment_place}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          <div className="space-y-2">
            <Label className="font-semibold">Remarks{callOutcome === 'rejected' && <span className="text-red-500"> *</span>}</Label>
            <Textarea
              value={telecallingRemarks}
              onChange={(e) => {
                setTelecallingRemarks(e.target.value);
                clearError("telecallingRemarks");
              }}
              disabled={telecallingCompleted || isLeadRejected}
              rows={4}
              maxLength={500}
              placeholder="Enter any additional remarks..."
              className={errors.telecallingRemarks ? "border-red-500" : ""}
            />
            {errors.telecallingRemarks ? (
              <p className="text-sm text-red-500 mt-1">{errors.telecallingRemarks}</p>
            ) : (
              <p className="text-xs text-muted-foreground">{telecallingRemarks.length}/500 characters</p>
            )}
          </div>

          {/* Hide action buttons when lead is rejected */}
          {!isLeadRejected && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={handleSaveDraft} disabled={telecallingCompleted} size="sm" className="w-full sm:w-auto">
                Save Draft
              </Button>
              <Button onClick={handleMarkTelecallingDone} disabled={telecallingCompleted} size="sm" className="flex-1">
                Save
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Client Status Card for SALES_EXECUTIVE - Show after telecalling is completed, only if client_status is not accepted */}
      {isSalesExecutive && 
       telecallingCompleted && 
       (currentLead as any)?.assigned_sales_executive &&
       (currentLead as any)?.client_status !== "accepted" && (
        <Card className="border-blue-200 bg-blue-50/30 dark:bg-blue-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Client Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Client Status Decision
                </p>
                <p className="text-sm text-muted-foreground">
                  Please select the client status. This will update the lead record and determine the next steps in the workflow.
                </p>
                <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <p>• <strong>Accepted:</strong> Client has been approved and can proceed with the service</p>
                  <p>• <strong>Rejected:</strong> Client does not meet the requirements or has declined the service</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={async () => {
                    try {
                      await (dispatch(updateScellcareLead(id!, {
                        client_status: "accepted",
                        status: "Package Approval"
                      })) as any);
                      setCurrentLead((prev) => prev ? ({ ...prev, client_status: "accepted", status: "Package Approval" } as any) : prev);
                      setShowRejectRemarks(false);
                      setClientStatusRemarks("");
                      toast.success("Client status updated to Accepted");
                    } catch (error: any) {
                      toast.error(error?.message || "Failed to update client status");
                    }
                  }}
                  variant={(currentLead as any)?.client_status === "accepted" ? "default" : "outline"}
                  className={`flex-1 ${
                    (currentLead as any)?.client_status === "accepted" 
                      ? "bg-green-600 hover:bg-green-700 text-white" 
                      : ""
                  }`}
                  disabled={(currentLead as any)?.client_status === "accepted"}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Accepted
                </Button>
                <Button
                  onClick={() => {
                    if ((currentLead as any)?.client_status === "rejected") {
                      return;
                    }
                    setShowRejectRemarks(true);
                  }}
                  variant={(currentLead as any)?.client_status === "rejected" ? "default" : "outline"}
                  className={`flex-1 ${
                    (currentLead as any)?.client_status === "rejected" 
                      ? "bg-red-600 hover:bg-red-700 text-white" 
                      : ""
                  }`}
                  disabled={(currentLead as any)?.client_status === "rejected"}
                >
                  <X className="w-4 h-4 mr-2" />
                  Rejected
                </Button>
              </div>
              
              {/* Remarks field for rejection */}
              {showRejectRemarks && (currentLead as any)?.client_status !== "rejected" && (
                <div className="space-y-2 mt-4 p-4 border border-red-200 rounded-lg bg-red-50/30 dark:bg-red-950/10">
                  <Label className="font-semibold text-sm">
                    Remarks for Rejection <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    value={clientStatusRemarks}
                    onChange={(e) => {
                      setClientStatusRemarks(e.target.value);
                      clearError("clientStatusRemarks");
                    }}
                    placeholder="Please provide remarks for rejecting this client..."
                    rows={4}
                    maxLength={500}
                    className={errors.clientStatusRemarks ? "border-red-500" : ""}
                  />
                  {errors.clientStatusRemarks && (
                    <p className="text-sm text-red-500 mt-1">{errors.clientStatusRemarks}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{clientStatusRemarks.length}/500 characters</p>
                  <div className="flex flex-col sm:flex-row gap-2 mt-3">
                    <Button
                      onClick={async () => {
                        const newErrors: Record<string, string> = {};
                        if (!clientStatusRemarks.trim()) {
                          newErrors.clientStatusRemarks = "Remarks are required when rejecting a client";
                          setErrors(newErrors);
                          toast.error("Please provide remarks for rejection");
                          return;
                        }
                        if (clientStatusRemarks.length > 500) {
                          newErrors.clientStatusRemarks = "Remarks must be 500 characters or less";
                          setErrors(newErrors);
                          toast.error("Remarks must be 500 characters or less");
                          return;
                        }
                        
                        try {
                          await (dispatch(updateScellcareLead(id!, {
                            client_status: "rejected",
                            status: "Rejected",
                            client_status_remarks: clientStatusRemarks.trim()
                          })) as any);
                          setCurrentLead((prev) => prev ? ({ ...prev, client_status: "rejected", status: "Rejected", client_status_remarks: clientStatusRemarks.trim() } as any) : prev);
                          setShowRejectRemarks(false);
                          toast.success("Client status updated to Rejected");
                        } catch (error: any) {
                          toast.error(error?.message || "Failed to update client status");
                        }
                      }}
                      variant="destructive"
                      className="flex-1"
                      size="sm"
                    >
                      Confirm Rejection
                    </Button>
                    <Button
                      onClick={() => {
                        setShowRejectRemarks(false);
                        setClientStatusRemarks((currentLead as any)?.client_status_remarks || "");
                        clearError("clientStatusRemarks");
                      }}
                      variant="outline"
                      className="flex-1"
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {(currentLead as any)?.client_status && (
                <div className="mt-4 p-3 rounded-md bg-muted">
                  <p className="text-sm font-medium">
                    Current Status: <span className="capitalize">{(currentLead as any).client_status}</span>
                  </p>
                  {(currentLead as any)?.client_status === "rejected" && (currentLead as any)?.client_status_remarks && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs font-semibold text-foreground mb-1">Rejection Remarks:</p>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                        {(currentLead as any).client_status_remarks}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* For SCELLCARE_LEAD: Show waiting message if status is "new" and tele_calling_required is "yes" or "no" */}
      {isScellcareLead && currentLead?.status === "new" && ((currentLead as any)?.tele_calling_required === "yes" || (currentLead as any)?.tele_calling_required === "no") && (
        <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {((currentLead as any)?.tele_calling_required === "no" || (currentLead as any)?.is_direct_enrollment) 
                ? "Waiting for Sales Engagement" 
                : "Waiting for Telecalling & Sales Engagement"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-3 text-yellow-800 dark:text-yellow-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm sm:text-base">
                {((currentLead as any)?.tele_calling_required === "no")
                  ? "This lead is waiting for the Sales Engagement step to be completed by an Admin or Tele Caller."
                  : "This lead is waiting for the Telecalling & Sales Engagement step to be completed by an Admin or Tele Caller."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* For SCELLCARE_LEAD: Show waiting message if status is "Sales Engagement" */}
      {isScellcareLead && currentLead?.status === "Sales Engagement" && (
        <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Waiting for Sales Engagement
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-3 text-yellow-800 dark:text-yellow-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm sm:text-base">
                Sales executive will update the client status. Please wait for the status update.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* For SCELLCARE_LEAD: package is handled by SALES_EXECUTIVE */}
      {isScellcareLead && currentLead?.status === "Package Approval" && (
        <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Waiting for Package Setup
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-3 text-yellow-800 dark:text-yellow-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm sm:text-base">
                Sales Executive is setting up the payment package. You can view it here once it is finalized.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* For SALES_EXECUTIVE: Show waiting message if status is "new" and telecalling is not completed */}
      {isSalesExecutive && currentLead?.status === "new" && !telecallingCompleted && !isLeadCreatedBySalesExecutive && (
        <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {((currentLead as any)?.tele_calling_required === "no") 
                ? "Waiting for Sales Engagement" 
                : "Waiting for Telecalling & Sales Engagement"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-3 text-yellow-800 dark:text-yellow-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm sm:text-base">
                {((currentLead as any)?.tele_calling_required === "no")
                  ? "This lead is waiting for the Sales Engagement step to be completed by an Admin or Tele Caller."
                  : "This lead is waiting for the Telecalling & Sales Engagement step to be completed by an Admin or Tele Caller."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* For SALES_HEAD / COUNSELLOR / TERRITORY_MANAGER: Show waiting message if status is "new" or "Telecalling & Sales" */}
      {canViewCompletedStages && (currentLead?.status === "new" || currentLead?.status === "Telecalling & Sales") && (
        <Card className="border-yellow-200 bg-yellow-50/30 dark:bg-yellow-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {((currentLead as any)?.tele_calling_required === "no" || (currentLead as any)?.is_direct_enrollment)
                ? "Waiting for Sales Engagement"
                : "Waiting for Telecalling & Sales Engagement"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-3 text-yellow-800 dark:text-yellow-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm sm:text-base">
                {((currentLead as any)?.tele_calling_required === "no" || (currentLead as any)?.is_direct_enrollment)
                  ? "This lead is waiting for the Sales Engagement step to be completed by an Admin or Tele Caller."
                  : "This lead is waiting for the Telecalling & Sales Engagement step to be completed by an Admin or Tele Caller."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Package Selection & Approval
         - Editable only for SALES_EXECUTIVE
         - Read-only for SCELLCARE_LEAD once package step is completed
      */}
      {(() => {
        if (currentLead?.status === "Sales Engagement") {
          return false;
        }
        if (isSalesExecutive) {
          return telecallingCompleted && (currentLead as any)?.client_status === "accepted";
        }
        if (isScellcareLead) {
          const currentStatus = String(currentLead?.status || "").trim().toLowerCase();
          return currentStatus !== "package approval" && packageCompleted;
        }
        if (isAdmin) {
          return adminStageVisibility.package;
        }
        if (canViewCompletedStages) {
          return packageCompleted;
        }
        return false;
      })() && (
        <Card ref={packageRef} className={packageCompleted ? "border-green-200 bg-green-50/30 dark:bg-green-950/10" : ""}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Payment Package Selection & Approval
                {packageCompleted && (
                  <>
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="text-xs font-normal text-green-600 dark:text-green-400">(Completed - View Only)</span>
                  </>
                )}
              </CardTitle>
              {isSalesExecutive && (
                <div className="flex items-center gap-2">
                  {String(amountApprovalStatus).toUpperCase() === "APPROVED" && 
                   !isEditingPackage && 
                   !packageCompleted &&
                   currentLead?.status === "Package Approval" && (
                    <Button
                      onClick={() => setIsEditingPackage(true)}
                      variant="outline"
                      size="sm"
                      className="h-8"
                    >
                      Edit
                    </Button>
                  )}
                  {isEditingPackage && (
                    <Button
                      onClick={() => {
                        setIsEditingPackage(false);
                        // Reset to original values from lead
                        const leadPaymentPackage = (currentLead as any)?.payment_package;
                        if (leadPaymentPackage) {
                          setPackageType(leadPaymentPackage);
                        }
                        const leadRequested = (currentLead as any)?.package_amount_requested;
                        const leadAmount = (currentLead as any)?.package_amount;
                        if (leadRequested !== undefined && leadRequested !== null && String(leadRequested) !== "") {
                          setFinalPrice(String(leadRequested));
                        } else if (leadAmount !== undefined && leadAmount !== null && String(leadAmount) !== "") {
                          setFinalPrice(String(leadAmount));
                        }
                        setPriceEdited(false);
                        hydrateOptionalPackageChargesFromLead(currentLead);
                      }}
                      variant="outline"
                      size="sm"
                      className="h-8"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
            <div className="space-y-3 md:space-y-4">
              <Label className="font-semibold text-base sm:text-lg">Payment Package Type <span className="text-red-500">*</span></Label>
              {packageCompleted && !isEditingPackage ? (
                <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Selected Payment Package</p>
                  <p className="font-medium text-sm">
                    {packageType === "emerald" && "💎 Emerald"}
                    {packageType === "sapphire" && "💠 Sapphire"}
                    {packageType === "diamond" && "💎 Diamond"}
                    {(() => {
                      const amt =
                        packageType === "emerald"
                          ? selectedExecutivePackages?.emerald
                          : packageType === "sapphire"
                            ? selectedExecutivePackages?.sapphire
                            : selectedExecutivePackages?.diamond;
                      return amt !== undefined
                        ? ` — ₹${Number(amt).toLocaleString("en-IN")}`
                        : "";
                    })()}
                  </p>
                </div>
              ) : (
                <RadioGroup 
                  value={packageType} 
                  onValueChange={(value) => {
                    setPackageType(value);
                    setPriceEdited(false);
                    clearError("packageType");
                  }} 
                  disabled={
                    !isSalesExecutive ||
                    packageCompleted
                  }
                  className={errors.packageType ? "rounded-lg border border-red-500 p-2" : ""}
                >
                  <>
                    <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border-2 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-colors">
                      <RadioGroupItem value="emerald" id="emerald" />
                      <Label htmlFor="emerald" className="cursor-pointer flex-1 font-medium text-sm">
                        💎 Emerald
                        {selectedExecutivePackages?.emerald !== undefined
                          ? ` — ₹${Number(selectedExecutivePackages.emerald).toLocaleString("en-IN")}`
                          : ""}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border-2 border-blue-500/30 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-colors">
                      <RadioGroupItem value="sapphire" id="sapphire" />
                      <Label htmlFor="sapphire" className="cursor-pointer flex-1 font-medium text-sm">
                        💠 Sapphire
                        {selectedExecutivePackages?.sapphire !== undefined
                          ? ` — ₹${Number(selectedExecutivePackages.sapphire).toLocaleString("en-IN")}`
                          : ""}
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 sm:p-3 rounded-lg border-2 border-purple-500/30 hover:bg-purple-50 dark:hover:bg-purple-950/20 transition-colors">
                      <RadioGroupItem value="diamond" id="diamond" />
                      <Label htmlFor="diamond" className="cursor-pointer flex-1 font-medium text-sm">
                        💎 Diamond
                        {selectedExecutivePackages?.diamond !== undefined
                          ? ` — ₹${Number(selectedExecutivePackages.diamond).toLocaleString("en-IN")}`
                          : ""}
                      </Label>
                    </div>
                  </>
                </RadioGroup>
              )}
              {errors.packageType && (
                <p className="text-sm text-red-500 mt-1">{errors.packageType}</p>
              )}
            </div>

            <div className="space-y-6 border-t pt-4 md:pt-6">
              {/* Selected package amount (negotiable) */}
              <div className="space-y-2">
                <Label className="font-semibold text-sm sm:text-base">Selected Package Amount <span className="text-red-500">*</span></Label>
                <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      type="number"
                      value={
                        normalizedLeadStageIndex > PACKAGE_APPROVAL_STAGE_INDEX &&
                        (currentLead as any)?.package_amount_requested !== undefined &&
                        (currentLead as any)?.package_amount_requested !== null
                          ? String((currentLead as any)?.package_amount_requested)
                          : finalPrice
                      }
                      onChange={(e) => {
                        const value = e.target.value;
                        setPriceEdited(true);
                        if (value === "") {
                          setFinalPrice("");
                          clearError("finalPrice");
                          return;
                        }
                        const digitsOnly = value.replace(/\D/g, "");
                        const trimmed = digitsOnly.slice(0, 10);
                        setFinalPrice(trimmed);
                        clearError("finalPrice");
                      }}
                      inputMode="numeric"
                      pattern="\d*"
                      disabled={
                        !isSalesExecutive ||
                        packageCompleted
                      }
                      placeholder="Enter selected package amount"
                      className={`pl-8 h-9 text-sm sm:text-base ${errors.finalPrice ? "border-red-500" : ""}`}
                    />
                  </div>
                  {(() => {
                    const upperAmtStatus = String(amountApprovalStatus || "").toUpperCase();
                    const hasAmtStatus = upperAmtStatus !== "";
                    const isRejected = upperAmtStatus === "REJECTED";
                    const isApproved = upperAmtStatus === "APPROVED";
                    const allowEditFlow = isApproved && isEditingPackage;
                    const finalPriceNum = Number(finalPrice || 0);
                    const packageAmountNum = Number(selectedPackageAmount || 0);

                    const canSendForApproval =
                      isSalesExecutive &&
                      !packageCompleted &&
                      approvalStatus === "pending" &&
                      selectedPackageAmount !== undefined &&
                      finalPrice !== "" &&
                      finalPriceNum >= 0 &&
                      priceEdited &&
                      finalPriceNum < packageAmountNum &&
                      finalPriceNum < 10000 &&
                      (!hasAmtStatus || isRejected || allowEditFlow);

                    if (!canSendForApproval) return null;
                    return (
                      <Button
                        onClick={handleSendForApproval}
                        size="sm"
                        className="w-full sm:w-auto h-9"
                      >
                        Send for Approval
                      </Button>
                    );
                  })()}
                  {amountApprovalStatus !== "" && (
                    <div className="w-full sm:w-auto sm:min-w-[220px] rounded-lg border border-primary/20 bg-primary/5 p-2.5">
                      <Label className="font-semibold text-xs">Approval Status</Label>
                      <div className="flex items-center gap-2 mt-1.5">
                        {(() => {
                          const s = String(amountApprovalStatus).toUpperCase();
                          if (s === "PENDING") {
                            return (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold shadow-sm bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                Pending
                              </span>
                            );
                          }
                          if (s === "REJECTED") {
                            return (
                              <span className="px-3 py-1 rounded-lg text-xs font-semibold shadow-sm bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                Rejected
                              </span>
                            );
                          }
                          return (
                            <span className="px-3 py-1 rounded-lg text-xs font-semibold shadow-sm bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                              {String(amountApprovalStatus).charAt(0).toUpperCase() + String(amountApprovalStatus).slice(1).toLowerCase()}
                            </span>
                          );
                        })()}
                      </div>
                      {String(amountApprovalStatus).toUpperCase() === "PENDING" && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/></svg>
                          Waiting for the Amount Approval
                        </p>
                      )}
                      {String(amountApprovalStatus).toUpperCase() === "REJECTED" &&
                       (selectedPackageAmount === undefined || finalPrice === "" || Number(finalPrice) !== Number(selectedPackageAmount)) && (
                        <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 mt-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/></svg>
                          Amount approval is rejected. Change the amount.
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {errors.finalPrice && (
                  <p className="text-xs sm:text-sm text-red-500 mt-1">{errors.finalPrice}</p>
                )}
              </div>

              {packageType && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
                  <div className="rounded-xl border border-primary/20 bg-card p-3 md:p-4 space-y-3 shadow-sm h-fit">
                    <Label className="font-semibold text-sm sm:text-base flex items-center justify-between pb-2 border-b">
                      Initial payment <span className="text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <RadioGroup
                      value={initialChargeMode || "__none__"}
                      onValueChange={(v) => {
                        const m = v === "__none__" ? "" : (v as "CASH" | "ONLINE");
                        setInitialChargeMode(m);
                        if (m !== "ONLINE") {
                          setInitialChargeTxnId("");
                          setInitialChargeDate("");
                          setInitialChargeTime("");
                          setInitialChargeReceiptFile(null);
                          setInitialChargeReceiptName("");
                        }
                        if (m === "") {
                          setInitialChargeAmount("");
                        }
                      }}
                      disabled={packageSectionLocked}
                      className="space-y-2"
                    >
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border bg-background px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <RadioGroupItem value="__none__" id="initial-charge-none" />
                        <span className="text-sm">Not recorded</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border border-emerald-200/70 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/10 px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-colors">
                        <RadioGroupItem value="CASH" id="initial-charge-cash" />
                        <span className="text-sm">Cash</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border border-blue-200/70 dark:border-blue-800/70 bg-blue-50/40 dark:bg-blue-950/10 px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-colors">
                        <RadioGroupItem value="ONLINE" id="initial-charge-online" />
                        <span className="text-sm">Online transaction</span>
                      </label>
                    </RadioGroup>

                    {initialChargeMode === "CASH" || initialChargeMode === "ONLINE" ? (
                      <div className="space-y-1 max-w-md rounded-lg border bg-muted/20 p-3">
                        <Label className="text-xs sm:text-sm">
                          Amount <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                          <Input
                            type="number"
                            value={initialChargeAmount}
                            onChange={(e) => {
                              const nextValue = e.target.value.replace(/\D/g, "").slice(0, 12);
                              if (wouldRemainingBecomeNegative(nextValue, doctorChargeAmount)) {
                                toast.error("Final price cannot become negative.");
                                setErrors((prev) => ({ ...prev, finalPrice: "Final amount cannot be negative after deductions" }));
                                return;
                              }
                              setInitialChargeAmount(nextValue);
                              clearError("finalPrice");
                            }}
                            disabled={packageSectionLocked}
                            placeholder="0"
                            className="pl-8 h-9 text-sm"
                          />
                        </div>
                      </div>
                    ) : null}

                    {initialChargeMode === "ONLINE" ? (
                      <div className="rounded-lg border border-blue-200/50 dark:border-blue-800/40 bg-blue-50/30 dark:bg-blue-950/10 p-3 space-y-3">
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">
                            Transaction ID <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={initialChargeTxnId}
                            onChange={(e) => setInitialChargeTxnId(e.target.value)}
                            placeholder="Transaction ID / UTR / Ref No."
                            disabled={packageSectionLocked}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs sm:text-sm">Date <span className="text-red-500">*</span></Label>
                            <Input
                              type="date"
                              value={initialChargeDate}
                              onChange={(e) => setInitialChargeDate(e.target.value)}
                              max={new Date().toISOString().split("T")[0]}
                              disabled={packageSectionLocked}
                              className="h-9 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs sm:text-sm">Time <span className="text-red-500">*</span></Label>
                            <Input
                              type="time"
                              value={initialChargeTime}
                              onChange={(e) => setInitialChargeTime(e.target.value)}
                              disabled={packageSectionLocked}
                              className="h-9 text-sm"
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">Transaction receipt</Label>
                          <input
                            type="file"
                            id="scellcareInitialReceipt"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            disabled={packageSectionLocked}
                            onChange={async (e) => {
                              const f = e.target.files?.[0] || null;
                              setInitialChargeReceiptFile(f);
                              setInitialChargeReceiptName(f?.name || "");
                              if (f) {
                                await handleReceiptUpload(f, "initial");
                              }
                            }}
                          />
                          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              disabled={packageSectionLocked}
                              onClick={() => document.getElementById("scellcareInitialReceipt")?.click()}
                            >
                              <Upload className="h-3.5 w-3.5 mr-1.5" />
                              Choose file
                            </Button>
                            <div className="flex items-center gap-2 max-w-full">
                              <span className="text-xs text-muted-foreground truncate max-w-full">
                                {initialChargeReceiptName || (initialChargeReceiptLink ? "Receipt already on file" : "No file selected")}
                              </span>
                              {initialChargeMode === "ONLINE" && initialChargeReceiptLink && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => {
                                    setImagePreviewUrl(initialChargeReceiptLink);
                                    setShowImagePreview(true);
                                  }}
                                  title="View initial payment receipt"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-xl border border-primary/20 bg-card p-3 md:p-4 space-y-3 shadow-sm h-fit">
                    <Label className="font-semibold text-sm sm:text-base flex items-center justify-between pb-2 border-b">
                      Doctor collection charges <span className="text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <RadioGroup
                      value={doctorChargeMode || "__none__"}
                      onValueChange={(v) => {
                        const m = v === "__none__" ? "" : (v as "CASH" | "ONLINE");
                        setDoctorChargeMode(m);
                        if (m !== "ONLINE") {
                          setDoctorChargeTxnId("");
                          setDoctorChargeDate("");
                          setDoctorChargeTime("");
                          setDoctorChargeReceiptFile(null);
                          setDoctorChargeReceiptName("");
                        }
                        if (m === "") {
                          setDoctorChargeAmount("");
                        }
                      }}
                      disabled={packageSectionLocked}
                      className="space-y-2"
                    >
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border bg-background px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                        <RadioGroupItem value="__none__" id="doctor-charge-none" />
                        <span className="text-sm">Not recorded</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border border-emerald-200/70 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/10 px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-colors">
                        <RadioGroupItem value="CASH" id="doctor-charge-cash" />
                        <span className="text-sm">Cash</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer rounded-md border border-blue-200/70 dark:border-blue-800/70 bg-blue-50/40 dark:bg-blue-950/10 px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-colors">
                        <RadioGroupItem value="ONLINE" id="doctor-charge-online" />
                        <span className="text-sm">Online transaction</span>
                      </label>
                    </RadioGroup>

                    {doctorChargeMode === "CASH" || doctorChargeMode === "ONLINE" ? (
                      <div className="space-y-1 max-w-md rounded-lg border bg-muted/20 p-3">
                        <Label className="text-xs sm:text-sm">
                          Amount <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                          <Input
                            type="number"
                            value={doctorChargeAmount}
                            onChange={(e) => {
                              const nextValue = e.target.value.replace(/\D/g, "").slice(0, 12);
                              if (wouldRemainingBecomeNegative(initialChargeAmount, nextValue)) {
                                toast.error("Final price cannot become negative.");
                                setErrors((prev) => ({ ...prev, finalPrice: "Final amount cannot be negative after deductions" }));
                                return;
                              }
                              setDoctorChargeAmount(nextValue);
                              clearError("finalPrice");
                            }}
                            disabled={packageSectionLocked}
                            placeholder="0"
                            className="pl-8 h-9 text-sm"
                          />
                        </div>
                      </div>
                    ) : null}

                    {doctorChargeMode === "ONLINE" ? (
                      <div className="rounded-lg border border-blue-200/50 dark:border-blue-800/40 bg-blue-50/30 dark:bg-blue-950/10 p-3 space-y-3">
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">
                            Transaction ID <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={doctorChargeTxnId}
                            onChange={(e) => setDoctorChargeTxnId(e.target.value)}
                            placeholder="Transaction ID / UTR / Ref No."
                            disabled={packageSectionLocked}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs sm:text-sm">Date <span className="text-red-500">*</span></Label>
                            <Input
                              type="date"
                              value={doctorChargeDate}
                              onChange={(e) => setDoctorChargeDate(e.target.value)}
                              max={new Date().toISOString().split("T")[0]}
                              disabled={packageSectionLocked}
                              className="h-9 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs sm:text-sm">Time <span className="text-red-500">*</span></Label>
                            <Input
                              type="time"
                              value={doctorChargeTime}
                              onChange={(e) => setDoctorChargeTime(e.target.value)}
                              disabled={packageSectionLocked}
                              className="h-9 text-sm"
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">Transaction receipt</Label>
                          <input
                            type="file"
                            id="scellcareDoctorReceipt"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            disabled={packageSectionLocked}
                            onChange={async (e) => {
                              const f = e.target.files?.[0] || null;
                              setDoctorChargeReceiptFile(f);
                              setDoctorChargeReceiptName(f?.name || "");
                              if (f) {
                                await handleReceiptUpload(f, "doctor");
                              }
                            }}
                          />
                          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              disabled={packageSectionLocked}
                              onClick={() => document.getElementById("scellcareDoctorReceipt")?.click()}
                            >
                              <Upload className="h-3.5 w-3.5 mr-1.5" />
                              Choose file
                            </Button>
                            <div className="flex items-center gap-2 max-w-full">
                              <span className="text-xs text-muted-foreground truncate max-w-full">
                                {doctorChargeReceiptName || (doctorChargeReceiptLink ? "Receipt already on file" : "No file selected")}
                              </span>
                              {doctorChargeMode === "ONLINE" && doctorChargeReceiptLink && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => {
                                    setImagePreviewUrl(doctorChargeReceiptLink);
                                    setShowImagePreview(true);
                                  }}
                                  title="View doctor charge receipt"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            {packageType && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 border-t pt-4">
                <div className="space-y-3">
                  {(() => {
                    const isAfterPackageApproval =
                      normalizedLeadStageIndex > PACKAGE_APPROVAL_STAGE_INDEX;
                    const packageAmountRequested = Number(
                      (currentLead as any)?.package_amount_requested || 0
                    );
                    const initialPaymentAmount = Number(
                      (currentLead as any)?.initial_payment_details?.payment_amount || 0
                    );
                    const doctorCollectionAmount = Number(
                      (currentLead as any)?.doctor_collection_charge_payment_details?.payment_amount || 0
                    );

                    const negotiatedBase =
                      finalPrice !== ""
                        ? Number(finalPrice || 0)
                        : selectedPackageAmount != null
                          ? Number(selectedPackageAmount)
                          : 0;

                    const computedRemaining = isAfterPackageApproval
                      ? packageAmountRequested - initialPaymentAmount - doctorCollectionAmount
                      : negotiatedBase - initialChargeDeduction - doctorChargeDeduction;
                    const remainingAfterCharges = Math.max(
                      0,
                      computedRemaining
                    );
                    return (
                      <div className="space-y-1">
                        <Label className="font-semibold text-xs sm:text-sm">Remaining Amount</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                          <Input
                            type="text"
                            readOnly
                            value={
                              remainingAfterCharges
                                ? remainingAfterCharges.toLocaleString("en-IN")
                                : "0"
                            }
                            className="pl-8 h-9 text-sm sm:text-base bg-muted cursor-not-allowed"
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Remaining Amount = Package Amount − Initial Payment − Doctor Collection Charges
                        </p>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-end">
                  {(() => {
                    const upperAmtStatus = String(amountApprovalStatus || "").toUpperCase();
                    const hasAmtStatus = upperAmtStatus !== "";
                    const isRejected = upperAmtStatus === "REJECTED";
                    const isApproved = upperAmtStatus === "APPROVED";
                    // When editing approved package, allow same flow as starting
                    const allowEditFlow = isApproved && isEditingPackage;
                    const finalPriceNum = Number(finalPrice || 0);
                    const packageAmountNum = Number(selectedPackageAmount || 0);
                    
                    const canProceedDirect =
                      isSalesExecutive &&
                      !packageCompleted &&
                      selectedPackageAmount !== undefined &&
                      finalPrice !== "" &&
                      finalPriceNum >= 0 &&
                      finalPriceNum <= packageAmountNum &&
                      !errors.finalPrice &&
                      (
                        (!hasAmtStatus && !priceEdited) ||
                        (!hasAmtStatus && priceEdited && (finalPriceNum >= 10000 || finalPriceNum === packageAmountNum)) ||
                        (allowEditFlow && !priceEdited) ||
                        (allowEditFlow && finalPriceNum === packageAmountNum) ||
                        (allowEditFlow && finalPriceNum >= 10000) ||
                        (finalPriceNum === 0)
                      );
                    if (canProceedDirect) {
                      return (
                        <Button 
                          onClick={handleApprove} 
                          disabled={false}
                          size="sm"
                          className="w-auto h-9"
                        >
                          Assign Payment Package
                        </Button>
                      );
                    }
                    return null;
                  })()}
                </div>
              </div>
            )}

            
          </CardContent>
        </Card>
      )}

      {/* SALES_EXECUTIVE stage status card below package section */}
      {isSalesExecutive &&
        currentLead &&
        telecallingCompleted &&
        (currentLead as any)?.client_status === "accepted" &&
        (String(currentLead?.status || "").trim().toLowerCase() === "payment" ||
          String(currentLead?.status || "").trim().toLowerCase() === "documents") && (
          <div className="mb-6">
            <Card className="border-2 max-w-2xl mx-auto">
              <CardContent className="p-6 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center bg-yellow-100 dark:bg-yellow-900/30">
                    <Clock className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
                  </div>
                </div>
                {String(currentLead?.status || "").trim().toLowerCase() === "payment" ? (
                  <>
                    <h3 className="text-lg font-bold text-foreground mb-2">Payment Pending</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Payment and document collection are currently pending. Please wait for these steps to be completed.
                    </p>
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Package Approval (Completed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Payment</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Documents</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-bold text-foreground mb-2">Documents Pending</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Document collection is currently pending. Please wait for the documents to be completed.
                    </p>
                    <div className="space-y-2 text-left max-w-md mx-auto">
                      {/* <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Package Approval (Completed)</span>
                      </div> */}
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span className="text-sm">Payment (Completed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span className="text-sm">Documents</span>
                      </div>
                    </div>
                  </>
                )}
                <Button variant="outline" onClick={() => navigate("/scellcare")} className="w-full mt-4">
                  Back to List
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

      {/* Sales Executive Approval Section - Show only for SALES_EXECUTIVE */}
      {isSalesHead &&
        (currentLead as any)?.package_amount &&
        (currentLead as any)?.package_amount_requested &&
        (currentLead as any)?.payment_package &&
        Number((currentLead as any)?.package_amount || 0) !== Number((currentLead as any)?.package_amount_requested || 0) && (
        <Card className="border-blue-200 bg-blue-50/30 dark:bg-blue-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Package Approval Request
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2 text-primary">Package Details</h3>
              
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/30">
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">Payment Package</p>
                      <p className="text-lg font-semibold text-foreground capitalize">
                        {(() => {
                          const pkg = (currentLead as any)?.payment_package;
                          if (pkg === "emerald") return "💎 Emerald (21 Years)";
                          if (pkg === "sapphire") return "💠 Sapphire (Life Time)";
                          if (pkg === "diamond") return "💎 Diamond (Life Time and Genomics)";
                          return pkg || "N/A";
                        })()}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">Package Amount</p>
                      <p className="text-lg font-semibold text-foreground">
                        ₹{Number((currentLead as any)?.package_amount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">Requested Amount</p>
                      <p className="text-lg font-semibold text-foreground">
                        ₹{Number((currentLead as any)?.package_amount_requested || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                  
                  {(() => {
                    const approvalStatus = String((currentLead as any)?.amount_approval_status || "").toUpperCase();
                    if (approvalStatus === "PENDING") {
                      return (
                        <div className="flex items-center gap-2 pt-2">
                          <span className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                            Pending Approval
                          </span>
                        </div>
                      );
                    }
                    if (approvalStatus === "APPROVED") {
                      return (
                        <div className="flex items-center gap-2 pt-2">
                          <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                          <span className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                            Approved
                          </span>
                        </div>
                      );
                    }
                    if (approvalStatus === "REJECTED") {
                      return (
                        <div className="flex items-center gap-2 pt-2">
                          <X className="w-5 h-5 text-red-600 dark:text-red-400" />
                          <span className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                            Rejected
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </CardContent>
              </Card>

              {/* Approve/Reject Buttons - Only enabled when status is PENDING */}
              {String((currentLead as any)?.amount_approval_status || "").toUpperCase() === "PENDING" && (
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <Button
                    onClick={async () => {
                      try {
                        await (dispatch(updateScellcareLead(id!, {
                          amount_approval_status: "APPROVED",
                        } as Partial<ScellcareLead>)) as any);
                        const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
                        if (refreshedLead?.data) {
                          setCurrentLead(refreshedLead.data);
                        }
                        setAmountApprovalStatus("APPROVED");
                        toast.success("Package approved successfully");
                      } catch (error: any) {
                        toast.error(error?.message || "Failed to approve package");
                      }
                    }}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    size="lg"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={async () => {
                      try {
                        await (dispatch(updateScellcareLead(id!, {
                          amount_approval_status: "REJECTED",
                        } as Partial<ScellcareLead>)) as any);
                        const refreshedLead: any = await (dispatch(getScellcareLead(id!)) as any);
                        if (refreshedLead?.data) {
                          setCurrentLead(refreshedLead.data);
                        }
                        setAmountApprovalStatus("REJECTED");
                        toast.success("Package rejected");
                      } catch (error: any) {
                        toast.error(error?.message || "Failed to reject package");
                      }
                    }}
                    variant="destructive"
                    className="flex-1"
                    size="lg"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Process - Show if package completed */}
      {/* For roles other than SCELLCARE_LEAD: if completed, only ADMIN can view */}
      {(
        ((isScellcareLead && packageCompleted)) ||
        adminStageVisibility.payment ||
        (isSalesExecutive && packageCompleted) ||
        ((isAdmin && isDirectEnrollmentLead && packageCompleted)) ||
        (canViewCompletedStages && paymentCompleted)
      ) && (
        <Card ref={paymentRef} className={paymentCompleted ? "border-green-200 bg-green-50/30 dark:bg-green-950/10" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Payment Process
              {paymentCompleted && (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-xs font-normal text-green-600 dark:text-green-400 ml-auto">(Completed - View Only)</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
            {/* Payment Summary */}
            <div className="space-y-3 md:space-y-4">
              <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Payment Summary</h3>
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/30">
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Approved Package:</span>
                    <span className="font-medium">
                      {packageType === "emerald" ? "💎 Emerald" :
                       packageType === "sapphire" ? "💠 Sapphire" :
                       "💎 Diamond"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-primary">Approved Amount:</span>
                    <span className="font-bold text-xl">
                      ₹{Number((currentLead as any)?.package_amount_requested ?? finalPrice ?? 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {(() => {
                    const leadPaymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
                    const leadPaymentType = (currentLead as any)?.payment_type;
                    const leadRemainingAmount = (currentLead as any)?.remaining_amount;
                    const finalPriceNum = Number(
                      (currentLead as any)?.package_amount_requested ?? finalPrice ?? 0
                    );
                    const remainingAmountNum =
                      leadRemainingAmount !== undefined && leadRemainingAmount !== null
                        ? Number(leadRemainingAmount)
                        : (leadPaymentType === "PAY_LATER" ? finalPriceNum : 0);
                    const isPaymentStage =
                      String(currentLead?.status || "").trim().toLowerCase() === "payment";
                    const hasRemaining = Number.isFinite(remainingAmountNum) && remainingAmountNum > 0;
                    
                    if (
                      (isPaymentStage && hasRemaining) ||
                      leadPaymentStatus === "PAID" ||
                      leadPaymentStatus === "PARTIALLY_PAID" ||
                      leadPaymentType === "PAY_LATER"
                    ) {
                      const paidAmount = Math.max(0, finalPriceNum - remainingAmountNum);
                      return (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary">Paid Amount:</span>
                          <span className="font-bold text-lg text-green-600 dark:text-green-400">₹{paidAmount.toLocaleString("en-IN")}</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {(() => {
                    const leadPaymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
                    const leadPaymentType = (currentLead as any)?.payment_type;
                    const leadRemainingAmount = (currentLead as any)?.remaining_amount;
                    const finalPriceNum = Number(
                      (currentLead as any)?.package_amount_requested ?? finalPrice ?? 0
                    );
                    const remainingAmountNum =
                      leadRemainingAmount !== undefined && leadRemainingAmount !== null
                        ? Number(leadRemainingAmount)
                        : (leadPaymentType === "PAY_LATER" ? finalPriceNum : 0);
                    const isPaymentStage =
                      String(currentLead?.status || "").trim().toLowerCase() === "payment";
                    
                    if (
                      ((isPaymentStage && remainingAmountNum > 0) ||
                        leadPaymentStatus === "PARTIALLY_PAID" ||
                        leadPaymentType === "PAY_LATER") &&
                      remainingAmountNum > 0
                    ) {
                      return (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary">Remaining Amount:</span>
                          <span className="font-bold text-lg text-orange-600 dark:text-orange-400">₹{remainingAmountNum.toLocaleString("en-IN")}</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                  {(() => {
                    const leadPaymentType = (currentLead as any)?.payment_type;
                    const emiDetails = (currentLead as any)?.emi_payment_details;
                    
                    if (leadPaymentType === "PAID_VIA_EMI" && emiDetails) {
                      return (
                        <div className="pt-3 mt-3 border-t border-primary/20 space-y-2">
                          <p className="font-semibold text-sm text-primary">EMI Details:</p>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-muted-foreground">Amount:</span>
                              <span className="font-medium ml-2">₹{Number(emiDetails.amount || 0).toLocaleString("en-IN")}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Loan ID:</span>
                              <span className="font-medium ml-2">{emiDetails.loan_id}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-muted-foreground">Date:</span>
                              <span className="font-medium ml-2">{emiDetails.date}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </CardContent>
              </Card>
            </div>

            {(() => {
              if (isSalesExecutive && !isDirectEnrollmentLead) {
                return null;
              }
              const leadPaymentType = (currentLead as any)?.payment_type;
              const leadPaymentStatus = (currentLead as any)?.payment_status || "NOT-PAID";
              const leadRemainingAmount = (currentLead as any)?.remaining_amount;
              const hasRemainingAmount = leadRemainingAmount !== undefined && leadRemainingAmount !== null && Number(leadRemainingAmount) > 0;
              const isPayLaterDirectEnrollmentRemaining =
                !!(currentLead as any)?.is_direct_enrollment &&
                leadPaymentType === "PAY_LATER" &&
                hasRemainingAmount;
              
              // Skip payment selection if FULL_PAYMENT + PAID
              if (leadPaymentType === "FULL_PAYMENT" && leadPaymentStatus === "PAID") {
                return null;
              }
              
              // Show remaining payment section if PARTIALLY_PAID + PARTIAL_PAYMENT + remaining_amount > 0
              if (
                ((leadPaymentStatus === "PARTIALLY_PAID" || leadPaymentStatus === "PAID") &&
                  (leadPaymentType === "PARTIAL_PAYMENT" || leadPaymentType === "PAID_VIA_EMI") &&
                  hasRemainingAmount) ||
                isPayLaterDirectEnrollmentRemaining
              ) {
                // Pay Remaining Amount should show only for the scellcare_lead role
                if (!isScellcareLead) {
                  return null;
                }
                const finalPriceNum = Number(finalPrice || 0);
                const remainingNum = Number(leadRemainingAmount || 0);
                const paidAmountNum = Math.max(0, finalPriceNum - remainingNum);
                const isFirstPayLaterPayment =
                  isPayLaterDirectEnrollmentRemaining && paidAmountNum === 0;
                const effectivePartialAmount = isFirstPayLaterPayment ? "10000" : partialAmount;
                return (
                  <div className="space-y-3 md:space-y-4">
                    <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Pay Remaining Amount</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm sm:text-base">Remaining Amount <span className="text-red-500">*</span></Label>
                        <Input
                          type="number"
                          value={remainingAmount}
                          onChange={(e) => {
                            const value = e.target.value;
                            setRemainingAmount(value);
                            clearError("remainingAmount");
                          }}
                          disabled={true}
                          placeholder="Remaining amount"
                          className="h-9 bg-muted"
                        />
                        {errors.remainingAmount && (
                          <p className="text-sm text-red-500 mt-1">{errors.remainingAmount}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm sm:text-base">Partial Amount <span className="text-red-500">*</span></Label>
                        <Input
                          type="number"
                          value={effectivePartialAmount}
                          onChange={(e) => {
                            if (isFirstPayLaterPayment) return;
                            const value = e.target.value;
                            if (Number(value) > 0 || value === "") {
                              setPartialAmount(value);
                              clearError("partialAmount");
                              
                              // Validate if partialAmount > remainingAmount
                              const partialNum = Number(value);
                              const remainingNum = Number(remainingAmount || 0);
                              if (value !== "" && partialNum > remainingNum) {
                                setErrors((prev) => ({ ...prev, partialAmount: "Partial amount cannot be greater than remaining amount" }));
                                toast.error("Partial amount cannot be greater than remaining amount");
                              } else {
                                setErrors((prev) => {
                                  const next = { ...prev };
                                  if (next.partialAmount === "Partial amount cannot be greater than remaining amount") {
                                    delete next.partialAmount;
                                  }
                                  return next;
                                });
                              }
                            }
                          }}
                          disabled={isFirstPayLaterPayment}
                          placeholder="Enter partial amount"
                          min={1}
                          className={`h-9 ${errors.partialAmount ? "border-red-500" : ""}`}
                        />
                        {errors.partialAmount && (
                          <p className="text-sm text-red-500 mt-1">{errors.partialAmount}</p>
                        )}
                      </div>
                    </div>
                    {(() => {
                      const partialNum = Number(effectivePartialAmount || 0);
                      const remainingNum = Number(remainingAmount || 0);
                      const isPartialGreaterThanRemaining = partialNum > remainingNum;
                      
                      if (isPartialGreaterThanRemaining) {
                        return (
                          <div className="flex justify-end">
                            <p className="text-sm text-red-500">Partial amount cannot be greater than remaining amount</p>
                          </div>
                        );
                      }
                      
                      return (
                        <div className="flex justify-end">
                          <Button 
                            onClick={() => {
                              // Validate before payment
                              if (!effectivePartialAmount || Number(effectivePartialAmount) <= 0) {
                                setErrors((prev) => ({ ...prev, partialAmount: "Partial amount must be greater than 0" }));
                                toast.error("Partial amount must be greater than 0");
                                return;
                              }
                              if (Number(effectivePartialAmount) > Number(remainingAmount)) {
                                setErrors((prev) => ({ ...prev, partialAmount: "Partial amount cannot be greater than remaining amount" }));
                                toast.error("Partial amount cannot be greater than remaining amount");
                                return;
                              }
                              setPaymentType("partial");
                              handleRazorpayPayment(isFirstPayLaterPayment ? 10000 : undefined);
                            }}
                            disabled={!effectivePartialAmount || Number(effectivePartialAmount) <= 0 || Number(effectivePartialAmount) > Number(remainingAmount)}
                            size="sm"
                            className="w-auto"
                          >
                            Pay Amount
                          </Button>
                        </div>
                      );
                    })()}
                  </div>
                );
              }
              
              // Show normal payment type selection (existing partial payment flow)
              // Don't show Payment Type if payment_status is "PAID"
              if (leadPaymentStatus === "PAID") {
                return null;
              }
              
              return (
                <>
                  <div className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-3">
                        <Label className="font-semibold text-xs sm:text-sm">Payment Type <span className="text-red-500">*</span></Label>
                        <RadioGroup 
                          value={paymentType} 
                          onValueChange={(value) => {
                            setPaymentType(value);
                            clearError("paymentType");
                            if (value !== "emi") {
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.emiAmount;
                                delete next.emiLoanId;
                                delete next.emiDate;
                                return next;
                              });
                            }
                          }} 
                          disabled={paymentCompleted}
                          className={errors.paymentType ? "rounded-lg border border-red-500 p-2" : ""}
                        >
                          {!shouldShowOnlyDirectEnrollmentPaymentOptionsForRole && (
                            <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                              <RadioGroupItem value="partial" id="partial" />
                              <Label htmlFor="partial" className="cursor-pointer flex-1 text-sm">📊 Partial Payment</Label>
                            </div>
                          )}
                          {!shouldShowOnlyDirectEnrollmentPaymentOptionsForRole && (
                            <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                              <RadioGroupItem value="full" id="full" />
                              <Label htmlFor="full" className="cursor-pointer flex-1 text-sm">✅ Full Payment</Label>
                            </div>
                          )}
                          
                          {canUseDirectEnrollmentPaymentOptions && (
                            <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                              <RadioGroupItem value="emi" id="emi" />
                              <Label htmlFor="emi" className="cursor-pointer flex-1 text-sm">🏦 Paid via EMI</Label>
                            </div>
                          )}
                          {canUseDirectEnrollmentPaymentOptions && (
                            <div className="flex items-center space-x-2 p-2 rounded-lg border hover:bg-accent/50 transition-colors">
                              <RadioGroupItem value="pay_later" id="pay_later" />
                              <Label htmlFor="pay_later" className="cursor-pointer flex-1 text-sm">🕒 Pay Later</Label>
                            </div>
                          )}
                        </RadioGroup>
                        {errors.paymentType && (
                          <p className="text-sm text-red-500 mt-1">{errors.paymentType}</p>
                        )}
                      </div>

                      <div className="space-y-3 flex items-end">
                        {!paymentCompleted && paymentType === "full" && (
                          <Button
                            onClick={() => handleRazorpayPayment()}
                            size="sm"
                            className="w-full sm:w-auto text-xs sm:text-sm"
                            disabled={
                              !paymentType ||
                              Number((currentLead as any)?.remaining_amount ?? finalPrice ?? 0) <= 0
                            }
                          >
                            Pay Now
                          </Button>
                        )}
                        {!paymentCompleted && paymentType === "pay_later" && (
                          <Button
                            onClick={handlePayLater}
                            size="sm"
                            className="w-full sm:w-auto text-xs sm:text-sm"
                          >
                            Continue to Documents
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {paymentType === "emi" && canUseDirectEnrollmentPaymentOptions && (
                    <div className="space-y-3 md:space-y-4">
                      {(() => {
                        const maxEmiAmount = Number(
                          (currentLead as any)?.remaining_amount ??
                          (currentLead as any)?.package_amount_requested ??
                          finalPrice ??
                          0
                        );
                        return (
                          <p className="text-xs text-muted-foreground">
                            EMI amount cannot exceed payable amount: ₹{Math.max(0, maxEmiAmount).toLocaleString("en-IN")}
                          </p>
                        );
                      })()}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm sm:text-base">EMI Amount <span className="text-red-500">*</span></Label>
                          <Input
                            type="number"
                            value={emiAmount}
                            onChange={(e) => {
                              const value = e.target.value;
                              const maxEmiAmount = Number(
                                (currentLead as any)?.remaining_amount ??
                                (currentLead as any)?.package_amount_requested ??
                                finalPrice ??
                                0
                              );
                              setEmiAmount(value);
                              if (value !== "" && Number(value) > maxEmiAmount) {
                                setErrors((prev) => ({
                                  ...prev,
                                  emiAmount: "EMI amount cannot be greater than payable amount",
                                }));
                              } else {
                                clearError("emiAmount");
                              }
                            }}
                            placeholder="Enter EMI amount"
                            className={`h-9 ${errors.emiAmount ? "border-red-500" : ""}`}
                            disabled={paymentCompleted}
                          />
                          {errors.emiAmount && <p className="text-sm text-red-500 mt-1">{errors.emiAmount}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm sm:text-base">Loan ID <span className="text-red-500">*</span></Label>
                          <Input
                            value={emiLoanId}
                            onChange={(e) => {
                              setEmiLoanId(e.target.value);
                              clearError("emiLoanId");
                            }}
                            placeholder="Enter loan ID"
                            className={`h-9 ${errors.emiLoanId ? "border-red-500" : ""}`}
                            disabled={paymentCompleted}
                          />
                          {errors.emiLoanId && <p className="text-sm text-red-500 mt-1">{errors.emiLoanId}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm sm:text-base">Date <span className="text-red-500">*</span></Label>
                          <Input
                            type="date"
                            value={emiDate}
                            onChange={(e) => {
                              setEmiDate(e.target.value);
                              clearError("emiDate");
                            }}
                            className={`h-9 ${errors.emiDate ? "border-red-500" : ""}`}
                            disabled={paymentCompleted}
                          />
                          {errors.emiDate && <p className="text-sm text-red-500 mt-1">{errors.emiDate}</p>}
                        </div>
                      </div>
                      {!paymentCompleted &&
                        emiAmount.trim() !== "" &&
                        Number(emiAmount) > 0 &&
                        Number(emiAmount) <=
                          Number(
                            (currentLead as any)?.remaining_amount ??
                            (currentLead as any)?.package_amount_requested ??
                            finalPrice ??
                            0
                          ) &&
                        emiLoanId.trim() !== "" &&
                        emiDate && (
                          <div className="flex justify-end">
                            <Button
                              onClick={handlePaidViaEmi}
                              size="sm"
                              className="w-full sm:w-auto text-xs sm:text-sm"
                            >
                              Save EMI Payment
                            </Button>
                          </div>
                        )}
                    </div>
                  )}

                  {paymentType === "partial" && (
                    <div className="space-y-3 md:space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm sm:text-base">Actual Amount</Label>
                          <Input
                            type="number"
                            value={String(Number((currentLead as any)?.remaining_amount ?? finalPrice ?? 0))}
                            disabled
                            placeholder="Actual amount"
                            className="h-9 bg-muted"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm sm:text-base">Partial Amount <span className="text-red-500">*</span></Label>
                          <Input
                            type="number"
                            value={partialAmount}
                            onChange={(e) => {
                              setPartialAmount(e.target.value);
                              clearError("partialAmount");
                            }}
                            disabled={
                              paymentCompleted || 
                              ((currentLead as any)?.payment_status === "PAID") ||
                              ((currentLead as any)?.payment_status === "NOT-PAID")
                            }
                            placeholder="Enter partial amount"
                            className={`h-9 ${errors.partialAmount ? "border-red-500" : ""}`}
                          />
                          {errors.partialAmount && (
                            <p className="text-sm text-red-500 mt-1">{errors.partialAmount}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button 
                          onClick={() => handleRazorpayPayment()}
                          disabled={paymentCompleted || !partialAmount || Number(partialAmount) <= 0}
                          size="sm"
                          className="w-auto"
                        >
                          Initiate Partial Payment
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
            
            {/* {paymentType === "full" && !paymentCompleted && (
              <div className="flex justify-end">
                <Button 
                  onClick={handleInitiatePayment} 
                  disabled={paymentCompleted}
                  size="sm"
                  className="w-auto"
                >
                  Proceed to Document Collection
                </Button>
              </div>
            )} */}

            {/* Payment History */}
            {paymentHistory.length > 0 && (
              <div className="space-y-3 md:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Payment History</h3>
                <div className="rounded-lg border overflow-x-auto">
                  <table className="w-full min-w-[500px]">
                    <thead className="bg-primary/10">
                      <tr>
                        <th className="p-2 sm:p-3 text-left font-semibold text-xs sm:text-sm">Date</th>
                        <th className="p-2 sm:p-3 text-left font-semibold text-xs sm:text-sm">Mode</th>
                        <th className="p-2 sm:p-3 text-left font-semibold text-xs sm:text-sm">Amount</th>
                        <th className="p-2 sm:p-3 text-left font-semibold text-xs sm:text-sm">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentHistory.map((payment, index) => (
                        <tr key={index} className="border-t hover:bg-accent/20 transition-colors">
                          <td className="p-2 sm:p-3 text-xs sm:text-sm">{payment.date}</td>
                          <td className="p-2 sm:p-3 text-xs sm:text-sm">{payment.mode}</td>
                          <td className="p-2 sm:p-3 font-semibold text-xs sm:text-sm">₹{payment.amount}</td>
                          <td className="p-2 sm:p-3">
                            <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-md text-xs font-medium">
                              {payment.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Receipt Section */}
            {/* {paymentCompleted && (
              <div className="space-y-3 md:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Payment Receipt</h3>
                <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-300 dark:border-green-700">
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-center justify-center mb-2">
                      <Check className="w-12 h-12 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-primary">Transaction ID:</span>
                      <span className="font-mono font-medium">{transactionId}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-primary">Date:</span>
                      <span>{paymentDate ? format(paymentDate, "PPP") : "N/A"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-primary">Amount:</span>
                      <span className="font-bold text-xl text-green-600 dark:text-green-400">₹{finalPrice}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )} */}

          </CardContent>
        </Card>
      )}

      {/* Document Collection - Show if payment completed - ALWAYS EDITABLE */}
      {/* For roles other than SCELLCARE_LEAD: if completed, only ADMIN can view */}
      {(((isScellcareLead && paymentCompleted)) || adminStageVisibility.documents || (canViewCompletedStages && documentsCompleted)) && (
        <Card ref={documentsRef}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Document Collection
              {documentsCompleted && (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-xs font-normal text-blue-600 dark:text-blue-400 ml-auto">(Completed - View Only)</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3 sm:space-y-4">
              <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Required Documents</h3>
              
              {/* Document Upload List */}
              <div className="space-y-4">
                {/* Aadhaar Cards - Side by Side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {[
                    { key: 'aadhaarFather', label: 'Aadhaar Card (Father)' },
                    { key: 'aadhaarMother', label: 'Aadhaar Card (Mother)' },
                  ].map((doc) => {
                    const docData = documents[doc.key as keyof typeof documents];
                    const hasError = errors[doc.key] && !docData.uploaded; // Show error only if not uploaded
                    
                    return (
                      <div key={doc.key} className={`flex flex-col gap-3 p-4 rounded-lg border-2 transition-all ${
                        docData.uploaded 
                          ? 'bg-green-50 dark:bg-green-950/20 border-green-300 dark:border-green-700' 
                          : hasError ? 'border-red-500' : 'bg-muted/30 border-dashed'
                      }`}>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{doc.label} <span className="text-red-500">*</span></span> 
                            {docData.uploaded ? (
                              <FileCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
                            ) : (
                              <span className="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 rounded">Pending</span>
                            )}
                          </div>
                          {docData.uploaded && (
                            <div className="mt-1 space-y-1">
                              <p className="text-xs text-muted-foreground font-mono">{docData.file?.name || "Uploaded"}</p>
                            </div>
                          )}
                           {hasError && <p className="text-sm text-red-500 mt-1">{errors[doc.key]}</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (!canEditDocuments) return;
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*,.pdf';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) handleFileUpload(doc.key as keyof typeof documents, file);
                              };
                              input.click();
                            }}
                            className="gap-2 flex-1"
                            disabled={!canEditDocuments}
                          >
                            <Upload className="w-4 h-4" />
                            {docData.uploaded ? 'Re-upload' : 'Upload'}
                          </Button>
                          {docData.uploaded && docData.fileLink && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setImagePreviewUrl(docData.fileLink);
                                setShowImagePreview(true);
                              }}
                              title="View document"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
                          {docData.uploaded && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!canEditDocuments) return;
                                handleRemoveFile(doc.key as keyof typeof documents);
                              }}
                              title="Remove document"
                              disabled={!canEditDocuments}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Photo - Single Field */}
                <div className="space-y-4">
                  {[
                    { key: 'photo', label: 'Capture a photo' },
                  ].map((doc) => {
                    const docData = documents[doc.key as keyof typeof documents];
                     const hasError = errors[doc.key] && !docData.uploaded; // Show error only if not uploaded
                    
                    return (
                      <div key={doc.key} className={`flex flex-col gap-3 p-4 rounded-lg border-2 transition-all ${
                        docData.uploaded 
                          ? 'bg-green-50 dark:bg-green-950/20 border-green-300 dark:border-green-700' 
                           : hasError ? 'border-red-500' : 'bg-muted/30 border-dashed'
                      }`}>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{doc.label} <span className="text-red-500">*</span></span>
                            {docData.uploaded ? (
                              <FileCheck className="w-4 h-4 text-green-600 dark:text-green-400" />
                            ) : (
                              <span className="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 rounded">Pending</span>
                            )}
                          </div>
                          {docData.uploaded && (
                            <div className="mt-1 space-y-1">
                              <p className="text-xs text-muted-foreground font-mono">{docData.file?.name || "Uploaded"}</p>
                            </div>
                          )}
                           {hasError && <p className="text-sm text-red-500 mt-1">{errors[doc.key]}</p>}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (!canEditDocuments) return;
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*'; // Photos only
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) handleFileUpload(doc.key as keyof typeof documents, file);
                              };
                              input.click();
                            }}
                            className="gap-2 flex-1"
                            disabled={!canEditDocuments}
                          >
                            <Upload className="w-4 h-4" />
                            {docData.uploaded ? 'Re-upload' : 'Upload'}
                          </Button>
                          {docData.uploaded && docData.fileLink && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setImagePreviewUrl(docData.fileLink);
                                setShowImagePreview(true);
                              }}
                              title="View photo"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
                          {docData.uploaded && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!canEditDocuments) return;
                                handleRemoveFile(doc.key as keyof typeof documents);
                              }}
                              title="Remove photo"
                              disabled={!canEditDocuments}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Signed Client Agreement - Full Width */}
                {[{ key: 'clientAgreement', label: 'Signed Client Agreement' }].map((doc) => {
                  const docData = documents[doc.key as keyof typeof documents];
                   const hasError = errors[doc.key] && !docData.uploaded; // Show error only if not uploaded
                  
                  return (
                    <div key={doc.key} className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-lg border-2 transition-all ${
                      docData.uploaded 
                        ? 'bg-green-50 dark:bg-green-950/20 border-green-300 dark:border-green-700' 
                         : hasError ? 'border-red-500' : 'bg-muted/30 border-dashed'
                    }`}>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          {canNavigateToAgreement ? (
                            <Button
                              variant="link"
                              className="p-0 h-auto font-semibold text-primary hover:text-primary/80"
                              onClick={() => navigate(`/scellcare/workflow/${id}/agreement`)}
                            >
                              {doc.label} <span className="text-red-500">*</span>
                            </Button>
                          ) : (
                            <span className="font-semibold text-sm">
                              {doc.label} <span className="text-red-500">*</span>
                            </span>
                          )}
                          {docData.uploaded ? (
                            <FileCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
                          ) : (
                            <span className="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 rounded">Pending</span>
                          )}
                        </div>
                        {docData.uploaded && (
                          <div className="mt-1 space-y-1">
                            {/* <p className="text-xs text-muted-foreground">Uploaded: {docData.timestamp}</p> */}
                          </div>
                        )}
                        {hasError && <p className="text-sm text-red-500 mt-1">{errors[doc.key]}</p>}
                      </div>
                       {(canNavigateToAgreement || agreementFullySignedOnLead) && (
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/scellcare/workflow/${id}/agreement`)}
                            className="gap-2 w-full sm:w-auto"
                          >
                            {docData.uploaded ? 'Edit Agreement' : 'Sign Now'}
                          </Button>
                          {isAdmin && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleRegenerateAgreement}
                              disabled={isGeneratingPDF}
                              className="gap-2 w-full sm:w-auto text-amber-600 border-amber-600 hover:bg-amber-50"
                            >
                              {isGeneratingPDF ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Regenerate Agreement"
                              )}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {canEditDocuments && (
                <div className="flex justify-end mt-6">
                  <Button 
                    onClick={handleProceedToParamedic}
                    size="sm"
                    className="w-auto"
                    disabled={isGeneratingPDF}
                  >
                    {isGeneratingPDF ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent border-r-transparent border-b-transparent animate-spin rounded-full mr-2"></div>
                        Generating PDF...
                      </>
                    ) : (
                      "Proceed to Paramedic Assignment"
                    )}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Paramedic Assignment - Show only for SALES_EXECUTIVE when documents completed */}
      {((isSalesExecutive && documentsCompleted) || adminStageVisibility.paramedic || (canViewCompletedStages && paramedicCompleted)) && (
        <Card ref={paramedicRef} className={(paramedicCompleted && sampleCollectionCompleted) ? "border-green-200 bg-green-50/30 dark:bg-green-950/10" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Paramedic Assignment
              {paramedicCompleted && (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-xs font-normal text-blue-600 dark:text-blue-400 ml-auto">
                    {sampleCollectionCompleted ? "(Completed - View Only)" : "(Completed - Editable)"}
                  </span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3 sm:space-y-4">
              <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Paramedic Assignment Details</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Delivery Due Date <span className="text-red-500">*</span></Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className={`w-full justify-start h-9 ${errors.deliveryDate ? "border-red-500" : ""}`} 
                        disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {deliveryDate ? format(deliveryDate, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar 
                        mode="single" 
                        selected={deliveryDate} 
                        onSelect={(date) => {
                          setDeliveryDate(date);
                          clearError("deliveryDate");
                        }} 
                        // Earlier behavior (future dates only):
                        // disabled={(date) => date < startOfDay(new Date())}
                        initialFocus 
                        className="pointer-events-auto" 
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.deliveryDate && (
                    <p className="text-sm text-red-500 mt-1">{errors.deliveryDate}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Time of Delivery <span className="text-red-500">*</span></Label>
                  <Input
                    type="time"
                    value={timeOfDelivery}
                    onChange={(e) => {
                      setTimeOfDelivery(e.target.value);
                      clearError("timeOfDelivery");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    className={`h-9 text-sm sm:text-base ${errors.timeOfDelivery ? "border-red-500" : ""}`}
                  />
                  {errors.timeOfDelivery && (
                    <p className="text-xs sm:text-sm text-red-500 mt-1">{errors.timeOfDelivery}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Paramedic Name <span className="text-red-500">*</span></Label>
                  <Input
                    value={paramedicName}
                    onChange={(e) => {
                      setParamedicName(e.target.value);
                      clearError("paramedicName");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter paramedic name"
                    className={`h-9 ${errors.paramedicName ? "border-red-500" : ""}`}
                  />
                  {errors.paramedicName && (
                    <p className="text-sm text-red-500 mt-1">{errors.paramedicName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Paramedic Email <span className="text-red-500">*</span></Label>
                  <Input
                    type="email"
                    value={paramedicEmail}
                    onChange={(e) => {
                      setParamedicEmail(e.target.value);
                      clearError("paramedicEmail");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="paramedic@example.com"
                    className={`h-9 ${errors.paramedicEmail ? "border-red-500" : ""}`}
                  />
                  {errors.paramedicEmail && (
                    <p className="text-sm text-red-500 mt-1">{errors.paramedicEmail}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Paramedic Contact Number <span className="text-red-500">*</span></Label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-9">
                      +91
                    </span>
                    <Input
                      value={contactNumber1}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        const processedValue = digitsOnly.substring(0, 10);
                        setContactNumber1(processedValue);
                        clearError("contactNumber1");
                      }}
                      disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`h-9 rounded-l-none ${errors.contactNumber1 ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.contactNumber1 && (
                    <p className="text-sm text-red-500 mt-1">{errors.contactNumber1}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Doctor Name <span className="text-red-500">*</span></Label>
                  <Input
                    value={doctorName}
                    onChange={(e) => {
                      setDoctorName(e.target.value);
                      clearError("doctorName");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter doctor name"
                    className={`h-9 ${errors.doctorName ? "border-red-500" : ""}`}
                  />
                  {errors.doctorName && (
                    <p className="text-sm text-red-500 mt-1">{errors.doctorName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Hospital Name <span className="text-red-500">*</span></Label>
                  <Input
                    value={hospitalName}
                    onChange={(e) => {
                      setHospitalName(e.target.value);
                      clearError("hospitalName");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter hospital name"
                    className={`h-9 ${errors.hospitalName ? "border-red-500" : ""}`}
                  />
                  {errors.hospitalName && (
                    <p className="text-sm text-red-500 mt-1">{errors.hospitalName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Location of Hospital <span className="text-red-500">*</span></Label>
                  <Input
                    value={hospitalLocation}
                    onChange={(e) => {
                      setHospitalLocation(e.target.value);
                      clearError("hospitalLocation");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter hospital location"
                    className={`h-9 ${errors.hospitalLocation ? "border-red-500" : ""}`}
                  />
                  {errors.hospitalLocation && (
                    <p className="text-sm text-red-500 mt-1">{errors.hospitalLocation}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Kitbox Number <span className="text-red-500">*</span></Label>
                  <Input
                    value={kitboxNumber}
                    onChange={(e) => {
                      setKitboxNumber(e.target.value);
                      clearError("kitboxNumber");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter 10-digit alphanumeric kitbox number"
                    maxLength={10}
                    className={`h-9 ${errors.kitboxNumber ? "border-red-500" : ""}`}
                  />
                  {errors.kitboxNumber && (
                    <p className="text-sm text-red-500 mt-1">{errors.kitboxNumber}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Obstetrician Name <span className="text-red-500">*</span></Label>
                  <Input
                    value={obstetricianName}
                    onChange={(e) => {
                      setObstetricianName(e.target.value);
                      clearError("obstetricianName");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter obstetrician name"
                    className={`h-9 ${errors.obstetricianName ? "border-red-500" : ""}`}
                  />
                  {errors.obstetricianName && (
                    <p className="text-sm text-red-500 mt-1">{errors.obstetricianName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Sample Dispatch Method <span className="text-red-500">*</span></Label>
                  <Select value={sampleDispatchMethod} onValueChange={(value) => {
                    setSampleDispatchMethod(value);
                    clearError("sampleDispatchMethod");
                  }} disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}>
                    <SelectTrigger className={`h-9 ${errors.sampleDispatchMethod ? "border-red-500" : ""}`}>
                      <SelectValue placeholder="Select dispatch method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="by-road">By Road</SelectItem>
                      <SelectItem value="by-air">By Air</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.sampleDispatchMethod && (
                    <p className="text-sm text-red-500 mt-1">{errors.sampleDispatchMethod}</p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label className="font-semibold text-sm sm:text-base">Sample Dispatch Details</Label>
                  <Textarea
                    value={sampleDispatchDetails}
                    onChange={(e) => {
                      setSampleDispatchDetails(e.target.value);
                      clearError("sampleDispatchDetails");
                    }}
                    disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                    placeholder="Enter dispatch details (courier name, tracking number, etc.)"
                    rows={3}
                    className={errors.sampleDispatchDetails ? "border-red-500" : ""}
                  />
                  {errors.sampleDispatchDetails && (
                    <p className="text-sm text-red-500 mt-1">{errors.sampleDispatchDetails}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Contact Number 2</Label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-9">
                      +91
                    </span>
                    <Input
                      value={contactNumber2}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        const processedValue = digitsOnly.substring(0, 10);
                        setContactNumber2(processedValue);
                        clearError("contactNumber2");
                      }}
                      disabled={canViewCompletedStages || (paramedicCompleted && sampleCollectionCompleted)}
                      placeholder="9876543210 (Optional)"
                      maxLength={10}
                      className={`h-9 rounded-l-none ${errors.contactNumber2 ? "border-red-500" : ""}`}
                    />
                  </div>
                  {errors.contactNumber2 && (
                    <p className="text-sm text-red-500 mt-1">{errors.contactNumber2}</p>
                  )}
                </div>
              </div>

              {smsSent && (
                <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-300 dark:border-green-700">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="font-semibold text-green-800 dark:text-green-400">SMS Sent Successfully</p>
                        <p className="text-sm text-green-700 dark:text-green-500">SMS sent to the Paramedic and Client</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {!canViewCompletedStages && !(paramedicCompleted && sampleCollectionCompleted) && (
                <div className="flex justify-end">
                  <Button
                    onClick={handleProceedToSampleCollection}
                    size="sm"
                    className="w-auto"
                  >
                    {paramedicCompleted ? "Update & Proceed" : "Proceed to Sample Collection"}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sample Collection - Show only for SCELLCARE_TECHNICAL when paramedic completed */}
      {((isScellcareTechnical && paramedicCompleted) || adminStageVisibility.sample || (canViewCompletedStages && sampleCollectionCompleted)) && (
        <Card ref={sampleCollectionRef} className={(sampleCollectionCompleted && technicalDataSaved) ? "border-green-200 bg-green-50/30 dark:bg-green-950/10" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Sample Collection
              {sampleCollectionCompleted && (
                <>
                  <Check className="w-5 h-5 text-green-500" />
                  <span className="text-xs font-normal text-blue-600 dark:text-blue-400 ml-auto">
                    {canViewCompletedStages || technicalDataSaved || currentLead?.status === "Generated PDF" ? "(Completed - View Only)" : "(Completed - Editable)"}
                  </span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3 sm:space-y-4">
              <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Sample Collection Details</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Date Of Delivery <span className="text-red-500">*</span></Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className={`w-full justify-start h-9 ${errors.dateOfDelivery ? "border-red-500" : ""}`} 
                        disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateOfDelivery ? format(dateOfDelivery, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar 
                        mode="single" 
                        selected={dateOfDelivery} 
                        onSelect={(date) => {
                          setDateOfDelivery(date);
                          clearError("dateOfDelivery");
                        }} 
                        disabled={(date) => date > new Date()}
                        initialFocus 
                        className="pointer-events-auto" 
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.dateOfDelivery && (
                    <p className="text-sm text-red-500 mt-1">{errors.dateOfDelivery}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Time of Delivery <span className="text-red-500">*</span></Label>
                  <Input
                    type="time"
                    value={timeOfDelivery}
                    onChange={(e) => {
                      setTimeOfDelivery(e.target.value);
                      clearError("timeOfDelivery");
                    }}
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    className={`h-9 text-sm sm:text-base ${errors.timeOfDelivery ? "border-red-500" : ""}`}
                  />
                  {errors.timeOfDelivery && (
                    <p className="text-xs sm:text-sm text-red-500 mt-1">{errors.timeOfDelivery}</p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label className="font-semibold text-sm sm:text-base">Time Interval between delivery and cord Blood collection in Minutes <span className="text-red-500">*</span></Label>
                  <Input
                    type="number"
                    value={timeInterval}
                    onChange={(e) => {
                      setTimeInterval(e.target.value);
                      clearError("timeInterval");
                    }}
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    placeholder="Enter time in minutes"
                    className={`h-9 ${errors.timeInterval ? "border-red-500" : ""}`}
                  />
                  {errors.timeInterval && (
                    <p className="text-sm text-red-500 mt-1">{errors.timeInterval}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Nature of Delivery <span className="text-red-500">*</span></Label>
                  <RadioGroup 
                    value={natureOfDelivery} 
                    onValueChange={(value) => {
                      setNatureOfDelivery(value);
                      clearError("natureOfDelivery");
                    }} 
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    className={errors.natureOfDelivery ? "rounded-lg border border-red-500 p-2" : ""}
                  >
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="normal" id="pregnancy-normal" />
                      <Label htmlFor="pregnancy-normal" className="cursor-pointer flex-1">Normal</Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="caesarean" id="pregnancy-caesarean" />
                      <Label htmlFor="pregnancy-caesarean" className="cursor-pointer flex-1">Caesarean</Label>
                    </div>
                  </RadioGroup>
                  {errors.natureOfPregnancy && (
                    <p className="text-sm text-red-500 mt-1">{errors.natureOfPregnancy}</p>
                  )}
                </div>


                <div className="space-y-2 sm:col-span-2">
                  <Label className="font-semibold text-sm sm:text-base">Nature of Collection of cord blood and cord tissue <span className="text-red-500">*</span></Label>
                  <RadioGroup 
                    value={natureOfCollection} 
                    onValueChange={(value) => {
                      setNatureOfCollection(value);
                      clearError("natureOfCollection");
                    }} 
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    className={errors.natureOfCollection ? "rounded-lg border border-red-500 p-2" : ""}
                  >
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="before" id="collection-before" />
                      <Label htmlFor="collection-before" className="cursor-pointer flex-1">Before Placental Delivery</Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="after" id="collection-after" />
                      <Label htmlFor="collection-after" className="cursor-pointer flex-1">After Placental Delivery</Label>
                    </div>
                  </RadioGroup>
                  {errors.natureOfCollection && (
                    <p className="text-sm text-red-500 mt-1">{errors.natureOfCollection}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Gender of Baby <span className="text-red-500">*</span></Label>
                  <RadioGroup 
                    value={sexOfBaby} 
                    onValueChange={(value) => {
                      setSexOfBaby(value);
                      clearError("sexOfBaby");
                    }} 
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    className={errors.sexOfBaby ? "rounded-lg border border-red-500 p-2" : ""}
                  >
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="male" id="sex-male" />
                      <Label htmlFor="sex-male" className="cursor-pointer flex-1">Male</Label>
                    </div>
                    <div className="flex items-center space-x-2 p-2 rounded-lg border">
                      <RadioGroupItem value="female" id="sex-female" />
                      <Label htmlFor="female" className="cursor-pointer flex-1">Female</Label>
                    </div>
                  </RadioGroup>
                  {errors.sexOfBaby && (
                    <p className="text-sm text-red-500 mt-1">{errors.sexOfBaby}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Weight of the baby in Kgs <span className="text-red-500">*</span></Label>
                   <Input
                    type="text" // Use text to allow manual decimal control
                    inputMode="decimal" // Hint for mobile keyboards
                    value={babyWeight}
                    onChange={handleBabyWeightChange} // Use custom handler
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    placeholder="e.g., 3.2 or 4"
                    className={`h-9 ${errors.babyWeight ? "border-red-500" : ""}`}
                  />
                  {errors.babyWeight && (
                    <p className="text-sm text-red-500 mt-1">{errors.babyWeight}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Hospital Name<span className="text-red-500">*</span></Label>
                  <Input
                    value={deliveryHospitalName}
                    onChange={(e) => {
                      setDeliveryHospitalName(e.target.value);
                      clearError("deliveryHospitalName");
                    }}
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    placeholder="Enter hospital name"
                    className={`h-9 ${errors.deliveryHospitalName ? "border-red-500" : ""}`}
                  />
                  {errors.deliveryHospitalName && (
                    <p className="text-sm text-red-500 mt-1">{errors.deliveryHospitalName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-sm sm:text-base">Hospital City <span className="text-red-500">*</span></Label>
                  <Input
                    value={hospitalCity}
                    onChange={(e) => {
                      setHospitalCity(e.target.value);
                      clearError("hospitalCity");
                    }}
                    disabled={canViewCompletedStages || (sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF"}
                    placeholder="Enter hospital city"
                    className={`h-9 ${errors.hospitalCity ? "border-red-500" : ""}`}
                  />
                  {errors.hospitalCity && (
                    <p className="text-sm text-red-500 mt-1">{errors.hospitalCity}</p>
                  )}
                </div>

              </div>

              {!canViewCompletedStages && !((sampleCollectionCompleted && technicalDataSaved) || currentLead?.status === "Generated PDF") && (
                <div className="flex justify-end">
                  <Button
                    onClick={handleProceedToTechnicalTeam}
                    size="sm"
                    className="w-auto"
                  >
                    {sampleCollectionCompleted ? "Update & Proceed" : "Proceed to Technical Team Processing"}
                  </Button>
                </div>
              )}

              {sampleCollectionCompleted && (
                <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-300 dark:border-green-700">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="font-semibold text-green-800 dark:text-green-400">Sample Collection Complete</p>
                        <p className="text-sm text-green-700 dark:text-green-500">Mail sent to Technical & Sales Head</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Technical Team Processing - Show only for SCELLCARE_TECHNICAL when sample collection is completed */}
      {((isScellcareTechnical && sampleCollectionCompleted) || adminStageVisibility.technical || (canViewCompletedStages && technicalDataSaved)) && (
        <Card ref={technicalProcessingRef}>
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base sm:text-lg md:text-xl">
                <span className="break-words">Technical Team Processing - Certificate Data</span>
                {reportGenerated && <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 shrink-0" />}
              </CardTitle>
              {reportGenerated && (
                <div className="flex flex-wrap items-center gap-2">
                  {isScellcareTechnical && (
                  <Button 
                    onClick={() => {
                      technicalEditOverrideRef.current = true;
                      setTechnicalDataSaved(false);
                      setReportGenerated(false);
                      setReportLink(null);
                      setErrors({}); // Clear errors when editing
                      setCurrentLead((prev) =>
                        prev
                          ? {
                              ...prev,
                              technical_processing: {
                                ...(prev.technical_processing || {}),
                                report_generated: false,
                                report_link: undefined,
                              },
                              technical_report_link: undefined,
                            }
                          : prev
                      );
                    }}
                    variant="outline"
                    size="sm"
                    className="w-auto text-xs sm:text-sm"
                  >
                    Edit
                  </Button>
                  )}
                  {/* {reportLink && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-auto"
                      onClick={() => window.open(reportLink, "_blank", "noopener,noreferrer")}
                    >
                      View Report
                    </Button>
                  )} */}
                  {isScellcareTechnical && (
                  <Button 
                    onClick={handleGeneratePDF}
                    size="sm"
                    className="w-auto text-xs sm:text-sm"
                    disabled={reportGenerationLoading}
                  >
                    {reportGenerationLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                        <span className="hidden xs:inline">Regenerating...</span>
                        <span className="xs:hidden">...</span>
                      </span>
                    ) : (
                      <span>
                        <span className="hidden xs:inline">Regenerate Report</span>
                        <span className="xs:hidden">Regenerate</span>
                      </span>
                    )}
                  </Button>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-6">

              {/* Sample Reception at Lab */}
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Sample received at lab</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Date & Time <span className="text-red-500">*</span></Label>
                    <Input
                      type="datetime-local"
                      value={sampleReceivedDateTime}
                      onChange={(e) => {
                        setSampleReceivedDateTime(e.target.value);
                        clearError("sampleReceivedDateTime");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      className={`h-9 ${errors.sampleReceivedDateTime ? "border-red-500" : ""}`}
                    />
                    {errors.sampleReceivedDateTime && (
                      <p className="text-sm text-red-500 mt-1">{errors.sampleReceivedDateTime}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Received by <span className="text-red-500">*</span></Label>
                    <Input
                      value={receivedBy}
                      onChange={(e) => {
                        setReceivedBy(e.target.value);
                        clearError("receivedBy");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter receiver name"
                      className={`h-9 ${errors.receivedBy ? "border-red-500" : ""}`}
                    />
                    {errors.receivedBy && (
                      <p className="text-sm text-red-500 mt-1">{errors.receivedBy}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Source received by <span className="text-red-500">*</span></Label>
                    <Input
                      value={sourceReceivedBy}
                      onChange={(e) => {
                        setSourceReceivedBy(e.target.value);
                        clearError("sourceReceivedBy");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter source name"
                      className={`h-9 ${errors.sourceReceivedBy ? "border-red-500" : ""}`}
                    />
                    {errors.sourceReceivedBy && (
                      <p className="text-sm text-red-500 mt-1">{errors.sourceReceivedBy}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Sample Temperature <span className="text-red-500">*</span></Label>
                    <Input
                      value={kitboxTemperature}
                      onChange={(e) => {
                        setKitboxTemperature(e.target.value);
                        clearError("kitboxTemperature");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 2-8°C"
                      className={`h-9 ${errors.kitboxTemperature ? "border-red-500" : ""}`}
                    />
                    {errors.kitboxTemperature && (
                      <p className="text-sm text-red-500 mt-1">{errors.kitboxTemperature}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Kitbox Number <span className="text-red-500">*</span></Label>
                    <Input
                      value={kitboxNumber}
                      onChange={(e) => {
                        setKitboxNumber(e.target.value);
                        clearError("kitboxNumber");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter kitbox number"
                      className={`h-9 ${errors.kitboxNumber ? "border-red-500" : ""}`}
                    />
                    {errors.kitboxNumber && (
                      <p className="text-sm text-red-500 mt-1">{errors.kitboxNumber}</p>
                    )}
                  </div>
                </div>

                <div className={`space-y-3 sm:space-y-4 ${(errors.contents || errors.receivedVolume) ? "rounded-lg border border-red-500 p-3" : ""}`}>
                  <h4 className="text-sm sm:text-md font-semibold">Contents <span className="text-red-500">*</span></h4>
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="bloodBag"
                        checked={bloodBag}
                        onChange={(e) => {
                          setBloodBag(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="bloodBag" className="cursor-pointer">Blood sample</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="gelPacks"
                        checked={gelPacks}
                        onChange={(e) => {
                          setGelPacks(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="gelPacks" className="cursor-pointer">Gel Packs</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="cordTissue"
                        checked={cordTissue}
                        onChange={(e) => {
                          setCordTissue(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="cordTissue" className="cursor-pointer">Cord Tissue</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="maternalBlood"
                        checked={maternalBlood}
                        onChange={(e) => {
                          setMaternalBlood(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="maternalBlood" className="cursor-pointer">Maternal Blood</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="checklistDulyFilled"
                        checked={checklistDulyFilled}
                        onChange={(e) => {
                          setChecklistDulyFilled(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="checklistDulyFilled" className="cursor-pointer">Checklist duly filled</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="edta"
                        checked={edta}
                        onChange={(e) => {
                          setEdta(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="edta" className="cursor-pointer">EDTA</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="serumVial"
                        checked={serumVial}
                        onChange={(e) => {
                          setSerumVial(e.target.checked);
                          clearError("contents");
                        }}
                        disabled={canViewCompletedStages || isTechnicalViewMode}
                        className="h-4 w-4"
                      />
                      <Label htmlFor="serumVial" className="cursor-pointer">Serum Vial</Label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Received volume <span className="text-red-500">*</span></Label>
                    <Input
                      value={receivedVolume}
                      onChange={(e) => {
                        setReceivedVolume(e.target.value);
                        clearError("receivedVolume");
                        if (bloodBag || gelPacks || cordTissue || maternalBlood || checklistDulyFilled || edta || serumVial) clearError("contents");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter received volume"
                      className={`h-9 max-w-xs ${errors.receivedVolume ? "border-red-500" : ""}`}
                    />
                    {errors.receivedVolume && (
                      <p className="text-sm text-red-500 mt-1">{errors.receivedVolume}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Sample - Accepted or Rejected <span className="text-red-500">*</span></Label>
                    <RadioGroup 
                      value={sampleStatus} 
                      onValueChange={(value: 'accepted' | 'rejected') => {
                        setSampleStatus(value);
                        clearError("sampleStatus");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      className={`flex gap-4 ${errors.sampleStatus ? "border border-red-500 rounded-lg p-2" : ""}`}
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="accepted" id="sample-accepted" />
                        <Label htmlFor="sample-accepted" className="cursor-pointer">Accepted</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="rejected" id="sample-rejected" />
                        <Label htmlFor="sample-rejected" className="cursor-pointer">Rejected</Label>
                      </div>
                    </RadioGroup>
                    {errors.sampleStatus && (
                      <p className="text-sm text-red-500 mt-1">{errors.sampleStatus}</p>
                    )}
                  </div>
                  {errors.contents && (
                    <p className="text-sm text-red-500 mt-1">{errors.contents}</p>
                  )}
                </div>
              </div>
              
              {/* Basic Certificate Information */}
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Certificate Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Mother Name <span className="text-red-500">*</span></Label>
                    <Input
                      value={motherName}
                      onChange={(e) => {
                        setMotherName(e.target.value);
                        clearError("motherName");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter mother's name"
                      className={`h-9 ${errors.motherName ? "border-red-500" : ""}`}
                    />
                    {errors.motherName && (
                      <p className="text-sm text-red-500 mt-1">{errors.motherName}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Father Name <span className="text-red-500">*</span></Label>
                    <Input
                      value={fatherName}
                      onChange={(e) => {
                        setFatherName(e.target.value);
                        clearError("fatherName");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="Enter father's name"
                      className={`h-9 ${errors.fatherName ? "border-red-500" : ""}`}
                    />
                    {errors.fatherName && (
                      <p className="text-sm text-red-500 mt-1">{errors.fatherName}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Sample Received Date <span className="text-red-500">*</span></Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className={`w-full justify-start h-9 ${errors.sampleProcessedDate ? "border-red-500" : ""}`} 
                          disabled={canViewCompletedStages || isTechnicalViewMode}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {sampleReceivedDate ? format(sampleReceivedDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar 
                          mode="single" 
                          selected={sampleReceivedDate} 
                          onSelect={(date) => {
                            setSampleReceivedDate(date);
                            clearError("sampleReceivedDate");
                          }} 
                          disabled={(date) => date > new Date()}
                          initialFocus 
                          className="pointer-events-auto" 
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.sampleReceivedDate && (
                      <p className="text-sm text-red-500 mt-1">{errors.sampleReceivedDate}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Sample Processed Date <span className="text-red-500">*</span></Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className={`w-full justify-start h-9 ${errors.sampleProcessedDate ? "border-red-500" : ""}`} 
                          disabled={canViewCompletedStages || isTechnicalViewMode}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {sampleProcessedDate ? format(sampleProcessedDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar 
                          mode="single" 
                          selected={sampleProcessedDate} 
                          onSelect={(date) => {
                            setSampleProcessedDate(date);
                            clearError("sampleProcessedDate");
                          }} 
                          disabled={(date) => date > new Date()}
                          initialFocus 
                          className="pointer-events-auto" 
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.sampleProcessedDate && (
                      <p className="text-sm text-red-500 mt-1">{errors.sampleProcessedDate}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">CD34+ Cell Count/uL <span className="text-red-500">*</span></Label>
                    <Input
                      type="number"
                      value={cd34CellCount}
                      onChange={(e) => {
                        setCd34CellCount(e.target.value);
                        clearError("cd34CellCount");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 33"
                      className={`h-9 ${errors.cd34CellCount ? "border-red-500" : ""}`}
                    />
                    {errors.cd34CellCount && (
                      <p className="text-sm text-red-500 mt-1">{errors.cd34CellCount}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Viability of CD34+ Cells (%) <span className="text-red-500">*</span></Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={cd34Viability}
                      onChange={(e) => {
                        setCd34Viability(e.target.value);
                        clearError("cd34Viability");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 89.42%"
                      className={`h-9 ${errors.cd34Viability ? "border-red-500" : ""}`}
                    />
                    {errors.cd34Viability && (
                      <p className="text-sm text-red-500 mt-1">{errors.cd34Viability}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Date <span className="text-red-500">*</span></Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className={`w-full justify-start h-9 ${errors.cryopreservationDate ? "border-red-500" : ""}`} 
                          disabled={canViewCompletedStages || isTechnicalViewMode}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {cryopreservationDate ? format(cryopreservationDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar 
                          mode="single" 
                          selected={cryopreservationDate} 
                          onSelect={(date) => {
                            setCryopreservationDate(date);
                            clearError("cryopreservationDate");
                            // Clear remarks error when date changes
                            if (errors.cryopreservationRemarks) {
                              clearError("cryopreservationRemarks");
                            }
                          }} 
                          disabled={(date) => date > new Date()}
                          initialFocus 
                          className="pointer-events-auto" 
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.cryopreservationDate && (
                      <p className="text-sm text-red-500 mt-1">{errors.cryopreservationDate}</p>
                    )}
                  </div>

                  {/* Cryopreservation Remarks - Show if more than 72 hours from sample_collected_date_time */}
                  {(() => {
                    const hasRemarks = (currentLead as any)?.technical_processing?.cryopreservation_remarks;
                    
                    // If in view mode and remarks exist, show them (regardless of other conditions)
                    if (isTechnicalViewMode && hasRemarks) {
                      return (
                        <div className="space-y-2 p-4 bg-muted/30 rounded-lg border">
                          <Label className="font-semibold text-sm sm:text-base">
                            Cryopreservation Remarks
                          </Label>
                          <div className="bg-background rounded-md p-3 border">
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                              {(currentLead as any).technical_processing.cryopreservation_remarks}
                            </p>
                          </div>
                        </div>
                      );
                    }
                    
                    // For editing mode: if remarks exist, always show the field for editing
                    if (hasRemarks && !isTechnicalViewMode) {
                      return (
                        <div className="space-y-2 p-4 bg-muted/30 border rounded-lg">
                          <Label className="font-semibold text-sm sm:text-base">
                            Remarks for Delay (More than 72 hours)
                          </Label>
                          <Textarea
                            value={cryopreservationRemarks}
                            onChange={(e) => {
                              setCryopreservationRemarks(e.target.value);
                              clearError("cryopreservationRemarks");
                            }}
                            disabled={canViewCompletedStages || isTechnicalViewMode}
                            placeholder="Please explain why the cryopreservation is more than 72 hours from sample collection date..."
                            rows={4}
                            maxLength={500}
                            className={errors.cryopreservationRemarks ? "border-red-500" : ""}
                          />
                          {errors.cryopreservationRemarks && (
                            <p className="text-sm text-red-500 mt-1">{errors.cryopreservationRemarks}</p>
                          )}
                          <p className="text-xs text-muted-foreground">{cryopreservationRemarks.length}/500 characters</p>
                        </div>
                      );
                    }
                    
                    // For editing mode, check 72-hour condition only if status is "Technical Processing" and sample_collected_date_time exists
                    if (currentLead?.status !== "Technical Processing" || !(currentLead as any)?.sample_collected_date_time) {
                      return null;
                    }

                    const sampleCollectedDateTime = new Date((currentLead as any).sample_collected_date_time);
                    const currentTime = new Date();
                    const selectedCryoDate = cryopreservationDate;
                    
                    // Calculate 72 hours in milliseconds
                    const seventyTwoHours = 72 * 60 * 60 * 1000;
                    
                    // Check if current time is more than 72 hours from sample_collected_date_time
                    const timeDiffFromCollection = currentTime.getTime() - sampleCollectedDateTime.getTime();
                    const isCurrentTimeMoreThan72Hrs = timeDiffFromCollection > seventyTwoHours;
                    
                    // Check if selected cryopreservation date is more than 72 hours from sample_collected_date_time
                    let isSelectedDateMoreThan72Hrs = false;
                    if (selectedCryoDate) {
                      const selectedDateStart = new Date(selectedCryoDate);
                      selectedDateStart.setHours(0, 0, 0, 0);
                      const collectionDateStart = new Date(sampleCollectedDateTime);
                      collectionDateStart.setHours(0, 0, 0, 0);
                      const dateDiff = selectedDateStart.getTime() - collectionDateStart.getTime();
                      isSelectedDateMoreThan72Hrs = dateDiff > seventyTwoHours;
                    }
                    
                    const showRemarks = isCurrentTimeMoreThan72Hrs || isSelectedDateMoreThan72Hrs;
                    
                    // If 72-hour condition is not met, don't show the field
                    if (!showRemarks) return null;
                    
                    // Determine if remarks are required (only when 72-hour condition is met)
                    const isRemarksRequired = showRemarks;
                    
                    return (
                      <div className={`space-y-2 p-4 ${showRemarks ? 'bg-yellow-50/50 dark:bg-yellow-950/10 border border-yellow-200 dark:border-yellow-800' : 'bg-muted/30 border'} rounded-lg`}>
                        <Label className="font-semibold text-sm sm:text-base">
                          Remarks for Delay (More than 72 hours) {isRemarksRequired && <span className="text-red-500">*</span>}
                        </Label>
                        {showRemarks && (
                          <p className="text-xs text-muted-foreground mb-2">
                            {isCurrentTimeMoreThan72Hrs && isSelectedDateMoreThan72Hrs
                              ? "Current time and selected date are more than 72 hours from sample collection date. Please provide remarks."
                              : isCurrentTimeMoreThan72Hrs
                              ? "Current time is more than 72 hours from sample collection date. Please provide remarks."
                              : "Selected cryopreservation date is more than 72 hours from sample collection date. Please provide remarks."}
                          </p>
                        )}
                        <Textarea
                          value={cryopreservationRemarks}
                          onChange={(e) => {
                            setCryopreservationRemarks(e.target.value);
                            clearError("cryopreservationRemarks");
                          }}
                          disabled={canViewCompletedStages || isTechnicalViewMode}
                          placeholder="Please explain why the cryopreservation is more than 72 hours from sample collection date..."
                          rows={4}
                          maxLength={500}
                          className={errors.cryopreservationRemarks ? "border-red-500" : ""}
                        />
                        {errors.cryopreservationRemarks && (
                          <p className="text-sm text-red-500 mt-1">{errors.cryopreservationRemarks}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{cryopreservationRemarks.length}/500 characters</p>
                      </div>
                    );
                  })()}

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Expiry <span className="text-red-500">*</span></Label>
                    <Input
                      value={cryopreservationExpiry}
                      onChange={(e) => {
                        setCryopreservationExpiry(e.target.value);
                        clearError("cryopreservationExpiry");
                      }}
                      disabled={true}
                      placeholder="e.g., Life Time Of The Baby"
                      className={`h-9 ${errors.cryopreservationExpiry ? "border-red-500" : ""}`}
                    />
                    {errors.cryopreservationExpiry && (
                      <p className="text-sm text-red-500 mt-1">{errors.cryopreservationExpiry}</p>
                    )}
                  </div>
                </div>
              </div>

              

              {/* Maternal & Cord Blood Screening */}
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Maternal & Cord Blood Screening</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">HIV I & II <span className="text-red-500">*</span></Label>
                    <Select
                      value={hivTest} 
                      onValueChange={(value) => {
                        setHivTest(value);
                        clearError("hivTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.hivTest ? "border-red-500" : ""} ${
                          hivTest === "reactive"
                            ? "text-red-600 font-bold"
                            : hivTest === "non-reactive"
                              ? "text-emerald-600 font-bold"
                              : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="reactive">Reactive</SelectItem>
                        <SelectItem value="non-reactive">Non-Reactive</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.hivTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.hivTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">HBsAg <span className="text-red-500">*</span></Label>
                    <Select
                      value={hbsagTest} 
                      onValueChange={(value) => {
                        setHbsagTest(value);
                        clearError("hbsagTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.hbsagTest ? "border-red-500" : ""} ${
                          hbsagTest === "positive" ? "text-red-600 font-bold" : hbsagTest === "negative" ? "text-emerald-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.hbsagTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.hbsagTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">HCV <span className="text-red-500">*</span></Label>
                    <Select
                      value={hcvTest} 
                      onValueChange={(value) => {
                        setHcvTest(value);
                        clearError("hcvTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.hcvTest ? "border-red-500" : ""} ${
                          hcvTest === "positive" ? "text-red-600 font-bold" : hcvTest === "negative" ? "text-emerald-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.hcvTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.hcvTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">VDRL <span className="text-red-500">*</span></Label>
                    <Select
                      value={vdrlTest} 
                      onValueChange={(value) => {
                        setVdrlTest(value);
                        clearError("vdrlTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger className={`h-9 ${errors.vdrlTest ? "border-red-500" : ""} ${
                          vdrlTest === "reactive" ? "text-red-600 font-bold" : vdrlTest === "non-reactive" ? "text-emerald-600 font-bold" : ""
                        }`}>
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="reactive">Reactive</SelectItem>
                        <SelectItem value="non-reactive">Non-Reactive</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.vdrlTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.vdrlTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">CMV IgM <span className="text-red-500">*</span></Label>
                    <Select
                      value={cmvIgMTest} 
                      onValueChange={(value) => {
                        setCmvIgMTest(value);
                        clearError("cmvIgMTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.cmvIgMTest ? "border-red-500" : ""} ${
                          cmvIgMTest === "positive" ? "text-red-600 font-bold" : cmvIgMTest === "negative" ? "text-emerald-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.cmvIgMTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.cmvIgMTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">HTLV <span className="text-red-500">*</span></Label>
                    <Select
                      value={htlvTest} 
                      onValueChange={(value) => {
                        setHtlvTest(value);
                        clearError("htlvTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.htlvTest ? "border-red-500" : ""} ${
                          htlvTest === "positive" ? "text-red-600 font-bold" : htlvTest === "negative" ? "text-emerald-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.htlvTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.htlvTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Malaria Antigen <span className="text-red-500">*</span></Label>
                    <Select
                      value={malariaTest} 
                      onValueChange={(value) => {
                        setMalariaTest(value);
                        clearError("malariaTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.malariaTest ? "border-red-500" : ""} ${
                          malariaTest === "positive" ? "text-red-600 font-bold" : malariaTest === "negative" ? "text-emerald-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.malariaTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.malariaTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Pre Sterility Test <span className="text-red-500">*</span></Label>
                    <Select
                      value={preSterilityTest} 
                      onValueChange={(value) => {
                        setPreSterilityTest(value);
                        clearError("preSterilityTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.preSterilityTest ? "border-red-500" : ""} ${
                          preSterilityTest === "sterile" ? "text-emerald-600 font-bold" : preSterilityTest === "non-sterile" ? "text-red-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sterile">Sterile</SelectItem>
                        <SelectItem value="non-sterile">Non-Sterile</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.preSterilityTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.preSterilityTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Post Sterility Test <span className="text-red-500">*</span></Label>
                    <Select
                      value={postSterilityTest} 
                      onValueChange={(value) => {
                        setPostSterilityTest(value);
                        clearError("postSterilityTest");
                      }} 
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                    >
                      <SelectTrigger
                        className={`h-9 ${errors.postSterilityTest ? "border-red-500" : ""} ${
                          postSterilityTest === "sterile" ? "text-emerald-600 font-bold" : postSterilityTest === "non-sterile" ? "text-red-600 font-bold" : ""
                        }`}
                      >
                        <SelectValue placeholder="Select result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sterile">Sterile</SelectItem>
                        <SelectItem value="non-sterile">Non-Sterile</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.postSterilityTest && (
                      <p className="text-sm text-red-500 mt-1">{errors.postSterilityTest}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Total Cell Count /uL <span className="text-red-500">*</span></Label>
                    <Input
                      type="number"
                      value={totalCellCount}
                      onChange={(e) => {
                        setTotalCellCount(e.target.value);
                        clearError("totalCellCount");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 22,500"
                      className={`h-9 ${errors.totalCellCount ? "border-red-500" : ""}`}
                    />
                    {errors.totalCellCount && (
                      <p className="text-sm text-red-500 mt-1">{errors.totalCellCount}</p>
                    )}
                  </div>
                </div>

                {/* Interpretation Remarks */}
                <div className="space-y-2 mt-4">
                  <Label className="font-semibold text-sm sm:text-base">Remarks (Interpretation)</Label>
                  <Textarea
                    value={interpretationRemarks}
                    onChange={(e) => {
                      setInterpretationRemarks(e.target.value);
                      clearError("interpretationRemarks");
                    }}
                    disabled={canViewCompletedStages || isTechnicalViewMode}
                    placeholder="Enter interpretation remarks..."
                    rows={4}
                    maxLength={1000}
                    className={errors.interpretationRemarks ? "border-red-500" : ""}
                  />
                  {errors.interpretationRemarks && (
                    <p className="text-sm text-red-500 mt-1">{errors.interpretationRemarks}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{interpretationRemarks.length}/1000 characters</p>
                </div>
              </div>

              {/* Sample Accountability & Storage Details */}
              <div className="space-y-3 sm:space-y-4">
                <h3 className="text-base sm:text-lg font-semibold border-b pb-2 text-primary">Sample Accountability & Storage Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Collected Cord Blood Volume <span className="text-red-500">*</span></Label>
                    <Input
                      value={collectedVolume}
                      onChange={(e) => {
                        setCollectedVolume(e.target.value);
                        clearError("collectedVolume");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 30ML"
                      className={`h-9 ${errors.collectedVolume ? "border-red-500" : ""}`}
                    />
                    {errors.collectedVolume && (
                      <p className="text-sm text-red-500 mt-1">{errors.collectedVolume}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Final Storage Product Volume <span className="text-red-500">*</span></Label>
                    <Input
                      value={finalStorageVolume}
                      onChange={(e) => {
                        setFinalStorageVolume(e.target.value);
                        clearError("finalStorageVolume");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 30 ML"
                      className={`h-9 ${errors.finalStorageVolume ? "border-red-500" : ""}`}
                    />
                    {errors.finalStorageVolume && (
                      <p className="text-sm text-red-500 mt-1">{errors.finalStorageVolume}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Product Storage Plan <span className="text-red-500">*</span></Label>
                    <Input
                      value={storagePlan}
                      disabled={true}
                      placeholder="e.g., Life Time"
                      className={`h-9 ${errors.storagePlan ? "border-red-500" : ""}`}
                    />
                    {errors.storagePlan && (
                      <p className="text-sm text-red-500 mt-1">{errors.storagePlan}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Tank No. <span className="text-red-500">*</span></Label>
                    <Input
                      value={storageTankNo}
                      onChange={(e) => {
                        setStorageTankNo(e.target.value);
                        clearError("storageTankNo");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 2"
                      className={`h-9 ${errors.storageTankNo ? "border-red-500" : ""}`}
                    />
                    {errors.storageTankNo && (
                      <p className="text-sm text-red-500 mt-1">{errors.storageTankNo}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Quadrant No. <span className="text-red-500">*</span></Label>
                    <Input
                      value={storageQuadrantNo}
                      onChange={(e) => {
                        setStorageQuadrantNo(e.target.value);
                        clearError("storageQuadrantNo");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., A"
                      className={`h-9 ${errors.storageQuadrantNo ? "border-red-500" : ""}`}
                    />
                    {errors.storageQuadrantNo && (
                      <p className="text-sm text-red-500 mt-1">{errors.storageQuadrantNo}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Frame No. <span className="text-red-500">*</span></Label>
                    <Input
                      value={storageFrameNo}
                      onChange={(e) => {
                        setStorageFrameNo(e.target.value);
                        clearError("storageFrameNo");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 3"
                      className={`h-9 ${errors.storageFrameNo ? "border-red-500" : ""}`}
                    />
                    {errors.storageFrameNo && (
                      <p className="text-sm text-red-500 mt-1">{errors.storageFrameNo}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="font-semibold text-sm sm:text-base">Cryopreservation Slot No. <span className="text-red-500">*</span></Label>
                    <Input
                      value={storageSlotNo}
                      onChange={(e) => {
                        setStorageSlotNo(e.target.value);
                        clearError("storageSlotNo");
                      }}
                      disabled={canViewCompletedStages || isTechnicalViewMode}
                      placeholder="e.g., 1"
                      className={`h-9 ${errors.storageSlotNo ? "border-red-500" : ""}`}
                    />
                    {errors.storageSlotNo && (
                      <p className="text-sm text-red-500 mt-1">{errors.storageSlotNo}</p>
                    )}
                  </div>
                </div>
              </div>

              {!technicalDataSaved ? (
                <div className="flex justify-end">
                  <Button 
                    onClick={handleSaveTechnicalData}
                    size="sm"
                    className="w-auto"
                  >
                    Save
                  </Button>
                </div>
              ) : !reportGenerated ? (
                isScellcareTechnical ? (
                  <div className="flex justify-end gap-2">
                    <Button 
                      onClick={() => {
                        technicalEditOverrideRef.current = true;
                        setTechnicalDataSaved(false);
                        setErrors({}); // Clear errors when editing
                      }}
                      variant="outline"
                      size="sm"
                      className="w-auto"
                    >
                      Edit
                    </Button>
                    <Button 
                      onClick={handleGeneratePDF}
                      size="sm"
                      className="w-auto"
                      disabled={reportGenerationLoading}
                    >
                      {reportGenerationLoading ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </span>
                      ) : (
                        "Generate PDF"
                      )}
                    </Button>
                  </div>
                ) : null
              ) : (
                <div className="space-y-4">
                  <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-300 dark:border-green-700">
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-3">
                        <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
                        <div>
                          <p className="font-semibold text-green-800 dark:text-green-400">Report Generated Successfully</p>
                          <p className="text-sm text-green-700 dark:text-green-500">Report has been sent to sales and client</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Schedule Appointment Modal */}
      <Dialog open={showScheduleModal} onOpenChange={setShowScheduleModal}>
        <DialogContent className="w-[95vw] max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Schedule Appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4">
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Appointment Date <span className="text-red-500">*</span></Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full justify-start h-9 text-xs sm:text-sm">
                    <CalendarIcon className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    {appointmentDate ? format(appointmentDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={appointmentDate}
                    onSelect={setAppointmentDate}
                    // Earlier behavior (current & future dates only):
                    // disabled={(date) => date < startOfDay(new Date())}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Appointment Type <span className="text-red-500">*</span></Label>
              <Select value={appointmentType} onValueChange={setAppointmentType}>
                <SelectTrigger className="h-9 text-xs sm:text-sm">
                  <SelectValue placeholder="Select appointment type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in-person">In Person</SelectItem>
                  <SelectItem value="on-call">On a Call</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-2">
                <Label className="text-xs sm:text-sm">Time <span className="text-red-500">*</span></Label>
                <Input
                  type="time"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  className="h-9 text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs sm:text-sm">Place <span className="text-red-500">*</span></Label>
                <Input
                  value={appointmentPlace}
                  onChange={(e) => setAppointmentPlace(e.target.value)}
                  placeholder="Enter meeting place"
                  className="h-9 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col xs:flex-row gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowScheduleModal(false)} className="flex-1 text-xs sm:text-sm">
                Cancel
              </Button>
              <Button onClick={handleScheduleAppointment} size="sm" className="flex-1 text-xs sm:text-sm">
                Schedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Preview Modal */}
      <Dialog open={showImagePreview} onOpenChange={setShowImagePreview}>
        <DialogContent className="w-[95vw] sm:w-full max-w-2xl p-0 bg-white rounded-lg flex flex-col items-center justify-center" style={{ maxHeight: '95vh', height: 'auto', overflow: 'visible' }}>
          <div className="w-full flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 px-3 sm:px-4 pt-3 sm:pt-4">
            <DialogTitle className="text-base sm:text-lg">Document Preview</DialogTitle>
            <div className="flex gap-2 items-start w-full sm:w-auto">
              <Button 
                onClick={() => window.open(imagePreviewUrl || '', '_blank')}
                disabled={!imagePreviewUrl}
                variant="secondary"
                size="sm"
                className="flex-1 sm:flex-none text-xs sm:text-sm sm:ml-2"
                style={{ marginRight: 30 }}
              >
                Open in New Tab
              </Button>
            </div>
          </div>
          <div className="flex justify-center items-center w-full p-3 sm:p-4" style={{ minHeight: '200px', maxHeight: '70vh' }}>
            {imagePreviewUrl && (
              imagePreviewUrl.toLowerCase().includes('.pdf') ? (
                <iframe
                  src={imagePreviewUrl}
                  title="Document preview"
                  className="w-full rounded-lg shadow-lg"
                  style={{ height: '65vh', display: 'block', margin: '0 auto', background: '#f8f8f8' }}
                />
              ) : (
                <img 
                  src={imagePreviewUrl} 
                  alt="Document preview" 
                  className="max-h-[50vh] sm:max-h-[65vh] max-w-full h-auto w-auto rounded-lg shadow-lg object-contain"
                  style={{ display: 'block', margin: '0 auto', background: '#f8f8f8' }}
                  onError={(e) => {
                    e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect fill='%23f0f0f0' width='400' height='300'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23999' font-family='sans-serif' font-size='18'%3EImage not available%3C/text%3E%3C/svg%3E";
                  }}
                />
              )
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ScellCareWorkflow;

