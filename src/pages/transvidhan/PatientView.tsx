import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, User, Users, Building2, List, FileText, Phone, Mail, MapPin, 
  Calendar, HeartPulse, Stethoscope, ClipboardList, ClipboardCheck, 
  UserCheck, Activity, Droplets, Syringe, FileSignature, ClipboardEdit,
  ClipboardCheck as ClipboardCheckIcon, BadgeCheck, AlertCircle, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import InformedConsentForm from "@/components/InformedConsentForm";
import { AddressDisplay } from "@/components/AddressDisplay";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { getTransvidanCase } from "@/redux/Action/action";
import { toast } from "sonner";

export default function PatientView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { selected, detailsLoading, error } = useSelector(
    (state: RootState) => state.transvidan
  );

  useEffect(() => {
    if (id) {
      dispatch(getTransvidanCase(id));
    }
  }, [dispatch, id]);

  if (detailsLoading) {
    return (
      <div className="min-h-screen p-4 lg:p-8 flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading case details...</p>
        </div>
      </div>
    );
  }

  if (error || !selected) {
    return (
      <div className="min-h-screen p-4 lg:p-8">
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">{error || "Case not found"}</p>
          <Button onClick={() => navigate("/transvidhan")}>
            Back to Cases
          </Button>
        </div>
      </div>
    );
  }

  const patientData = selected;

  const handleStartWorkflow = () => {
    const step = (patientData as any)?.enrollment_step as string | undefined;
    const status = (patientData as any)?.status as string | undefined;
    const paymentStatus = (patientData as any)?.payment_status as string | undefined;

    // If sample step is already completed, go to product retrieval step.
    if (
      step === "sample-processing" ||
      step === "product-shipment" ||
      step === "follow-up-1" ||
      step === "follow-up-2" ||
      step === "follow-up-3" ||
      step === "completed"
    ) {
      navigate(`/transvidhan/workflow/product-retrieval/${id}`);
      return;
    }

    // If payment is completed, go directly to sample received step.
    if (status === "payment-completed" || step === "work-orders" || paymentStatus === "PAID") {
      navigate(`/transvidhan/workflow/sample-received/${id}`);
      return;
    }

    // Default: start from payment selection
    navigate(`/transvidhan/workflow/payment/${id}`);
  };

  const accountabilityLink = (patientData as any)?.accountability_sheet_link as string | undefined;

  const handleOpenAccountabilityPdf = () => {
    if (!accountabilityLink) return;
    const w = window.open(accountabilityLink, "_blank", "noopener,noreferrer");
    if (!w) {
      toast.error("Popup blocked. Please allow popups to open the PDF.");
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 bg-slate-50/50 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>View Patient Details</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate("/transvidhan")}
            className="border-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">Patient Details</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium">
                Case ID: {id}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
        {accountabilityLink ? (
            <Button
              variant="outline"
              onClick={handleOpenAccountabilityPdf}
              className="border-slate-200"
            >
              <FileText className="h-4 w-4 mr-2" />
              Accountability Sheet
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={handleStartWorkflow}
            className="border-slate-200"
          >
            Workflow
          </Button>
          
        </div>
      </div>

      {/* Patient Details */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-50 border-b">
          <CardTitle className="flex items-center gap-3 text-blue-700">
            <div className="p-1.5 bg-blue-100 rounded-lg">
              <User className="h-5 w-5 text-blue-600" />
            </div>
            <span>Patient Details</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <User className="h-4 w-4" />
                First Name
              </p>
              <p className="text-base font-medium">{patientData.first_name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Middle Name</p>
              <p className="text-base font-medium">{patientData.middle_name || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Last Name</p>
              <p className="text-base font-medium">{patientData.last_name}</p>
            </div>
            <div className="space-y-1 bg-muted/30 p-3 rounded-lg">
              <p className="text-sm font-medium text-muted-foreground">Patient ID</p>
              <p className="text-base font-semibold text-primary">{patientData.id}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Date of Birth
              </p>
              <p className="text-base font-medium">{patientData.date_of_birth}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Age</p>
              <p className="text-base font-medium">{patientData.age} years</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-base font-medium">{patientData.gender}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <Phone className="h-4 w-4" />
                Contact Number
              </p>
              <p className="text-base font-medium">{patientData.mobile_number}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <Mail className="h-4 w-4" />
                Email
              </p>
              <p className="text-base font-medium">{patientData.email}</p>
            </div>
            <div className="space-y-1 md:col-span-2 lg:col-span-3">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                Address
              </p>
              <div className="text-base font-medium">
                <AddressDisplay address={patientData.address} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Nominee Details */}
      {/* <Card className="border-0 shadow-sm">
        <CardHeader className="bg-violet-500/5 border-b">
          <CardTitle className="flex items-center gap-3 text-violet-700">
            <div className="p-1.5 bg-violet-100 rounded-lg">
              <Users className="h-5 w-5 text-violet-600" />
            </div>
            <span>Nominee Details</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Nominee Name</p>
              <p className="text-base font-medium">{patientData.nominee_details?.first_name || "-"} {patientData.nominee_details?.last_name || ""}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relationship</p>
              <p className="text-base font-medium">{patientData.nominee_details?.relationship_with_patient || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
              <p className="text-base font-medium">{patientData.nominee_details?.date_of_birth || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base font-medium">{patientData.nominee_details?.email || "-"}</p>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Address</p>
              <div className="text-base font-medium">
                <AddressDisplay address={patientData.nominee_details?.address} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card> */}

      {/* Hospital & Doctor Details */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-sky-500/5 border-b">
          <CardTitle className="flex items-center gap-3 text-sky-700">
            <div className="p-1.5 bg-sky-100 rounded-lg">
              <Building2 className="h-5 w-5 text-sky-600" />
            </div>
            <span>Hospital & Doctor Details</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Doctor's Name</p>
              <div className="flex items-center gap-2 p-3 bg-info/10 rounded-lg">
                <User className="h-5 w-5 text-info" />
                <p className="text-base font-medium">{patientData.hospital_details?.doctor_name || "-"}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Hospital Name</p>
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-base font-medium">{patientData.hospital_details?.name || "-"}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Hospital Contact</p>
              <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <p className="text-base font-medium">{patientData.hospital_details?.contact_number || "-"}</p>
              </div>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Hospital Address</p>
              <div className="flex items-start gap-2 p-3 bg-muted/30 rounded-lg">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <AddressDisplay address={patientData.hospital_details?.address} />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendant Details */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-fuchsia-500/5 border-b">
          <CardTitle className="flex items-center gap-3 text-fuchsia-700">
            <div className="p-1.5 bg-fuchsia-100 rounded-lg">
              <UserCheck className="h-5 w-5 text-fuchsia-600" />
            </div>
            <span>Attendant Details</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Attendant Name</p>
              <p className="text-base font-medium">{patientData.attendant_details?.name || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relation to Patient</p>
              <p className="text-base font-medium">{patientData.attendant_details?.relationship_with_patient || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
              <p className="text-base font-medium">{patientData.attendant_details?.contact_number || "-"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical Information */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-amber-500/5 border-b">
          <CardTitle className="flex items-center gap-2 text-amber-600">
            <Activity className="h-5 w-5" />
            <span>Medical Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <AlertCircle className="h-4 w-4" />
                Patient Condition
              </p>
              <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-lg border border-amber-100">
                <div className="p-2 bg-amber-100 rounded-full">
                  <HeartPulse className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-base font-medium text-amber-900">{patientData.medical_information?.patient_condition || "-"}</p>
                  <p className="text-xs text-amber-600">Requires regular monitoring</p>
                </div>
              </div>
            </div>
            {patientData.medical_information?.medical_records?.length > 0 && (
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <FileText className="h-4 w-4" />
                  Medical Records
                </p>
                <div className="space-y-2">
                  {patientData.medical_information.medical_records.map((record: string, index: number) => (
                    <div key={index} className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <a 
                        href={record} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:text-blue-900 underline text-sm font-medium"
                      >
                        View Medical Record {index + 1}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Donor Details */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-emerald-500/5 border-b">
          <CardTitle className="flex items-center gap-2 text-emerald-600">
            <div className="p-1.5 bg-emerald-100 rounded-lg">
              <UserCheck className="h-5 w-5 text-emerald-600" />
            </div>
            <span>Donor Details</span>
            <BadgeCheck className="h-5 w-5 text-emerald-500" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Donor Name</p>
              <div className="flex items-center gap-2 p-3 bg-success/10 rounded-lg">
                <User className="h-5 w-5 text-success" />
                <p className="text-base font-medium">{patientData.donor_details?.first_name || "-"} {patientData.donor_details?.last_name || ""}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
              <p className="text-base font-medium">{patientData.donor_details?.date_of_birth || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relation to Patient</p>
              <p className="text-base font-medium">{patientData.donor_details?.relationship_with_patient || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-base font-medium">{patientData.donor_details?.gender || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
              <p className="text-base font-medium">{patientData.donor_details?.contact_number || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base font-medium">{patientData.donor_details?.email || "-"}</p>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Address</p>
              <div className="text-base font-medium">
                <AddressDisplay address={patientData.donor_details?.address} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Part B - Additional Details */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-indigo-500/5 border-b">
          <CardTitle className="flex items-center gap-2 text-indigo-600">
            <ClipboardEdit className="h-5 w-5" />
            <span>Part B - Additional Doctor & Hospital Details</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-8">
            <div className="bg-indigo-50/50 p-5 rounded-lg border border-indigo-100">
              <h4 className="font-medium text-indigo-700 mb-4 flex items-center gap-2">
                <UserCheck className="h-5 w-5" />
                Doctor Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Doctor Name</p>
                  <div className="flex items-center gap-2 p-3 bg-white rounded-lg border">
                    <User className="h-5 w-5 text-indigo-500" />
                    <p className="font-medium">{patientData.doctor2_details?.name || "-"}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    Mobile Number
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.doctor2_details?.mobile_number || "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Landline Number</p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.doctor2_details?.landline_number || "-"}</p>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    Address
                  </p>
                  <div className="p-3 bg-white rounded-lg border">
                    <AddressDisplay address={patientData.doctor2_details?.address} />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-indigo-50/50 p-5 rounded-lg border border-indigo-100">
              <h4 className="font-medium text-indigo-700 mb-4 flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Hospital Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Hospital Name</p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.hospital2_details?.name || "-"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    Hospital Contact
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.hospital2_details?.contact_number || "-"}</p>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    Hospital Address
                  </p>
                  <div className="p-3 bg-white rounded-lg border">
                    <AddressDisplay address={patientData.hospital2_details?.address} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-indigo-50/50 p-5 rounded-lg border border-indigo-100">
              <h4 className="font-medium text-indigo-700 mb-4 flex items-center gap-2">
                <List className="h-5 w-5" />
                Pickup Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Pickup and Drop Same Location</p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.is_pickup_drop_same ? "Yes" : "No"}</p>
                </div>
                {patientData.is_pickup_drop_same === false && patientData.pickup_address && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Pickup Address</p>
                    <div className="font-medium">
                      <AddressDisplay address={patientData.pickup_address} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Informed Consent Form */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Hemato Consent Form</h2>
        <InformedConsentForm patientData={patientData} isViewMode={false} />
      </div>
    </div>
  );
}
