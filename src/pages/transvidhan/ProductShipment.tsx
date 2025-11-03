import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Save, Package, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner"; // Using sonner for consistency

type FormErrors = {
  courierPartner?: string;
  shipmentDate?: string;
  dateOfApplication?: string;
  infusionDetails?: string;
  responsibleDoctor?: string;
  facility?: string;
};

export default function ProductShipment() {
  const navigate = useNavigate();
  const location = useLocation();
  const caseData = location.state?.caseData;
  const viewMode = location.state?.viewMode;

  const [shipmentData, setShipmentData] = useState({
    courierPartner: "",
    trackingId: `SHIP${Date.now().toString().slice(-8)}`,
    shipmentDate: "",
  });

  const [applicationData, setApplicationData] = useState({
    dateOfApplication: "",
    infusionDetails: "",
    responsibleDoctor: "",
    facility: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (caseData && viewMode) {
      if (caseData.shipment) {
        setShipmentData({
          courierPartner: caseData.shipment.courierPartner || "",
          trackingId:
            caseData.shipment.trackingId ||
            `SHIP${Date.now().toString().slice(-8)}`,
          shipmentDate: caseData.shipment.shipmentDate || "",
        });
      }
      if (caseData.application) {
        setApplicationData({
          dateOfApplication: caseData.application.dateOfApplication || "",
          infusionDetails: caseData.application.infusionDetails || "",
          responsibleDoctor: caseData.application.responsibleDoctor || "",
          facility: caseData.application.facility || "",
        });
      }
    }
  }, [caseData, viewMode]);

  const handleShipmentChange = (
    field: keyof typeof shipmentData,
    value: string
  ) => {
    setShipmentData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleApplicationChange = (
    field: keyof typeof applicationData,
    value: string
  ) => {
    setApplicationData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Shipment Validation
    if (!shipmentData.courierPartner) {
      newErrors.courierPartner = "Courier Partner is required.";
    }
    if (!shipmentData.shipmentDate) {
      newErrors.shipmentDate = "Shipment Date is required.";
    }

    // Application Validation
    if (!applicationData.dateOfApplication) {
      newErrors.dateOfApplication = "Date of Application is required.";
    }
    if (!applicationData.infusionDetails) {
      newErrors.infusionDetails = "Infusion Details are required.";
    } else if (applicationData.infusionDetails.length > 500) {
      newErrors.infusionDetails = "Cannot exceed 500 characters.";
    }
    if (!applicationData.responsibleDoctor) {
      newErrors.responsibleDoctor = "Responsible Doctor is required.";
    } else if (applicationData.responsibleDoctor.length > 100) {
      newErrors.responsibleDoctor = "Cannot exceed 100 characters.";
    }
    if (!applicationData.facility) {
      newErrors.facility = "Facility is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Product Shipment Recorded", {
        description: "Application details saved successfully.",
      });
      navigate("/transvidhan/follow-up-1");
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
            <BreadcrumbPage>Product Shipment & Application</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/sample-processing")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Product Shipment & Application
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track product delivery and application details
          </p>
        </div>
      </div>

      <div className="mx-auto space-y-6">
        {/* Status Progress Bar (No changes needed) */}
        <Card>
          {/* ... */}
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Shipment Details */}
          <Card>
            <CardHeader>
              <CardTitle>Shipment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="courierPartner">
                    Courier Partner <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={shipmentData.courierPartner}
                    onValueChange={(value) =>
                      handleShipmentChange("courierPartner", value)
                    }
                    disabled={viewMode}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select courier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bluedart">BlueDart</SelectItem>
                      <SelectItem value="dhl">DHL Express</SelectItem>
                      <SelectItem value="fedex">FedEx</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.courierPartner && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.courierPartner}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="trackingId">Tracking ID</Label>
                  <Input
                    id="trackingId"
                    value={shipmentData.trackingId}
                    disabled
                    className="bg-muted"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="shipmentDate">
                    Shipment Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="shipmentDate"
                    type="date"
                    value={shipmentData.shipmentDate}
                    onChange={(e) =>
                      handleShipmentChange("shipmentDate", e.target.value)
                    }
                    disabled={viewMode}
                  />
                  {errors.shipmentDate && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.shipmentDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 border rounded-lg bg-muted/50">
                {/* ... (Live tracking status) */}
              </div>
            </CardContent>
          </Card>

          {/* Application Details */}
          <Card>
            <CardHeader>
              <CardTitle>Application Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="dateOfApplication">
                    Date of Application <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="dateOfApplication"
                    type="date"
                    value={applicationData.dateOfApplication}
                    onChange={(e) =>
                      handleApplicationChange(
                        "dateOfApplication",
                        e.target.value
                      )
                    }
                    disabled={viewMode}
                  />
                  {errors.dateOfApplication && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.dateOfApplication}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="infusionDetails">
                    Infusion Details <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="infusionDetails"
                    placeholder="Enter infusion information"
                    value={applicationData.infusionDetails}
                    onChange={(e) =>
                      handleApplicationChange(
                        "infusionDetails",
                        e.target.value
                      )
                    }
                    maxLength={500}
                    disabled={viewMode}
                  />
                  {errors.infusionDetails && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.infusionDetails}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="responsibleDoctor">
                    Responsible Doctor <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="responsibleDoctor"
                    placeholder="Doctor's name"
                    value={applicationData.responsibleDoctor}
                    onChange={(e) =>
                      handleApplicationChange(
                        "responsibleDoctor",
                        e.target.value
                      )
                    }
                    maxLength={100}
                    disabled={viewMode}
                  />
                  {errors.responsibleDoctor && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.responsibleDoctor}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="facility">
                    Facility <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={applicationData.facility}
                    onValueChange={(value) =>
                      handleApplicationChange("facility", value)
                    }
                    disabled={viewMode}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select facility" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="apollo">
                        Apollo Cancer Centre
                      </SelectItem>
                      <SelectItem value="tata">
                        Tata Memorial Hospital
                      </SelectItem>
                      <SelectItem value="fortis">
                        Fortis Cancer Institute
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.facility && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.facility}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-3">
            {!viewMode && (
              <Button type="submit" className="flex-1 sm:flex-none">
                <Save className="h-4 w-4 mr-2" />
                Save & Proceed to Follow-up
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                viewMode
                  ? navigate(`/transvidhan/case-view/${caseData?.id}`)
                  : navigate("/transvidhan/sample-processing")
              }
              className="flex-1 sm:flex-none"
            >
              {viewMode ? "Back to Case View" : "Back"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
