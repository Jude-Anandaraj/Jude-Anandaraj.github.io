import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/api.js";
import Icon from "../components/Icon.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* error: text shown under the field, or true for a red outline only. hint: green helper text. */
export function Field({ label, name, type = "text", value, onChange, error, hint, hintTone = "ok", children, ...rest }) {
  return (
    <label className={`jgr-field${error ? " has-error" : ""}`}>
      <span>{label}</span>
      <input name={name} type={type} value={value} onChange={onChange} aria-invalid={Boolean(error)} {...rest} />
      {typeof error === "string" && error && <small className="field-error">{error}</small>}
      {!error && hint && <small className={`field-hint ${hintTone}`}>{hint}</small>}
      {children}
    </label>
  );
}

/* Password input with show/hide button and a Caps Lock warning */
export function PasswordField({ label, name, value, onChange, error, children, ...rest }) {
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const checkCaps = (e) => setCaps(Boolean(e.getModifierState?.("CapsLock")));
  return (
    <label className={`jgr-field${error ? " has-error" : ""}`}>
      <span>{label}</span>
      <div className="input-wrap">
        <input
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          onKeyUp={checkCaps}
          onKeyDown={checkCaps}
          onBlur={() => setCaps(false)}
          aria-invalid={Boolean(error)}
          {...rest}
        />
        <button
          type="button"
          className="input-addon"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {caps && <small className="field-hint caps">Caps Lock is on</small>}
      {typeof error === "string" && error && <small className="field-error">{error}</small>}
      {children}
    </label>
  );
}

/* 0-4 score: length, letters + numbers, mixed case, symbol */
function passwordScore(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) score++;
  return score;
}

export function StrengthMeter({ password }) {
  const score = passwordScore(password);
  const words = ["Too short", "Weak", "Okay", "Strong", "Excellent"];
  return (
    <div className={`strength s${score}`} aria-live="polite">
      <div className="strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <i key={i} className={i <= score ? "on" : ""} />
        ))}
      </div>
      <small>{password ? words[score] : "8+ characters with a letter and a number"}</small>
    </div>
  );
}

function AuthShell({ label, title, accent, children, footer }) {
  return (
    <main className="auth-page">
      <div className="hero-grid" aria-hidden="true" />
      <section className="auth-card">
        <div className="auth-head">
          <span className="logo-mark">J</span>
          <p className="section-label">// {label}</p>
          <h1>
            {title} <span className="gradient-text">{accent}</span>
          </h1>
        </div>
        {children}
        <p className="auth-footer">{footer}</p>
      </section>
    </main>
  );
}

/** /signin - POST /auth/signin, JWT returned in an HttpOnly cookie */
export function SignInPage() {
  const { signin, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: location.state?.email || "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(
    location.state?.registered
      ? { type: "success", text: "Account created. Sign in to continue." }
      : location.state?.reason
        ? { type: "info", text: location.state.reason }
        : null,
  );
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    document.title = "Sign In | JGR Studios";
  }, []);

  if (user && !busy) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    // A "do not match" error belongs to both fields, so typing in either clears both outlines
    setErrors((er) => (er.email === true ? {} : { ...er, [e.target.name]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!EMAIL_RE.test(values.email.trim())) found.email = "Enter a valid email address";
    if (!values.password) found.password = "Password is required";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setMessage(null);
    try {
      const signedIn = await signin(values.email.trim(), values.password);
      const back = location.state?.from;
      navigate(back && (signedIn.role === "admin" || !back.startsWith("/admin")) ? back : signedIn.role === "admin" ? "/admin" : "/", {
        replace: true,
      });
    } catch (err) {
      if (err.status === 401) {
        // Wrong password or unknown email: one clear message, both fields outlined, password cleared
        setMessage({ type: "error", text: "Email and password do not match. Please try again." });
        setErrors({ email: true, password: true });
        setValues((v) => ({ ...v, password: "" }));
        formRef.current?.querySelector('[name="password"]')?.focus();
      } else {
        setMessage({ type: "error", text: err.message });
        setErrors(err.errors || {});
      }
      setBusy(false);
    }
  }

  return (
    <AuthShell
      label="Access Terminal"
      title="SIGN"
      accent="IN"
      footer={
        <>
          No account yet?{" "}
          <Link to="/signup" state={location.state?.from ? { from: location.state.from, reason: location.state.reason } : undefined}>
            Create one
          </Link>
        </>
      }
    >
      <form className="jgr-form" onSubmit={submit} noValidate ref={formRef}>
        <Field label="Email" name="email" type="email" value={values.email} onChange={change} error={errors.email} autoComplete="email" autoFocus />
        <PasswordField label="Password" name="password" value={values.password} onChange={change} error={errors.password} autoComplete="current-password" />
        {message && (
          <p className={`form-status ${message.type}`} role={message.type === "error" ? "alert" : "status"}>
            {message.text}
          </p>
        )}
        <button type="submit" className="btn primary" disabled={busy}>
          <Icon name="lock" />
          <span>{busy ? "Signing in…" : "Sign In"}</span>
        </button>
      </form>
    </AuthShell>
  );
}

/** /signup - POST /auth/signup, always creates a "user" account */
export function SignUpPage() {
  const { signup, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  // Live email check: idle | checking | available | taken
  const [emailState, setEmailState] = useState("idle");

  useEffect(() => {
    document.title = "Sign Up | JGR Studios";
  }, []);

  // Check the email ~0.5 s after the user stops typing
  useEffect(() => {
    const email = values.email.trim();
    if (!EMAIL_RE.test(email)) {
      setEmailState("idle");
      return;
    }
    setEmailState("checking");
    let alive = true;
    const timer = setTimeout(() => {
      api.auth
        .checkEmail(email)
        .then((r) => {
          if (!alive) return;
          setEmailState(r.available ? "available" : "taken");
          if (!r.available) setErrors((er) => ({ ...er, email: "Email already exists" }));
        })
        .catch(() => alive && setEmailState("idle"));
    }, 500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [values.email]);

  if (user) return <Navigate to="/" replace />;

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (values.name.trim().length < 2) found.name = "Name must be at least 2 characters";
    if (!EMAIL_RE.test(values.email.trim())) found.email = "Enter a valid email address";
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password))
      found.password = "Use at least 8 characters with a letter and a number";
    if (values.confirmPassword !== values.password) found.confirmPassword = "Passwords do not match";
    if (!found.email && emailState === "taken") found.email = "Email already exists";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setMessage(null);
    try {
      await signup({ ...values, name: values.name.trim(), email: values.email.trim() });
      navigate("/signin", { state: { registered: true, email: values.email.trim(), from: location.state?.from } });
    } catch (err) {
      setErrors(err.errors || {});
      if (err.status === 409) {
        setEmailState("taken"); // shown right under the email field
      } else {
        setMessage({ type: "error", text: err.message });
      }
      setBusy(false);
    }
  }

  return (
    <AuthShell
      label="New Operative"
      title="SIGN"
      accent="UP"
      footer={
        <>
          Already registered?{" "}
          <Link to="/signin" state={location.state?.from ? { from: location.state.from, reason: location.state.reason } : undefined}>
            Sign in
          </Link>
        </>
      }
    >
      <form className="jgr-form" onSubmit={submit} noValidate>
        <Field label="Name" name="name" value={values.name} onChange={change} error={errors.name} autoComplete="name" autoFocus />
        <Field
          label="Email"
          name="email"
          type="email"
          value={values.email}
          onChange={change}
          error={errors.email}
          hint={emailState === "available" ? "✓ Email is available" : emailState === "checking" ? "Checking email…" : ""}
          hintTone={emailState === "checking" ? "muted" : "ok"}
          autoComplete="email"
        >
          {errors.email === "Email already exists" && (
            <Link className="field-action" to="/signin" state={{ email: values.email.trim(), from: location.state?.from }}>
              Sign in with this email instead →
            </Link>
          )}
        </Field>
        <PasswordField label="Password" name="password" value={values.password} onChange={change} error={errors.password} autoComplete="new-password">
          <StrengthMeter password={values.password} />
        </PasswordField>
        <PasswordField label="Confirm password" name="confirmPassword" value={values.confirmPassword} onChange={change} error={errors.confirmPassword} autoComplete="new-password" />
        <p className="form-hint">New accounts get the standard “user” role (view only).</p>
        {message && (
          <p className="form-status error" role="alert">
            {message.text}
          </p>
        )}
        <button type="submit" className="btn primary" disabled={busy}>
          <Icon name="user" />
          <span>{busy ? "Creating account…" : "Create Account"}</span>
        </button>
      </form>
    </AuthShell>
  );
}
