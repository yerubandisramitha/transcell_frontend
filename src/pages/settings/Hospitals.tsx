import { useState, useEffect } from "react";
import { Search, Plus, Upload, Eye, Edit, Building2, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Hospital } from "@/services/types";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listHospitals } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { DataTablePagination } from "@/components/DataTablePagination";

export default function Hospitals() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const dispatch = useDispatch<AppDispatch>();
  const hospitals = useSelector((state: RootState) => state.hospital.list) as Hospital[];
  const loading = useSelector((state: RootState) => state.hospital.loading);
  const error = useSelector((state: RootState) => state.hospital.error);
  const pagination = useSelector((state: RootState) => state.hospital.pagination);
  const { toast } = useToast();

  // Fetch hospitals via Redux
  useEffect(() => {
    const params: any = {
      page_no: currentPage,
      per_page: perPage,
      is_active: true,
    };
    if (searchQuery) params.hospital_name = searchQuery;
    // @ts-ignore - thunk typing
    dispatch(listHospitals(params));
  }, [dispatch, currentPage, perPage, searchQuery]);

  // Show any fetch errors
  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1); // Reset to first page on search
  };

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt; <span className="text-foreground font-medium">Hospitals</span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Hospitals</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Manage hospital profiles and comprehensive details</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/settings/hospitals/bulk-upload">
            <Button variant="outline" className="w-full sm:w-auto">
              <Upload className="h-4 w-4 mr-2" />
              Bulk Upload
            </Button>
          </Link>
          <Link to="/settings/hospitals/create">
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Hospital
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by hospital name..."
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : hospitals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hospitals found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search criteria" : "Get started by adding your first hospital"}
            </p>
            <Link to="/settings/hospitals/create">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Hospital
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table View */}
          <Card className="hidden lg:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Hospital Name</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Address</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Departments</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Doctor</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Contact</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {hospitals.map((hospital) => (
                      <tr key={hospital.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">{hospital.hospital_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground max-w-xs truncate">
                          {hospital.hospital_address?.full_address || "Not available"}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="secondary">{hospital.departments || "Not specified"}</Badge>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">{hospital.doctor_name || "Not available"}</td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">{hospital.hospital_primary_phone || "Not available"}</td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <Link to={`/settings/hospitals/view/${hospital.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </Link>
                          <Link to={`/settings/hospitals/edit/${hospital.id}`}>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
            </CardContent>
          </Card>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {hospitals.map((hospital) => (
              <Card key={hospital.id}>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        <div>
                          <h3 className="font-semibold text-foreground">{hospital.hospital_name}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{hospital.hospital_address?.full_address || "Not available"}</p>
                        </div>
                      </div>
                      <Badge variant="secondary">{hospital.departments || "Not specified"}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p><span className="font-medium">Doctor:</span> {hospital.doctor_name || "Not available"}</p>
                      <p><span className="font-medium">Doctor Email:</span> {hospital.doctor_email || "Not available"}</p>
                      <p><span className="font-medium">Hospital Phone:</span> {hospital.hospital_primary_phone || "Not available"}</p>
                      {hospital.hospital_alternate_phone && (
                        <p><span className="font-medium">Alt Phone:</span> {hospital.hospital_alternate_phone}</p>
                      )}
                      <p><span className="font-medium">Doctor Phone:</span> {hospital.doctor_primary_phone || "Not available"}</p>
                      <p><span className="font-medium">Hospital Email:</span> {hospital.hospital_email || "Not available"}</p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Link to={`/settings/hospitals/view/${hospital.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                      <Link to={`/settings/hospitals/edit/${hospital.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {pagination && (
            <Card className="lg:hidden">
              <CardContent className="p-0">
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
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
