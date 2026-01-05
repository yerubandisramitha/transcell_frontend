import { useState, useEffect } from "react";
import { CreditCard, Settings, Edit, Eye, Loader2, Check, X, Power } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listUserServerSettings, getUserServerSettingsByCode, upsertUserServerSettings } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import type { UserServerSettings, Field, Section } from "@/services/types/userServerSettings";
import { apiCall } from "@/services/api";

export default function PaymentProviders() {
  const [selectedProvider, setSelectedProvider] = useState<UserServerSettings | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState<UserServerSettings | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  const paymentProviders = useSelector((state: RootState) => state.userServerSettings?.list) || [];
  const loading = useSelector((state: RootState) => state.userServerSettings?.loading || false);
  const error = useSelector((state: RootState) => state.userServerSettings?.error);

  // Separate active and inactive providers
  const activeProviders = paymentProviders.filter(provider => provider.is_active);
  const inactiveProviders = paymentProviders.filter(provider => !provider.is_active);

  // Fetch payment providers on component mount
  useEffect(() => {
    // Fetch all payment providers (both active and inactive)
    dispatch(listUserServerSettings({ 
      setting_type: "PAYMENT_GATEWAY",
      per_page: 100,
      page_no: 1
    }) as any);
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      toast({ title: "Error", description: error, variant: "destructive" });
    }
  }, [error, toast]);

  const handleProviderClick = (provider: UserServerSettings) => {
    setSelectedProvider(provider);
    setEditMode(false);
    setFormData(provider);
  };

  const handleEdit = () => {
    setEditMode(true);
  };

  const handleCancel = () => {
    setEditMode(false);
    setFormData(selectedProvider);
  };

  const handleSave = async () => {
    if (!formData) return;

    setIsSubmitting(true);
    try {
      await dispatch(upsertUserServerSettings(formData) as any);
      toast({
        title: "Success",
        description: "Payment provider updated successfully",
      });
      setEditMode(false);
      setSelectedProvider(formData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment provider",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (provider: UserServerSettings) => {
    // Only allow activation, not deactivation
    if (provider.is_active) {
      toast({
        title: "Info",
        description: "This provider is already active. To deactivate, please activate another provider.",
      });
      return;
    }

    try {
      setIsSubmitting(true);
      // Use the activation endpoint that deactivates all other providers
      const response: any = await apiCall(`/user_server_settings/${provider.id}/activation`, {
        method: 'POST',
        body: JSON.stringify({
          setting_type: provider.setting_type || "PAYMENT_GATEWAY"
        }),
      });
      
      toast({
        title: "Success",
        description: `Payment provider activated successfully. Other providers have been deactivated.`,
      });
      
      // Refresh the list to show updated status
      dispatch(listUserServerSettings({ 
        setting_type: "PAYMENT_GATEWAY",
        per_page: 100,
        page_no: 1
      }) as any);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to activate payment provider",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFieldChange = (sectionIndex: number, fieldIndex: number, value: any) => {
    if (!formData) return;
    
    // Create deep copies to avoid state mutation
    const updatedFormData = {
      ...formData,
      sections: formData.sections ? formData.sections.map((section, sIndex) => {
        if (sIndex === sectionIndex) {
          return {
            ...section,
            fields: section.fields.map((field, fIndex) => {
              if (fIndex === fieldIndex) {
                return {
                  ...field,
                  value: value
                };
              }
              return field;
            })
          };
        }
        return section;
      }) : []
    };
    
    setFormData(updatedFormData);
  };

  const renderField = (field: Field, sectionIndex: number, fieldIndex: number) => {
    const isDisabled = !editMode;
    
    // Get the current value from formData state
    const currentValue = formData?.sections?.[sectionIndex]?.fields?.[fieldIndex]?.value || field.value || '';

    switch (field.field_type) {
      case 'text':
      case 'password':
        return (
          <div className="space-y-2">
            <Label htmlFor={field.field_key}>{field.field_name} {field.is_mandatory && <span className="text-red-500">*</span>}</Label>
            <Input
              id={field.field_key}
              type={field.field_type === 'password' ? 'password' : 'text'}
              value={currentValue}
              onChange={(e) => handleFieldChange(sectionIndex, fieldIndex, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              className={isDisabled ? "bg-muted" : ""}
            />
          </div>
        );
      case 'textarea':
        return (
          <div className="space-y-2">
            <Label htmlFor={field.field_key}>{field.field_name} {field.is_mandatory && <span className="text-red-500">*</span>}</Label>
            <Textarea
              id={field.field_key}
              value={currentValue}
              onChange={(e) => handleFieldChange(sectionIndex, fieldIndex, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              className={isDisabled ? "bg-muted" : ""}
              rows={3}
            />
          </div>
        );
      case 'select':
        return (
          <div className="space-y-2">
            <Label htmlFor={field.field_key}>{field.field_name} {field.is_mandatory && <span className="text-red-500">*</span>}</Label>
            <Select
              value={currentValue}
              onValueChange={(value) => handleFieldChange(sectionIndex, fieldIndex, value)}
              disabled={isDisabled}
            >
              <SelectTrigger className={isDisabled ? "bg-muted" : ""}>
                <SelectValue placeholder={field.placeholder} />
              </SelectTrigger>
              <SelectContent>
                {field.allowed_values?.map((option: any, index: number) => (
                  <SelectItem key={index} value={option.value || option}>
                    {option.label || option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      default:
        return (
          <div className="space-y-2">
            <Label>{field.field_name}</Label>
            <Input
              value={currentValue}
              onChange={(e) => handleFieldChange(sectionIndex, fieldIndex, e.target.value)}
              placeholder={field.placeholder}
              disabled={isDisabled}
              className={isDisabled ? "bg-muted" : ""}
            />
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt; <span className="text-foreground font-medium">Payment Providers</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Payment Providers</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Manage payment gateway configurations</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Payment Providers List */}
        {!selectedProvider && (
          <div className="w-full">
            {paymentProviders.length === 0 ? (
              <div className="text-center py-12">
                <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <CreditCard className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No Payment Providers Found</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Payment gateway configurations will appear here once they are added to the system.
                  Contact your administrator to set up payment providers.
                </p>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>• Configure payment gateway API keys and settings</p>
                  <p>• Activate/deactivate payment providers</p>
                  <p>• Manage multiple payment gateway options</p>
                </div>
              </div>
            ) : (
              <>
                {/* Active Providers Section */}
                {activeProviders.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      Active Providers ({activeProviders.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {activeProviders.map((provider) => (
                        <Card 
                          key={provider.id} 
                          className={`cursor-pointer hover:shadow-lg transition-all ${
                            selectedProvider?.id === provider.id ? 'ring-2 ring-primary' : ''
                          }`}
                          onClick={() => handleProviderClick(provider)}
                        >
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {provider.logo && (
                                  <img 
                                    src={provider.logo} 
                                    alt={provider.name}
                                    className="h-8 w-8 object-contain rounded"
                                  />
                                )}
                                <div>
                                  <CardTitle className="text-lg">{provider.name}</CardTitle>
                                  <p className="text-sm text-muted-foreground">{provider.code}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="default">
                                  Active
                                </Badge>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground line-clamp-3">
                              {provider.description}
                            </p>
                            {provider.tag_text && (
                              <Badge variant="outline" className="mt-2">
                                {provider.tag_text}
                              </Badge>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inactive Providers Section */}
                {inactiveProviders.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                      <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                      Inactive Providers ({inactiveProviders.length})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {inactiveProviders.map((provider) => (
                        <Card 
                          key={provider.id} 
                          className={`cursor-pointer hover:shadow-lg transition-all ${
                            selectedProvider?.id === provider.id ? 'ring-2 ring-primary' : ''
                          }`}
                          onClick={() => handleProviderClick(provider)}
                        >
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {provider.logo && (
                                  <img 
                                    src={provider.logo} 
                                    alt={provider.name}
                                    className="h-8 w-8 object-contain rounded"
                                  />
                                )}
                                <div>
                                  <CardTitle className="text-lg">{provider.name}</CardTitle>
                                  <p className="text-sm text-muted-foreground">{provider.code}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary">
                                  Inactive
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleActive(provider);
                                  }}
                                  disabled={isSubmitting}
                                >
                                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
                                </Button>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground line-clamp-3">
                              {provider.description}
                            </p>
                            {provider.tag_text && (
                              <Badge variant="outline" className="mt-2">
                                {provider.tag_text}
                              </Badge>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Configuration Form - Full Width When Selected */}
        {selectedProvider && formData && (
          <div className="w-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground">{selectedProvider.name}</h2>
                <p className="text-muted-foreground">Payment Provider Configuration</p>
              </div>
              <div className="flex gap-2">
                {editMode ? (
                  <>
                    <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={isSubmitting}>
                      {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                      {isSubmitting ? "Saving..." : "Save"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={handleEdit}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button variant="outline" onClick={() => setSelectedProvider(null)}>
                      <X className="h-4 w-4 mr-2" />
                      Back to List
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Provider Details - Left Column */}
              <div className="lg:col-span-1">
                {/* Provider Header with Banner */}
                {selectedProvider.banner_url && (
                  <div className="relative h-48 w-full overflow-hidden rounded-lg mb-6">
                    <img 
                      src={selectedProvider.banner_url} 
                      alt={`${selectedProvider.name} banner`}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center gap-3">
                        {selectedProvider.logo && (
                          <img 
                            src={selectedProvider.logo} 
                            alt={selectedProvider.name}
                            className="h-16 w-16 object-contain rounded-lg bg-white/10 backdrop-blur-sm p-2"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-white">{selectedProvider.name}</h3>
                          <p className="text-sm text-white/80">{selectedProvider.code}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Provider Info Card */}
                <Card>
                  <CardHeader>
                    {!selectedProvider.banner_url && (
                      <div className="flex items-center gap-3">
                        {selectedProvider.logo && (
                          <img 
                            src={selectedProvider.logo} 
                            alt={selectedProvider.name}
                            className="h-12 w-12 object-contain rounded"
                          />
                        )}
                        <div>
                          <CardTitle className="text-xl">{selectedProvider.name}</CardTitle>
                          <p className="text-sm text-muted-foreground">{selectedProvider.code}</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Tag and Status */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={selectedProvider.is_active ? "default" : "secondary"}>
                        {selectedProvider.is_active ? "Active" : "Inactive"}
                      </Badge>
                      {selectedProvider.tag_text && (
                        <Badge variant="outline">
                          {selectedProvider.tag_text}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    {/* Description */}
                    {selectedProvider.description && (
                      <div>
                        <h4 className="font-medium text-foreground mb-2">About</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {selectedProvider.description}
                        </p>
                      </div>
                    )}
                    
                    {/* Links */}
                    <div className="space-y-2">
                      {selectedProvider.documentation_link && (
                        <Button variant="outline" className="w-full" asChild>
                          <a href={selectedProvider.documentation_link} target="_blank" rel="noopener noreferrer">
                            <Settings className="h-4 w-4 mr-2" />
                            View Documentation
                          </a>
                        </Button>
                      )}
                      {selectedProvider.redirection_link && (
                        <Button variant="outline" className="w-full" asChild>
                          <a href={selectedProvider.redirection_link} target="_blank" rel="noopener noreferrer">
                            <CreditCard className="h-4 w-4 mr-2" />
                            Visit Provider Portal
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Configuration Sections - Right Columns */}
              <div className="lg:col-span-2">
                {selectedProvider.sections?.map((section: Section, sectionIndex: number) => (
                  <Card key={section.section_key} className="mb-6">
                    <CardHeader>
                      <h3 className="text-lg font-semibold">{section.section_name}</h3>
                      {section.section_description && (
                        <p className="text-sm text-muted-foreground">{section.section_description}</p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {section.fields
                        .sort((a, b) => a.field_sequence - b.field_sequence)
                        .map((field: Field, fieldIndex: number) => (
                          <div key={field.field_key}>
                            {renderField(field, sectionIndex, fieldIndex)}
                          </div>
                        ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
