# claude-pit

**P**atterns for **I**ntelligent **T**eams — A framework for orchestrating agent teams with Claude Code.

## What is this?

This repository contains instructions, patterns, and templates for using Claude Code's native Task tool to orchestrate teams of specialized agents on complex software engineering tasks.

Instead of one agent doing everything sequentially, you can:
- **Parallelize** exploration across multiple scouts
- **Specialize** agents for planning, building, or running commands
- **Coordinate** teams for complex multi-phase projects

## Quick Start

1. Clone this repo into your project (or copy the CLAUDE.md file)
2. Claude Code will automatically read the orchestration instructions
3. For complex tasks, it will spawn and coordinate agent teams

## Structure

```
├── CLAUDE.md           # Core orchestration instructions (Claude reads this)
├── agents/             # Agent role templates
│   └── README.md       # Scout, Architect, Builder, Runner, etc.
└── workflows/          # Common orchestration patterns
    └── README.md       # Feature dev, bug hunt, refactoring, etc.
```

## Agent Types

| Agent | Type | Best For |
|-------|------|----------|
| Scout | `Explore` | Finding code, understanding structure |
| Architect | `Plan` | Designing implementations |
| Builder | `general-purpose` | Writing and modifying code |
| Runner | `Bash` | Commands, tests, git operations |
| Researcher | `general-purpose` | External info gathering |

## Example Workflow

**Task**: Add authentication to an API

```
Phase 1: Discovery (parallel)
├── Scout 1: Find existing auth patterns
├── Scout 2: Find routes needing protection
└── Scout 3: Find config/env patterns

Phase 2: Planning (sequential)
└── Architect: Design auth implementation

Phase 3: Implementation (parallel)
├── Builder 1: Auth middleware
├── Builder 2: User model
└── Builder 3: Login endpoints

Phase 4: Verification
└── Runner: Tests + build
```

## Key Principles

1. **Right-size agents** — Use Explore for reading, Bash for commands, general-purpose for complex reasoning
2. **Maximize parallelism** — Independent tasks should run concurrently
3. **Clear handoffs** — Pass findings between phases explicitly
4. **Verify everything** — Always test/verify after changes

## Learn More

- [CLAUDE.md](./CLAUDE.md) — Full orchestration instructions
- [agents/](./agents/) — Role templates and examples
- [workflows/](./workflows/) — Common patterns with diagrams

## License

MIT
