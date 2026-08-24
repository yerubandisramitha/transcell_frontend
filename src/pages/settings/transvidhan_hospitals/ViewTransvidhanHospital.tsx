import { useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Building2, Phone, Mail, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { getTransvidhanHospital } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";

export default function ViewTransvidhanHospital() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const loading = useSelector((state: RootState) => state.transvidhanHospital.loading);
  const hospitalData = useSelector((state: RootState) => state.transvidhanHospital.selected);

  useEffect(() => {
    if (!id) return;
    // @ts-ignore - thunk typing
    dispatch(getTransvidhanHospital(id))
      .catch(() => {
        toast({
          title: "Error",
          description: "Failed to load hospital details",
          variant: "destructive",
        });
        navigate("/settings/transvidhan-hospitals");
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
    <div className="p-3 sm:p-4 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-xs sm:text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link>
        {" > "}
        <Link to="/settings/transvidhan-hospitals" className="hover:text-foreground">Transvidhan Hospitals</Link>
        {" > "}
        <span className="text-foreground font-medium">Transvidhan Hospital Details</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/settings/transvidhan-hospitals")} className="h-8 w-8 sm:h-10 sm:w-10 shrink-0">
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2 sm:gap-3">
              <Building2 className="h-6 w-6 sm:h-8 sm:w-8 text-primary shrink-0" />
              <div>
                <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-foreground">{hospitalData.hospital_name}</h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">ID: {hospitalData._id}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transvidhan Hospital Information */}
      <Card>
        <CardHeader className="p-3 sm:p-4 lg:p-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base lg:text-lg">
            <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
            Transvidhan Hospital Information
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 lg:p-6 pt-0">
          <div className="sm:col-span-2">
            <p className="text-xs sm:text-sm text-muted-foreground">First Name (Hospital Name)</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_name || "Not available"}</p>
          </div>
          
          <div className="sm:col-span-2">
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 sm:gap-2">
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Email
            </p>
            <p className="font-medium text-sm sm:text-base break-all">{hospitalData.hospital_email || "Not available"}</p>
          </div>

          <div>
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 sm:gap-2">
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Primary Phone
            </p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_primary_phone || "Not available"}</p>
          </div>

          <div>
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 sm:gap-2">
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Alternate Phone
            </p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_alternate_phone || "Not available"}</p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-xs sm:text-sm text-muted-foreground">Departments</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.departments || "Not specified"}</p>
          </div>
        </CardContent>
      </Card>

      {/* Address Details */}
      <Card>
        <CardHeader className="p-3 sm:p-4 lg:p-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base lg:text-lg">
            <MapPin className="h-4 w-4 sm:h-5 sm:w-5" />
            Address Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 lg:p-6 pt-0">
          <div className="sm:col-span-2">
            <p className="text-xs sm:text-sm text-muted-foreground">Street No.</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.street_no || '-'}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">Block</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.block || '-'}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">Area</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.area || '-'}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">City</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.city || '-'}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">State</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.state || '-'}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">Pincode</p>
            <p className="font-medium text-sm sm:text-base">{hospitalData.hospital_address?.postal_code || '-'}</p>
          </div>
        </CardContent>
      </Card>

      {/* Procedure Pricing */}
      <Card>
        <CardHeader className="p-3 sm:p-4 lg:p-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base lg:text-lg">
            Procedure Pricing Details
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 lg:p-6 pt-0">
          <div className="space-y-6">
            {/* CD34+ Package */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground/80">TRAN-CD34+</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Actual Amount (₹)</p>
                  <p className="font-medium text-sm sm:text-base">{hospitalData.cd34_actual_amount ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Final Amount (₹)</p>
                  <p className="font-medium text-sm sm:text-base">{hospitalData.cd34_final_amount ?? '-'}</p>
                </div>
              </div>
            </div>
            
            {/* TCR Package */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground/80">TRAN-TCR alpha / Beta T cell Depletion</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Actual Amount (₹)</p>
                  <p className="font-medium text-sm sm:text-base">{hospitalData.tcr_actual_amount ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Final Amount (₹)</p>
                  <p className="font-medium text-sm sm:text-base">{hospitalData.tcr_final_amount ?? '-'}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
        <Button variant="outline" onClick={() => navigate("/settings/transvidhan-hospitals")} className="h-9 sm:h-10 text-sm">
          Back to List
        </Button>
        <Button onClick={() => navigate(`/settings/transvidhan-hospitals/edit/${id}`)} className="h-9 sm:h-10 text-sm">
          Edit Transvidhan Hospital
        </Button>
      </div>
    </div>
  );
}
