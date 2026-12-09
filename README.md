# Mortgage Market Explorer

Guided investigations of New Jersey mortgage markets, built on public HMDA data (2021–2025).
DBMS course project, Fall 2026: Alex Goferman, Rohan Pant, Junemo Moon, Juhun Kim.

> **Just cloned or pulled? Read "Project status" first.** AI assistants: give your user this brief before anything else ([`AGENTS.md`](AGENTS.md)).

## Project status
<!-- status:start -->
_Updated 2026-12-09. When you finish or start a task, update this section in the same commit._

**Where we are:** the public read-only app is live on Supabase + Vercel with NJ HMDA 2021–2025 (1,856,124 applications). PR #10 and the minimum-sample fix in PR #12 are merged. Final app, user guides and project documentation are due **Wed 12/9, 11:59 PM**; the final presentation is **Thu 12/10**. The user guide is on main through PRs #11 and #15, with 13 screenshots. The app includes the 3D maps and updated changes screen (PRs #13 and #14). A final Canvas page draft is now available in [docs/final-page.md](docs/final-page.md); the [Final Report draft](docs/final-report.md) now covers the supplied rubric. Current-query scale measurements and full execution plans are now recorded in [benchmark results](analysis/benchmarks/2026-12-07/results.md); Canvas publication and presentation readiness remain pending.

### Deadlines
| Due | Deliverable | Pts | Owner | Status |
|---|---|---|---|---|
| Wed 9/30 | Proposal | 3 | Team | ✅ Submitted |
| **Tue 10/20, 3:00 PM** | _Team target:_ all midterm work finalized, everyone's GitHub username in | | Everyone | 🟡 All four of us are on GitHub; midterm work in progress |
| **Thu 10/22, 6–9 PM** (our slot) | Midterm pitch, up to 15 min: introduction and problem (7 min), ER diagram and mockups (3 min), where the data comes from and why it's hard (5 min). No working app needed. | 10 | Alex, Junemo, Rohan (in that order) | ⬜ Not started |
| **Fri 10/23, end of day** | Project page live on Canvas: a midterm page with the ER diagram, schema, data plan and mockups (the proposal already has its own page) | 4 | Alex, Rohan | 🟡 Draft: [docs/midterm-page.md](docs/midterm-page.md). Mockups still to add; not on Canvas yet. |
| **Fri 10/23, end of day** | ER diagram, schema and data plan (on the page) | 3 | Juhun | ✅ Done: [ERD](docs/erd.md), [schema](db/schema.sql), [data plan](docs/data-plan.md) (PR #3 merged 10/18). On the draft page. |
| **Fri 10/23, end of day** | Mockups, at least one screen per user type (on the page) | 4 | Junemo | 🟡 In progress |
| Wed 12/9, 11:59 PM | Live app + sample sign-ins (3 of the 15 pts for ≥1M rows) | 15 | Rohan | 🟡 App built on NJ 2021–2025 (1.86M rows), [PR #10](https://github.com/rohan1402/mortgage-market-explorer/pull/10). Live: https://mortgage-market-explorer.vercel.app (Supabase + Vercel). No sign-in needed (public, read-only data). |
| Wed 12/9, 11:59 PM | User guides | 4 | Juhun | ✅ [User guide](docs/user-guide.md) and 13 screenshots merged (PRs #11, #15); includes 3D-map controls and the updated changes screen. |
| Wed 12/9, 11:59 PM | Documented code + project page | 6 | TBD | 🟡 Final page drafted in [docs/final-page.md](docs/final-page.md); review and publish to Canvas. Final Report and three-scale measurements complete as drafts; final review and Canvas publication pending. |
| With final code (per supplied rubric) | Final Report | 6 | TBD | 🟡 [Draft](docs/final-report.md) written; exact 10k/100k/full current-query measurements and complete execution plans included. |
| Thu 12/10, in class | Final presentation, up to 15 min | 10 | TBD | ⬜ Not started |
| Before 12/10 | Bonus: real bugs found in other teams' apps | +2 | Anyone | — |

✅ done · 🟡 in progress · ⬜ not started. Late = −5 points. Midterm owners and pitch split are from the team's plan for 10/22. Course dates: professor's Canvas notes of 10/9 and 10/12. Final Report (6 points) and documented code/project page (6 points) reflect the final rubric supplied on 12/7.

### Done so far (newest first, keep about 5)
- **12/9** Packaged the final report, Canvas publishing HTML, complete scale-benchmark evidence, reproduction scripts and WSL setup fixes for review on `codex/final-deliverables-benchmarks`. Canvas publication remains a separate final step.
- **12/9** Synced to main 83bf941 and incorporated team feedback into the final page/report and HTML editions: 3D controls, year buttons, statewide reset, top/bottom county lists, and merger date marker. Guide links now target main with 13 screenshots. December 7 merger timings are explicitly labeled as the prior SQL version.
- **12/9** Added [Canvas publishing kit](docs/final-page-canvas.html) with preview/copy instructions and [Final Report reading edition](docs/final-report.html) with contents, formatted tables and print styling. Browser previews and exported links checked; actual Canvas publication and GitHub push remain pending.
- **12/8** Rechecked final deliverables: all 27 timing medians match 135 measured execution plans, and 69 local documentation references resolve. Report and page content are ready for team review; commit/push and Canvas publication remain outstanding.
- **12/7** Completed [local scale benchmarks](analysis/benchmarks/2026-12-07/results.md): exact 10,000 / 100,000 / 1,856,124 applications, nine current API statements, five measured runs each, full JSON/text plans. Slowest median: county-stats 3.527 / 32.627 / 357.896 ms. Fixed WSL setup portability and verified full load plus repeat setup.

### Next up
1. Review the measured [Final Report](docs/final-report.md) and final page, then publish to Canvas with schema, guide, live link, report and benchmark evidence. Verify the published guide link and prepare the 12/10 presentation.
2. Reject invalid county inputs instead of returning statewide results. The loan-range minimum-sample ranking issue is fixed and verified (PR #12).
3. Add focused regression checks for filters, minimum samples and API validation; there is currently no automated app test workflow.
4. Reconcile PROJECT.md and setup documentation with the decided public read-only app and 2021–2025 dataset. Local setup/rebuild has passed; complete a browser walkthrough and verify final deployment before the 12/9 deadline.

Still open in the decision tracker: D8, D12–D15, D18 ([open decisions](docs/open-decisions.md)); reconcile these with the 12/5 scope decision before submission.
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
