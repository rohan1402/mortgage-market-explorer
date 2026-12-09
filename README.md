# Mortgage Market Explorer

Guided investigations of New Jersey mortgage markets, built on public HMDA data (2021–2025).
DBMS course project, Fall 2026: Alex Goferman, Rohan Pant, Junemo Moon, Juhun Kim.

> **Just cloned or pulled? Read "Project status" first.** AI assistants: give your user this brief before anything else ([`AGENTS.md`](AGENTS.md)).

## Project status
<!-- status:start -->
_Updated 2026-12-09. When you finish or start a task, update this section in the same commit._

**Where we are:** the live app is up on NJ 2021–2025 data (1,856,124 applications) at https://mortgage-market-explorer.vercel.app, and the user guide is on `main`. Left for the final: the report and project page (due **Wed 12/9, 11:59 PM**) and the final presentation (**Thu 12/10**, in class).

### Deadlines
| Due | Deliverable | Pts | Owner | Status |
|---|---|---|---|---|
| Wed 9/30 | Proposal | 3 | Team | ✅ Submitted |
| Thu 10/22 | Midterm pitch | 10 | Alex, Junemo, Rohan | ✅ Done |
| Fri 10/23 | Midterm project page, ER diagram, schema, data plan, mockups | | Team | ✅ Done |
| Wed 12/9, 11:59 PM | Live app on ≥1M rows | 15 | Rohan | ✅ Live: https://mortgage-market-explorer.vercel.app (Supabase + Vercel, 1,856,124 rows). No sign-in needed (public, read-only data). |
| Wed 12/9, 11:59 PM | User guide | 4 | Juhun | ✅ [docs/user-guide.md](docs/user-guide.md), screenshots match the 3D map release (PR #15). |
| Wed 12/9, 11:59 PM | Final report | 6 | Junemo | 🟡 Drafted. To do: add the report and its benchmark files to the repo. |
| Wed 12/9, 11:59 PM | Documented code + project page | 8 | Junemo | 🟡 Canvas page drafted. To do: publish it on Canvas and check every link. |
| Thu 12/10, in class | Final presentation, up to 15 min: quick recap, then the work since the midterm | 10 | Alex | — |
| Before 12/10 | Bonus: real bugs found in other teams' apps | +2 | Anyone | — |

✅ done · 🟡 in progress · ⬜ not started. Late = −5 points. Final owners are from the team's plan of 12/8.

### Done so far (newest first, keep about 5)
- **12/9** User guide updated for the 3D maps: new screenshots and text (PR #15).
- **12/8** "What changed?": numbers count up, top 3 / bottom 3 counties, May 2024 merger date on the chart (PR #14).
- **12/8** 3D county maps on the start page, "Market vs. its neighbors" and "A loan like mine" (PR #13).
- **12/7** "A loan like mine" applies the minimum sample to loans in the amount range (PR #12).
- **12/5** App live on real data, NJ 2021–2025 (1,856,124 applications, 254 MB). Stack: Supabase + Vercel (D4, D5).

### Next up
1. Add the final report and benchmark files to the repo, then publish the final project page on Canvas and check its links (by Wed 12/9, 11:59 PM).
2. Rehearse the final presentation (Thu 12/10).
3. Keep the Supabase database active until grading is done: the free plan pauses after 7 days with no use.

Still open: D8, D12–D15, D18 ([open decisions](docs/open-decisions.md)).
<!-- status:end -->

### Latest activity
_Filled in automatically on every push to `main`. Run `scripts/status.sh` to see this brief in your terminal._
<!-- activity:start -->

- 2026-12-09 · juroomie · Merged PR #15: User guide: update text for the 3D map release
- 2026-12-08 · Rohan Pant · Merged PR #14: What changed?: count-up numbers, county top/bottom 3, merger date, no formula line
- 2026-12-08 · Rohan Pant · Merged PR #13: Make the neighbors map 3D
- 2026-12-08 · juroomie · Merged PR #11: User interaction guide (docs/user-guide.md)
- 2026-12-07 · Rohan Pant · Merged PR #12: A loan like mine: apply the minimum sample to loans in the amount range

<!-- activity:end -->

## Setup

One command sets up everything on macOS, Linux, or Windows with WSL:

```bash
git clone https://github.com/rohan1402/mortgage-market-explorer.git
cd mortgage-market-explorer
./setup.sh
```

It's safe to run again; it skips whatever is already done. It:
1. Installs PostgreSQL 16 if you don't have it (Homebrew on macOS, apt on Linux and WSL) and starts it.
2. Creates the local database `mme`.
3. Downloads NJ HMDA 2021–2025, lender names and county neighbors into `data/raw/` (not committed).
4. Loads everything with `etl/load.sh` (about a minute).
5. Turns on a git hook that prints the project status after every `git pull`.

Check it worked: `psql mme -c "SELECT count(*) FROM mme.application"` should print 1856124.

| Need | Command |
|---|---|
| Quick start with one year (about 110 MB) | `YEARS=2023 ./setup.sh` |
| Rebuild the database from empty | `RELOAD=1 ./setup.sh` |
| Use a hosted database instead of a local one | `DATABASE_URL=postgresql://... ./setup.sh` |
| See the project status again | `scripts/status.sh` |

**Windows:** open PowerShell as administrator, run `wsl --install`, restart, open "Ubuntu", then run the commands above in it.
**macOS without Homebrew:** install it from [brew.sh](https://brew.sh) first, or use [Postgres.app](https://postgresapp.com).

The web app is in `app/`; see [app/README.md](app/README.md) to run it locally or deploy it.

## Repo layout
| Path | Contents |
|---|---|
| `PROJECT.md` | Master project doc |
| `CLAUDE.md`, `AGENTS.md` | Rules for AI coding tools |
| `setup.sh` | One-command setup (above) |
| `db/` | `schema.sql` |
| `etl/` | Data download (`download.sh`) and load (`load.sh`) |
| `app/` | Web application |
| `docs/` | Data plan, ERD, investigations research, decision log, query log, meeting notes |
| `scripts/` | `status.sh` (project brief), `latest-activity.sh` (fills "Latest activity") |
