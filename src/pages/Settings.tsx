import { Users, Stethoscope, Wallet, Users2, Package, CreditCard, Mail, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSelector } from "react-redux";
import type { RootState } from "@/redux/Reducer/root-reducer";

export default function Settings() {
  const { user: reduxUser } = useSelector((state: RootState) => state.auth);
  
  // Fallback to storage if Redux user is null
  const user = reduxUser || (() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  })();
  
  // Extract user role
  const userRole = (() => {
    if (!user) return "";
    
    // Check if role is directly a string
    if (typeof user.role === 'string') {
      return user.role;
    }
    
    // Check if role is an object with code property
    if (user.role && typeof user.role === 'object' && 'code' in user.role) {
      return (user.role as any).code;
    }
    
    return "";
  })();

  const isAdminOrMaster = userRole === "ADMIN" || userRole === "MASTER";

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <span className="text-foreground font-medium">Settings</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Manage your application settings</p>
      </div>

      {/* Settings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isAdminOrMaster && (
          <>
            <Link to="/settings/sales-executives">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Users className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Sales Executives</CardTitle>
                      <CardDescription>Manage sales executive profiles</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Add, edit, and manage sales executive information and details.
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/settings/hospitals">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Stethoscope className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Hospitals</CardTitle>
                      <CardDescription>Manage hospital profiles</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Add, edit, and manage hospital information and comprehensive details.
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/settings/payouts">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Wallet className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Payment History</CardTitle>
                      <CardDescription>Manage payment transactions</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    View and manage all payment transactions and payout details.
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/settings/role-management">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Users2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Role Management</CardTitle>
                      <CardDescription>Manage and view all role assignments</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    View and manage user roles, permissions, and module access.
                  </p>
                </CardContent>
              </Card>
            </Link>
          </>
        )}

        {/* Inventory Management - Available for all roles */}
        <Link to="/settings/inventory">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Inventory Management</CardTitle>
                  <CardDescription>Manage inventory items and feedback</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Add, edit, and manage inventory items, feedback, and role assignments.
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Payment Providers - Available for admin/master */}
        {isAdminOrMaster && (
          <Link to="/settings/payment-providers">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <CreditCard className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Payment Providers</CardTitle>
                    <CardDescription>Manage payment gateway configurations</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Configure and manage payment gateway settings, API keys, and integration options.
                </p>
              </CardContent>
            </Card>
          </Link>
        )}

        {/* Email and SMS Services - Available for admin/master */}
        {isAdminOrMaster && (
          <Link to="/settings/email-sms-services">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Mail className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Email and SMS Services</CardTitle>
                    <CardDescription>Manage email and SMS service configurations</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Configure email and SMS service providers, API keys, and manage templates.
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
      </div>
    </div>
  );
}
