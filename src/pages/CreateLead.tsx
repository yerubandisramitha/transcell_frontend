import { useState, useEffect } from "react";
import { useNavigate, Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { createScellcareLead, getScellcareLead, updateScellcareLead } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import { useState as useStateHook } from "react";

export default function CreateLead() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const [isSubmitting, setIsSubmitting] = useStateHook(false);
  const [isLoading, setIsLoading] = useState(!!id); // Loading if edit mode
  const [formData, setFormData] = useState({
    motherName: "",
    motherDob: "",
    motherAge: "",
    fatherName: "",
    fatherDob: "",
    fatherAge: "",
    contactNumber: "",
    alternateContact: "",
    email: "",
    address: "",
    deliveryDueDate: "",
    hospitalName: "",
    hospitalAddress: "",
    hospitalCity: "",
    hospitalState: "",
    hospitalPincode: "",
    hospitalPhone: "",
    hospitalEmail: "",
    leadType: "",
    teleCallingRequired: "",
    enrollmentDate: "",
    remarks: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch lead data if in edit mode
  useEffect(() => {
    const fetchLeadData = async () => {
      if (!id) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const response = await (dispatch(getScellcareLead(id)) as any);
        const leadData = response.data;

        if (leadData) {
          setFormData({
            motherName: leadData.mother_name || "",
            motherDob: leadData.mother_dob || "",
            motherAge: leadData.mother_age || "",
            fatherName: leadData.father_name || "",
            fatherDob: leadData.father_dob || "",
            fatherAge: leadData.father_age || "",
            contactNumber: leadData.mobile_number || "",
            alternateContact: leadData.alternate_number || "",
            email: leadData.email || "",
            address: leadData.address?.full_address || "",
            deliveryDueDate: leadData.delivery_due_date || "",
            hospitalName: leadData.hospital_info?.name || "",
            hospitalAddress: leadData.hospital_info?.address || "",
            hospitalCity: leadData.hospital_info?.city || "",
            hospitalState: leadData.hospital_info?.state || "",
            hospitalPincode: leadData.hospital_info?.pincode || "",
            hospitalPhone: leadData.hospital_info?.phone || "",
            hospitalEmail: leadData.hospital_info?.email || "",
            leadType: leadData.lead_type || "",
            teleCallingRequired: leadData.tele_calling_required || "",
            enrollmentDate: leadData.enrollment_date || "",
            remarks: leadData.remarks || "",
          });
        }
      } catch (error: any) {
        console.error("Failed to fetch lead:", error);
        toast.error("Failed to load lead data");
        navigate("/scellcare");
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeadData();
  }, [id, dispatch, navigate]);

  // Validation functions
  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string) => {
    // Check if exactly 10 digits and all are numbers
    return /^\d{10}$/.test(phone);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    const newErrors: Record<string, string> = {};

    // Mother's Information
    if (!formData.motherName.trim()) {
      newErrors.motherName = "Mother name is required";
    } else if (formData.motherName.length > 100) {
      newErrors.motherName = "Mother name must be 100 characters or less";
    }

    if (!formData.motherDob) {
      newErrors.motherDob = "Mother date of birth is required";
    }

    if (!formData.motherAge) {
      newErrors.motherAge = "Mother age is required";
    } else if (
      isNaN(Number(formData.motherAge)) ||
      Number(formData.motherAge) < 15 ||
      Number(formData.motherAge) > 99
    ) {
      newErrors.motherAge = "Age must be a valid number (15-99)";
    }

    // Father's Information
    if (!formData.fatherName.trim()) {
      newErrors.fatherName = "Father/Husband name is required";
    } else if (formData.fatherName.length > 100) {
      newErrors.fatherName = "Father/Husband name must be 100 characters or less";
    }

    if (!formData.fatherDob) {
      newErrors.fatherDob = "Father date of birth is required";
    }

    if (!formData.fatherAge) {
      newErrors.fatherAge = "Father age is required";
    } else if (
      isNaN(Number(formData.fatherAge)) ||
      Number(formData.fatherAge) < 15 ||
      Number(formData.fatherAge) > 99
    ) {
      newErrors.fatherAge = "Age must be a valid number (15-99)";
    }

    // Contact Information
    if (!formData.contactNumber.trim()) {
      newErrors.contactNumber = "Contact number is required";
    } else if (!validatePhone(formData.contactNumber)) {
      newErrors.contactNumber = "Phone number must be exactly 10 digits";
    }

    if (formData.alternateContact && !validatePhone(formData.alternateContact)) {
      newErrors.alternateContact = "Phone number must be exactly 10 digits";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Invalid email address";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (formData.address.length > 500) {
      newErrors.address = "Address must be 500 characters or less";
    }

    if (!formData.deliveryDueDate) {
      newErrors.deliveryDueDate = "Delivery due date is required";
    }

    // Hospital Information
    if (!formData.hospitalName.trim()) {
      newErrors.hospitalName = "Hospital name is required";
    } else if (formData.hospitalName.length > 100) {
      newErrors.hospitalName = "Hospital name must be 100 characters or less";
    }

    if (!formData.hospitalAddress.trim()) {
      newErrors.hospitalAddress = "Hospital address is required";
    } else if (formData.hospitalAddress.length > 200) {
      newErrors.hospitalAddress = "Hospital address must be 200 characters or less";
    }

    if (!formData.hospitalCity.trim()) {
      newErrors.hospitalCity = "City is required";
    } else if (formData.hospitalCity.length > 50) {
      newErrors.hospitalCity = "City must be 50 characters or less";
    }

    if (!formData.hospitalState.trim()) {
      newErrors.hospitalState = "State is required";
    } else if (formData.hospitalState.length > 50) {
      newErrors.hospitalState = "State must be 50 characters or less";
    }

    if (!formData.hospitalPincode) {
      newErrors.hospitalPincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(formData.hospitalPincode)) {
      newErrors.hospitalPincode = "Pincode must be 6 digits";
    }

    if (!formData.hospitalPhone.trim()) {
      newErrors.hospitalPhone = "Hospital phone is required";
    } else if (!validatePhone(formData.hospitalPhone)) {
      newErrors.hospitalPhone = "Phone number must be exactly 10 digits";
    }

    if (!formData.hospitalEmail.trim()) {
      newErrors.hospitalEmail = "Hospital email is required";
    } else if (!validateEmail(formData.hospitalEmail)) {
      newErrors.hospitalEmail = "Invalid hospital email address";
    }

    // Lead Details
    if (!formData.leadType) {
      newErrors.leadType = "Lead type is required";
    }

    if (!formData.teleCallingRequired) {
      newErrors.teleCallingRequired = "Tele calling status is required";
    }

    // if (formData.teleCallingRequired === "no" && !formData.enrollmentDate) {
    //   newErrors.enrollmentDate =
    //     "Enrollment date is required when tele calling is not required";
    // }

    if (formData.remarks && formData.remarks.length > 500) {
      newErrors.remarks = "Remarks must be 500 characters or less";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare payload according to backend schema
      const payload = {
        mother_name: formData.motherName,
        mother_dob: formData.motherDob,
        mother_age: formData.motherAge,
        father_name: formData.fatherName,
        father_dob: formData.fatherDob,
        father_age: formData.fatherAge,
        mobile_number: formData.contactNumber,
        alternate_number: formData.alternateContact || undefined,
        email: formData.email,
        address: {
          full_address: formData.address,
          city: formData.hospitalCity,
          state: formData.hospitalState,
          postal_code: formData.hospitalPincode,
        },
        delivery_due_date: formData.deliveryDueDate,
        hospital_info: {
          name: formData.hospitalName,
          address: formData.hospitalAddress,
          city: formData.hospitalCity,
          state: formData.hospitalState,
          pincode: formData.hospitalPincode,
          phone: formData.hospitalPhone,
          email: formData.hospitalEmail,
        },
        lead_type: formData.leadType as 'in-person' | 'social-media' | 'referral' | 'other',
        tele_calling_required: formData.teleCallingRequired as 'yes' | 'no',
        enrollment_date: formData.enrollmentDate || undefined,
        remarks: formData.remarks || undefined,
      };

      let response;
      if (id) {
        // Edit mode - update existing lead
        response = await (dispatch(updateScellcareLead(id, payload)) as any);
        toast.success(response.meta.message || "Lead updated successfully!");
      } else {
        // Create mode - create new lead
        response = await (dispatch(createScellcareLead(payload)) as any);
        toast.success(response.meta.message || "Lead created successfully!");
      }
      
      navigate("/scellcare");
    } catch (error: any) {
      const errorMessage = error?.message || `Failed to ${id ? 'update' : 'create'} lead. Please try again.`;
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    let processedValue = value;

    // Auto-format phone numbers: only allow 10 digits
    if (
      name === "contactNumber" ||
      name === "alternateContact" ||
      name === "hospitalPhone"
    ) {
      const digitsOnly = value.replace(/\D/g, "");
      processedValue = digitsOnly.substring(0, 10); // Only store max 10 digits
    }

    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));

    // Auto-calculate age from DOB
    if (name === "motherDob" || name === "fatherDob") {
      if (value) {
        const birthDate = new Date(value);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < birthDate.getDate())
        ) {
          age--;
        }
        const ageField = name === "motherDob" ? "motherAge" : "fatherAge";
        setFormData((prev) => ({
          ...prev,
          [name]: value,
          [ageField]: age.toString(),
        }));
        // Clear age error if DOB is filled
        if (errors[ageField]) {
            setErrors((prev) => ({ ...prev, [ageField]: "" }));
        }
      } else {
        // Clear age if DOB is cleared
        const ageField = name === "motherDob" ? "motherAge" : "fatherAge";
        setFormData((prev) => ({
          ...prev,
          [name]: value,
          [ageField]: "",
        }));
      }
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  if (isLoading) {
    return (
      <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-muted-foreground">Loading lead data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/scellcare" className="hover:text-foreground">
          ScellCare
        </Link>{" "}
        &gt; Lead List &gt;{" "}
        <span className="text-foreground font-medium">{id ? 'Edit Lead' : 'Create Lead'}</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/scellcare">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {id ? 'Edit Lead' : 'Create New Lead'}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            {id ? 'Update lead information' : 'Add a new lead to the system'}
          </p>
        </div>
      </div>

      {/* Form */}
      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Lead Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Parents Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Mother's Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="motherName">
                    Mother Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="motherName"
                    name="motherName"
                    value={formData.motherName}
                    onChange={handleChange}
                    placeholder="Enter mother's name"
                    maxLength={100}
                    className={errors.motherName ? "border-red-500" : ""}
                  />
                  {errors.motherName && (
                    <p className="text-sm text-red-500 mt-1">{errors.motherName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="motherDob">
                    Date of Birth <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="motherDob"
                    name="motherDob"
                    type="date"
                    value={formData.motherDob}
                    onChange={handleChange}
                    max={new Date().toISOString().split('T')[0]}
                    className={errors.motherDob ? "border-red-500" : ""}
                  />
                  {errors.motherDob && (
                    <p className="text-sm text-red-500 mt-1">{errors.motherDob}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="motherAge">
                    Age in Years <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="motherAge"
                    name="motherAge"
                    type="number"
                    value={formData.motherAge}
                    readOnly
                    placeholder="Auto-calculated"
                    min="1"
                    max="99"
                    className={`bg-gray-50 ${errors.motherAge ? "border-red-500" : ""}`}
                  />
                  {errors.motherAge && (
                    <p className="text-sm text-red-500 mt-1">{errors.motherAge}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">
                Father's/Husband's Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fatherName">
                    Father Name/Husband Name{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="fatherName"
                    name="fatherName"
                    value={formData.fatherName}
                    onChange={handleChange}
                    placeholder="Enter father's/husband's name"
                    maxLength={100}
                    className={errors.fatherName ? "border-red-500" : ""}
                  />
                  {errors.fatherName && (
                    <p className="text-sm text-red-500 mt-1">{errors.fatherName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fatherDob">
                    Date of Birth <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="fatherDob"
                    name="fatherDob"
                    type="date"
                    value={formData.fatherDob}
                    onChange={handleChange}
                    max={new Date().toISOString().split('T')[0]}
                    className={errors.fatherDob ? "border-red-500" : ""}
                  />
                  {errors.fatherDob && (
                    <p className="text-sm text-red-500 mt-1">{errors.fatherDob}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fatherAge">
                    Age in Years <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="fatherAge"
                    name="fatherAge"
                    type="number"
                    value={formData.fatherAge}
                    readOnly
                    placeholder="Auto-calculated"
                    min="1"
                    max="99"
                    className={`bg-gray-50 ${errors.fatherAge ? "border-red-500" : ""}`}
                  />
                  {errors.fatherAge && (
                    <p className="text-sm text-red-500 mt-1">{errors.fatherAge}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactNumber">
                    Contact Number <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                      +91
                    </span>
                    <Input
                      id="contactNumber"
                      name="contactNumber"
                      type="tel"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`rounded-l-none ${
                        errors.contactNumber ? "border-red-500" : ""
                      }`}
                    />
                  </div>
                  {errors.contactNumber && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.contactNumber}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="alternateContact">
                    Alternate Contact Details
                  </Label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                      +91
                    </span>
                    <Input
                      id="alternateContact"
                      name="alternateContact"
                      type="tel"
                      value={formData.alternateContact}
                      onChange={handleChange}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`rounded-l-none ${
                        errors.alternateContact ? "border-red-500" : ""
                      }`}
                    />
                  </div>
                  {errors.alternateContact && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.alternateContact}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email Id <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="email@example.com"
                    className={errors.email ? "border-red-500" : ""}
                  />
                  {errors.email && (
                    <p className="text-sm text-red-500 mt-1">{errors.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deliveryDueDate">
                    Delivery Due Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="deliveryDueDate"
                    name="deliveryDueDate"
                    type="date"
                    value={formData.deliveryDueDate}
                    onChange={handleChange}
                    className={errors.deliveryDueDate ? "border-red-500" : ""}
                  />
                  {errors.deliveryDueDate && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.deliveryDueDate}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">
                  Address for Communication <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter full address"
                  rows={3}
                  maxLength={500}
                  className={errors.address ? "border-red-500" : ""}
                />
                {errors.address && (
                  <p className="text-sm text-red-500 mt-1">{errors.address}</p>
                )}
              </div>
            </div>

            {/* Hospital Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Hospital Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hospitalName">
                    Hospital Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hospitalName"
                    name="hospitalName"
                    value={formData.hospitalName}
                    onChange={handleChange}
                    placeholder="Enter hospital name"
                    maxLength={100}
                    className={errors.hospitalName ? "border-red-500" : ""}
                  />
                  {errors.hospitalName && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalName}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospitalPhone">
                    Phone Number of Hospital{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm h-10">
                      +91
                    </span>
                    <Input
                      id="hospitalPhone"
                      name="hospitalPhone"
                      type="tel"
                      value={formData.hospitalPhone}
                      onChange={handleChange}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`rounded-l-none ${
                        errors.hospitalPhone ? "border-red-500" : ""
                      }`}
                    />
                  </div>
                  {errors.hospitalPhone && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalPhone}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospitalEmail">
                    Email Id <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hospitalEmail"
                    name="hospitalEmail"
                    type="email"
                    value={formData.hospitalEmail}
                    onChange={handleChange}
                    placeholder="hospital@example.com"
                    className={errors.hospitalEmail ? "border-red-500" : ""}
                  />
                  {errors.hospitalEmail && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalEmail}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="hospitalAddress">
                    Address <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="hospitalAddress"
                    name="hospitalAddress"
                    value={formData.hospitalAddress}
                    onChange={handleChange}
                    placeholder="Enter hospital address"
                    rows={2}
                    maxLength={200}
                    className={errors.hospitalAddress ? "border-red-500" : ""}
                  />
                  {errors.hospitalAddress && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalAddress}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospitalCity">
                    City <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hospitalCity"
                    name="hospitalCity"
                    value={formData.hospitalCity}
                    onChange={handleChange}
                    placeholder="Enter city"
                    maxLength={50}
                    className={errors.hospitalCity ? "border-red-500" : ""}
                  />
                  {errors.hospitalCity && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalCity}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospitalState">
                    State <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hospitalState"
                    name="hospitalState"
                    value={formData.hospitalState}
                    onChange={handleChange}
                    placeholder="Enter state"
                    maxLength={50}
                    className={errors.hospitalState ? "border-red-500" : ""}
                  />
                  {errors.hospitalState && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalState}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospitalPincode">
                    Pincode <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="hospitalPincode"
                    name="hospitalPincode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={formData.hospitalPincode}
                    onChange={handleChange}
                    placeholder="Enter pincode"
                    maxLength={6}
                    className={errors.hospitalPincode ? "border-red-500" : ""}
                  />
                  {errors.hospitalPincode && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.hospitalPincode}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Lead Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Lead Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="leadType">
                    Lead Type <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.leadType}
                    onValueChange={(value) =>
                      handleSelectChange("leadType", value)
                    }
                  >
                    <SelectTrigger
                      className={errors.leadType ? "border-red-500" : ""}
                    >
                      <SelectValue placeholder="Select lead type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in-person">
                        In person counseling
                      </SelectItem>
                      <SelectItem value="social-media">Social media</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.leadType && (
                    <p className="text-sm text-red-500 mt-1">{errors.leadType}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teleCallingRequired">
                    Tele Calling Required <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.teleCallingRequired}
                    onValueChange={(value) =>
                      handleSelectChange("teleCallingRequired", value)
                    }
                  >
                    <SelectTrigger
                      className={
                        errors.teleCallingRequired ? "border-red-500" : ""
                      }
                    >
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.teleCallingRequired && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.teleCallingRequired}
                    </p>
                  )}
                </div>
                {/* {formData.teleCallingRequired === "no" && (
                  <div className="space-y-2">
                    <Label htmlFor="enrollmentDate">
                      Enrollment Date <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="enrollmentDate"
                      name="enrollmentDate"
                      type="date"
                      value={formData.enrollmentDate}
                      onChange={handleChange}
                      className={errors.enrollmentDate ? "border-red-500" : ""}
                    />
                    {errors.enrollmentDate && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.enrollmentDate}
                      </p>
                    )}
                  </div>
                )} */}
              </div>
              <div className="space-y-2">
                <Label htmlFor="remarks">Remarks (if any)</Label>
                <Textarea
                  id="remarks"
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  placeholder="Enter any additional remarks"
                  rows={3}
                  maxLength={500}
                  className={errors.remarks ? "border-red-500" : ""}
                />
                {errors.remarks && (
                  <p className="text-sm text-red-500 mt-1">{errors.remarks}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formData.remarks.length}/500 characters
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                type="submit"
                className="w-full sm:w-auto sm:min-w-[140px]"
                disabled={isSubmitting}
              >
                {isSubmitting ? (id ? "Updating..." : "Saving...") : (id ? "Update Lead" : "Save Lead")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto sm:min-w-[140px]"
                onClick={() => navigate("/scellcare")}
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
