---
description: Run a security scan on the codebase
agent: code-review
---

The user's arguments are available in `$ARGUMENTS`. If arguments specify a path or scope, limit the scan accordingly.

## Instructions

1. Perform a comprehensive security audit of the codebase:

   **Dependency Analysis:**
   - Check for known vulnerabilities: `npm audit` or `bun audit` (if available)
   - Review package.json for outdated or unmaintained dependencies
   - Check for dependencies with known CVEs

   **Code Security Review:**
   - Scan for hardcoded secrets, API keys, tokens, passwords
   - Check for SQL injection, XSS, CSRF vulnerabilities
   - Review authentication and authorization patterns
   - Check for insecure randomness, weak crypto
   - Look for path traversal, command injection risks
   - Review file permissions and access controls

   **Configuration Security:**
   - Check .gitignore for sensitive file exclusions
   - Review environment variable handling
   - Check for debug mode in production configs
   - Verify no secrets in git history (last 10 commits)

   **Infrastructure Security (if applicable):**
   - Review Dockerfile security (non-root user, minimal base image)
   - Check Kubernetes manifests for security context
   - Review Terraform configs for security best practices

2. Generate a Security Report:

   ```text
   ## Security Scan Report

   **Scan Date:** [date]
   **Scope:** [files scanned]

   ### Critical Issues
   [Issues that need immediate fix]

   ### High Priority
   [Issues that should be fixed soon]

   ### Medium Priority
   [Issues to address in next sprint]

   ### Low Priority / Recommendations
   [Best practice improvements]

   ### Summary
   - Critical: X
   - High: X
   - Medium: X
   - Low: X
   - Overall Risk Level: [Low/Medium/High/Critical]
   ```

3. For each issue found, provide:
   - File and line number
   - Description of the vulnerability
   - Severity (Critical/High/Medium/Low)
   - Recommended fix with code example

## Guardrails

- Never modify code during a scan — this is read-only
- Never expose actual secrets in the report — redact them
- Always check git history for leaked secrets
- Be thorough — false negatives are worse than false positives
