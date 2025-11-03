import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, User, Calendar, CheckCircle2, Clock, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { completedCase, activeCases } from "@/data/transvidhanMockData";

const timelineStages = [
  {
    id: 1,
    title: "Patient Enrollment",
    date: "2025-01-10",
    status: "completed",
    link: "/transvidhan/patient-enrollment",
  },
  {
    id: 2,
    title: "Donor Selection",
    date: "2025-01-11",
    status: "completed",
    link: "/transvidhan/donor-selection",
  },
  {
    id: 3,
    title: "Work Order & Payment",
    date: "2025-01-12",
    status: "completed",
    link: "/transvidhan/work-orders",
  },
  {
    id: 4,
    title: "Sample Collection & Tracking",
    date: "2025-01-15",
    status: "completed",
    link: "/transvidhan/sample-tracking",
  },
  {
    id: 5,
    title: "Processing",
    date: "2025-01-18",
    status: "in-progress",
    link: "/transvidhan/sample-processing",
  },
  {
    id: 6,
    title: "Product Shipment",
    date: "-",
    status: "pending",
    link: "/transvidhan/product-shipment",
  },
  {
    id: 7,
    title: "1st Follow-up",
    date: "-",
    status: "pending",
    link: "/transvidhan/follow-up-1",
  },
  {
    id: 8,
    title: "2nd Follow-up",
    date: "-",
    status: "pending",
    link: "/transvidhan/follow-up-2",
  },
  {
    id: 9,
    title: "3rd Follow-up",
    date: "-",
    status: "pending",
    link: "/transvidhan/follow-up-3",
  },
];

export default function CaseView() {
  const navigate = useNavigate();
  const { caseId } = useParams();
  
  // Get case data based on ID
  const allCases = [completedCase, ...activeCases];
  const currentCase = allCases.find(c => c.id === parseInt(caseId || '0'));

  // Dynamic timeline stages based on case data
  const timelineStages = [
    {
      id: 1,
      title: "Patient Enrollment",
      date: currentCase?.enrollmentDate || "2025-01-10",
      status: currentCase?.id === 0 ? "completed" : "completed",
      link: "/transvidhan/patient-enrollment",
    },
    {
      id: 2,
      title: "Donor Selection",
      date: currentCase?.id === 0 ? "2024-12-16" : "2025-01-11",
      status: currentCase?.id === 0 ? "completed" : currentCase?.id === 1 ? "in-progress" : "completed",
      link: "/transvidhan/donor-selection",
    },
    {
      id: 3,
      title: "Work Order & Payment",
      date: currentCase?.id === 0 ? "2024-12-20" : "2025-01-12",
      status: currentCase?.id === 0 ? "completed" : currentCase?.stage === "work-orders" ? "in-progress" : "completed",
      link: "/transvidhan/work-orders",
    },
    {
      id: 4,
      title: "Sample Collection & Tracking",
      date: currentCase?.id === 0 ? "2024-12-22" : "2025-01-15",
      status: currentCase?.id === 0 ? "completed" : currentCase?.stage === "sample-tracking" ? "in-progress" : currentCase?.stage === "sample-processing" || currentCase?.stage === "product-shipment" ? "completed" : "pending",
      link: "/transvidhan/sample-tracking",
    },
    {
      id: 5,
      title: "Processing",
      date: currentCase?.id === 0 ? "2024-12-27" : currentCase?.stage === "sample-processing" ? "2025-01-18" : "-",
      status: currentCase?.id === 0 ? "completed" : currentCase?.stage === "sample-processing" ? "in-progress" : currentCase?.stage === "product-shipment" ? "completed" : "pending",
      link: "/transvidhan/sample-processing",
    },
    {
      id: 6,
      title: "Product Shipment",
      date: currentCase?.id === 0 ? "2024-12-28" : "-",
      status: currentCase?.id === 0 ? "completed" : currentCase?.stage === "product-shipment" ? "in-progress" : "pending",
      link: "/transvidhan/product-shipment",
    },
    {
      id: 7,
      title: "1st Follow-up",
      date: currentCase?.id === 0 ? "2025-01-05" : "-",
      status: currentCase?.id === 0 ? "completed" : "pending",
      link: "/transvidhan/follow-up-1",
    },
    {
      id: 8,
      title: "2nd Follow-up",
      date: currentCase?.id === 0 ? "2025-01-12" : "-",
      status: currentCase?.id === 0 ? "completed" : "pending",
      link: "/transvidhan/follow-up-2",
    },
    {
      id: 9,
      title: "3rd Follow-up",
      date: currentCase?.id === 0 ? "2025-01-19" : "-",
      status: currentCase?.id === 0 ? "completed" : "pending",
      link: "/transvidhan/follow-up-3",
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-success/10 text-success border-success/20">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "in-progress":
        return <Badge className="bg-warning/10 text-warning border-warning/20">In Progress</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Case View</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/transvidhan")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Case Timeline</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Case ID: {currentCase?.patientId} - {currentCase?.patientName}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Patient Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Patient Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Patient Name</p>
                  <p className="font-semibold">{currentCase?.patientName}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-secondary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Enrollment Date</p>
                  <p className="font-semibold">{currentCase?.enrollmentDate}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Case Progress</p>
                <Progress value={currentCase?.id === 0 ? 100 : 55} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">{currentCase?.id === 0 ? "100" : "55"}% Complete</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Case Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {timelineStages.map((stage, index) => {
              const isCompleted = stage.status === "completed";
              const isInProgress = stage.status === "in-progress";
              
              return (
                <Card
                  key={stage.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(stage.link, { state: { caseData: currentCase, viewMode: true } })}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="relative">
                          {isCompleted ? (
                            <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                              <CheckCircle2 className="h-5 w-5 text-success" />
                            </div>
                          ) : isInProgress ? (
                            <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                              <Clock className="h-5 w-5 text-warning" />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                              <Circle className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          {index < timelineStages.length - 1 && (
                            <div className="absolute top-10 left-1/2 w-0.5 h-8 bg-border -translate-x-1/2" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground">{stage.title}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{stage.date}</p>
                        </div>
                      </div>
                      {getStatusBadge(stage.status)}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </CardContent>
        </Card>

        <div className="flex justify-center">
          <Button onClick={() => navigate("/transvidhan")}>Back to Dashboard</Button>
        </div>
      </div>
    </div>
  );
}
