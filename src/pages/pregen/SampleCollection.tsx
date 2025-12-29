import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Syringe, Save, Loader2, Eye } from "lucide-react";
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
import { pregenApi } from "@/services/api";
import type { PregenClient } from "@/services/types";
import { getStagePath, getNextCompletedStage } from "./workflowConfig";

// Define state types
type FormData = {
  sampleType: string;
  collectionDateTime: string;
  streetNo: string;
  block: string;
  area: string;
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
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get("id");
  const {
    data: clientResponse,
    isLoading: isClientLoading,
    isError: isClientError,
    error: clientError,
  } = useQuery({
    queryKey: ["pregen-client", clientId],
    queryFn: () => pregenApi.get(clientId!),
    select: (response) => response.data,
    enabled: Boolean(clientId),
  });
  const [formData, setFormData] = useState<FormData>({
    sampleType: "",
    collectionDateTime: "",
    streetNo: "",
    block: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
    storageCondition: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  useEffect(() => {
    if (!clientResponse?.sample_collection) return;
    const sample = clientResponse.sample_collection;
    setFormData({
      sampleType: sample.sample_type || "",
      collectionDateTime: sample.collection_date_time
        ? new Date(sample.collection_date_time).toISOString().slice(0, 16)
        : "",
      streetNo: sample.collection_address?.street_no || "",
      block: sample.collection_address?.block || "",
      area: sample.collection_address?.area || "",
      city: sample.collection_address?.city || "",
      state: sample.collection_address?.state || "",
      pincode: sample.collection_address?.pincode || "",
      storageCondition: sample.storage_condition || "",
    });
  }, [clientResponse]);
  const updateMutation = useMutation({
    mutationFn: (payload: Partial<PregenClient>) =>
      pregenApi.update(clientId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pregen-clients"] });
      queryClient.invalidateQueries({ queryKey: ["pregen-client", clientId] });
    },
  });
  const isSaving = updateMutation.isPending;

  // Get user role from localStorage
  const userRole = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser?.role;
      }
      return null;
    } catch (error) {
      console.error("Failed to parse user from storage:", error);
      return null;
    }
  }, []);

  // Check if user is ADMIN or PREGEN
  const isAdmin = userRole === "ADMIN";
  const isPregenUser = userRole === "PREGEN";
  const isPregenTechnician = userRole === "PREGEN_TECHNICAL";
  
  // Check if status is "Sample Collection Scheduled" for view-only mode (ADMIN only)
  const isViewOnly = ((isAdmin || isPregenTechnician) && (clientResponse?.status === "Sample Collection Scheduled" || clientResponse?.status === "Report Generated") ) 
  || (isPregenUser && clientResponse?.status === "Report Generated");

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

  const handleSaveDraft = async () => {
    if (!clientId) {
      toast.error("Missing client reference. Start from enrollment.");
      return;
    }

    const payload: Partial<PregenClient> = {
      sample_collection: {
        sample_type: formData.sampleType,
        collection_date_time: formData.collectionDateTime 
          ? new Date(formData.collectionDateTime).toISOString()
          : undefined,
        collection_address: {
          street_no: formData.streetNo,
          block: formData.block,
          area: formData.area,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
        },
        storage_condition: formData.storageCondition,
      },
    };

    try {
      await updateMutation.mutateAsync(payload);
      toast.success("Draft saved successfully!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save draft"
      );
    }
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

    // Validate address fields
    if (!formData.streetNo) {
      newErrors.streetNo = "Street number is required.";
    }
    if (!formData.block) {
      newErrors.block = "Block is required.";
    }
    if (!formData.area) {
      newErrors.area = "Area is required.";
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

  if (!clientId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 space-y-4">
            <p className="font-semibold text-lg text-foreground">
              Select a client to continue
            </p>
            <p className="text-sm text-muted-foreground">
              Please complete previous steps before scheduling sample collection.
            </p>
            <Button onClick={() => navigate("/pregen/enrollment")}>
              Go to Enrollment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isClientLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isClientError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 space-y-4">
            <p className="text-lg font-semibold text-destructive">
              Failed to load client
            </p>
            <p className="text-sm text-muted-foreground">
              {(clientError as Error)?.message || "Unknown error"}
            </p>
            <Button onClick={() => navigate("/pregen")}>Back to list</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewOnly) {
      // In view-only mode, ignore submit
      return;
    }
    if (!validateForm()) {
      toast.error("Please correct the errors in the form.");
      return;
    }

    // Define later stages where status and enrollment_step should not be updated
    const laterStages = ["report"];
    const currentStage = clientResponse?.enrollment_step || "";
    const shouldUpdateProgress = !laterStages.includes(currentStage);

    const payload: Partial<PregenClient> = {
      sample_collection: {
        sample_type: formData.sampleType,
        collection_date_time: new Date(formData.collectionDateTime).toISOString(),
        collection_address: {
          street_no: formData.streetNo,
          block: formData.block,
          area: formData.area,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
        },
        storage_condition: formData.storageCondition,
      },
      ...(shouldUpdateProgress && { 
        enrollment_step: "report",
        status: "Sample Collection Scheduled" 
      }),
    };
    try {
      await updateMutation.mutateAsync(payload);
      toast.success("Sample collection details saved!");
      navigate(getStagePath("report", clientId));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save sample details"
      );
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
        <Link to={getStagePath("detailed-medical-history", clientId)}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Sample Collection Details
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 5 of 7
          </p>
        </div>
        {isViewOnly && (
          <div className="flex items-center gap-2 px-3 py-1 bg-muted rounded-md">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-medium">View Only</span>
          </div>
        )}
        {(() => {
          // Don't show right arrow for PREGEN users when status is "Completed"
          if (isPregenUser && clientResponse?.status === "Report Generated") {
            return null;
          }
          const nextStage = getNextCompletedStage("sample-collection", clientResponse?.enrollment_step);
          return nextStage ? (
            <Link to={getStagePath(nextStage, clientId)}>
              <Button variant="ghost" size="icon">
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          ) : null;
        })()}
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
                disabled={isViewOnly}
                readOnly={isViewOnly}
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
                disabled={isViewOnly}
                readOnly={isViewOnly}
              />
              {errors.collectionDateTime && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.collectionDateTime}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="streetNo">
                      Street Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="streetNo"
                      name="streetNo"
                      placeholder="Street Number"
                      value={formData.streetNo}
                      onChange={handleChange}
                      maxLength={50}
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
                    />
                    {errors.streetNo && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.streetNo}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="block">
                      Block <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="block"
                      name="block"
                      placeholder="Block"
                      value={formData.block}
                      onChange={handleChange}
                      maxLength={50}
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
                    />
                    {errors.block && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.block}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="area">
                      Area <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="area"
                      name="area"
                      placeholder="Area"
                      value={formData.area}
                      onChange={handleChange}
                      maxLength={100}
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
                    />
                    {errors.area && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.area}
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
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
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
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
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
                      disabled={isViewOnly}
                      readOnly={isViewOnly}
                    />
                    {errors.pincode && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.pincode}
                      </p>
                    )}
                  </div>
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
                disabled={isViewOnly}
                readOnly={isViewOnly}
              />
              {errors.storageCondition && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.storageCondition}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            {!isViewOnly && (
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                <Button type="submit" className="w-full sm:flex-1" disabled={isSaving}>
                  {isSaving && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Proceed to Report
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={handleSaveDraft}
                  disabled={isSaving}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
