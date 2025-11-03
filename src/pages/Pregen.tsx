import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, User, Calendar, CheckCircle2, Clock, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

const mockClients = [
  {
    id: 1,
    name: "Arjun Mehta",
    enrollmentDate: "2025-01-15",
    status: "Payment Pending",
    stage: "payment",
    phone: "+91 98765 00001",
  },
  {
    id: 2,
    name: "Kavya Iyer",
    enrollmentDate: "2025-01-14",
    status: "Health Check",
    stage: "health-check",
    phone: "+91 98765 00002",
  },
  {
    id: 3,
    name: "Rohan Desai",
    enrollmentDate: "2025-01-13",
    status: "Medical History",
    stage: "detailed-medical-history",
    phone: "+91 98765 00003",
  },
  {
    id: 4,
    name: "Priya Nair",
    enrollmentDate: "2025-01-12",
    status: "Sample Collection",
    stage: "sample-collection",
    phone: "+91 98765 00004",
  },
  {
    id: 5,
    name: "Vikram Singh",
    enrollmentDate: "2025-01-10",
    status: "Report Ready",
    stage: "report",
    phone: "+91 98765 00005",
  },
];

const getStageColor = (stage: string) => {
  const colors: Record<string, string> = {
    payment: "bg-warning/10 text-warning border-warning/20",
    "health-check": "bg-primary/10 text-primary border-primary/20",
    consent: "bg-secondary/10 text-secondary border-secondary/20",
    "sample-collection": "bg-info/10 text-info border-info/20",
    omics: "bg-purple-500/10 text-purple-500 border-purple-500/20",
    report: "bg-success/10 text-success border-success/20",
  };
  return colors[stage] || "bg-muted/10 text-muted-foreground border-muted/20";
};

export default function Pregen() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredClients = mockClients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.phone.includes(searchQuery)
  );

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>Pregen / TransGENID</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Pregen / TransGENID</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Genetic Counseling & Predictive Health Workflow
          </p>
        </div>
        <Link to="/pregen/enrollment">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Client Enrollment
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Clients</p>
                <p className="text-2xl font-bold text-foreground mt-1">24</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-foreground mt-1">8</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-info/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold text-foreground mt-1">11</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-info/10 flex items-center justify-center">
                <Calendar className="h-6 w-6 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-success/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-foreground mt-1">5</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by client name or phone number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Client List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Client List</h2>
        <div className="rounded-md border">
          <div className="rounded-md overflow-hidden relative w-full">
            <table className="w-full caption-bottom text-sm">
              <thead className="bg-primary/10 border-b">
                <tr className="border-b transition-colors hover:bg-muted/50">
                  <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">Client</th>
                  <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">Contact</th>
                  <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">Enrollment Date</th>
                  <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">Status</th>
                  <th className="h-12 px-6 py-4 text-right text-sm font-semibold text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-4 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">{client.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 align-middle">
                      <div className="text-sm text-muted-foreground">{client.phone}</div>
                    </td>
                    <td className="p-4 align-middle">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        {new Date(client.enrollmentDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="p-4 align-middle">
                      <Badge className={getStageColor(client.stage)}>{client.status}</Badge>
                    </td>
                    <td className="p-4 text-right align-middle">
                      <div className="flex justify-end gap-2">
                        <Link to={`/pregen/${client.stage}`}>
                          <Button variant="outline" size="sm" className="h-8 gap-2">
                            <Eye className="h-4 w-4" />
                            <span className="hidden sm:inline">View</span>
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
