import { useState, useRef, useEffect } from "react"; // Added useRef, useEffect
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input"; // Keep Input
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SignaturePad } from "@/components/SignaturePad"; // Using the imported component
import { toast } from "sonner";

// Define error state types
type FormErrors = {
  presentComplaints?: string;
  pastMedicalHistory?: string;
  medications?: string;
  pastSurgeryHistory?: string;
  familyHealthHistory?: string;
  allergies?: string;
  dietLifestyle?: string;
  signature?: string;
};



export default function DetailedMedicalHistory() {
  const navigate = useNavigate();
  // Form states
  const [presentComplaints, setPresentComplaints] = useState(
    "Occasional headaches and fatigue for the past 2 months"
  );
  const [pastMedicalHistory, setPastMedicalHistory] = useState(
    "Hypertension diagnosed in 2020, managed with medication"
  );
  const [medications, setMedications] = useState(
    "Amlodipine 5mg once daily, Metformin 500mg twice daily"
  );
  const [pastSurgeryHistory, setPastSurgeryHistory] =
    useState("Appendectomy in 2015");
  const [familyHealthHistory, setFamilyHealthHistory] = useState(
    "Father has type 2 diabetes, mother has hypertension"
  );
  const [allergies, setAllergies] = useState(
    "Penicillin allergy, mild lactose intolerance"
  );
  const [dietLifestyle, setDietLifestyle] = useState(
    "3 meals per day (8AM, 1PM, 8PM), non-smoker, social drinker (occasional), walks 30 minutes daily"
  );
  const [signature, setSignature] = useState<string>("");

  // Error state
  const [errors, setErrors] = useState<FormErrors>({});

  const handleSignatureSave = (dataUrl: string) => {
    setSignature(dataUrl);
    if (errors.signature) {
      setErrors((prev) => ({ ...prev, signature: undefined }));
    }
  };

  const handleSaveDraft = () => {
    toast.success("Draft saved successfully!");
  };

  // Clear error function
  const clearError = (fieldName: keyof FormErrors) => {
    setErrors((prev) => ({ ...prev, [fieldName]: undefined }));
  };

  // Validation function
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const checkField = (
      field: keyof FormErrors,
      value: string,
      fieldName: string
    ) => {
      if (!value) {
        newErrors[field] = `${fieldName} is required.`;
      } else if (value.length > 500) {
        newErrors[field] = `${fieldName} cannot exceed 500 characters.`;
      }
    };

    checkField("presentComplaints", presentComplaints, "Present Complaints");
    checkField(
      "pastMedicalHistory",
      pastMedicalHistory,
      "Past Medical History"
    );
    checkField("medications", medications, "Medications");
    checkField(
      "pastSurgeryHistory",
      pastSurgeryHistory,
      "Past Surgery History"
    );
    checkField(
      "familyHealthHistory",
      familyHealthHistory,
      "Family Health History"
    );
    checkField("allergies", allergies, "Allergies");
    checkField("dietLifestyle", dietLifestyle, "Diet and Lifestyle");

    if (!signature) {
      newErrors.signature = "A signature is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Medical history saved!");
      navigate("/pregen/sample-collection");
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
            <BreadcrumbPage>Detailed Medical History</BreadcrumbPage>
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
            Detailed Medical History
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
            Complete Medical History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="presentComplaints">
                Present Complaints <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="presentComplaints"
                placeholder="Describe your current health complaints or concerns"
                rows={3}
                value={presentComplaints}
                onChange={(e) => {
                  setPresentComplaints(e.target.value);
                  clearError("presentComplaints");
                }}
                maxLength={500}
              />
              {errors.presentComplaints && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.presentComplaints}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pastMedicalHistory">
                Past Medical History <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="pastMedicalHistory"
                placeholder="Provide details of your past medical conditions and treatments"
                rows={3}
                value={pastMedicalHistory}
                onChange={(e) => {
                  setPastMedicalHistory(e.target.value);
                  clearError("pastMedicalHistory");
                }}
                maxLength={500}
              />
              {errors.pastMedicalHistory && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.pastMedicalHistory}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="medications">
                Medications <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="medications"
                placeholder="List all current medications with dosage"
                rows={3}
                value={medications}
                onChange={(e) => {
                  setMedications(e.target.value);
                  clearError("medications");
                }}
                maxLength={500}
              />
              {errors.medications && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.medications}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pastSurgeryHistory">
                Past Surgery History <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="pastSurgeryHistory"
                placeholder="Describe any previous surgeries and dates"
                rows={3}
                value={pastSurgeryHistory}
                onChange={(e) => {
                  setPastSurgeryHistory(e.target.value);
                  clearError("pastSurgeryHistory");
                }}
                maxLength={500}
              />
              {errors.pastSurgeryHistory && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.pastSurgeryHistory}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="familyHealthHistory">
                Family Health History <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="familyHealthHistory"
                placeholder="Provide details about family members' health conditions"
                rows={3}
                value={familyHealthHistory}
                onChange={(e) => {
                  setFamilyHealthHistory(e.target.value);
                  clearError("familyHealthHistory");
                }}
                maxLength={500}
              />
              {errors.familyHealthHistory && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.familyHealthHistory}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="allergies">
                Allergies if Any <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="allergies"
                placeholder="List any known allergies (food, medication, environmental)"
                rows={3}
                value={allergies}
                onChange={(e) => {
                  setAllergies(e.target.value);
                  clearError("allergies");
                }}
                maxLength={500}
              />
              {errors.allergies && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.allergies}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dietLifestyle">
                Diet and Lifestyle Details{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="dietLifestyle"
                placeholder="Include: Number of meals, timing, smoking & drinking habits, exercise routine & duration, etc."
                rows={4}
                value={dietLifestyle}
                onChange={(e) => {
                  setDietLifestyle(e.target.value);
                  clearError("dietLifestyle");
                }}
                maxLength={500}
              />
              {errors.dietLifestyle && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.dietLifestyle}
                </p>
              )}
            </div>

            {/* Signature Section - RESTORED */}
            <div className="space-y-2 pt-4 border-t">
              <Label>
                Upload Signature <span className="text-red-500">*</span>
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
                    className="border rounded-lg max-w-xs bg-white"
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
                Proceed to Sample Collection
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={handleSaveDraft}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


