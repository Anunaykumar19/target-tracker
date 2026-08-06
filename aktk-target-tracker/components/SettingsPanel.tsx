"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { ChannelRow, MonthlyTargetRow } from "@/lib/types";

export function SettingsPanel({ channels, targets, month, demoMode }: { channels: ChannelRow[]; targets: MonthlyTargetRow[]; month: string; demoMode: boolean }) {
  const router = useRouter();
  const [saving, setSaving] = useState("");
  const targetMap = new Map(targets.map((target) => [target.channel_slug, target]));

  async function saveTarget(event: FormEvent<HTMLFormElement>, slug: string) {
    event.preventDefault();
    setSaving(slug);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/targets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelSlug: slug,
          monthStart: month,
          goodTarget: Number(form.get("goodTarget")),
          decentTarget: Number(form.get("decentTarget")),
          fantasticTarget: Number(form.get("fantasticTarget")),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Save failed");
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving("");
    }
  }

  async function addChannel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving("new");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name")),
          handle: String(form.get("handle")),
          goodTarget: Number(form.get("goodTarget")),
          decentTarget: Number(form.get("decentTarget")),
          fantasticTarget: Number(form.get("fantasticTarget")),
          monthStart: month,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Add failed");
      event.currentTarget.reset();
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Add failed");
    } finally {
      setSaving("");
    }
  }

  return (
    <div className="settings-grid">
      <div className="settings-card">
        <h2>Monthly targets</h2>
        <p className="helper">Changes apply only to the selected month. The next month starts with each channel’s default targets.</p>
        {channels.filter((channel) => channel.active).map((channel) => {
          const target = targetMap.get(channel.slug);
          return (
            <form className="form-grid" key={channel.slug} onSubmit={(event: FormEvent<HTMLFormElement>) => saveTarget(event, channel.slug)}>
              <div className="field"><label>Channel</label><input value={channel.name} disabled /></div>
              <div className="field"><label>Good</label><input name="goodTarget" type="number" defaultValue={target?.good_target ?? channel.default_good_target} required /></div>
              <div className="field"><label>Decent</label><input name="decentTarget" type="number" defaultValue={target?.decent_target ?? channel.default_decent_target} required /></div>
              <div className="field"><label>Fantastic</label><input name="fantasticTarget" type="number" defaultValue={target?.fantastic_target ?? channel.default_fantastic_target} required /></div>
              <button className="button primary" disabled={demoMode || saving === channel.slug}>{saving === channel.slug ? "Saving..." : "Save"}</button>
            </form>
          );
        })}
      </div>
      <div className="settings-card">
        <h2>Add another channel</h2>
        <p className="helper">Use the exact YouTube handle. A channel is included in the next hourly sync automatically.</p>
        <form className="form-grid channels" onSubmit={addChannel}>
          <div className="field"><label>Name</label><input name="name" placeholder="Channel name" required /></div>
          <div className="field"><label>YouTube handle</label><input name="handle" placeholder="@handle" required /></div>
          <div className="field"><label>Good</label><input name="goodTarget" type="number" placeholder="5000000" required /></div>
          <div className="field"><label>Decent</label><input name="decentTarget" type="number" placeholder="6000000" required /></div>
          <div className="field"><label>Fantastic</label><input name="fantasticTarget" type="number" placeholder="8000000" required /></div>
          <button className="button primary" disabled={demoMode || saving === "new"}>{saving === "new" ? "Adding..." : "Add"}</button>
        </form>
      </div>
      <div className="settings-card">
        <h2>Long-form counting rule</h2>
        <p className="helper">Livestreams are always excluded. Videos longer than 3 minutes are counted automatically. Use the override menu on the dashboard to force include or force exclude any upload.</p>
      </div>
    </div>
  );
}
