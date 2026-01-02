import { useState, useEffect } from "react";
import { Search, Plus, Eye, Edit, Loader2, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Inventory } from "@/services/types";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listInventory } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { DataTablePagination } from "@/components/DataTablePagination";

export default function Inventory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const dispatch = useDispatch<AppDispatch>();
  const inventory = useSelector((state: RootState) => state.inventory?.list) as Inventory[] || [];
  const loading = useSelector((state: RootState) => state.inventory?.loading || false);
  const error = useSelector((state: RootState) => state.inventory?.error);
  const pagination = useSelector((state: RootState) => state.inventory?.pagination);
  const { toast } = useToast();

  // Get user role
  const { user: reduxUser } = useSelector((state: RootState) => state.auth);
  const user = reduxUser || (() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  })();

  const userRole = (() => {
    if (!user) return "";
    if (typeof user.role === 'string') return user.role;
    return (user.role as any).code || "";
  })();

  const isAdmin = userRole === "ADMIN" || userRole === "MASTER";

  // Fetch via Redux
  useEffect(() => {
    const params: any = {
      page_no: currentPage,
      per_page: perPage,
      is_active: true,
    };
    if (searchQuery) params.search = searchQuery;
    dispatch(listInventory(params) as any);
  }, [dispatch, currentPage, perPage, searchQuery]);

  useEffect(() => {
    if (error) {
      toast({ title: "Error", description: error, variant: "destructive" });
    }
  }, [error, toast]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1); // Reset to first page on search
  };

  const onPageChange = (page: number) => {
    setCurrentPage(page);
  };

  const onPerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1); // Reset to first page when changing per page
  };

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt; <span className="text-foreground font-medium">Inventory</span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Inventory</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Manage inventory items and feedback</p>
        </div>
        {!isAdmin && (
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/settings/inventory/create">
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, email, mobile, role..."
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
      ) : inventory.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No inventory items found</h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search criteria" : "Get started by adding your first inventory item"}
            </p>
            {!isAdmin && (
              <Link to="/settings/inventory/create">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Table */}
          <div className="rounded-md border">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Name</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Mobile</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Email</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Role</th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item.id} className="border-t hover:bg-muted/25 transition-colors">
                      <td className="p-4 align-middle">
                        <div className="font-medium">{item.name}</div>
                      </td>
                      <td className="p-4 align-middle">{item.mobile}</td>
                      <td className="p-4 align-middle">{item.email}</td>
                      <td className="p-4 align-middle">
                        <Badge variant="secondary">{item.role}</Badge>
                      </td>
                      <td className="p-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={`/settings/inventory/view/${item.id}`}>
                            <Button variant="ghost" size="icon">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {!isAdmin && (
                            <Link to={`/settings/inventory/edit/${item.id}`}>
                              <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination && (
            <DataTablePagination
              pagination={pagination}
              onPageChange={onPageChange}
              onPerPageChange={onPerPageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
