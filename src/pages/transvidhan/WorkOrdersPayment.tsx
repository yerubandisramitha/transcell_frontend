import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Save, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { toast } from "sonner"; // Using sonner for consistency

const cellFractions = [
  { id: "msc", label: "Mesenchymal Stem Cells (MSC)" },
  { id: "nk", label: "Natural Killer (NK) Cells" },
  { id: "tregs", label: "Regulatory T Cells (Tregs)" },
  { id: "dendritic", label: "Dendritic Cells" },
  { id: "cd34", label: "CD34+ Stem Cells" },
  { id: "car-t", label: "CAR-T Cells" },
  { id: "tils", label: "Tumor Infiltrating Lymphocytes (TILs)" },
];

type FormErrors = {
  selectedFractions?: string;
  stageOfApplication?: string;
  amount?: string;
  paymentMethod?: string;
};

export default function WorkOrdersPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  const caseData = location.state?.caseData;
  const viewMode = location.state?.viewMode;

  const [selectedFractions, setSelectedFractions] = useState<string[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [formData, setFormData] = useState({
    stageOfApplication: "",
    amount: "",
    paymentMethod: "",
    paymentStatus: "pending",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (caseData && viewMode && caseData.workOrders) {
      setSelectedFractions(caseData.workOrders.cellFractions || []);
      setFormData({
        stageOfApplication: caseData.workOrders.stageOfApplication || "",
        amount: caseData.workOrders.amount || "",
        paymentMethod: caseData.workOrders.paymentMethod || "",
        paymentStatus: caseData.workOrders.paymentStatus || "pending",
      });
    }
  }, [caseData, viewMode]);

  const handleFractionToggle = (id: string) => {
    setSelectedFractions((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
    setErrors((prev) => ({ ...prev, selectedFractions: undefined }));
  };
  
  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (selectedFractions.length === 0) {
      newErrors.selectedFractions = "Please select at least one cell fraction.";
    }
    if (!formData.stageOfApplication) {
      newErrors.stageOfApplication = "Stage of Application is required.";
    }
    if (!formData.amount) {
      newErrors.amount = "Amount is required.";
    } else if (parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Amount must be greater than zero.";
    }
    if (!formData.paymentMethod) {
      newErrors.paymentMethod = "Payment Method is required.";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setShowPaymentModal(true);
    } else {
        toast.error("Please correct the errors in the form.");
    }
  };

  const handlePaymentConfirm = () => {
    handleChange("paymentStatus", "completed");
    setShowPaymentModal(false);
    toast.success("Payment Successful", {
      description: "Work order created and notification sent to finance team.",
    });
    setTimeout(() => {
      navigate("/transvidhan/sample-tracking");
    }, 1000);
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
            <BreadcrumbPage>Work Orders & Payment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/donor-selection")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Work Orders & Payment
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Select cell fractions and complete payment
          </p>
        </div>
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Cell Fractions & Payment Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <Label className="text-base">
                Select Cell Fractions <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cellFractions.map((fraction) => (
                  <div key={fraction.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={fraction.id}
                      checked={selectedFractions.includes(fraction.id)}
                      onCheckedChange={() => handleFractionToggle(fraction.id)}
                      disabled={viewMode}
                    />
                    <Label
                      htmlFor={fraction.id}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {fraction.label}
                    </Label>
                  </div>
                ))}
              </div>
              {errors.selectedFractions && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.selectedFractions}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stageOfApplication">
                Stage of Application <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.stageOfApplication}
                onValueChange={(value) =>
                  handleChange("stageOfApplication", value)
                }
                disabled={viewMode}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pre-procedure">Pre-procedure</SelectItem>
                  <SelectItem value="during-hsct">During HSCT</SelectItem>
                  <SelectItem value="follow-up">Follow-up</SelectItem>
                </SelectContent>
              </Select>
              {errors.stageOfApplication && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.stageOfApplication}
                </p>
              )}
            </div>

            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Payment Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="amount">
                    Amount (₹) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="Enter amount"
                    value={formData.amount}
                    onChange={(e) => handleChange("amount", e.target.value)}
                    min="0"
                    disabled={viewMode}
                  />
                  {errors.amount && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.amount}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">
                    Payment Method <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.paymentMethod}
                    onValueChange={(value) =>
                      handleChange("paymentMethod", value)
                    }
                    disabled={viewMode}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online Payment</SelectItem>
                      <SelectItem value="bank-transfer">
                        Bank Transfer
                      </SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.paymentMethod && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.paymentMethod}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="paymentStatus">Payment Status</Label>
                  <Select
                    value={formData.paymentStatus}
                    onValueChange={(value) =>
                      handleChange("paymentStatus", value)
                    }
                    disabled={viewMode}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              {!viewMode && (
                <>
                  <Button type="button" variant="outline" className="flex-1 sm:flex-none">
                    <FileText className="h-4 w-4 mr-2" />
                    Generate Invoice
                  </Button>
                  <Button type="submit" className="flex-1 sm:flex-none">
                    <Save className="h-4 w-4 mr-2" />
                    Process Payment
                  </Button>
                </>
              )}
              {viewMode && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    navigate(`/transvidhan/case-view/${caseData?.id}`)
                  }
                  className="flex-1 sm:flex-none"
                >
                  Back to Case View
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              Confirm payment details to proceed with the work order.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Amount:</span>
              <span className="font-semibold">₹{formData.amount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Payment Method:
              </span>
              <span className="font-semibold capitalize">
                {formData.paymentMethod?.replace("-", " ")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">
                Cell Fractions:
              </span>
              <span className="font-semibold">
                {selectedFractions.length} selected
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPaymentModal(false)}
            >
              Cancel
            </Button>
            <Button onClick={handlePaymentConfirm}>Confirm Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
