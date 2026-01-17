import { useMemo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCcw,
  Download,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTablePagination } from "@/components/DataTablePagination";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { listPregenClients } from "@/redux/Action/action";
import type { PregenClient } from "@/services/types";
import {
  getStageBadgeClass,
  getStageLabel,
  getStagePath,
  getStageStatusLabel,
} from "./pregen/workflowConfig";

export default function Pregen() {
  const dispatch = useDispatch<AppDispatch>();
  const { list, listLoading, error, summary, pagination } = useSelector((state: RootState) => state.pregen);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const isFetching = listLoading;

  // Stage options for filter - using enrollment_step values from database
  const stageOptions = [
    { value: "all", label: "All Stages" },
    { value: "enrollment", label: "Client Enrollment" },
    { value: "payment", label: "Payment Pending" },
    { value: "health-check", label: "Health Check" },
    { value: "detailed-medical-history", label: "Medical History" },
    { value: "sample-collection", label: "Sample Collection" },
    { value: "report", label: "Report Generation" },
    { value: "report-generated", label: "Report Generated" }
  ];

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    const params: any = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedStage !== "all") params.status = selectedStage;
    params.page_no = currentPage;
    params.per_page = perPage;
    dispatch(listPregenClients(Object.keys(params).length > 0 ? params : undefined));
  }, [dispatch, debouncedSearch, selectedStage, currentPage, perPage]);

  // Reset to page 1 when search/stage filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedStage]);

  const clients = list;

  const handleRefresh = () => {
    const params: any = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedStage !== "all") params.status = selectedStage;
    params.page_no = currentPage;
    params.per_page = perPage;
    dispatch(listPregenClients(Object.keys(params).length > 0 ? params : undefined));
  };

  const formatName = (client: PregenClient) =>
    [client.first_name, client.middle_name, client.last_name]
      .filter(Boolean)
      .join(" ");

  const formatDate = (value?: string) => {
    if (!value) return "—";
    try {
      return new Date(value).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return value;
    }
  };

  // Get user role from localStorage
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

  // Check if user is ADMIN
  const isAdmin = userRole === "ADMIN";

  const isPregenTechnician = userRole === "PREGEN_TECHNICAL";

  const isPregenUser = userRole === "PREGEN";
  

  // Get navigation path for a client
  const getClientViewPath = (client: PregenClient) => {
    const stage = client.enrollment_step || "enrollment";
    // For ADMIN users, if status is "Health Check Completed", navigate to health-check page
    if ((isAdmin || isPregenTechnician) && client.status === "Health Check Completed") {
      return getStagePath("health-check", client.id);
    } else if ((isAdmin || isPregenTechnician) && client.status === "Medical History Captured") {
      return getStagePath("detailed-medical-history", client.id);
    } else if (isPregenUser && client.status === "Report Generated") {
      return getStagePath("sample-collection", client.id);
    }

    // For PREGEN users or other cases, use normal flow
    return getStagePath(stage, client.id);
  };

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
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCcw className="h-4 w-4" />
            )}
          </Button>
          {isAdmin && (
          <Link to="/pregen/enrollment">
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              New Client Enrollment
            </Button>
          </Link>
          )}
        </div>
      </div>

      {/* Stats Cards (hide for PREGEN users) */}
      {!isPregenUser && !isPregenTechnician && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="border-primary/20 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {summary?.total || 0}
                  </p>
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
                  <p className="text-sm text-muted-foreground">Payment Pending</p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {summary?.paymentPending || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-success/20 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Report Generated</p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {summary?.reportGenerated || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by client name or phone number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
              {listLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
              )}
            </div>
            
            <div className="w-full lg:w-64">
              <Select value={selectedStage} onValueChange={setSelectedStage}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by stage" />
                </SelectTrigger>
                <SelectContent>
                  {stageOptions.map((stage) => (
                    <SelectItem key={stage.value} value={stage.value}>
                      {stage.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Client List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Client List</h2>
        <div className="rounded-md border">
          <div className="rounded-md overflow-hidden relative w-full">
            {listLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : clients.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No clients found. Start by enrolling a new client.
              </div>
            ) : (
              <table className="w-full caption-bottom text-sm">
                <thead className="bg-primary/10 border-b">
                  <tr className="border-b">
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Client
                    </th>
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Contact
                    </th>
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                     Payment Package Type
                    </th>
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Amount
                    </th>
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Enrollment Date
                    </th>
                    <th className="h-12 px-6 py-4 text-left text-sm font-semibold text-foreground">
                      Status
                    </th>
                    <th className="h-12 px-6 py-4 text-right text-sm font-semibold text-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {clients.map((client) => {
                    const stage = client.enrollment_step || "enrollment";
                    return (
                      <tr
                        key={client.id}
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <User className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {formatName(client)}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                #{client.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <div className="text-sm text-muted-foreground flex flex-col gap-1">
                            <span>{client.mobile_number || "—"}</span>
                            <span>{client.email}</span>
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <div className="text-sm">
                            {client.payment_package_type || "—"}
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <div className="text-sm">
                            {typeof client.payment_amount === "number"
                              ? `₹${client.payment_amount.toLocaleString()}`
                              : "—"}
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {formatDate(client.createdAt)}
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <Badge className={getStageBadgeClass(stage)}>
                            {getStageStatusLabel(stage)}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            Current step: {getStageLabel(stage)}
                          </p>
                        </td>
                        <td className="p-4 text-right align-middle">
                          <div className="flex justify-end gap-2">
                            {client.status === "Report Generated" && client.final_report_url && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-2"
                                onClick={() => window.open(client.final_report_url, "_blank")}
                              >
                                <FileText className="h-4 w-4" />
                                <span className="hidden sm:inline">Report</span>
                              </Button>
                            )}
                            <Link to={getClientViewPath(client)}>
                              <Button variant="outline" size="sm" className="h-8 gap-2">
                                <Eye className="h-4 w-4" />
                                <span className="hidden sm:inline">View</span>
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          {pagination && (
            <DataTablePagination
              pagination={{
                page_no: pagination.page,
                per_page: pagination.limit,
                total_rows: pagination.total,
                total_pages: pagination.totalPages,
              }}
              onPageChange={(page) => setCurrentPage(page)}
              onPerPageChange={(newPerPage) => {
                setPerPage(newPerPage);
                setCurrentPage(1);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
