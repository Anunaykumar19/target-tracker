"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ChangeEvent } from "react";
import { formatDateIST, formatDuration } from "@/lib/date";
import { fullNumber, percent } from "@/lib/format";
import type { DashboardVideo } from "@/lib/types";

type VideoTableRow = DashboardVideo & { channelName: string };

export function VideoTable({ videos, demoMode }: { videos: VideoTableRow[]; demoMode: boolean }) {
  const router = useRouter();
  const [updating, setUpdating] = useState<string | null>(null);

  async function updateOverride(videoId: string, value: string) {
    setUpdating(videoId);
    try {
      const manualInclude = value === "auto" ? null : value === "include";
      const response = await fetch(`/api/admin/videos/${videoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manualInclude }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Update failed");
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Update failed");
    } finally {
      setUpdating(null);
    }
  }

  if (!videos.length) return <div className="settings-card helper">No uploads were found for this month.</div>;

  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Video</th><th>Channel</th><th>Views</th><th>Performance</th><th>Contribution</th><th>Count status</th><th>Override</th></tr></thead>
        <tbody>
          {videos.map((video) => (
            <tr key={video.video_id}>
              <td>
                <a className="video-cell" href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer">
                  {video.thumbnail_url ? <Image className="thumbnail" src={video.thumbnail_url} alt="" width={224} height={126} unoptimized /> : <div className="thumbnail" />}
                  <div><div className="video-title">{video.title}</div><div className="video-meta">{formatDateIST(video.published_at)} · {formatDuration(video.duration_seconds)}</div></div>
                </a>
              </td>
              <td><strong>{video.channelName}</strong></td>
              <td><strong>{fullNumber(Number(video.view_count))}</strong></td>
              <td><span className={`dot ${video.performance}`} />{video.performance === "green" ? "300K+" : video.performance === "yellow" ? "100K to 300K" : "Below 100K"}</td>
              <td>{video.included ? percent(video.contributionPercent) : "0%"}</td>
              <td><span className={video.included ? "counted" : "not-counted"}>{video.included ? "Counted" : video.is_livestream ? "Livestream" : "Excluded"}</span></td>
              <td>
                <select
                  className="override-select"
                  value={video.manual_include === null ? "auto" : video.manual_include ? "include" : "exclude"}
                  disabled={updating === video.video_id || demoMode}
                  onChange={(event: ChangeEvent<HTMLSelectElement>) => updateOverride(video.video_id, event.target.value)}
                >
                  <option value="auto">Auto</option>
                  <option value="include">Force include</option>
                  <option value="exclude">Force exclude</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
