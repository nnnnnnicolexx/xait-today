---
name: xAIT 今日
description: Bilingual daily briefing and optional private project library, desktop and mobile.
colors:
  bg: "var(--bg)"
  surface: "var(--surface)"
  surface-alt: "var(--surface-alt)"
  text: "var(--text)"
  text-soft: "var(--text-soft)"
  muted: "var(--muted)"
  border: "var(--border)"
  control-border: "var(--control-border)"
  accent: "var(--accent)"
  accent-ink: "var(--accent-ink)"
typography:
  display:
    fontFamily: "var(--font-display)"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "var(--font-body)"
    fontSize: "13px"
    lineHeight: 1.42
  mono:
    fontFamily: "var(--font-mono)"
rounded:
  radius: "var(--radius)"
components:
  project-save:
    backgroundColor: "transparent"
    textColor: "{colors.text-soft}"
  records-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
---

# xAIT 今日 · v3

Readers should be able to check the issue date and coverage, scan the main stories, compare project activity and open a source from the first desktop viewport. The same masthead and archive stay available when a reader switches to My projects. The seven desktop references guide composition. The checked-in public issues determine the actual names, dates, order, counts and availability.

## Reading order

- The masthead identifies the issue by its one-based position in the chronological archive and its full date. The latest issue is the last validated publication. A v2 summary counts successful sources over all enabled sources and totals the source ledger’s item counts. This total includes entries beyond the visible list limits and can include related reports. Opening the summary reveals the original status message, nonzero buckets, exact Beijing time window and full source table.
- Essentials use two columns. The rules disclosure explains selection and deduplication. Each source and time line opens the evidence for that story. Related coverage keeps its original links. An empty selection has an explicit explanation. Legacy v1 issues keep their source sections without a derived briefing or collection ledger.
- On wide screens, Techmeme and Hacker News sit beside the WeChat and Product Hunt lists. Quiet accounts share a line of links. Stale accounts retain their status. Six recent launches fit in two rows of three, separate from any verified leaderboard. A section’s expand control reveals complete headlines, notes, dates or repository descriptions. All content is available when scripts are disabled.
- GitHub tables keep four columns and an inline save button. The text preserves the supplied figure. Each numeric column has its own maximum. Positive values round to the nearest tenth with a one-step minimum, zero uses an empty track and unrecognized values have no bar. CSS maps the eleven data-meter values to widths under the site’s self-only stylesheet policy.
- Only chapters with visible material have shortcuts. The current archive date selects its month. The scrollable date list uses 26px desktop rows with weekdays. The archive control has a separate slot outside that list. The saved view hides chapter shortcuts while the briefing is hidden.

## Seven themes

The palettes below are implemented in site/assets/app.css. Library surfaces inherit them in site/assets/records.css. All fonts are local system stacks. The default is Terminal. The selected theme persists across pages.

| Theme | Canvas | Surface | Accent | Type, structure and data |
| --- | --- | --- | --- | --- |
| Terminal | #050806 | #09100b | #33ff45 | Monospaced copy in #d4f2d8, square green rules, corner crosses, segmented meters and dashed source warnings |
| Cyber | #060714 | #0c0f24 | #00f0ff | Fine coordinate grid, 4px corners, cyan, violet and green source rules, luminous bars |
| Swiss | #faf9f6 | #faf9f6 | #1e44d8 | Blue full-height rail, reversed active date, large figures, uppercase headings, 1px and 2px black rules, solid bars |
| Editorial | #efe5d6 | #faf4ea | #8f261f | Serif headlines, sans-serif controls, open columns, double masthead rule, ledger ticks |
| Consulting | #e9eef4 | #ffffff | #805719 | Navy frame and meters, brass #b5802a accents, white research panels and alternating #f5f8fb rows |
| Minimal | #f4f4f7 | #ffffff | #6a45ff | 10px panels, 8px table corners, lavender labels, round violet bars |
| Paper | #d8cebe | #faf3e5 | #35543f | Squared writing paper, 5px green spine, angled date stamp, raised date bookmark and #584738 secondary text |

Paper’s green and walnut have contrast ratios of 5.42 and 5.68 against the oat canvas. Consulting’s muted text uses #465871. Cyan and violet highlights distinguish Cyber sources alongside their written headings. Focus, disabled, pressed and unavailable states use labels or changes in shape in addition to color.

## Responsive behavior and accessibility

- The desktop reading width is capped at 1260px. A sticky 208px archive rail narrows to 190px below 1200px. A collapsed rail reserves 46px for the control. From 841px to 1099px the news lists and the two smaller sources occupy separate rows.
- At 840px and below, a backdrop and inert main content isolate the drawer. Opening and closing it leaves the desktop preference intact. Escape or the backdrop closes it and restores focus. Selecting a chapter moves focus to the corresponding section. The theme picker becomes a disclosure and the language, original text, projects and JSON controls remain directly available.
- Tables become labelled rows at 840px. Explicit table, group, row, header and cell roles preserve semantics. Each label comes from the table header. Narrow touch targets for project saving are at least 44px. The save action aligns with the project in the value column.
- Theme and sidebar transitions run only when motion is welcome. Reader disclosures support keyboard activation. Escape and outside clicks dismiss floating panels without closing an unfinished library form.
- The bilingual interface uses the checked-in UI catalog and the source-bound content catalog. A single marker beside a section heading flags untranslated content. A live region announces the count. Original mode changes the content independently of the selected interface language. User notes always stay as entered.

## Private library

My projects replaces the briefing inside the same page. Its return action restores reading position and focus. The gate, account status, search, filters, manual add, backup controls, project list and inline editor follow the current theme. Small screens stack fields and actions. The three research states are 待研究 / To research, 已体验 / Tried and 重点关注 / Watching.

Save buttons name the action and project in the active interface language. A pressed state means a successful local transaction. Cloud acknowledgement has separate feedback. Offline, pending, draft, conflict and storage failure remain distinct. Dialogs offer cancellation and preserve unsaved notes. The private library, account data and queues stay outside the static publication.

The explicit deployment settings and exact-origin checks in the builder and runtime govern availability. A clone or local preview cannot connect automatically to the official service. Visual checks and simulated accounts provide no evidence of production permissions or multi-device synchronization.
