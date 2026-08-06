"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function Header({ demoMode }: { demoMode: boolean }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  async function syncNow() {
    setSyncing(true);
    try {
      const response = await fetch("/api/cron/sync", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Sync failed");
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark">AK</span>
        <span>Target Tracker</span>
      </Link>
      <div className="top-actions">
        <Link className="button" href="/settings">Settings</Link>
        <button className="button" onClick={syncNow} disabled={syncing || demoMode}>
          {syncing ? "Syncing..." : demoMode ? "Demo mode" : "Sync now"}
        </button>
        <button className="button" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}
