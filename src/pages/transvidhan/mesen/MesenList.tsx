import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus, Eye, Edit, Loader2, Upload } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { listMesenCollection } from "@/redux/Action/action";
import type { MesenListParams } from "@/services/types/mesen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { DataTablePagination } from "@/components/DataTablePagination";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export default function MesenList() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { list, listLoading, error, pagination } = useSelector((state: RootState) => state.mesen);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 400);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    const params: MesenListParams = {
      page_no: currentPage,
      per_page: perPage,
      ...(debouncedSearch.trim() && { search: debouncedSearch.trim() }),
    };
    dispatch(listMesenCollection(params));
  }, [dispatch, currentPage, perPage, debouncedSearch]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const idOf = (row: any) => row?.id ?? row?._id;

  return (
    <div className="min-h-screen p-3 sm:p-4 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/transvidhan" className="text-xs sm:text-sm">TransVidhan</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-xs sm:text-sm">Cell</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-3 sm:gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">Cell Collection</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Mesenchymal cell therapy records
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Link to="/transvidhan/mesen/bulk-upload" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto text-sm">
                <Upload className="h-4 w-4 mr-2" />
                Bulk Upload
              </Button>
            </Link>
            <Link to="/transvidhan/mesen/create" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto text-sm">
                <Plus className="h-4 w-4 mr-2" />
                Create
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by patient name, hospital..."
                value={searchQuery}
                onChange={handleSearch}
                className="pl-9 h-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive/50">
          <CardContent className="p-4">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {listLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : list.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No records found. Create one to get started.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left p-3 text-xs font-medium text-muted-foreground">Patient</th>
                      <th className="text-left p-3 text-xs font-medium text-muted-foreground">Contact</th>
                      <th className="text-left p-3 text-xs font-medium text-muted-foreground">Cell Condition</th>
                      <th className="text-left p-3 text-xs font-medium text-muted-foreground">Cost</th>
                      <th className="text-left p-3 text-xs font-medium text-muted-foreground">Payment</th>
                      <th className="text-right p-3 text-xs font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((row) => (
                      <tr key={idOf(row)} className="border-b hover:bg-muted/30">
                        <td className="p-3 text-sm">{(row as any).patient_name ?? (row as any).recipient_name ?? "—"}</td>
                        <td className="p-3 text-sm">{(row as any).contact_number ?? (row as any).recipient_contact ?? "—"}</td>
                        <td className="p-3 text-sm">{(row as any).cell_condition ?? "—"}</td>
                        <td className="p-3 text-sm">{row.cost != null ? `₹${Number(row.cost).toLocaleString()}` : "—"}</td>
                        <td className="p-3 text-sm">{row.mode_of_payment ?? "—"}</td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8"
                              onClick={() => navigate(`/transvidhan/mesen/view/${idOf(row)}`)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8"
                              onClick={() => navigate(`/transvidhan/mesen/edit/${idOf(row)}`)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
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
                  onPerPageChange={(perPage) => { setPerPage(perPage); setCurrentPage(1); }}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
