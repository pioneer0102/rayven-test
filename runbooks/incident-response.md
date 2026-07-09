# Incident Response Runbook

## API Latency Spike

- Check Datadog monitor `service:api latency` for p95 and p99 trends.
- Confirm blast radius by checking endpoint-level dashboards.
- If p99 > 2x baseline for 10+ minutes, start incident channel and assign IC.
- Post first customer-facing update within 15 minutes.

## Third-Party Status Degradation

- Check third-party status pages and affected components.
- Compare with internal error-rate and timeout-rate metrics.
- If third-party issue is confirmed, switch to degraded mode or feature flag fallback.
- Update support team with expected customer impact and mitigation ETA.

## Slack Communication Template

- Current status
- Customer impact
- Mitigation in progress
- Next update time
