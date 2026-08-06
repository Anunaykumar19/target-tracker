"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: form.get("password") }),
    });
    const result = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(result.error ?? "Login failed");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="field"><label htmlFor="password">Shared team password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      {error ? <div className="error">{error}</div> : null}
      <button className="button primary" disabled={loading}>{loading ? "Opening..." : "Open dashboard"}</button>
    </form>
  );
}
