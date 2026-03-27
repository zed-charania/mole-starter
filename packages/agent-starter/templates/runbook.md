# Agent Runbook — [CLIENT NAME]

**Agent:** [AGENT NAME]
**Workflow:** [WORKFLOW DESCRIPTION]
**Owner:** [YOUR CONTACT EMAIL]
**Deploy date:** [DATE]
**Tier:** Agent Sprint / Agent Ops / Full-Stack

---

## What This Agent Does

[1-2 sentence plain-English description. No jargon.]

**Trigger:** [What kicks off the agent — webhook, cron, manual call?]
**Output:** [What does it produce? Email sent? Record created? Report generated?]
**Integrations:** [List connected systems, e.g. "HubSpot CRM, Stripe, Gmail"]

---

## Running the Agent

### Manual trigger

```bash
curl -X POST https://[YOUR_HOST]/webhook \
  -H "Content-Type: application/json" \
  -d '{"type": "[EVENT_TYPE]", "payload": {"key": "value"}}'
```

### Check it's alive

```bash
curl https://[YOUR_HOST]/health
# Expect: {"status":"ok","checks":[...]}
```

---

## Monitoring

| Signal | Where to look |
|---|---|
| Logs | [LOG_URL or `docker compose logs -f agent`] |
| Metrics | `GET /metrics` on the agent host |
| Uptime | [YOUR_UPTIME_MONITOR_URL] |
| Errors | [ERROR_ALERTING_CHANNEL or email] |

**Normal behavior:** [What does healthy look like? e.g. "Processes 10-20 tickets per hour, no errors in logs"]
**Alert threshold:** [When should someone be paged? e.g. ">5 errors in 10 min, or /health returns 503"]

---

## Common Issues & Fixes

### Agent stops responding / /health returns 503

1. Check container is running: `docker compose ps`
2. Check logs for errors: `docker compose logs agent --tail=50`
3. Restart: `docker compose restart agent`
4. If persists, contact support.

### Claude API errors (429 / 529)

- 429 = rate limit. Agent will retry automatically. No action needed unless it persists >10 min.
- 529 = Anthropic overload. Check [status.anthropic.com](https://status.anthropic.com). Wait and retry.

### Webhook not firing

1. Confirm the source system is configured to POST to `https://[YOUR_HOST]/webhook`
2. Check `/health` is returning 200
3. Look for incoming request in logs: `docker compose logs agent | grep "Incoming request"`

### Wrong output / unexpected behavior

1. Check logs for the specific run: search by timestamp or input
2. Note the exact input and actual output
3. Contact support with logs attached

---

## Escalation

| Severity | Who to contact | How |
|---|---|---|
| Agent down (>15 min) | [SUPPORT_EMAIL] | Email + Slack |
| Wrong output affecting customers | [SUPPORT_EMAIL] | Email with logs |
| Data concern / compliance | [SUPPORT_EMAIL] | Email only |

**Response SLA:**
- Critical (agent down): 4 hours
- Non-critical: next business day

---

## Deployment

### Redeploy after code changes

```bash
cd /path/to/agent
git pull
docker compose build agent
docker compose up -d agent
```

### Environment variables

Stored in `.env` on the host. Never commit this file.

Key variables:
- `ANTHROPIC_API_KEY` — do not share or rotate without notifying support
- `PORT` — default 3000
- [ADD CLIENT-SPECIFIC VARS HERE]

### Scaling

This agent runs as a single Docker container. To handle higher load:
- Increase `MAX_TOKENS` / reduce `MAX_ITERATIONS` in config
- Run multiple replicas behind a load balancer (contact support for help)

---

## Version History

| Date | Version | Change |
|---|---|---|
| [DATE] | 0.1.0 | Initial deployment |

---

*Runbook maintained by [YOUR COMPANY]. For changes or questions: [SUPPORT_EMAIL]*
