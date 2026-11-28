import { Navigate, Outlet } from "react-router-dom";
import LoadingState from "../components/common/Loader";
import { getSessionUserId } from "../redux/api/baseQueryWithAuth";
import { useGetProfileQuery } from "../redux/auth/authApi";

export default function SuperAdminRoute() {
  const signedIn = Boolean(getSessionUserId());
  const { data, isLoading, isFetching, error } = useGetProfileQuery(undefined, { skip: !signedIn });
  if (!signedIn) return <Navigate to="/superadmin/login" replace />;
  if (isLoading || (isFetching && !data)) return <LoadingState label="Checking super admin access" />;
  if (error || data?.data?.role !== "superadmin") return <Navigate to="/superadmin/login" replace />;
  return <Outlet />;
}
