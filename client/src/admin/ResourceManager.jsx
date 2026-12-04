import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import api from "../api/api.js";
import Icon from "../components/Icon.jsx";
import { useToast } from "../components/Toast.jsx";
import { formValues, validateValues } from "./resources.js";

/* Styled confirmation dialog (instead of the browser's window.confirm) */
export function ConfirmDialog({ open, title, text, confirmLabel = "Delete", busy, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);
  if (!open) return null;
  // Rendered on <body> so blurred parent panels cannot trap the fixed overlay
  return createPortal(
    <div className="admin-dialog-backdrop" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="admin-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <span className="dialog-icon" aria-hidden="true">
          <Icon name="trash" />
        </span>
        <h3 id="confirm-title">{title}</h3>
        <p>{text}</p>
        <div className="admin-dialog-actions">
          <button type="button" className="btn secondary" onClick={onCancel} autoFocus>
            Cancel
          </button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* Search box used by every admin table */
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="admin-search">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </svg>
      <span className="sr-only">{placeholder}</span>
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function FormField({ field, value, error, onChange }) {
  const common = {
    name: field.name,
    id: `f-${field.name}`,
    "aria-invalid": Boolean(error),
    placeholder: field.placeholder,
  };
  let input;
  if (field.type === "textarea") {
    input = (
      <textarea {...common} rows={field.name === "description" ? 4 : 3} value={value} onChange={(e) => onChange(field.name, e.target.value)} />
    );
  } else if (field.type === "select") {
    input = (
      <select {...common} value={value} onChange={(e) => onChange(field.name, e.target.value)}>
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "checkbox") {
    return (
      <label className="jgr-switch wide">
        <input type="checkbox" name={field.name} checked={value} onChange={(e) => onChange(field.name, e.target.checked)} />
        <span className="switch-track" aria-hidden="true" />
        <span>{field.label}</span>
      </label>
    );
  } else {
    input = (
      <input
        {...common}
        type={field.type === "number" ? "number" : field.type === "url" ? "url" : "text"}
        min={field.min}
        max={field.max}
        value={value}
        onChange={(e) => onChange(field.name, e.target.value)}
      />
    );
  }
  const counter = field.maxLength && typeof value === "string" && value.length > field.maxLength * 0.7;
  return (
    <label className={`jgr-field${field.type === "textarea" ? " wide" : ""}${error ? " has-error" : ""}`} htmlFor={common.id}>
      <span>
        {field.label}
        {field.required && <em aria-hidden="true"> *</em>}
        {counter && (
          <b className="char-count">
            {value.length}/{field.maxLength}
          </b>
        )}
      </span>
      {input}
      {error ? <small className="field-error">{error}</small> : field.hint && <small className="field-hint">{field.hint}</small>}
    </label>
  );
}

/* Live preview of the project card while editing */
function ProjectPreview({ values }) {
  const statusText = { playable: "Playable", "in-development": "In Development", upcoming: "Upcoming" }[values.status];
  return (
    <div className="drawer-preview" aria-label="Card preview">
      <div className="preview-thumb">
        {values.thumbnail ? <img src={values.thumbnail} alt="" onError={(e) => (e.currentTarget.style.opacity = 0)} /> : <Icon name="cube" />}
        <span className="card-badge">{statusText}</span>
      </div>
      <div className="preview-body">
        <p className="game-tag">{values.category || "Category"}</p>
        <h4>{values.title || "Untitled project"}</h4>
        <p>{values.description || "The description appears here."}</p>
        {values.status === "upcoming" && (
          <div className="preview-progress">
            <span style={{ width: `${Math.min(100, Math.max(0, Number(values.progress) || 0))}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Full CRUD screen for one collection: searchable table + slide-in editor + delete confirm.
 * Every change goes to the Express API (admin-only routes) and the table reloads from MongoDB.
 */
export default function ResourceManager({ resource, onChanged, autoNew = false }) {
  const client = api[resource.key];
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, "new" or a document
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setItems(await client.list());
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [client]);

  const openForm = useCallback(
    (doc) => {
      setEditing(doc || "new");
      setValues(formValues(resource, doc));
      setErrors({});
      setFormError("");
    },
    [resource],
  );

  useEffect(() => {
    load();
    setEditing(null);
    setQuery("");
    if (autoNew) openForm(null);
  }, [resource.key, load, autoNew, openForm]);

  const closeForm = useCallback(() => setEditing(null), []);

  // Esc closes the editor (unless the delete dialog is open); page scroll is locked while open
  useEffect(() => {
    if (!editing) return undefined;
    const onKey = (e) => e.key === "Escape" && !toDelete && closeForm();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [editing, toDelete, closeForm]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((doc) => resource.searchKeys.some((k) => String(doc[k] ?? "").toLowerCase().includes(q)));
  }, [items, query, resource.searchKeys]);

  const change = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  async function save(event) {
    event.preventDefault();
    const found = validateValues(resource, values);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const body = resource.toApi(values);
      if (editing === "new") await client.create(body);
      else await client.update(editing._id, body);
      toast.success(`${resource.singular} ${editing === "new" ? "created" : "updated"}.`);
      setEditing(null);
      await load();
      onChanged?.();
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await client.remove(toDelete._id);
      toast.success(`${resource.singular} deleted.`);
      if (editing && editing._id === toDelete._id) setEditing(null);
      setToDelete(null);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(`Delete failed: ${err.message}`);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const name = (doc) => doc.title || doc.program || doc.label || "this record";
  const fieldByName = Object.fromEntries(resource.fields.map((f) => [f.name, f]));
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <section className="admin-panel" aria-labelledby={`h-${resource.key}`}>
      <div className="admin-panel-head">
        <div>
          <p className="section-label">// Manage {resource.title}</p>
          <h2 id={`h-${resource.key}`}>
            {resource.title} <span className="admin-count">{items.length}</span>
          </h2>
        </div>
        <div className="panel-tools">
          <SearchBox value={query} onChange={setQuery} placeholder={`Search ${resource.title.toLowerCase()}…`} />
          <button type="button" className="btn primary" onClick={() => openForm(null)}>
            <Icon name="plus" />
            <span>New {resource.singular}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="skeleton-table" aria-label="Loading">
          {[0, 1, 2].map((i) => (
            <span key={i} />
          ))}
        </div>
      ) : loadError ? (
        <p className="data-state data-error" role="alert">
          {loadError}{" "}
          <button type="button" className="btn card-btn tertiary" onClick={load}>
            Retry
          </button>
        </p>
      ) : items.length === 0 ? (
        <div className="empty-panel">
          <Icon name={resource.icon} />
          <h3>No {resource.title.toLowerCase()} yet</h3>
          <p>Create the first one and it will appear on the public site right away.</p>
          <button type="button" className="btn primary" onClick={() => openForm(null)}>
            <Icon name="plus" />
            <span>New {resource.singular}</span>
          </button>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {resource.columns.map((c) => (
                  <th key={c.key} scope="col">
                    {c.label}
                  </th>
                ))}
                <th scope="col" className="actions-col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((doc) => (
                <tr key={doc._id} className={editing?._id === doc._id ? "is-editing" : undefined}>
                  {resource.columns.map((c) => (
                    <td key={c.key} data-label={c.label}>
                      {c.badge ? (
                        <span className={`admin-badge badge-${String(doc[c.key]).replace(/\s+/g, "-").toLowerCase()}`}>{doc[c.key]}</span>
                      ) : c.render ? (
                        c.render(doc)
                      ) : (
                        String(doc[c.key] ?? "")
                      )}
                    </td>
                  ))}
                  <td className="actions-col">
                    <button type="button" className="icon-btn" onClick={() => openForm(doc)} aria-label={`Edit ${name(doc)}`}>
                      <Icon name="edit" /> Edit
                    </button>
                    <button type="button" className="icon-btn danger" onClick={() => setToDelete(doc)} aria-label={`Delete ${name(doc)}`}>
                      <Icon name="trash" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={resource.columns.length + 1} className="no-match">
                    Nothing matches “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-in editor (portal to <body> so it covers the whole screen) */}
      {createPortal(<div className={`drawer-backdrop${editing ? " open" : ""}`} onClick={closeForm} aria-hidden="true" />, document.body)}
      {editing && createPortal(
        <aside className="admin-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
          <form id="admin-form" className="jgr-form admin-form" onSubmit={save} noValidate>
            <header className="drawer-head">
              <div>
                <p className="section-label">// {editing === "new" ? "Create" : "Edit"} {resource.singular}</p>
                <h3 id="drawer-title">{editing === "new" ? `New ${resource.singular}` : name(editing)}</h3>
              </div>
              <button type="button" className="drawer-close" onClick={closeForm} aria-label="Close editor">
                <Icon name="plus" />
              </button>
            </header>

            <div className="drawer-body">
              {resource.key === "projects" && <ProjectPreview values={values} />}
              {resource.sections.map((section) => (
                <fieldset key={section.title} className="form-section">
                  <legend>{section.title}</legend>
                  <p className="form-section-text">{section.text}</p>
                  <div className="admin-form-grid">
                    {section.fields.map((fname) => (
                      <FormField key={fname} field={fieldByName[fname]} value={values[fname]} error={errors[fname]} onChange={change} />
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            <footer className="drawer-foot">
              {formError ? (
                <p className="form-status error" role="alert">
                  {formError}
                  {errorCount > 1 ? ` (${errorCount} fields)` : ""}
                </p>
              ) : (
                <p className="drawer-hint">
                  <kbd>Esc</kbd> to close · fields marked <em>*</em> are required
                </p>
              )}
              <div className="admin-form-actions">
                <button type="button" className="btn secondary" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" disabled={saving}>
                  <span>{saving ? "Saving…" : editing === "new" ? `Create ${resource.singular}` : "Save Changes"}</span>
                </button>
              </div>
            </footer>
          </form>
        </aside>,
        document.body,
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete “${toDelete ? name(toDelete) : ""}”?`}
        text="This permanently removes this one record from MongoDB. Other records are not affected."
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
