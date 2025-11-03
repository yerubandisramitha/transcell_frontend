import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Save, Barcode, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  collectionType?: string;
  collectionCenter?: string;
  collectionDate?: string;
  collectionTime?: string;
  numberOfBags?: string;
  coldChainPartner?: string;
};

export default function SampleTracking() {
  const navigate = useNavigate();
  const location = useLocation();
  const caseData = location.state?.caseData;
  const viewMode = location.state?.viewMode;

  const [formData, setFormData] = useState({
    collectionType: "",
    collectionCenter: "",
    collectionDate: "",
    collectionTime: "",
    numberOfBags: "",
    coldChainPartner: "",
    trackingId: `TRK${Date.now().toString().slice(-8)}`,
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (caseData && viewMode && caseData.sampleTracking) {
      setFormData({
        collectionType: caseData.sampleTracking.collectionType || "",
        collectionCenter: caseData.sampleTracking.collectionCenter || "",
        collectionDate: caseData.sampleTracking.collectionDate || "",
        collectionTime: caseData.sampleTracking.collectionTime || "",
        numberOfBags: caseData.sampleTracking.numberOfBags || "",
        coldChainPartner: caseData.sampleTracking.coldChainPartner || "",
        trackingId:
          caseData.sampleTracking.trackingId ||
          `TRK${Date.now().toString().slice(-8)}`,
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
    
    if (!formData.collectionType) {
        newErrors.collectionType = "Collection Type is required.";
    }
    if (!formData.collectionCenter) {
        newErrors.collectionCenter = "Collection Center is required.";
    }
    if (!formData.collectionDate) {
        newErrors.collectionDate = "Collection Date is required.";
    }
    if (!formData.collectionTime) {
        newErrors.collectionTime = "Collection Time is required.";
    }
    if (!formData.numberOfBags) {
        newErrors.numberOfBags = "Number of Bags is required.";
    } else if (parseInt(formData.numberOfBags, 10) <= 0) {
        newErrors.numberOfBags = "Must be greater than zero.";
    }
    if (!formData.coldChainPartner) {
        newErrors.coldChainPartner = "Cold Chain Partner is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Sample Collected", {
        description: `Tracking ID: ${formData.trackingId}`,
      });
      navigate("/transvidhan/sample-processing");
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
            <BreadcrumbPage>Sample Collection & Tracking</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/transvidhan/work-orders")}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Sample Collection & Tracking
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Record sample collection and logistics details
          </p>
        </div>
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Collection Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <Label className="text-base">
                Collection Type <span className="text-red-500">*</span>
              </Label>
              <RadioGroup
                value={formData.collectionType}
                onValueChange={(value) => handleChange("collectionType", value)}
                disabled={viewMode}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem
                    value="peripheral-blood"
                    id="peripheral-blood"
                  />
                  <Label
                    htmlFor="peripheral-blood"
                    className="font-normal cursor-pointer"
                  >
                    Peripheral Blood
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="bone-marrow" id="bone-marrow" />
                  <Label
                    htmlFor="bone-marrow"
                    className="font-normal cursor-pointer"
                  >
                    Bone Marrow
                  </Label>
                </div>
              </RadioGroup>
              {errors.collectionType && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.collectionType}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="collectionCenter">
                  Collection Center <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.collectionCenter}
                  onValueChange={(value) =>
                    handleChange("collectionCenter", value)
                  }
                  disabled={viewMode}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select cancer hospital" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="apollo">Apollo Cancer Centre</SelectItem>
                    <SelectItem value="tata">Tata Memorial Hospital</SelectItem>
                    <SelectItem value="fortis">
                      Fortis Cancer Institute
                    </SelectItem>
                    <SelectItem value="aiims">AIIMS Delhi</SelectItem>
                  </SelectContent>
                </Select>
                {errors.collectionCenter && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.collectionCenter}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="collectionDate">
                  Collection Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="collectionDate"
                  type="date"
                  value={formData.collectionDate}
                  onChange={(e) =>
                    handleChange("collectionDate", e.target.value)
                  }
                  disabled={viewMode}
                />
                {errors.collectionDate && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.collectionDate}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="collectionTime">
                  Collection Time <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="collectionTime"
                  type="time"
                  value={formData.collectionTime}
                  onChange={(e) =>
                    handleChange("collectionTime", e.target.value)
                  }
                  disabled={viewMode}
                />
                {errors.collectionTime && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.collectionTime}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="numberOfBags">
                  Number of Bags Collected <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="numberOfBags"
                  type="number"
                  placeholder="Enter number"
                  value={formData.numberOfBags}
                  onChange={(e) =>
                    handleChange("numberOfBags", e.target.value)
                  }
                  min="0"
                  disabled={viewMode}
                />
                {errors.numberOfBags && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.numberOfBags}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="coldChainPartner">
                  Cold Chain Partner <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.coldChainPartner}
                  onValueChange={(value) =>
                    handleChange("coldChainPartner", value)
                  }
                  disabled={viewMode}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select partner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bluedart">
                      BlueDart Cold Chain
                    </SelectItem>
                    <SelectItem value="marken">Marken Logistics</SelectItem>
                    <SelectItem value="world-courier">
                      World Courier
                    </SelectItem>
                  </SelectContent>
                </Select>
                {errors.coldChainPartner && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.coldChainPartner}
                  </p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="trackingId">Tracking ID</Label>
                <div className="flex gap-2">
                  <Input
                    id="trackingId"
                    value={formData.trackingId}
                    disabled
                    className="bg-muted"
                  />
                  <Button type="button" variant="outline" size="icon">
                    <Barcode className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              {!viewMode && (
                <Button type="submit" className="flex-1 sm:flex-none">
                  <Save className="h-4 w-4 mr-2" />
                  Mark Collected
                </Button>
              )}
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 sm:flex-none"
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Track Shipment
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Shipment Tracking</DialogTitle>
                    <DialogDescription>
                      Live tracking for {formData.trackingId}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">Sample Picked Up</span>
                      <Badge>Completed</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">In Transit</span>
                      <Badge className="bg-warning/10 text-warning border-warning/20">
                        In Progress
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">Delivered to Facility</span>
                      <Badge variant="outline">Pending</Badge>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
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
    </div>
  );
}
