---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go.
disable-model-invocation: true
---

Call the Skill tool twice, for "grilling" and "domain-modeling".

## Project compatibility

Follow this repository's `AGENTS.md`, `CLAUDE.md`, and the user's current request first. Adapt the workflow to tools that are actually available; never claim that an unavailable tool, agent, tracker, or check was used. Do not spawn subagents unless the user or repository instructions explicitly authorize delegation; when this skill expects parallel reviewers, do independent review passes sequentially. Run the project's existing checks that fit the change; add new tests only when the user asks or this skill's workflow requires them. Do not create commits or pull requests unless requested, and do not publish to an issue tracker or external service unless the user asks. Keep any prototype disposable and within scope. Ask only when information is essential or an external/destructive action needs authorization. Preserve project-specific privacy, security, and deployment constraints.
