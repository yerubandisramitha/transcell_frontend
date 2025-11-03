import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Upload,
  Download,
  CheckCircle2,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Input } from "@/components/ui/input"; // Import Input

// Define error state type
type FormErrors = {
  reportFile?: string;
  summary?: string;
};

export default function ReportGeneration() {
  const navigate = useNavigate();
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [errors, setErrors] = useState<FormErrors>({});

  // Mock upload success state
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    setReportFile(file);
    if (file) {
      // Simulate upload
      toast.success("Report uploaded successfully!");
      setUploadSuccess(true);
      if (errors.reportFile) {
        setErrors((prev) => ({ ...prev, reportFile: undefined }));
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!reportFile && !uploadSuccess) { // Only require if not already uploaded
      newErrors.reportFile = "A report file is required.";
    }

    // if (!summary) {
    //   newErrors.summary = "A report summary is required.";
    // }
    
    if (summary.length > 500) {
      newErrors.summary = "Summary cannot exceed 500 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendReport = () => {
    if (validateForm()) {
      toast.success("Report sent to client via email!");
      navigate("/pregen");
    } else {
      toast.error("Please correct the errors in the form.");
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/pregen">Pregen / TransGENID</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Report Generation</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/pregen/omics-data">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Report Generation & Upload
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 7 of 7
          </p>
        </div>
        <Badge
          variant="outline"
          className="bg-success/10 text-success border-success/20"
        >
          Final Step
        </Badge>
      </div>

      {/* Status Card */}
      <Card className="mx-auto border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-foreground mb-1">
                Analysis Complete
              </h3>
              <p className="text-sm text-muted-foreground">
                Genomic and proteomic analysis has been completed. You can now
                generate and upload the final predictive health report for the
                client.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Upload */}
      <Card className="mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Final Report Upload
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload Report */}
          <div className="space-y-3">
            <Label htmlFor="report-upload">
              Upload Predictive Health Report{" "}
              <span className="text-red-500">*</span>
            </Label>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors relative">
              <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">
                Upload Comprehensive Genetic Report
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                PDF format recommended (Max 50MB)
              </p>
              <Button type="button" variant="outline" asChild>
                <Label
                  htmlFor="report-upload-input"
                  className="cursor-pointer"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Choose Report File
                </Label>
              </Button>
              <Input
                id="report-upload-input"
                type="file"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                onChange={handleFileChange}
                accept=".pdf"
              />
            </div>
            {errors.reportFile && (
              <p className="text-sm text-red-500 mt-1">{errors.reportFile}</p>
            )}
            <p className="text-xs text-muted-foreground">
              The report should include genetic insights, health risk
              predictions, and personalized recommendations.
            </p>
          </div>

          {/* Report Summary */}
          <div className="space-y-2">
            <Label htmlFor="summary">
              Report Summary for Client
            </Label>
            <Textarea
              id="summary"
              placeholder="Brief summary of key findings and recommendations..."
              rows={5}
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                if (errors.summary) {
                  setErrors((prev) => ({ ...prev, summary: undefined }));
                }
              }}
              maxLength={500}
            />
            {errors.summary && (
              <p className="text-sm text-red-500 mt-1">{errors.summary}</p>
            )}
          </div>

          {/* Uploaded Files Preview */}
          {(uploadSuccess || reportFile) && (
            <div className="space-y-3">
              <Label>Uploaded Documents</Label>
              <div className="border rounded-lg divide-y">
                <div className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium">
                        {reportFile?.name || "Genetic_Report_Final.pdf"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Uploaded: Just now •{" "}
                        {reportFile
                          ? `${(reportFile.size / 1024 / 1024).toFixed(2)} MB`
                          : "12.5 MB"}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
            <Button onClick={handleSendReport} className="w-full sm:flex-1">
              <Send className="h-4 w-4 mr-2" />
              Send Report to Client
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => navigate("/pregen/omics-data")}
            >
              Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
