import { useEffect, useMemo } from "react";
import { Users, DollarSign, Phone, PhoneOff, PhoneIncoming, FileText, Clock, CheckCircle2, CreditCard, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDispatch, useSelector } from "react-redux";
import { getDashboardData, getPregenCountSummary } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { toast } from "sonner";
import LeadDashboard from "./LeadDashboard";
import PregenDashboard from "./pregen/PregenDashboard";

// Helper function to format currency
const formatCurrency = (amount: number): string => {
  // if (amount >= 10000000) {
  //   return `₹${(amount / 10000000).toFixed(1)}Cr`;
  // } else if (amount >= 100000) {
  //   return `₹${(amount / 100000).toFixed(1)}L`;
  // } else if (amount >= 1000) {
  //   return `₹${(amount / 1000).toFixed(1)}K`;
  // }
  return `₹${amount.toLocaleString()}`;
};

// Helper function to format number with commas
const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

const telecallingStats = [
  {
    title: "Total Calls Sent",
    value: "856",
    icon: Phone,
    color: "text-primary",
    bgColor: "bg-primary/5",
    progress: 100,
  },
  {
    title: "Interested",
    value: "428",
    icon: PhoneIncoming,
    color: "text-success",
    bgColor: "bg-success/5",
    progress: 50,
  },
  {
    title: "Not Interested",
    value: "312",
    icon: PhoneOff,
    color: "text-destructive",
    bgColor: "bg-destructive/5",
    progress: 36,
  },
];

export default function Dashboard() {
  const dispatch = useDispatch<AppDispatch>();
  const dashboardData = useSelector((state: RootState) => state.dashboard.data);
  const isLoading = useSelector((state: RootState) => state.dashboard.loading);
  const error = useSelector((state: RootState) => state.dashboard.error);
  
  const pregenCountSummaryData = useSelector((state: RootState) => state.pregenCountSummary.data);
  const isPregenCountLoading = useSelector((state: RootState) => state.pregenCountSummary.loading);
  const pregenCountError = useSelector((state: RootState) => state.pregenCountSummary.error);

  // Get user role to determine which dashboard to show
  const userRole = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser?.role;
      }
      return null;
    } catch (error) {
      console.error("Failed to parse user from storage:", error);
      return null;
    }
  }, []);

  const isAdmin = useMemo(() => userRole === "ADMIN", [userRole]);
  const isPregenTechnical = useMemo(() => userRole === "PREGEN_TECHNICAL", [userRole]);
  const showPregenData = useMemo(() => isAdmin || isPregenTechnical, [isAdmin, isPregenTechnical]);

  // Show LeadDashboard for SCELLCARE_LEAD role
  if (userRole === "SCELLCARE_LEAD") {
    return <LeadDashboard />;
  }

  // Show PregenDashboard for PREGEN role
  if (userRole === "PREGEN") {
    return <PregenDashboard />;
  }

  useEffect(() => {
    dispatch(getDashboardData()).catch(() => {
      // Error handled via toast
    });
    if (isAdmin || isPregenTechnical) {
      dispatch(getPregenCountSummary()).catch(() => {
        // Error handled via toast
      });
    }
  }, [dispatch, isAdmin, isPregenTechnical]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (pregenCountError) {
      toast.error(pregenCountError);
    }
  }, [pregenCountError]);

  // Map API data to statsCards
  const statsCards = useMemo(() => {
    const cards = [];
    
    // Always show Total Leads
    if (!isPregenTechnical) {
    cards.push({
      title: "Total Leads",
      value: dashboardData ? formatNumber(dashboardData.totalLeads) : "0",
      icon: Users,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20",
      borderColor: "border-blue-200/50 dark:border-blue-800/50",
      iconBg: "bg-blue-500/20",
    });
  }

    // Show Total Pregen Clients only for admin or pregen_technical
    if (showPregenData) {
      cards.push({
        title: "Total Pregen Clients",
        value: pregenCountSummaryData ? formatNumber(pregenCountSummaryData.total) : "0",
        icon: Users,
        color: "text-purple-600 dark:text-purple-400",
        bgColor: "from-purple-50 to-purple-100/50 dark:from-purple-950/30 dark:to-purple-900/20",
        borderColor: "border-purple-200/50 dark:border-purple-800/50",
        iconBg: "bg-purple-500/20",
      });
    }

    // Show Total Transvidan Cases only for admin
    if (isAdmin) {
      cards.push({
        title: "Total Transvidan Cases",
        value: dashboardData ? formatNumber(dashboardData.totalTransvidanRecords || 0) : "0",
        icon: Users,
        color: "text-indigo-600 dark:text-indigo-400",
        bgColor: "from-indigo-50 to-indigo-100/50 dark:from-indigo-950/30 dark:to-indigo-900/20",
        borderColor: "border-indigo-200/50 dark:border-indigo-800/50",
        iconBg: "bg-indigo-500/20",
      });
    }

    // Always show Total Amount
    cards.push({
      title: "Total Amount",
      value: dashboardData ? formatCurrency(dashboardData.totalPayoutAmount) : "₹0",
      icon: DollarSign,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-emerald-900/20",
      borderColor: "border-emerald-200/50 dark:border-emerald-800/50",
      iconBg: "bg-emerald-500/20",
    });

    return cards;
  }, [dashboardData, pregenCountSummaryData, showPregenData, isAdmin]);

  // Map API data to sampleStats
  const sampleStats = useMemo(() => {
    if (!dashboardData) {
      return [
        {
          title: "Samples Collected",
          value: "0",
          icon: FileText,
          color: "text-cyan-600 dark:text-cyan-400",
          textColor: "text-cyan-700 dark:text-cyan-300",
          valueColor: "text-cyan-900 dark:text-cyan-100",
          bgColor: "from-cyan-50 to-cyan-100/50 dark:from-cyan-950/30 dark:to-cyan-900/20",
          borderColor: "border-cyan-200/50 dark:border-cyan-800/50",
          iconBg: "bg-cyan-500/20",
          progress: 0,
        },
        {
          title: "Processing",
          value: "0",
          icon: Clock,
          color: "text-orange-600 dark:text-orange-400",
          textColor: "text-orange-700 dark:text-orange-300",
          valueColor: "text-orange-900 dark:text-orange-100",
          bgColor: "from-orange-50 to-orange-100/50 dark:from-orange-950/30 dark:to-orange-900/20",
          borderColor: "border-orange-200/50 dark:border-orange-800/50",
          iconBg: "bg-orange-500/20",
          progress: 0,
        },
        {
          title: "Reports Completed",
          value: "0",
          icon: CheckCircle2,
          color: "text-green-600 dark:text-green-400",
          textColor: "text-green-700 dark:text-green-300",
          valueColor: "text-green-900 dark:text-green-100",
          bgColor: "from-green-50 to-green-100/50 dark:from-green-950/30 dark:to-green-900/20",
          borderColor: "border-green-200/50 dark:border-green-800/50",
          iconBg: "bg-green-500/20",
          progress: 0,
        },
      ];
    }

    const samplesCollected = dashboardData.totalSampleCollectionRecords;
    const processing = dashboardData.totalTechnicalProcessingRecords;
    const reportsCompleted = dashboardData.totalReportGeneratedRecords;
    const total = samplesCollected || 1; // Avoid division by zero

    return [
      {
        title: "Samples Collected",
        value: formatNumber(samplesCollected),
        icon: FileText,
        color: "text-cyan-600 dark:text-cyan-400",
        textColor: "text-cyan-700 dark:text-cyan-300",
        valueColor: "text-cyan-900 dark:text-cyan-100",
        bgColor: "from-cyan-50 to-cyan-100/50 dark:from-cyan-950/30 dark:to-cyan-900/20",
        borderColor: "border-cyan-200/50 dark:border-cyan-800/50",
        iconBg: "bg-cyan-500/20",
        progress: 100,
      },
      {
        title: "Processing",
        value: formatNumber(processing),
        icon: Clock,
        color: "text-orange-600 dark:text-orange-400",
        textColor: "text-orange-700 dark:text-orange-300",
        valueColor: "text-orange-900 dark:text-orange-100",
        bgColor: "from-orange-50 to-orange-100/50 dark:from-orange-950/30 dark:to-orange-900/20",
        borderColor: "border-orange-200/50 dark:border-orange-800/50",
        iconBg: "bg-orange-500/20",
        progress: total > 0 ? Math.round((processing / total) * 100) : 0,
      },
      {
        title: "Reports Completed",
        value: formatNumber(reportsCompleted),
        icon: CheckCircle2,
        color: "text-green-600 dark:text-green-400",
        textColor: "text-green-700 dark:text-green-300",
        valueColor: "text-green-900 dark:text-green-100",
        bgColor: "from-green-50 to-green-100/50 dark:from-green-950/30 dark:to-green-900/20",
        borderColor: "border-green-200/50 dark:border-green-800/50",
        iconBg: "bg-green-500/20",
        progress: total > 0 ? Math.round((reportsCompleted / total) * 100) : 0,
      },
    ];
  }, [dashboardData]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Welcome back! Here's your business overview
          </p>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card 
                key={stat.title} 
                className={`group hover:shadow-xl hover:scale-[1.02] transition-all duration-300 border ${stat.borderColor || 'border-muted/50'} overflow-hidden relative bg-gradient-to-br ${stat.bgColor || 'from-background to-muted/20'}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <CardContent className="p-4 sm:p-6 relative">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        {stat.title}
                      </p>
                      <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`${stat.iconBg || 'bg-primary/10'} p-3 sm:p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className={`h-6 w-6 sm:h-7 sm:w-7 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Telecalling Summary */}
        {/* <Card className="border-muted/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="p-4 sm:p-6 border-b bg-gradient-to-r from-primary/5 to-transparent">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg lg:text-xl">
              <div className="p-2 rounded-lg bg-primary/10">
                <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              </div>
              Telecalling Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-4 sm:p-6">
            {telecallingStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div 
                  key={stat.title} 
                  className={`group space-y-2 p-4 sm:p-5 rounded-xl ${stat.bgColor} hover:shadow-md hover:scale-[1.02] transition-all duration-300`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-foreground">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </CardContent>
        </Card> */}

        {/* Sample Summary */}
        {!isPregenTechnical && (
        <Card className="border-muted/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="p-4 sm:p-6 border-b bg-gradient-to-r from-cyan-500/10 via-orange-500/10 to-green-500/10">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg lg:text-xl">
              <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500/20 to-green-500/20">
                <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-600 dark:text-cyan-400" />
              </div>
              Sample Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-4 sm:p-6">
            {sampleStats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div 
                  key={stat.title} 
                  className={`group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br ${stat.bgColor} border ${stat.borderColor} hover:shadow-lg hover:scale-[1.02] transition-all duration-300`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <p className={`text-xs sm:text-sm font-semibold uppercase tracking-wide ${stat.textColor || 'text-muted-foreground'}`}>
                      {stat.title}
                    </p>
                    <div className={`p-2 rounded-lg ${stat.iconBg}`}>
                      <Icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                  <p className={`text-3xl sm:text-4xl font-bold ${stat.valueColor || 'text-foreground'}`}>
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </CardContent>
        </Card>
        )}
        {/* Pregen Count Summary - Only for Admin or Pregen Technical */}
        {showPregenData && (
          <Card className="border-muted/50 hover:shadow-lg transition-all duration-300">
            <CardHeader className="p-4 sm:p-6 border-b bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-transparent">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg lg:text-xl">
                <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-indigo-500/20">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-purple-400" />
                </div>
                Pregen Count Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-4">
              {pregenCountSummaryData ? (
                <>
                  {/* First Row - 3 Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    <div className="group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20 border border-blue-200/50 dark:border-blue-800/50 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <p className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                          Total
                        </p>
                        <div className="p-2 rounded-lg bg-blue-500/20">
                          <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-blue-900 dark:text-blue-100">
                        {formatNumber(pregenCountSummaryData.total)}
                      </p>
                    </div>
                    <div className="group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/30 dark:to-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <p className="text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                          Payment Pending
                        </p>
                        <div className="p-2 rounded-lg bg-amber-500/20">
                          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-amber-900 dark:text-amber-100">
                        {formatNumber(pregenCountSummaryData.paymentPending)}
                      </p>
                    </div>
                    <div className="group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-emerald-900/20 border border-emerald-200/50 dark:border-emerald-800/50 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wide">
                          Payment Completed
                        </p>
                        <div className="p-2 rounded-lg bg-emerald-500/20">
                          <CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-emerald-900 dark:text-emerald-100">
                        {formatNumber(pregenCountSummaryData.paymentCompleted)}
                      </p>
                    </div>
                  </div>
                  
                  {/* Second Row - 2 Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div className="group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-950/30 dark:to-indigo-900/20 border border-indigo-200/50 dark:border-indigo-800/50 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <p className="text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">
                          Report Generated
                        </p>
                        <div className="p-2 rounded-lg bg-indigo-500/20">
                          <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-indigo-900 dark:text-indigo-100">
                        {formatNumber(pregenCountSummaryData.reportGenerated)}
                      </p>
                    </div>
                    <div className="group space-y-3 p-5 sm:p-6 rounded-xl bg-gradient-to-br from-teal-50 to-teal-100/50 dark:from-teal-950/30 dark:to-teal-900/20 border border-teal-200/50 dark:border-teal-800/50 hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <p className="text-xs sm:text-sm font-semibold text-teal-700 dark:text-teal-300 uppercase tracking-wide">
                          Completed
                        </p>
                        <div className="p-2 rounded-lg bg-teal-500/20">
                          <CheckCircle2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                        </div>
                      </div>
                      <p className="text-3xl sm:text-4xl font-bold text-teal-900 dark:text-teal-100">
                        {formatNumber(pregenCountSummaryData.completed)}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-sm text-muted-foreground">
                    {isPregenCountLoading ? "Loading..." : "No data available"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
