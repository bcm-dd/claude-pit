# Claude Code Agent Orchestration

This repository contains patterns and instructions for orchestrating teams of agents using Claude Code's native Task tool.

## Core Concept

Claude Code can spawn specialized subagents to handle complex, multi-step tasks. This framework provides patterns for:
- Breaking down complex projects into agent-appropriate tasks
- Choosing the right agent type for each task
- Coordinating parallel and sequential work
- Managing context and information flow between agents

## Available Agent Types

| Agent | Use For | Tools Available |
|-------|---------|-----------------|
| `Explore` | Codebase exploration, finding files, understanding structure | Read, Glob, Grep, WebFetch, WebSearch |
| `Plan` | Designing implementation strategies, architectural decisions | Read, Glob, Grep, WebFetch, WebSearch |
| `Bash` | Git operations, running commands, builds, tests | Bash |
| `general-purpose` | Complex multi-step tasks, research, code changes | All tools |

## Orchestration Patterns

### Pattern 1: Parallel Exploration
When you need to understand multiple parts of a codebase simultaneously:

```
Task 1 (Explore): "Find all API endpoint definitions"
Task 2 (Explore): "Find all database models"
Task 3 (Explore): "Find authentication/authorization code"
→ Run in parallel, synthesize results
```

### Pattern 2: Plan Then Execute
For complex features or refactors:

```
Task 1 (Plan): "Design implementation strategy for [feature]"
→ Wait for plan
Task 2+ (general-purpose): Execute each step of the plan
```

### Pattern 3: Divide and Conquer
For large-scale changes across many files:

```
Task 1 (Explore): "Find all files that need changes"
→ Wait for file list
Task 2-N (general-purpose): "Update [specific file] with [specific change]"
→ Run in parallel batches
```

### Pattern 4: Research Then Implement
When external knowledge is needed:

```
Task 1 (general-purpose): "Research best practices for [topic]"
→ Wait for research
Task 2 (Plan): "Design implementation based on research"
→ Wait for plan
Task 3+ (general-purpose): Execute implementation
```

## Team Compositions

### Feature Development Team
- 1x Explore agent: Understand existing code
- 1x Plan agent: Design the implementation
- Nx general-purpose agents: Implement components in parallel
- 1x Bash agent: Run tests and builds

### Bug Investigation Team
- 2-3x Explore agents (parallel): Search for error patterns, related code, recent changes
- 1x general-purpose agent: Analyze findings and implement fix
- 1x Bash agent: Verify fix with tests

### Refactoring Team
- 1x Explore agent: Map all usages and dependencies
- 1x Plan agent: Create safe refactoring strategy
- Nx general-purpose agents: Execute refactoring in phases
- 1x Bash agent: Run tests after each phase

### Documentation Team
- 2x Explore agents (parallel): Analyze code structure and patterns
- 1x general-purpose agent: Generate documentation

## Best Practices

### 1. Right-size Your Agents
- Use `Explore` for read-only investigation (faster, focused)
- Use `Plan` when you need strategic thinking without execution
- Use `general-purpose` when you need to make changes or do complex reasoning
- Use `Bash` for isolated command execution

### 2. Maximize Parallelism
- Independent explorations should run in parallel
- Independent file edits can run in parallel
- Dependent tasks must run sequentially

### 3. Clear Task Descriptions
Each agent task should specify:
- **Goal**: What to find/do
- **Scope**: Where to look/what to change
- **Output**: What information to return

### 4. Context Management
- Agents don't share context automatically
- Summarize relevant findings when spawning dependent agents
- Keep task descriptions self-contained

### 5. Error Recovery
- If an agent fails, analyze the error before retrying
- Consider breaking failed tasks into smaller pieces
- Use Explore agents to gather more context if needed

## Example: Implementing a New Feature

```markdown
## Task: Add user authentication to the API

### Phase 1: Discovery (parallel)
- Explore: "Find existing auth code, middleware, and user models"
- Explore: "Find all API routes that need protection"
- Explore: "Find configuration and environment variable patterns"

### Phase 2: Planning (sequential)
- Plan: "Design auth implementation based on:
  - Existing patterns: [from Phase 1]
  - Routes to protect: [from Phase 1]
  - Config approach: [from Phase 1]"

### Phase 3: Implementation (parallel where possible)
- general-purpose: "Implement auth middleware"
- general-purpose: "Add user model and migration"
- general-purpose: "Create login/logout endpoints"

### Phase 4: Integration (sequential)
- general-purpose: "Apply auth middleware to protected routes"
- Bash: "Run migrations and tests"

### Phase 5: Verification
- Bash: "Run full test suite"
- Explore: "Verify all routes are properly protected"
```

## Quick Reference

### Spawning Parallel Agents
Send multiple Task tool calls in a single message for parallel execution.

### Agent Selection Flowchart
```
Need to find/understand code? → Explore
Need to design/plan? → Plan
Need to run commands? → Bash
Need to reason + change code? → general-purpose
```

### Thoroughness Levels for Explore
- `quick`: Basic search, first matches
- `medium`: Moderate exploration
- `very thorough`: Comprehensive analysis across multiple locations
