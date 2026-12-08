"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import {
  changePassword,
  deleteAccount,
  requestReset,
  resetPassword,
  sendMessage,
  signIn,
  signUp,
  updateProfile,
  type FormState,
} from "@/app/account/actions";
import { Honeypot } from "./InnerCircleForm";
import { CONTACT_TOPICS } from "@/lib/site";

const idle: FormState = { ok: false, message: null };

export type PostingChoice = { handle: string; label: string };

function Msg({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p className={state.ok ? "form-msg form-msg--ok" : "form-msg form-msg--err"} role={state.ok ? "status" : "alert"}>
      {state.message}
    </p>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

function PostingSelect({ postings, value }: { postings: PostingChoice[]; value?: string | null }) {
  return (
    <Field label="Your posting" hint="Optional. Tells us which hour to write to you about first.">
      <select name="posting" defaultValue={value ?? ""} className="field__input">
        <option value="">Not yet chosen</option>
        {postings.map((p) => (
          <option key={p.handle} value={p.handle}>
            {p.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, idle);
  return (
    <form key={state.at} action={action} className="form">
      <Field label="Email">
        <input className="field__input" type="email" name="email" required autoComplete="email" defaultValue={state.values?.email} />
      </Field>
      <Field label="Password">
        <input className="field__input" type="password" name="password" required autoComplete="current-password" />
      </Field>
      {next && <input type="hidden" name="next" value={next} />}
      <Msg state={state} />
      <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
        {pending ? "Signing in" : "Sign in"}
      </button>
      <p className="form-fine">
        Forgotten your password? <Link href="/account/reset">Get a code by email</Link>.
      </p>
    </form>
  );
}

export function JoinForm({ postings, posting }: { postings: PostingChoice[]; posting?: string }) {
  const [state, action, pending] = useActionState(signUp, idle);
  const v = state.values;
  return (
    <form key={state.at} action={action} className="form">
      <Field label="Name">
        <input className="field__input" type="text" name="name" autoComplete="name" maxLength={80} defaultValue={v?.name} />
      </Field>
      <Field label="Email">
        <input className="field__input" type="email" name="email" required autoComplete="email" defaultValue={v?.email} />
      </Field>
      <Field label="Password" hint="At least 10 characters.">
        <input className="field__input" type="password" name="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <PostingSelect postings={postings} value={v ? v.posting : posting} />
      <label className="check">
        <input type="checkbox" name="innerCircle" defaultChecked={v ? v.innerCircle === "on" : true} />
        <span>Add me to the Inner Circle: opening news, sent rarely.</span>
      </label>
      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>
          I accept the <Link href="/terms">terms</Link> and have read the <Link href="/privacy">privacy notice</Link>.
        </span>
      </label>
      <Honeypot />
      <Msg state={state} />
      <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
        {pending ? "Opening your account" : "Open an account"}
      </button>
    </form>
  );
}

export function ProfileForm({
  postings,
  name,
  posting,
  innerCircle,
}: {
  postings: PostingChoice[];
  name: string;
  posting: string | null;
  innerCircle: boolean;
}) {
  const [state, action, pending] = useActionState(updateProfile, idle);
  return (
    <form action={action} className="form">
      <Field label="Name">
        <input className="field__input" type="text" name="name" defaultValue={name} autoComplete="name" maxLength={80} />
      </Field>
      <PostingSelect postings={postings} value={posting} />
      <label className="check">
        <input type="checkbox" name="innerCircle" defaultChecked={innerCircle} />
        <span>The Inner Circle: write to me about the opening.</span>
      </label>
      <Msg state={state} />
      <button type="submit" className="btn btn--ghost btn--start" disabled={pending}>
        {pending ? "Saving" : "Save"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, idle);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="form">
      <Field label="Current password">
        <input className="field__input" type="password" name="current" required autoComplete="current-password" />
      </Field>
      <Field label="New password" hint="At least 10 characters.">
        <input className="field__input" type="password" name="next" required minLength={10} autoComplete="new-password" />
      </Field>
      <Msg state={state} />
      <button type="submit" className="btn btn--ghost btn--start" disabled={pending}>
        {pending ? "Changing" : "Change password"}
      </button>
    </form>
  );
}

export function DeleteForm() {
  const [state, action, pending] = useActionState(deleteAccount, idle);
  return (
    <form action={action} className="form">
      <p className="small">
        This closes your account and removes your details and your place in the Inner Circle. It cannot be undone.
      </p>
      <Field label="Password, to confirm">
        <input className="field__input" type="password" name="password" required autoComplete="current-password" />
      </Field>
      <Msg state={state} />
      <button type="submit" className="btn btn--ghost btn--start btn--danger" disabled={pending}>
        {pending ? "Closing" : "Close my account"}
      </button>
    </form>
  );
}

export function ContactForm({ topic, email }: { topic?: string; email?: string }) {
  const [state, action, pending] = useActionState(sendMessage, idle);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  const v = state.values;
  const initial = (CONTACT_TOPICS as readonly string[]).includes(topic ?? "") ? topic : "General";
  return (
    <form key={state.at} ref={ref} action={action} className="form">
      <Field label="Name">
        <input className="field__input" type="text" name="name" required autoComplete="name" maxLength={120} defaultValue={v?.name} />
      </Field>
      <Field label="Email">
        <input className="field__input" type="email" name="email" required autoComplete="email" defaultValue={v?.email ?? email} />
      </Field>
      <Field label="About">
        <select name="topic" defaultValue={v?.topic ?? initial} className="field__input">
          {CONTACT_TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Message">
        <textarea
          className="field__input field__input--area"
          name="body"
          required
          minLength={10}
          maxLength={4000}
          rows={6}
          defaultValue={v?.body}
        />
      </Field>
      <label className="check">
        <input type="checkbox" name="no_ai" defaultChecked={v?.no_ai === "on"} />
        <span>Please do not use an AI tool to help draft the reply. (A person reads and approves every reply either way.)</span>
      </label>
      <Honeypot />
      <Msg state={state} />
      <button type="submit" className="btn btn--primary btn--start" disabled={pending}>
        {pending ? "Sending" : "Send"}
      </button>
    </form>
  );
}

export function ResetForm() {
  const [asked, ask, asking] = useActionState(requestReset, idle);
  const [state, action, pending] = useActionState(resetPassword, idle);
  const email = state.values?.email ?? asked.values?.email;
  if (!asked.ok && !state.message) {
    return (
      <form key={asked.at} action={ask} className="form">
        <Field label="Email" hint="We will send a six-digit code to the address on your account.">
          <input className="field__input" type="email" name="email" required autoComplete="email" defaultValue={email} />
        </Field>
        <Msg state={asked} />
        <button type="submit" className="btn btn--primary btn--block" disabled={asking}>
          {asking ? "Sending" : "Send me a code"}
        </button>
      </form>
    );
  }
  return (
    <form key={state.at} action={action} className="form">
      <Msg state={state.message ? state : asked} />
      <input type="hidden" name="email" value={email ?? ""} />
      <Field label="Code from the email">
        <input
          className="field__input field__input--code"
          type="text"
          name="code"
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
        />
      </Field>
      <Field label="New password" hint="At least 10 characters.">
        <input className="field__input" type="password" name="password" required minLength={10} autoComplete="new-password" />
      </Field>
      <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
        {pending ? "Saving" : "Set new password"}
      </button>
    </form>
  );
}
