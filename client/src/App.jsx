import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import AssetsPage from "./pages/AssetsPage.jsx";
import PlayPage from "./pages/PlayPage.jsx";
import { NotFoundPage, ProjectsPage } from "./pages/SimplePages.jsx";
import { sectionRoutes } from "./data/siteData.js";
import { SignInPage, SignUpPage } from "./pages/AuthPages.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import LeaderboardPage from "./pages/LeaderboardPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        {/* /skills, /games, /upcoming, /education, /contact open the home page at that section */}
        {Object.keys(sectionRoutes).map((path) => (
          <Route key={path} path={path.slice(1)} element={<HomePage />} />
        ))}
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="assets" element={<AssetsPage />} />
        <Route path="play" element={<PlayPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="leaderboard/:game" element={<LeaderboardPage />} />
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
