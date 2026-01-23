import { useEffect, useMemo } from "react";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDispatch, useSelector } from "react-redux";
import { getLeadDashboardData } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { toast } from "sonner";

// Stage labels mapping
const stageLabels: Record<string, string> = {
  "new": "New",
  "Telecalling & Sales": "Telecalling & Sales Engagement",
  "Sales Engagement": "SalesExecutive Engagement",
  "Package Approval": "Payment Package Selection & Approval",
  "Payment": "Payment Process",
  "Documents": "Document Collection",
  "Paramedic Assignment": "Paramedic Assignment",
  "Sample Collection": "Sample Collection",
  "Technical Processing": "Technical Team Processing",
  "Generated PDF": "Generated PDF",
};

export default function LeadDashboard() {
  const dispatch = useDispatch<AppDispatch>();
  const leadDashboardData = useSelector((state: RootState) => state.leadDashboard.data);
  const isLoading = useSelector((state: RootState) => state.leadDashboard.loading);
  const error = useSelector((state: RootState) => state.leadDashboard.error);

  // Get user ID from auth state or localStorage
  const userId = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser?.id || parsedUser?.ID;
      }
      return null;
    } catch (error) {
      console.error("Failed to parse user from storage:", error);
      return null;
    }
  }, []);

  useEffect(() => {
    if (userId) {
      dispatch(getLeadDashboardData(userId)).catch(() => {
        // Error handled via toast
      });
    }
  }, [dispatch, userId]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  // Steps that the user needs to complete
  const userActionSteps = ["Package Approval", "Payment", "Documents"];

  // Convert statusMap to array for display
  const statusItems = useMemo(() => {
    if (!leadDashboardData?.statusMap) return [];

    const telecallingRequired =
      (leadDashboardData.leadData as any)?.tele_calling_required === "yes";

    return Object.entries(leadDashboardData.statusMap).map(([key, value]) => {
      let label = stageLabels[key] || key;

      // For Telecalling stage, dynamically show label based on tele_calling_required
      if (key === "Telecalling & Sales") {
        label = telecallingRequired
          ? "Telecalling & Sales Engagement"
          : "Sales Engagement";
      }

      if(key ==="Sales Engagement") {
        label = "SalesExecutive Engagement";
      }

      return {
        stage: key,
        label,
        status: value as string,
        isUserAction: userActionSteps.includes(key),
      };
    });
  }, [leadDashboardData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Track your lead workflow status
          </p>
        </div>

        {/* Current Status */}
        {leadDashboardData?.leadData && (
          <Card>
            <CardHeader>
              <CardTitle>Current Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-lg px-4 py-2">
                  {leadDashboardData?.leadData?.status}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  Client ID: {leadDashboardData?.leadData?.client_unique_id}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Workflow Stages */}
        <Card>
          <CardHeader>
            <CardTitle>Workflow Stages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {statusItems.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No workflow data available
                </p>
              ) : (
                statusItems.map((item, index) => {
                  const isCompleted = item.status === "Completed";
                  const isInProgress = item.status === "In-progress";
                  
                  return (
                    <div
                      key={item.stage}
                      className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                        isCompleted
                          ? "bg-emerald-50 border-emerald-200"
                          : isInProgress
                          ? "bg-primary/5 border-primary/20"
                          : "bg-card hover:bg-muted/50"
                      }`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                          isCompleted 
                            ? "bg-success/10 text-success" 
                            : isInProgress 
                            ? "bg-primary/10 text-primary" 
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : isInProgress ? (
                            <Clock className="h-5 w-5" />
                          ) : (
                            <div className="w-2 h-2 rounded-full bg-current" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-foreground">{item.label}</h3>
                            {item.isUserAction && (
                              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                Your Action
                              </Badge>
                            )}
                            {/* {!item.isUserAction && (
                              <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-muted-foreground/20">
                                Handled by others
                              </Badge>
                            )} */}
                          </div>
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <Badge
                          variant={isCompleted ? "default" : isInProgress ? "secondary" : "outline"}
                          className={
                            isCompleted
                              ? "bg-success text-success-foreground"
                              : isInProgress
                              ? "bg-primary text-primary-foreground"
                              : ""
                          }
                        >
                          {item.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

