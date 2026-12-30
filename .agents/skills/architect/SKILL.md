---
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape."
---

# Architect

Sketch types, function signatures, class shapes, and module boundaries with `not implemented` bodies and pseudocode. Synthesize across multiple model perspectives, then fill in code against the chosen sketch.

## Start

Open a todolist with one entry per phase before starting.

1. Ground
2. Sketch
3. Agree
4. Implement
5. Scrap

## Phase A: Ground the problem

Build a real mental model of every system the new code touches. Naming a file isn't grounding. Read the relevant subsystems and write the explanation a senior engineer would give someone onboarding: overview, key concepts, how data and control flow at runtime, where things live, and gotchas. If the design redefines ownership or layering, also find out why the existing shape is the way it is (git history, commit messages, comments, docs, ADRs) so that rationale becomes a constraint, not a guess.

Skip Phase A only when the work is genuinely greenfield with no surrounding system to integrate.

## Phase B: Sketch

Produce candidate designs from the design-sketch task and the Phase A grounding artifacts. Each candidate follows [`references/runner-prompt.md`](references/runner-prompt.md).

- If delegation is authorized and the harness offers subagents, give each candidate to an independent subagent. Pass `references/runner-prompt.md` as its prompt, plus the task, the grounding artifacts, and a separate output path. Use a different model per runner when the harness offers more than one.
- Otherwise, write the candidates yourself in sequential, independent passes. Finish and record each candidate before you start the next.

If the **codebase-design** skill is available, use its design-it-twice pattern (`DESIGN-IT-TWICE.md`) to give each candidate a different design constraint, and its vocabulary (depth, seam, locality) to compare them.

Design it twice. Require at least two structurally distinct candidates before synthesis, even when the first looks sufficient. The first idea is rarely the best, so compare competing shapes side by side before committing. Whole-shape alternatives, not point fixes inside one shape.

Screen every candidate against [`references/design-red-flags.md`](references/design-red-flags.md) before synthesis. Assume the next contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles. Prefer the design where a change that looks right from one file is right for the whole repo.

Compare viable candidates on interface depth. Prefer the design that hides more complexity behind a smaller, simpler public surface. A rich interface can keep call chains short by concentrating capability instead of scattering it across layers.

Synthesize one design package: take the strongest candidate as the base, graft what the others do better, and note what you rejected and why. That decision fills the rationale's "Synthesis decision" section.

## Phase C: Agree (opt-in)

Default: proceed directly to implementation with the synthesized design. No human checkpoint.

Opt in to a checkpoint when the invoker explicitly asks: "/architect with checkpoint," "stop and show me before implementing," or similar. Then surface the synthesized design and pause for sign-off.

The synthesis can ship as its own commit either way: scaffolding that every later step builds on goes first. Planned, scoped, reversible breakage during fill-in is fine. Converge on the target design instead of writing throwaway compatibility code, and verify fully at the end. For adversarial pressure before implementing, review the synthesized sketch as a skeptic: state its intent, hunt for correctness, security, and maintainability problems, and sort each finding into act on, consider, noted, or dismissed. When delegation is authorized, independent reviewers on different models give the strongest signal.

If the human pushes back on the shape (in a checkpoint or after the fact), treat that as Phase A evidence. Re-ground and re-run Phase B before writing more code.

## Phase D: Implement against the sketch

Replace `not implemented` bodies with code, pseudocode with logic. The synthesized sketch is the contract. Deviations from it are signal to surface, not friction to absorb silently. If a function needs a parameter the sketch didn't anticipate, ask whether the sketch was wrong, the requirement was missed, or the implementation is overreaching.

## Phase E: Scrap when the architecture is wrong

If implementation keeps producing friction the sketch can't absorb, throw the sketch out. Don't bolt fixes onto a wrong design. Trace the friction to its root cause instead of patching symptoms, and redesign as if the new requirement had been there from the start.

The signal is a *pattern*, not single instances. Tells:

- The same shape of workaround appearing repeatedly across unrelated code.
- Multiple unrelated edge cases that all need special-case branches.
- Types that need escape hatches (`any`, casts, optional fields always set in practice) to compile.
- The "we need a lock" reflex when the sketch said the state wasn't shared.
- Callers having to know the abstraction's internal rules to use it.
- Two or more independent Phase D deviations of the same shape across the implementation.

Use judgment. A few edge cases don't condemn an architecture. Some problems are legitimately complex. Complexity in the data is not complexity in the design.

When you scrap:

1. Re-ground on what's been built, as in Phase A.
2. Redesign as if the new constraints had been day-one assumptions, and carry the change through every type, doc, and example.
3. Subtract before adding, per the **principle-subtract-before-you-add** skill. The new sketch should be smaller than the old one before it grows.
4. Return to Phase B and sketch new candidates.

## Outputs

The caller's usage is written first and the type sketch derived from it. One file with new types and signatures for small changes. Module map plus type definitions for larger work. The rationale ships alongside, shaped per `references/rationale-template.md`, including the usage sketch and the synthesis decision.

## Project compatibility

Apply these instructions within the repository's `AGENTS.md` and `CLAUDE.md`. Those files and the user's current request take precedence. Adapt the workflow to tools that are actually available; do not claim a tool, model, reviewer, or check was used when it was not. Do not spawn subagents unless the user or repository instructions explicitly request delegation. If this skill calls for parallel reviewers or workers, perform independent passes sequentially when delegation is not authorized. Run the project's existing checks that fit the change; add new tests only when the user asks or this skill's workflow requires them. Keep changes within the requested scope, do not create commits or pull requests unless requested, and retain any project-specific security, privacy, deployment, and approval constraints. Continue through reversible work without waiting for approval; pause only when information is essential or before a destructive or external action that needs authorization.
