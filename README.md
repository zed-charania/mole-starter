# Agentic Deployment Platform

A reusable starter kit for deploying AI agents to founder-led businesses.

## Goal

$10K MRR by Q3 2026 — selling and delivering agentic deployments.

## Project Structure

```
.
├── packages/
│   └── agent-starter/      # Reusable agent deployment starter kit
├── deployments/            # Client deployment configs
├── scripts/                # Dev and deployment scripts
├── .github/workflows/      # CI/CD pipelines
├── .env.example            # Required environment variables
└── docker-compose.yml      # Local dev environment
```

## Getting Started

```bash
cp .env.example .env
npm install
npm run dev
```

## Development

- `npm run dev` — start local development
- `npm run build` — build for production
- `npm test` — run tests
- `npm run lint` — lint and format check

## Deployment

See `deployments/` for client-specific configs and `scripts/deploy.sh` for the deployment script.
