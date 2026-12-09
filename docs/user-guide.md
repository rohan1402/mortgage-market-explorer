# Mortgage Market Explorer: User Interaction Guide

**App:** https://mortgage-market-explorer.vercel.app
**Data:** Public HMDA data (FFIEC Data Browser), New Jersey, 2021 to 2025. Loaded 2026-12-05.
**Screenshots:** taken 2026-12-08 on the live site.
**Author:** Juhun Kim (STATS 694, Fall 2026)

This guide walks a first-time user through every screen of the app: what to click, what appears, and how to read the result.

---

## 1. What this app is

Mortgage Market Explorer answers four questions about home loans in New Jersey, county by county:

1. Where are loans of my size made, and by whom? (**A loan like mine**)
2. How does one county compare with the counties next to it? (**Market vs. its neighbors**)
3. What changed between 2021 and 2025? (**What changed?**)
4. Where are loans turned down most, and why? (**Denial patterns**)

Every number on every screen is computed from a PostgreSQL database of about 1.9 million HMDA application rows. The app does not give mortgage advice or live rates. It describes applications that lenders reported.

**No sign-in.** All data is public and the app is read-only. Nothing you do is saved between visits. The two entry cards on the start page ("I'm buying a home" and "I study the market") are two paths into the same four screens, not two accounts.

---

## 2. Getting started

1. Open https://mortgage-market-explorer.vercel.app in any modern browser. No install, no account.
2. You land on the start page.

![Start page](images/guide/01-start.png)

The page has three parts:

| Part | Where | What it does |
|---|---|---|
| Navigation bar | top | Four tabs, one per screen. The current screen is shaded. |
| Two entry cards | middle | **For homebuyers** leads to *A loan like mine*. **For researchers** lists three questions that lead to the other three screens. |
| Tools | top right | **Download** and **About data** on every screen; **Filters** on the four investigation screens. |

3. Pick an entry card, or click a tab. You can switch tabs at any time; your filter settings follow you.

Behind the cards a 3D map of New Jersey turns slowly. Each block is a county: taller means more loans made in the current year, and the color shows how often applications were turned down. It is decoration on this page; the interactive maps are on the screens themselves.

The line at the bottom of every screen states the data source. The denial-rate formula is in **About data** and at the bottom of the screens that use it.

---

## 3. Filters (apply to every screen)

Click **Filters** in the top right. A small "Data settings" panel opens.

| Setting | Options | Default | Effect |
|---|---|---|---|
| Year | 2021, 2022, 2023, 2024, 2025 | 2025 | The year every screen reports on. *What changed?* always compares 2021 to 2025 and highlights the chosen year. |
| Loan purpose | Home purchase, Home improvement, Refinance, Cash-out refinance, Other | Home purchase | Which kind of loan is counted. |
| Minimum sample size | any whole number | 30 | A county (or lender) with fewer applications than this is not ranked or compared. See section 6. |
| Amount tolerance | ±5%, ±10%, ±15%, ±20% | ±10% | Only on *A loan like mine*. How far from your amount a loan can be and still count as "like mine". |

Click **Apply**. The screen reloads with the new settings and the URL updates, so you can bookmark or share a filtered view.

![Filters panel](images/guide/09-filters-panel.png)

---

## 4. The four screens

### 4.1 A loan like mine (for homebuyers)

**Question it answers:** If I borrow about this much, which counties see the most loans of that size, and which lenders make them?

**Steps**

1. Click **I'm buying a home** on the start page, or the **A loan like mine** tab.
2. Choose an amount. Two preset chips, **$250k** and **$400k**, answer instantly. The selected chip turns dark.

![$250k selected](images/guide/02-loan-250k.png)

3. For any other amount, click **Other**, type a dollar amount in the **Loan amount ($)** box (whole dollars, for example `500000`), and click **Apply**.

![Other amount, $500,000](images/guide/04-loan-other-500k.png)

4. Read the result, top to bottom:
   - **Headline county.** The county with the most loans within ±10% of your amount (tolerance is adjustable in Filters). Example for $250k in 2025: Camden County, 869 of the 7,253 home purchase loans near $250,000 in New Jersey.
   - **"About 16% of all home purchase loans there were this size."** This tells you how typical your amount is in that county.
   - **Where loans this size were made.** A ranked bar list of the top five counties with their loan counts. On the 3D map to the right the same five counties rise up; taller means more loans of this size.
   - **Who made the most of them in [county].** The three lenders with the most loans of this size in the headline county, with counts.
5. Change the amount and watch the ranking move. $250k points to South Jersey (Camden, Ocean, Burlington, Gloucester, Atlantic). $400k points to Ocean and Middlesex. $500k points to Middlesex, Monmouth, Bergen.

![$400k selected](images/guide/03-loan-400k.png)

**How to read it**

- Counts are loans that closed ("originated"), not applications.
- A lender at the top of the list lent the most. The page says so itself: "This shows who lent the most, not who gives the best deal."
- If a county has fewer loans in your band than the minimum sample size, it is not shown. If no county qualifies, the page says so instead of showing an empty chart. Try a wider tolerance or a lower minimum in Filters.
- HMDA reports loan amounts rounded to the nearest $10,000, so "near $250,000" means the $10,000 bands within the tolerance window.

---

### 4.2 Market vs. its neighbors (for researchers)

**Question it answers:** Is this county unusual, or does it look like the counties around it?

**Steps**

1. Click **How does each county compare with its neighbors?** on the start page, or the **Market vs. its neighbors** tab.
2. Choose a measure with the three pills at the top right:
   - **Home purchase denials** (default): share of applications turned down.
   - **Typical loan**: the median loan amount.
   - **Change since 2024**: percent change in loans made from the prior year.
3. The map is 3D. Block height shows loans made; color shows the chosen measure. **Drag** to spin the map, **scroll** to zoom, and use the **year buttons** under the map to switch years without opening Filters.
4. **Click** a county. The map flies to it and the right-hand panel fills in.

![Essex pinned, denials](images/guide/05-map-essex-denials.png)

5. Read the panel:
   - **Sentence.** "Essex turned down 14.1% of home purchase applications in 2025. Next door it was 11.5%, and across New Jersey 10.8%." Three numbers: the county, its neighbors pooled, the whole state.
   - **Bar list.** The pinned county in dark, each bordering county, then **All of New Jersey** in grey.
   - **Loans made in 2025** and **Most home purchase loans** (the top lender in that county).
6. Move around in three ways: click a neighbor's bar ("Click a neighbor to move to it"), click another county on the map, or pick from the **Or choose from the list** dropdown. **Clear** unpins the county; **Show all of New Jersey** (top left of the map) zooms back out. The big year in the map's corner is the year being shown.
7. Switch the measure while a county is pinned. The panel, the map colors and the legend change together.

![Essex pinned, typical loan](images/guide/06-map-essex-typical-loan.png)

   With **Typical loan**, the sentence reads "A typical home purchase loan in Essex was $575,000 in 2025. Next door it was $545,000, and across New Jersey $435,000." The bar list shows the median loan amount for Essex and each neighbor.

![Essex pinned, change since 2024](images/guide/07-map-essex-change.png)

   With **Change since 2024**, the sentence reads "Essex made 5,306 loans in 2025, -1.6% from 2024. Next door the change was -0.5%, and across New Jersey +1.4%."

**How to read it**

- Map color uses five bins; the legend under the map gives the ranges for the current measure and year. Height is always loans made, whatever measure is selected.
- "Next door" is one pooled number for all counties that share a border with the pinned one, not an average of their rates.
- Counties with fewer than the minimum sample size (30) applications are drawn but not ranked.
- In the **Change since 2024** view, bar length shows the size of the change; the sign is in the number.

---

### 4.3 What changed? (for researchers)

**Question it answers:** How did New Jersey lending move from 2021 to 2025, and which county moved most?

**Steps**

1. Click **What changed from 2021 to 2025?** on the start page, or the **What changed?** tab.
2. The screen shows four cards for the loan purpose set in Filters (default: home purchase). The big numbers count up when the page opens. The year set in Filters is highlighted in each chart.

![What changed?, top two cards](images/guide/10-what-changed.png)

![What changed?, bottom two cards](images/guide/10b-what-changed-bottom.png)

3. Read the four cards:

| Card | Big number | Chart |
|---|---|---|
| **How application activity changed** | % change in applications, 2021 to 2025 (home purchase: -35.4%, 188,123 to 121,526) | applications per year |
| **The longer lending trend** | % change in loans made, 2021 to 2025 (-38.7%, 131,573 to 80,621) | loans made per year |
| **The county that fell the most** | that county's % change in loans made (Hunterdon, -46.9%, 2,292 to 1,218) | **Dropped the most** (Hunterdon, Cape May, Union) and **Held up best** (Salem, Cumberland, Mercer), with their % change |
| **Follow the lender group through a merger** | combined 2025 originations of a merged lender pair (Lakeland Bank / Provident Bank: 352) | predecessor (light blue) and successor (dark blue) per year, with a dashed "Merged, May 2024" marker; after it only the successor's bar appears |

**How to read it**

- *Applications* include approved, denied, withdrawn and incomplete files; preapprovals are excluded. *Loans made* means the loan closed.
- In the county card, only counties with at least the minimum sample size of loans in both 2021 and 2025 appear.
- The merger card exists because lenders change names and merge. The database links a predecessor to its successor so the pair is counted as one lender group. In the example, Lakeland Bank merged into Provident Bank in May 2024, so from 2024 its lending appears under Provident Bank.
- Change the **Loan purpose** filter to see the same four cards for refinance or home improvement; the picture is very different from home purchase.

---

### 4.4 Denial patterns (for researchers)

**Question it answers:** Where are applications turned down most, and what reasons did lenders give?

**Steps**

1. Click **Where are loans turned down most?** on the start page, or the **Denial patterns** tab.
2. Pick a loan purpose with the **Loans for** pills: Home purchase, Home improvement, Refinance, Cash-out refinance, Other. (This changes the whole screen and is the same setting as the Loan purpose filter.)

![Denial patterns, home purchase](images/guide/08-denials-home-purchase.png)

3. Read the result:
   - **Headline.** The county with the highest denial rate and its rate: "Hudson County, 14.3%". The sentence below gives the counts (698 of 4,875), the statewide rate (10.8%, 10,133 of 93,684) and the lowest county (Sussex, 7.4%).
   - **Why lenders said no.** Share of denied applications that cited each reason. Toggle **Plain language** / **Reported terminology** to switch between everyday wording ("Debt too high for the income") and the HMDA code label ("Debt-to-income ratio").
   - **It depends on what the loan is for.** Statewide denial rate for each of the five purposes, so you can see that home improvement (36.4%) is turned down far more than home purchase (10.8%).
4. The link at the bottom, **Compare home purchase denials county by county on the map**, jumps to *Market vs. its neighbors* with the denial measure selected.

**How to read it**

- A lender can report up to four reasons per denial, so the reason percentages can add up to more than 100%.
- Denial rate = denied / (originated + approved-not-accepted + denied), preapprovals excluded. The same formula is printed at the bottom of every screen.
- Counties below the minimum sample size are not eligible to be the "highest" or "lowest" county.

---

## 5. Download and About data

**Download** (top right) opens a panel with two buttons, **JSON** and **CSV**. Either one saves the figures on the current screen together with the active filter settings (year, purpose, minimum sample, tolerance), so a downloaded file is reproducible.

**About data** (top right) opens a panel that states the data source (FFIEC Data Browser, New Jersey, 2021 to 2025, loaded 2026-12-05) and the denial-rate definition.

![Download panel](images/guide/11-download-panel.png)

![About this data](images/guide/12-about-data.png)

---

## 6. What the numbers mean

| Term | Meaning in this app |
|---|---|
| Application | One HMDA record: approved, denied, withdrawn or incomplete. Preapproval requests and purchased loans are excluded. |
| Loan made / originated | An application that closed as a loan. |
| Denial rate | denied / (originated + approved-not-accepted + denied). |
| Loan amount | HMDA publishes amounts rounded to the nearest $10,000. "Near $250,000" means the $10,000 bands within the tolerance window. |
| Minimum sample size | Default 30. Any county or lender with fewer applications than this is shown but never ranked or compared. This prevents a county with 12 applications from looking like the "worst" in the state. |
| Next door | All counties that share a border with the selected county, pooled into one number. |
| Lender group | A predecessor and successor lender that merged are counted as one. |
| Year | The calendar year of the HMDA action. |

---

## 7. Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| "No county meets the minimum sample size" | Your amount or purpose is rare, or the minimum is set high. | Widen the tolerance, lower the minimum sample size, or choose a different year in Filters. |
| Numbers differ from the FFIEC site | The app excludes preapprovals and purchased loans, and uses the denial-rate formula above. | Compare like for like; see section 6. |
| A number did not change after a data reload | Responses are cached for one day. | Wait for the cache to expire, or reload with a changed filter. |
| A county is on the map but not in a ranking | It is below the minimum sample size. On *A loan like mine* the rule counts loans within the amount band, not all loans in the county. | Lower the minimum or widen the tolerance in Filters to include it. |
| Settings reset after closing the browser | The app keeps no account and no saved state. | Bookmark the URL; it carries the filter settings. |
