# Build log: Amplify skill usage

Built 24 December 2026 (SAST) by Claude Code, directed by AZ Labs.

## Skill installation

```bash
npx skills add aws/agent-toolkit-for-aws --skill aws-amplify -g -a claude-code -a codex -y
```

Installed to `~/.agents/skills/aws-amplify` (`metadata.version: 3`).

## What the skill was used for

The agent read `SKILL.md` and these references before writing code: getting-started, backend-overview,
backend-start, backend-available, backend-page-with-login, backend-migrations-create, backend-auth-grants-rls,
backend-deploy, backend-local-setup, core-var and domains.

## Amplify commands run

```bash
aws amplifygen3 local init --type fullstack --app basketwise
aws amplifygen3 create --name basketwise --region eu-west-1
aws amplifygen3 var set AZLABS_API_KEY --secret -e preview -e production --region eu-west-1
aws amplifygen3 deploy --region eu-west-1
aws amplifygen3 deploy -e production --region eu-west-1
aws amplifygen3 domain add basketwise.azlabs.ai -e production --dns-type manual --region eu-west-1
```

## Things the live data taught us

- A basket endpoint's single best match can be the wrong product, so ingredients are searched and filtered.
- Some listings are priced per kilogram while showing a pack weight.
- A few listings are implausibly cheap (frozen hake at R20 for 450 g), so outliers are dropped.
- US sizes come in ounces, pounds and gallons, and a per-pound price is not the price of one item.
- A cold live search can take many seconds, so pages render from saved prices and never wait for it.
