import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import Icon from "./Icon.jsx";
import { useToast } from "./Toast.jsx";

/* One shared request for the admin's per-item download counts (all cards reuse it) */
let countsRequest = null;
function useDownloadCounts(isAdmin) {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    if (!isAdmin) {
      countsRequest = null;
      setCounts(null);
      return;
    }
    countsRequest ||= api.admin.downloads().then((d) => d.counts || {});
    let alive = true;
    countsRequest.then((c) => alive && setCounts(c)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [isAdmin]);
  return counts;
}

/** Call after a download so the admin's badges refresh next time */
export function forgetDownloadCounts() {
  countsRequest = null;
}

/**
 * A download button that only works for signed-in accounts.
 *  - guest: a locked button that goes to Sign In and comes back here afterwards
 *  - user:  the real download (the server checks the JWT again and records it)
 *  - admin: the real download + a badge with how many times it was downloaded
 */
export default function DownloadGate({ href, countKey, className, children, title, itemName }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const counts = useDownloadCounts(isAdmin);

  if (!user) {
    return (
      <Link
        to="/signin"
        state={{
          from: `${location.pathname}${location.hash}`,
          reason: `Sign in or create a free account to download ${itemName || "this file"}.`,
        }}
        className={`${className} locked`}
        aria-disabled={loading || undefined}
        title="Downloads are for signed-in members"
      >
        <Icon name="lock" />
        <span>Sign in to download</span>
      </Link>
    );
  }

  const count = counts?.[countKey] ?? 0;
  return (
    <a
      href={href}
      className={className}
      title={title}
      onClick={(event) => {
        // Sent through the API with the sign-in token, so it also works on the GitHub Pages site
        event.preventDefault();
        forgetDownloadCounts();
        const fileName = new URL(href, window.location.href).searchParams.get("file")?.split("/").pop();
        toast.info(`Download started: ${itemName || "file"}`);
        api.downloads.start(href, fileName).catch((err) => toast.error(err.message));
      }}
    >
      <Icon name="download" />
      <span>{children}</span>
      {isAdmin && counts && (
        <em className={`dl-count${count ? "" : " zero"}`} title={`${count} download${count === 1 ? "" : "s"} so far`}>
          {count}
        </em>
      )}
    </a>
  );
}
