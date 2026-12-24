# Basketwise

Seven dinners, one budget, and the cheapest place to buy them, in the US, UK or South Africa.

**Live:** https://basketwise.azlabs.ai

Set how many people you are feeding, your dinner budget and what you eat. Basketwise plans the week, builds the
shopping list from real supermarket prices, compares one shop with splitting the list, and suggests swaps that save
money. No account is needed; sign in to save weeks and see how their price moves.

| Page | Currency | Shops |
|---|---|---|
| `/` | USD | Target, Whole Foods (Seattle) |
| `/uk` | GBP | Tesco, Asda, ALDI, Morrisons |
| `/za` | ZAR | Pick n Pay, Checkers, Shoprite, Woolworths |

## How it works

- `src/lib/ingredients.ts`: a fixed catalogue of ingredients, each with search terms and match rules.
- `src/lib/fetchCatalogue.ts`: searches the [AZ Labs Grocery Data API](https://azlabs.ai) for that list only,
  server-side. Searches and complete price lists are cached for six hours, which keeps visitor traffic from using much API quota.
  Pages render from saved prices and fetch live ones afterwards (`/api/prices/[market]/[part]`, three small requests in turn), so a slow price API never
  breaks a page.
- `src/lib/match.ts`: reads pack sizes, rejects wrong products and implausibly cheap listings.
- `src/lib/plan.ts`: rounds to whole packs, compares shops, fits the week to the budget. Runs in the browser.
- `src/data/snapshot-*.json`: saved prices, shown first and labelled as such until live ones arrive.
- `migrations/`: the `saved_weeks` table with row level security.

## Built on the new AWS Amplify

Next.js 16 on Amplify hosting with Amplify's managed Postgres and email sign-in, on the Basic ($0) plan in
`eu-west-1`. Built with a coding agent using the `aws-amplify` skill from the
[Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws); see [BUILD_LOG.md](BUILD_LOG.md).

## Run it

```bash
pnpm install
pnpm test
pnpm dev                       # uses the saved prices unless AZLABS_API_KEY is set
aws amplifygen3 local run      # with sign-in and database (needs Docker)
```

## Deploy

```bash
aws amplifygen3 var set AZLABS_API_KEY --secret -e preview -e production --region eu-west-1
aws amplifygen3 deploy --region eu-west-1                  # preview
aws amplifygen3 deploy -e production --region eu-west-1
```

MIT licence.
