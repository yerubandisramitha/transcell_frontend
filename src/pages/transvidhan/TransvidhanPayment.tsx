import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { getTransvidanCase, listPregenPaymentTypes, updateTransvidanCase } from "@/redux/Action/action";
import { ArrowLeft, Save, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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

  const activePaymentTypes = useMemo(() => {
    return (paymentTypes || []).filter((x) => x?.is_active !== false);
  }, [paymentTypes]);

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
    if (!q) return activePaymentTypes;
    return activePaymentTypes.filter((x) => {
      const name = (x.payment_type_name || "").toLowerCase();
      const desc = (x.description || "").toLowerCase();
      return name.includes(q) || desc.includes(q);
    });
  }, [activePaymentTypes, searchTerm]);

  const serviceOptions = useMemo(() => {
    const uniq = new Set<string>();
    filteredPaymentTypes.forEach((x) => {
      if (x?.payment_type_name) uniq.add(x.payment_type_name);
    });
    return Array.from(uniq);
  }, [filteredPaymentTypes]);

  const groupedByService = useMemo(() => {
    const map = new Map<string, typeof filteredPaymentTypes>();
    filteredPaymentTypes.forEach((row) => {
      const key = row.payment_type_name || "Other";
      const existing = map.get(key) || [];
      existing.push(row);
      map.set(key, existing);
    });
    // stable order: serviceOptions first, then anything else
    const orderedKeys = [
      ...serviceOptions,
      ...Array.from(map.keys()).filter((k) => !serviceOptions.includes(k)),
    ];
    return orderedKeys
      .filter((k) => map.has(k))
      .map((k) => ({ service: k, rows: map.get(k)! }));
  }, [filteredPaymentTypes, serviceOptions]);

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

    const resolvedFinalAmount =
      canOverrideAmount && typeof finalAmount === "number"
        ? finalAmount
        : selectedPrice;

    if (!Number.isFinite(resolvedFinalAmount) || resolvedFinalAmount <= 0) {
      toast.error("Final amount must be greater than 0.");
      return;
    }

    if (resolvedFinalAmount > selectedPrice) {
      toast.error(`Final amount cannot exceed package amount (₹${selectedPrice.toLocaleString()})`);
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
          payment_mode: paymentMode,
          payment_online_mode: paymentMode === "ONLINE" && onlineMode ? (onlineMode as any) : undefined,
          payment_transaction_id: paymentMode === "ONLINE" ? transactionId.trim() : undefined,
          payment_transaction_datetime: paymentMode === "ONLINE" ? txDatetime : undefined,
          payment_transaction_status:
            paymentMode === "ONLINE" && transactionStatus ? (transactionStatus as any) : undefined,
          payment_receipt_link:
            paymentMode === "ONLINE" && uploadedReceiptLink ? uploadedReceiptLink : undefined,
          payment_transaction_notes: paymentMode === "ONLINE" ? transactionNotes.trim() || undefined : undefined,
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
          <CardTitle className="text-base sm:text-lg">Payment Selection</CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 lg:p-6 pt-4 sm:pt-6">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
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
                            ? String(finalAmount ?? selectedPrice ?? "")
                            : String(selectedPrice || "")
                        }
                        onChange={(e) => {
                          const newValue = Number(e.target.value);
                          // Final amount cannot exceed package amount
                          if (newValue > selectedPrice) {
                            toast.error(`Final amount cannot exceed package amount (₹${selectedPrice.toLocaleString()})`);
                            return;
                          }
                          setFinalAmount(newValue);
                        }}
                        max={selectedPrice}
                        disabled={!canOverrideAmount}
                        className={`h-8 sm:h-9 text-xs sm:text-sm ${!canOverrideAmount ? "bg-muted" : ""}`}
                        placeholder="Enter final amount"
                      />
                      {canOverrideAmount ? (
                        <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground">
                          Max: ₹{selectedPrice.toLocaleString()}
                        </p>
                      ) : (
                        <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground">
                          Only ADMIN/MASTER can override.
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
                            const row = activePaymentTypes.find((r) => r.id === id);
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
                            value={String(finalAmount ?? selectedPrice ?? 0)}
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
                        const row = activePaymentTypes.find((r) => r.id === id);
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
    </div>
  );
}
