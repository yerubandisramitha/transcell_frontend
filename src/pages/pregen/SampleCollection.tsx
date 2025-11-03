import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Syringe, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { toast } from "sonner";

// Define state types
type FormData = {
  sampleType: string;
  collectionDateTime: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  storageCondition: string;
};

type FormErrors = {
  [key in keyof FormData]?: string;
};

export default function SampleCollection() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    sampleType: "Blood",
    collectionDateTime: "2025-01-20T10:00",
    address: "123, MG Road, Near MG Road Metro Station",
    city: "Bangalore",
    state: "Karnataka",
    pincode: "560001",
    storageCondition: "Refrigerated at 4°C",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSaveDraft = () => {
    toast.success("Draft saved successfully!");
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.sampleType) {
      newErrors.sampleType = "Sample type is required.";
    } else if (formData.sampleType.length > 100) {
      newErrors.sampleType = "Sample type cannot exceed 100 characters.";
    }

    if (!formData.collectionDateTime) {
      newErrors.collectionDateTime = "Collection date and time are required.";
    }

    if (!formData.address) {
      newErrors.address = "Address is required.";
    } else if (formData.address.length > 200) {
      newErrors.address = "Address cannot exceed 200 characters.";
    }

    if (!formData.city) {
      newErrors.city = "City is required.";
    } else if (formData.city.length > 50) {
      newErrors.city = "City cannot exceed 50 characters.";
    }

    if (!formData.state) {
      newErrors.state = "State is required.";
    } else if (formData.state.length > 50) {
      newErrors.state = "State cannot exceed 50 characters.";
    }

    if (!formData.pincode) {
      newErrors.pincode = "Pincode is required.";
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Please enter a valid 6-digit pincode.";
    }

    if (!formData.storageCondition) {
      newErrors.storageCondition = "Storage condition is required.";
    } else if (formData.storageCondition.length > 100) {
      newErrors.storageCondition =
        "Storage condition cannot exceed 100 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Sample collection details saved!");
      navigate("/pregen/omics-data");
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
            <BreadcrumbPage>Sample Collection</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/pregen/detailed-medical-history">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Sample Collection Details
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 5 of 7
          </p>
        </div>
      </div>

      {/* Form */}
      <Card className="mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Syringe className="h-5 w-5 text-primary" />
            Sample Collection Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="sampleType">
                Sample Type <span className="text-red-500">*</span>
              </Label>
              <Input
                id="sampleType"
                name="sampleType"
                placeholder="e.g., Blood, Saliva, Tissue"
                value={formData.sampleType}
                onChange={handleChange}
                maxLength={100}
              />
              {errors.sampleType && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.sampleType}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="collectionDateTime">
                Collection Date & Time <span className="text-red-500">*</span>
              </Label>
              <Input
                id="collectionDateTime"
                name="collectionDateTime"
                type="datetime-local"
                value={formData.collectionDateTime}
                onChange={handleChange}
              />
              {errors.collectionDateTime && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.collectionDateTime}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="address">
                    Full Address <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="address"
                    name="address"
                    placeholder="House/Flat No, Building, Area, Street, Landmark"
                    value={formData.address}
                    onChange={handleChange}
                    maxLength={200}
                    rows={3}
                    className="min-h-[100px]"
                  />
                  {errors.address && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.address}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">
                    City <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="city"
                    name="city"
                    placeholder="City"
                    value={formData.city}
                    onChange={handleChange}
                    maxLength={50}
                  />
                  {errors.city && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.city}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">
                    State <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="state"
                    name="state"
                    placeholder="State"
                    value={formData.state}
                    onChange={handleChange}
                    maxLength={50}
                  />
                  {errors.state && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.state}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pincode">
                    Pincode <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="pincode"
                    name="pincode"
                    placeholder="Pincode"
                    value={formData.pincode}
                    onChange={handleChange}
                    maxLength={6}
                    pattern="\d{6}"
                    inputMode="numeric"
                  />
                  {errors.pincode && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.pincode}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="storageCondition">
                Storage Condition <span className="text-red-500">*</span>
              </Label>
              <Input
                id="storageCondition"
                name="storageCondition"
                placeholder="e.g., Room temperature, Refrigerated, Frozen"
                value={formData.storageCondition}
                onChange={handleChange}
                maxLength={100}
              />
              {errors.storageCondition && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.storageCondition}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
              <Button type="submit" className="w-full sm:flex-1">
                Proceed to Omics Data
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
