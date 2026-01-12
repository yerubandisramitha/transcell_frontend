import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, CreditCard, CheckCircle2, Loader2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/redux/store";
import {
  clearSelectedPregenClient,
  getPregenClient,
  updatePregenClient,
  createRazorpayOrder,
  razorpayCallback,
  listPregenPaymentTypes,
} from "@/redux/Action/action";
import { getStagePath } from "./workflowConfig";
import type { PregenPaymentType } from "@/redux/Reducer/initialReducerState";

export default function Payment() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get("id") || "";
  const { selected, selectedId, detailsLoading, error } = useSelector(
    (state: RootState) => state.pregen
  );
  const { paymentTypes, paymentTypesLoading, paymentTypesError } = useSelector(
    (state: RootState) => state.pregen
  );
  const [isSaving, setIsSaving] = useState(false);

  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string>("");

  const selectedPaymentType = useMemo(() => {
    return paymentTypes.find((pt) => String(pt.id) === String(selectedPaymentTypeId)) || null;
  }, [paymentTypes, selectedPaymentTypeId]);

  const selectedAmount = selectedPaymentType?.amount ?? 0;
  const packageName = selectedPaymentType?.payment_type_name || "Select Payment Option";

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

  // Check if user is PREGEN
  const isPregenUser = userRole === "PREGEN";

  const client =
    clientId && selected && String(selected.id) === clientId ? selected : null;

  // Razorpay integration helper
  const loadScript = async (src: string) => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    }) as Promise<boolean>;
  };

  useEffect(() => {
    if (clientId) {
      dispatch(getPregenClient(clientId));
    } else {
      dispatch(clearSelectedPregenClient());
    }
    return () => {
      dispatch(clearSelectedPregenClient());
    };
  }, [dispatch, clientId]);

  useEffect(() => {
    // Default category_type is "Pregen", but passing explicitly keeps intent clear.
    dispatch(listPregenPaymentTypes({ category_type: "Pregen" }) as any);
  }, []);

  useEffect(() => {
    if (selectedPaymentTypeId) return;
    if (!paymentTypes || paymentTypes.length === 0) return;
    const firstActive = paymentTypes.find((x: PregenPaymentType) => x?.is_active) || paymentTypes[0];
    if (firstActive) setSelectedPaymentTypeId(String(firstActive.id));
  }, [paymentTypes, selectedPaymentTypeId]);

  const isClientLoading =
    detailsLoading &&
    (!selectedId || String(selectedId) === clientId ? !client : true);

  const handlePayment = async () => {
    if (!clientId) {
      toast.error("Missing client reference. Start from Enrollment.");
      return;
    }

    if (!selectedPaymentType) {
      toast.error("Please select a payment option");
      return;
    }

    if (!Number.isFinite(selectedAmount) || selectedAmount <= 0) {
      toast.error("Invalid amount for selected payment option");
      return;
    }

    try {
      setIsSaving(true);
      const toastId = toast.loading("Please wait...");

      // Create Razorpay order via Redux - fixed amount, PREGEN category
      const orderResponse: any = await dispatch(
        createRazorpayOrder({
          amount: Number(((selectedAmount * 100) as number).toPrecision(12)),
          category: "PREGEN",
        }) as any
      );

      if (orderResponse?.data?.id) {
        const isLoaded = await loadScript(
          "https://checkout.razorpay.com/v1/checkout.js"
        );
        if (!isLoaded) {
          toast.dismiss(toastId);
          toast.error("Razorpay SDK failed to load. Are you online?");
          return;
        }

        const razorKey = import.meta.env.VITE_RAZORPAY_KEY as string;
        const options: any = {
          key: razorKey,
          amount: orderResponse.data.amount,
          currency: orderResponse.data.currency,
          name:
            (client && `${client.first_name} ${client.last_name}`.trim()) ||
            "Pregen Client",
          description: packageName,
          order_id: orderResponse.data.id,
          handler: async (response: any) => {
            try {
              const callbackResponse: any = await dispatch(
                razorpayCallback({
                  payment_transaction_id: orderResponse.data.id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpayOrderId: orderResponse.data.id,
                  razorpaySignature: response.razorpay_signature,
                }) as any
              );

              if (callbackResponse?.meta?.status || callbackResponse?.success) {
                toast.success("Payment Successful!", { duration: 2000 });

                try {
                  await dispatch(
                    updatePregenClient(clientId, {
                      status: "Payment Completed",
                      payment_status: "completed",
                      enrollment_step: "health-check",
                      payment_amount: Number(selectedAmount),
                      payment_package_type: selectedPaymentType?.payment_type_name,
                    }) as any
                  );
                  // Navigate directly to health-check step after successful payment
                  navigate(getStagePath("health-check", clientId));
                } catch (updateError: any) {
                  console.error(
                    "Failed to update client payment status:",
                    updateError
                  );
                  toast.error(
                    "Payment captured but failed to update status. Please refresh."
                  );
                }
              } else {
                toast.error("Payment verification failed!", { duration: 2000 });
              }
            } catch (err) {
              console.error("Payment callback error:", err);
              toast.error("Payment verification failed!");
            } finally {
              setIsSaving(false);
            }
          },
          prefill: {
            name:
              (client && `${client.first_name} ${client.last_name}`.trim()) ||
              "",
            email: client?.email || "",
            contact:
              client?.mobile_number || client?.alternate_number || "",
          },
          theme: { color: "#4F46E5" },
          modal: {
            ondismiss: function () {
              toast.error("Payment cancelled");
              setIsSaving(false);
            },
          },
        };

        const rz = new (window as any).Razorpay(options);
        rz.open();
        toast.dismiss(toastId);
      } else {
        toast.dismiss(toastId);
        toast.error("Failed to initialize payment", { duration: 3000 });
        setIsSaving(false);
      }
    } catch (error) {
      console.error("Error in Razorpay payment:", error);
      toast.error("Failed to initialize payment");
      setIsSaving(false);
    }
  };

  // Check if user has PREGEN role
  if (!isPregenUser) {
    return (
      <div className="min-h-screen bg-background p-4 lg:p-8 space-y-6 animate-fade-in">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/pregen">Pregen / TransGENID</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Payment</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex items-center gap-4">
          <Link to="/pregen">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Enrollment Payment
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Genetic Counseling Workflow - Step 2 of 7
            </p>
          </div>
        </div>

        <div className="mx-auto flex items-center justify-center min-h-[400px]">
          <Card className="max-w-md">
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/20 flex items-center justify-center mb-2">
                <Clock className="h-10 w-10 text-yellow-600 dark:text-yellow-500" />
              </div>
              <h2 className="text-lg font-semibold">Payment Pending</h2>
              <p className="text-sm text-muted-foreground">
                Client payment is currently pending. Please wait for the payment to be completed.
              </p>
              <div className="flex flex-col gap-3 mt-6">
                <Button onClick={() => navigate("/pregen")}>
                  Back to List
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 space-y-4">
            <p className="font-semibold text-lg text-foreground">
              Select a client to continue
            </p>
            <p className="text-sm text-muted-foreground">
              Please start from the enrollment step to create a client before
              recording the payment.
            </p>
            <Button onClick={() => navigate("/pregen/enrollment")}>
              Go to Enrollment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isClientLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // If payment is already completed, don't show payment UI again
  if (client && client.payment_status === "completed") {
    const paidPackage = client.payment_package_type || "—";
    const paidAmount =
      typeof client.payment_amount === "number" ? client.payment_amount : null;

    return (
      <div className="min-h-screen bg-background p-4 lg:p-8 space-y-6 animate-fade-in">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/pregen">Pregen / TransGENID</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Payment</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex items-center gap-4">
          <Link to="/pregen">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Enrollment Payment
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Genetic Counseling Workflow - Step 2 of 7
            </p>
          </div>
        </div>

        <div className="mx-auto flex items-center justify-center min-h-[400px]">
          <Card className="max-w-md">
            <CardContent className="p-6 space-y-4 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-2">
                <CheckCircle2 className="h-10 w-10 text-success" />
              </div>
              <h2 className="text-lg font-semibold">Payment already completed</h2>
              <p className="text-sm text-muted-foreground">
                Your enrollment payment has already been processed. Continue to the next step.
              </p>

              <div className="mt-2 rounded-md border bg-muted/30 p-4 text-left space-y-2">
                <p className="text-sm font-medium text-foreground">Payment Summary</p>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Package</span>
                  <span className="font-medium text-foreground text-right">
                    {paidPackage}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-semibold text-foreground">
                    {paidAmount !== null ? `₹${paidAmount.toLocaleString()}` : "—"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 mt-6">
                <Button onClick={() => navigate(getStagePath("health-check", clientId))}>
                  Continue to Health Check
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/pregen")}
                >
                  Back to Enrollment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error && !client) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 space-y-4">
            <p className="text-lg font-semibold text-destructive">
              Failed to load client
            </p>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button onClick={() => navigate("/pregen")}>Back to list</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8 space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/pregen">Pregen / TransGENID</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Payment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Link to="/pregen">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Enrollment Payment
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 2 of 7
          </p>
        </div>
      </div>

      <div className="mx-auto space-y-6">
        <Card className="border-primary/20">
          <CardHeader className="bg-primary/5">
            <CardTitle className="flex items-center justify-between">
              <span>Package Details</span>
              <CreditCard className="h-5 w-5 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-foreground">
                    {packageName}
                  </p>
                  {client && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Client: {client.first_name} {client.last_name}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">
                    {selectedPaymentType?.description ||
                      "Select a payment option to continue with the enrollment payment."}
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">Payment Options</p>
                  {paymentTypesLoading && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading...
                    </div>
                  )}
                </div>

                {paymentTypesError && (
                  <div className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                    {paymentTypesError}
                  </div>
                )}

                {!paymentTypesLoading && !paymentTypesError && paymentTypes.length === 0 && (
                  <div className="mt-2 rounded-md border border-muted p-3 text-xs text-muted-foreground">
                    No payment options available.
                  </div>
                )}

                {paymentTypes.length > 0 && (
                  <RadioGroup
                    className="mt-3 space-y-3"
                    value={selectedPaymentTypeId}
                    onValueChange={setSelectedPaymentTypeId}
                  >
                    {paymentTypes
                      .filter((x) => x?.is_active !== false)
                      .map((pt) => (
                        <div
                          key={pt.id}
                          className="flex items-start justify-between gap-3 rounded-md border p-3"
                        >
                          <div className="flex items-start gap-3">
                            <RadioGroupItem value={String(pt.id)} id={`payment-type-${pt.id}`} />
                            <div className="space-y-1">
                              <Label
                                htmlFor={`payment-type-${pt.id}`}
                                className="font-medium"
                              >
                                {pt.payment_type_name}
                              </Label>
                              {/* {pt.description && (
                                <p className="text-xs text-muted-foreground">
                                  {pt.description}
                                </p>
                              )} */}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-foreground">
                              ₹{Number(pt.amount || 0).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                  </RadioGroup>
                )}
              </div>

              <div className="pt-4 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-lg font-semibold text-foreground">
                    Enrollment Fee
                  </span>
                  <span className="text-2xl font-bold text-primary">
                    ₹{Number(selectedAmount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={handlePayment}
                    className="w-full sm:w-auto"
                    disabled={isSaving || !selectedPaymentType || paymentTypesLoading}
                  >
                    {isSaving && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Pay ₹{Number(selectedAmount || 0).toLocaleString()}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => navigate("/pregen")}
                    disabled={isSaving}
                  >
                    Back
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

