<p align="center">
  <img src="docs/copyra-banner.png" alt="Copyra: Follow the Moves That Matter" width="720" />
</p>

# Copyra

**Follow the moves that matter.** Copyra is a subscription marketplace where people follow verified traders: they get crypto and stock signals in real time, act on them in one tap, or let Autopilot copy the trades within their own limits. Traders sell signals and courses and earn from a proven record.

- **Live demo:** https://copyra-six.vercel.app
- **Product guide (PDF):** [Copyra_Product_Guide.pdf](Copyra_Product_Guide.pdf), every page and feature with screenshots

Built for a hackathon. The main features run on a real backend; the parts that need licences or partners are simulated and labelled in the app.

## Demo accounts

All demo accounts share one password: **`copyra-demo-2026`**

| Account | Email | Role |
|---|---|---|
| Sam Rivera | `sam@copyra.demo` | Follower on the Autopilot plan, follows Alex Trades, QuantFox, Luna Satori (Autopilot on) and BlockSage |
| Alex Trades | `alex@copyra.demo` | Seller, #1 on the leaderboard |
| QuantFox | `quantfox@copyra.demo` | Seller |
| Luna Satori | `luna@copyra.demo` | Seller |
| BlockSage | `blocksage@copyra.demo` | Seller |
| Nadia Rahimova | `nadia@copyra.demo` | Seller |
| Mia Chen | `mia@copyra.demo` | Follower |
| Omar Haddad | `omar@copyra.demo` | Follower |
| Lena Novak | `lena@copyra.demo` | Follower |

These are shared accounts that anyone can use, so their data changes as people try them. To get your own clean account, register on the site: it takes seconds, needs no email confirmation, and starts with $10,000 of demo funds for paper trading.

The login page has **As follower** and **As trader** buttons that sign in to Sam and Alex directly.

### Try the live copy flow (two windows)

1. **Window 1:** log in as Sam, or register and follow Alex Trades with Autopilot on.
2. **Window 2 (incognito):** log in as Alex and go to Studio → New signal → Publish.
3. **Back in window 1:** within about a second the alert arrives, the Autopilot log shows each step, and an open paper position appears with live P&L.

With one window, use **Simulate a signal** on the Autopilot page. A demo seller you follow publishes a short-term signal from the current market.

## What is real and what is simulated

| Real | Simulated (labelled in the app) |
|---|---|
| Accounts: email/password sign-up and login, sessions | KYC (document and face check) |
| Everything a user saves: profile, plan, follows, Autopilot settings, alerts, XP, posts, likes, votes, course progress, transactions | Deposits, card checkout, payouts |
| Publishing signals at the live Binance price and delivering them in real time | Exchange and broker connections (Binance, Coinbase, Robinhood…) |
| Autopilot copying, done by a database trigger even when the follower is offline | Telegram and Gmail delivery (in-app alerts are real; Telegram turns on with a bot token) |
| Paper positions at live prices, closed when real 5-minute candles touch the target or stop | Copilot AI text (generated from the signal's numbers; no model connected) |
| Crypto prices and candles (Binance) | Course video playback |
| The anonymised trade feed and live seller stats | Sellers' one-year track records, earnings and stock prices (sample data) |
| **Phantom and Solflare:** signed ownership proof, then SOL and USDC balances and history from Solana mainnet | |

Trading is **paper trading**: no order ever reaches an exchange, and the wallet connection is read-only. Nothing here is financial advice.

## Tech stack

- **Next.js 16** (App Router, server actions, route handlers), **React 19.3**, TypeScript
- **Tailwind CSS 4**, shadcn/ui, Motion, Lenis, React View Transitions
- **Supabase:** Postgres with row-level security, triggers (copy engine, trade feed, P&L), Realtime, Auth
- **Market data:** Binance public REST API and WebSocket (Bybit as fallback)
- **Wallets:** Solana JSON-RPC; ed25519 signatures checked with `node:crypto`
- **Charts:** Recharts and TradingView Lightweight Charts
- **Hosting:** Vercel (`syd1`, next to the Supabase region)

### How a signal flows

1. A seller publishes. The server action `publishSignal` saves it with the live Binance price as entry.
2. The trigger `copy_signal` logs "Signal received" for each follower. For Autopilot users with a trading account, it opens a paper position sized by their allocation and daily cap.
3. Supabase Realtime pushes the signal, the log lines and the position to every open browser.
4. `settlePositions` checks open positions against real 5-minute candles and closes them at the target or stop. The database computes P&L and writes the anonymised trade feed.

## Run locally

Requirements: Node 20+ and npm.

```bash
npm install
cp .env.example .env.local   # Supabase URL and publishable key (public by design)
npm run dev                  # http://localhost:3000
```

Optional settings in `.env.local`:

```bash
TELEGRAM_BOT_TOKEN=   # post every published signal to a Telegram channel
TELEGRAM_CHAT_ID=
SOLANA_RPC_URL=       # custom Solana RPC (public mainnet endpoints are the default)
```

### Database

The schema, seed data and sign-up function are in [`supabase/migrations`](supabase/migrations). To set up your own Supabase project, link it and apply them:

```bash
npx supabase@latest link --project-ref <your-project-ref>
npx supabase@latest db query --remote -f supabase/migrations/20261114200000_init.sql
npx supabase@latest db query --remote -f supabase/migrations/20261114200100_seed.sql
npx supabase@latest db query --remote -f supabase/migrations/20261114200200_register.sql
npx supabase@latest db query --remote -f supabase/migrations/20261115000000_delete_account.sql
```

### Fresh demo signals

```bash
npm run seed                  # restores the demo accounts, settles open trades, publishes 10 signals (3 on later runs)
npm run seed -- --signals 5   # a specific number
```

Signals are generated from the live market: trend (20 and 50-hour averages), RSI and the last 24 hours' range. Targets sit closer than stops, so they hit more often, but each win is smaller than each possible loss. Outcomes are never written by hand.

## Tests

| Command | What it covers | Touches the database? |
|---|---|---|
| `npm test` | **Unit tests (Vitest, under 1 s):** sizing, the entry guard and P&L maths; target and stop detection on candles; signal outcomes in `/api/signals`; settling positions; generated signal levels and notes; wallet address and signature checks; row mappers; the seller registry | No |
| `npm run test:db` | **Database tests (Vitest)** against Supabase: sign-up rules, row-level security, the copy engine (who gets copied, sizing on each plan, the daily cap, the activity log order, delivery counts), closing and freezing positions, the trade feed, seller stats, account deletion | Yes, with throwaway accounts that delete themselves |
| `npm run test:e2e` | **Browser smoke tests (Playwright):** APIs, public pages at phone width with no console errors, login and session, demo accounts, simulation labels. Read-only, so safe on the live site | Reads only |
| `npm run test:e2e:full` | Smoke tests plus the full flow in a real browser: a seller publishes, the follower receives the signal live and Autopilot copies it, closing at market, Phantom connect with a test wallet that signs with a real key, sign-up | Yes, with throwaway accounts that delete themselves |
| `npm run test:all` | All of the above | |

The browser tests use your installed Google Chrome. Against localhost they start `npm run start` if no server is running, so run `npm run build` first. To check the live site:

```bash
BASE_URL=https://copyra-six.vercel.app npm run test:e2e
```

The database and full browser tests never use the shared demo accounts or the demo sellers, so they don't change what the demo shows.

## Project structure

```
src/app/(marketing)     landing, leaderboard, pricing, public trader profiles
src/app/(auth)          login, register
src/app/onboarding      KYC, connect or deposit, plan, alerts
src/app/(app)           dashboard, discover, signals, autopilot, wallet, feed, courses, studio, settings
src/app/api             prices, candles, signals (outcomes from real candles)
src/lib/actions         server actions: account, social, trading, wallet
src/lib/server          market data, signal generator, settlement, Solana helpers
src/lib/db              row mappers, client sync (realtime + polling), trade feed
src/lib/store.ts        client state (zustand), loaded from and saved to the database
supabase/migrations     schema, row-level security, triggers, seed, sign-up function
scripts/seed.ts         market-based demo signals
tests/unit              Vitest unit tests (no network)
tests/db                Vitest database tests (throwaway accounts)
tests/e2e               Playwright browser tests
```

## Disclaimer

Trading crypto and stocks involves risk. Past performance does not guarantee future results. Signals are the opinions of independent traders, not financial advice. In this demo all trades are paper trades. Exchange, broker and wallet names belong to their owners.
