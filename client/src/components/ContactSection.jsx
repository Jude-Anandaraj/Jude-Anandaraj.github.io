import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import Icon from "./Icon.jsx";
import api from "../api/api.js";
import { useMagnetic } from "../hooks/effects.js";

const TYPE_ICON = { email: "mail", phone: "phone", location: "pin", website: "link", social: "link" };

/* Pill that copies the address to the clipboard ("Copy" -> "Copied!") */
function EmailCopy({ email }) {
  const [state, setState] = useState("idle");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("select");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button type="button" id="email-copy" className={`email-copy${state === "copied" ? " copied" : ""}`} onClick={copy}>
      <span className="email-text">{email}</span>
      <span className="copy-label" aria-live="polite">
        {state === "copied" ? "Copied!" : state === "select" ? "Select it" : "Copy"}
      </span>
    </button>
  );
}

const EMPTY = { firstName: "", lastName: "", emailAddress: "", contactNumber: "", message: "" };

/* Client-side checks that mirror the Inquiry model on the server */
function validate(values) {
  const errors = {};
  if (!values.firstName.trim()) errors.firstName = "First name is required";
  if (!values.lastName.trim()) errors.lastName = "Last name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.emailAddress.trim())) errors.emailAddress = "Enter a valid email address";
  if (values.contactNumber && !/^[0-9+()\-\s.]{7,20}$/.test(values.contactNumber.trim()))
    errors.contactNumber = "Enter a valid phone number";
  const len = values.message.trim().length;
  if (len < 10) errors.message = "Message must be at least 10 characters";
  else if (len > 2000) errors.message = "Message must be 2000 characters or fewer";
  return errors;
}

/** Contact form -> POST /api/inquiries (saved privately in MongoDB, readable by the admin only) */
export function InquiryForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ type: "error", text: "Please fix the highlighted fields." });
      return;
    }
    setSending(true);
    setStatus({ type: "", text: "" });
    try {
      const result = await api.inquiries.submit(values);
      setValues(EMPTY);
      setStatus({ type: "success", text: result.message || "Thanks! Your message was sent." });
    } catch (err) {
      setErrors(err.errors || {});
      setStatus({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  }

  const field = (name, label, props = {}) => (
    <label className={`jgr-field${errors[name] ? " has-error" : ""}`}>
      <span>{label}</span>
      {props.as === "textarea" ? (
        <textarea name={name} value={values[name]} onChange={change} rows={5} aria-invalid={Boolean(errors[name])} />
      ) : (
        <input name={name} value={values[name]} onChange={change} aria-invalid={Boolean(errors[name])} {...props} />
      )}
      {errors[name] && <small className="field-error">{errors[name]}</small>}
    </label>
  );

  return (
    <form className="jgr-form inquiry-form" onSubmit={submit} noValidate>
      <p className="section-label">// Send a transmission</p>
      <div className="form-row">
        {field("firstName", "First name", { autoComplete: "given-name" })}
        {field("lastName", "Last name", { autoComplete: "family-name" })}
      </div>
      <div className="form-row">
        {field("emailAddress", "Email", { type: "email", autoComplete: "email" })}
        {field("contactNumber", "Phone (optional)", { type: "tel", autoComplete: "tel" })}
      </div>
      {field("message", "Message", { as: "textarea" })}
      {status.text && (
        <p className={`form-status ${status.type}`} role={status.type === "error" ? "alert" : "status"}>
          {status.text}
        </p>
      )}
      <button type="submit" className="btn primary" disabled={sending}>
        <span>{sending ? "Sending…" : "Send Message"}</span>
        <Icon name="arrow" />
      </button>
    </form>
  );
}

/** 05 // Collaborate - contact channels from MongoDB + email copy + form */
export default function ContactSection({ contacts = [], loading, error }) {
  const mailRef = useMagnetic();
  const primaryEmail =
    contacts.find((c) => c.type === "email" && c.isPrimary) || contacts.find((c) => c.type === "email");
  const email = primaryEmail?.value;
  const others = contacts.filter((c) => c !== primaryEmail);

  return (
    <section id="contact" className="section">
      <Reveal className="contact-panel">
        <p className="section-label">// Collaborate</p>
        <h2 className="contact-title">
          Let&apos;s build something
          <br />
          <span className="gradient-text">terrifying.</span>
        </h2>
        <p className="about">Business, press, and collaboration inquiries are always welcome.</p>

        {loading && <p className="data-state">Loading contact details…</p>}
        {error && <p className="data-state data-error">Could not load contact details: {error}</p>}

        {email && (
          <div className="contact-wrapper">
            <a href={`mailto:${email}`} className="btn primary magnetic" ref={mailRef}>
              <Icon name="mail" />
              <span>Email the Studio</span>
            </a>
            <EmailCopy email={email} />
          </div>
        )}

        {others.length > 0 && (
          <ul className="contact-channels">
            {others.map((c) => (
              <li key={c._id}>
                <Icon name={TYPE_ICON[c.type] || "link"} />
                <span className="channel-label">{c.label}</span>
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noreferrer">
                    {c.value}
                  </a>
                ) : (
                  <span>{c.value}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <InquiryForm />
      </Reveal>
    </section>
  );
}
