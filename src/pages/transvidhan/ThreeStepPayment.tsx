import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { getTransvidanCase, listPregenPaymentTypes, updateTransvidanCase } from "@/redux/Action/action";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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

function StepHeader({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { id: 1, label: "Payment" },
    { id: 2, label: "Sample Received Details" },
    { id: 3, label: "Product Retrieval Details" },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {steps.map((s) => (
        <div
          key={s.id}
          className={`rounded-full px-3 py-1 border ${
            s.id === current
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-muted/30 text-muted-foreground border-border"
          }`}
        >
          {s.id}. {s.label}
        </div>
      ))}
    </div>
  );
}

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
  const [finalAmount, setFinalAmount] = useState<number | null>(null);
  const [paymentMode, setPaymentMode] = useState<"CASH" | "ONLINE" | "">("");
  const [transactionId, setTransactionId] = useState<string>("");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !caseData) {
      toast.error("Case not found. Please open from a patient.");
      navigate("/transvidhan");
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

    if (paymentMode === "ONLINE" && !transactionId.trim()) {
      toast.error("Please enter transaction details.");
      return;
    }

    try {
      // Move to the next step in the existing backend stage model.
      await dispatch(
        updateTransvidanCase(caseId, {
          enrollment_step: "work-orders",
          status: "work-orders",
          // Persist selected package + payment info if backend supports; safe as optional.
          payment_package_id: selectedPackageId,
          payment_package_type: selectedService,
          payment_package_amount: selectedPrice,
          payment_final_amount: resolvedFinalAmount,
          payment_mode: paymentMode,
          payment_transaction_id: paymentMode === "ONLINE" ? transactionId.trim() : undefined,
          payment_transaction_notes: paymentMode === "ONLINE" ? transactionNotes.trim() || undefined : undefined,
        } as any) as any
      );
      toast.success("Payment selection saved");
      navigate(`/transvidhan/3step/sample-received/${caseId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save payment selection");
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href={`/transvidhan/patient-view/${caseId}`}>Patient</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Workflow - Payment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Payment</h1>
            <p className="text-sm text-muted-foreground mt-1">Step 1 of 3</p>
          </div>
        </div>
        <StepHeader current={1} />
      </div>

      <Card className="mx-auto border-primary/10 shadow-sm">
        <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-transparent">
          <CardTitle className="text-lg">Payment Selection</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">


            {selectedPackageId ? (
              <Card className="border-primary/20 shadow-sm">
                <CardHeader className="bg-primary/5 border-b">
                  <CardTitle className="text-base">Selected Package</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-md border bg-background p-3 transition-shadow hover:shadow-sm">
                      <p className="text-xs text-muted-foreground">Service</p>
                      <p className="font-medium">{selectedService || "—"}</p>
                    </div>
                    <div className="rounded-md border bg-background p-3 transition-shadow hover:shadow-sm">
                      <p className="text-xs text-muted-foreground">Duration</p>
                      <p className="font-medium">
                        {selectedDuration ? selectedDuration : "—"}
                      </p>
                    </div>
                    <div className="rounded-md border bg-background p-3 transition-shadow hover:shadow-sm">
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-semibold">
                        {selectedPrice ? `₹${selectedPrice.toLocaleString()}` : "—"}
                      </p>
                    </div>
                  </div>
                  {selectedDescription ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">Qty:</span>{" "}
                      {selectedDescription}
                    </p>
                  ) : null}
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-md border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Final Amount</p>
                      <Input
                        type="number"
                        value={
                          canOverrideAmount
                            ? String(finalAmount ?? selectedPrice ?? "")
                            : String(selectedPrice || "")
                        }
                        onChange={(e) => setFinalAmount(Number(e.target.value))}
                        disabled={!canOverrideAmount}
                        className={!canOverrideAmount ? "bg-muted" : ""}
                        placeholder="Enter final amount"
                      />
                      {!canOverrideAmount ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Only ADMIN/MASTER can override final amount.
                        </p>
                      ) : null}
                    </div>
                    <div className="rounded-md border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Payment Mode</p>
                      <RadioGroup
                        value={paymentMode}
                        onValueChange={(v) => setPaymentMode(v as any)}
                        className="mt-2 space-y-2"
                      >
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="CASH" />
                          <span className="text-sm">Cash</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <RadioGroupItem value="ONLINE" />
                          <span className="text-sm">Online transaction</span>
                        </label>
                      </RadioGroup>
                    </div>
                  </div>

                  {paymentMode === "ONLINE" ? (
                    <div className="mt-3 rounded-md border bg-background p-3 space-y-3">
                      <div className="space-y-1">
                        <Label className="text-sm">Transaction Details</Label>
                        <Input
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="Transaction ID / UTR / Ref No."
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-sm">Notes (optional)</Label>
                        <Input
                          value={transactionNotes}
                          onChange={(e) => setTransactionNotes(e.target.value)}
                          placeholder="Bank / remarks"
                        />
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">Payment Packages</p>
                <div className="flex items-center gap-2">
                  {!paymentTypesLoading && groupedByService.length > 0 ? (
                    <Button type="button" variant="outline" size="sm" className="h-8" onClick={toggleAll}>
                      {allOpen ? "Collapse all" : "Open all"}
                    </Button>
                  ) : null}
                  {paymentTypesLoading ? (
                    <span className="text-xs text-muted-foreground">
                      <Loader2 className="inline-block h-3.5 w-3.5 mr-2 animate-spin" />
                      Loading...
                    </span>
                  ) : null}
                </div>
              </div>

              {!paymentTypesLoading && filteredPaymentTypes.length === 0 ? (
                <div className="rounded-md border p-6 text-center text-sm text-muted-foreground">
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
                      <AccordionTrigger className="px-4 py-3 hover:no-underline">
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="font-medium">{service}</span>
                          <div className="text-right">
                            <span className="block text-xs text-muted-foreground">
                              Duration: {getDurationSummary(rows)}
                            </span>
                            {/* <span className="block text-xs text-muted-foreground">
                              {rows.length} option{rows.length === 1 ? "" : "s"}
                            </span> */}
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-3">
                          {rows.map((row) => {
                            const isSelected = selectedPackageId === row.id;
                            return (
                              <div
                                key={row.id}
                                className={`rounded-md border p-4 transition-colors ${
                                  isSelected
                                    ? "border-primary bg-primary/5"
                                    : "bg-background hover:bg-muted/20 hover:border-primary/30"
                                }`}
                              >
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                  <label className="flex items-start gap-3 cursor-pointer">
                                    <RadioGroupItem value={String(row.id)} id={`pkg-${row.id}`} />
                                    <div className="space-y-1">
                                      <p className="text-sm font-medium text-foreground">
                                        {row.description || "—"}
                                      </p>
                                    </div>
                                  </label>
                                  <div className="flex items-center justify-between md:justify-end gap-3">
                                    <p className="text-sm font-semibold">
                                      ₹{Number(row.amount || 0).toLocaleString()}
                                    </p>
                                    {isSelected ? (
                                      <span className="text-xs font-medium text-primary">Selected</span>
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
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="submit"
                className="flex-1 sm:flex-none"
                disabled={paymentTypesLoading || !selectedPackageId}
              >
                <Save className="h-4 w-4 mr-2" />
                Save & Continue
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(`/transvidhan/patient-view/${caseId}`)}>
                Back to Patient
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


