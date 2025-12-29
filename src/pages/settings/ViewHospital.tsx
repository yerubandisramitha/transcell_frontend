import { useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Building2, Phone, Mail, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { getHospital } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";

export default function ViewHospital() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const loading = useSelector((state: RootState) => state.hospital.loading);
  const hospitalData = useSelector((state: RootState) => state.hospital.selected);

  useEffect(() => {
    if (!id) return;
    // @ts-ignore - thunk typing
    dispatch(getHospital(parseInt(id)))
      .catch(() => {
        toast({
          title: "Error",
          description: "Failed to load hospital details",
          variant: "destructive",
        });
        navigate("/settings/hospitals");
      });
  }, [id, navigate, toast, dispatch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!hospitalData) {
    return null;
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link>
        {" > "}
        <Link to="/settings/hospitals" className="hover:text-foreground">Hospitals</Link>
        {" > "}
        <span className="text-foreground font-medium">Hospital Details</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/settings/hospitals")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <Building2 className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{hospitalData.hospital_name}</h1>
                <p className="text-sm text-muted-foreground mt-1">ID: {hospitalData.id}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hospital Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Hospital Information
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Hospital Name</p>
            <p className="font-medium">{hospitalData.hospital_name || "Not available"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Hospital Address</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
              <div className="space-y-2">
                <Label htmlFor="streetNo">Street No.</Label>
                <p className="font-medium">{hospitalData.hospital_address?.street_no || '-'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="block">Block</Label>
                <p className="font-medium">{hospitalData.hospital_address?.block || '-'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="area">Area</Label>
                <p className="font-medium">{hospitalData.hospital_address?.area || '-'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <p className="font-medium">{hospitalData.hospital_address?.city || '-'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <p className="font-medium">{hospitalData.hospital_address?.state || '-'}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode</Label>
                <p className="font-medium">{hospitalData.hospital_address?.postal_code || '-'}</p>
              </div>
            </div>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm text-muted-foreground">Departments</p>
            <p className="font-medium">{hospitalData.departments || "Not specified"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Hospital Email
            </p>
            <p className="font-medium">{hospitalData.hospital_email || "Not available"}</p>
          </div>
        </CardContent>
      </Card>

      {/* Hospital Contact Numbers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Hospital Contact Numbers
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Primary Phone</p>
            <p className="font-medium">{hospitalData.hospital_primary_phone || "Not available"}</p>
          </div>
          {hospitalData.hospital_alternate_phone ? (
            <div>
              <p className="text-sm text-muted-foreground">Alternate Phone</p>
              <p className="font-medium">{hospitalData.hospital_alternate_phone}</p>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">Alternate Phone</p>
              <p className="font-medium text-muted-foreground">Not available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Doctor Information */}
      <Card>
        <CardHeader>
          <CardTitle>Doctor Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Doctor Name</p>
            <p className="font-medium">{hospitalData.doctor_name || "Not available"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Doctor Email
            </p>
            <p className="font-medium">{hospitalData.doctor_email || "Not available"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Doctor Primary Phone
            </p>
            <p className="font-medium">{hospitalData.doctor_primary_phone || "Not available"}</p>
          </div>
          {hospitalData.doctor_alternate_phone ? (
            <div>
              <p className="text-sm text-muted-foreground">Doctor Alternate Phone</p>
              <p className="font-medium">{hospitalData.doctor_alternate_phone}</p>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">Doctor Alternate Phone</p>
              <p className="font-medium text-muted-foreground">Not available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate("/settings/hospitals")}>
          Back to List
        </Button>
        <Button onClick={() => navigate(`/settings/hospitals/edit/${id}`)}>
          Edit Hospital
        </Button>
      </div>
    </div>
  );
}
