import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/*
 * Guards a page in the browser:
 *   - still checking the session -> "Verifying access"
 *   - not signed in              -> redirect to /signin (then back here)
 *   - adminOnly and not admin    -> 403 "Access denied" screen
 * The Express API checks the same rules again on every request.
 */
export default function ProtectedRoute({ adminOnly = false, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="page-shell">
        <div className="state-panel">
          <p className="section-label">// Authenticating</p>
          <h2>Verifying access…</h2>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/signin" replace state={{ from: location.pathname, reason: "Please sign in to continue." }} />;
  }

  if (adminOnly && user.role !== "admin") {
    return (
      <main className="page-shell">
        <div className="state-panel state-denied" role="alert">
          <p className="section-label">// Error 403</p>
          <h2>Access denied</h2>
          <p>The Admin Command Center is restricted to the admin account. You are signed in as a regular user.</p>
          <Link className="btn secondary" to="/">
            Back to portfolio
          </Link>
        </div>
      </main>
    );
  }

  return children;
}
