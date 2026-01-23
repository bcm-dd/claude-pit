# Orchestration Workflows

Common patterns for coordinating agent teams on complex tasks.

---

## Workflow 1: Feature Implementation

**When to use**: Adding new functionality to an existing codebase

```
┌─────────────────────────────────────────────────────────┐
│ Phase 1: Discovery (Parallel)                           │
├─────────────────────────────────────────────────────────┤
│ ┌─────────┐  ┌─────────┐  ┌─────────┐                  │
│ │ Scout 1 │  │ Scout 2 │  │ Scout 3 │                  │
│ │ Existing│  │ Similar │  │ Config/ │                  │
│ │ patterns│  │ features│  │ deps    │                  │
│ └────┬────┘  └────┬────┘  └────┬────┘                  │
│      └───────────┼───────────┘                         │
│                  ▼                                      │
├─────────────────────────────────────────────────────────┤
│ Phase 2: Planning (Sequential)                          │
├─────────────────────────────────────────────────────────┤
│              ┌───────────┐                              │
│              │ Architect │                              │
│              │  (Plan)   │                              │
│              └─────┬─────┘                              │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 3: Implementation (Parallel)                      │
├─────────────────────────────────────────────────────────┤
│ ┌─────────┐  ┌─────────┐  ┌─────────┐                  │
│ │Builder 1│  │Builder 2│  │Builder 3│                  │
│ │ Models  │  │  APIs   │  │   UI    │                  │
│ └────┬────┘  └────┬────┘  └────┬────┘                  │
│      └───────────┼───────────┘                         │
│                  ▼                                      │
├─────────────────────────────────────────────────────────┤
│ Phase 4: Verification (Sequential)                      │
├─────────────────────────────────────────────────────────┤
│              ┌───────────┐                              │
│              │  Runner   │                              │
│              │  (Tests)  │                              │
│              └───────────┘                              │
└─────────────────────────────────────────────────────────┘
```

---

## Workflow 2: Bug Hunt

**When to use**: Investigating and fixing an elusive bug

```
┌─────────────────────────────────────────────────────────┐
│ Phase 1: Investigate (Parallel)                         │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│ │ Scout 1  │  │ Scout 2  │  │ Scout 3  │               │
│ │ Error    │  │ Related  │  │ Recent   │               │
│ │ location │  │ code     │  │ changes  │               │
│ └─────┬────┘  └────┬─────┘  └────┬─────┘               │
│       └────────────┼─────────────┘                      │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 2: Analyze (Sequential)                           │
├─────────────────────────────────────────────────────────┤
│              ┌────────────┐                             │
│              │  Analyst   │                             │
│              │ (general)  │                             │
│              │ Root cause │                             │
│              └─────┬──────┘                             │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 3: Fix + Verify (Sequential)                      │
├─────────────────────────────────────────────────────────┤
│ ┌───────────┐         ┌───────────┐                    │
│ │  Builder  │────────▶│  Runner   │                    │
│ │  (Fix)    │         │  (Test)   │                    │
│ └───────────┘         └───────────┘                    │
└─────────────────────────────────────────────────────────┘
```

---

## Workflow 3: Large-Scale Refactor

**When to use**: Renaming, restructuring, or updating patterns across many files

```
┌─────────────────────────────────────────────────────────┐
│ Phase 1: Map (Sequential)                               │
├─────────────────────────────────────────────────────────┤
│              ┌───────────┐                              │
│              │   Scout   │                              │
│              │ Find ALL  │                              │
│              │ instances │                              │
│              └─────┬─────┘                              │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 2: Plan (Sequential)                              │
├─────────────────────────────────────────────────────────┤
│              ┌───────────┐                              │
│              │ Architect │                              │
│              │  Order +  │                              │
│              │  Strategy │                              │
│              └─────┬─────┘                              │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 3: Execute (Batched Parallel)                     │
├─────────────────────────────────────────────────────────┤
│ Batch 1:                                                │
│ ┌────────┐ ┌────────┐ ┌────────┐                       │
│ │Builder1│ │Builder2│ │Builder3│                       │
│ └───┬────┘ └───┬────┘ └───┬────┘                       │
│     └──────────┼──────────┘                             │
│                ▼                                        │
│          ┌──────────┐                                   │
│          │  Runner  │ (verify batch)                    │
│          └────┬─────┘                                   │
│               ▼                                         │
│ Batch 2: (repeat)                                       │
└─────────────────────────────────────────────────────────┘
```

---

## Workflow 4: Codebase Onboarding

**When to use**: Understanding a new or unfamiliar codebase

```
┌─────────────────────────────────────────────────────────┐
│ Phase 1: Survey (Parallel)                              │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│ │ Scout 1  │  │ Scout 2  │  │ Scout 3  │               │
│ │ Structure│  │ Entry    │  │ Config/  │               │
│ │ & Layout │  │ points   │  │ Deps     │               │
│ └─────┬────┘  └────┬─────┘  └────┬─────┘               │
│       └────────────┼─────────────┘                      │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 2: Deep Dive (Parallel)                           │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│ │ Scout 4  │  │ Scout 5  │  │ Scout 6  │               │
│ │ Core     │  │ Data     │  │ API      │               │
│ │ logic    │  │ models   │  │ layer    │               │
│ └─────┬────┘  └────┬─────┘  └────┬─────┘               │
│       └────────────┼─────────────┘                      │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 3: Synthesize (Sequential)                        │
├─────────────────────────────────────────────────────────┤
│              ┌────────────┐                             │
│              │  Analyst   │                             │
│              │ (general)  │                             │
│              │ Summarize  │                             │
│              └────────────┘                             │
└─────────────────────────────────────────────────────────┘
```

---

## Workflow 5: Security Audit

**When to use**: Reviewing code for security vulnerabilities

```
┌─────────────────────────────────────────────────────────┐
│ Phase 1: Scan (Parallel)                                │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│ │ Scout 1  │  │ Scout 2  │  │ Scout 3  │               │
│ │ Input    │  │ Auth/    │  │ Data     │               │
│ │ handling │  │ AuthZ    │  │ exposure │               │
│ └─────┬────┘  └────┬─────┘  └────┬─────┘               │
│       └────────────┼─────────────┘                      │
│                    ▼                                    │
├─────────────────────────────────────────────────────────┤
│ Phase 2: Analyze (Sequential per finding)               │
├─────────────────────────────────────────────────────────┤
│ For each potential issue:                               │
│              ┌────────────┐                             │
│              │  Reviewer  │                             │
│              │  Confirm   │                             │
│              │  severity  │                             │
│              └────────────┘                             │
├─────────────────────────────────────────────────────────┤
│ Phase 3: Report (Sequential)                            │
├─────────────────────────────────────────────────────────┤
│              ┌────────────┐                             │
│              │  Builder   │                             │
│              │  Generate  │                             │
│              │  report    │                             │
│              └────────────┘                             │
└─────────────────────────────────────────────────────────┘
```

---

## Anti-Patterns to Avoid

### ❌ Sequential Everything
Don't run all agents one-at-a-time when they could run in parallel.

### ❌ Overly Large Tasks
Don't give one agent too much to do. Break into smaller, focused tasks.

### ❌ Missing Context
Don't spawn agents without providing findings from previous phases.

### ❌ Premature Implementation
Don't skip discovery and planning phases for complex tasks.

### ❌ No Verification
Always verify changes with tests or exploratory agents.
