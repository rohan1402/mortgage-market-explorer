# Mortgage Market Explorer

Guided investigations of New Jersey mortgage markets, built on public HMDA data (2021–2025).
DBMS course project, Fall 2026: Alex Goferman, Rohan Pant, Junemo Moon, Juhun Kim.

> **Just cloned or pulled? Read "Project status" first.** AI assistants: give your user this brief before anything else ([`AGENTS.md`](AGENTS.md)).

## Project status
<!-- status:start -->
_Updated 2026-12-10. When you finish or start a task, update this section in the same commit._

**Where we are:** the public read-only app is live at https://mortgage-market-explorer.vercel.app (Supabase + Vercel, NJ HMDA 2021–2025, 1,856,124 applications). The user guide, final report, final page and scale benchmarks are on main (PRs #11, #15, #16). What's left: post the app link on Canvas (Thu 12/10, 5 PM), the presentation, and the codebase, project page and user guide on Canvas (Fri 12/11, 11:59 PM).

### Deadlines
| Due | Deliverable | Pts | Owner | Status |
|---|---|---|---|---|
| Wed 9/30 | Proposal | 3 | Team | ✅ Submitted |
| Thu 10/22 | Midterm pitch | 10 | Alex, Junemo, Rohan | ✅ Done |
| Fri 10/23 | Midterm project page: ER diagram, schema, data plan, mockups | 7 + 3 + 4 | Team | ✅ Done ([ERD](docs/erd.md), [schema](db/schema.sql), [data plan](docs/data-plan.md), [midterm page](docs/midterm-page.md)) |
| **Thu 12/10, 5:00 PM** | Working app, link posted on Canvas and open to the class | 15 | Rohan | ✅ Live: https://mortgage-market-explorer.vercel.app. No sign-in needed (public, read-only data). Post the link on Canvas. |
| **Thu 12/10 or Fri 12/11** (our slot) | Final presentation | 10 | Alex | 🟡 Deck in progress |
| **Fri 12/11, 11:59 PM** | Codebase + project page | 8 | Junemo | 🟡 Code, [final report](docs/final-report.md) and [final page](docs/final-page.md) on main. December 10 validation refresh prepared; publish the updated page on Canvas. |
| **Fri 12/11, 11:59 PM** | User interaction guide | 4 | Juhun | ✅ [User guide](docs/user-guide.md) with 13 screenshots (PRs #11, #15) |
| Before presentations | Bonus: real bugs found in other teams' apps | +2 | Anyone | — |

✅ done · 🟡 in progress · ⬜ not started. Late = −5 points.

### Done so far (newest first, keep about 5)
- **12/10** Refreshed the final report, project page and HTML editions after PR #18; documented deployed county-input checks and added a standalone Canvas HTML fragment.
- **12/10** Top-lenders API now rejects a bad `county` value with an error instead of returning the statewide list.
- **12/9** Final report, final page, Canvas HTML and scale benchmarks merged (PR #16).
- **12/9** User guide updated for the 3D maps (PR #15).
- **12/8** 3D county maps and the new What changed? screen (PRs #13, #14).
- **12/7** Scale benchmarks at 10,000 / 100,000 / 1,856,124 applications ([results](analysis/benchmarks/2026-12-07/results.md)).

### Next up
1. Post the live app link on Canvas by Thu 12/10, 5 PM.
2. Merge the December 10 documentation refresh, publish the final page on Canvas and check its links.
3. Final presentation.
<!-- status:end -->

### Latest activity
_Filled in automatically on every push to `main`. Run `scripts/status.sh` to see this brief in your terminal._
<!-- activity:start -->

- 2026-12-10 · Muchtime · Merged PR #19: Refresh final deliverables after county validation fix
- 2026-12-10 · Rohan Pant · Merged PR #18: Reject bad county values; update README status
- 2026-12-09 · Rohan Pant · Merged PR #16: Final report, Canvas project page, and reproducible scale benchmarks
- 2026-12-09 · juroomie · Merged PR #15: User guide: update text for the 3D map release
- 2026-12-08 · Rohan Pant · Merged PR #14: What changed?: count-up numbers, county top/bottom 3, merger date, no formula line

<!-- activity:end -->

## Setup

One command sets up everything on macOS, Linux, or Windows with WSL:

```bash
git clone https://github.com/rohan1402/mortgage-market-explorer.git
cd mortgage-market-explorer
./setup.sh
```

It's safe to run again; it skips whatever is already done. It:
1. Installs PostgreSQL if you do not have it (PostgreSQL 16 via Homebrew on macOS; the distribution package via apt on Linux/WSL) and starts it. The December 7 local benchmark uses Ubuntu PostgreSQL 18.7.
2. Creates the local database `mme`.
3. Downloads NJ HMDA 2021–2025, lender names and county neighbors into `data/raw/` (about 900 MB, not committed).
4. Loads everything with `etl/load.sh` (the earlier four-year load took about a minute; five-year load time depends on the machine).
5. Turns on a git hook that prints the project status after every `git pull`.

Check it worked: `psql mme -c "SELECT count(*) FROM mme.application"` should print 1856124 for the recorded five-year snapshot. Revised source releases may change that count; compare the import log.

| Need | Command |
|---|---|
| Quick start with one year (about 110 MB) | `YEARS=2023 ./setup.sh` |
| Rebuild the database from empty | `RELOAD=1 ./setup.sh` |
| Use a hosted database instead of a local one | `DATABASE_URL=postgresql://... ./setup.sh` |
| Use an isolated Linux data directory (Unix permissions required) | `PGDATA_DIR=/path/to/data PGPORT=55432 ./setup.sh` |
| Reproduce scale measurements after setup | [Benchmark instructions](analysis/benchmarks/README.md) |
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
