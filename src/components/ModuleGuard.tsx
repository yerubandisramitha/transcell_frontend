import { ReactNode, useEffect, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@/contexts/AuthContext";
import { listRoles } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import type { RootState } from "@/redux/Reducer/root-reducer";

interface ModuleGuardProps {
  moduleName: string;
  children: ReactNode;
}

export const ModuleGuard = ({ moduleName, children }: ModuleGuardProps) => {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const { list: roles, loading } = useSelector((state: RootState) => state.role);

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

  // Ensure role permissions are loaded
  useEffect(() => {
    if (!userRole) return;
    if (Array.isArray(roles) && roles.length > 0) return;
    dispatch(listRoles({ role: userRole }) as any).catch((error) => {
      console.error("Failed to fetch role permissions in ModuleGuard:", error);
    });
  }, [userRole, roles, dispatch]);

  // While loading permissions, avoid flashing unauthorized content
  if (!userRole || loading || !Array.isArray(roles) || roles.length === 0) {
    return null;
  }

  const matchingRole =
    (roles as any[]).find((r) => r?.code === userRole) ||
    (roles as any[]).find((r) => r?.name === userRole);

  const canView = !!matchingRole?.role_assign_module?.some(
    (m: any) => m?.module_name === moduleName && m?.is_view === true,
  );

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

