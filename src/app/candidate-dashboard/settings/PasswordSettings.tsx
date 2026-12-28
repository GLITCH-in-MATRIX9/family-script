"use client";

import { useState, type FormEvent } from "react";
import PasswordMeter from "@/app/components/auth/forms/PasswordMeter";
import { authClient } from "@/lib/auth/client";
import { passwordStrength } from "@/lib/auth/password-strength";

export default function PasswordSettings({ name, email }: { name: string; email: string }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const strength = passwordStrength(password, { name, email, currentPassword: current });
  const ready = current && strength.valid && password === confirm && !busy;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await authClient.changePassword({ currentPassword: current, newPassword: password });
      if (result.error) {
        setMessage("Could not change your password. Check your current password and try again.");
        return;
      }
      setCurrent("");
      setPassword("");
      setConfirm("");
      setMessage("Password updated.");
    } catch {
      setMessage("Unable to change your password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setMessage("")} className="mt-4 rounded-2xl border border-white/10 bg-[#1b0b14] p-5">
      <h2 className="futura-medium text-lg">Change password</h2>
      <fieldset disabled={busy} className="mt-4 grid gap-4 md:grid-cols-3">
        {([
          ["Current password", current, setCurrent],
          ["New password", password, setPassword],
          ["Confirm new password", confirm, setConfirm],
        ] as const).map(([label, value, update], index) => (
          <div key={label} className="grid content-start gap-2">
            <label className="text-sm">
              {label}
              <input type="password" required value={value} onChange={event => update(event.target.value)}
                autoComplete={index === 0 ? "current-password" : "new-password"}
                aria-describedby={index === 1 ? "password-strength" : undefined}
                className="mt-2 block w-full rounded-xl border border-white/20 bg-black/20 px-4 py-3 text-base" />
            </label>
            {index === 1 && <PasswordMeter strength={strength} />}
            {index === 2 && confirm && password !== confirm && <p className="text-sm text-[#ffb4b4]">Passwords do not match.</p>}
          </div>
        ))}
      </fieldset>
      <p role="status" className="mt-3 text-sm">{message}</p>
      <button disabled={!ready} className="mt-2 rounded-full bg-[#811f47] px-6 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? "Updating..." : "Update password"}
      </button>
    </form>
  );
}
