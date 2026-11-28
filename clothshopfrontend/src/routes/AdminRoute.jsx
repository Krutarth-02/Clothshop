import { Navigate, Outlet } from "react-router-dom";
import LoadingState from "../components/common/Loader";
import { useGetProfileQuery } from "../redux/auth/authApi";
import { getSessionUserId } from "../redux/api/baseQueryWithAuth";

export default function AdminRoute() {
  const signedIn = Boolean(getSessionUserId());
  const { data, isLoading, isFetching, error } = useGetProfileQuery(undefined, { skip: !signedIn });
  if (!signedIn) return <Navigate to="/admin/login" replace />;
  if (isLoading || (isFetching && !data)) return <LoadingState label="Checking administrator access" />;
  if (error || data?.data?.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }
  return <Outlet />;
}
