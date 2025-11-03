import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { toast } from "sonner"; // Using sonner for consistency

type FormErrors = {
  donorName?: string;
  relation?: string;
  hlaDetails?: string;
  contactInfo?: string;
};

export default function DonorSelection() {
  const navigate = useNavigate();
  const location = useLocation();
  const caseData = location.state?.caseData;
  const viewMode = location.state?.viewMode;

  const [isAllogenic, setIsAllogenic] = useState(false);
  const [donorData, setDonorData] = useState({
    donorName: "",
    relation: "",
    hlaDetails: "",
    contactInfo: "",
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (caseData && viewMode && caseData.donor) {
      setIsAllogenic(caseData.donor.isAllogenic);
      setDonorData({
        donorName: caseData.donor.donorName || "",
        relation: caseData.donor.relation || "",
        hlaDetails: caseData.donor.hlaDetails || "",
        contactInfo: caseData.donor.contactInfo || "",
      });
    }
  }, [caseData, viewMode]);

  const handleChange = (field: keyof typeof donorData, value: string) => {
    setDonorData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateForm = (): boolean => {
    if (!isAllogenic) {
      setErrors({});
      return true; // No validation needed for Autologous
    }
    
    const newErrors: FormErrors = {};
    const phoneRegex = /^\d{10}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!donorData.donorName) {
      newErrors.donorName = "Donor Name is required.";
    } else if (donorData.donorName.length > 100) {
      newErrors.donorName = "Cannot exceed 100 characters.";
    }

    if (!donorData.relation) {
      newErrors.relation = "Relation is required.";
    } else if (donorData.relation.length > 100) {
      newErrors.relation = "Cannot exceed 100 characters.";
    }
    
    if (!donorData.hlaDetails) {
      newErrors.hlaDetails = "HLA Details are required.";
    } else if (donorData.hlaDetails.length > 500) {
      newErrors.hlaDetails = "Cannot exceed 500 characters.";
    }
    
    if (!donorData.contactInfo) {
      newErrors.contactInfo = "Contact Info is required.";
    } else if (!phoneRegex.test(donorData.contactInfo) && !emailRegex.test(donorData.contactInfo)) {
      newErrors.contactInfo = "Must be a valid 10-digit phone or email.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Donor Information Saved", {
        description: isAllogenic
          ? "Allogenic donor details recorded successfully."
          : "Autologous transplant selected.",
      });
      navigate("/transvidhan/work-orders");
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
            <BreadcrumbPage>Donor Selection</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/patient-enrollment")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Donor Selection
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Select transplant type and donor information
          </p>
        </div>
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Transplant Type & Donor Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
              <div className="space-y-0.5">
                <Label htmlFor="transplant-type" className="text-base">
                  Allogenic Transplant
                </Label>
                <p className="text-sm text-muted-foreground">
                  Toggle if donor is different from patient (default is
                  Autologous)
                </p>
              </div>
              <Switch
                id="transplant-type"
                checked={isAllogenic}
                onCheckedChange={setIsAllogenic}
                disabled={viewMode}
              />
            </div>

            {!isAllogenic && (
              <div className="p-4 border border-primary/20 rounded-lg bg-primary/5">
                <p className="text-sm text-foreground">
                  <strong>Autologous Transplant Selected:</strong> Patient's own
                  stem cells will be collected and used for transplantation.
                </p>
              </div>
            )}

            {isAllogenic && (
              <div className="space-y-6 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="donorName">
                      Donor Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="donorName"
                      placeholder="Enter donor's full name"
                      value={donorData.donorName}
                      onChange={(e) =>
                        handleChange("donorName", e.target.value)
                      }
                      maxLength={100}
                      disabled={viewMode}
                    />
                    {errors.donorName && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.donorName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="relation">
                      Relation to Patient <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="relation"
                      placeholder="e.g., Sibling, Parent, Unrelated"
                      value={donorData.relation}
                      onChange={(e) =>
                        handleChange("relation", e.target.value)
                      }
                      maxLength={100}
                      disabled={viewMode}
                    />
                    {errors.relation && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.relation}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="hlaDetails">
                      HLA Matching Details <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="hlaDetails"
                      placeholder="Enter HLA matching information"
                      value={donorData.hlaDetails}
                      onChange={(e) =>
                        handleChange("hlaDetails", e.target.value)
                      }
                      maxLength={500}
                      disabled={viewMode}
                    />
                    {errors.hlaDetails && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.hlaDetails}
                      </p>
                    )}
                    <div className="mt-2">
                      <Button type="button" variant="outline" size="sm" disabled={viewMode}>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload HLA Report
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="contactInfo">
                      Donor Contact Information <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="contactInfo"
                      placeholder="10-digit phone or email"
                      value={donorData.contactInfo}
                      onChange={(e) =>
                        handleChange("contactInfo", e.target.value)
                      }
                      maxLength={100}
                      disabled={viewMode}
                    />
                     {errors.contactInfo && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.contactInfo}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              {!viewMode && (
                <Button type="submit" className="flex-1 sm:flex-none">
                  <Save className="h-4 w-4 mr-2" />
                  Save & Continue to Work Orders
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  viewMode
                    ? navigate(`/transvidhan/case-view/${caseData?.id}`)
                    : navigate("/transvidhan/patient-enrollment")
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
