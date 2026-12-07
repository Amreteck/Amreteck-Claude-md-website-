---
name: pen-test
description: Run an authorized penetration test of the current project. Spawns an Opus pen-tester subagent that works through known attack methods and reports graded vulnerabilities (Critical/High/Medium/Low/Info). Read/report only — it never fixes or changes code. Use when the user types /pen-test or asks to security-test, pentest, or audit this project for vulnerabilities.
---

# /pen-test — authorized penetration test

Orchestrate a single thorough penetration test of the current project by spawning
the `pen-tester` subagent (pinned to the latest Opus). The tester tries known
attack methods, grades what it finds, and writes a report. **It reports only — it
never fixes issues or changes project code.**

Follow these steps as the orchestrating (main) agent.

## 1. Scope the run

- Identify the real target in the working directory. A repo may hold more than
  one app (e.g. an unrelated static marketing site alongside the actual app).
  Pick the directory that contains the application with real logic, auth, data,
  or endpoints.
- If it is ambiguous which app to test, ask the user in **one line** which
  directory to target, then continue.

## 2. State the rules of engagement (briefly, to the user)

Tell the user, in a sentence or two, that this run:

- tests **their own project only**, with their authorization;
- works on the **local source + a locally-run instance** — it will **not** touch
  the live/deployed site or any real backend (e.g. production Supabase);
- is **report-only**: no code is changed and nothing is fixed.

## 3. Spawn the pen-tester subagent

Call the Agent tool with `subagent_type: pen-tester` (already pinned to Opus —
do not override the model). One thorough, sequential tester. In its prompt pass:

- the **target directory** and a short recon summary (stack, entry points, auth
  model, data stores) if you already know it;
- the **scratchpad directory path** (from your environment) for all temp scripts
  and the final report;
- a reminder of the rules of engagement (local + code only; report-only; no live
  systems; no project-file changes; redact secrets).

Instruct it to work through its full methodology and return the **report file
path plus a short graded summary**.

## 4. While it runs

Do not duplicate the tester's work. Let it run to completion.

## 5. Present results

When it returns:

- Read the report file it wrote (do **not** paste the whole thing into chat).
- Give the user a concise summary: a **severity-sorted findings table**
  (Title · Severity · Location) and the **full report's scratchpad path**.
- Confirm no project files were modified and no live systems were contacted.

## 6. After the test

This skill never applies fixes. If the user wants remediation, treat it as a
**separate follow-up** — offer it, but don't change code as part of `/pen-test`.
