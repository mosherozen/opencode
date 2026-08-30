---
description: Request an optional cross-functional business review of the current task or decision
agent: orchestrator
---

Run a Business Review. Launch ALL business agents in parallel to assess the current task, decision, or project:

1. **@cfo** — Cost analysis, resource optimization, ROI, budget implications
2. **@marketing** — Brand positioning, user messaging, go-to-market strategy
3. **@competitive-analyst** — Competitive landscape, differentiation, timing
4. **@biz-dev** — Partnerships, integrations, growth opportunities

Collect their assessments and present a consolidated **Business Review Report**:

```text
## Business Review Report

### CFO Assessment
[Summary of cost/ROI analysis]

### Marketing Assessment
[Summary of brand/messaging analysis]

### Competitive Assessment
[Summary of competitive landscape analysis]

### Business Development Assessment
[Summary of partnership/growth analysis]

### Consolidated Recommendation
[Synthesized recommendation with any conditions or concerns]
```

If there is a disagreement between business agents, escalate to **@ceo** for a tie-breaking decision.

If the user provided context in `$ARGUMENTS`, use it as the subject of the review.
