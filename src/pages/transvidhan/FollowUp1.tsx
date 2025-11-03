import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { toast } from "sonner"; // Using sonner

type FormErrors = {
  followUpDate?: string;
  observations?: string;
  testResults?: string;
  prescriptions?: string;
  additionalFractions?: string;
};

export default function FollowUp1() {
  const navigate = useNavigate();
  const location = useLocation();
  const caseData = location.state?.caseData;
  const viewMode = location.state?.viewMode;

  const [formData, setFormData] = useState({
    followUpDate: "",
    observations: "",
    testResults: "",
    prescriptions: "",
    additionalFractions: "",
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (caseData && viewMode && caseData.followUps?.first) {
      setFormData({
        followUpDate: caseData.followUps.first.followUpDate || "",
        observations: caseData.followUps.first.observations || "",
        testResults: caseData.followUps.first.testResults || "",
        prescriptions: caseData.followUps.first.prescriptions || "",
        additionalFractions:
          caseData.followUps.first.additionalFractions || "",
      });
    }
  }, [caseData, viewMode]);

  const handleChange = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.followUpDate) {
        newErrors.followUpDate = "Follow-up Date is required.";
    }
    if (!formData.observations) {
        newErrors.observations = "Observations are required.";
    } else if (formData.observations.length > 500) {
        newErrors.observations = "Cannot exceed 500 characters.";
    }
    
    // Optional fields with length checks
    if (formData.testResults && formData.testResults.length > 500) {
        newErrors.testResults = "Cannot exceed 500 characters.";
    }
    if (formData.prescriptions && formData.prescriptions.length > 500) {
        newErrors.prescriptions = "Cannot exceed 500 characters.";
    }
    if (formData.additionalFractions && formData.additionalFractions.length > 500) {
        newErrors.additionalFractions = "Cannot exceed 500 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("1st Follow-up Recorded", {
        description: "Follow-up data saved successfully.",
      });
      navigate("/transvidhan/follow-up-2");
    } else {
        toast.error("Please correct the errors in the form.");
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
            <BreadcrumbPage>1st Follow-up</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/product-shipment")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            1st Follow-up
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Record patient observations and test results
          </p>
        </div>
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Follow-up Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="followUpDate">
                Follow-up Date <span className="text-red-500">*</span>
              </Label>
              <Input
                id="followUpDate"
                type="date"
                value={formData.followUpDate}
                onChange={(e) => handleChange("followUpDate", e.target.value)}
                disabled={viewMode}
              />
              {errors.followUpDate && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.followUpDate}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="observations">
                Observations / Clinical Notes <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="observations"
                placeholder="Enter clinical observations..."
                value={formData.observations}
                onChange={(e) => handleChange("observations", e.target.value)}
                className="min-h-[120px]"
                maxLength={500}
                disabled={viewMode}
              />
              {errors.observations && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.observations}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="testResults">Test Results</Label>
              <Textarea
                id="testResults"
                placeholder="Enter test results..."
                value={formData.testResults}
                onChange={(e) => handleChange("testResults", e.target.value)}
                className="min-h-[100px]"
                maxLength={500}
                disabled={viewMode}
              />
              {errors.testResults && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.testResults}
                </p>
              )}
              <div className="mt-2">
                <Button type="button" variant="outline" size="sm" disabled={viewMode}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Lab Results
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prescriptions">New Prescriptions</Label>
              <Textarea
                id="prescriptions"
                placeholder="Add any new prescriptions or medication changes..."
                value={formData.prescriptions}
                onChange={(e) => handleChange("prescriptions", e.target.value)}
                className="min-h-[100px]"
                maxLength={500}
                disabled={viewMode}
              />
              {errors.prescriptions && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.prescriptions}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="additionalFractions">
                Recommend Additional Cell Fractions (Optional)
              </Label>
              <Textarea
                id="additionalFractions"
                placeholder="Suggest any additional cell therapy products if needed..."
                value={formData.additionalFractions}
                onChange={(e) =>
                  handleChange("additionalFractions", e.target.value)
                }
                className="min-h-[80px]"
                maxLength={500}
                disabled={viewMode}
              />
              {errors.additionalFractions && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.additionalFractions}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              {!viewMode && (
                <Button type="submit" className="flex-1 sm:flex-none">
                  <Save className="h-4 w-4 mr-2" />
                  Save & Continue to 2nd Follow-up
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  viewMode
                    ? navigate(`/transvidhan/case-view/${caseData?.id}`)
                    : navigate("/transvidhan/product-shipment")
                }
                className="flex-1 sm:flex-none"
              >
                {viewMode ? "Back to Case View" : "Back"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
