import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import { Login } from "./pages/Login";
import { Home } from "./pages/Home";
import { Patients } from "./pages/Patients";
import { PatientDetail } from "./pages/PatientDetail";
import { Doctors } from "./pages/Doctors";
import { Appointments } from "./pages/Appointments";
import { Services } from "./pages/Services";
import type { Role } from "./types";

function Protected({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: Role[];
}) {
  const { session, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!session) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(session.role))
    return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

function Router() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <Protected>
            <Home />
          </Protected>
        }
      />
      <Route
        path="/patients"
        element={
          <Protected>
            <Patients />
          </Protected>
        }
      />
      <Route
        path="/patients/:id"
        element={
          <Protected>
            <PatientDetail />
          </Protected>
        }
      />
      <Route
        path="/doctors"
        element={
          <Protected>
            <Doctors />
          </Protected>
        }
      />
      <Route
        path="/appointments"
        element={
          <Protected>
            <Appointments />
          </Protected>
        }
      />
      <Route
        path="/services"
        element={
          <Protected>
            <Services />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
