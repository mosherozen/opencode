# Configuration and Baseline Management

## Visual Project Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    },
  },
  projects: [
    {
      name: 'chromium-visual',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
      testMatch: '**/*.visual.spec.ts',
    },
    {
      name: 'firefox-visual',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 720 },
      },
      testMatch: '**/*.visual.spec.ts',
    },
    {
      name: 'webkit-visual',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 720 },
      },
      testMatch: '**/*.visual.spec.ts',
    },
    {
      name: 'mobile-chrome-visual',
      use: { ...devices['Pixel 5'] },
      testMatch: '**/*.visual.spec.ts',
    },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
```

Choose the smallest tolerance that accommodates understood renderer noise.
Never increase a threshold merely to silence an unexplained diff. Playwright's
supported screenshot options vary by version, so confirm the installed API
before copying configuration.

## Baseline Lifecycle

Create or update all selected baselines:

```bash
npx playwright test --update-snapshots
```

Update one test file:

```bash
npx playwright test tests/homepage.visual.spec.ts --update-snapshots
```

Review these files together:

1. the application change
2. the prior baseline
3. the actual image
4. the diff image
5. the proposed new baseline

Store baselines in version control when they are part of the test contract.
Generate them in the same container or operating system used by CI.

## Deterministic Inputs

Control inputs that affect rendering:

- browser and operating system
- viewport and device scale factor
- locale, timezone, and color scheme
- fonts and image assets
- API responses and database fixtures
- current time and random identifiers
- animations, transitions, carets, and focus

Use request interception for changing API data:

```typescript
await page.route('**/api/dashboard', async (route) => {
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      updatedAt: '2024-01-01T12:00:00Z',
      total: 42,
    }),
  })
})
```

Do not replace every image with a placeholder when image layout is part of the
visual contract. Block or replace only irrelevant resources.

## Performance

- Reuse authenticated storage state when authentication is not under test.
- Seed state through APIs instead of long UI setup flows.
- Capture locators rather than full pages.
- Run only the required browser and viewport matrix for each component.
- Keep workers at one in CI only if shared state or renderer contention makes it
  necessary; otherwise use safe parallelism.

## Debugging

Retain trace, actual, expected, and diff artifacts on failure. Add a targeted
debug screenshot only when the standard artifacts do not expose the issue:

```typescript
test('complex page', async ({ page }, testInfo) => {
  await page.goto('/complex-page')

  try {
    await expect(page).toHaveScreenshot('complex-page.png')
  } catch (error) {
    await page.screenshot({
      path: testInfo.outputPath('debug.png'),
      fullPage: true,
    })
    throw error
  }
})
```

Prefer `testInfo.outputPath` so artifacts stay in Playwright's per-test output
directory.

## Troubleshooting

| Failure | Investigation |
| --- | --- |
| Timing flake | Assert the exact ready condition; avoid arbitrary waits |
| Font differences | Bundle fonts, wait for them, and use the CI environment locally |
| Animation difference | Disable animations and assert the final state |
| Unexpected large diff | Check viewport, scale factor, locale, theme, and missing assets |
| Snapshot path mismatch | Confirm project name and `snapshotPathTemplate` |
| File size growth | Capture a locator or crop the contract, not the evidence |
