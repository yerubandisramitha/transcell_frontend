import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useDispatch } from "react-redux";
import { createTransvidhanHospital } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import {
  validatePhone,
  validateEmail,
  validateName,
  validateRequired,
  validateMinLength,
  ValidationMessages,
  extractAPIErrorMessage
} from "@/lib/validation";

export default function CreateTransvidhanHospital() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    hospital_name: "",
    streetNo: "",
    block: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
    hospital_email: "",
    hospital_primary_phone: "",
    hospital_alternate_phone: "",
    departments: "",
    cd34_actual_amount: "",
    cd34_final_amount: "",
    tcr_actual_amount: "",
    tcr_final_amount: "",
  });

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const setError = (field: string, message: string) => {
    setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!validateName(formData.hospital_name)) {
      newErrors.hospital_name = ValidationMessages.name;
    }

    if (!validateMinLength(formData.streetNo, 1) && !validateMinLength(formData.block, 1) && !validateMinLength(formData.area, 1) && !validateMinLength(formData.city, 1) && !validateMinLength(formData.state, 1) && !validateMinLength(formData.pincode, 1)) {
      newErrors.streetNo = "All hospital address fields are required";
    }

    if (!validateEmail(formData.hospital_email)) {
      newErrors.hospital_email = ValidationMessages.email;
    }

    if (!formData.hospital_primary_phone || formData.hospital_primary_phone.trim() === '' || !validatePhone(formData.hospital_primary_phone)) {
      newErrors.hospital_primary_phone = ValidationMessages.phone;
    }

    if (formData.hospital_alternate_phone && formData.hospital_alternate_phone.trim() !== '' && !validatePhone(formData.hospital_alternate_phone)) {
      newErrors.hospital_alternate_phone = ValidationMessages.phone;
    }
    
    if (formData.departments && formData.departments.trim() !== '' && !validateMinLength(formData.departments, 2)) {
      newErrors.departments = ValidationMessages.minLength(2);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the form",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const transvidhanData = {
        hospital_name: formData.hospital_name,
        hospital_address: {
          street_no: formData.streetNo,
          block: formData.block,
          area: formData.area,
          city: formData.city,
          state: formData.state,
          postal_code: formData.pincode,
        },
        hospital_email: formData.hospital_email,
        hospital_primary_phone: formData.hospital_primary_phone,
        hospital_alternate_phone: formData.hospital_alternate_phone,
        departments: formData.departments,
        cd34_actual_amount: formData.cd34_actual_amount ? Number(formData.cd34_actual_amount) : undefined,
        cd34_final_amount: formData.cd34_final_amount ? Number(formData.cd34_final_amount) : undefined,
        tcr_actual_amount: formData.tcr_actual_amount ? Number(formData.tcr_actual_amount) : undefined,
        tcr_final_amount: formData.tcr_final_amount ? Number(formData.tcr_final_amount) : undefined,
      };

      const response = await (dispatch(createTransvidhanHospital(transvidhanData)) as any);

      toast({
        title: "Success",
        description: response?.meta?.message || "Transvidhan Hospital created successfully",
      });
      navigate("/settings/transvidhan-hospitals");
    } catch (error: any) {
      const errorMessage = extractAPIErrorMessage(error);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    clearError(name);
  };

  return (
    <div className="p-3 sm:p-4 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-xs sm:text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt; 
        <Link to="/settings/transvidhan-hospitals" className="hover:text-foreground"> Transvidhan Hospitals</Link> &gt; 
        <span className="text-foreground font-medium"> Create</span>
      </div>

      {/* Header */}
      <div className="flex items-start sm:items-center gap-3 sm:gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-8 w-8 sm:h-10 sm:w-10 shrink-0">
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>
        <div>
          <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-foreground">Create Transvidhan Hospital</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Add a new hospital</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        <Card>
          <CardHeader className="p-3 sm:p-4 lg:p-6">
            <CardTitle className="text-sm sm:text-base lg:text-lg">Transvidhan Hospital Information</CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 lg:p-6 pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                <Label htmlFor="hospital_name" className="text-xs sm:text-sm">First Name (Hospital Name) <span className="text-red-500">*</span></Label>
                <Input
                  id="hospital_name"
                  name="hospital_name"
                  value={formData.hospital_name}
                  onChange={handleChange}
                  onBlur={() => {
                    if (formData.hospital_name && !validateName(formData.hospital_name)) {
                      setError("hospital_name", ValidationMessages.name);
                    }
                  }}
                  required
                  placeholder="Enter first name"
                  className={`h-9 sm:h-10 text-sm ${errors.hospital_name ? "border-red-500" : ""}`}
                />
                {errors.hospital_name && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.hospital_name}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                <Label htmlFor="hospital_email" className="text-xs sm:text-sm">Email <span className="text-red-500">*</span></Label>
                <Input
                  id="hospital_email"
                  name="hospital_email"
                  type="email"
                  value={formData.hospital_email}
                  onChange={handleChange}
                  onBlur={() => {
                    if (formData.hospital_email && !validateEmail(formData.hospital_email)) {
                      setError("hospital_email", ValidationMessages.email);
                    }
                  }}
                  required
                  placeholder="hospital@example.com"
                  className={`h-9 sm:h-10 text-sm ${errors.hospital_email ? "border-red-500" : ""}`}
                />
                {errors.hospital_email && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.hospital_email}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="hospital_primary_phone" className="text-xs sm:text-sm">Primary Phone <span className="text-red-500">*</span></Label>
                <Input
                  id="hospital_primary_phone"
                  name="hospital_primary_phone"
                  value={formData.hospital_primary_phone}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "");
                    const processedValue = digitsOnly.substring(0, 10);
                    setFormData({ ...formData, hospital_primary_phone: processedValue });
                    clearError("hospital_primary_phone");
                  }}
                  onBlur={() => {
                    if (!formData.hospital_primary_phone || !validatePhone(formData.hospital_primary_phone)) {
                      setError("hospital_primary_phone", ValidationMessages.phone);
                    }
                  }}
                  required
                  placeholder="10-digit number"
                  maxLength={10}
                  className={`h-9 sm:h-10 text-sm ${errors.hospital_primary_phone ? "border-red-500" : ""}`}
                />
                {errors.hospital_primary_phone && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.hospital_primary_phone}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="hospital_alternate_phone" className="text-xs sm:text-sm">Alternate Phone</Label>
                <Input
                  id="hospital_alternate_phone"
                  name="hospital_alternate_phone"
                  value={formData.hospital_alternate_phone}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "");
                    const processedValue = digitsOnly.substring(0, 10);
                    setFormData({ ...formData, hospital_alternate_phone: processedValue });
                    clearError("hospital_alternate_phone");
                  }}
                  onBlur={() => {
                    if (formData.hospital_alternate_phone && !validatePhone(formData.hospital_alternate_phone)) {
                      setError("hospital_alternate_phone", ValidationMessages.phone);
                    }
                  }}
                  placeholder="10-digit number"
                  maxLength={10}
                  className={`h-9 sm:h-10 text-sm ${errors.hospital_alternate_phone ? "border-red-500" : ""}`}
                />
                {errors.hospital_alternate_phone && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.hospital_alternate_phone}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                <Label htmlFor="departments" className="text-xs sm:text-sm">Departments</Label>
                <Input
                  id="departments"
                  name="departments"
                  value={formData.departments}
                  onChange={handleChange}
                  placeholder="e.g., Cardiology, Neurology, Orthopedics"
                  className={`h-9 sm:h-10 text-sm ${errors.departments ? "border-red-500" : ""}`}
                />
                {errors.departments && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.departments}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Address Details */}
        <Card>
          <CardHeader className="p-3 sm:p-4 lg:p-6">
            <CardTitle className="text-sm sm:text-base lg:text-lg">Address Details</CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 lg:p-6 pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 sm:col-span-2">
                <Label htmlFor="streetNo" className="text-xs sm:text-sm">Street No. <span className="text-red-500">*</span></Label>
                <Input
                  id="streetNo"
                  name="streetNo"
                  value={formData.streetNo}
                  onChange={handleChange}
                  placeholder="Enter street number"
                  maxLength={100}
                  className={`h-9 sm:h-10 text-sm ${errors.streetNo ? "border-red-500" : ""}`}
                />
                {errors.streetNo && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.streetNo}</p>
                )}
              </div>
              
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="block" className="text-xs sm:text-sm">Block <span className="text-red-500">*</span></Label>
                <Input
                  id="block"
                  name="block"
                  value={formData.block}
                  onChange={handleChange}
                  placeholder="Enter block/sector"
                  maxLength={50}
                  className={`h-9 sm:h-10 text-sm ${errors.block ? "border-red-500" : ""}`}
                />
                {errors.block && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.block}</p>
                )}
              </div>
              
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="area" className="text-xs sm:text-sm">Area <span className="text-red-500">*</span></Label>
                <Input
                  id="area"
                  name="area"
                  value={formData.area}
                  onChange={handleChange}
                  placeholder="Enter area/locality"
                  maxLength={100}
                  className={`h-9 sm:h-10 text-sm ${errors.area ? "border-red-500" : ""}`}
                />
                {errors.area && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.area}</p>
                )}
              </div>
              
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="city" className="text-xs sm:text-sm">City <span className="text-red-500">*</span></Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                  maxLength={50}
                  className={`h-9 sm:h-10 text-sm ${errors.city ? "border-red-500" : ""}`}
                />
                {errors.city && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.city}</p>
                )}
              </div>
              
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="state" className="text-xs sm:text-sm">State <span className="text-red-500">*</span></Label>
                <Input
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Enter state"
                  maxLength={50}
                  className={`h-9 sm:h-10 text-sm ${errors.state ? "border-red-500" : ""}`}
                />
                {errors.state && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.state}</p>
                )}
              </div>
              
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="pincode" className="text-xs sm:text-sm">Pincode <span className="text-red-500">*</span></Label>
                <Input
                  id="pincode"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="6-digit pincode"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className={`h-9 sm:h-10 text-sm ${errors.pincode ? "border-red-500" : ""}`}
                />
                {errors.pincode && (
                  <p className="text-xs sm:text-sm text-red-500">{errors.pincode}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Procedure Pricing */}
        <Card>
          <CardHeader className="p-3 sm:p-4 lg:p-6">
            <CardTitle className="text-sm sm:text-base lg:text-lg">Procedure Pricing Details</CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 lg:p-6 pt-0">
            <div className="space-y-6">
              {/* CD34+ Package */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground/80">TRAN-CD34+</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="cd34_actual_amount" className="text-xs sm:text-sm">Actual Amount (₹)</Label>
                    <Input
                      id="cd34_actual_amount"
                      name="cd34_actual_amount"
                      type="number"
                      value={formData.cd34_actual_amount}
                      onChange={handleChange}
                      placeholder="e.g. 800000"
                      className="h-9 sm:h-10 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="cd34_final_amount" className="text-xs sm:text-sm">Final Amount (₹)</Label>
                    <Input
                      id="cd34_final_amount"
                      name="cd34_final_amount"
                      type="number"
                      value={formData.cd34_final_amount}
                      onChange={handleChange}
                      placeholder="e.g. 800000"
                      className="h-9 sm:h-10 text-sm"
                    />
                  </div>
                </div>
              </div>
              
              {/* TCR Package */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground/80">TRAN-TCR alpha / Beta T cell Depletion</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="tcr_actual_amount" className="text-xs sm:text-sm">Actual Amount (₹)</Label>
                    <Input
                      id="tcr_actual_amount"
                      name="tcr_actual_amount"
                      type="number"
                      value={formData.tcr_actual_amount}
                      onChange={handleChange}
                      placeholder="e.g. 1000000"
                      className="h-9 sm:h-10 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="tcr_final_amount" className="text-xs sm:text-sm">Final Amount (₹)</Label>
                    <Input
                      id="tcr_final_amount"
                      name="tcr_final_amount"
                      type="number"
                      value={formData.tcr_final_amount}
                      onChange={handleChange}
                      placeholder="e.g. 1000000"
                      className="h-9 sm:h-10 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
          <Button type="submit" disabled={isSubmitting} className="h-9 sm:h-10 text-sm">
            {isSubmitting ? "Creating..." : "Create Transvidhan Hospital"}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)} className="h-9 sm:h-10 text-sm">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
