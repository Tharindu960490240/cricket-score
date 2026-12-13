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
- **MongoDB** replaces Upstash Redis for online storage.

## Deploy on Vercel with MongoDB Atlas (free)

### 1. Create the database
1. Go to **mongodb.com/cloud/atlas** and sign up (free).
2. Create a cluster and choose the **free M0** plan. Pick the AWS **Sydney (ap-southeast-2)** region.
3. **Database Access** → **Add New Database User** → choose a username and password → role
   *Read and write to any database*.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`).
   Vercel's servers don't have fixed addresses, so this is needed.
5. **Database** → **Connect** → **Drivers** → copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Replace `PASSWORD` with the password from step 3.

### 2. Set up Vercel
1. Put this folder in a GitHub repository (or run `npx vercel` inside it).
2. vercel.com → **Add New → Project** → import it → **Deploy**.
3. Project → **Settings → Environment Variables**, add:
   | Name | Value |
   |---|---|
   | `MONGODB_URI` | the connection string from step 1.5 |
   | `ADMIN_PASSWORD` | a password only the scorer knows |
   | `MONGODB_DB` | *(optional)* database name, default `cricket` |
4. **Deployments → Redeploy** so the settings take effect.
5. You can remove the old Upstash Redis integration from the project once everything works.

### Moving your old tournament from Upstash
Open `/admin` on the **same phone** you scored on before and log in. The tournament saved on that
phone uploads to MongoDB automatically. For older tournaments, open them on the old version first and use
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
Then open `http://localhost:3000/admin`. This uses the same MongoDB as your live site, so test with a
separate test tournament and delete it afterwards. Never upload `.env.local` to GitHub.

## Files
- `index.html` – page shell
- `styles.css` – all styles (Material Design)
- `app.js` – the app: scoring, live pages and big screen
- `api/state.js` – read tournaments (public) and save them (admin), stored in MongoDB
- `api/login.js` – admin password check
- `api/_lib.js` – MongoDB connection and login tokens
- `vercel.json` – makes `/admin` and `/tv` open the app
- `package.json` – installs the MongoDB driver
