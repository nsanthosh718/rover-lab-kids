# Rover Lab

A daily practice companion for SCAT-style reasoning. The child builds and upgrades a LEGO-style rover that explores a Mars story. The rover only progresses when he practices, and each session ends on a cliffhanger.

This repository holds **Milestone 1 (Skeleton)** of the build spec: an installable, offline-first PWA with no backend and no AI yet.

## What's in M1

| Spec item | Status |
|---|---|
| Daily session flow: briefing, 3 drill blocks, build challenge, explain-back, upgrade + cliffhanger | ✅ |
| Short mode (10 min): 1 mixed block, 1 build, 1 explain-back; counts fully for the streak | ✅ (manual button + parent-chosen weekdays) |
| Hard 30-minute cap | ✅ build is skipped after 22 min, explain-back after 26 min |
| Rover screen: name, color, LEGO-style rover, parts appear visually, idle and happy animations | ✅ |
| 50 hand-written items (17 math, 17 verbal, 16 reading) | ✅ `src/content/items.json` |
| Streak with flame, plus 2 freeze tokens per week | ✅ |
| Story: Mars Season 1, 8 chapters on every path (two choice points), 3 mission checks each | ✅ `src/content/story.json` |
| Local storage (IndexedDB) with JSON export/import | ✅ parent area |
| Parent check-in card after each session (today's explain-back + a dinner question) | ✅ |
| PIN-protected parent area (7-day table, subject bars, explain-backs, settings, data) | ✅ basic (full dashboard is M6) |
| Works offline | ✅ service worker precaches everything |

### Kept deliberately simple in M1 (replaced in later milestones)
- **Item selection** (`src/engine/drill.ts`): misses come back the next day, then unseen items near a per-subject target level, then the oldest-seen items. The target level moves ±1 per block toward ~75% success. **M2** replaces this with Elo mastery per sub-skill, Leitner boxes (1/3/7/14 days) and the error log.
- **Build challenge**: one puzzle type (rover command sequencing, including "fix the bug" levels), 8 levels. **M3** adds 3 types and 20 levels.
- **Explain-back feedback** (`src/engine/explain.ts`): an offline heuristic gives an effort star (enough words) and a clarity star (a reason word plus a reference to the question), with one kind tip. No numbers are ever shown to the child. **M4** adds AI evaluation through a proxy and keeps this as the fallback.
- **Rewards**: one rover part per completed session (10 parts), plus a patch for each chapter's mission checks. The weekly boss and the 1-in-5 surprise discovery come in **M5**.

## Story pacing
**Mars Season 1** has 8 chapters on every path. A session reads **2 beats**: one in the briefing and one as the cliffhanger. Each chapter has 6 beats (353–403 words), so a chapter lasts 3 sessions, and **the season lasts 24 sessions, about 3½ weeks of daily use**. Mission checks come at the end of every chapter.

| # | Chapter | Notes |
|---|---|---|
| 1 | The Hum Under the Dust | choice: Echo Canyon or the Lava Tube |
| 2 | Echo Canyon / The Lava Tube | two branches |
| 3 | Night Visitor | meets Skitter; prime-number "conversation" |
| 4 | The Scout | Dart the scout drone joins (earns the drone part); choice: Narrow Pass or Dune Sea |
| 5 | The Narrow Pass / The Dune Sea | two branches |
| 6 | The Builders' Workshop | the signal was a call for help; weight-limit math |
| 7 | Countdown at the Spire | harness design, cracked control crystal |
| 8 | The Great Disk | battery math; earns Skitter's Engineer Badge; Season 2 hook (Phobos) |

Branches rejoin after each choice, so the choice changes the chapter he reads but not the season's length. Two mission checks (chapters 6 and 8) are word problems, so they count toward math. If a saved game ran out of story, it continues automatically when new chapters ship.

## Running it

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests: content validity, puzzle solvability, streak/freezes, drill selection, storage round-trip
npm run build      # production build into dist/
npm run preview    # serve the production build
```

### Deploying to Vercel
The repo is ready for Vercel: `vercel.json` sets the build (`npm ci`, `npm run build`, output `dist/`) and the caching headers. The service worker and `index.html` are always revalidated, so updates reach the iPad, while hashed assets are cached for a year.

1. Sign in at vercel.com with GitHub and choose **Add New → Project**.
2. Import `rover-lab-kids`. Vercel reads the settings from `vercel.json`, so leave them as they are.
3. Choose the branch to deploy. Production uses the repo's default branch, so either merge this work into it first or set **Settings → Git → Production Branch** to this branch.
4. Click **Deploy**. Every push after that redeploys automatically.

No environment variables are needed in M1. When the AI layer arrives (M4), the API key will go in Vercel's environment variables for a server-side function, never in the app code.

### Putting it on the iPad
Open the Vercel URL (it's HTTPS, which offline mode needs) in **Safari** on the iPad, then choose **Share → Add to Home Screen**. After the first load it runs fully offline, and it picks up new versions the next time it opens online.

Notes for iPad:
- **Voice explain-back:** the mic button only appears where the browser supports speech recognition. Support in iPad Safari varies, so typing is always available. The on-screen keyboard's dictation key also works.
- **Data lives on the device**, in Safari's storage for the installed app. Use *Parent area → Export backup* now and then.

## Editing content
All content is plain JSON, validated at startup and by `npm test`:
- `src/content/items.json`: practice items. Fields: `id`, `subject` (`math` | `verbal` | `reading`), `skill`, `difficulty` (1–10), `prompt`, `choices`, `answer` (0-based index), `why` (the reasoning shown after a miss). Optional fields: `format: "compare"` with `columnA`/`columnB` for quantitative comparisons, `format: "analogy"`, and `passageId` for reading items.
- `src/content/story.json`: chapters, each with an even number of `beats`, one `missions` and one `dinner` entry per session, 2–3 `checks`, and either a `choice` (options point to the next chapter ids) or a `next` chapter id. `patch` names the reward part for finishing the chapter's checks. Use `{rover}` wherever the rover's name should go.
- `src/content/puzzles.json`: grid levels (`R` rover, `G` beacon, `#` rock, `.` ground). An optional `starter` program makes a "fix the bug" level. The tests check that every level is solvable within `maxCommands` and that each starter program is broken but fixable with one change.

Parents can also add items without rebuilding: *Parent area → Add practice items (JSON)* takes an array of items in the same format.

## Project layout
```
src/
  content/   items, story, puzzles (JSON) + validation
  engine/    pure logic: dates, streak, drill selection, puzzle simulator, explain heuristic, story, rewards
  storage/   IndexedDB (profile, sessions, attempts), export/import
  screens/   Home, Setup, Garage, Parent, session/ (Session, Build, Explain)
  components/ Rover (SVG), QuestionCard, Streak
tests/       vitest suites
```

## Privacy
There are no accounts, analytics or network calls in M1. Everything stays in IndexedDB on the device. The parent PIN is a gate to keep the child out, not real security.
