# Crypto Tax Plan Calculator

TBC × LIGHT UP Hackathon · Track 3 · Focus A — Costs and Calculator

Crypto tax providers charge in different ways. Some sell annual subscriptions, while others charge per tax year or count transactions across multiple years. This project aims to show the lowest-priced eligible plan from each provider for a given transaction count and explain the price and terms behind each result.

## Providers

- CoinTracking
- Blockpit
- CoinFox
- Divly
- Coinpanda

## Deliverables

| Deliverable | Status | Where |
|---|---|---|
| Dataset of public plans: price, currency, billing period, transaction limits and counting rules, what happens above each limit, included features, source URL, verification date | Done, checked 28 Nov 2026 | [data/price-plans.json](data/price-plans.json) · model and findings: [docs/data-model.md](docs/data-model.md) |
| Calculator: each provider's lowest-priced eligible plan and the conditions behind it | Done | logic: [src/pricing/calculate.ts](src/pricing/calculate.ts) · page: [src/ui/CostCalculator.tsx](src/ui/CostCalculator.tsx) |
| Worked examples for 50, 800 and 5,000 transactions | Done | [docs/worked-examples.md](docs/worked-examples.md) |
| Side-by-side comparison of LIGHT UP's current cost scoring and a proposed approach | Done | [docs/scoring-proposal.md](docs/scoring-proposal.md) · logic: [src/pricing/scoring.ts](src/pricing/scoring.ts) · profiles: [src/pricing/profiles.ts](src/pricing/profiles.ts) · on the page below the calculator |
| Pitch presentation | Open | |

## Run

```bash
npm install
npm run dev         # calculator page on http://localhost:5173
npm test            # calculator rules and translation coverage
npm run examples    # validates the price data and regenerates docs/worked-examples.md
npm run scoring     # today's cost points vs the proposal, regenerates docs/scoring-proposal.md
```

**Pitch demo:** `http://localhost:5173/demo` shows the calculator as a fourth tab ("Kostenrechner") in a replica of the comparison view on the LIGHT UP tax tool page, next to "Kurzurteile". The overview table is a dated snapshot of the public page. Logos are loaded from lightupkryptos.de at runtime (not stored in this repo; initials appear when offline), editorial texts are not copied, and partner buttons don't link anywhere. Options: `?lang=en`, `?theme=light`, `?view=calculator`. Code: [src/demo/](src/demo/).

The page has a **Deutsch / English** switch. German is the language of the LIGHT UP website; English is for the team. Share `http://localhost:5173/?lang=en` to open the English view.

The display is neutral: it shows costs and their sources and does not recommend a provider. Prices are regular prices without promotions; USD prices are converted at the ECB reference rate stored in the dataset.

## Code map

| What | Where |
|---|---|
| Schema (zod), single source of truth for the data | [src/pricing/model.ts](src/pricing/model.ts) |
| Transaction estimator: trades, savings plans, staking, transfers, DeFi, NFTs, futures | [src/pricing/estimate.ts](src/pricing/estimate.ts) |
| Chart data sampling (exact jumps at every plan limit) | [src/ui/sampling.ts](src/ui/sampling.ts) |
| Step chart with today's matrix points | [src/ui/CostChart.tsx](src/ui/CostChart.tsx) |
| UI texts in German and English | [src/ui/i18n.ts](src/ui/i18n.ts) |
| English translations of the German data texts | [data/price-plans.en.json](data/price-plans.en.json) |
