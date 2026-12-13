# Backyard Cricket Scorer

Live cricket scoring for friendly and club tournaments.

- **/** – public live scores: live matches, ball-by-ball, scorecards, ladder, stats and team lists.
  Anyone with the link can watch. Nobody can change anything.
- **/admin** – organiser only (password). Set up tournaments, squads and matches, and score ball by ball.
- **/tv** – big-screen scoreboard for a TV or laptop. Updates by itself.

## What's new in version 6
- **Squads:** add every player to each team when you set up the tournament.
- **Playing list per match:** before each match, tap to choose who's playing (or add someone new).
- **Tap to pick players:** openers, the opening bowler, each new bowler and each new batter are picked
  by tapping names. The bowler who bowled the last over can't be picked for the next one.
- **During a match:**
  - **⇄ Swap strike** – fix who's facing.
  - **Change bowler** – for an injury or a mistake. The new bowler finishes the over.
  - **Change batter** – *Retired hurt* (not a wicket, and they can come back later) or
    *Wrong player* (moves the runs and balls to the right person).
  - **Players** – add a late arrival, rename someone, or take out someone who hasn't batted or bowled.
  - **Wicket** – the fielder can be picked by tapping their name.
- **Postgres** (Neon on Vercel) replaces Upstash Redis for online storage.

## Deploy on Vercel with Postgres (Neon, free)

### 1. Add the database
1. Open your project on **vercel.com** → **Storage** → **Create Database** (or **Marketplace**).
2. Choose **Neon** (Serverless Postgres) → free plan → region **Sydney** if offered.
3. Connect it to this project with all environments ticked. Vercel adds `DATABASE_URL`
   (and `POSTGRES_URL`) to the project's environment variables for you.

Using another Postgres instead (Supabase, Railway, your own server)? Add its connection string yourself
as `DATABASE_URL` under **Settings → Environment Variables**. SSL is used automatically.

The app creates its table (`tournaments`) on first use, so there's nothing to set up inside the database.

### 2. Settings and files
1. **Settings → Environment Variables:** make sure `ADMIN_PASSWORD` is there (a password only the scorer knows).
2. Upload the new files: push them to your GitHub repository, or run `npx vercel --prod` in the folder.
3. **Deployments → Redeploy** if you added the database or settings after the last deploy.
4. Check `https://your-app.vercel.app/api/state` shows `{"index":[],"latest":null}`.
5. Once everything works you can remove the old **Upstash Redis** database and its `KV_...` variables.

### Moving your old tournament from Upstash
Open `/admin` on the **same phone** you scored on before and log in. The tournament saved on that
phone uploads to Postgres automatically. For older tournaments, open them on the old version first and use
**Backup → Copy backup**, then **Restore backup** on the new version.

## On match day
1. Open `https://your-app.vercel.app/admin` on the scorer's phone and log in (stays logged in for 30 days).
2. Check squads under **Teams & players**, then tap **New match** and choose who's playing.
3. Share `https://your-app.vercel.app/` in your group chat. Open `https://your-app.vercel.app/tv` on the TV.
4. If the signal drops, keep scoring. Balls are saved on the phone and sent when it reconnects.

## Run it on your computer
```
npm install
npm i -g vercel
vercel link
vercel env pull .env.local
vercel dev
```
Then open `http://localhost:3000/admin`. This uses the same database as your live site, so test with a
separate test tournament and delete it afterwards. Never upload `.env.local` to GitHub.

## Files
- `index.html` – page shell
- `styles.css` – all styles (Material Design)
- `app.js` – the app: scoring, live pages and big screen
- `api/state.js` – read tournaments (public) and save them (admin), stored in Postgres
- `api/login.js` – admin password check
- `api/_lib.js` – Postgres connection (creates the table) and login tokens
- `vercel.json` – makes `/admin` and `/tv` open the app
- `package.json` – installs the Postgres driver (`pg`)
