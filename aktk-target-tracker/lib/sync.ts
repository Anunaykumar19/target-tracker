import { currentMonthIST, monthBoundsUtc } from "@/lib/date";
import {
  ensureMonthlyTargets,
  getActiveChannels,
  getAllKnownVideoIds,
  insertRows,
  isDemoMode,
  patchRows,
  seedDefaultChannels,
} from "@/lib/db";
import type { SyncRunRow, VideoRow } from "@/lib/types";
import { fetchUploadIdsForPeriod, fetchVideoDetails, normalizeVideo, resolveChannel } from "@/lib/youtube";

export async function syncAllChannels(): Promise<Record<string, unknown>> {
  if (isDemoMode()) throw new Error("Sync is disabled in DEMO_MODE");
  const [run] = await insertRows<SyncRunRow>("sync_runs", {
    started_at: new Date().toISOString(),
    status: "running",
    details: {},
  });
  try {
    await seedDefaultChannels();
    const monthStart = currentMonthIST();
    await ensureMonthlyTargets(monthStart);
    const { startIso, endIso } = monthBoundsUtc(monthStart);
    const channels = await getActiveChannels();
    let discovered = 0;

    for (const channel of channels) {
      const resolved = await resolveChannel(channel.handle);
      await patchRows(`channels?slug=eq.${encodeURIComponent(channel.slug)}`, {
        name: channel.name || resolved.title,
        youtube_channel_id: resolved.id,
        uploads_playlist_id: resolved.uploadsPlaylistId,
        updated_at: new Date().toISOString(),
      });
      const currentIds = await fetchUploadIdsForPeriod(resolved.uploadsPlaylistId, startIso, endIso);
      discovered += currentIds.length;
      if (currentIds.length) {
        const details = await fetchVideoDetails(currentIds);
        const rows = details.map((video) => normalizeVideo(video, channel.slug));
        await insertRows<VideoRow>("videos", rows, { onConflict: "video_id" });
      }
    }

    const knownIds = await getAllKnownVideoIds();
    const knownDetails = await fetchVideoDetails(knownIds);
    if (knownDetails.length) {
      const slugByVideo = new Map<string, string>();
      const existing = await Promise.all(
        channels.map(async (channel) => {
          const rows = await import("@/lib/db").then(({ selectRows }) =>
            selectRows<Pick<VideoRow, "video_id" | "channel_slug">>(
              `videos?select=video_id,channel_slug&channel_slug=eq.${encodeURIComponent(channel.slug)}&limit=10000`,
            ),
          );
          return rows;
        }),
      );
      existing.flat().forEach((row) => slugByVideo.set(row.video_id, row.channel_slug));
      const updates = knownDetails
        .map((video) => {
          const slug = slugByVideo.get(video.id);
          return slug ? normalizeVideo(video, slug) : null;
        })
        .filter((row): row is ReturnType<typeof normalizeVideo> => Boolean(row));
      if (updates.length) await insertRows<VideoRow>("videos", updates, { onConflict: "video_id" });
    }

    const details = {
      month: monthStart,
      channels: channels.length,
      currentMonthVideosFound: discovered,
      knownVideosUpdated: knownDetails.length,
    };
    await patchRows(`sync_runs?id=eq.${run.id}`, {
      status: "success",
      completed_at: new Date().toISOString(),
      details,
    });
    return details;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await patchRows(`sync_runs?id=eq.${run.id}`, {
      status: "error",
      completed_at: new Date().toISOString(),
      error: message,
    });
    throw error;
  }
}
