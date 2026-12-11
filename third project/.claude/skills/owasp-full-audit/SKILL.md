---
name: owasp-full-audit
description: Run a full-scale OWASP Top 10 security audit of the current project. Spawns 10 Opus owasp-auditor subagents in parallel, one per OWASP Top 10:2025 category, then merges their findings into one severity-ranked report with suggested fixes. Read/report only — it never fixes or changes code. Use when the user types /owasp-full-audit or asks for a full OWASP audit / OWASP Top 10 review of this project.
---

# /owasp-full-audit — parallel OWASP Top 10 audit

Orchestrate a full security audit by fanning out **10 `owasp-auditor`
subagents** (pinned to Opus in the agent file), each covering **one** OWASP
Top 10:2025 category. When they report back, merge everything into one
deduplicated, severity-ranked list with suggestions on how to fix each issue.
**Nothing is fixed and no project code is changed as part of this skill.**

Follow these steps as the orchestrating (main) agent.

## 1. Scope and recon

- Identify the real target in the working directory. A repo may hold more than
  one app; pick the directory with real logic, auth, data, or endpoints. If it
  is ambiguous, ask the user in **one line** which directory to audit.
- Do a **brief** recon yourself (a few reads, not an audit): languages and
  frameworks, entry points/routes, auth model, data stores, dependency
  manifests, and whether there is a backend or it's client-only. Summarize in
  5–10 lines. Every auditor gets this, so they don't each repeat it.

## 2. State the rules of engagement (briefly, to the user)

In a sentence or two: this audits **their own project only**, by **static
analysis of local code** (no live/deployed site, no real backend), and is
**report-only** — no code is changed and nothing is fixed.

## 3. Fan out — 10 auditors in parallel

In a **single message**, make **10 Agent calls**, each with
`subagent_type: owasp-auditor` (do not override the model). Each prompt
contains:

- **Your category:** the ID + name from the table below, and its checklist;
- the **target directory** and your **recon summary**;
- the **scratchpad directory path** (from your environment) for its report;
- a one-line reminder: static analysis only, report-only, stay in your
  category, no live systems, redact secrets, return the compact findings list.

| ID | Category | Checklist for the auditor |
|----|----------|---------------------------|
| A01 | Broken Access Control | Missing object-level checks / IDOR; privilege escalation; authorization enforced only on the client; DB/RLS policies that let users read or write others' rows; forced browsing to admin routes; CORS that grants other origins access; tampering with role/owner fields in requests, `localStorage`, or cookies; SSRF. |
| A02 | Security Misconfiguration | Missing or weak CSP and security headers; permissive CORS; debug modes, verbose errors, stack traces; default credentials or sample accounts; unnecessary features, routes, or files exposed; insecure cookie flags; misconfigured cloud/storage buckets or hosting config; XML external entities. |
| A03 | Software Supply Chain Failures | Outdated or known-vulnerable dependencies (check versions against advisories); unpinned versions; CDN scripts without Subresource Integrity; typosquat or abandoned packages; missing/ignored lockfile; risky install scripts; untrusted build or CI steps. |
| A04 | Cryptographic Failures | Sensitive data stored or sent unencrypted; weak hashing for passwords (no salt, MD5/SHA1, low iterations); hard-coded keys/IVs; weak randomness (`Math.random` for tokens/IDs); HTTP vs HTTPS; secrets in client bundles or git history; homemade crypto. |
| A05 | Injection | XSS — every DOM sink (`innerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc`, attribute contexts, `javascript:` URLs, values that bypass the app's escaping helper); SQL/NoSQL injection; command injection; template injection; header/log injection; `eval`/`new Function`. |
| A06 | Insecure Design | Business-logic and workflow/state-machine flaws; missing rate limits or abuse controls by design; trust boundaries in the wrong place (e.g. client as source of truth); unsafe defaults; missing threat-model controls for sensitive flows (signing, approvals, payments, sharing). |
| A07 | Authentication Failures | Weak or absent password policy; accounts with no password; credential stuffing / no lockout or rate limit; insecure session tokens, storage, or expiry; logout that doesn't invalidate; weak reset/recovery flows; missing MFA where warranted; session fixation. |
| A08 | Software or Data Integrity Failures | Untrusted data deserialized or trusted without verification; forgeable or replayable signed/audited actions; integrity of audit logs; unsigned updates or auto-update paths; client-side data (IndexedDB/`localStorage`) trusted as authoritative; CI/CD integrity. |
| A09 | Security Logging & Alerting Failures | Security-relevant events (logins, failures, permission changes, sensitive actions) not logged; logs that can be tampered with or deleted by users; PII or secrets written to logs; no alerting or monitoring hooks; audit trail gaps. |
| A10 | Mishandling of Exceptional Conditions | Errors that fail open (grant access on exception); unhandled promise rejections / missing try-catch around security checks; error messages leaking internals; inconsistent state after partial failures; unbounded inputs and resource exhaustion (reason only); null/undefined edge cases that bypass checks. |

## 4. While they run

Do not duplicate the auditors' work. Wait for all 10 to report back.
If one fails or returns nothing, note that category as **not covered** in the
report (offer to rerun just that category) rather than auditing it yourself.

## 5. Synthesize

Read each auditor's compact list (open its report file only where you need
detail). Then:

1. **Deduplicate** — the same issue reported by two auditors (e.g. a missing
   CSP flagged by A02 and A05) becomes one finding: keep the **highest**
   severity, list every OWASP category it maps to, keep all original IDs.
2. **Check out-of-scope observations** — if one names an issue no auditor
   reported as a finding, list it under "Unconfirmed observations" (don't
   promote it to a finding without evidence).
3. **Sort** by severity (Critical → Informational), then by category.
4. **Write fix suggestions** — for each finding, concrete remediation guidance:
   what to change, where, and a short code-level example where useful. These are
   **suggestions only — do not apply them.** Group findings that share one fix
   (e.g. "add a CSP" resolves several).

Write **one** report to the scratchpad:
`owasp-full-audit-report-YYYYMMDD-HHMMSS.md`, containing:

1. **Executive summary** — scope, overall risk posture, counts by severity and
   by OWASP category.
2. **Findings table** — ID · Title · Severity · OWASP category · Location.
3. **Findings detail** — per finding: severity + rationale, location, evidence
   (redacted), exploit scenario, **suggested fix**.
4. **Remediation roadmap** — the fixes in priority order (fix-first list),
   noting which fixes close multiple findings.
5. **Category coverage** — all 10 categories: findings count, or "clean" with
   what was checked, or "not covered".
6. **Unconfirmed observations** and **needs manual verification** items.
7. **Rules-of-engagement note** — no project files changed, no live systems
   contacted; links to the 10 per-category reports.

## 6. Present results

In chat (do **not** paste the whole report):

- a **severity-sorted findings table** (Title · Severity · OWASP category ·
  Location);
- the **top fix suggestions** (the first few items of the remediation roadmap);
- counts by severity, and any category not covered;
- the **full report's scratchpad path** (complete absolute path);
- confirmation that no project files were modified (check `git status`) and no
  live systems were contacted.

## 7. After the audit

This skill never applies fixes. If the user wants remediation, treat it as a
**separate follow-up** — offer it, but don't change code as part of
`/owasp-full-audit`.
