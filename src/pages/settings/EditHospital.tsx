import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/services/api";

export default function EditHospital() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    hospital_name: "",
    hospital_address: "",
    departments: "",
    doctor_name: "",
    doctor_email: "",
    hospital_primary_phone: "",
    hospital_alternate_phone: "",
    doctor_primary_phone: "",
    doctor_alternate_phone: "",
    hospital_email: "",
  });

  useEffect(() => {
    const fetchHospital = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const response = await api.settings.hospital.get(parseInt(id));
        const data = response.data;
        
        setFormData({
          hospital_name: data.hospital_name || "",
          hospital_address: data.hospital_address || "",
          departments: data.departments || "",
          doctor_name: data.doctor_name || "",
          doctor_email: data.doctor_email || "",
          hospital_primary_phone: data.hospital_primary_phone || "",
          hospital_alternate_phone: data.hospital_alternate_phone || "",
          doctor_primary_phone: data.doctor_primary_phone || "",
          doctor_alternate_phone: data.doctor_alternate_phone || "",
          hospital_email: data.hospital_email || "",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load hospital details",
          variant: "destructive",
        });
        navigate("/settings/hospitals");
      } finally {
        setLoading(false);
      }
    };

    fetchHospital();
  }, [id, navigate, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setIsSubmitting(true);

    try {
      await api.settings.hospital.update(parseInt(id), formData);
      toast({
        title: "Success",
        description: "Hospital updated successfully",
      });
      navigate(`/settings/hospitals/view/${id}`);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update hospital",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt; 
        <Link to="/settings/hospitals" className="hover:text-foreground"> Hospitals</Link> &gt; 
        <span className="text-foreground font-medium"> Edit</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/settings/hospitals/view/${id}`)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Edit Hospital</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Update hospital information (ID: {id})</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Hospital Information */}
        <Card>
          <CardHeader>
            <CardTitle>Hospital Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="hospital_name">Hospital Name *</Label>
                <Input
                  id="hospital_name"
                  name="hospital_name"
                  value={formData.hospital_name}
                  onChange={handleChange}
                  required
                  placeholder="Enter hospital name"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="hospital_address">Hospital Address *</Label>
                <Input
                  id="hospital_address"
                  name="hospital_address"
                  value={formData.hospital_address}
                  onChange={handleChange}
                  required
                  placeholder="Enter complete address"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="departments">Departments *</Label>
                <Input
                  id="departments"
                  name="departments"
                  value={formData.departments}
                  onChange={handleChange}
                  required
                  placeholder="e.g., Cardiology, Neurology, Orthopedics"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hospital_email">Hospital Email *</Label>
                <Input
                  id="hospital_email"
                  name="hospital_email"
                  type="email"
                  value={formData.hospital_email}
                  onChange={handleChange}
                  required
                  placeholder="hospital@example.com"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hospital Contact Numbers */}
        <Card>
          <CardHeader>
            <CardTitle>Hospital Contact Numbers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="hospital_primary_phone">Primary Phone *</Label>
                <Input
                  id="hospital_primary_phone"
                  name="hospital_primary_phone"
                  value={formData.hospital_primary_phone}
                  onChange={handleChange}
                  required
                  placeholder="+91XXXXXXXXXX"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hospital_alternate_phone">Alternate Phone</Label>
                <Input
                  id="hospital_alternate_phone"
                  name="hospital_alternate_phone"
                  value={formData.hospital_alternate_phone}
                  onChange={handleChange}
                  placeholder="+91XXXXXXXXXX"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Doctor Information */}
        <Card>
          <CardHeader>
            <CardTitle>Doctor Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="doctor_name">Doctor Name *</Label>
                <Input
                  id="doctor_name"
                  name="doctor_name"
                  value={formData.doctor_name}
                  onChange={handleChange}
                  required
                  placeholder="Dr. Full Name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="doctor_email">Doctor Email *</Label>
                <Input
                  id="doctor_email"
                  name="doctor_email"
                  type="email"
                  value={formData.doctor_email}
                  onChange={handleChange}
                  required
                  placeholder="doctor@example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="doctor_primary_phone">Doctor Primary Phone *</Label>
                <Input
                  id="doctor_primary_phone"
                  name="doctor_primary_phone"
                  value={formData.doctor_primary_phone}
                  onChange={handleChange}
                  required
                  placeholder="+91XXXXXXXXXX"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="doctor_alternate_phone">Doctor Alternate Phone</Label>
                <Input
                  id="doctor_alternate_phone"
                  name="doctor_alternate_phone"
                  value={formData.doctor_alternate_phone}
                  onChange={handleChange}
                  placeholder="+91XXXXXXXXXX"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Updating..." : "Update Hospital"}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(`/settings/hospitals/view/${id}`)}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
