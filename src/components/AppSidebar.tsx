import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, Microscope, FlaskConical, Stethoscope, LogOut, User, Settings, UserCircle } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { listRoles } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import type { RootState } from "@/redux/Reducer/root-reducer";

// Map of module names from API to navigation items
const allNavItems = [
  { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard", moduleName: "Dashboard" },
  { path: "/scellcare", icon: Microscope, label: "ScellCare", moduleName: "Scellcare" },
  { path: "/pregen", icon: FlaskConical, label: "Pregen", moduleName: "Pregen" },
  { path: "/transvidhan", icon: Stethoscope, label: "TransVidhan", moduleName: "TransVidhan" },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const collapsed = state === "collapsed";
  const dispatch = useDispatch<AppDispatch>();
  const { list: roles, loading: rolesLoading } = useSelector((state: RootState) => state.role);

  // Get role from localStorage
  const userRole = useMemo(() => {
    try {
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser?.role;
      }
      return user?.role;
    } catch (error) {
      console.error("Failed to parse user from storage:", error);
      return user?.role;
    }
  }, [user]);

  // Fetch role permissions
  useEffect(() => {
    if (userRole) {
      dispatch(listRoles({ role: userRole }) as any).catch((error) => {
        console.error("Failed to fetch role permissions:", error);
      });
    }
  }, [userRole, dispatch]);

  // Cache module permissions for the currently logged-in user's role.
  // This prevents Settings pages (Role Management) from overwriting `state.role.list`
  // and accidentally changing sidebar visibility.
  const [cachedModulePermissions, setCachedModulePermissions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!userRole || !Array.isArray(roles) || roles.length === 0) return;

    // Try to find the matching role in the current list. Depending on API payload,
    // role code is typically "ADMIN", "PREGEN", etc.
    const matchingRole =
      (roles as any[]).find((r) => r?.code === userRole) ||
      (roles as any[]).find((r) => r?.name === userRole);

    if (!matchingRole?.role_assign_module) return;

    const permissions: Record<string, boolean> = {};
    matchingRole.role_assign_module.forEach((module: any) => {
      permissions[module.module_name] = module.is_view === true;
    });

    setCachedModulePermissions(permissions);
  }, [roles, userRole]);

  // Filter nav items based on permissions - only show items where is_view is true
  const navItems = useMemo(() => {
    return allNavItems.filter((item) => {
      if (!item.moduleName) {
        // If no moduleName is specified, show by default (for backward compatibility)
        return true;
      }
      // Check if the module has view permission
      return cachedModulePermissions[item.moduleName] === true;
    });
  }, [cachedModulePermissions]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  return (
    <Sidebar collapsible="icon" className="z-50">
      <SidebarContent>
        {/* Logo Section */}
        <div className="h-16 flex items-center px-4 border-b">
          <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-primary-foreground font-bold text-sm">TB</span>
            </div>
            <span className="text-sidebar-foreground font-semibold truncate">
              Transcell Biosciences
            </span>
          </div>
        </div>

        {/* Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;

                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={collapsed ? item.label : undefined}
                    >
                      <NavLink to={item.path}>
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer with User Profile */}
      <SidebarFooter className="border-t">
        <div className={cn("flex items-center gap-3 px-3 py-2", collapsed && "justify-center")}>
          <div className="relative">
            {user.profile_image ? (
              <img 
                src={user.profile_image} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                onError={(e) => {
                  console.error('Profile image failed to load:', user.profile_image);
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
                onLoad={() => {
                  console.log('Profile image loaded successfully:', user.profile_image);
                }}
              />
            ) : null}
            <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0" style={{ display: user.profile_image ? 'none' : 'flex' }}>
              <User className="h-4 w-4 text-sidebar-foreground" />
            </div>
          </div>
          {!collapsed && user && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user.name || user.email || "User"}
              </p>
              <p className="text-xs text-sidebar-foreground/70 truncate">
                {user.role || "User"}
              </p>
            </div>
          )}
        </div>
        {userRole === "SCELLCARE_LEAD" && (
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent",
              collapsed && "justify-center px-2"
            )}
            onClick={() => navigate("/profile")}
          >
            <UserCircle className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Profile</span>}
          </Button>
        )}
        {userRole === "ADMIN" && (
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent",
            collapsed && "justify-center px-2"
          )}
          onClick={() => navigate("/settings")}
        >
          <Settings className="h-4 w-4" />
          {!collapsed && <span className="ml-2">Settings</span>}
        </Button>
        )}
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent",
            collapsed && "justify-center px-2"
          )}
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span className="ml-2">Logout</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
