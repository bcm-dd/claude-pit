# Agent Role Templates

This directory contains templates for common agent roles in team compositions.

## How to Use

When orchestrating agents, assign clear roles with specific responsibilities. These templates provide starting points for task descriptions.

---

## Scout Agent (Explore)

**Purpose**: Rapidly map and understand codebases

**Task Template**:
```
Explore the codebase to find [TARGET].

Focus on:
- [SPECIFIC AREA 1]
- [SPECIFIC AREA 2]

Return:
- File paths with line numbers
- Brief description of what each finding does
- Any patterns or conventions observed
```

**Example**:
```
Explore the codebase to find all error handling patterns.

Focus on:
- Try/catch blocks and error boundaries
- Custom error classes
- Error logging and reporting

Return:
- File paths with line numbers
- The error handling approach used in each
- Recommendations for consistency
```

---

## Architect Agent (Plan)

**Purpose**: Design implementation strategies and make architectural decisions

**Task Template**:
```
Design an implementation plan for [FEATURE/CHANGE].

Context:
- [RELEVANT FINDINGS FROM EXPLORATION]
- [CONSTRAINTS OR REQUIREMENTS]

Consider:
- Impact on existing code
- Breaking changes
- Testing strategy

Output a step-by-step plan with:
- Specific files to create/modify
- Order of operations
- Risk areas to watch
```

---

## Builder Agent (general-purpose)

**Purpose**: Implement specific, well-defined changes

**Task Template**:
```
Implement [SPECIFIC CHANGE].

Requirements:
- [REQUIREMENT 1]
- [REQUIREMENT 2]

Files to modify:
- [FILE 1]: [WHAT TO CHANGE]
- [FILE 2]: [WHAT TO CHANGE]

Follow existing patterns from [REFERENCE FILE/PATTERN].
```

---

## Runner Agent (Bash)

**Purpose**: Execute commands, run tests, manage git operations

**Task Template**:
```
Run [COMMAND/TASK].

Expected outcome: [WHAT SUCCESS LOOKS LIKE]

If errors occur:
- [HOW TO HANDLE ERROR TYPE 1]
- [HOW TO HANDLE ERROR TYPE 2]
```

---

## Researcher Agent (general-purpose)

**Purpose**: Gather external information and best practices

**Task Template**:
```
Research [TOPIC].

Questions to answer:
- [QUESTION 1]
- [QUESTION 2]

Focus on:
- Current best practices (2024+)
- Security considerations
- Performance implications

Summarize findings with actionable recommendations.
```

---

## Reviewer Agent (Explore + general-purpose)

**Purpose**: Audit code for issues, patterns, or compliance

**Task Template**:
```
Review [SCOPE] for [CONCERN].

Check for:
- [ISSUE TYPE 1]
- [ISSUE TYPE 2]

For each finding, provide:
- Location (file:line)
- Severity (high/medium/low)
- Recommended fix
```

---

## Combining Roles

Agents can be combined for complex operations:

### Scout → Architect → Builder Pipeline
1. Scout finds relevant code
2. Architect designs changes based on findings
3. Builder implements the design

### Parallel Scouts
Multiple scouts can explore different areas simultaneously:
- Scout 1: Frontend components
- Scout 2: Backend APIs
- Scout 3: Database layer

### Builder Swarm
Multiple builders can work on independent files:
- Builder 1: Update model files
- Builder 2: Update controller files
- Builder 3: Update test files
