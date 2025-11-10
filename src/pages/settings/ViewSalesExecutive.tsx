import { useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, User, Phone, Mail, MapPin, Loader2, FileText, CreditCard, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { getSalesExecutive } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { IndianRupee } from "lucide-react";

export default function ViewSalesExecutive() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const loading = useSelector((state: RootState) => state.salesExecutive.loading);
  const executiveData = useSelector((state: RootState) => state.salesExecutive.selected);

  useEffect(() => {
    if (!id) return;
    dispatch(getSalesExecutive(parseInt(id)))
      .catch(() => {
        toast({
          title: "Error",
          description: "Failed to load sales executive details",
          variant: "destructive",
        });
        navigate("/settings/sales-executives");
      });
  }, [id, navigate, toast, dispatch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!executiveData) {
    return null;
  }

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt;{" "}
        <Link to="/settings/sales-executives" className="hover:text-foreground">Sales Executives</Link> &gt;{" "}
        <span className="text-foreground font-medium">View Executive</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate("/settings/sales-executives")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Sales Executive Details</h1>
          <p className="text-sm text-muted-foreground mt-1">Executive ID: {executiveData.id}</p>
        </div>
      </div>

      {/* Executive Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Executive Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Full Name</p>
              <p className="font-medium text-foreground">{executiveData.full_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">CHP Code</p>
              <p className="font-medium text-foreground">{executiveData.chp_code}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Territory</p>
              <p className="font-medium text-foreground">{executiveData.territory}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Join Date</p>
              <p className="font-medium text-foreground">{new Date(executiveData.join_date).toLocaleDateString()}</p>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-3">
              <Phone className="h-4 w-4" />
              Contact Information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-6">
              <div>
                <p className="text-xs text-muted-foreground">Primary Phone</p>
                <p className="font-medium">{executiveData.primary_phone}</p>
              </div>
              {executiveData.alternative_phone && (
                <div>
                  <p className="text-xs text-muted-foreground">Alternative Phone</p>
                  <p className="font-medium">{executiveData.alternative_phone}</p>
                </div>
              )}
              <div className="md:col-span-2">
                <p className="text-xs text-muted-foreground">Email Address</p>
                <p className="font-medium">{executiveData.email_address}</p>
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-3">
              <MapPin className="h-4 w-4" />
              Address Information
            </p>
            <div className="ml-6 space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">Street Address</p>
                <p className="font-medium">{executiveData.address}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">City</p>
                  <p className="font-medium">{executiveData.city}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">State</p>
                  <p className="font-medium">{executiveData.state}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pincode</p>
                  <p className="font-medium">{executiveData.pincode}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Country</p>
                  <p className="font-medium">{executiveData.country}</p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-3">
              <FileText className="h-4 w-4" />
              Document Information
            </p>
            <div className="ml-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <CreditCard className="h-3 w-3" />
                  Aadhaar Number
                </p>
                <p className="font-medium">{executiveData.aadhaar}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <CreditCard className="h-3 w-3" />
                  PAN Number
                </p>
                <p className="font-medium">{executiveData.pan}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <ImageIcon className="h-3 w-3" />
                  Passport Photo
                </p>
                {executiveData.passport_photo ? (
                  <a 
                    href={executiveData.passport_photo} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="font-medium text-primary hover:underline"
                  >
                    View Photo
                  </a>
                ) : (
                  <p className="font-medium text-muted-foreground">Not uploaded</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Packages */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-primary" />
            Payment Packages
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const pkg = (executiveData as any)?.payment__packages || (executiveData as any)?.payment_packages || {};
            const emerald = pkg?.emerald ?? 0;
            const sapphire = pkg?.sapphire ?? 0;
            const diamond = pkg?.diamond ?? 0;
            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Emerald (₹)</p>
                  <p className="font-medium">{Number(emerald).toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sapphire (Life Time) (₹)</p>
                  <p className="font-medium">{Number(sapphire).toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Diamond (Life Time and Genomics) (₹)</p>
                  <p className="font-medium">{Number(diamond).toLocaleString("en-IN")}</p>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Link to={`/settings/sales-executives/edit/${id}`}>
          <Button>Edit Executive</Button>
        </Link>
        <Button variant="outline" onClick={() => navigate("/settings/sales-executives")}>
          Back to List
        </Button>
      </div>
    </div>
  );
}
