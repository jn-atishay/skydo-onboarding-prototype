// The first screen anyone sees: a work email check before the deck opens.
//
// This is a courtesy gate, not security. The site is public and everything it shows
// ships in the page itself, so anyone determined can get past it. It keeps casual
// visitors out and makes clear the deck is internal.
//
// Only the time access was granted, and whether this is the full view, are remembered
// in this browser. Access lapses after 24 hours; the email itself is never stored or
// sent anywhere.
//
// The full view (the August funnel slide and every number) is for the owner's email
// only. Everyone else sees the journey and the qualitative (i) notes. Like the gate,
// this is a courtesy split: the figures still ship inside the page.
import React, { useEffect, useState } from "react";
import SkydoLogoBig from "../../skydo/components/Icons/SkydoLogoBig";

const KEY = "skydo-proto-access";
const VIEW_KEY = "skydo-proto-view";
const ACCESS_MS = 24 * 60 * 60 * 1000;
const FULL_VIEW_EMAILS = ["atishay@skydo.com", "atishay.jain@skydo.com"];

/** True when the person let in used an owner email: funnel slide and numbers shown. */
export function hasFullView(): boolean {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "full";
  } catch {
    return false;
  }
}

/** Access holds for 24 hours from the moment the email was accepted. The old "1" flag
 *  reads as a time in 1970, so anyone let in before this change is asked once more. */
function hasAccess(): boolean {
  try {
    const grantedAt = Number(window.localStorage.getItem(KEY));
    return grantedAt > 0 && Date.now() - grantedAt < ACCESS_MS;
  } catch {
    return false;
  }
}

function rememberAccess(email: string) {
  try {
    const full = FULL_VIEW_EMAILS.includes(email.trim().toLowerCase());
    window.localStorage.setItem(VIEW_KEY, full ? "full" : "limited");
    window.localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Private windows can refuse storage; the gate simply asks again next time.
  }
}

/** Forget access and reload, which lands back on the email screen. */
export function logout() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(VIEW_KEY);
  } catch {
    // nothing stored to clear
  }
  window.location.reload();
}

/** A Skydo work address: something before the @, and exactly the skydo.com domain. */
function isSkydoEmail(value: string) {
  return /^[^\s@]+@skydo\.com$/i.test(value.trim());
}

export function AccessGate({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(hasAccess);
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);

  // A tab left open past the 24 hours closes too: check every minute and on return.
  useEffect(() => {
    if (!open) return;
    const check = () => {
      if (!hasAccess()) setOpen(false);
    };
    const timer = window.setInterval(check, 60 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [open]);

  if (open) return <>{children}</>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSkydoEmail(email)) {
      rememberAccess(email);
      setOpen(true);
    } else {
      setError(true);
    }
  };

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit} noValidate>
        <SkydoLogoBig height={36} width={125} />
        <h1>Onboarding walkthrough</h1>
        <p className="gate-sub">Enter your work email to continue.</p>
        <label className="gate-label" htmlFor="gate-email">
          Work email
        </label>
        <input
          id="gate-email"
          className={`gate-input ${error ? "has-error" : ""}`}
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="name@skydo.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(false);
          }}
          aria-invalid={error}
          aria-describedby={error ? "gate-error" : undefined}
        />
        {error && (
          <p id="gate-error" className="gate-error" role="alert">
            Only for Skydo employees
          </p>
        )}
        <button type="submit" className="gate-btn" disabled={!email.trim()}>
          Continue
        </button>
      </form>
    </div>
  );
}
