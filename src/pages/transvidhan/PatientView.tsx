import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, User, Users, Building2, List, FileText, Phone, Mail, MapPin, 
  Calendar, HeartPulse, Stethoscope, ClipboardList, ClipboardCheck, 
  UserCheck, Activity, Droplets, Syringe, FileSignature, ClipboardEdit,
  ClipboardCheck as ClipboardCheckIcon, BadgeCheck, AlertCircle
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

export default function PatientView() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Mock data - replace with actual data fetching
  const patientData = {
    // Patient Details
    patientFirstName: "John",
    patientMiddleName: "Michael",
    patientLastName: "Doe",
    patientId: "TV-2024-001",
    patientDOB: "1978-05-15",
    age: "45",
    gender: "Male",
    contactNo: "+91 9876543210",
    email: "john.doe@email.com",
    address: "123, Main Street, Mumbai, Maharashtra - 400001",

    // Nominee Details
    nomineeName: "Jane Doe",
    nomineeDOB: "1980-08-20",
    nomineeRelation: "Spouse",
    nomineeGender: "Female",
    nomineeContact: "+91 9876543211",
    nomineeEmail: "jane.doe@email.com",
    nomineeAddress: "123, Main Street, Mumbai, Maharashtra - 400001",

    // Hospital & Doctor Details
    doctorName: "Dr. Sarah Johnson",
    hospitalName: "Apollo Hospital",
    hospitalContact: "+91 80 26304050",
    hospitalAddress: "Bannerghatta Road, Bangalore",

    // Attendant Details
    attendantName: "Robert Smith",
    attendantRelation: "Friend",
    attendantContact: "+91 9876543212",

    // Medical Information
    patientCondition: "Chronic Myeloid Leukemia (CML)",

    // Donor Details
    donorName: "Michael Doe",
    donorDOB: "1975-03-10",
    donorRelation: "Brother",
    donorGender: "Male",
    donorEmail: "michael.doe@example.com",
    donorContact: "+91 9876543213",
    donorAddress: "456, Park Avenue, Mumbai, Maharashtra - 400002",

    // Part B
    partBDoctorName: "Dr. Sarah Johnson",
    partBDoctorMobile: "+91 9876543214",
    doctorLandline: "022 12345678",
    doctorAddress: "Apollo Clinic, Mumbai - 400013",
    partBHospitalName: "Apollo Hospital",
    partBHospitalAddress: "Apollo Hospital Road, Mumbai - 400013",
    partBHospitalContact: "+91 22 12345678",
    pickupDropSame: "Yes",
    pickupAddress: ""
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
            className="border-slate-200 hover:bg-slate-50"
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
              <p className="text-base font-medium">{patientData.patientFirstName}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Middle Name</p>
              <p className="text-base font-medium">{patientData.patientMiddleName || "-"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Last Name</p>
              <p className="text-base font-medium">{patientData.patientLastName}</p>
            </div>
            <div className="space-y-1 bg-muted/30 p-3 rounded-lg">
              <p className="text-sm font-medium text-muted-foreground">Patient ID</p>
              <p className="text-base font-semibold text-primary">{patientData.patientId}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Date of Birth
              </p>
              <p className="text-base font-medium">{patientData.patientDOB}</p>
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
              <p className="text-base font-medium">{patientData.contactNo}</p>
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
              <p className="text-base font-medium">{patientData.address}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Nominee Details */}
      <Card className="border-0 shadow-sm">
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
              <p className="text-base font-medium">{patientData.nomineeName}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
              <p className="text-base font-medium">{patientData.nomineeDOB}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relation</p>
              <p className="text-base font-medium">{patientData.nomineeRelation}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-base font-medium">{patientData.nomineeGender}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
              <p className="text-base font-medium">{patientData.nomineeContact}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base font-medium">{patientData.nomineeEmail}</p>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Address</p>
              <p className="text-base font-medium">{patientData.nomineeAddress}</p>
            </div>
          </div>
        </CardContent>
      </Card>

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
                <p className="text-base font-medium">{patientData.doctorName}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Hospital Name</p>
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-base font-medium">{patientData.hospitalName}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Hospital Contact</p>
              <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <p className="text-base font-medium">{patientData.hospitalContact}</p>
              </div>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Hospital Address</p>
              <div className="flex items-start gap-2 p-3 bg-muted/30 rounded-lg">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <p className="text-base font-medium">{patientData.hospitalAddress}</p>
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
              <p className="text-base font-medium">{patientData.attendantName}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relation to Patient</p>
              <p className="text-base font-medium">{patientData.attendantRelation}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
              <p className="text-base font-medium">{patientData.attendantContact}</p>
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
                  <p className="text-base font-medium text-amber-900">{patientData.patientCondition}</p>
                  <p className="text-xs text-amber-600">Requires regular monitoring</p>
                </div>
              </div>
            </div>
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
                <p className="text-base font-medium">{patientData.donorName}</p>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
              <p className="text-base font-medium">{patientData.donorDOB}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Relation to Patient</p>
              <p className="text-base font-medium">{patientData.donorRelation}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Gender</p>
              <p className="text-base font-medium">{patientData.donorGender}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Contact Number</p>
              <p className="text-base font-medium">{patientData.donorContact}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base font-medium">{patientData.donorEmail}</p>
            </div>
            <div className="space-y-1 md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Address</p>
              <p className="text-base font-medium">{patientData.donorAddress}</p>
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
                    <p className="font-medium">{patientData.partBDoctorName}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    Mobile Number
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.partBDoctorMobile}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Landline Number</p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.doctorLandline || "-"}</p>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    Address
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.doctorAddress}</p>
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
                  <p className="p-3 bg-white rounded-lg border">{patientData.partBHospitalName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    Hospital Contact
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.partBHospitalContact}</p>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    Hospital Address
                  </p>
                  <p className="p-3 bg-white rounded-lg border">{patientData.partBHospitalAddress}</p>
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
                  <p className="p-3 bg-white rounded-lg border">{patientData.pickupDropSame}</p>
                </div>
                {patientData.pickupDropSame === "No" && patientData.pickupAddress && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Pickup Address</p>
                    <p className="font-medium">{patientData.pickupAddress}</p>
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
        <InformedConsentForm />
      </div>
    </div>
  );
}
