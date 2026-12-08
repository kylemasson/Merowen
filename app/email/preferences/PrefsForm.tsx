"use client";

import { useActionState } from "react";
import { savePrefs, type PrefsState } from "./actions";

const idle: PrefsState = { ok: false, message: null };

export function PrefsForm({ token, letters, paused }: { token: string; letters: boolean; paused: boolean }) {
  const [state, action, pending] = useActionState(savePrefs, idle);
  return (
    <div className="stack stack--lg">
      <form action={action} className="form">
        <input type="hidden" name="t" value={token} />
        <label className="check">
          <input type="checkbox" name="letters" defaultChecked={letters} />
          <span>Inner Circle letters: opening news, sent rarely.</span>
        </label>
        <label className="check">
          <input type="checkbox" name="paused" defaultChecked={paused} />
          <span>Pause everything except account emails.</span>
        </label>
        {state.message && (
          <p className={state.ok ? "form-msg form-msg--ok" : "form-msg form-msg--err"} role="status">
            {state.message}
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--start" disabled={pending}>
          {pending ? "Saving" : "Save"}
        </button>
      </form>
      <form action={action}>
        <input type="hidden" name="t" value={token} />
        <input type="hidden" name="all" value="1" />
        <button type="submit" className="btn btn--ghost btn--start" disabled={pending}>
          Unsubscribe from everything
        </button>
      </form>
    </div>
  );
}
