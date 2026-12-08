"use client";

import { useActionState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { joinInnerCircle, type FormState } from "@/app/account/actions";

const idle: FormState = { ok: false, message: null };

/** Hidden from people, tempting to bots: a filled "company" field means the post is dropped. */
export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Company
        <input type="text" name="company" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

type Props = { label?: string; compact?: boolean; posting?: string; source?: string };

export function InnerCircleForm({ label = "Join", compact = false, posting, source = "site" }: Props) {
  const [state, action, pending] = useActionState(joinInnerCircle, idle);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="stack stack--tight">
      <form ref={formRef} action={action} className={compact ? "line-form line-form--compact" : "line-form"}>
        <input type="email" name="email" required placeholder="Email address" aria-label="Email address" autoComplete="email" />
        {posting && <input type="hidden" name="posting" value={posting} />}
        <input type="hidden" name="source" value={source} />
        <Honeypot />
        <button type="submit" disabled={pending}>
          {pending ? "Joining" : label}
        </button>
      </form>
      {state.message ? (
        <p className="form-msg" role="status">
          {state.message}
        </p>
      ) : (
        <p className="form-fine">
          Opening news only, sent rarely. See the <a href="/privacy">privacy notice</a>.
        </p>
      )}
    </div>
  );
}

// The footer carries the sign-up on every page except home and the Inner Circle page, which have their own.
export function FooterInnerCircle() {
  const path = usePathname();
  if (path === "/" || path === "/inner-circle") return null;
  return (
    <div className="stack stack--tight">
      <div className="eyebrow">The Inner Circle</div>
      <InnerCircleForm label="Join" compact source="footer" />
    </div>
  );
}
