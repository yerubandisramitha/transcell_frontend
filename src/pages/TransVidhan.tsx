import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, User } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { listTransvidanCases } from "@/redux/Action/action";
import type { TransvidanListParams } from "@/services/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

const getStageColor = (stage: string) => {
  const colors: Record<string, string> = {
    "patient-enrollment": "bg-primary/10 text-primary border-primary/20",
    "donor-selection": "bg-secondary/10 text-secondary border-secondary/20",
    "work-orders": "bg-warning/10 text-warning border-warning/20",
    "sample-tracking": "bg-info/10 text-info border-info/20",
    "sample-processing": "bg-purple-500/10 text-purple-500 border-purple-500/20",
    "product-shipment": "bg-success/10 text-success border-success/20",
    "completed": "bg-success text-success-foreground border-success",
  };
  return colors[stage] || "bg-muted/10 text-muted-foreground border-muted/20";
};

export default function TransVidhan() {
  const dispatch = useDispatch<AppDispatch>();
  const { list, listLoading, error, pagination } = useSelector(
    (state: RootState) => state.transvidan
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const params: TransvidanListParams = {
      page_no: currentPage,
      per_page: 10,
      ...(searchQuery && { search: searchQuery }),
    };
    dispatch(listTransvidanCases(params));
  }, [dispatch, currentPage, searchQuery]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>TransVidhan - HSCT Personalization</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">TransVidhan</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            B2B HSCT Personalization & Cell Therapy Management
          </p>
        </div>
        <Link to="/transvidhan/patient-enrollment">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Create New Case
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="border-primary/20 hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Patients</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {pagination?.total || list.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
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
              placeholder="Search by patient name, ID, email, or phone..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Cases Table */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Cases</h2>
        <Card>
          <CardContent className="p-0">
            {listLoading && list.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                Loading cases...
              </div>
            ) : list.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No cases found
              </div>
            ) : (
              <div className="rounded-md overflow-x-hidden">
                <table className="w-full">
                  <thead className="bg-primary/10">
                    <tr className="border-b">
                      <th className="text-left p-4 font-semibold text-sm">Name</th>
                      <th className="text-left p-4 font-semibold text-sm">Age</th>
                      <th className="text-left p-4 font-semibold text-sm">Gender</th>
                      <th className="text-left p-4 font-semibold text-sm">Email</th>
                      <th className="text-left p-4 font-semibold text-sm">Contact</th>
                      <th className="text-left p-4 font-semibold text-sm">Hospital</th>
                      <th className="text-left p-4 font-semibold text-sm">Status</th>
                      <th className="text-left p-4 font-semibold text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((case_) => (
                      <tr key={case_.id} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="p-4">
                          <div className="font-medium">
                            {case_.first_name} {case_.last_name}
                          </div>
                          <div className="text-xs text-muted-foreground">ID: {case_.id}</div>
                        </td>
                        <td className="p-4 text-sm">{case_.age !== undefined && case_.age !== null ? case_.age : "-"}</td>
                        <td className="p-4 text-sm">{case_.gender || "-"}</td>
                        <td className="p-4 text-sm">{case_.email}</td>
                        <td className="p-4 text-sm">{case_.mobile_number}</td>
                        <td className="p-4 text-sm">
                          {case_.hospital_details?.name || "-"}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium border ${getStageColor(
                            case_.status || "patient-enrollment"
                          )}`}>
                            {case_.status || "pending"}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <Link to={`/transvidhan/patient-view/${case_.id}`}>
                              <Button variant="outline" size="sm">
                                View
                              </Button>
                            </Link>
                            <Link to={`/transvidhan/patient-edit/${case_.id}`}>
                              <Button variant="outline" size="sm">
                                Edit
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={!pagination.hasPrevPage || listLoading}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => p + 1)}
            disabled={!pagination.hasNextPage || listLoading}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
