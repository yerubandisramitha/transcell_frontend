import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useDispatch } from "react-redux";
import { getSalesExecutive, updateSalesExecutive } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";

export default function EditSalesExecutive() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    chp_code: "",
    territory: "",
    join_date: "",
    primary_phone: "",
    alternative_phone: "",
    email_address: "",
    address: "",
    pincode: "",
    city: "",
    state: "",
    country: "India",
    aadhaar: "",
    pan: "",
    passport_photo: "",
  });

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    dispatch(getSalesExecutive(parseInt(id)))
      .then((res: any) => {
        const data = res.data;
        const joinDate = data.join_date ? new Date(data.join_date).toISOString().split('T')[0] : "";
        setFormData({
          full_name: data.full_name || "",
          chp_code: data.chp_code || "",
          territory: data.territory || "",
          join_date: joinDate,
          primary_phone: data.primary_phone || "",
          alternative_phone: data.alternative_phone || "",
          email_address: data.email_address || "",
          address: data.address || "",
          pincode: data.pincode || "",
          city: data.city || "",
          state: data.state || "",
          country: data.country || "India",
          aadhaar: data.aadhaar || "",
          pan: data.pan || "",
          passport_photo: data.passport_photo || "",
        });
      })
      .catch(() => {
        toast({
          title: "Error",
          description: "Failed to load sales executive details",
          variant: "destructive",
        });
        navigate("/settings/sales-executives");
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast, dispatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setIsSubmitting(true);

    try {
      await dispatch(updateSalesExecutive(parseInt(id), formData));
      toast({
        title: "Success",
        description: "Sales executive updated successfully",
      });
      navigate(`/settings/sales-executives/view/${id}`);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update sales executive",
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
        <Link to="/settings/sales-executives" className="hover:text-foreground"> Sales Executives</Link> &gt; 
        <span className="text-foreground font-medium"> Edit</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Edit Sales Executive</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Update sales executive information (ID: {id})</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input
                  id="full_name"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  required
                  placeholder="Enter full name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="chp_code">CHP Code *</Label>
                <Input
                  id="chp_code"
                  name="chp_code"
                  value={formData.chp_code}
                  onChange={handleChange}
                  required
                  placeholder="e.g., CHP001"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="territory">Territory *</Label>
                <Input
                  id="territory"
                  name="territory"
                  value={formData.territory}
                  onChange={handleChange}
                  required
                  placeholder="e.g., Mumbai Central"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="join_date">Join Date *</Label>
                <Input
                  id="join_date"
                  name="join_date"
                  type="date"
                  value={formData.join_date}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primary_phone">Primary Phone *</Label>
                <Input
                  id="primary_phone"
                  name="primary_phone"
                  value={formData.primary_phone}
                  onChange={handleChange}
                  required
                  placeholder="+91XXXXXXXXXX"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="alternative_phone">Alternative Phone</Label>
                <Input
                  id="alternative_phone"
                  name="alternative_phone"
                  value={formData.alternative_phone}
                  onChange={handleChange}
                  placeholder="+91XXXXXXXXXX"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="email_address">Email Address *</Label>
                <Input
                  id="email_address"
                  name="email_address"
                  type="email"
                  value={formData.email_address}
                  onChange={handleChange}
                  required
                  placeholder="email@example.com"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Address Information */}
        <Card>
          <CardHeader>
            <CardTitle>Address Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="address">Address *</Label>
                <Input
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  required
                  placeholder="Street address"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  placeholder="City"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  required
                  placeholder="State"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode *</Label>
                <Input
                  id="pincode"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  required
                  placeholder="6-digit pincode"
                  maxLength={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country *</Label>
                <Input
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  required
                  placeholder="Country"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Documents (Mandatory) */}
        <Card>
          <CardHeader>
            <CardTitle>Documents (Mandatory)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="aadhaar">Aadhaar Number *</Label>
                <Input
                  id="aadhaar"
                  name="aadhaar"
                  value={formData.aadhaar}
                  onChange={handleChange}
                  required
                  placeholder="12-digit Aadhaar number"
                  maxLength={12}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pan">PAN Number *</Label>
                <Input
                  id="pan"
                  name="pan"
                  value={formData.pan}
                  onChange={handleChange}
                  required
                  placeholder="10-character PAN"
                  maxLength={10}
                  style={{ textTransform: 'uppercase' }}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="passport_photo">Passport Size Photograph *</Label>
                <Input
                  id="passport_photo"
                  name="passport_photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      // For now, store filename. In production, upload to server
                      setFormData({ ...formData, passport_photo: file.name });
                    }
                  }}
                />
                {formData.passport_photo && (
                  <p className="text-sm text-muted-foreground">Current: {formData.passport_photo}</p>
                )}
                <p className="text-sm text-muted-foreground">Upload a new passport-size photograph (optional)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Updating..." : "Update Executive"}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
