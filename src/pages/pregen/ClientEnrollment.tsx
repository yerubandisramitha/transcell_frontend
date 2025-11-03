import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, User, Phone, Mail, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";

// Define a type for the form data
type FormData = {
  firstName: string;
  middleName: string;
  lastName: string;
  dob: string;
  gender: string;
  mobileNumber: string;
  alternateNumber: string;
  email: string;
  address: string;
};

// Define a type for the errors
type FormErrors = {
  [key in keyof FormData]?: string;
};

export default function ClientEnrollment() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    firstName: "Arjun",
    middleName: "Kumar",
    lastName: "Mehta",
    dob: "1990-05-15",
    gender: "male",
    mobileNumber: "9876543210", // Store only 10 digits
    alternateNumber: "9876543211", // Store only 10 digits
    email: "arjun.mehta@example.com",
    address: "123, MG Road, Bangalore, Karnataka 560001",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  // Generic change handler for text inputs and textareas
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    let processedValue = value;
    // Handle phone number inputs (only digits)
    if (name === "mobileNumber" || name === "alternateNumber") {
      processedValue = value.replace(/\D/g, ""); // Remove non-digits
    }

    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));

    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  // Handler for select component
  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error on change
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  // Validation function
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const phoneRegex = /^\d{10}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.firstName) {
      newErrors.firstName = "First name is required.";
    } else if (formData.firstName.length > 100) {
      newErrors.firstName = "First name cannot exceed 100 characters.";
    }

    if (!formData.lastName) {
      newErrors.lastName = "Last name is required.";
    } else if (formData.lastName.length > 100) {
      newErrors.lastName = "Last name cannot exceed 100 characters.";
    }

    if (formData.middleName && formData.middleName.length > 100) {
      newErrors.middleName = "Middle name cannot exceed 100 characters.";
    }

    if (!formData.dob) {
      newErrors.dob = "Date of birth is required.";
    }

    if (!formData.gender) {
      newErrors.gender = "Gender is required.";
    }

    if (!formData.mobileNumber) {
      newErrors.mobileNumber = "Mobile number is required.";
    } else if (!phoneRegex.test(formData.mobileNumber)) {
      newErrors.mobileNumber = "Mobile number must be 10 digits.";
    }

    if (
      formData.alternateNumber &&
      !phoneRegex.test(formData.alternateNumber)
    ) {
      newErrors.alternateNumber = "Alternate number must be 10 digits.";
    }

    if (!formData.email) {
      newErrors.email = "Email is required.";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.address) {
      newErrors.address = "Address is required.";
    } else if (formData.address.length > 500) {
      newErrors.address = "Address cannot exceed 500 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      toast.success("Client enrollment information saved!");
      // Optionally format data for backend
      const dataToSend = {
        ...formData,
        mobileNumber: `+91${formData.mobileNumber}`,
        alternateNumber: formData.alternateNumber
          ? `+91${formData.alternateNumber}`
          : "",
      };
      console.log("Submitting:", dataToSend);
      navigate("/pregen/health-check");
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
            <BreadcrumbPage>Client Enrollment</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/pregen">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Client Enrollment
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Genetic Counseling Workflow - Step 1 of 7
          </p>
        </div>
      </div>

      {/* Form */}
      <Card className="mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Client Demographics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Desktop: Two-column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* First Name */}
              <div className="space-y-2">
                <Label htmlFor="firstName">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="firstName"
                  name="firstName"
                  placeholder="Enter first name"
                  value={formData.firstName}
                  onChange={handleChange}
                  maxLength={100}
                />
                {errors.firstName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.firstName}
                  </p>
                )}
              </div>

              {/* Middle Name */}
              <div className="space-y-2">
                <Label htmlFor="middleName">Middle Name</Label>
                <Input
                  id="middleName"
                  name="middleName"
                  placeholder="Enter middle name"
                  value={formData.middleName}
                  onChange={handleChange}
                  maxLength={100}
                />
                {errors.middleName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.middleName}
                  </p>
                )}
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <Label htmlFor="lastName">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="lastName"
                  name="lastName"
                  placeholder="Enter last name"
                  value={formData.lastName}
                  onChange={handleChange}
                  maxLength={100}
                />
                {errors.lastName && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.lastName}
                  </p>
                )}
              </div>

              {/* Date of Birth */}
              <div className="space-y-2">
                <Label htmlFor="dob">
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="dob"
                    name="dob"
                    type="date"
                    className="pl-10"
                    value={formData.dob}
                    onChange={handleChange}
                  />
                </div>
                {errors.dob && (
                  <p className="text-sm text-red-500 mt-1">{errors.dob}</p>
                )}
              </div>

              {/* Gender */}
              <div className="space-y-2 lg:col-span-2">
                <Label htmlFor="gender">
                  Gender <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => handleSelectChange("gender", value)}
                >
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {errors.gender && (
                  <p className="text-sm text-red-500 mt-1">{errors.gender}</p>
                )}
              </div>

              {/* Mobile Number */}
              <div className="space-y-2">
                <Label htmlFor="mobileNumber">
                  Mobile Number <span className="text-red-500">*</span>
                </Label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <span className="pl-10 pr-2 py-2 text-sm text-muted-foreground border border-r-0 rounded-l-md bg-muted">
                    +91
                  </span>
                  <Input
                    id="mobileNumber"
                    name="mobileNumber"
                    type="tel"
                    placeholder="XXXXXXXXXX"
                    className="rounded-l-none pl-2 flex-1 focus-visible:ring-offset-0 focus-visible:ring-1"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                    maxLength={10}
                  />
                </div>
                {errors.mobileNumber && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.mobileNumber}
                  </p>
                )}
              </div>

              {/* Alternate Number */}
              <div className="space-y-2">
                <Label htmlFor="alternateNumber">Alternate Number</Label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <span className="pl-10 pr-2 py-2 text-sm text-muted-foreground border border-r-0 rounded-l-md bg-muted">
                    +91
                  </span>
                  <Input
                    id="alternateNumber"
                    name="alternateNumber"
                    type="tel"
                    placeholder="XXXXXXXXXX"
                    className="rounded-l-none pl-2 flex-1 focus-visible:ring-offset-0 focus-visible:ring-1"
                    value={formData.alternateNumber}
                    onChange={handleChange}
                    maxLength={10}
                  />
                </div>
                {errors.alternateNumber && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.alternateNumber}
                  </p>
                )}
              </div>

              {/* Email ID */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="email@example.com"
                    className="pl-10"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-red-500 mt-1">{errors.email}</p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-2 lg:col-span-3">
                <Label htmlFor="address">
                  Address <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="address"
                    name="address"
                    placeholder="Complete residential address"
                    className="pl-10 min-h-[80px]"
                    value={formData.address}
                    onChange={handleChange}
                    maxLength={500}
                  />
                </div>
                {errors.address && (
                  <p className="text-sm text-red-500 mt-1">{errors.address}</p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
              <Button type="submit" className="w-full sm:w-auto">
                Proceed to Health Check
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => navigate("/pregen")}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
