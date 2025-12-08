import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, theme as antdTheme } from 'antd';
import LoginPage from './modules/auth/LoginPage.jsx';
import AdminLayout from './modules/layout/AdminLayout.jsx';
import StaffLayout from './modules/layout/StaffLayout.jsx';
import { PrivateRoute, AdminRoute, StaffRoute } from './modules/auth/RouteGuards.jsx';
import AdminDashboard from './modules/dashboard/AdminDashboard.jsx';
import StaffDashboard from './modules/staff/StaffDashboard.jsx';
import AdminMoviesPage from './modules/admin/MoviesPage.jsx';
import AdminCinemasPage from './modules/admin/CinemasPage.jsx';
import AdminRoomsPage from './modules/admin/RoomsPage.jsx';
import AdminSchedulesPage from './modules/admin/SchedulesPage.jsx';
import AdminTicketsPage from './modules/admin/TicketsPage.jsx';
import AdminUsersPage from './modules/admin/UsersPage.jsx';
import AdminStaffPage from './modules/admin/StaffPage.jsx';
import AdminVouchersPage from './modules/admin/VouchersPage.jsx';
import AdminCombosPage from './modules/admin/CombosPage.jsx';
import AdminSupportPage from './modules/admin/SupportPage.jsx';
import AdminMembershipPage from './modules/admin/MembershipPage.jsx';
import StaffPOS from './modules/staff/StaffPOS.jsx';
import StaffTickets from './modules/staff/StaffTickets.jsx';
import TodaySchedulesPage from './modules/staff/TodaySchedulesPage.jsx';
import StaffCombos from './modules/staff/StaffCombos.jsx';
import StaffProfile from './modules/staff/StaffProfile.jsx';

function App() {
  const [isDark, setIsDark] = React.useState(false);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm
      }}
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/admin/*"
          element={
            <PrivateRoute>
              <AdminRoute>
                <AdminLayout onToggleTheme={() => setIsDark((v) => !v)}>
                  <Routes>
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="movies" element={<AdminMoviesPage />} />
                    <Route path="cinemas" element={<AdminCinemasPage />} />
                    <Route path="rooms" element={<AdminRoomsPage />} />
                    <Route path="schedules" element={<AdminSchedulesPage />} />
                    <Route path="membership" element={<AdminMembershipPage />} />
                    <Route path="tickets" element={<AdminTicketsPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="staff" element={<AdminStaffPage />} />
                    <Route path="vouchers" element={<AdminVouchersPage />} />
                    <Route path="combos" element={<AdminCombosPage />} />
                    <Route path="support" element={<AdminSupportPage />} />
                    <Route path="" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </AdminLayout>
              </AdminRoute>
            </PrivateRoute>
          }
        />

        <Route
          path="/staff/*"
          element={
            <PrivateRoute>
              <StaffRoute>
                <StaffLayout onToggleTheme={() => setIsDark((v) => !v)}>
                  <Routes>
                    <Route path="dashboard" element={<StaffDashboard />} />
                    <Route path="sell-tickets" element={<StaffPOS />} />
                    <Route path="manage-tickets" element={<StaffTickets />} />
                    <Route path="today-schedules" element={<TodaySchedulesPage />} />
                    <Route path="combos" element={<StaffCombos />} />
                    <Route path="profile" element={<StaffProfile />} />
                    <Route path="" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </StaffLayout>
              </StaffRoute>
            </PrivateRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ConfigProvider>
  );
}

export default App;
