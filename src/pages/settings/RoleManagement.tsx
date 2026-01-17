import { useState, useEffect, useMemo, useRef } from "react";
import { Search, Edit, Loader2, Users2, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTablePagination, type PaginationInfo } from "@/components/DataTablePagination";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listRoles, listUsers } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import type { Role, UserListItem } from "@/redux/Reducer/initialReducerState";

export default function RoleManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [activeTab, setActiveTab] = useState("roles");
  const [rolesPage, setRolesPage] = useState(1);
  const [rolesPerPage, setRolesPerPage] = useState(10);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPerPage, setUsersPerPage] = useState(10);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const roles = useSelector((state: RootState) => state.role.list) as Role[];
  const rolesLoading = useSelector((state: RootState) => state.role.loading);
  const rolesError = useSelector((state: RootState) => state.role.error);
  const rolesPagination = useSelector((state: RootState) => state.role.pagination);
  const users = useSelector((state: RootState) => state.user.list) as UserListItem[];
  const usersLoading = useSelector((state: RootState) => state.user.loading);
  const usersError = useSelector((state: RootState) => state.user.error);
  const usersPagination = useSelector((state: RootState) => state.user.pagination);
  const { toast } = useToast();

  useEffect(() => {
    dispatch(listRoles({ page_no: rolesPage, per_page: rolesPerPage })).catch(() => {
      // Error handled via toast
    });
  }, [dispatch, rolesPage, rolesPerPage]);

  // Debounce user search query
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedUserSearch(userSearchQuery);
    }, 500);
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [userSearchQuery]);

  useEffect(() => {
    if (activeTab === "users") {
      dispatch(
        listUsers({
          page_no: usersPage,
          per_page: usersPerPage,
          search: debouncedUserSearch || undefined,
        })
      ).catch(() => {
        // Error handled via toast
      });
    }
  }, [dispatch, activeTab, usersPage, usersPerPage, debouncedUserSearch]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setRolesPage(1);
  }, [searchQuery]);

  useEffect(() => {
    setUsersPage(1);
  }, [debouncedUserSearch]);

  useEffect(() => {
    if (rolesError) {
      toast({ title: "Error", description: rolesError, variant: "destructive" });
    }
  }, [rolesError, toast]);

  useEffect(() => {
    if (usersError) {
      toast({ title: "Error", description: usersError, variant: "destructive" });
    }
  }, [usersError, toast]);

  const filteredRoles = roles.filter((role) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      role.name.toLowerCase().includes(query) ||
      role.code.toLowerCase().includes(query) ||
      role.description.toLowerCase().includes(query)
    );
  });

  const formatPermissions = (role: Role): string[] => {
    const permissions: string[] = [];
    role.role_assign_module.forEach((module) => {
      const perms: string[] = [];
      if (module.is_view) perms.push("View");
      if (module.is_edit) perms.push("Edit");
      if (module.is_delete) perms.push("Delete");
      if (perms.length > 0) {
        permissions.push(`${module.module_name} - ${perms.join(", ")}`);
      }
    });
    return permissions;
  };

  const getModuleCount = (role: Role): number => {
    return role.role_assign_module.filter(
      (module) => module.is_view || module.is_edit || module.is_delete
    ).length;
  };

  // Server-side search is handled by API, so we use users directly
  const filteredUsers = users;

  // Convert pagination format for DataTablePagination component
  const rolesPaginationInfo: PaginationInfo | null = useMemo(() => {
    if (!rolesPagination) return null;
    return {
      page_no: rolesPagination.page,
      per_page: rolesPagination.limit,
      total_rows: rolesPagination.total,
      total_pages: rolesPagination.totalPages,
    };
  }, [rolesPagination]);

  const usersPaginationInfo: PaginationInfo | null = useMemo(() => {
    if (!usersPagination) return null;
    return {
      page_no: usersPagination.page,
      per_page: usersPagination.limit,
      total_rows: usersPagination.total,
      total_pages: usersPagination.totalPages,
    };
  }, [usersPagination]);

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt;{" "}
        <span className="text-foreground font-medium">Role Management</span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
              <Users2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Role Management</h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">Manage and view all role assignments and users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="roles" className="flex items-center gap-2">
            <Users2 className="h-4 w-4" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Users
          </TabsTrigger>
        </TabsList>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4 mt-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by role name, code, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Loading State */}
          {rolesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredRoles.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Users2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No roles found</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? "Try adjusting your search criteria" : "No roles available"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">ROLE NAME</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">ROLE PERMISSIONS</th>
                            <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">MODULES ALLOWED</th>
                            <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">USERS USING</th>
                            <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">ACTIONS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRoles.map((role) => {
                            const permissions = formatPermissions(role);
                            const moduleCount = getModuleCount(role);
                            return (
                              <tr key={role.id} className="border-b hover:bg-muted/30 transition-colors">
                                <td className="px-6 py-4">
                                  <div>
                                    <p className="font-medium text-foreground">{role.name}</p>
                                    <p className="text-sm text-muted-foreground mt-1">{role.description}</p>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex flex-col gap-1 max-w-md">
                                    {permissions.length > 0 ? (
                                      permissions.map((perm, idx) => (
                                        <span key={idx} className="text-sm text-muted-foreground">
                                          {perm}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-sm text-muted-foreground">No permissions assigned</span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <Badge variant="outline" className="font-medium">
                                    {moduleCount}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <Badge variant="outline" className="font-medium">
                                    {role.user_count}
                                  </Badge>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center justify-center">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => navigate(`/settings/role-management/edit/${role.id}`)}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <DataTablePagination
                      pagination={rolesPaginationInfo}
                      onPageChange={setRolesPage}
                      onPerPageChange={(perPage) => {
                        setRolesPerPage(perPage);
                        setRolesPage(1);
                      }}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-4">
                {filteredRoles.map((role) => {
                  const permissions = formatPermissions(role);
                  const moduleCount = getModuleCount(role);
                  return (
                    <Card key={role.id}>
                      <CardContent className="p-4 space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-foreground">{role.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{role.description}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => navigate(`/settings/role-management/edit/${role.id}`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="space-y-2">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">ROLE PERMISSIONS</p>
                            <div className="space-y-1">
                              {permissions.length > 0 ? (
                                permissions.map((perm, idx) => (
                                  <p key={idx} className="text-sm text-muted-foreground">
                                    {perm}
                                  </p>
                                ))
                              ) : (
                                <p className="text-sm text-muted-foreground">No permissions assigned</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t">
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1">MODULES ALLOWED</p>
                              <Badge variant="outline" className="font-medium">
                                {moduleCount}
                              </Badge>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1">USERS USING</p>
                              <Badge variant="outline" className="font-medium">
                                {role.user_count}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4 mt-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, username, or role..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Loading State */}
          {usersLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No users found</h3>
                <p className="text-muted-foreground">
                  {debouncedUserSearch ? "Try adjusting your search criteria" : "No users available"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">NAME</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">EMAIL</th>
                            <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">MOBILE</th>
                            {/* <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">USERNAME</th> */}
                            <th className="px-6 py-4 text-center text-sm font-semibold text-foreground">ROLE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((user) => (
                            <tr key={user.id} className="border-b hover:bg-muted/30 transition-colors">
                              <td className="px-6 py-4">
                                <p className="font-medium text-foreground">
                                  {user.first_name} {user.last_name}
                                </p>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm text-muted-foreground">{user.email}</p>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm text-muted-foreground">{user.mobile_number}</p>
                              </td>
                              {/* <td className="px-6 py-4">
                                <p className="text-sm text-muted-foreground">{user.user_name}</p>
                              </td> */}
                              <td className="px-6 py-4 text-center">
                                <Badge variant="outline" className="font-medium">
                                  { user.role?.code || "N/A"}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <DataTablePagination
                      pagination={usersPaginationInfo}
                      onPageChange={setUsersPage}
                      onPerPageChange={(perPage) => {
                        setUsersPerPage(perPage);
                        setUsersPage(1);
                      }}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-4">
                {filteredUsers.map((user) => (
                  <Card key={user.id}>
                    <CardContent className="p-4 space-y-3">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {user.first_name} {user.last_name}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
                      </div>

                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-muted-foreground">MOBILE</p>
                          <p className="text-sm text-foreground">{user.mobile_number}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-muted-foreground">USERNAME</p>
                          <p className="text-sm text-foreground">{user.user_name}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-muted-foreground">ROLE</p>
                          <Badge variant="outline" className="font-medium">
                            {user.role?.name || user.role?.code || "N/A"}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

