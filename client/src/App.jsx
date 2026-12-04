import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import AssetsPage from "./pages/AssetsPage.jsx";
import PlayPage from "./pages/PlayPage.jsx";
import { ContactPage, EducationPage, NotFoundPage, ProjectsPage } from "./pages/SimplePages.jsx";
import { SignInPage, SignUpPage } from "./pages/AuthPages.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="education" element={<EducationPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="assets" element={<AssetsPage />} />
        <Route path="play" element={<PlayPage />} />
        {/* /games opens the home page at Featured Worlds */}
        <Route path="games" element={<HomePage />} />
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Old static-site links keep working */}
        <Route path="index.html" element={<Navigate to="/" replace />} />
        <Route path="assets.html" element={<Navigate to="/assets" replace />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
