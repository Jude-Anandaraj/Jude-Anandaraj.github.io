import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import Icon from "../components/Icon.jsx";
import { useToast } from "../components/Toast.jsx";
import { Field, PasswordField, StrengthMeter } from "./AuthPages.jsx";
import { timeAgo } from "../admin/time.js";
import { formatScore, ordinal } from "../data/scoreFormat.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const initialsOf = (name = "") =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/* ---------- Personal details: name + email ---------- */
function DetailsForm({ user, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({ name: user.name, email: user.email, currentPassword: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const emailChanged = values.email.trim().toLowerCase() !== user.email;
  const dirty = values.name.trim() !== user.name || emailChanged;

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  function reset() {
    setValues({ name: user.name, email: user.email, currentPassword: "" });
    setErrors({});
  }

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (values.name.trim().length < 2) found.name = "Name must be at least 2 characters";
    if (!EMAIL_RE.test(values.email.trim())) found.email = "Enter a valid email address";
    if (emailChanged && !values.currentPassword) found.currentPassword = "Required to change your email";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const r = await api.auth.updateProfile({
        name: values.name.trim(),
        email: values.email.trim(),
        ...(emailChanged ? { currentPassword: values.currentPassword } : {}),
      });
      onSaved(r.data);
      setValues({ name: r.data.name, email: r.data.email, currentPassword: "" });
      toast.success(emailChanged ? "Email and details updated." : "Profile updated.");
    } catch (err) {
      setErrors(err.errors || {});
      if (!err.errors) toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="profile-card" onSubmit={submit} noValidate aria-labelledby="h-details">
      <header className="profile-card-head">
        <span className="profile-card-icon">
          <Icon name="user" />
        </span>
        <div>
          <h2 id="h-details">Personal details</h2>
          <p>Your name is shown in the account menu. Your email is used to sign in.</p>
        </div>
      </header>

      <div className="profile-fields">
        <Field label="Full name" name="name" value={values.name} onChange={change} error={errors.name} autoComplete="name" />
        <Field label="Email address" name="email" type="email" value={values.email} onChange={change} error={errors.email} autoComplete="email" />
        {emailChanged && (
          <div className="profile-confirm">
            <PasswordField
              label="Current password"
              name="currentPassword"
              value={values.currentPassword}
              onChange={change}
              error={errors.currentPassword}
              autoComplete="current-password"
            />
            <small className="field-hint muted">For your security, confirm your password to change the email you sign in with.</small>
          </div>
        )}
      </div>

      <footer className="profile-card-foot">
        <span className="profile-status">{dirty ? "Unsaved changes" : "All changes saved"}</span>
        <div className="profile-actions">
          <button type="button" className="btn secondary" onClick={reset} disabled={!dirty || busy}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={!dirty || busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </footer>
    </form>
  );
}

/* ---------- Password ---------- */
function PasswordForm() {
  const toast = useToast();
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const dirty = Object.values(values).some(Boolean);

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!values.currentPassword) found.currentPassword = "Enter your current password";
    if (values.newPassword.length < 8 || !/[A-Za-z]/.test(values.newPassword) || !/\d/.test(values.newPassword))
      found.newPassword = "Use at least 8 characters with a letter and a number";
    else if (values.newPassword === values.currentPassword) found.newPassword = "New password must be different from the current one";
    if (values.confirmPassword !== values.newPassword) found.confirmPassword = "Passwords do not match";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await api.auth.changePassword(values);
      setValues(empty);
      setErrors({});
      toast.success("Password changed. Other devices have been signed out.");
    } catch (err) {
      setErrors(err.errors || {});
      if (!err.errors) toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="profile-card" onSubmit={submit} noValidate aria-labelledby="h-password">
      <header className="profile-card-head">
        <span className="profile-card-icon">
          <Icon name="lock" />
        </span>
        <div>
          <h2 id="h-password">Password &amp; security</h2>
          <p>Changing your password signs you out on every other device. You stay signed in here.</p>
        </div>
      </header>

      <div className="profile-fields">
        <PasswordField
          label="Current password"
          name="currentPassword"
          value={values.currentPassword}
          onChange={change}
          error={errors.currentPassword}
          autoComplete="current-password"
        />
        <div className="profile-pair">
          <PasswordField label="New password" name="newPassword" value={values.newPassword} onChange={change} error={errors.newPassword} autoComplete="new-password">
            <StrengthMeter password={values.newPassword} />
          </PasswordField>
          <PasswordField
            label="Confirm new password"
            name="confirmPassword"
            value={values.confirmPassword}
            onChange={change}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
        </div>
      </div>

      <footer className="profile-card-foot">
        <span className="profile-status">Use 8+ characters with a letter and a number.</span>
        <div className="profile-actions">
          <button type="button" className="btn secondary" onClick={() => (setValues(empty), setErrors({}))} disabled={!dirty || busy}>
            Clear
          </button>
          <button type="submit" className="btn primary" disabled={!dirty || busy}>
            {busy ? "Updating…" : "Update password"}
          </button>
        </div>
      </footer>
    </form>
  );
}

/* ---------- Download history ---------- */
function MyDownloads({ items }) {
  return (
    <section className="profile-card" aria-labelledby="h-downloads">
      <header className="profile-card-head">
        <span className="profile-card-icon">
          <Icon name="download" />
        </span>
        <div>
          <h2 id="h-downloads">Your downloads</h2>
          <p>Games and 3D models you downloaded with this account.</p>
        </div>
      </header>

      {items === null ? (
        <div className="skeleton-table" aria-label="Loading">
          <span />
          <span />
        </div>
      ) : items.length === 0 ? (
        <div className="empty-panel">
          <Icon name="download" />
          <h3>No downloads yet</h3>
          <p>
            Browse the <Link to="/assets">3D asset library</Link> or the <Link to="/games">featured games</Link> to get started.
          </p>
        </div>
      ) : (
        <ul className="profile-downloads">
          {items.map((d) => (
            <li key={d._id}>
              <span className={`dl-kind kind-${d.kind}`}>{d.kind === "game" ? "Game" : "3D model"}</span>
              <strong>{d.itemName}</strong>
              <time dateTime={d.createdAt} title={new Date(d.createdAt).toLocaleString()}>
                {timeAgo(d.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Leaderboard places ---------- */
function MyScores({ boards }) {
  return (
    <section className="profile-card" aria-labelledby="h-scores">
      <header className="profile-card-head">
        <span className="profile-card-icon">
          <Icon name="trophy" />
        </span>
        <div>
          <h2 id="h-scores">Your leaderboard places</h2>
          <p>Your best in each browser game. Finish a run while signed in and it is saved.</p>
        </div>
      </header>

      {boards === null ? (
        <div className="skeleton-table" aria-label="Loading">
          <span />
        </div>
      ) : boards.length === 0 ? (
        <div className="empty-panel">
          <Icon name="trophy" />
          <h3>No scores yet</h3>
          <p>
            Pick a game on the <Link to="/play">Play Online</Link> page. Your scores show up on the{" "}
            <Link to="/leaderboard">leaderboards</Link>.
          </p>
        </div>
      ) : (
        <ul className="profile-scores">
          {boards.map((b) => (
            <li key={b.id}>
              <Link to={`/leaderboard/${b.game}${b.id === b.game ? "" : `?board=${b.id}`}`}>
                <small>
                  {b.gameName}
                  {b.gameName !== b.label ? ` · ${b.label}` : ""}
                </small>
                <strong>{formatScore(b.value, b.unit)}</strong>
                <em>
                  {ordinal(b.rank)} of {b.count}
                </em>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** /profile - signed-in users (and the admin) manage their own account */
export default function ProfilePage() {
  const { user, isAdmin, updateUser } = useAuth();
  const [downloads, setDownloads] = useState(null);
  const [scores, setScores] = useState(null);

  useEffect(() => {
    document.title = "My Profile | JGR Studios";
    api.downloads
      .mine()
      .then(setDownloads)
      .catch(() => setDownloads([]));
    api.scores
      .mine()
      .then((d) => setScores(d.boards))
      .catch(() => setScores([]));
    return () => {
      document.title = "JGR Studios | Portfolio";
    };
  }, []);

  const since = user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

  return (
    <main className="profile-page">
      <div className="hero-grid" aria-hidden="true" />
      <div className="profile-shell">
        <aside className="profile-summary">
          <span className={`avatar xl${isAdmin ? " role-admin" : ""}`} aria-hidden="true">
            {initialsOf(user.name)}
          </span>
          <h1>{user.name}</h1>
          <p className="profile-email">{user.email}</p>
          <span className={`nav-role role-${user.role}`}>{user.role}</span>

          <dl className="profile-facts">
            <div>
              <dt>Member since</dt>
              <dd>{since}</dd>
            </div>
            <div>
              <dt>Downloads</dt>
              <dd>{downloads ? downloads.length : "··"}</dd>
            </div>
            <div>
              <dt>Access</dt>
              <dd>{isAdmin ? "Full content access" : "View + downloads"}</dd>
            </div>
          </dl>

          {isAdmin && (
            <Link to="/admin" className="btn secondary profile-admin-link">
              <Icon name="grid" />
              <span>Command Center</span>
            </Link>
          )}
        </aside>

        <div className="profile-main">
          <header className="profile-head">
            <p className="section-label">// Account settings</p>
            <h2 className="profile-title">My Profile</h2>
          </header>
          <DetailsForm key={`${user.name}|${user.email}`} user={user} onSaved={updateUser} />
          <PasswordForm />
          <MyScores boards={scores} />
          <MyDownloads items={downloads} />
        </div>
      </div>
    </main>
  );
}
