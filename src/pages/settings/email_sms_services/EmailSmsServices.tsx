import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import EmailConfiguration from "./EmailConfiguration";
import SMSConfiguration from "./SMSConfiguration";
import EmailSmsTemplates from "./EmailSmsTemplates";

export default function EmailSmsServices() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determine active tab from URL or default to email
  const getActiveTab = () => {
    if (location.pathname.includes("/sms-configuration")) return "sms";
    if (location.pathname.includes("/templates")) return "templates";
    return "email";
  };

  const [activeTab, setActiveTab] = useState(getActiveTab());

  useEffect(() => {
    setActiveTab(getActiveTab());
  }, [location.pathname]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === "email") {
      navigate("/settings/email-sms-services");
    } else if (value === "sms") {
      navigate("/settings/email-sms-services/sms-configuration");
    } else if (value === "templates") {
      navigate("/settings/email-sms-services/templates");
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-4 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt;{" "}
        <span className="text-foreground font-medium">Email and SMS Services</span>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="email">Email Configuration</TabsTrigger>
          <TabsTrigger value="sms">SMS Configuration</TabsTrigger>
          <TabsTrigger value="templates">Email/SMS Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="mt-4">
          <EmailConfiguration />
        </TabsContent>

        <TabsContent value="sms" className="mt-4">
          <SMSConfiguration />
        </TabsContent>

        <TabsContent value="templates" className="mt-4">
          <EmailSmsTemplates />
        </TabsContent>
      </Tabs>
    </div>
  );
}
