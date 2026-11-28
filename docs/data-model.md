# Data model for tax tool price plans

Track 3 (Taxtool) · Focus A: costs and calculator · checked 2026-11-28 · market: Germany

**Question for the reader:** "I have N transactions a year. What will I actually pay at each tool?"
Today the matrix answers this with four fixed price points (100, 1,000, 10,000 and unlimited transactions). The model below describes every plan precisely enough to compute the price for any N, any number of tax years, and the features you need. Every price links to its source.

Code: [`src/pricing/model.ts`](../src/pricing/model.ts) (schema) · [`src/pricing/calculate.ts`](../src/pricing/calculate.ts) (calculator) · data: [`data/price-plans.json`](../data/price-plans.json) · examples: [`worked-examples.md`](worked-examples.md)

## Structure

```
Dataset (date, market, fx rates)
└── Tool            CoinTracking
    └── Plan        Pro: 3,500 transactions, counted across the whole account, features
        └── Offer   1 year €129  |  2 years €209  |  lifetime €569
```

A **plan** is what you get (transaction limit and features). An **offer** is how you pay for it. CoinTracking needs this split because it sells the same plan for one year, two years or a lifetime. The other four tools have one offer per plan.

### Plan

| Field | Meaning | Why it matters |
|---|---|---|
| `transactionLimit` | Max transactions, `null` = unlimited | Picks the tier |
| `limitScope` | `per_tax_year` or `account_total` | 800 a year for 3 years is 800 at Blockpit, but 2,400 at CoinTracking |
| `overLimit` | `upgrade_required`, `pay_per_block` (block size, price, cap) or `contact_sales` | Coinpanda charges $0.69 per 100 extra above 20,000 |
| `features` | `true` / `false` / `null` (= not verified) for: tax report download, German tax report, DeFi, NFT, margin/futures, WISO export, previous years, tax advisor, portfolio tracking, API sync | Filters plans a reader can use |
| `evidence` | Sources for limit, scope and features | Traceability |

### Offer

| Field | Meaning |
|---|---|
| `billing` | `free`, `per_tax_year` (one-time payment for one tax year), `subscription` (with `termMonths`), `lifetime` |
| `price` | Amount and currency (EUR or USD) as shown on the page, regular price without promotions |
| `coverage` | `single_tax_year`, `all_tax_years_while_active`, `all_tax_years_forever` |
| `evidence` | Source, quote, date and status of the price |

### Tool

Also has `vatIncluded` (`null` when the page does not say), `addOns` (priced extras that provide a feature, e.g. Coinfox Auto Sync), `notVerified` (what we looked for and did not find, shown to readers) and `excluded` (offers we left out and why, e.g. promotions, service packages).

### Evidence status

This follows the LIGHT UP rule to separate observations, estimates and missing evidence.

| Status | Meaning |
|---|---|
| `observed` | Seen on the official price page on the check date |
| `from_docs` | From the official help center or FAQ |
| `estimated` | Inferred, with a note explaining how |
| `conflict` | Two official sources disagree, both are noted |
| `not_verified` | Only secondary sources, or nothing found |

Every quote returned by the calculator carries the evidence it used. A weak status becomes a visible warning.

## How the calculator works

Input (`Scenario`): transactions per tax year, number of tax years, timing (`all_at_once` = catch up on several years now, `yearly` = file every year), required features.

1. **Features:** drop plans that lack a required feature, unless an add-on provides it. A downloadable tax report is always required. By default, unverified features (`null`) count as present with a warning. Strict mode excludes them.
2. **Transactions needed:** for `per_tax_year` limits, the transactions of one year. For `account_total` limits, all transactions in the account at that point.
3. **Purchases:** a `single_tax_year` offer is bought once per tax year. A subscription covers all years while it runs, and in `yearly` mode a 24-month term covers two filing seasons. A lifetime offer covers all remaining seasons.
4. **Cheapest combination:** dynamic programming over the filing seasons, e.g. CoinTracking, 3 years yearly: 1 year + 2 years = €338, cheaper than 3 × 1 year (€387) or lifetime (€569).
5. **Currency:** USD is converted at the ECB reference rate stored in the dataset, with a warning.

The output per tool is the total in EUR, the purchases, warnings and evidence. Tools come back in dataset order. The calculator shows costs and does not rank or recommend.

## What the data already shows

Findings from the check on 2026-11-28. Details are in [worked-examples.md](worked-examples.md).

- **Gaps between the matrix points.** Coinfox has no tier between 1,000 and 10,000 transactions: €79.99 at 1,000 and €299.99 at 1,001. The four-point matrix never sees this jump.
- **Counting rules change the result.** At 800 transactions a year, catching up on 3 years at once costs €129 at CoinTracking (one subscription covers all years) and €297 at Blockpit and Divly (one report per tax year).
- **Different prices per language.** Coinpanda's German page shows Pro $289 and Satoshi $499. The English page and the help center show $249 and $389. Only the German page says "/year".
- **Prices that need a browser.** Divly shows the price for each tier only after you pick a transaction range on the page. Agents got HTTP 403, so a person read the prices: Essentials €39 / €99 / €199 / €399 for up to 100 / 1,000 / 10,000 / 100,000 transactions.
- **VAT.** None of the five pages states whether prices include German VAT.
- **Promotions on the check date.** Black Week deals at Blockpit (up to −67%) and CoinTracking (up to −50%). The calculator uses regular prices and lists the promotions as excluded.

## Assumptions and limits

- The same number of transactions every year. Upgrades during a year (pay the difference, as at Blockpit and Coinpanda) are not modelled. The calculator assumes you buy the right tier at the start.
- Coinpanda is modelled as on its German page (annual, all years). Its help center says each tax year is a separate plan, so this is marked as `conflict`.
- Coinfox's per-tax-year billing for Basic, Standard and Pro is inferred (`estimated`). Only Enterprise states it.
- Expert and service packages (Divly Experten-Check, Blockpit Expert Service, Coinfox Rundum-Sorglos) are excluded. They buy a service, not a report.

## Maintenance

- **Effort in the pilot:** 5 agents in parallel (under 1.5 minutes each) collected the price pages and docs. A person then checked the two unclear tools in a browser (Divly tiers, Coinpanda over-limit rule) in a few minutes. Turning the results into JSON took the most time.
- **What an agent can update:** prices, limits and quotes on pages that render without interaction, plus the ECB rate.
- **What a person must check:** prices behind interactive selectors (Divly), conflicts between official pages (Coinpanda), billing rules that are only implied (Coinfox), and VAT.
- **Trigger for the next check:** a change in the hash of a price page, the start of the tax season (January), or an expired promotion. Re-run `npm test` and `npm run examples` after every data change. The schema rejects incomplete entries.
