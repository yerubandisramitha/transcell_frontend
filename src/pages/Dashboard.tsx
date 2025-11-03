import { Users, DollarSign, Phone, PhoneOff, PhoneIncoming, FileText, Clock, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const statsCards = [
  {
    title: "Total Leads",
    value: "1,284",
    icon: Users,
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  {
    title: "Total Amount",
    value: "₹42.5L",
    icon: DollarSign,
    color: "text-success",
    bgColor: "bg-success/10",
  },
];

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

const sampleStats = [
  {
    title: "Samples Collected",
    value: "186",
    icon: FileText,
    color: "text-primary",
    bgColor: "bg-primary/5",
    progress: 100,
  },
  {
    title: "Processing",
    value: "42",
    icon: Clock,
    color: "text-warning",
    bgColor: "bg-warning/5",
    progress: 23,
  },
  {
    title: "Reports Completed",
    value: "144",
    icon: CheckCircle2,
    color: "text-success",
    bgColor: "bg-success/5",
    progress: 77,
  },
];

export default function Dashboard() {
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
                className="group hover:shadow-xl hover:scale-[1.02] transition-all duration-300 border-muted/50 overflow-hidden relative"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardContent className="p-4 sm:p-6 relative">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground uppercase tracking-wide">
                        {stat.title}
                      </p>
                      <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`${stat.bgColor} p-3 sm:p-4 rounded-2xl shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className={`h-6 w-6 sm:h-7 sm:w-7 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Telecalling Summary */}
        <Card className="border-muted/50 hover:shadow-lg transition-all duration-300">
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
        </Card>

        {/* Sample Summary */}
        <Card className="border-muted/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="p-4 sm:p-6 border-b bg-gradient-to-r from-secondary/5 to-transparent">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg lg:text-xl">
              <div className="p-2 rounded-lg bg-secondary/10">
                <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-secondary" />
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
        </Card>
      </div>
    </div>
  );
}
