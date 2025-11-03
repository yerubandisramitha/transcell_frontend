import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const processingStages = [
  {
    id: 1,
    title: "Received at Transcell Facility",
    status: "completed",
    timestamp: "2025-01-20 10:30 AM",
  },
  {
    id: 2,
    title: "Under Processing (GMP Logs)",
    status: "in-progress",
    timestamp: "2025-01-20 02:00 PM",
  },
  {
    id: 3,
    title: "Product Ready for QC",
    status: "pending",
    timestamp: "-",
  },
  {
    id: 4,
    title: "Product COA Generated",
    status: "pending",
    timestamp: "-",
  },
];

export default function SampleProcessing() {
  const navigate = useNavigate();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-success/10 text-success border-success/20">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "in-progress":
        return (
          <Badge className="bg-warning/10 text-warning border-warning/20">
            <Clock className="h-3 w-3 mr-1" />
            In Progress
          </Badge>
        );
      default:
        return <Badge variant="outline">Pending</Badge>;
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
            <BreadcrumbPage>Sample Processing</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/sample-tracking")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Sample Processing</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track sample processing and quality control
          </p>
        </div>
      </div>

      <div className="mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Processing Status & Logs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {processingStages.map((stage, index) => (
              <div
                key={stage.id}
                className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                  {stage.id}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{stage.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{stage.timestamp}</p>
                </div>
                {getStatusBadge(stage.status)}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Product Reports & Documentation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-foreground mb-2">Upload Product Report / COA</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Upload Certificate of Analysis and processing reports
              </p>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                Choose Files
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                onClick={() => navigate("/transvidhan/product-shipment")}
                className="flex-1 sm:flex-none"
              >
                Proceed to Product Shipment
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/transvidhan/sample-tracking")}
                className="flex-1 sm:flex-none"
              >
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
