---
description: A refined, modern investment research and portfolio
  decision-support platform
name: Equity Insight
version: 1.0
---

# DESIGN.md --- Equity Insight

## 1. Product Design Direction

Design a polished, premium-feeling web application for an investment
decision-support platform.

The product should feel like a modern financial intelligence workspace:
calm, credible, analytical, and highly usable. It should help users
understand market conditions, review company fundamentals, monitor
portfolio allocation, and make better-informed investment decisions.

### Core design principles

-   **Clarity over decoration:** prioritize readable data, clear
    hierarchy, and useful visualizations.
-   **Trust through restraint:** use a restrained palette, consistent
    spacing, and precise typography. Avoid flashy trading-terminal
    aesthetics.
-   **Insight-led layout:** emphasize meaningful summaries and context,
    not just raw numbers.
-   **Consistency:** use the same navigation, spacing, typography, card
    styles, and interaction patterns across all screens.
-   **Accessible by default:** maintain strong contrast, visible focus
    states, and clear labels.
-   **No fabricated data:** when real data is unavailable, use clearly
    labeled illustrative placeholders rather than implying live market
    information.

## 2. Visual Identity

### Overall aesthetic

-   Modern, sophisticated fintech / financial analytics SaaS.
-   Light theme as the default.
-   Spacious layouts with a strong grid and deliberate alignment.
-   Subtle borders and restrained shadows; avoid excessive
    glassmorphism, gradients, and neon colors.
-   Use rounded corners consistently, but do not make the interface
    overly playful.
-   Use charts and tables as functional information tools, not
    decoration.

### Color palette

Use the following design tokens consistently.

  -----------------------------------------------------------------------
  Token                   Hex                     Usage
  ----------------------- ----------------------- -----------------------
  Primary                 `#3157D5`               Primary actions, active
                                                  navigation, key links

  Primary Hover           `#2647B8`               Hover state for primary
                                                  actions

  Primary Tint            `#EEF2FF`               Selected states, subtle
                                                  highlighted surfaces

  Background              `#F6F8FC`               Main application
                                                  background

  Surface                 `#FFFFFF`               Cards, panels, dialogs,
                                                  tables

  Surface Subtle          `#F8FAFD`               Secondary panels and
                                                  table headers

  Text Primary            `#172033`               Main headings and
                                                  important content

  Text Secondary          `#667085`               Supporting text and
                                                  metadata

  Text Muted              `#98A2B3`               Disabled or
                                                  low-priority labels

  Border                  `#E6EAF0`               Dividers, card
                                                  outlines, input borders

  Success                 `#159A70`               Positive performance
                                                  and success states

  Success Tint            `#EAF7F1`               Positive status
                                                  backgrounds

  Danger                  `#D94B55`               Negative performance
                                                  and error states

  Danger Tint             `#FCEEEF`               Negative status
                                                  backgrounds

  Warning                 `#C58A25`               Cautions and pending
                                                  states

  Warning Tint            `#FFF7E8`               Warning backgrounds

  Info                    `#3977C9`               Informational states
  -----------------------------------------------------------------------


```yaml
colors:
  primary: "#3157D5"
  on-primary: "#FFFFFF"
  primary-hover: "#2647B8"
  primary-tint: "#EEF2FF"
  background: "#F6F8FC"
  on-background: "#172033"
  surface: "#FFFFFF"
  on-surface: "#172033"
  surface-subtle: "#F8FAFD"
  text-primary: "#172033"
  text-secondary: "#667085"
  text-muted: "#98A2B3"
  border: "#E6EAF0"
  outline: "#E6EAF0"
  success: "#159A70"
  on-success: "#212121"
  success-tint: "#EAF7F1"
  success-text: "#0F7A58"
  danger: "#D94B55"
  on-danger: "#131313"
  danger-tint: "#FCEEEF"
  danger-text: "#C13540"
  warning: "#C58A25"
  on-warning: "#2E2E2E"
  warning-tint: "#FFF7E8"
  info: "#3977C9"
  on-info: "#FFFFFF"
```

### Financial color semantics

-   Positive returns: `#159A70`.
-   Negative returns: `#D94B55`.
-   Neutral / unchanged: `#667085`.
-   Never rely on color alone; pair it with `+` / `−`, labels, or icons.
-   Keep positive and negative colors consistent across charts, tables,
    badges, and detail views.

## 3. Typography

-   Preferred font: `Pretendard` for Korean UI, with `Inter` as a Latin
    fallback.
-   Fallback stack:
    `Pretendard, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
-   Use tabular numerals for prices, percentages, and financial metrics
    where available.
-   Use clear hierarchy rather than excessive font-weight variation.

  Role                    Size     Weight
  ----------------- ---------- ----------
  Page title          28--32px        700
  Section title       18--20px   650--700
  Card title          15--16px        600
  Body                14--15px        400
  Supporting text     12--13px        400
  KPI value           24--30px   650--700
  Table data          13--14px   450--500

Use comfortable line heights. Avoid tiny text for important financial
figures.


```yaml
typography:
  headline-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Noto Sans KR"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  kpi-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
```

## 4. Layout and Spacing

### Application shell

-   Desktop-first design, optimized for a 1440px-wide viewport.
-   Use a fixed-width left sidebar of approximately 240px.
-   Use a compact top bar for page context, search or utility actions,
    and the user menu where appropriate.
-   Main content should have a maximum width around 1440px and generous
    horizontal padding.
-   On smaller screens, collapse the sidebar into a drawer or compact
    navigation pattern.
-   Do not create unnecessary horizontal scrolling.

### Spacing scale

Use an 8px-based spacing system.

  Token     Value
  ------- -------
  2XS         4px
  XS          8px
  SM         12px
  MD         16px
  LG         24px
  XL         32px
  2XL        40px
  3XL        48px


```yaml
spacing:
  2xs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 40px
  3xl: 48px
```

-   Card padding: 20--24px.
-   Gap between major sections: 24--32px.
-   Form field vertical gap: 16px.
-   Table row height: 48--56px depending on density.

## 5. Shape, Borders, and Elevation

### Border radius

-   Small controls: 8px.
-   Inputs and buttons: 9px.
-   Cards and panels: 14px.
-   Large dialogs: 18px.
-   Pills and status badges: fully rounded.


```yaml
rounded:
  sm: 8px
  DEFAULT: 9px
  md: 14px
  lg: 18px
  full: 9999px
```

### Borders and shadows

-   Prefer a 1px solid `#E6EAF0` border.
-   Use subtle shadows only for floating elements, menus, dialogs, and
    elevated panels.
-   Avoid heavy shadows around every card.
-   Use clear hover and focus states without changing layout.


## Motion & Micro-interaction

Motion is understated and functional: quick state transitions for interactive controls and smooth deceleration for drawers and dialogs.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## 6. Components

### Buttons

-   Primary: solid Primary background, white text.
-   Secondary: white background, Border outline, Text Primary.
-   Tertiary: transparent background, Text Secondary.
-   Destructive: Danger treatment.
-   Use consistent heights: 40px for standard actions and 44px for
    prominent form actions.
-   Buttons need clear hover, focus, disabled, and loading states.
-   Button labels should use concise action verbs.

### Inputs and forms

-   White background, 1px Border, 9px radius.
-   Standard height around 42px.
-   Labels must remain visible; do not rely on placeholder text as the
    only label.
-   Show inline validation messages near the relevant field.
-   Distinguish default, focused, error, disabled, and read-only states.
-   Provide clear empty, success, and error feedback.

### Cards

-   White surface with a subtle border.
-   14px radius and 20--24px padding.
-   Use a clear title / content hierarchy.
-   Avoid placing every individual data point inside its own card.
-   Keep card heights aligned when cards form a row.

### Tables

-   Use clean, compact tables with clear column headings.
-   Header background may use Surface Subtle.
-   Align text to the left and numeric values to the right.
-   Use tabular numerals for financial values.
-   Use subtle row separators and restrained hover highlighting.
-   Keep important identifiers, names, and values easy to scan.
-   Provide pagination or a clear load-more pattern for long lists.
-   Include designed empty, loading, and error states.

### Badges and status labels

-   Use small, low-emphasis pill badges.
-   Use semantic colors only when the status has meaning.
-   Avoid excessive badges and decorative labels.

### Navigation

-   Sidebar items should have a simple line icon and concise label.
-   Active item: Primary Tint background and Primary text/icon.
-   Inactive items: Text Secondary.
-   Group related navigation items with subtle section labels.
-   Keep navigation labels stable across all screens.

### Charts and data visualization

-   Use clean axes, restrained gridlines, and legible tooltips.
-   Avoid 3D charts, decorative gradients, and unnecessary chart
    effects.
-   Use line charts for price / performance trends.
-   Use donut charts for portfolio allocation only when they improve
    comprehension; pair them with a readable legend and exact values.
-   Use bar charts for comparisons.
-   Always label the time range and metric being shown.
-   Provide a textual summary or data table when practical.
-   Clearly distinguish illustrative data from live data.

## 7. Product Information Architecture

Use consistent global navigation for the following areas, subject to the
actual product requirements:

1.  **Dashboard** --- daily market overview and personalized portfolio
    summary.
2.  **Stocks** --- stock discovery, search, and stock list.
3.  **Portfolio** --- the user's holdings and allocation weights.
4.  **Daily Report** --- market summary and portfolio-related insights.
5.  **Community** --- posts, comments, and recommendations.
6.  **Account** --- profile and account settings.

Do not invent additional product features that are not supported by the
supplied requirements and functional specifications. If a required
feature does not fit the proposed navigation, flag it rather than
silently omitting it.

## 8. Screen-Specific Guidance

### Dashboard

-   Start with a clear page title and concise market context.
-   Use a small set of high-value KPI cards rather than a wall of
    metrics.
-   Show market overview and portfolio summary in a balanced grid.
-   Make the daily report easy to discover.
-   Use charts only where they communicate a trend or comparison.
-   Prioritize a clear first-screen hierarchy.

### Stock List and Search

-   Place search and essential filters near the top.
-   Make stock name, ticker, current price, and daily change easy to
    scan.
-   Support clear sorting and selected-filter states when required by
    the specification.
-   Keep the table readable at common desktop widths.

### Stock Detail

-   Establish the company identity clearly with company name and ticker.
-   Give price, daily movement, and chart time range strong visual
    hierarchy.
-   Separate price information, basic financial information, and company
    analysis into clear sections.
-   Use tabs only when they meaningfully organize substantial content.
-   Avoid overwhelming the page with too many charts at once.

### Portfolio

-   Present portfolio-level summary before individual holdings.
-   Show each holding and its allocation weight clearly.
-   Use a donut or horizontal bar visualization only as a supplement to
    a readable holdings list.
-   Do not imply that the platform supports trading or order execution
    unless explicitly required.

### Daily Report

-   Visually distinguish market-wide information from portfolio-specific
    information.
-   Use a clear date and reporting period.
-   Structure content with concise headings, summaries, and supporting
    data.
-   Make important caveats and data timestamps visible.

### Community

-   Prioritize readable post content and clear author / timestamp
    metadata.
-   Make post creation, comments, and recommendations easy to
    understand.
-   Keep engagement controls visually secondary to the content.
-   Provide clear empty and loading states.

### Authentication

-   Use a focused layout with minimal distractions.
-   Keep login and registration forms visually consistent.
-   Make validation and error messages explicit.
-   Do not add social login options unless the requirements specify
    them.

## 9. Interaction and Responsive Behavior

-   Every visible interactive element must have a clear purpose.
-   Provide hover, focus, active, disabled, loading, success, and error
    states as appropriate.
-   Use confirmation dialogs for destructive or irreversible actions.
-   Keep form validation close to the relevant field.
-   Preserve a logical keyboard tab order.
-   At tablet widths, reduce grid columns and compact secondary
    navigation.
-   At mobile widths, stack content into a single column and prioritize
    core information.
-   Tables should adapt through responsive columns, controlled
    horizontal scrolling, or an alternate compact layout.

## 10. Accessibility and Content

-   Aim for WCAG 2.1 AA contrast.
-   Use semantic headings and meaningful labels.
-   Do not communicate status through color alone.
-   Use concise, neutral, professional Korean UI copy.
-   Use consistent number formatting and currency notation.
-   Display dates and reporting periods explicitly.
-   Avoid exaggerated claims such as "guaranteed profit" or "risk-free
    investment."
-   Include appropriate investment-risk disclaimers wherever the product
    requirements call for them.

## 11. Design Consistency Rules for AI Generation

When generating or editing any screen:

1.  Follow this document as the shared visual source of truth.
2.  Reuse the same application shell, sidebar, top bar, typography,
    color tokens, and component styles.
3.  Do not introduce a new accent color or a new component style without
    a clear reason.
4.  Keep the visual hierarchy and spacing consistent across screens.
5.  Use realistic but clearly illustrative sample financial data when
    actual data is not supplied.
6.  Do not invent requirements, workflows, permissions, or data fields.
7.  Preserve all required functions from the supplied requirements and
    functional specifications.
8.  If a requirement is ambiguous or conflicts with another artifact,
    identify the issue instead of guessing.
9.  Prefer coherent, implementation-friendly UI patterns over visually
    impressive but impractical layouts.
10. Generate screens as parts of one cohesive product, not as unrelated
    design concepts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
