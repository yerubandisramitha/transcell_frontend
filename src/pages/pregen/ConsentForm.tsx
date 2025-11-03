import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Upload, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SignaturePad } from "@/components/SignaturePad"; // Assuming this component exists
import { toast } from "sonner";

// Define error state type
type FormErrors = {
  medicalHistory?: string;
  consentChecked?: string;
  signature?: string;
};

export default function ConsentForm() {
  const navigate = useNavigate();
  const [consentChecked, setConsentChecked] = useState(true);
  const [medicalHistory, setMedicalHistory] = useState(
    "I understand and consent to genetic testing and data sharing for research purposes."
  );
  const [signature, setSignature] = useState<string>("");
  const [errors, setErrors] = useState<FormErrors>({});

  const handleSignatureSave = (dataUrl: string) => {
    setSignature(dataUrl);
    if (errors.signature) {
      setErrors((prev) => ({ ...prev, signature: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!medicalHistory) {
      newErrors.medicalHistory = "Detailed medical history is required.";
    } else if (medicalHistory.length > 500) {
      newErrors.medicalHistory =
        "Medical history cannot exceed 500 characters.";
    }

    if (!consentChecked) {
      newErrors.consentChecked = "You must agree to the consent form.";
    }

    if (!signature) {
      newErrors.signature = "A signature is required to provide consent.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success(
        "Consent submitted! Notification sent to Technical Department."
      );
      setTimeout(() => {
        navigate("/pregen/sample-collection");
      }, 1500);
    } else {
      // Use toast for the checkbox error as it's not near an input
      if (errors.consentChecked) {
        toast.error(errors.consentChecked);
      } else {
        toast.error("Please correct the errors in the form.");
      }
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
            <BreadcrumbPage>Consent Form</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/pregen/health-check">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Consent Form
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 4 of 7
          </p>
        </div>
      </div>

      {/* Form */}
      <Card className="mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Consent & Authorization
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Detailed Medical History */}
            <div className="space-y-2">
              <Label htmlFor="detailedHistory">
                Detailed Medical History{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="detailedHistory"
                value={medicalHistory}
                onChange={(e) => {
                  setMedicalHistory(e.target.value);
                  if (errors.medicalHistory) {
                    setErrors((prev) => ({ ...prev, medicalHistory: undefined }));
                  }
                }}
                placeholder="Please provide any additional medical history, procedures, surgeries, or ongoing treatments..."
                rows={6}
                className="resize-none"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                This information helps us provide better genetic counseling
                services.
              </p>
              {errors.medicalHistory && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.medicalHistory}
                </p>
              )}
            </div>

            {/* Consent Document */}
            <Card className="bg-muted/30 border-primary/20">
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-lg text-foreground">
                  Consent for Predictive Health Study
                </h3>
                <div className="space-y-3 text-sm text-muted-foreground max-h-64 overflow-y-auto">
                  {/* Consent text ... */}
                  <p>
                    I hereby consent to participate in the Pregen/TransGENID
                    predictive health study conducted by Transcell Biosciences.
                    I understand that:
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li>
                      This study involves genetic testing and analysis to
                      predict potential health risks and provide personalized
                      health insights.
                    </li>
                    {/* ... other list items */}
                    <li>
                      My samples and data may be stored for future research
                      purposes, subject to ethical guidelines and my continued
                      consent.
                    </li>
                  </ul>
                  <p className="pt-2">
                    I have read and understood all the information provided
                    above. I have had the opportunity to ask questions and all
                    my questions have been answered satisfactorily.
                  </p>
                </div>

                {/* Consent Checkbox */}
                <div className="flex items-start space-x-3 pt-4 border-t">
                  <Checkbox
                    id="consent"
                    checked={consentChecked}
                    onCheckedChange={(checked) => {
                      setConsentChecked(checked as boolean);
                      if (errors.consentChecked) {
                        setErrors((prev) => ({
                          ...prev,
                          consentChecked: undefined,
                        }));
                      }
                    }}
                  />
                  <Label
                    htmlFor="consent"
                    className="font-medium cursor-pointer leading-relaxed"
                  >
                    I agree to participate in the predictive health study and
                    consent to the collection, analysis, and storage of my
                    biological samples and health information as described
                    above. <span className="text-red-500">*</span>
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Digital Signature */}
            <div className="space-y-3">
              <Label>
                Digital Signature <span className="text-red-500">*</span>
              </Label>
              <SignaturePad
                onSignatureSave={handleSignatureSave}
                enabledTabs={["type", "upload"]}
              />
              {signature && (
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    Saved Signature:
                  </p>
                  <img
                    src={signature}
                    alt="Signature"
                    className="border rounded-lg max-w-xs"
                  />
                </div>
              )}
              {errors.signature && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.signature}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
              <Button type="submit" className="w-full sm:flex-1">
                Submit Consent
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => navigate("/pregen/health-check")}
              >
                Back
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
