import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Calendar, CreditCard, User, FileText, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function ViewPayout() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Mock data - replace with actual data fetching
  const payoutData = {
    id: id,
    transactionId: "TXN-2024-001",
    date: "2024-01-15",
    time: "14:30:00",
    paymentStatus: "Completed",
    paidBy: "John Doe",
    paymentType: "UPI",
    category: "ScellCare",
    amount: "₹50,000",
    referenceNo: "REF-SC-001",
    upiId: "john.doe@paytm",
    description: "Payment for ScellCare consultation and treatment plan",
    clientId: "CL-2024-0125",
    invoiceNo: "INV-SC-001",
    paymentGateway: "Razorpay",
    transactionFee: "₹500"
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-success/10 text-success hover:bg-success/20";
      case "pending":
        return "bg-warning/10 text-warning hover:bg-warning/20";
      case "failed":
        return "bg-destructive/10 text-destructive hover:bg-destructive/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt;{" "}
        <Link to="/settings/payouts" className="hover:text-foreground">Payouts</Link> &gt;{" "}
        <span className="text-foreground font-medium">View Transaction</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate("/settings/payouts")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Transaction Details</h1>
          <p className="text-sm text-muted-foreground mt-1">Transaction ID: {payoutData.transactionId}</p>
        </div>
      </div>

      {/* Transaction Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Payment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Transaction ID</p>
                <p className="font-medium text-foreground">{payoutData.transactionId}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Reference No</p>
                <p className="font-medium text-foreground">{payoutData.referenceNo}</p>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date
                </p>
                <p className="font-medium">{payoutData.date}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Time</p>
                <p className="font-medium">{payoutData.time}</p>
              </div>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground">Payment Status</p>
              <Badge className={`${getStatusColor(payoutData.paymentStatus)} mt-1`}>
                {payoutData.paymentStatus}
              </Badge>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold text-foreground">{payoutData.amount}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Transaction Fee</p>
                <p className="font-medium text-muted-foreground">{payoutData.transactionFee}</p>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Payment Type</p>
                <p className="font-medium">{payoutData.paymentType}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Gateway</p>
                <p className="font-medium">{payoutData.paymentGateway}</p>
              </div>
            </div>

            {payoutData.upiId && (
              <>
                <Separator />
                <div>
                  <p className="text-sm text-muted-foreground">UPI ID</p>
                  <p className="font-medium">{payoutData.upiId}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Client & Category Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Client & Category Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Paid By</p>
              <p className="font-medium text-foreground">{payoutData.paidBy}</p>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground">Client ID</p>
              <p className="font-medium">{payoutData.clientId}</p>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground">Category</p>
              <Badge variant="outline" className="mt-1">{payoutData.category}</Badge>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground">Invoice Number</p>
              <p className="font-medium">{payoutData.invoiceNo}</p>
            </div>

            <Separator />

            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                Description
              </p>
              <p className="font-medium text-sm">{payoutData.description}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button onClick={() => window.print()}>
          Download Receipt
        </Button>
        <Button variant="outline" onClick={() => navigate("/settings/payouts")}>
          Back to Payouts
        </Button>
      </div>
    </div>
  );
}
