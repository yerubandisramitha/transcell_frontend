import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { createTransvidanCase, updateTransvidanCase } from "@/redux/Action/action";
import type { CreateTransvidanPayload, UpdateTransvidanPayload, Address } from "@/services/types";
import { uploadFile } from "@/services/api/fileUpload";
import {
  ArrowLeft,
  Save,
  Upload,
  User,
  Users,
  Building2,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { AddressInput } from "@/components/AddressInput";
import { addressToFormFields, formFieldsToAddress, parseStringAddress } from "@/lib/addressUtils";
import { toast } from "sonner";

// Define a type for the errors
type FormErrors = {
  [key: string]: string | undefined;
};

interface PatientEnrollmentProps {
  editMode?: boolean;
  caseData?: any;
  onSave?: (formData: any) => void;
  loading?: boolean;
}

export default function PatientEnrollment({ 
  editMode = false, 
  caseData: externalCaseData, 
  onSave: externalOnSave,
  loading: externalLoading 
}: PatientEnrollmentProps = {}) {
  const navigate = useNavigate();
  const { id: caseId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { selected: existingCase, detailsLoading } = useSelector(
    (state: RootState) => state.transvidan
  );
  
  const isEditMode = !!caseId;
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [medicalRecordsFiles, setMedicalRecordsFiles] = useState<File[]>([]);
  const [medicalRecordsPreviews, setMedicalRecordsPreviews] = useState<string[]>([]);

  // Populate form data when in edit mode
  useEffect(() => {
    if (editMode && externalCaseData) {
      setFormData({
        patientFirstName: externalCaseData.first_name || "",
        patientMiddleName: externalCaseData.middle_name || "",
        patientLastName: externalCaseData.last_name || "",
        patientDOB: externalCaseData.date_of_birth || "",
        patientAge: externalCaseData.age?.toString() || "",
        patientContact: externalCaseData.mobile_number || "",
        patientEmail: externalCaseData.email || "",
        patientGender: externalCaseData.gender || "",
        patientAddress: typeof externalCaseData.address === "object" 
          ? externalCaseData.address 
          : parseStringAddress(externalCaseData.address || ""),
        nomineeName: externalCaseData.nominee_details ? 
          `${externalCaseData.nominee_details.first_name} ${externalCaseData.nominee_details.last_name}`.trim() : "",
        nomineeDOB: externalCaseData.nominee_details?.date_of_birth || "",
        nomineeRelationship: externalCaseData.nominee_details?.relationship_with_patient || "",
        nomineeGender: externalCaseData.nominee_details?.gender || "",
        nomineeEmail: externalCaseData.nominee_details?.email || "",
        nomineeContact: externalCaseData.nominee_details?.contact_number || "",
        nomineeAddress: typeof externalCaseData.nominee_details?.address === "object"
          ? externalCaseData.nominee_details.address
          : parseStringAddress(externalCaseData.nominee_details?.address || ""),
        doctorName: externalCaseData.doctor_details?.name || "",
        hospitalName: externalCaseData.hospital_details?.name || "",
        hospitalContact: externalCaseData.hospital_details?.contact_number || "",
        hospitalAddress: typeof externalCaseData.hospital_details?.address === "object"
          ? externalCaseData.hospital_details.address
          : parseStringAddress(externalCaseData.hospital_details?.address || ""),
        patientCondition: externalCaseData.medical_information?.patient_condition || "",
        donorName: externalCaseData.donor_details ? 
          `${externalCaseData.donor_details.first_name || ""} ${externalCaseData.donor_details.last_name || ""}`.trim() : "",
        donorDOB: externalCaseData.donor_details?.date_of_birth || "",
        donorRelationship: externalCaseData.donor_details?.relationship_with_patient || "",
        donorGender: externalCaseData.donor_details?.gender || "",
        donorEmail: externalCaseData.donor_details?.email || "",
        donorContact: externalCaseData.donor_details?.contact_number || "",
        donorAddress: typeof externalCaseData.donor_details?.address === "object"
          ? externalCaseData.donor_details.address
          : parseStringAddress(externalCaseData.donor_details?.address || ""),
        partBDoctorName: externalCaseData.doctor2_details?.name || "",
        partBDoctorMobile: externalCaseData.doctor2_details?.mobile_number || "",
        partBLandline: externalCaseData.doctor2_details?.landline_number || "",
        partBDoctorAddress: typeof externalCaseData.doctor2_details?.address === "object"
          ? externalCaseData.doctor2_details.address
          : parseStringAddress(externalCaseData.doctor2_details?.address || ""),
        partBHospitalName: externalCaseData.hospital2_details?.name || "",
        partBHospitalContact: externalCaseData.hospital2_details?.contact_number || "",
        partBHospitalAddress: typeof externalCaseData.hospital2_details?.address === "object"
          ? externalCaseData.hospital2_details.address
          : parseStringAddress(externalCaseData.hospital2_details?.address || ""),
        isPickupDropSame: externalCaseData.is_pickup_drop_same ? "yes" : "no",
        pickupAddress: typeof externalCaseData.pickup_address === "object"
          ? externalCaseData.pickup_address
          : parseStringAddress(externalCaseData.pickup_address || ""),
        attendantName: externalCaseData.attendant_details?.name || "",
        attendantContact: externalCaseData.attendant_details?.contact_number || "",
        attendantRelationship: externalCaseData.attendant_details?.relationship_with_patient || "",
      });
      setTermsAccepted(externalCaseData.terms_accepted || false);
      
      // Set existing medical records preview
      if (externalCaseData.medical_information?.medical_records?.length > 0) {
        setMedicalRecordsPreviews(externalCaseData.medical_information.medical_records);
      }
    } else if (isEditMode && existingCase && caseId) {
      // Handle regular edit mode
      setFormData({
        patientFirstName: existingCase.first_name || "",
        patientMiddleName: existingCase.middle_name || "",
        patientLastName: existingCase.last_name || "",
        patientDOB: existingCase.date_of_birth || "",
        patientAge: existingCase.age?.toString() || "",
        patientContact: existingCase.mobile_number || "",
        patientEmail: existingCase.email || "",
        patientGender: existingCase.gender || "",
        patientAddress: typeof existingCase.address === "object"
          ? existingCase.address
          : parseStringAddress(existingCase.address || ""),
        nomineeName: existingCase.nominee_details ? 
          `${existingCase.nominee_details.first_name} ${existingCase.nominee_details.last_name}`.trim() : "",
        nomineeDOB: existingCase.nominee_details?.date_of_birth || "",
        nomineeRelationship: existingCase.nominee_details?.relationship_with_patient || "",
        nomineeGender: existingCase.nominee_details?.gender || "",
        nomineeEmail: existingCase.nominee_details?.email || "",
        nomineeContact: existingCase.nominee_details?.contact_number || "",
        nomineeAddress: typeof existingCase.nominee_details?.address === "object"
          ? existingCase.nominee_details.address
          : parseStringAddress(existingCase.nominee_details?.address || ""),
        doctorName: existingCase.doctor_details?.name || "",
        hospitalName: existingCase.hospital_details?.name || "",
        hospitalContact: existingCase.hospital_details?.contact_number || "",
        hospitalAddress: typeof existingCase.hospital_details?.address === "object"
          ? existingCase.hospital_details.address
          : parseStringAddress(existingCase.hospital_details?.address || ""),
        patientCondition: existingCase.medical_information?.patient_condition || "",
        donorName: existingCase.donor_details ? 
          `${existingCase.donor_details.first_name || ""} ${existingCase.donor_details.last_name || ""}`.trim() : "",
        donorDOB: existingCase.donor_details?.date_of_birth || "",
        donorRelationship: existingCase.donor_details?.relationship_with_patient || "",
        donorGender: existingCase.donor_details?.gender || "",
        donorEmail: existingCase.donor_details?.email || "",
        donorContact: existingCase.donor_details?.contact_number || "",
        donorAddress: typeof existingCase.donor_details?.address === "object"
          ? existingCase.donor_details.address
          : parseStringAddress(existingCase.donor_details?.address || ""),
        partBDoctorName: existingCase.doctor2_details?.name || "",
        partBDoctorMobile: existingCase.doctor2_details?.mobile_number || "",
        partBLandline: existingCase.doctor2_details?.landline_number || "",
        partBDoctorAddress: typeof existingCase.doctor2_details?.address === "object"
          ? existingCase.doctor2_details.address
          : parseStringAddress(existingCase.doctor2_details?.address || ""),
        partBHospitalName: existingCase.hospital2_details?.name || "",
        partBHospitalContact: existingCase.hospital2_details?.contact_number || "",
        partBHospitalAddress: typeof existingCase.hospital2_details?.address === "object"
          ? existingCase.hospital2_details.address
          : parseStringAddress(existingCase.hospital2_details?.address || ""),
        isPickupDropSame: existingCase.is_pickup_drop_same ? "yes" : "no",
        pickupAddress: typeof existingCase.pickup_address === "object"
          ? existingCase.pickup_address
          : parseStringAddress(existingCase.pickup_address || ""),
        attendantName: existingCase.attendant_details?.name || "",
        attendantContact: existingCase.attendant_details?.contact_number || "",
        attendantRelationship: existingCase.attendant_details?.relationship_with_patient || "",
      });
      setTermsAccepted(existingCase.terms_accepted || false);
      
      // Set existing medical records preview
      if (existingCase.medical_information?.medical_records?.length > 0) {
        setMedicalRecordsPreviews(existingCase.medical_information.medical_records);
      }
    } else if (editMode && !externalCaseData) {
      // Edit mode but data not loaded yet - don't reset the form
      return;
    } else if (!isEditMode && !editMode && !externalCaseData) {
      // Reset form when creating new case - already initialized with address objects
      setFormData((prev) => prev);
      setTermsAccepted(false);
      setMedicalRecordsPreviews([]);
    }
  }, [editMode, externalCaseData, existingCase]);

  // Use a single state object for form data
  const [formData, setFormData] = useState({
    patientFirstName: "",
    patientMiddleName: "",
    patientLastName: "",
    patientDOB: "",
    patientAge: "",
    patientContact: "",
    patientEmail: "",
    patientGender: "",
    // Patient Address fields
    patientAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    nomineeName: "",
    nomineeDOB: "",
    nomineeRelationship: "",
    nomineeGender: "",
    nomineeEmail: "",
    nomineeContact: "",
    // Nominee Address fields
    nomineeAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    doctorName: "",
    hospitalName: "",
    hospitalContact: "",
    // Hospital Address fields
    hospitalAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    patientCondition: "",
    attendantName: "",
    attendantContact: "",
    attendantRelationship: "",
    donorName: "",
    donorDOB: "",
    donorRelationship: "",
    donorGender: "",
    donorEmail: "",
    donorContact: "",
    // Donor Address fields
    donorAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    partBDoctorName: "",
    partBDoctorMobile: "",
    partBLandline: "",
    // Part B Doctor Address fields
    partBDoctorAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    partBHospitalName: "",
    partBHospitalContact: "",
    // Part B Hospital Address fields
    partBHospitalAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
    isPickupDropSame: "",
    // Pickup Address fields
    pickupAddress: {
      street_no: "",
      block: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
    } as Address,
  });

  // State for errors
  const [errors, setErrors] = useState<FormErrors>({});

  const calculateAge = (dob: string) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age.toString();
  };

  const handleDOBChange = (dob: string) => {
    const age = calculateAge(dob);
    setFormData((prev) => ({
      ...prev,
      patientDOB: dob,
      patientAge: age,
    }));
    clearError("patientDOB");
  };

  // Handler for address field changes
  const handleAddressChange = (
    field: "patientAddress" | "nomineeAddress" | "hospitalAddress" | "donorAddress" | "partBDoctorAddress" | "partBHospitalAddress" | "pickupAddress",
    address: Address
  ) => {
    setFormData((prev) => ({ ...prev, [field]: address }));
    clearError(field);
  };

  // Generic handler for form inputs
  const handleChange = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  // Generic handler for select components
  const handleSelectChange = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  // Handler for medical records file upload
  const handleMedicalRecordsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      // Check file type and size for each file
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      const invalidFiles = files.filter(file => 
        !allowedTypes.includes(file.type) || file.size > maxSize
      );
      
      if (invalidFiles.length > 0) {
        setErrors((prev) => ({ 
          ...prev, 
          medicalRecords: "Only PDF, JPG, JPEG, and PNG files under 10MB are allowed." 
        }));
        return;
      }
      
      setMedicalRecordsFiles(files);
      clearError("medicalRecords");
    }
  };

  // Handler to remove a medical record file
  const handleRemoveMedicalRecord = (index: number) => {
    setMedicalRecordsFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Handler to remove an existing medical record (from backend)
  const handleRemoveExistingMedicalRecord = (index: number) => {
    setMedicalRecordsPreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Clear a specific error
  const clearError = (field: string) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  // --- Validation ---
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const phoneRegex = /^\d{10}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Helper functions for validation
    const checkRequired = (field: keyof typeof formData, name: string) => {
      const value = formData[field];
      
      // Handle Address objects
      if (typeof value === 'object' && value !== null) {
        const address = value as Record<string, string>;
        // Check that ALL fields are filled (not empty and not just whitespace)
        const allFieldsFilled = Object.values(address).every(v => v && v.trim() !== '');
        if (!allFieldsFilled) {
          newErrors[field] = `${name} is required (all fields must be filled).`;
        }
      } else if (typeof value === "string") {
        // Handle string fields
        if (!value || value.trim() === '') {
          newErrors[field] = `${name} is required.`;
        }
      } else if (!value) {
        // Handle other falsy values
        newErrors[field] = `${name} is required.`;
      }
    };

    const checkLength = (
      field: keyof typeof formData,
      name: string,
      maxLength: number
    ) => {
      const value = formData[field];
      if (typeof value === "string" && value && value.length > maxLength) {
        newErrors[field] = `${name} cannot exceed ${maxLength} characters.`;
      }
    };

    const checkPhone = (field: keyof typeof formData, name: string) => {
      checkRequired(field, name);
      const value = formData[field];
      if (typeof value === "string" && value && !phoneRegex.test(value)) {
        newErrors[field] = `${name} must be exactly 10 digits.`;
      }
    };

    const checkEmail = (field: keyof typeof formData, name: string) => {
      checkRequired(field, name);
      const value = formData[field];
      if (typeof value === "string" && value && !emailRegex.test(value)) {
        newErrors[field] = `${name} is not a valid email address.`;
      }
    };

    // Patient Details
    checkRequired("patientFirstName", "First Name");
    checkLength("patientFirstName", "First Name", 100);
    checkLength("patientMiddleName", "Middle Name", 100);
    checkRequired("patientLastName", "Last Name");
    checkLength("patientLastName", "Last Name", 100);
    checkRequired("patientDOB", "Date of Birth");
    checkPhone("patientContact", "Contact Number");
    checkEmail("patientEmail", "Email ID");
    checkRequired("patientGender", "Gender");
    checkRequired("patientAddress", "Address");

    // Nominee Details
    checkRequired("nomineeName", "Nominee Name");
    checkLength("nomineeName", "Nominee Name", 100);
    checkRequired("nomineeDOB", "Date of Birth");
    checkRequired("nomineeRelationship", "Relationship");
    checkLength("nomineeRelationship", "Relationship", 100);
    checkRequired("nomineeGender", "Gender");
    checkEmail("nomineeEmail", "Email ID");
    checkPhone("nomineeContact", "Contact Number");
    checkRequired("nomineeAddress", "Address");

    // Hospital & Doctor
    checkRequired("doctorName", "Doctor's Name");
    checkLength("doctorName", "Doctor's Name", 100);
    checkRequired("hospitalName", "Hospital Name");
    checkLength("hospitalName", "Hospital Name", 100);
    checkPhone("hospitalContact", "Hospital Contact");
    checkRequired("hospitalAddress", "Hospital Address");

    // Attendant
    checkRequired("attendantName", "Attendant Name");
    checkLength("attendantName", "Attendant Name", 100);
    checkPhone("attendantContact", "Attendant Contact");
    checkRequired("attendantRelationship", "Attendant Relationship");
    checkLength("attendantRelationship", "Attendant Relationship", 100);

    // Medical Info
    checkRequired("patientCondition", "Condition of the Patient");
    checkLength("patientCondition", "Condition of the Patient", 500);

    // Donor Details
    checkRequired("donorName", "Donor Name");
    checkLength("donorName", "Donor Name", 100);
    checkRequired("donorDOB", "Date of Birth");
    checkRequired("donorRelationship", "Relationship");
    checkLength("donorRelationship", "Relationship", 100);
    checkRequired("donorGender", "Gender");
    checkEmail("donorEmail", "Email ID");
    checkPhone("donorContact", "Contact Number");
    checkRequired("donorAddress", "Address");

    // Part B
    checkRequired("partBDoctorName", "Doctor Name (Part B)");
    checkLength("partBDoctorName", "Doctor Name (Part B)", 100);
    checkPhone("partBDoctorMobile", "Doctor Mobile (Part B)");
    checkRequired("partBDoctorAddress", "Doctor Address (Part B)");
    checkRequired("partBHospitalName", "Hospital Name (Part B)");
    checkLength("partBHospitalName", "Hospital Name (Part B)", 100);
    checkRequired("partBHospitalAddress", "Hospital Address (Part B)");
    checkPhone("partBHospitalContact", "Hospital Contact (Part B)");
    checkRequired("isPickupDropSame", "Pickup/Drop option");

    if (formData.isPickupDropSame === "no") {
      checkRequired("pickupAddress", "Pickup Address");
    }
    
    // Medical Records (mandatory)
    if (medicalRecordsFiles.length === 0 && medicalRecordsPreviews.length === 0 && !editMode) {
        newErrors.medicalRecords = "Medical records upload is required.";
    }
    
    if (!termsAccepted) {
        newErrors.terms = "You must accept the terms and conditions.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  // --- End Validation ---

  const handleSaveDraft = async () => {
    try {
      // Upload medical records files if present
      const uploadedMedicalRecords: string[] = [];
      
      // Upload new files
      for (const file of medicalRecordsFiles) {
        const url = await uploadFile(file, "transvidan");
        uploadedMedicalRecords.push(url);
      }
      
      // Combine with existing medical records
      const allMedicalRecords = [...medicalRecordsPreviews, ...uploadedMedicalRecords];

      // Map form data to API payload structure
      const payload = {
        first_name: formData.patientFirstName,
        middle_name: formData.patientMiddleName || undefined,
        last_name: formData.patientLastName,
        date_of_birth: formData.patientDOB,
        age: formData.patientAge ? parseInt(formData.patientAge) : undefined,
        mobile_number: formData.patientContact,
        email: formData.patientEmail,
        gender: formData.patientGender,
        address: formData.patientAddress,
        nominee_details: {
          first_name: formData.nomineeName ? formData.nomineeName.split(" ")[0] : "",
          last_name: formData.nomineeName ? formData.nomineeName.split(" ").slice(1).join(" ") || formData.nomineeName : "",
          date_of_birth: formData.nomineeDOB,
          relationship_with_patient: formData.nomineeRelationship,
          gender: formData.nomineeGender,
          email: formData.nomineeEmail,
          contact_number: formData.nomineeContact,
          address: formData.nomineeAddress,
        },
        // doctor_details: {
        //   name: formData.doctorName,
        //   mobile_number: "",
        //   landline_number: "",
        //   address: {} as Address,
        // },
        hospital_details: {
          name: formData.hospitalName,
          doctor_name: formData.doctorName,
          contact_number: formData.hospitalContact,
          address: formData.hospitalAddress,
        },
        medical_information: {
          patient_condition: formData.patientCondition,
          medical_records: allMedicalRecords,
        },
        attendant_details: {
          name: formData.attendantName,
          contact_number: formData.attendantContact,
          relationship_with_patient: formData.attendantRelationship,
        },
        donor_details: {
          first_name: formData.donorName ? formData.donorName.split(" ")[0] : "",
          last_name: formData.donorName ? formData.donorName.split(" ").slice(1).join(" ") || formData.donorName : "",
          date_of_birth: formData.donorDOB,
          relationship_with_patient: formData.donorRelationship,
          gender: formData.donorGender,
          email: formData.donorEmail,
          contact_number: formData.donorContact,
          address: formData.donorAddress,
        },
        doctor2_details: {
          name: formData.partBDoctorName,
          mobile_number: formData.partBDoctorMobile,
          landline_number: formData.partBLandline,
          address: formData.partBDoctorAddress,
        },
        hospital2_details: {
          name: formData.partBHospitalName,
          contact_number: formData.partBHospitalContact,
          address: formData.partBHospitalAddress,
        },
        is_pickup_drop_same: formData.isPickupDropSame === "yes",
        ...(formData.isPickupDropSame === "no" && { pickup_address: formData.pickupAddress }),
        terms_accepted: termsAccepted,
      };

      if (editMode && externalOnSave) {
        // Edit mode - call external save handler
        await externalOnSave(payload);
        toast.success("Draft saved successfully!");
      } else if (isEditMode && caseId) {
        // Update existing case
        await dispatch(updateTransvidanCase(parseInt(caseId), payload as UpdateTransvidanPayload));
        toast.success("Draft saved successfully!");
      } else {
        // Create new case
        await dispatch(createTransvidanCase(payload as CreateTransvidanPayload));
        toast.success("Draft saved successfully!");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save draft");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please correct the errors in the form.");
      return;
    }

    if (!termsAccepted) {
      toast.error("Please accept the terms and conditions");
      return;
    }

    try {
      // Upload medical records files if present
      const uploadedMedicalRecords: string[] = [];
      
      // Upload new files
      for (const file of medicalRecordsFiles) {
        const url = await uploadFile(file, "transvidan");
        uploadedMedicalRecords.push(url);
      }
      
      // Combine with existing medical records
      const allMedicalRecords = [...medicalRecordsPreviews, ...uploadedMedicalRecords];

      // Map form data to API payload structure
      const payload = {
        first_name: formData.patientFirstName,
        middle_name: formData.patientMiddleName || undefined,
        last_name: formData.patientLastName,
        date_of_birth: formData.patientDOB,
        age: parseInt(formData.patientAge),
        mobile_number: formData.patientContact,
        email: formData.patientEmail,
        gender: formData.patientGender,
        address: formData.patientAddress,
        nominee_details: {
          first_name: formData.nomineeName.split(" ")[0] || "",
          last_name: formData.nomineeName.split(" ").slice(1).join(" ") || formData.nomineeName,
          date_of_birth: formData.nomineeDOB,
          relationship_with_patient: formData.nomineeRelationship,
          gender: formData.nomineeGender,
          email: formData.nomineeEmail,
          contact_number: formData.nomineeContact,
          address: formData.nomineeAddress,
        },
        // doctor_details: {
        //   name: formData.doctorName,
        //   mobile_number: "",
        //   landline_number: "",
        //   address: {
        //     street_no: "",
        //     block: "",
        //     area: "",
        //     city: "",
        //     state: "",
        //     pincode: "",
        //   },
        // },
        hospital_details: {
          name: formData.hospitalName,
          doctor_name: formData.doctorName,
          contact_number: formData.hospitalContact,
          address: formData.hospitalAddress,
        },
        medical_information: {
          patient_condition: formData.patientCondition,
          medical_records: allMedicalRecords,
        },
        attendant_details: {
          name: formData.attendantName,
          contact_number: formData.attendantContact,
          relationship_with_patient: formData.attendantRelationship,
        },
        donor_details: {
          first_name: formData.donorName.split(" ")[0] || "",
          last_name: formData.donorName.split(" ").slice(1).join(" ") || formData.donorName,
          date_of_birth: formData.donorDOB,
          relationship_with_patient: formData.donorRelationship,
          gender: formData.donorGender,
          email: formData.donorEmail,
          contact_number: formData.donorContact,
          address: formData.donorAddress,
        },
        doctor2_details: {
          name: formData.partBDoctorName,
          mobile_number: formData.partBDoctorMobile,
          landline_number: formData.partBLandline,
          address: formData.partBDoctorAddress,
        },
        hospital2_details: {
          name: formData.partBHospitalName,
          contact_number: formData.partBHospitalContact,
          address: formData.partBHospitalAddress,
        },
        is_pickup_drop_same: formData.isPickupDropSame === "yes",
        ...(formData.isPickupDropSame === "no" && { pickup_address: formData.pickupAddress }),
        terms_accepted: termsAccepted,
      };

      if (editMode && externalOnSave) {
        // Edit mode - call external save handler
        await externalOnSave(payload);
      } else if (isEditMode && caseId) {
        // Update existing case
        await dispatch(updateTransvidanCase(parseInt(caseId), payload as UpdateTransvidanPayload));
        toast.success("Patient case updated successfully!");
        navigate("/transvidhan");
      } else {
        // Create new case
        await dispatch(createTransvidanCase(payload as CreateTransvidanPayload));
        toast.success("Patient enrolled successfully!");
        navigate("/transvidhan");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save case");
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/transvidhan">TransVidhan</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Patient Enrollment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/transvidhan">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Patient Enrollment
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Register new patient for HSCT personalization
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mx-auto space-y-6">
        {/* Patient Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Patient Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="patientFirstName">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientFirstName"
                  placeholder="Enter first name"
                  value={formData.patientFirstName}
                  onChange={(e) =>
                    handleChange("patientFirstName", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.patientFirstName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientFirstName}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="patientMiddleName">Middle Name</Label>
                <Input
                  id="patientMiddleName"
                  placeholder="Enter middle name"
                  value={formData.patientMiddleName}
                  onChange={(e) =>
                    handleChange("patientMiddleName", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.patientMiddleName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientMiddleName}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="patientLastName">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientLastName"
                  placeholder="Enter last name"
                  value={formData.patientLastName}
                  onChange={(e) =>
                    handleChange("patientLastName", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.patientLastName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientLastName}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="patientDOB">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientDOB"
                  type="date"
                  value={formData.patientDOB}
                  onChange={(e) => handleDOBChange(e.target.value)}
                />
                {errors.patientDOB && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientDOB}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="patientAge">
                  Age in Years <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientAge"
                  placeholder="Auto-calculated from DOB"
                  value={formData.patientAge}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="patientContact">
                  Contact Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                  <Input
                    id="patientContact"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.patientContact}
                    onChange={(e) =>
                      handleChange("patientContact", e.target.value)
                    }
                    maxLength={10}
                    className="rounded-l-none"
                  />
                </div>
                {errors.patientContact && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientContact}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="patientEmail">
                  Email ID <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientEmail"
                  type="email"
                  placeholder="patient@example.com"
                  value={formData.patientEmail}
                  onChange={(e) =>
                    handleChange("patientEmail", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.patientEmail && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.patientEmail}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="patientGender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.patientGender}
                onValueChange={(value) =>
                  handleSelectChange("patientGender", value)
                }
              >
                <SelectTrigger id="patientGender">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.patientGender && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.patientGender}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.patientAddress}
                onChange={(addr) => handleAddressChange("patientAddress", addr)}
                errors={errors}
                prefix="patientAddress"
              />
              {errors.patientAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.patientAddress}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Nominee Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Nominee Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="nomineeName">
                Nominee Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="nomineeName"
                placeholder="Enter nominee's full name"
                value={formData.nomineeName}
                onChange={(e) => handleChange("nomineeName", e.target.value)}
                maxLength={100}
              />
              {errors.nomineeName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.nomineeName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nomineeDOB">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nomineeDOB"
                  type="date"
                  value={formData.nomineeDOB}
                  onChange={(e) => handleChange("nomineeDOB", e.target.value)}
                />
                {errors.nomineeDOB && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.nomineeDOB}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nomineeRelationship">
                  Relationship with Patient{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nomineeRelationship"
                  placeholder="e.g., Spouse, Parent, Sibling"
                  value={formData.nomineeRelationship}
                  onChange={(e) =>
                    handleChange("nomineeRelationship", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.nomineeRelationship && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.nomineeRelationship}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="nomineeGender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.nomineeGender}
                onValueChange={(value) =>
                  handleSelectChange("nomineeGender", value)
                }
              >
                <SelectTrigger id="nomineeGender">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.nomineeGender && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.nomineeGender}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nomineeEmail">
                  Email ID <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nomineeEmail"
                  type="email"
                  placeholder="nominee@example.com"
                  value={formData.nomineeEmail}
                  onChange={(e) =>
                    handleChange("nomineeEmail", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.nomineeEmail && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.nomineeEmail}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="nomineeContact">
                  Contact Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                  <Input
                    id="nomineeContact"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.nomineeContact}
                    onChange={(e) =>
                      handleChange("nomineeContact", e.target.value)
                    }
                    maxLength={10}
                    className="rounded-l-none"
                  />
                </div>
                {errors.nomineeContact && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.nomineeContact}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.nomineeAddress}
                onChange={(addr) => handleAddressChange("nomineeAddress", addr)}
                errors={errors}
                prefix="nomineeAddress"
              />
              {errors.nomineeAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.nomineeAddress}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Hospital & Doctor Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Hospital & Doctor Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="doctorName">
                Doctor's Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="doctorName"
                placeholder="Enter doctor's full name"
                value={formData.doctorName}
                onChange={(e) => handleChange("doctorName", e.target.value)}
                maxLength={100}
              />
              {errors.doctorName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.doctorName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="hospitalName">
                Hospital Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="hospitalName"
                placeholder="Enter hospital name"
                value={formData.hospitalName}
                onChange={(e) => handleChange("hospitalName", e.target.value)}
                maxLength={100}
              />
              {errors.hospitalName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.hospitalName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="hospitalContact">
                Hospital Contact Number <span className="text-red-500">*</span>
              </Label>
              <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                <Input
                  id="hospitalContact"
                  type="tel"
                  placeholder="1112345678"
                  value={formData.hospitalContact}
                  onChange={(e) =>
                    handleChange("hospitalContact", e.target.value)
                  }
                  maxLength={10}
                  className="rounded-l-none"
                />
              </div>
              {errors.hospitalContact && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.hospitalContact}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Hospital Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.hospitalAddress}
                onChange={(addr) => handleAddressChange("hospitalAddress", addr)}
                errors={errors}
                prefix="hospitalAddress"
              />
              {errors.hospitalAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.hospitalAddress}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Patient Attendant Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Patient Attendant Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="attendantName">
                Attendant Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="attendantName"
                placeholder="Enter attendant's full name"
                value={formData.attendantName}
                onChange={(e) => handleChange("attendantName", e.target.value)}
                maxLength={100}
              />
              {errors.attendantName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.attendantName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="attendantContact">
                  Contact Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                  <Input
                    id="attendantContact"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.attendantContact}
                    onChange={(e) =>
                      handleChange("attendantContact", e.target.value)
                    }
                    maxLength={10}
                    className="rounded-l-none"
                  />
                </div>
                {errors.attendantContact && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.attendantContact}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="attendantRelationship">
                  Relationship with Patient{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="attendantRelationship"
                  placeholder="e.g., Family Member, Friend"
                  value={formData.attendantRelationship}
                  onChange={(e) =>
                    handleChange("attendantRelationship", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.attendantRelationship && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.attendantRelationship}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Medical Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Medical Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="patientCondition">
                Condition of the Patient <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="patientCondition"
                placeholder="Describe patient's current medical condition, diagnosis, and relevant medical history"
                rows={4}
                value={formData.patientCondition}
                onChange={(e) =>
                  handleChange("patientCondition", e.target.value)
                }
                maxLength={500}
              />
              {errors.patientCondition && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.patientCondition}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Upload Medical Records <span className="text-red-500">*</span>
              </Label>
              <input
                type="file"
                id="medicalRecordsUpload"
                accept=".pdf,.jpg,.jpeg,.png"
                multiple
                onChange={handleMedicalRecordsChange}
                className="hidden"
                disabled={detailsLoading || externalLoading}
              />
              <div 
                className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('medicalRecordsUpload')?.click()}
              >
                <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground mb-3">
                  Upload patient's medical records, test reports, and prescriptions
                </p>
                <Button type="button" variant="outline" size="sm" disabled={detailsLoading || externalLoading}>
                  <Upload className="h-4 w-4 mr-2" />
                  Browse Files
                </Button>
              </div>
              {/* Display existing medical records */}
              {medicalRecordsPreviews.length > 0 && (
                <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded">
                  <p className="text-sm text-green-800 mb-2">
                    <FileText className="h-4 w-4 inline mr-1" />
                    {editMode ? "Current Medical Records:" : "Existing Records:"}
                  </p>
                  {medicalRecordsPreviews.map((record, index) => (
                    <div key={index} className="flex items-center justify-between py-1">
                      {record.startsWith('http') ? (
                        <a 
                          href={record} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 underline text-sm flex-1"
                        >
                          View Medical Record {index + 1}
                        </a>
                      ) : (
                        <p className="text-xs text-green-700 flex-1">{record}</p>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveExistingMedicalRecord(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Display new uploaded files */}
              {medicalRecordsFiles.length > 0 && (
                <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded">
                  <p className="text-sm text-blue-800 mb-2">
                    <Upload className="h-4 w-4 inline mr-1" />
                    New Files to Upload:
                  </p>
                  {medicalRecordsFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between py-1">
                      <p className="text-xs text-blue-700 flex-1">{file.name}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMedicalRecord(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {editMode && medicalRecordsPreviews.length > 0 && (
                <p className="text-xs text-muted-foreground mt-2">
                  You can upload additional files or remove existing ones
                </p>
              )}
              {errors.medicalRecords && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.medicalRecords}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Donor Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Donor Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="donorName">
                Donor Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="donorName"
                placeholder="Enter donor's full name"
                value={formData.donorName}
                onChange={(e) => handleChange("donorName", e.target.value)}
                maxLength={100}
              />
              {errors.donorName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.donorName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="donorDOB">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="donorDOB"
                  type="date"
                  value={formData.donorDOB}
                  onChange={(e) => handleChange("donorDOB", e.target.value)}
                />
                {errors.donorDOB && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.donorDOB}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="donorRelationship">
                  Relationship with Patient{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="donorRelationship"
                  placeholder="e.g., Sibling, Parent, Unrelated"
                  value={formData.donorRelationship}
                  onChange={(e) =>
                    handleChange("donorRelationship", e.target.value)
                  }
                  maxLength={100}
                />
                {errors.donorRelationship && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.donorRelationship}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donorGender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.donorGender}
                onValueChange={(value) =>
                  handleSelectChange("donorGender", value)
                }
              >
                <SelectTrigger id="donorGender">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.donorGender && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.donorGender}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="donorEmail">
                  Email ID <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="donorEmail"
                  type="email"
                  placeholder="donor@example.com"
                  value={formData.donorEmail}
                  onChange={(e) => handleChange("donorEmail", e.target.value)}
                  maxLength={100}
                />
                {errors.donorEmail && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.donorEmail}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="donorContact">
                  Contact Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                  <Input
                    id="donorContact"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.donorContact}
                    onChange={(e) =>
                      handleChange("donorContact", e.target.value)
                    }
                    maxLength={10}
                    className="rounded-l-none"
                  />
                </div>
                {errors.donorContact && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.donorContact}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.donorAddress}
                onChange={(addr) => handleAddressChange("donorAddress", addr)}
                errors={errors}
                prefix="donorAddress"
              />
              {errors.donorAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.donorAddress}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Part B - Additional Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Part B - Additional Doctor & Hospital Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="partBDoctorName">
                Doctor Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="partBDoctorName"
                placeholder="Enter doctor's full name"
                value={formData.partBDoctorName}
                onChange={(e) =>
                  handleChange("partBDoctorName", e.target.value)
                }
                maxLength={100}
              />
              {errors.partBDoctorName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.partBDoctorName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="partBDoctorMobile">
                  Doctor Mobile Number <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                  <Input
                    id="partBDoctorMobile"
                    type="tel"
                    placeholder="9876543210"
                    value={formData.partBDoctorMobile}
                    onChange={(e) =>
                      handleChange("partBDoctorMobile", e.target.value)
                    }
                    maxLength={10}
                    className="rounded-l-none"
                  />
                </div>
                {errors.partBDoctorMobile && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.partBDoctorMobile}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="partBLandline">Landline Number</Label>
                <Input
                  id="partBLandline"
                  placeholder="011 1234 5678"
                  value={formData.partBLandline}
                  onChange={(e) =>
                    handleChange("partBLandline", e.target.value)
                  }
                  maxLength={15}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Doctor Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.partBDoctorAddress}
                onChange={(addr) => handleAddressChange("partBDoctorAddress", addr)}
                errors={errors}
                prefix="partBDoctorAddress"
              />
              {errors.partBDoctorAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.partBDoctorAddress}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="partBHospitalName">
                Hospital Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="partBHospitalName"
                placeholder="Enter hospital name"
                value={formData.partBHospitalName}
                onChange={(e) =>
                  handleChange("partBHospitalName", e.target.value)
                }
                maxLength={100}
              />
              {errors.partBHospitalName && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.partBHospitalName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Hospital Address <span className="text-red-500">*</span>
              </Label>
              <AddressInput
                address={formData.partBHospitalAddress}
                onChange={(addr) => handleAddressChange("partBHospitalAddress", addr)}
                errors={errors}
                prefix="partBHospitalAddress"
              />
              {errors.partBHospitalAddress && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.partBHospitalAddress}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="partBHospitalContact">
                Hospital Contact Details <span className="text-red-500">*</span>
              </Label>
              <div className="flex items-center">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                    +91
                  </span>
                <Input
                  id="partBHospitalContact"
                  type="tel"
                  placeholder="1112345678"
                  value={formData.partBHospitalContact}
                  onChange={(e) =>
                    handleChange("partBHospitalContact", e.target.value)
                  }
                  maxLength={10}
                  className="rounded-l-none"
                />
              </div>
              {errors.partBHospitalContact && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.partBHospitalContact}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="isPickupDropSame">
                Is pickup & Drop location same?{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.isPickupDropSame}
                onValueChange={(value) =>
                  handleSelectChange("isPickupDropSame", value)
                }
              >
                <SelectTrigger id="isPickupDropSame">
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
              {errors.isPickupDropSame && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.isPickupDropSame}
                </p>
              )}
            </div>

            {formData.isPickupDropSame === "no" && (
              <div className="space-y-2 animate-fade-in">
                <Label>
                  Address of the Pickup <span className="text-red-500">*</span>
                </Label>
                <AddressInput
                  address={formData.pickupAddress}
                  onChange={(addr) => handleAddressChange("pickupAddress", addr)}
                  errors={errors}
                  prefix="pickupAddress"
                />
                {errors.pickupAddress && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.pickupAddress}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Terms and Conditions */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3 p-4 border rounded-lg bg-muted/50">
              <Checkbox
                id="terms"
                checked={termsAccepted}
                onCheckedChange={(checked) => {
                  setTermsAccepted(checked as boolean);
                  clearError("terms");
                }}
              />
              <div className="space-y-1">
                <Label
                  htmlFor="terms"
                  className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I accept the terms and conditions{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  I hereby declare that all the information provided above is
                  true and accurate to the best of my knowledge. I consent to
                  the processing of this data for medical treatment purposes.
                </p>
              </div>
            </div>
            {errors.terms && (
              <p className="text-sm text-red-500 mt-1">
                {errors.terms}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t mt-6">
              <Button type="submit" className="w-full sm:flex-1">
                Enroll Patient & Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
