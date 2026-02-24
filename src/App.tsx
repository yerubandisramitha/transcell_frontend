import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import ScellCare from "./pages/ScellCare";
import CreateLead from "./pages/CreateLead";
import BulkUpload from "./pages/BulkUpload";
import ViewLead from "./pages/ViewLead";
import ScellCareWorkflow from "./pages/ScellCareWorkflow";
import Pregen from "./pages/Pregen";
import ClientEnrollment from "./pages/pregen/ClientEnrollment";
import Payment from "./pages/pregen/Payment";
import HealthCheck from "./pages/pregen/HealthCheck";
import DetailedMedicalHistory from "./pages/pregen/DetailedMedicalHistory";
import ConsentForm from "./pages/pregen/ConsentForm";
import SampleCollection from "./pages/pregen/SampleCollection";
import OmicsData from "./pages/pregen/OmicsData";
import ReportGeneration from "./pages/pregen/ReportGeneration";
import TransVidhan from "./pages/TransVidhan";
import PatientEnrollment from "./pages/transvidhan/PatientEnrollment";
import DonorSelection from "./pages/transvidhan/DonorSelection";
import WorkOrdersPayment from "./pages/transvidhan/WorkOrdersPayment";
import SampleTracking from "./pages/transvidhan/SampleTracking";
import SampleProcessing from "./pages/transvidhan/SampleProcessing";
import ProductShipment from "./pages/transvidhan/ProductShipment";
import ThreeStepPayment from "./pages/transvidhan/TransvidhanPayment";
import ThreeStepSampleReceived from "./pages/transvidhan/TransvidhanSampleReceived";
import ThreeStepProductRetrieval from "./pages/transvidhan/TransvidhanProductRetrieval";
import FollowUp1 from "./pages/transvidhan/FollowUp1";
import MesenList from "./pages/transvidhan/mesen/MesenList";
import MesenCreate from "./pages/transvidhan/mesen/MesenCreate";
import MesenView from "./pages/transvidhan/mesen/MesenView";
import MesenEdit from "./pages/transvidhan/mesen/MesenEdit";
import FollowUp2 from "./pages/transvidhan/FollowUp2";
import FollowUp3 from "./pages/transvidhan/FollowUp3";
import PatientView from "./pages/transvidhan/PatientView";
import PatientEdit from "./pages/transvidhan/PatientEdit";
import Auth from "./pages/Auth";
import LoginMethod from "./pages/LoginMethod";
import OTPVerify from "./pages/OTPVerify";
import NotFound from "./pages/NotFound";
import Settings from "./pages/Settings";
import SalesExecutives from "./pages/settings/SalesExecutives";
import CreateSalesExecutive from "./pages/settings/CreateSalesExecutive";
import EditSalesExecutive from "./pages/settings/EditSalesExecutive";
import BulkUploadSalesExecutive from "./pages/settings/BulkUploadSalesExecutive";
import ViewSalesExecutive from "./pages/settings/ViewSalesExecutive";
import Hospitals from "./pages/settings/Hospitals";
import CreateHospital from "./pages/settings/CreateHospital";
import BulkUploadHospital from "./pages/settings/BulkUploadHospital";
import ViewHospital from "./pages/settings/ViewHospital";
import EditHospital from "./pages/settings/EditHospital";
import Payouts from "./pages/settings/Payouts";
import ViewPayout from "./pages/settings/ViewPayout";
import RoleManagement from "./pages/settings/RoleManagement";
import EditRole from "./pages/settings/EditRole";
import EditUser from "./pages/settings/EditUser";
import ViewUser from "./pages/settings/ViewUser";
import Inventory from "./pages/settings/Inventory";
import CreateInventory from "./pages/settings/CreateInventory";
import EditInventory from "./pages/settings/EditInventory";
import ViewInventory from "./pages/settings/ViewInventory";
import PaymentProviders from "./pages/settings/PaymentProviders";
import EmailSmsServices from "./pages/settings/email_sms_services/EmailSmsServices";
import ConfigureProvider from "./pages/settings/email_sms_services/ConfigureProvider";
import CreateEditTemplate from "./pages/settings/email_sms_services/CreateEditTemplate";
import ClientAgreementForm from "./pages/scellcare/ClientAgreementForm";
import Profile from "./pages/Profile";
import ProfilePregen from "./pages/profile/ProfilePregen";
import ProfilePregenEdit from "./pages/profile/ProfilePregenEdit";
import ProfileScellcare from "./pages/profile/ProfileScellcare";
import CallLead from "./pages/scellcare/CallLead";
import Notifications from "./pages/Notifications";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return <Navigate to={isAuthenticated ? "/dashboard" : "/auth"} replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/auth" element={<LoginMethod />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/pregen" element={<ProfilePregen />} />
            <Route path="/profile/pregen/edit" element={<ProfilePregenEdit />} />
            <Route path="/profile/scellcare" element={<ProfileScellcare />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/scellcare" element={<ScellCare />} />
            <Route path="/scellcare/create" element={<CreateLead />} />
            <Route path="/scellcare/bulk-upload" element={<BulkUpload />} />
            <Route path="/scellcare/view/:id" element={<ViewLead />} />
            <Route path="/scellcare/workflow/:id" element={<ScellCareWorkflow />} />
            <Route path="/scellcare/workflow/:id/agreement" element={<ClientAgreementForm />} />
            <Route path="/scellcare/call/:id" element={<CallLead />} />
            <Route path="/scellcare/edit/:id" element={<CreateLead />} />
            <Route path="/pregen" element={<Pregen />} />
            <Route path="/pregen/enrollment" element={<ClientEnrollment />} />
            <Route path="/pregen/enrollment/edit" element={<ClientEnrollment />} />
            <Route path="/pregen/payment" element={<Payment />} />
            <Route path="/pregen/health-check" element={<HealthCheck />} />
            <Route path="/pregen/detailed-medical-history" element={<DetailedMedicalHistory />} />
            <Route path="/pregen/consent" element={<ConsentForm />} />
            <Route path="/pregen/sample-collection" element={<SampleCollection />} />
            <Route path="/pregen/omics-data" element={<OmicsData />} />
            <Route path="/pregen/report" element={<ReportGeneration />} />
            <Route path="/transvidhan" element={<TransVidhan />} />
            <Route path="/transvidhan/mesen" element={<MesenList />} />
            <Route path="/transvidhan/mesen/create" element={<MesenCreate />} />
            <Route path="/transvidhan/mesen/view/:id" element={<MesenView />} />
            <Route path="/transvidhan/mesen/edit/:id" element={<MesenEdit />} />
            <Route path="/transvidhan/patient-enrollment" element={<PatientEnrollment />} />
            <Route path="/transvidhan/patient-enrollment/:id" element={<PatientEnrollment />} />
            <Route path="/transvidhan/donor-selection/:id" element={<DonorSelection />} />
            <Route path="/transvidhan/work-orders/:id" element={<WorkOrdersPayment />} />
            <Route path="/transvidhan/sample-tracking/:id" element={<SampleTracking />} />
            <Route path="/transvidhan/sample-processing/:id" element={<SampleProcessing />} />
            <Route path="/transvidhan/product-shipment/:id" element={<ProductShipment />} />
            <Route path="/transvidhan/follow-up-1/:id" element={<FollowUp1 />} />
            <Route path="/transvidhan/follow-up-2/:id" element={<FollowUp2 />} />
            <Route path="/transvidhan/follow-up-3/:id" element={<FollowUp3 />} />
            <Route path="/transvidhan/workflow/payment/:id" element={<ThreeStepPayment />} />
            <Route path="/transvidhan/workflow/sample-received/:id" element={<ThreeStepSampleReceived />} />
            <Route path="/transvidhan/workflow/product-retrieval/:id" element={<ThreeStepProductRetrieval />} />
                        <Route path="/transvidhan/patient-view/:id" element={<PatientView />} />
            <Route path="/transvidhan/patient-edit/:id" element={<PatientEdit />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/sales-executives" element={<SalesExecutives />} />
            <Route path="/settings/sales-executives/create" element={<CreateSalesExecutive />} />
            <Route path="/settings/sales-executives/bulk-upload" element={<BulkUploadSalesExecutive />} />
            <Route path="/settings/sales-executives/view/:id" element={<ViewSalesExecutive />} />
            <Route path="/settings/sales-executives/edit/:id" element={<EditSalesExecutive />} />
            <Route path="/settings/hospitals" element={<Hospitals />} />
            <Route path="/settings/hospitals/create" element={<CreateHospital />} />
            <Route path="/settings/hospitals/bulk-upload" element={<BulkUploadHospital />} />
            <Route path="/settings/hospitals/view/:id" element={<ViewHospital />} />
            <Route path="/settings/hospitals/edit/:id" element={<EditHospital />} />
            <Route path="/settings/payouts" element={<Payouts />} />
            <Route path="/settings/payouts/view/:id" element={<ViewPayout />} />
            <Route path="/payments" element={<Payouts />} />
            <Route path="/settings/role-management" element={<RoleManagement />} />
            <Route path="/settings/role-management/edit/:id" element={<EditRole />} />
            <Route path="/settings/role-management/users/edit/:id" element={<EditUser />} />
            <Route path="/settings/role-management/users/view/:id" element={<ViewUser />} />
            <Route path="/settings/inventory" element={<Inventory />} />
            <Route path="/settings/inventory/create" element={<CreateInventory />} />
            <Route path="/settings/inventory/view/:id" element={<ViewInventory />} />
            <Route path="/settings/inventory/edit/:id" element={<EditInventory />} />
            <Route path="/settings/payment-providers" element={<PaymentProviders />} />
            <Route path="/settings/email-sms-services" element={<EmailSmsServices />} />
            <Route path="/settings/email-sms-services/sms-configuration" element={<EmailSmsServices />} />
            <Route path="/settings/email-sms-services/templates" element={<EmailSmsServices />} />
            <Route path="/settings/email-sms-services/email/configure/:code" element={<ConfigureProvider />} />
            <Route path="/settings/email-sms-services/sms/configure/:code" element={<ConfigureProvider />} />
            <Route path="/settings/email-sms-services/templates/create" element={<CreateEditTemplate />} />
            <Route path="/settings/email-sms-services/templates/edit/:id" element={<CreateEditTemplate />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
