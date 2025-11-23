import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, CreditCard, CheckCircle2, Loader2 } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { AppDispatch, RootState } from "@/redux/store";
import {
  clearSelectedPregenClient,
  getPregenClient,
  updatePregenClient,
} from "@/redux/Action/action";
import { getStagePath } from "./workflowConfig";

export default function Payment() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get("id") || "";
  const { selected, selectedId, detailsLoading, error } = useSelector(
    (state: RootState) => state.pregen
  );
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const enrollmentFee = 5000;
  const packageName = "Pregen Genetic Counseling Package";

  const client =
    clientId && selected && String(selected.id) === clientId ? selected : null;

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

  const isClientLoading =
    detailsLoading &&
    (!selectedId || String(selectedId) === clientId ? !client : true);

  const handlePayment = async () => {
    if (!clientId) {
      toast.error("Missing client reference. Start from Enrollment.");
      return;
    }
    try {
      setIsSaving(true);
      await dispatch(
        updatePregenClient(clientId, {
          status: "Payment Completed",
          enrollment_step: "health-check",
          payment_method: paymentMethod,
        }) as any
      );
      toast.success("Payment recorded");
      setShowSuccessModal(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to record payment"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    navigate(getStagePath("health-check", clientId));
  };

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
        <Link to={getStagePath("enrollment", clientId)}>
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
                    Comprehensive genetic counseling and predictive health
                    assessment
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t flex justify-between items-center">
                <span className="text-lg font-semibold text-foreground">
                  Enrollment Fee
                </span>
                <span className="text-2xl font-bold text-primary">
                  ₹{enrollmentFee.toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Select Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={paymentMethod}
              onValueChange={setPaymentMethod}
              className="space-y-4"
            >
              <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="upi" id="upi" />
                <Label htmlFor="upi" className="flex-1 cursor-pointer">
                  <div className="font-medium">UPI Payment</div>
                  <div className="text-sm text-muted-foreground">
                    Pay using Google Pay, PhonePe, Paytm
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="card" id="card" />
                <Label htmlFor="card" className="flex-1 cursor-pointer">
                  <div className="font-medium">Credit / Debit Card</div>
                  <div className="text-sm text-muted-foreground">
                    Visa, Mastercard, Rupay accepted
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value="netbanking" id="netbanking" />
                <Label
                  htmlFor="netbanking"
                  className="flex-1 cursor-pointer"
                >
                  <div className="font-medium">Net Banking</div>
                  <div className="text-sm text-muted-foreground">
                    Pay via your bank account
                  </div>
                </Label>
              </div>
            </RadioGroup>

            <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-6 border-t">
              <Button
                onClick={handlePayment}
                className="w-full sm:flex-1"
                disabled={isSaving}
              >
                {isSaving && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Pay ₹{enrollmentFee.toLocaleString()}
              </Button>
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => navigate(getStagePath("enrollment", clientId))}
                disabled={isSaving}
              >
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-10 w-10 text-success" />
            </div>
            <DialogTitle className="text-center text-xl">
              Payment Successful!
            </DialogTitle>
            <DialogDescription className="text-center space-y-2">
              <p>Your enrollment payment has been processed successfully.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Notification sent to Finance Team.
              </p>
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center mt-4">
            <Button onClick={handleSuccessClose}>
              Continue to Health Check
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

