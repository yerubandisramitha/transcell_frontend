import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Phone, MapPin, Calendar, Hospital, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { listScellcareLeads } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";

export default function Profile() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [isLoading, setIsLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  useEffect(() => {
    const fetchFirstLead = async () => {
      try {
        setIsLoading(true);
        // Fetch the first lead (per_page=1, page_no=1)
        const response = await (dispatch(listScellcareLeads({
          per_page: 1,
          page_no: 1
        })) as any);
        console.log("response",response);

        if (response?.data && response.data.length > 0) {
          console.log("response.data",response.data);
          setProfileData(response.data[0]);
        } else {
          toast.info("No lead data found. Please create a lead first.");
        }
      } catch (error: any) {
        console.error("Failed to fetch lead:", error);
        toast.error("Failed to load profile data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchFirstLead();
  }, [dispatch]);

  if (isLoading) {
    return (
      <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center space-y-4">
            <User className="w-16 h-16 text-muted-foreground mx-auto" />
            <h2 className="text-xl font-semibold">No Profile Data</h2>
            <p className="text-muted-foreground">Please create a lead to view profile information</p>
            <Button onClick={() => navigate("/scellcare/create")}>
              Create Lead
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Profile</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Your lead information and details
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => navigate(`/scellcare/workflow/${profileData.id}`)}
          >
            View Workflow
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Summary Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-12 h-12 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">{profileData.mother_name || "N/A"}</h3>
                <p className="text-sm text-muted-foreground">
                  Client ID: {profileData.client_unique_id || profileData.id}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{profileData.email || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{profileData.mobile_number || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">
                  Due: {profileData.delivery_due_date ? new Date(profileData.delivery_due_date).toLocaleDateString() : "Not set"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Status: {profileData.status || "New"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Mother's Information */}
          <Card>
            <CardHeader>
              <CardTitle>Mother's Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Mother Name</Label>
                  <Input value={profileData.mother_name || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <Input 
                    type="date" 
                    value={profileData.mother_dob || ""} 
                    disabled 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Age</Label>
                  <Input value={profileData.mother_age || ""} disabled />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Father's Information */}
          <Card>
            <CardHeader>
              <CardTitle>Father/Husband's Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Father/Husband Name</Label>
                  <Input value={profileData.father_name || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <Input 
                    type="date" 
                    value={profileData.father_dob || ""} 
                    disabled 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Age</Label>
                  <Input value={profileData.father_age || ""} disabled />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="w-5 h-5" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Contact Number</Label>
                  <Input value={profileData.mobile_number || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Alternate Contact</Label>
                  <Input value={profileData.alternate_number || ""} disabled />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Email Address</Label>
                  <Input value={profileData.email || ""} disabled />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Address</Label>
                  <Textarea 
                    value={profileData.address?.full_address || ""} 
                    disabled 
                    rows={2}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Delivery Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Expected Delivery Date</Label>
                  <Input 
                    type="date" 
                    value={profileData.delivery_due_date || ""} 
                    disabled 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Enrollment Date</Label>
                  <Input 
                    type="date" 
                    value={profileData.enrollment_date || ""} 
                    disabled 
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Hospital Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hospital className="w-5 h-5" />
                Hospital Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label>Hospital Name</Label>
                  <Input value={profileData.hospital_info?.name || ""} disabled />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Hospital Address</Label>
                  <Textarea 
                    value={profileData.hospital_info?.address || ""} 
                    disabled 
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>City</Label>
                  <Input value={profileData.hospital_info?.city || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={profileData.hospital_info?.state || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Pincode</Label>
                  <Input value={profileData.hospital_info?.pincode || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Hospital Phone</Label>
                  <Input value={profileData.hospital_info?.phone || ""} disabled />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Hospital Email</Label>
                  <Input value={profileData.hospital_info?.email || ""} disabled />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Lead Type</Label>
                  <Input 
                    value={profileData.lead_type?.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || ""} 
                    disabled 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tele-Calling Required</Label>
                  <Input 
                    value={profileData.tele_calling_required?.toUpperCase() || ""} 
                    disabled 
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Remarks</Label>
                  <Textarea 
                    value={profileData.remarks || ""} 
                    disabled 
                    rows={3}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
