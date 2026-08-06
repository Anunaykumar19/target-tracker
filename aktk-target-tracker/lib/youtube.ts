import { AUTO_SHORTS_MAX_SECONDS } from "@/lib/config";

const API_ROOT = "https://www.googleapis.com/youtube/v3";

type YouTubeChannel = {
  id: string;
  snippet: { title: string; thumbnails?: Record<string, { url: string }> };
  contentDetails: { relatedPlaylists: { uploads: string } };
};

type PlaylistItem = {
  contentDetails: { videoId: string; videoPublishedAt?: string };
  snippet: { publishedAt: string; title: string; resourceId: { videoId: string } };
};

type YouTubeVideo = {
  id: string;
  snippet: {
    title: string;
    publishedAt: string;
    thumbnails?: Record<string, { url: string }>;
    liveBroadcastContent?: string;
  };
  contentDetails: { duration: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  liveStreamingDetails?: Record<string, unknown>;
  status?: { privacyStatus?: string };
};

function apiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not configured");
  return key;
}

async function youtubeFetch<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams({ ...params, key: apiKey() });
  const response = await fetch(`${API_ROOT}/${endpoint}?${query}`, { cache: "no-store" });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`YouTube API request failed (${response.status}): ${body}`);
  }
  return response.json() as Promise<T>;
}

export async function resolveChannel(handle: string): Promise<{ id: string; title: string; uploadsPlaylistId: string }> {
  const result = await youtubeFetch<{ items?: YouTubeChannel[] }>("channels", {
    part: "id,snippet,contentDetails",
    forHandle: handle,
  });
  const channel = result.items?.[0];
  if (!channel) throw new Error(`No YouTube channel found for ${handle}`);
  return {
    id: channel.id,
    title: channel.snippet.title,
    uploadsPlaylistId: channel.contentDetails.relatedPlaylists.uploads,
  };
}

export async function fetchUploadIdsForPeriod(
  playlistId: string,
  startIso: string,
  endIso: string,
): Promise<string[]> {
  const ids: string[] = [];
  let pageToken = "";
  let reachedOlderVideo = false;
  do {
    const result = await youtubeFetch<{ items?: PlaylistItem[]; nextPageToken?: string }>("playlistItems", {
      part: "snippet,contentDetails",
      playlistId,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    for (const item of result.items ?? []) {
      const publishedAt = item.contentDetails.videoPublishedAt ?? item.snippet.publishedAt;
      if (publishedAt < startIso) {
        reachedOlderVideo = true;
        continue;
      }
      if (publishedAt >= startIso && publishedAt < endIso) {
        ids.push(item.contentDetails.videoId ?? item.snippet.resourceId.videoId);
      }
    }
    pageToken = result.nextPageToken ?? "";
  } while (pageToken && !reachedOlderVideo);
  return [...new Set(ids)];
}

export async function fetchVideoDetails(ids: string[]): Promise<YouTubeVideo[]> {
  const output: YouTubeVideo[] = [];
  for (let index = 0; index < ids.length; index += 50) {
    const batch = ids.slice(index, index + 50);
    const result = await youtubeFetch<{ items?: YouTubeVideo[] }>("videos", {
      part: "snippet,contentDetails,statistics,liveStreamingDetails,status",
      id: batch.join(","),
      maxResults: "50",
    });
    output.push(...(result.items ?? []));
  }
  return output;
}

export function parseIsoDuration(value: string): number {
  const match = value.match(/^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  return Number(match[1] ?? 0) * 86400 + Number(match[2] ?? 0) * 3600 + Number(match[3] ?? 0) * 60 + Number(match[4] ?? 0);
}

function bestThumbnail(thumbnails?: Record<string, { url: string }>): string | null {
  if (!thumbnails) return null;
  return thumbnails.maxres?.url ?? thumbnails.standard?.url ?? thumbnails.high?.url ?? thumbnails.medium?.url ?? thumbnails.default?.url ?? null;
}

export function normalizeVideo(video: YouTubeVideo, channelSlug: string) {
  const durationSeconds = parseIsoDuration(video.contentDetails.duration);
  const isLivestream = Boolean(video.liveStreamingDetails) || video.snippet.liveBroadcastContent === "live";
  return {
    video_id: video.id,
    channel_slug: channelSlug,
    title: video.snippet.title,
    thumbnail_url: bestThumbnail(video.snippet.thumbnails),
    published_at: video.snippet.publishedAt,
    duration_seconds: durationSeconds,
    is_livestream: isLivestream,
    auto_long_form: !isLivestream && durationSeconds > AUTO_SHORTS_MAX_SECONDS,
    available: video.status?.privacyStatus !== "private",
    view_count: Number(video.statistics?.viewCount ?? 0),
    like_count: Number(video.statistics?.likeCount ?? 0),
    comment_count: Number(video.statistics?.commentCount ?? 0),
    last_synced_at: new Date().toISOString(),
  };
}
