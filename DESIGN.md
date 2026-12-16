# DESIGN.md — Unisonex Design System Specification

> Structured according to the [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md) standard.
> Plain-text design system documentation for AI agents and frontend developers.
>
> **v5 — Unisonex rebrand.** A white canvas with exactly two brand colours from the Unisonex brand kit v1.0 (`docs/brand/`): navy and "capital" green. Benchmarked against investment platforms (StartEngine, Republic, Crowdcube, OurCrowd, Wealthfront, Freetrade): a short risk line beside every main call to action, live platform activity in the hero, deal cards with minimum, investors and days left, and real product UI instead of decoration.

## 1. Visual Theme & Atmosphere

- **Brand**: Unisonex (Unisonex Ltd.), "Build Future Together", an investment & growth partnership platform. The mark is six navy blocks forming a "U" with one green "capital" block lifted above it.
- **Logo**: always the kit files in `/public/logos` via the `Logo` component (`tone="light"` on navy). Never retype the name next to the mark. Header logo 40px tall on desktop, 32px on phones; the block icon alone (`Monogram`) only where space is tight.
- **Aesthetic**: Clean, high-contrast fintech on white. Navy says trust and structure; green says capital, growth, action and "live".
- **Two-colour rule**: the only hues are **navy** and **green**. Everything else is white or a neutral grey. The one exception is the risk scale (caution amber, danger red), because a risk rating must not rely on shade alone.
- **Rhythm (home)**: white hero with the live panel → white content → light grey band (`sand-50`) → dark navy proof section → **one green band** → white → dark navy CTA → darkest footer.
- **Signature moves**:
  1. Heavy headlines (`.display`, Plus Jakarta Sans ExtraBold) in `ink-900`, one key word in `green-600`.
  2. Small uppercase labels for metadata (`.label-mono`).
  3. Hairline rules instead of shadows; cards only where content is a real object (deals, panels, forms).
  4. The hero shows the platform working: the live activity panel (chart, countdown, latest commitments), then the deal room.
  5. Green marks what is live or what to do next: the live dot, the bar still filling, the newest event, CTAs on dark.
- **Rule of Thumb**: **No pure black (`#000000`), no gradients, no glows.** The darkest tone is `navy-950`. One exception: the signed-in app's glass panel (see "Glass panel" below).

---

## 2. Color Palette & Roles

### Brand (the only two colours)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `navy-950` | `#071628` | Inner-page heroes, diligence band, footer. |
| `navy-900` | `#0b1f3a` | Brand navy. Primary button, header CTA, CTA band, company marks, progress fills, chart line. |
| `navy-800` / `navy-700` | `#13294a` / `#1e3a5f` | Hover on navy; borders on dark. |
| `navy-500` | `#3a5578` | Quiet icons, funding bars on light. |
| `navy-200` | `#b8c4d6` | Body text on navy; past bars in charts, quiet dots. Never text on light. |
| `navy-100 … 300` | — | Text and rules on dark. |
| `green-400` | `#10a37f` | Brand "capital" green. Live/current bar, selection, eyebrow square. Never a fill behind text: use `green-700` with white text for that. Never as text or an icon on navy (it vibrates against it): on navy, text and icons are white or `navy-100`–`navy-300`. Fine as a small fill (a dot, a bar). |
| `green-500` | `#0e9472` | Live dot, newest-event dot, focus ring. |
| `green-300` | `#34b892` | Accent hover. |
| `green-600` | `#0c8768` | Headline accent word on light (4.5:1). |
| `green-700` | `#0b7a5f` | Green for small text and links on white (5.3:1). |
| `green-100 … 200` | `#eff9f4` / `#e3f5ec` | Mint tints: money-in tiles, the "changed" flash. |

### Surfaces & ink (neutral)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `canvas` | `#ffffff` | Page background. |
| `surface` | `#ffffff` | Cards, panels, inputs. |
| `sand-50` | `#f5f7fa` | Brand mist. Alternate band, countdown tiles, input fill. |
| `sand-100 … 300` | `#edf0f4` / `#e4e8ee` / `#c5cdd8` | Tracks, borders (brand line), chips, input borders. |
| `ink-900` | `#0b1f3a` | Headings and figures (brand navy). |
| `ink-700` | `#344054` | Body text. |
| `ink-500` | `#475467` | Brand slate. Secondary text. 7.7:1. |
| `ink-400` | `#5d6b7e` | Muted text and labels. 5.4:1 on white, 4.8:1 on `sand-100`. |

**Contrast floor**: all text meets WCAG AA (4.5:1) on every surface it sits on. Never put text in `navy-200`, `sand-*` or `green-400` on white; never fade text below `/70` opacity.

### Semantic
| State | 50 | 500 | 700 |
| :--- | :--- | :--- | :--- |
| Success / returns (green) | `#e8f5ef` | `#10a37f` | `#0b7a5f` |
| Caution / risk | `#f8ecd6` | — | `#8c5200` |
| Danger / loss | `#fbe9e7` | — | `#b42318` |

Caution and danger appear only in risk badges and closing-soon notes. The one other use is money in the signed-in app: a loss is `danger-700` with a minus sign and the word "loss", a gain is `success-700` with a plus sign. Colour is never the only signal.

---

## 3. Typography Rules

- **Families**: `Inter` 400/500/600 (`--font-inter`, Tailwind `font-sans`) for body, buttons and forms; `Plus Jakarta Sans` 700/800 (`--font-jakarta`, `font-heading`) for h1–h4 and `.display`. Both via `next/font/google`.
- **`.display`** — Plus Jakarta Sans, weight 800, letter-spacing `-0.03em`, line-height `1.02`. Every h1/h2 and hero figure.
  - Home h1 (half-width, beside the live panel): `text-[2.9rem] sm:text-6xl xl:text-[5rem]`
  - Page h1: `text-[2.75rem] sm:text-6xl lg:text-[5.25rem]`
  - Section h2: `text-[2.15rem] sm:text-5xl lg:text-[3.5rem]`
  - Hero figures (`6%`, `2.5%`): up to `lg:text-[14rem]`
- **Headline accent**: key word or second phrase in `green-600` on light, `navy-200` on dark (no green text on navy).
- **h3**: `text-lg`/`text-xl`, `font-medium`.
- **`.label-mono`** — Inter 11px, weight 600, `0.08em`, uppercase, tabular figures, `ink-400` or darker. (The name is kept for history; it is no longer monospace.)
- **Numbers**: always `.tabular`, so live figures and countdowns don't jitter.

---

## 4. Component Stylings

- **Header**: white, `ink-900` wordmark, `ink-500` links with a `navy-900` underline on the active item, `primary` "Open an account" button. Turns `bg-white/95` with a hairline when scrolled.
- **Eyebrow**: `.label-mono` with a 6px square: `navy-500` on light, `green-400` on dark.
- **Buttons** (pill, `font-semibold`, no shadow):
  - Primary `bg-navy-900 text-white hover:bg-navy-700`
  - Secondary `border border-ink-900/20 hover:border-ink-900`
  - Light (on dark) `border border-white/25 text-white`
  - Accent `bg-green-700 text-white hover:bg-green-800` (white text on green, 5.3:1; never dark text on green)
- **Risk line**: under every main CTA pair, 13px `ink-500`: "Free to open · Capital at risk · How we make money", linking to the risk warning and the fees page.
- **Live panel** (`LiveMarket`): white card, `shadow-lift`, hairline sections:
  1. Header: pulsing `green-500` dot + "Live activity"; a "Sample data" pill while the feed is simulated, otherwise "Updated 3s ago".
  2. Two figures: committed today, investors today.
  3. Flow chart: one bar per 5 seconds (`navy-200`), the bar still filling in `green-400`, running total as a `navy-900` line. **It plots money committed, never a price.** No candlesticks or up/down tickers: private shares have no market price.
  4. Countdown to the next round's closing time in `sand-50` tiles (days : hrs : min : sec) with % funded and a `navy-900` bar.
  5. Latest three commitments, newest with a green dot, relative time on the right.
- **Live data**: `useLiveFeed` polls `NEXT_PUBLIC_LIVE_FEED_URL` every 10s. Without it the simulation runs and the "Sample data" label must stay visible. Never show simulated activity as real.
- **Deal card**: company mark, name, location and sector, summary, projected return, minimum, term, risk badge, funding bar, then "N investors · N days left" and "View details". Closing within 7 days turns the days line caution.
- **Quick views**: pill toggles ("Closing soon", "Most funded", "Lowest minimum") above featured deals; active pill is `navy-900`.
- **TextLink**: underlined with a 1px rule (`border-b`), arrow nudges on hover. `tone="light"` on dark.
- **Cards**: `rounded-2xl border border-ink-900/10 bg-surface`, hover darkens the border only (no lift).
- **Lists / steps**: rows separated by hairlines, each starting with a mono index `01`. No numbered circles.
- **Icons**: 1.4px line icons, `ink-900`, either bare or in a 40px hairline square (`IconTile`). Never in coloured tiles on the public site; the app tints them (see below).
- **Badges**: `.label-mono` text with a 6px status dot; risk badges keep a tinted ring plus text.
- **FAQ**: hairline accordion rows with a bordered `+` that rotates to `×`.
- **Company mark**: `navy-900` square, mono initials in white.

### The signed-in app (`/app`)

The app uses the same tokens with a quieter layout, but it must still read as Unisonex at a glance, not as a white form:

- **Headings**: page title `text-2xl`, section title `text-lg` with a 4px `green-500` bar before it. No `.display` sizes and no green bands.
- **Brand panel** (`BrandPanel`): Home, Portfolio, Wallet and Account each open with one `navy-950` glass panel (`rounded-3xl`, described in "Glass panel" below): no rings or grids, and a plain-text label (not a mono eyebrow) above the figure. It holds the greeting and either the next step (a white icon and an `accent` button) or the account value in white with an `accent` "Add money" button.
- **Panel contents**: Portfolio shows current value in white with the change in a pill; Wallet shows the total, a stacked bar of where the money is (Available `green-400`, Locked `navy-300`, High risk `caution-400`, Pending `sand-300`, matching dots on the rows below), and `accent` Deposit / `light` Withdraw; Account shows a `green-700` initials tile with white initials. Gains on navy are white, losses `danger-300`, always with a sign and the word ("+$20.00 profit").
- **Glass panel (the one exception to "no glows")**: every `BrandPanel` in the app (Home, Portfolio, Wallet, Account, the product's funding panel, the invest review and success) sits on `navy-950` with three soft blurred lights behind it, in brand colours only: `green-500/18`, `navy-500/30`, `green-700/15`, `blur-3xl`, clipped by the panel. These strengths are the most the text allows: at the brightest point `navy-300` is 5.2:1, so don't raise them. Cards and fact grids on the panel use `glassTile` (`bg-white/[0.06]`, `backdrop-blur-md`, a `white/10` border, a 1px inner top highlight). Text on it is solid colour (white, `navy-100`, `navy-200`, `navy-300`), never faded below `/70`. A balance is `text-[44px]` (`sm:text-6xl`) with its cents in `navy-300`. Below the panel the screen stays light: the glass is for the one figure at the top, not for lists, forms or long text. The public site keeps plain panels.
- **App feel**: the top bar and bottom tab bar are frosted glass (`bg-white/70`, `backdrop-blur-2xl`), there is no grey tap flash, and a pill button sinks to `scale: 0.97` while pressed (not with reduced motion).
- **Home is a hub, not a single card**: panel (three get-started steps until the first investment, then the balance) → four round quick actions (Add money, Invest, Withdraw, History) → today on Unisonex, as one sentence plus the two latest events (hidden without real data) → Returning soon → Picked for you (cards) → Browse by category (chips with counts) → Closing soon (cards) → Most popular and Highest estimates (ranked rows, side by side on desktop) → Just added (cards) → "New to this? Start here" reading list with the support email. Every data section hides itself if its data fails or is empty.
- **Make it feel made by a person, not generated**: don't repeat one device on every block. No green bars before headings, no subtitle under every heading, no mono eyebrows with dots inside the app, no icons in coloured tiles on lists, settings or guides (bare `navy-700` icons instead), no hover lift on cards. Vary layouts: card rows, ranked rows, chips, plain text lists, a sentence for live activity. Write copy like a person would say it ("Three steps to your first investment", "New to this? Start here"), and don't put the same action twice on one screen.
- **Icon tiles in the app**: settings rows and empty states use `navy-50` tiles with `navy-700` icons. Portfolio rows tint by plan (Low risk `navy-50`, High risk `caution-50`). Wallet rows tint by type: money in `green-200`/`green-700`, investing `navy-50`, withdrawals `navy-900`/white, fees `sand-100`.
- **Controls**: the selected segment is `navy-900` with white text on a `navy-50` track; the selected tab has a `navy-500` underline and `navy-900` text.
- **Choose one** (`ChoiceCard`): every single choice in the app (coin, network, withdrawal address, plan) is a whole-card radio with a check circle on the right: `navy-900` border and `navy-50` fill when chosen, `sand-200` border otherwise, green focus ring. No bare radio buttons, no pill chips for choices.
- **No dead ends**: a detail screen links to what it belongs to (a transaction to its investment) and a finished state offers the next step (verified → Add money).
- **Signed in on public pages**: the public header shows "My account"; `/login` and `/register` send a signed-in visitor to the app.
- **Tap targets**: every link and button is at least 24×24 px (WCAG 2.2), "See all" and row actions 44 px tall.
- **Navigation**: no side nav (it made the app feel like an admin dashboard). Desktop has one white top bar: logo and wordmark, the links (Home, Explore, Portfolio, Wallet, Watchlist) centred with the current one as a `navy-900` pill, then the bell, the balance chip and a round `green-400` avatar with the investor's initials. The avatar and the bell open menus over the screen, never a new page: the avatar shows who is signed in, the account pages (with the identity status) and Sign out; the bell shows the six newest notifications with "Mark all as read" and "See all notifications". Both close on a click outside, Esc or a route change. On phones the bell's panel spans the width under the top bar. On phones the current tab sits in a `navy-900` capsule in the bottom bar, its icon and label white. Content is `max-w-6xl`.
- **One page frame in the app** (`AppPage`, `src/components/app-shell/PageLayout.tsx`): every screen uses the top bar's width (`max-w-6xl`, 1072px of content at 1440), and the back link and h1 always sit at its left edge, so nothing jumps between screens. Hubs (Home, Explore, Portfolio, Wallet, History, Watchlist, Notifications, Account, product, company) fill the frame. Task and settings screens (Deposit, Withdraw, addresses, a transaction, Invest, the identity check, Security, Email notifications, Statements) use `TaskLayout`: a 40rem main column on the left and, from `lg`, a sticky side column: Invest shows the product, the identity steps show the step list, wallet tasks say how they work (`WalletAsides`), and account screens show the account's screens (`AccountNav`). Phones show the main column only. Never centre a narrow column on desktop. `html` keeps `overflow-y: scroll`, so short and long pages line up.
- **Top bar**: the balance chip is a light `navy-50` pill with a `green-700` wallet icon and the word "Available" (from `sm`), so it never competes with the current tab's solid navy pill; the unread count is `green-400` on `navy-950`. The available balance is shown only here, not repeated in the Home panel.
- **Home sections show each product once**: a product shown in a section is left out of the card rows below it, and a section that adds fewer than two new products hides (`src/lib/browse/home-sections.ts`). "Highest estimates" ranks by the middle of the range and leaves out any product whose estimate could be a loss. Card rows with fewer than three products show as rows on desktop.
- **Home search**: a search bar sits under the quick actions, styled like Explore's (`h-12`, search icon, navy "Search" button from `sm`). It is a GET form to `/app/explore?q=…` (`next/form`), so Explore does the searching and the query stays in the URL.
- **Explore controls**: search, then "All categories" and the category chips, then one row of Low risk, High risk and a Country select, then the count ("1 product", "12+ products") with the sort select on the right. No filter sheet: every filter is a visible control that shows its own state, and only the search word gets a removable pill. Selects are chips sized to their value (`field-sizing: content`). On phones the chip rows scroll sideways (the category row fades at its edge) rather than wrapping, so the first product starts near the top half of the screen.
- **Explore feedback**: a tapped chip turns on at once (`useOptimistic`); while the new list loads the count reads "Updating…" with a spinner and the grid dims. A search for a country name becomes the country filter. When nothing matches, the empty state names the search and offers the categories to browse.
- **Balances never count up from zero** (`CountUpMoney`, `useValueChange`): a balance shows its real amount from the first paint and rolls only from an old amount to a new one when it changes. `CountUp` (rolling up when first seen) is for the public site's figures, never for money the investor holds.
- **Wallet**: each part of the balance is a plain row with a coloured dot, a note and an ⓘ button that opens what it means; notes may hold a link ("Invest it" on Available). Pending says which way the money is going ("3 withdrawals being sent") and its sheet lists those transfers, says how much sits in older ones, and links to History. Recent activity pins pending transfers first, names the product on investments and payouts, and shows 5 rows on phones and 8 on desktop. Money in is an arrow down, money out an arrow up on neutral sand; payouts are coins. Withdrawal addresses is a quiet link under the balance card (and a row in Account).
- **Deposit**: the coin starts on the first open one, the network is never picked for the investor (the button reads "Pick a network" until they do), and changing coin asks for the network again. Network cards say how long it takes and whether sending usually costs a low or higher fee (the sender's fee, described, never quoted); a minimum shared by every network is said once. The address step is in the URL (`?asset=&network=`), so Back returns to the choice; it has one heading ("Send USDT on Tron (TRC-20)") with a Change button, the network warning, then the address in monospace, in groups of four, with the first and last four in bold and a line saying to check them after pasting. If copying is blocked, the address is selected and a line says how to copy it. The live "Waiting for your coins" status sits right under the address.
- **Invest**: the risk line under the main button follows the plan: "Capital at risk" for High risk, "Profit isn't guaranteed" for Low risk, which protects what was put in. Each plan says its meaning once (a line and a tag). With one plan there is nothing to choose, so it is a short card (Low risk holds the "Lock for" choice in the same card) and the amount comes up the screen. The review is `?step=review`, so Back returns to the form with the amount kept, and the page's Back link hides there. The review says each fact once: the panel (amount, plan, unlock date), what could come back, the fees (with free cancel), then the boxes. Quick amounts are 44px chips in one sideways-scrolling row on a phone, round ones without ".00". The estimate says its period ("Est. return in 24 hours") and when the money is back ("Money back 11:02 pm, Dec 14").
- **Identity photos are camera-only** (`CameraCapture`, `useCamera`): no file upload or gallery. "Open the camera" shows the live picture with a guide (an ID-card frame, or an oval for the face) and a round shutter; each photo is checked with "Retake" or "Use photo", and the camera moves to the next photo (the back of the ID) by itself, then closes. The form's button bar hides while the camera is open. A blocked camera says how to allow it; no camera offers a QR code to carry on from a phone, and desktop always shows that QR as "Easier on your phone". The address step starts with the country, set to the nationality.
- **Choosing a country** (`CountryPicker`): never a plain `<select>`. A search box on top ("uk", "turkey", "dubai" and codes like "in" all work, accents ignored) and every country with its flag (`CountryFlag`: drawn SVGs, since Windows shows flag emoji as letters). A dropdown under the field from `sm`; on a phone it covers the screen with the search box on top, so the keyboard never hides it. Up/Down, Enter and Esc work. Adding a country means adding its flag in `CountryFlag.tsx` (a test checks).
- **Date of birth** (`DateOfBirthField`): one field holding DD / MM / YYYY boxes that type in one go ("5" in the day becomes "05" and moves on, "/" skips ahead, Backspace in an empty box goes back, a pasted "21/04/1990" fills all three), plus a calendar button. The calendar asks for the year, then the month, then the day, so nobody pages back through decades; dates under 18 can't be picked. The date is read back under the field ("21 April 1990 · 36 years old"), or what is wrong with it.
- **Fully funded** campaigns carry a green "Fully funded" tag and go to the end of Explore's list (except under "Most funded"). A product with no sales yet says "None yet", not "0". A loss is written with a true minus sign ("−0.5%").
- **Payout times** read the same everywhere (`payoutDuration`): "3 days" from two days out, "1d 4h" the day before, then "14h 20m".
- **Cards**: product cards lift on hover (`navy-300` border, `shadow-lift`). Funding bars are `navy-500` on `navy-50` with a green leading edge, and all `green-500` once fully funded. The "High risk" tag is caution; "Low risk" is `navy-50`/`navy-700`. Company initials are white on `navy-900`.
- **Unit value chart** (`UnitValueChart`): the one candlestick allowed. It plots a product's **unit value**, worked out from real sales data, and is always labelled "Unit value", never "price". It loads only on the product page, with a text summary and a table for screen readers. Still no tickers.
- **Gains and losses**: as in Semantic colours above.
- **Fees**: two, both only on profit: the transaction fee at payout (`payoutFeePercent`) and the fee on the profit part of a withdrawal (`withdrawalFeePercent`), both in `data/site.ts`. The investor also pays the blockchain's network fee. Never write "one fee" or "our only fee", and show every fee before the investor confirms.

---

## 5. Layout Principles

- **Container**: `max-w-[84rem] px-4 sm:px-6 lg:px-10`.
- **Grid**: 12 columns on desktop. Home hero splits 6 / 6: headline and CTAs left, live panel right; the deal room preview sits full width below.
- **Section rhythm**: `py-20 sm:py-28 lg:py-32`.
- **Bands**: `canvas` (white) → `sand-50` → `navy-900/950`, separated by hairline borders. At most one green band per public page; none in the app.
- **Home order**: hero (live panel + deal room) → trust facts and stats → how it works → open rounds → after you invest → diligence (dark) → fees (green) → before you invest (key risks) → protections → testimonials → FAQ → CTA (dark).
- **Stats**: numbers sit directly on the canvas between hairlines, never in a card.

---

## 6. Depth & Elevation

- Depth comes from **hairlines and surface tone**, not shadow.
- `shadow-card`: effectively none (1px tint).
- `shadow-lift`: soft, for floating panels: the live panel, the deal room preview, the portfolio preview.
- `shadow-float`: reserved; not used on white.
- Radii are tight: `xl 10px`, `2xl 14px`, `3xl 20px`; buttons and chips are pills.
- Easing: `--ease-luxe: cubic-bezier(0.22, 1, 0.36, 1)`. Live bars animate height over 700ms.

---

## 7. Do's and Don'ts

### DO
- ✅ Let one big number or sentence carry each section.
- ✅ Use mono labels for every piece of metadata.
- ✅ Show the product (live panel, deal room, portfolio, fee table) instead of illustrating it.
- ✅ Put "Capital at risk" next to the main CTA, and the full warning in the footer.
- ✅ Show live activity only from real data, or label it "Sample data".
- ✅ Mark placeholder facts with brackets: `[Regulator]`, `[Custodian]`.

### DON'T
- ❌ A third brand colour, cream or beige backgrounds, or tinted greys that read as colour.
- ❌ Text below 4.5:1 contrast, or text faded below `/70`.
- ❌ Price tickers or up/down arrows for private companies, or any candlestick other than the app's "Unit value" chart.
- ❌ Counters that rise on their own without data behind them.
- ❌ Pure black, gradients, radial glows or grid textures (except the app's glass panel).
- ❌ More than one green band per page, or green text on white (use `green-700`).
- ❌ Icons in filled rounded tiles, numbered circles, or check-in-circle bullets.
- ❌ Hover lifts and drop shadows on cards.
- ❌ Fake partner or client logos.

---

## 8. Responsive Behavior

- **Breakpoints**: `sm 640`, `md 768`, `lg 1024`, `xl 1280` (desktop nav appears at `xl`).
- **Mobile nav**: full-height white sheet with mono indices, description per item, active square marker; locks scroll, closes on route change and `Esc`.
- **Grids**: always declare `grid-cols-1` at the base and add `min-w-0` to grid children to prevent overflow.
- **Hero**: below `lg` the live panel stacks under the CTAs at full width.
- **Product preview**: section nav hides below `lg`; KPIs fall to 2×2; invest panel stacks below.
- **Touch targets**: 44px minimum.

---

## 9. Agent Prompt Guide

> "Build this using the Unisonex design system in `DESIGN.md`. White canvas, two colours only: navy (`navy-900` buttons and lines, `navy-500` accent word) and green (live and current states, CTAs on dark). Text in `ink-900 / 700 / 500 / 400`, all at least 4.5:1. Headlines are `.display` in `ink-900`; metadata uses `.label-mono`; numbers use `.tabular`. Put 'Capital at risk' beside the main CTA. Live figures come from `useLiveFeed`, labelled 'Sample data' when simulated; charts plot money committed, never a price (the app's 'Unit value' candlestick is the one exception). One green band per public page at most, none in the app. Two fees, both only on profit. No black, no gradients, no glows, no numbered circles."
