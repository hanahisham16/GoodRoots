import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";

import Toast from "./components/Toast.jsx";
import RequireAuth from "./components/RequireAuth.jsx";

import { AppProvider } from "./context/AppContext.jsx";
import { useApp } from "./context/useApp.js";

import DashboardLayout from "./layouts/DashboardLayout.jsx";
import PublicLayout from "./layouts/PublicLayout.jsx";

import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminActivity from "./pages/AdminActivity.jsx";
import AdminDonations from "./pages/AdminDonations.jsx";
import AdminReports from "./pages/AdminReports.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";

import CharityBrowse from "./pages/CharityBrowse.jsx";
import CharityDashboard from "./pages/CharityDashboard.jsx";
import CharityProfile from "./pages/CharityProfile.jsx";
import CharityRequests from "./pages/CharityRequests.jsx";

import DonorDonations from "./pages/DonorDonations.jsx";
import DonorDashboard from "./pages/DonorDashboard.jsx";
import DonorRequests from "./pages/DonorRequests.jsx";

import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

import VolunteerDeliveries from "./pages/VolunteerDeliveries.jsx";
import VolunteerDashboard from "./pages/VolunteerDashboard.jsx";
import VolunteerTasks from "./pages/VolunteerTasks.jsx";
import Notifications from "./pages/Notifications.jsx";

function ApplicationRoutes() {
  const { toast, dismissToast } = useApp();

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Donor Routes */}
        <Route element={<RequireAuth role="donor" />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard/donor" element={<DonorDashboard />} />
            <Route
              path="/dashboard/donor/donations"
              element={<DonorDonations />}
            />
            <Route
              path="/dashboard/donor/notifications"
              element={<Notifications />}
            />
            <Route
              path="/dashboard/donor/requests"
              element={<DonorRequests />}
            />
          </Route>
        </Route>

        {/* Charity Routes */}
        <Route element={<RequireAuth role="charity" />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard/charity" element={<CharityDashboard />} />
            <Route
              path="/dashboard/charity/browse"
              element={<CharityBrowse />}
            />
            <Route
              path="/dashboard/charity/requests"
              element={<CharityRequests />}
            />
            <Route
              path="/dashboard/charity/notifications"
              element={<Notifications />}
            />
            <Route
              path="/dashboard/charity/profile"
              element={<CharityProfile />}
            />
          </Route>
        </Route>

        {/* Volunteer Routes */}
        <Route element={<RequireAuth role="volunteer" />}>
          <Route element={<DashboardLayout />}>
            <Route
              path="/dashboard/volunteer"
              element={<VolunteerDashboard />}
            />
            <Route
              path="/dashboard/volunteer/notifications"
              element={<Notifications />}
            />
            <Route
              path="/dashboard/volunteer/tasks"
              element={<VolunteerTasks />}
            />
            <Route
              path="/dashboard/volunteer/deliveries"
              element={<VolunteerDeliveries />}
            />
          </Route>
        </Route>

        {/* Admin Routes */}
        <Route element={<RequireAuth role="admin" />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
            <Route path="/dashboard/admin/users" element={<AdminUsers />} />
            <Route
              path="/dashboard/admin/donations"
              element={<AdminDonations />}
            />
            <Route
              path="/dashboard/admin/notifications"
              element={<Notifications />}
            />
            <Route
              path="/dashboard/admin/activity"
              element={<AdminActivity />}
            />
            <Route path="/dashboard/admin/reports" element={<AdminReports />} />
          </Route>
        </Route>

        {/* Not Found */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ApplicationRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
