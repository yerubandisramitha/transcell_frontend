import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { bulkUpdatePregenPaymentDurations, getTransvidanCase, listPregenPaymentTypes, updateTransvidanCase } from "@/redux/Action/action";
import { ArrowLeft, Save, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThreeStepHeader } from "./TransvidhanStepHeader";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { uploadFile } from "@/services/api/fileUpload";
import { toast } from "sonner";

const formatDuration = (days?: number | null) => {
  if (!days) return "—";
  if (days < 31) return `Upto ${days} Days`;
  if (days === 90) return "31-90 Days";
  if (days === 180) return "91-180 Days";
  if (days === 365) return "181-365 Days";
  if (days >= 365) return `${days} Days`;
  return `${days} Days`;
};

export default function ThreeStepPayment() {
  const navigate = useNavigate();
  const { id: caseId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();

  // Use the existing paymentTypes slice stored under pregen (shared API endpoint).
  const { paymentTypes, paymentTypesLoading, paymentTypesError } = useSelector(
    (s: RootState) => s.pregen
  );
  const { selected: caseData } = useSelector((s: RootState) => s.transvidan);
  const { user: reduxUser } = useSelector((s: RootState) => (s as any).auth || { user: null });

  const [expandedServices, setExpandedServices] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showPackages, setShowPackages] = useState<boolean>(true);
  const [finalAmount, setFinalAmount] = useState<number | null>(null);
  const [paymentMode, setPaymentMode] = useState<"CASH" | "ONLINE" | "">("");
  const [onlineMode, setOnlineMode] = useState<"UPI" | "NET_BANKING" | "CREDIT_CARD" | "DEBIT_CARD" | "">("");
  const [transactionId, setTransactionId] = useState<string>("");
  const [transactionDate, setTransactionDate] = useState<string>("");
  const [transactionTime, setTransactionTime] = useState<string>("");
  const [transactionStatus, setTransactionStatus] = useState<"SUCCESS" | "PENDING" | "FAILED" | "">("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptName, setReceiptName] = useState<string>("");
  const [receiptLink, setReceiptLink] = useState<string>("");
  const [transactionNotes, setTransactionNotes] = useState<string>("");
  const [totalBoxes, setTotalBoxes] = useState<number>(1);
  const [showDurationDialog, setShowDurationDialog] = useState(false);
  const [durationEdits, setDurationEdits] = useState<Record<number, string>>({});
  const [durationErrors, setDurationErrors] = useState<Record<number, string>>({});
  const [savingDurations, setSavingDurations] = useState(false);

  const activePaymentTypes = useMemo(() => {
    return (paymentTypes || []).filter((x) => x?.is_active !== false);
  }, [paymentTypes]);

  // Filter packages by bag_type
  const bagType100mlPackages = useMemo(() => {
    return activePaymentTypes.filter((x) => (x as any)?.bag_type === "100ml");
  }, [activePaymentTypes]);

  const additional100mlPackages = useMemo(() => {
    return activePaymentTypes.filter((x) => (x as any)?.bag_type === "Additional 100ml");
  }, [activePaymentTypes]);

  // Filter out Additional 100ml packages from selectable packages (they're display-only)
  const selectablePaymentTypes = useMemo(() => {
    return activePaymentTypes.filter((x) => (x as any)?.bag_type !== "Additional 100ml");
  }, [activePaymentTypes]);

  const userRole = useMemo(() => {
    const fromRedux = (reduxUser as any)?.role;
    const normalize = (role: any) => {
      if (!role) return "";
      if (typeof role === "string") return role;
      if (typeof role === "object") return role.code || role.name || "";
      return "";
    };
    const roleFromRedux = normalize(fromRedux);
    if (roleFromRedux) return roleFromRedux;
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (!storedUser) return "";
      const parsed = JSON.parse(storedUser);
      return normalize(parsed?.role);
    } catch {
      return "";
    }
  }, [reduxUser]);

  const canOverrideAmount = userRole === "ADMIN" || userRole === "MASTER";

  const filteredPaymentTypes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return selectablePaymentTypes;
    return selectablePaymentTypes.filter((x) => {
      const name = (x.payment_type_name || "").toLowerCase();
      const desc = (x.description || "").toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [selectablePaymentTypes, searchTerm]);

  const serviceOptions = useMemo(() => {
    const uniq = new Set<string>();
    filteredPaymentTypes.forEach((x) => {
      if (x?.payment_type_name) uniq.add(x.payment_type_name);
    });
    return Array.from(uniq);
  }, [filteredPaymentTypes]);

  const groupedByService = useMemo(() => {
    const map = new Map<string, typeof activePaymentTypes>();
    
    // Add selectable packages
    filteredPaymentTypes.forEach((row) => {
      const key = row.payment_type_name || "Other";
      const existing = map.get(key) || [];
      existing.push(row);
      map.set(key, existing);
    });
    
    // Add Additional 100ml packages to the same service category as their corresponding 100ml packages
    additional100mlPackages.forEach((additionalPkg) => {
      // Find the service name from corresponding 100ml packages
      const corresponding100ml = bagType100mlPackages.find(
        (pkg) => pkg.payment_type_name === additionalPkg.payment_type_name
      );
      
      if (corresponding100ml) {
        const key = corresponding100ml.payment_type_name || "Other";
        const existing = map.get(key) || [];
        // Only add if not already in the list (avoid duplicates)
        if (!existing.find((p) => p.id === additionalPkg.id)) {
          existing.push(additionalPkg);
          map.set(key, existing);
        }
      } else {
        // If no corresponding 100ml found, add to "Other" or create a new category
        const key = additionalPkg.payment_type_name || "Other";
        const existing = map.get(key) || [];
        if (!existing.find((p) => p.id === additionalPkg.id)) {
          existing.push(additionalPkg);
          map.set(key, existing);
        }
      }
    });
    
    // stable order: serviceOptions first, then anything else
    const orderedKeys = [
      ...serviceOptions,
      ...Array.from(map.keys()).filter((k) => !serviceOptions.includes(k)),
    ];
    return orderedKeys
      .filter((k) => map.has(k))
      .map((k) => ({ service: k, rows: map.get(k)! }));
  }, [filteredPaymentTypes, serviceOptions, additional100mlPackages, bagType100mlPackages, activePaymentTypes]);

  const selectedRow = useMemo(() => {
    if (!selectedPackageId) return null;
    return activePaymentTypes.find((r) => r.id === selectedPackageId) || null;
  }, [activePaymentTypes, selectedPackageId]);

  const selectedService = selectedRow?.payment_type_name || "";
  const selectedPrice = selectedRow ? Number(selectedRow.amount || 0) : 0;
  const selectedDescription = selectedRow?.description || "";
  const selectedDuration =
    selectedRow?.duration ||
    // fallback if backend ever sends duration_days (older format)
    (typeof (selectedRow as any)?.duration_days === "number"
      ? formatDuration((selectedRow as any).duration_days)
      : "");

  // Check if selected package is a 100ml bag_type package
  const isSelected100mlPackage = useMemo(() => {
    return selectedRow && (selectedRow as any)?.bag_type === "100ml";
  }, [selectedRow]);

  // Calculate final amount based on box count for 100ml packages
  const calculatedFinalAmount = useMemo(() => {
    if (!isSelected100mlPackage || !selectedRow || additional100mlPackages.length === 0) {
      return selectedPrice;
    }

    const baseAmount = Number(selectedRow.amount || 0);
    
    if (totalBoxes <= 1) {
      return baseAmount;
    }

    // Get the Additional 100ml package amount for the corresponding service
    const correspondingAdditional = additional100mlPackages.find(
      (pkg) => pkg.payment_type_name === selectedService
    );
    
    if (!correspondingAdditional) {
      return baseAmount;
    }
    
    const additionalAmount = Number(correspondingAdditional.amount || 0);
    
    // Final amount = base amount + (additional amount × (boxes - 1))
    return baseAmount + (additionalAmount * (totalBoxes - 1));
  }, [isSelected100mlPackage, selectedRow, selectedPrice, totalBoxes, additional100mlPackages, selectedService]);

  // Update finalAmount when calculatedFinalAmount changes for 100ml packages
  useEffect(() => {
    if (isSelected100mlPackage && calculatedFinalAmount !== null) {
      setFinalAmount(calculatedFinalAmount);
    }
  }, [isSelected100mlPackage, calculatedFinalAmount]);

  const handleSelectRow = (row: (typeof activePaymentTypes)[number]) => {
    setSelectedPackageId(row.id);
    // default final amount to package price when selecting a package
    setFinalAmount(Number(row.amount || 0));
    // UX: once selected, hide packages list (can be re-opened via "Change package")
    setShowPackages(false);
    if (row.payment_type_name && !expandedServices.includes(row.payment_type_name)) {
      setExpandedServices((prev) => [...prev, row.payment_type_name as string]);
    }
  };

  const getDurationSummary = (rows: Array<(typeof activePaymentTypes)[number]>) => {
    const durations = rows
      .map((r) => r.duration)
      .filter((d): d is string => typeof d === "string" && d.trim().length > 0);

    if (durations.length === 0) return "—";

    const uniq = Array.from(new Set(durations));
    if (uniq.length === 1) return uniq[0];

    // Keep it compact for header
    return "Multiple";
  };

  useEffect(() => {
    if (caseId) dispatch(getTransvidanCase(caseId));
  }, [dispatch, caseId]);

  // Prefill payment fields when revisiting
  useEffect(() => {
    if (!caseData) return;
    const pm = (caseData as any).payment_mode as "CASH" | "ONLINE" | undefined;
    if (pm && !paymentMode) setPaymentMode(pm);

    if ((caseData as any).payment_package_id && !selectedPackageId) {
      setSelectedPackageId(Number((caseData as any).payment_package_id));
    }

    if ((caseData as any).payment_final_amount != null && finalAmount == null) {
      setFinalAmount(Number((caseData as any).payment_final_amount));
    }

    if ((caseData as any).payment_online_mode && !onlineMode) setOnlineMode((caseData as any).payment_online_mode);
    if ((caseData as any).payment_transaction_id && !transactionId) setTransactionId((caseData as any).payment_transaction_id);
    if ((caseData as any).payment_transaction_status && !transactionStatus) {
      setTransactionStatus((caseData as any).payment_transaction_status);
    }
    if ((caseData as any).payment_receipt_link && !receiptLink) {
      setReceiptLink((caseData as any).payment_receipt_link);
    }
    if ((caseData as any).payment_transaction_notes && !transactionNotes) {
      setTransactionNotes((caseData as any).payment_transaction_notes);
    }

    if ((caseData as any).total_boxes != null && totalBoxes === 1) {
      setTotalBoxes(Number((caseData as any).total_boxes));
    }

    const dt = (caseData as any).payment_transaction_datetime;
    if (dt && (!transactionDate || !transactionTime)) {
      const d = new Date(dt);
      if (!Number.isNaN(d.getTime())) {
        if (!transactionDate) setTransactionDate(d.toISOString().slice(0, 10));
        if (!transactionTime) setTransactionTime(d.toISOString().slice(11, 16));
      }
    }
  }, [
    caseData,
    paymentMode,
    selectedPackageId,
    finalAmount,
    onlineMode,
    transactionId,
    transactionDate,
    transactionTime,
    transactionStatus,
    receiptLink,
    transactionNotes,
    totalBoxes,
  ]);

  // Default behavior: if package is selected, keep the packages list hidden by default.
  useEffect(() => {
    if (selectedPackageId) {
      setShowPackages(false);
    } else {
      setShowPackages(true);
    }
  }, [selectedPackageId]);

  useEffect(() => {
    // fetch all payment types for Transvidhan (per_page big to avoid pagination handling)
    dispatch(listPregenPaymentTypes({ category_type: "Transvidhan", per_page: 50, page_no: 1 }) as any);
  }, [dispatch]);

  // Default UX: once packages are loaded, auto-open the first service (do NOT auto-select).
  useEffect(() => {
    if (paymentTypesLoading) return;
    if (selectedPackageId) return;
    if (expandedServices.length > 0) return;
    if (!activePaymentTypes || activePaymentTypes.length === 0) return;

    const first = activePaymentTypes[0];
    if (!first?.payment_type_name) return;
    setExpandedServices([first.payment_type_name]);
  }, [activePaymentTypes, expandedServices.length, paymentTypesLoading, selectedPackageId]);

  const parseDuration = (
    value: string
  ): { normalized: string | null; error: string | null } => {
    const raw = value.trim().replace(/\s+/g, " ");
    if (!raw) return { normalized: null, error: null };

    // Upto <N> Days  (case-insensitive, flexible spaces, N = 1–4 digits)
    const upto = raw.match(/^upto\s+(\d+)\s+days$/i);
    if (upto) {
      const nStr = upto[1];
      if (nStr.length === 0 || nStr.length > 4) {
        return {
          normalized: null,
          error: 'Upto days must be 1-4 digits (e.g., "Upto 30 Days")',
        };
      }
      const n = Number(nStr);
      if (!Number.isFinite(n) || n <= 0) {
        return {
          normalized: null,
          error: "Upto days must be greater than 0",
        };
      }
      return { normalized: `Upto ${n} Days`, error: null };
    }

    // <A>-<B> Days / Years (case-insensitive, flexible spaces around hyphen)
    const range = raw.match(/^(\d+)\s*-\s*(\d+)\s*(days|years)$/i);
    if (range) {
      const aStr = range[1];
      const bStr = range[2];
      const unitRaw = range[3].toLowerCase();

      if (unitRaw === "days") {
        if (
          aStr.length === 0 ||
          aStr.length > 4 ||
          bStr.length === 0 ||
          bStr.length > 4
        ) {
          return {
            normalized: null,
            error: 'Days range must be 1-4 digits on each side (e.g., "31-90 Days")',
          };
        }
      } else {
        if (
          aStr.length === 0 ||
          aStr.length > 3 ||
          bStr.length === 0 ||
          bStr.length > 3
        ) {
          return {
            normalized: null,
            error: 'Years range must be 1-3 digits on each side (e.g., "1-3 Years")',
          };
        }
      }

      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        return { normalized: null, error: "Invalid numbers in range" };
      }
      if (a <= 0 || b <= 0) {
        return {
          normalized: null,
          error: "Range values must be greater than 0",
        };
      }
      if (a >= b) {
        return {
          normalized: null,
          error: "Start must be less than end (e.g., 3-5 not 5-3)",
        };
      }

      const unit = unitRaw === "days" ? "Days" : "Years";
      return { normalized: `${a}-${b} ${unit}`, error: null };
    }

    return {
      normalized: null,
      error: 'Invalid format. Use "Upto 30 Days", "31-90 Days", or "1-3 Years".',
    };
  };

  const allServices = useMemo(() => groupedByService.map((g) => g.service), [groupedByService]);
  const allOpen = expandedServices.length > 0 && expandedServices.length === allServices.length;
  const toggleAll = () => {
    setExpandedServices(allOpen ? [] : allServices);
  };

  const isPaymentStepDone = useMemo(() => {
    const step = (caseData as any)?.enrollment_step as string | undefined;
    const doneSteps = new Set([
      "work-orders",
      "sample-tracking",
      "sample-processing",
      "product-shipment",
      "follow-up-1",
      "follow-up-2",
      "follow-up-3",
      "completed",
    ]);
    return Boolean((caseData as any)?.payment_package_id) && (!!step ? doneSteps.has(step) : false);
  }, [caseData]);

  const isFormComplete = useMemo(() => {
    if (!selectedPackageId) return false;
    if (!paymentMode) return false;
    if (paymentMode === "CASH") return true;
    // ONLINE: required fields that are currently shown in UI
    return Boolean(transactionId.trim() && transactionDate && transactionTime);
  }, [paymentMode, selectedPackageId, transactionDate, transactionId, transactionTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !caseData) {
      toast.error("Case not found. Please open from a patient.");
      navigate("/transvidhan");
      return;
    }

    // If this step is already completed, keep it view-only and just move forward.
    if (isPaymentStepDone) {
      navigate(`/transvidhan/workflow/sample-received/${caseId}`);
      return;
    }

    if (!selectedPackageId || !selectedService || !selectedPrice) {
      toast.error("Please select a payment package and amount.");
      return;
    }

    if (!paymentMode) {
      toast.error("Please select payment mode (Cash / Online).");
      return;
    }

    // For 100ml packages, use calculated amount; otherwise use selected price or overridden amount
    const resolvedFinalAmount =
      canOverrideAmount && typeof finalAmount === "number"
        ? finalAmount
        : (calculatedFinalAmount ?? selectedPrice);

    if (!Number.isFinite(resolvedFinalAmount) || resolvedFinalAmount <= 0) {
      toast.error("Final amount must be greater than 0.");
      return;
    }

    const maxAmount = calculatedFinalAmount ?? selectedPrice;
    if (resolvedFinalAmount > maxAmount) {
      toast.error(`Final amount cannot exceed ${calculatedFinalAmount ? 'calculated' : 'package'} amount (₹${maxAmount.toLocaleString()})`);
      return;
    }

    const txAmountResolved = resolvedFinalAmount;

    if (paymentMode === "ONLINE") {
      if (!transactionId.trim()) {
        toast.error("Please enter Transaction ID.");
        return;
      }
      // Amount is auto-filled from Final Amount (non-editable)
      if (!transactionDate || !transactionTime) {
        toast.error("Please enter transaction date & time.");
        return;
      }
      // Receipt is optional for online payments (still upload if provided)
    }

    try {
      let uploadedReceiptLink = receiptLink;
      if (paymentMode === "ONLINE" && receiptFile) {
        uploadedReceiptLink = await uploadFile(receiptFile, "transvidan");
        setReceiptLink(uploadedReceiptLink);
      }

      const txDatetime =
        paymentMode === "ONLINE" && transactionDate && transactionTime
          ? `${transactionDate}T${transactionTime}:00.000Z`
          : undefined;

      // Calculate additional package amount for 100ml packages when box count > 1
      let paymentAdditionalPackageAmount: number | undefined = undefined;
      let additionalPackageAmount: number | undefined = undefined;
      if (isSelected100mlPackage && totalBoxes > 1 && additional100mlPackages.length > 0) {
        const correspondingAdditional = additional100mlPackages.find(
          (pkg) => pkg.payment_type_name === selectedService
        );
        if (correspondingAdditional) {
          const additionalAmount = Number(correspondingAdditional.amount || 0);
          const additionalTotal = additionalAmount * (totalBoxes - 1);
          paymentAdditionalPackageAmount = additionalTotal;
          additionalPackageAmount = additionalAmount;
        }
      }

      // Move to the next step in the existing backend stage model.
      await dispatch(
        updateTransvidanCase(caseId, {
          enrollment_step: "work-orders",
          status: "payment-completed",
          payment_status:"PAID",
          // Persist selected package + payment info if backend supports; safe as optional.
          payment_package_id: selectedPackageId,
          payment_package_type: selectedService,
          payment_package_name: selectedDescription || undefined,
          payment_package_duration: selectedDuration || undefined,
          payment_package_amount: selectedPrice,
          payment_final_amount: resolvedFinalAmount,
          additional_package_amount: additionalPackageAmount,
          payment_mode: paymentMode,
          payment_online_mode: paymentMode === "ONLINE" && onlineMode ? (onlineMode as any) : undefined,
          payment_transaction_id: paymentMode === "ONLINE" ? transactionId.trim() : undefined,
          payment_transaction_datetime: paymentMode === "ONLINE" ? txDatetime : undefined,
          payment_transaction_status:
            paymentMode === "ONLINE" && transactionStatus ? (transactionStatus as any) : undefined,
          payment_receipt_link:
            paymentMode === "ONLINE" && uploadedReceiptLink ? uploadedReceiptLink : undefined,
          payment_transaction_notes: paymentMode === "ONLINE" ? transactionNotes.trim() || undefined : undefined,
          // Save total boxes for 100ml bag_type packages
          total_bags: isSelected100mlPackage ? totalBoxes : undefined,
          payment_additional_package_amount: paymentAdditionalPackageAmount,
          payment_actual_final_amount: selectedPrice + (paymentAdditionalPackageAmount ?? 0),
        } as any) as any
      );
      toast.success("Payment selection saved");
      navigate(`/transvidhan/workflow/sample-received/${caseId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save payment selection");
    }
  };

  return (
    <div className="min-h-screen p-3 sm:p-4 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan" className="text-xs sm:text-sm">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href={`/transvidhan/patient-view/${caseId}`} className="text-xs sm:text-sm">Patient</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-xs sm:text-sm">Workflow - Payment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-2 sm:gap-3">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
        <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/transvidhan/patient-view/${caseId}`)}
            className="h-8 w-8 sm:h-10 sm:w-10 shrink-0"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-foreground">Payment</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Step 1 of 3</p>
          </div>
        </div>
        <ThreeStepHeader current={1} caseId={caseId} caseData={caseData as any} />
      </div>

      <Card className="mx-auto overflow-hidden border-primary/10 shadow-sm">
        <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-transparent p-3 sm:p-4 lg:p-6">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base sm:text-lg">Payment Selection</CardTitle>
            {canOverrideAmount && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 sm:h-8 text-xs sm:text-sm"
                onClick={() => {
                  const initial: Record<number, string> = {};
                  bagType100mlPackages.forEach((row) => {
                    const currentDuration =
                      (row as any).duration ||
                      (typeof (row as any).duration_days === "number"
                        ? formatDuration((row as any).duration_days)
                        : "");
                    initial[row.id as number] =
                      parseDuration(currentDuration || "").normalized || (currentDuration || "");
                  });
                  setDurationEdits(initial);
                  setDurationErrors({});
                  setShowDurationDialog(true);
                }}
              >
                Edit durations
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 lg:p-6 pt-4 sm:pt-6">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Total Bags field - shown before package selection */}
            <div className="space-y-1">
              <Label className="text-xs sm:text-sm">
                Total Bags <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min="1"
                value={isPaymentStepDone ? ((caseData as any)?.total_bags ?? totalBoxes) : totalBoxes}
                onChange={(e) => {
                  const value = Math.max(1, Number(e.target.value) || 1);
                  setTotalBoxes(value);
                }}
                disabled={isPaymentStepDone}
                className={`h-8 sm:h-9 text-xs sm:text-sm max-w-[200px] ${isPaymentStepDone ? "bg-muted" : ""}`}
                placeholder="Enter number of boxes"
              />
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {isPaymentStepDone 
                  ? "Payment completed - boxes cannot be edited"
                  : "Enter the total number of boxes before selecting a package"}
              </p>
            </div>

            {isPaymentStepDone ? (
              <Card className="overflow-hidden border-primary/20 shadow-sm">
                <CardHeader className="bg-primary/5 border-b p-3 sm:p-4">
                  <CardTitle className="text-sm sm:text-base">Payment Completed</CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-sm">
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Service</p>
                      <p className="font-medium text-xs sm:text-sm">{(caseData as any)?.payment_package_type || "—"}</p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Duration</p>
                      <p className="font-medium text-xs sm:text-sm">{(caseData as any)?.payment_package_duration || "—"}</p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Amount</p>
                      <p className="font-semibold text-xs sm:text-sm">
                        {(caseData as any)?.payment_package_amount != null
                          ? `₹${Number((caseData as any).payment_package_amount).toLocaleString()}`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Final Amount</p>
                      <p className="font-semibold text-xs sm:text-sm">
                        {(caseData as any)?.payment_final_amount != null
                          ? `₹${Number((caseData as any).payment_final_amount).toLocaleString()}`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-sm">
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Payment Mode</p>
                      <p className="font-medium text-xs sm:text-sm">{(caseData as any)?.payment_mode || "—"}</p>
                    </div>
                    {(caseData as any)?.payment_mode === "ONLINE" ? (
                      <div className="rounded-md border bg-background p-2 sm:p-3">
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Transaction ID</p>
                        <p className="font-medium text-xs sm:text-sm break-all">{(caseData as any)?.payment_transaction_id || "—"}</p>
                      </div>
                    ) : null}
                  </div>

                  {/* Show additional carry bag pricing when total_bags > 1 */}
                  {(caseData as any)?.total_bags != null && Number((caseData as any).total_bags) > 1 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-sm">
                      {(caseData as any)?.additional_package_amount != null ? (
                        <div className="rounded-md border bg-background p-2 sm:p-3">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Additional Carry Bag Price</p>
                          <p className="font-semibold text-xs sm:text-sm">
                            ₹{Number((caseData as any).additional_package_amount).toLocaleString()}
                          </p>
                        </div>
                      ) : null}
                      {(caseData as any)?.payment_additional_package_amount != null ? (
                        <div className="rounded-md border bg-background p-2 sm:p-3">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Total Additional Price</p>
                          <p className="font-semibold text-xs sm:text-sm">
                            ₹{Number((caseData as any).payment_additional_package_amount).toLocaleString()}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {(caseData as any)?.payment_mode === "ONLINE" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-sm">
                      <div className="rounded-md border bg-background p-2 sm:p-3">
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Date & Time</p>
                        <p className="font-medium text-xs sm:text-sm">
                          {(caseData as any)?.payment_transaction_datetime
                            ? new Date((caseData as any).payment_transaction_datetime).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                      <div className="rounded-md border bg-background p-2 sm:p-3">
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Receipt</p>
                        {(caseData as any)?.payment_receipt_link ? (
                          <a
                            href={(caseData as any).payment_receipt_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline text-xs sm:text-sm"
                          >
                            View receipt
                          </a>
                        ) : (
                          <p className="font-medium text-xs sm:text-sm">—</p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : selectedPackageId ? (
              <Card className="overflow-hidden border-primary/20 shadow-sm">
                <CardHeader className="bg-primary/5 border-b p-3 sm:p-4">
                  <CardTitle className="text-sm sm:text-base">Selected Package</CardTitle>
                </CardHeader>
                <CardContent className="p-3 sm:p-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-sm">
                    <div className="rounded-md border bg-background p-2 sm:p-3 transition-shadow hover:shadow-sm">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Service</p>
                      <p className="font-medium text-xs sm:text-sm">{selectedService || "—"}</p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3 transition-shadow hover:shadow-sm">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Duration</p>
                      <p className="font-medium text-xs sm:text-sm">
                        {selectedDuration ? selectedDuration : "—"}
                      </p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3 transition-shadow hover:shadow-sm">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Amount</p>
                      <p className="font-semibold text-xs sm:text-sm">
                        {selectedPrice ? `₹${selectedPrice.toLocaleString()}` : "—"}
                      </p>
                    </div>
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Final Amount</p>
                      <Input
                        type="number"
                        value={
                          canOverrideAmount
                            ? String(finalAmount ?? calculatedFinalAmount ?? selectedPrice ?? "")
                            : String(calculatedFinalAmount ?? selectedPrice ?? "")
                        }
                        onChange={(e) => {
                          const newValue = Number(e.target.value);
                          const maxAmount = calculatedFinalAmount ?? selectedPrice;
                          // Final amount cannot exceed calculated/package amount
                          if (newValue > maxAmount) {
                            toast.error(`Final amount cannot exceed ${calculatedFinalAmount ? 'calculated' : 'package'} amount (₹${maxAmount.toLocaleString()})`);
                            return;
                          }
                          setFinalAmount(newValue);
                        }}
                        max={calculatedFinalAmount ?? selectedPrice}
                        disabled={!canOverrideAmount}
                        className={`h-8 sm:h-9 text-xs sm:text-sm ${!canOverrideAmount ? "bg-muted" : ""}`}
                        placeholder="Enter final amount"
                      />
                      {canOverrideAmount ? (
                        <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground">
                          {isSelected100mlPackage && calculatedFinalAmount !== null 
                            ? `Auto-calculated: ₹${calculatedFinalAmount.toLocaleString()}. You can override.`
                            : `Max: ₹${(calculatedFinalAmount ?? selectedPrice).toLocaleString()}`}
                        </p>
                      ) : (
                        <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground">
                          {isSelected100mlPackage && calculatedFinalAmount !== null
                            ? `Auto-calculated: ₹${calculatedFinalAmount.toLocaleString()}`
                            : "Only ADMIN/MASTER can override."}
                        </p>
                      )}
                    </div>
                    
                  </div>
                  
                  {selectedDescription ? (
                      <p className="text-xs sm:text-sm text-muted-foreground mt-2">
                        <span className="font-medium text-foreground">Qty:</span>{" "}
                        {selectedDescription}
                      </p>
                    ) : null}

                  {/* Show Additional 100ml cost details when box count > 1 */}
                  {isSelected100mlPackage && totalBoxes > 1 && additional100mlPackages.length > 0 ? (
                    <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-3">
                      {/* Find corresponding Additional 100ml package */}
                      {(() => {
                        const correspondingAdditional = additional100mlPackages.find(
                          (pkg) => pkg.payment_type_name === selectedService
                        );
                        if (!correspondingAdditional) return null;
                        
                        const additionalAmount = Number(correspondingAdditional.amount || 0);
                        const additionalTotal = additionalAmount * (totalBoxes - 1);
                        
                        return (
                          <div className="rounded-md border border-muted/50 bg-muted/20 p-2 sm:p-3">
                            <div className="flex items-start gap-2 sm:gap-3">
                              {/* <div className="mt-0.5 w-4 h-4 flex items-center justify-center">
                                <span className="text-[10px] text-muted-foreground">—</span>
                              </div> */}
                              <div className="flex-1">
                                <p className="text-xs sm:text-sm font-medium text-foreground mb-1">
                                  {correspondingAdditional.description || "Every additional 100ml (Additional CRYO Bag)"}
                                </p>
                                <div className="space-y-1">
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                                    Additional Cost: ₹{additionalAmount.toLocaleString()} × {totalBoxes - 1} boxes = ₹{additionalTotal.toLocaleString()}
                                  </p>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                                    Total Calculation: Base ₹{selectedPrice.toLocaleString()} + Additional ₹{additionalTotal.toLocaleString()} = ₹{calculatedFinalAmount?.toLocaleString() || "0"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : null}

                  {/* Package list stays inside the card once a package is selected */}
                  <div className="mt-4 sm:mt-6 space-y-2 sm:space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-semibold text-foreground">Payment Packages <span className="text-destructive">*</span></p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {selectedPackageId ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 sm:h-8 text-xs sm:text-sm"
                            onClick={() => setShowPackages((v) => !v)}
                          >
                            {showPackages ? "Hide packages" : "Change package"}
                          </Button>
                        ) : null}

                        {!paymentTypesLoading && groupedByService.length > 0 && showPackages ? (
                          <Button type="button" variant="outline" size="sm" className="h-7 sm:h-8 text-xs sm:text-sm" onClick={toggleAll}>
                            {allOpen ? "Collapse all" : "Open all"}
                          </Button>
                        ) : null}
                        {paymentTypesLoading ? (
                          <span className="text-[10px] sm:text-xs text-muted-foreground">
                            <Loader2 className="inline-block h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-2 animate-spin" />
                            Loading...
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {showPackages ? (
                      !paymentTypesLoading && filteredPaymentTypes.length === 0 ? (
                        <div className="rounded-md border p-4 sm:p-6 text-center text-xs sm:text-sm text-muted-foreground">
                          No payment packages found.
                        </div>
                      ) : (
                        <RadioGroup
                          value={selectedPackageId ? String(selectedPackageId) : ""}
                          onValueChange={(val) => {
                            const id = Number(val);
                            const row = selectablePaymentTypes.find((r) => r.id === id);
                            if (!row) return;
                            setSelectedPackageId(id);
                            setFinalAmount(Number(row.amount || 0));
                            // Hide after selection; user can re-open if needed.
                            setShowPackages(false);
                            if (row.payment_type_name && !expandedServices.includes(row.payment_type_name)) {
                              setExpandedServices((prev) => [...prev, row.payment_type_name as string]);
                            }
                          }}
                          className="w-full"
                        >
                          <Accordion
                            type="multiple"
                            className="w-full space-y-2"
                            value={expandedServices}
                            onValueChange={(v) => setExpandedServices(v)}
                          >
                          {groupedByService.map(({ service, rows }) => (
                            <AccordionItem key={service} value={service} className="rounded-lg border bg-background shadow-sm">
                              <AccordionTrigger className="px-3 sm:px-4 py-2 sm:py-3 hover:no-underline">
                                <div className="flex w-full items-center justify-between gap-2 sm:gap-3">
                                  <span className="font-medium text-xs sm:text-sm text-left">{service}</span>
                                  <div className="text-right shrink-0">
                                    <span className="block text-[10px] sm:text-xs text-muted-foreground">
                                      Duration: {getDurationSummary(rows)}
                                    </span>
                                  </div>
                                </div>
                              </AccordionTrigger>
                              <AccordionContent className="px-3 sm:px-4 pb-3 sm:pb-4">
                                <div className="space-y-2 sm:space-y-3">
                                  {rows.map((row) => {
                                    const isSelected = selectedPackageId === row.id;
                                    const isAdditional100ml = (row as any)?.bag_type === "Additional 100ml";
                                    const is100ml = (row as any)?.bag_type === "100ml";
                                    
                                    // Skip rendering Additional 100ml as separate cards - they'll be shown inline with 100ml packages
                                    if (isAdditional100ml) return null;
                                    
                                    // Find corresponding Additional 100ml package for this 100ml package
                                    const correspondingAdditional = is100ml 
                                      ? additional100mlPackages.find(
                                          (pkg) => pkg.payment_type_name === row.payment_type_name
                                        )
                                      : null;
                                    
                                    return (
                                      <div
                                        key={row.id}
                                        className={`rounded-md border p-3 sm:p-4 transition-colors ${
                                          isSelected
                                            ? "border-primary bg-primary/5"
                                            : "bg-background hover:bg-muted/20 hover:border-primary/30"
                                        }`}
                                      >
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                                          <label className="flex items-start gap-2 sm:gap-3 cursor-pointer">
                                            <RadioGroupItem value={String(row.id)} id={`pkg-${row.id}`} className="mt-0.5" />
                                            <div className="space-y-0.5 sm:space-y-1">
                                              <p className="text-xs sm:text-sm font-medium text-foreground">
                                                {row.description || "—"}
                                              </p>
                                            </div>
                                          </label>
                                          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pl-5 sm:pl-0">
                                            <p className="text-xs sm:text-sm font-semibold">
                                              ₹{Number(row.amount || 0).toLocaleString()}
                                            </p>
                                            {isSelected ? (
                                              <span className="text-[10px] sm:text-xs font-medium text-primary">Selected</span>
                                            ) : null}
                                          </div>
                                        </div>
                                        {/* Show Additional 100ml info inline within the 100ml package card */}
                                        {is100ml && correspondingAdditional && (
                                          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-muted/50">
                                            <div className="flex items-start gap-2 sm:gap-3">
                                              <div className="mt-0.5 w-4 h-4 flex items-center justify-center">
                                                <span className="text-[10px] text-muted-foreground">—</span>
                                              </div>
                                              <div className="flex-1 flex items-center justify-between">
                                                <p className="text-xs sm:text-sm font-medium text-foreground">
                                                  {correspondingAdditional.description || "Every additional 100ml (Additional CRYO Bag)"}
                                                </p>
                                                <p className="text-xs sm:text-sm font-semibold ml-2 sm:ml-4">
                                                  ₹{Number(correspondingAdditional.amount || 0).toLocaleString()}
                                                </p>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                          </Accordion>
                        </RadioGroup>
                      )
                    ) : (
                      selectedPackageId ? (
                        <div className="rounded-md border bg-muted/20 p-3 sm:p-4 text-xs sm:text-sm text-muted-foreground">
                          Packages are hidden. Click <span className="font-medium text-foreground">Change package</span> to reselect.
                        </div>
                      ) : null
                    )}

                  
                  </div>

                  <div className="mt-3 sm:mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                    <div className="rounded-md border bg-background p-2 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        Payment Mode <span className="text-destructive">*</span>
                      </p>
                      <RadioGroup
                        value={paymentMode}
                        onValueChange={(v) => setPaymentMode(v as any)}
                        className="mt-1.5 sm:mt-2 space-y-1.5 sm:space-y-2"
                      >
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="CASH" />
                          <span className="text-xs sm:text-sm">Cash</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="ONLINE" />
                          <span className="text-xs sm:text-sm">Online transaction</span>
                        </label>
                      </RadioGroup>
                    </div>
                  </div>

                  {paymentMode === "ONLINE" ? (
                    <div className="mt-2 sm:mt-3 rounded-md border bg-background p-2 sm:p-3 space-y-2 sm:space-y-3">
                      {/* <div className="space-y-1">
                        <Label className="text-xs sm:text-sm">Online Mode</Label>
                        <Select value={onlineMode} onValueChange={(v) => setOnlineMode(v as any)}>
                          <SelectTrigger className="h-8 sm:h-9 text-xs sm:text-sm">
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UPI">UPI</SelectItem>
                            <SelectItem value="NET_BANKING">Net Banking</SelectItem>
                            <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                            <SelectItem value="DEBIT_CARD">Debit Card</SelectItem>
                          </SelectContent>
                        </Select>
                      </div> */}

                      <div className="space-y-1">
                        <Label className="text-xs sm:text-sm">
                          Transaction ID <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="Transaction ID / UTR / Ref No."
                          className="h-8 sm:h-9 text-xs sm:text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">Amount</Label>
                          <Input
                            type="number"
                            value={String(finalAmount ?? calculatedFinalAmount ?? selectedPrice ?? 0)}
                            disabled
                            className="bg-muted h-8 sm:h-9 text-xs sm:text-sm"
                          />
                          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                            Auto-filled from Final Amount.
                          </p>
                        </div>
                        {/* <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">Status</Label>
                          <Select value={transactionStatus} onValueChange={(v) => setTransactionStatus(v as any)}>
                            <SelectTrigger className="h-8 sm:h-9 text-xs sm:text-sm">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="SUCCESS">Success</SelectItem>
                              <SelectItem value="PENDING">Pending</SelectItem>
                              <SelectItem value="FAILED">Failed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div> */}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">
                            Date <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="date"
                            value={transactionDate}
                            onChange={(e) => setTransactionDate(e.target.value)}
                            max={new Date().toISOString().split('T')[0]}
                            className="h-8 sm:h-9 text-xs sm:text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs sm:text-sm">
                            Time <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            type="time"
                            value={transactionTime}
                            onChange={(e) => setTransactionTime(e.target.value)}
                            className="h-8 sm:h-9 text-xs sm:text-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs sm:text-sm">Transaction Receipt</Label>
                        <input
                          type="file"
                          id="paymentReceipt"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setReceiptFile(f);
                            setReceiptName(f?.name || "");
                          }}
                        />
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-start sm:items-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => document.getElementById("paymentReceipt")?.click()}
                            className="h-7 sm:h-8 text-xs sm:text-sm"
                          >
                            <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                            Choose File
                          </Button>
                          <span className="text-[10px] sm:text-sm text-muted-foreground truncate max-w-full">
                            {receiptName || (receiptLink ? "Receipt already uploaded" : "No file selected")}
                          </span>
                        </div>
                      </div>

                      {/* <div className="space-y-1">
                        <Label className="text-xs sm:text-sm">Notes (optional)</Label>
                        <Input
                          value={transactionNotes}
                          onChange={(e) => setTransactionNotes(e.target.value)}
                          placeholder="Bank / remarks"
                          className="h-8 sm:h-9 text-xs sm:text-sm"
                        />
                      </div> */}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {!isPaymentStepDone && !selectedPackageId ? (
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">Payment Packages <span className="text-destructive">*</span></p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {!paymentTypesLoading && groupedByService.length > 0 && showPackages ? (
                      <Button type="button" variant="outline" size="sm" className="h-7 sm:h-8 text-xs sm:text-sm" onClick={toggleAll}>
                        {allOpen ? "Collapse all" : "Open all"}
                      </Button>
                    ) : null}
                    {paymentTypesLoading ? (
                      <span className="text-[10px] sm:text-xs text-muted-foreground">
                        <Loader2 className="inline-block h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-2 animate-spin" />
                        Loading...
                      </span>
                    ) : null}
                  </div>
                </div>

                {showPackages ? (
                  !paymentTypesLoading && filteredPaymentTypes.length === 0 ? (
                    <div className="rounded-md border p-4 sm:p-6 text-center text-xs sm:text-sm text-muted-foreground">
                      No payment packages found.
                    </div>
                  ) : (
                    <RadioGroup
                      value={selectedPackageId ? String(selectedPackageId) : ""}
                      onValueChange={(val) => {
                        const id = Number(val);
                        const row = selectablePaymentTypes.find((r) => r.id === id);
                        if (!row) return;
                        setSelectedPackageId(id);
                        setFinalAmount(Number(row.amount || 0));
                        // Hide after selection; user can re-open if needed.
                        setShowPackages(false);
                        if (row.payment_type_name && !expandedServices.includes(row.payment_type_name)) {
                          setExpandedServices((prev) => [...prev, row.payment_type_name as string]);
                        }
                      }}
                      className="w-full"
                    >
                      <Accordion
                        type="multiple"
                        className="w-full space-y-2"
                        value={expandedServices}
                        onValueChange={(v) => setExpandedServices(v)}
                      >
                      {groupedByService.map(({ service, rows }) => (
                        <AccordionItem key={service} value={service} className="rounded-lg border bg-background shadow-sm">
                          <AccordionTrigger className="px-3 sm:px-4 py-2 sm:py-3 hover:no-underline">
                            <div className="flex w-full items-center justify-between gap-2 sm:gap-3">
                              <span className="font-medium text-xs sm:text-sm text-left">{service}</span>
                              <div className="text-right shrink-0">
                                <span className="block text-[10px] sm:text-xs text-muted-foreground">
                                  Duration: {getDurationSummary(rows)}
                                </span>
                              </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-3 sm:px-4 pb-3 sm:pb-4">
                            <div className="space-y-2 sm:space-y-3">
                              {rows.map((row) => {
                                const isSelected = selectedPackageId === row.id;
                                const isAdditional100ml = (row as any)?.bag_type === "Additional 100ml";
                                const is100ml = (row as any)?.bag_type === "100ml";
                                
                                // Skip rendering Additional 100ml as separate cards - they'll be shown inline with 100ml packages
                                if (isAdditional100ml) return null;
                                
                                // Find corresponding Additional 100ml package for this 100ml package
                                const correspondingAdditional = is100ml 
                                  ? additional100mlPackages.find(
                                      (pkg) => pkg.payment_type_name === row.payment_type_name
                                    )
                                  : null;
                                
                                return (
                                  <div
                                    key={row.id}
                                    className={`rounded-md border p-3 sm:p-4 transition-colors ${
                                      isSelected
                                        ? "border-primary bg-primary/5"
                                        : "bg-background hover:bg-muted/20 hover:border-primary/30"
                                    }`}
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                                      <label className="flex items-start gap-2 sm:gap-3 cursor-pointer">
                                        <RadioGroupItem value={String(row.id)} id={`pkg-${row.id}`} className="mt-0.5" />
                                        <div className="space-y-0.5 sm:space-y-1">
                                          <p className="text-xs sm:text-sm font-medium text-foreground">
                                            {row.description || "—"}
                                          </p>
                                        </div>
                                      </label>
                                      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pl-5 sm:pl-0">
                                        <p className="text-xs sm:text-sm font-semibold">
                                          ₹{Number(row.amount || 0).toLocaleString()}
                                        </p>
                                        {isSelected ? (
                                          <span className="text-[10px] sm:text-xs font-medium text-primary">Selected</span>
                                        ) : null}
                                      </div>
                                    </div>
                                    {/* Show Additional 100ml info inline within the 100ml package card */}
                                    {is100ml && correspondingAdditional && (
                                      <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-muted/50">
                                        <div className="flex items-start gap-2 sm:gap-3">
                                          <div className="flex-1 flex items-center justify-between">
                                            <p className="text-xs sm:text-sm font-medium text-foreground">
                                              {correspondingAdditional.description || "Every additional 100ml (Additional CRYO Bag)"}
                                            </p>
                                            <p className="text-xs sm:text-sm font-semibold ml-2 sm:ml-4">
                                              ₹{Number(correspondingAdditional.amount || 0).toLocaleString()}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                      </Accordion>
                    </RadioGroup>
                  )
                ) : null}
              </div>
            ) : null}

            {!isPaymentStepDone ? (
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <Button
                  type="submit"
                  className="flex-1 sm:flex-none h-9 sm:h-10 text-sm"
                  disabled={paymentTypesLoading || (!isPaymentStepDone && !isFormComplete)}
                >
                  <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                  Save
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Dialog
        open={showDurationDialog}
        onOpenChange={(open) => {
          if (!savingDurations) {
            setShowDurationDialog(open);
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit payment durations</DialogTitle>
            <DialogDescription>
              Update duration for Transvidhan 100ml payment packages. Format must be like{" "}
              <span className="font-medium">"Upto 30 Days"</span>,{" "}
              <span className="font-medium">"31-90 Days"</span>, or{" "}
              <span className="font-medium">"1-3 Years"</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto text-xs sm:text-sm">
            {bagType100mlPackages.length === 0 ? (
              <p className="text-muted-foreground">No 100ml payment packages found.</p>
            ) : (
              bagType100mlPackages.map((row) => {
                const id = row.id as number;
                const value = durationEdits[id] ?? "";
                const error = durationErrors[id];
                return (
                  <div key={id} className="space-y-1 border rounded-md p-2.5 sm:p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium truncate">
                        {(row as any).payment_type_name || "Untitled package"}
                      </div>
                      {/* <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        ID: {id}
                      </span> */}
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] sm:text-xs">
                        Duration <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        value={value}
                        onChange={(e) => {
                          const next = e.target.value;
                          setDurationEdits((prev) => ({ ...prev, [id]: next }));
                          if (durationErrors[id]) {
                            setDurationErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[id];
                              return copy;
                            });
                          }
                        }}
                        placeholder='e.g. "Upto 30 Days", "31-90 Days", "1-3 Years"'
                        maxLength={50}
                        className={error ? "border-destructive" : ""}
                      />
                      {error && <p className="text-[10px] sm:text-xs text-destructive">{error}</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDurationDialog(false)}
              disabled={savingDurations}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={async () => {
                if (bagType100mlPackages.length === 0) {
                  setShowDurationDialog(false);
                  return;
                }
                const nextErrors: Record<number, string> = {};
                const normalizedById: Record<number, string> = {};
                bagType100mlPackages.forEach((row) => {
                  const id = row.id as number;
                  const raw = (durationEdits[id] ?? "").trim();
                  if (!raw) {
                    nextErrors[id] = "Duration is required";
                  } else {
                    const parsed = parseDuration(raw);
                    if (!parsed.normalized) {
                      nextErrors[id] =
                        parsed.error ||
                        'Invalid format. Use "Upto 30 Days", "31-90 Days", or "1-3 Years".';
                    } else {
                      normalizedById[id] = parsed.normalized;
                    }
                  }
                });
                if (Object.keys(nextErrors).length > 0) {
                  setDurationErrors(nextErrors);
                  toast.error("Please fix invalid durations before saving.");
                  return;
                }
                try {
                  setSavingDurations(true);
                  const payload: { id: number | string; duration: string }[] = [];
                  const addedAdditional = new Set<number | string>();

                  bagType100mlPackages.forEach((row) => {
                    const id = row.id as number | string;
                    const newDuration =
                      normalizedById[row.id as number] ||
                      parseDuration(durationEdits[row.id as number] ?? "").normalized ||
                      "";

                    const originalDurationRaw =
                      (row as any).duration ||
                      (typeof (row as any).duration_days === "number"
                        ? formatDuration((row as any).duration_days)
                        : "");
                    const originalDuration =
                      parseDuration(originalDurationRaw).normalized || originalDurationRaw;

                    // Only push 100ml record if duration actually changed
                    if (newDuration !== originalDuration) {
                      payload.push({ id, duration: newDuration });
                    }

                    const relatedAdditional = additional100mlPackages.find(
                      (pkg) => pkg.payment_type_name === row.payment_type_name
                    );
                    if (relatedAdditional && !addedAdditional.has(relatedAdditional.id)) {
                      const additionalOriginalRaw =
                        (relatedAdditional as any).duration ||
                        (typeof (relatedAdditional as any).duration_days === "number"
                          ? formatDuration((relatedAdditional as any).duration_days)
                          : "");
                      const additionalOriginal =
                        parseDuration(additionalOriginalRaw).normalized || additionalOriginalRaw;

                      // Only push related Additional 100ml if its duration would change
                      if (newDuration !== additionalOriginal) {
                        addedAdditional.add(relatedAdditional.id as number | string);
                        payload.push({
                          id: relatedAdditional.id,
                          duration: newDuration,
                        });
                      }
                    }
                  });

                  if (payload.length === 0) {
                    toast.success("No duration changes to save");
                    setShowDurationDialog(false);
                    setSavingDurations(false);
                    return;
                  }

                  await dispatch(bulkUpdatePregenPaymentDurations(payload) as any);
                  toast.success("Payment durations updated");
                  setShowDurationDialog(false);
                  // Refresh list to reflect latest durations
                  dispatch(
                    listPregenPaymentTypes({
                      category_type: "Transvidhan",
                      per_page: 50,
                      page_no: 1,
                    }) as any
                  );
                } catch (err: any) {
                  toast.error(err?.message || "Failed to update payment durations");
                } finally {
                  setSavingDurations(false);
                }
              }}
              disabled={savingDurations || bagType100mlPackages.length === 0}
            >
              {savingDurations && (
                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 animate-spin" />
              )}
              Save durations
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
