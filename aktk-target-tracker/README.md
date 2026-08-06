# AKTK Target Tracker

A private, responsive YouTube dashboard for AKTK, AKTK Unfiltered, and LOL Patrol.

## What it tracks

- Only standard long-form videos uploaded during the selected calendar month.
- Livestreams are excluded.
- Videos of 3 minutes or less are excluded automatically as a practical Shorts filter.
- Every video has a manual Auto, Force include, or Force exclude control.
- Current views for videos from older months keep updating.
- Good, Decent, and Fantastic targets are stored separately for every channel and month.
- Remaining views, current daily pace, required daily pace, projected month-end views, average views per video, and contribution by video.
- Shared-password access for the team.
- Automatic target reset on the first day of each month.
- Hourly sync through GitHub Actions, or Vercel Cron on a Vercel Pro plan.

## Default channels and targets

| Channel | Handle | Good | Decent | Fantastic |
| --- | --- | ---: | ---: | ---: |
| AKTK | @aktk | 5,000,000 | 6,000,000 | 8,000,000 |
| AKTK Unfiltered | @AKTKunfiltered | 5,000,000 | 6,000,000 | 8,000,000 |
| LOL Patrol | @aktkmemes | 4,000,000 | 5,000,000 | 7,000,000 |

Video colors:

- Green: 300,000 views or more.
- Yellow: 100,000 to 299,999 views.
- Red: below 100,000 views.

## Local demo

1. Copy `.env.example` to `.env.local`.
2. Keep `DEMO_MODE=true`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000` and use the password set in `.env.local`.

## Production setup

### 1. Create a Supabase project

Open the Supabase SQL Editor and run `sql/schema.sql`.

Copy the Project URL and service role key into:

```env
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Never expose the service role key in a variable beginning with `NEXT_PUBLIC_`.

### 2. Create a YouTube Data API key

In Google Cloud Console:

1. Create or select a project.
2. Enable YouTube Data API v3.
3. Create an API key.
4. Restrict the key to YouTube Data API v3.
5. Put it in `YOUTUBE_API_KEY`.

OAuth is not required because the tracker reads public upload metadata and public statistics.

### 3. Set secrets

Use long random values:

```env
DEMO_MODE=false
DASHBOARD_PASSWORD=your-shared-team-password
SESSION_SECRET=a-long-random-secret
CRON_SECRET=a-separate-long-random-secret
YOUTUBE_API_KEY=...
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### 4. Deploy to Vercel

Import the GitHub repository into Vercel and add every environment variable above. Deploy the project.

### 5. Enable hourly updates

#### Free Vercel hosting with GitHub Actions

Keep `.github/workflows/hourly-sync.yml` in the repository. Add these GitHub repository secrets:

- `APP_URL`: your production Vercel URL, such as `https://your-project.vercel.app`
- `CRON_SECRET`: the same value used in Vercel

The workflow calls the sync endpoint at minute 17 of every hour. It can also be run manually from the Actions tab.

#### Vercel Pro alternative

Rename `vercel.pro.json.example` to `vercel.json` and redeploy. Vercel will call the sync endpoint hourly. Keep `CRON_SECRET` configured in Vercel.

Do not use the hourly `vercel.json` on a Vercel Hobby plan because Hobby supports only daily cron execution.

## First live sync

After deployment, log in and press **Sync now**. The first sync resolves each handle, imports eligible videos from the current month, stores them, and updates all previously stored video statistics.

## Monthly logic

The reporting timezone is Asia/Kolkata. A video belongs to a month based on its YouTube `publishedAt` timestamp converted to that timezone. Targets reset automatically by creating a new monthly target row from the channel defaults. Reports from older months remain live because stored video view counts continue to update each hour.

## API usage

The app uses low-cost YouTube Data API methods:

- `channels.list` to resolve each handle and uploads playlist.
- `playlistItems.list` to discover current-month uploads.
- `videos.list` in batches of up to 50 to refresh video details and statistics.

This stays far below the standard daily quota for normal channel volumes.

## Important Shorts limitation

The public YouTube Data API does not provide a definitive `isShort` field or video aspect ratio. The tracker therefore treats videos of 3 minutes or less as Shorts by default. Use the manual override for any unusual horizontal video under 3 minutes or any vertical video that should not be counted.
