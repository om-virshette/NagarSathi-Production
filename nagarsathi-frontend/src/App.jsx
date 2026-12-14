import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Public Pages
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminLogin from "./pages/AdminLogin";

// Citizen Pages
import CitizenDashboard from "./pages/CitizenDashboard";
import ReportProblem from "./pages/ReportProblem";
import MyComplaints from "./pages/MyComplaints";
import CitizenProfile from "./pages/CitizenProfile";

// Admin Pages
import AdminDashboard from "./pages/AdminDashboard";
import AdminComplaints from "./pages/AdminComplaints";
import AdminDepartments from "./pages/AdminDepartments";
import AdminStaffManagement from "./pages/AdminStaffManagement";
import AdminWorkerManagement from "./pages/AdminWorkerManagement";

// Staff and Worker Pages
import StaffDashboard from "./pages/StaffDashboard";
import WorkerDashboard from "./pages/WorkerDashboard";

// Authentication
import ProtectedRoute from "./components/ProtectedRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* ==================== PUBLIC ROUTES ==================== */}

      <Route path="/" element={<Dashboard />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/admin" element={<AdminLogin />} />

      {/* ==================== CITIZEN ROUTES ==================== */}

      <Route
        path="/citizen/dashboard"
        element={
          <ProtectedRoute allowedRoles={["CITIZEN"]}>
            <CitizenDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/citizen/report-problem"
        element={
          <ProtectedRoute allowedRoles={["CITIZEN"]}>
            <ReportProblem />
          </ProtectedRoute>
        }
      />

      <Route
        path="/citizen/my-complaints"
        element={
          <ProtectedRoute allowedRoles={["CITIZEN"]}>
            <MyComplaints />
          </ProtectedRoute>
        }
      />

      <Route
        path="/citizen/profile"
        element={
          <ProtectedRoute allowedRoles={["CITIZEN"]}>
            <CitizenProfile />
          </ProtectedRoute>
        }
      />

      {/* ==================== ADMIN ROUTES ==================== */}

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/complaints"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminComplaints />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/departments"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDepartments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/staff"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminStaffManagement />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/workers"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminWorkerManagement />
          </ProtectedRoute>
        }
      />

      {/* ==================== STAFF ROUTES ==================== */}

      <Route
        path="/staff/dashboard"
        element={
          <ProtectedRoute allowedRoles={["STAFF"]}>
            <StaffDashboard />
          </ProtectedRoute>
        }
      />

      {/* ==================== WORKER ROUTES ==================== */}

      <Route
        path="/worker/dashboard"
        element={
          <ProtectedRoute allowedRoles={["WORKER"]}>
            <WorkerDashboard />
          </ProtectedRoute>
        }
      />

      {/* Support the old worker dashboard URL */}
      <Route
        path="/worker-dashboard"
        element={<Navigate to="/worker/dashboard" replace />}
      />

      {/* ==================== FALLBACK ROUTE ==================== */}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}