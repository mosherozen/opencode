# CI and Container Integration

## GitHub Actions

```yaml
name: Visual Regression Tests

on:
  pull_request:
  push:
    branches: [main]

jobs:
  visual-tests:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        browser: [chromium, firefox, webkit]

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install browser
        run: npx playwright install "${{ matrix.browser }}" --with-deps

      - name: Build application
        run: npm run build

      - name: Run visual tests
        run: >-
          npx playwright test
          --project="${{ matrix.browser }}-visual"

      - name: Upload visual failure artifacts
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: visual-${{ matrix.browser }}
          path: |
            test-results/
            playwright-report/
```

If the Playwright config declares `webServer`, let Playwright start and stop the
application. Otherwise use a CI-native service or a startup command with an
explicit readiness check.

## Baseline Update Policy

Do not update, commit, or push baselines automatically from an ordinary test
run. A safe workflow is:

1. CI uploads actual, expected, and diff artifacts.
2. A developer confirms the application change is intentional.
3. Baselines are regenerated in the canonical environment.
4. The baseline diff is reviewed in the pull request.

If a dedicated baseline-update workflow exists, require an explicit manual
dispatch or approved label and use least-privilege repository permissions.

## Containerized Environment

Pin the Playwright image to the version used by the project:

```dockerfile
FROM mcr.microsoft.com/playwright:v1.48.2-noble

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

CMD ["npx", "playwright", "test", "--project=chromium-visual"]
```

Keep the `@playwright/test` package and container image versions compatible.
Run baseline generation and CI comparison in the same image.

## CI Checklist

- Pin Node, Playwright, action, and container versions.
- Install only the browsers used by the selected matrix job.
- Cache package-manager downloads, not mutable rendered output.
- Upload Playwright reports and test results only when useful.
- Keep secrets out of screenshots and traces.
- Make the server readiness check explicit.
- Review baseline changes; never accept them solely because CI generated them.
