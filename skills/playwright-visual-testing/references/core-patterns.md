# Core Playwright Visual Patterns

## Basic Regression Test

```typescript
import { expect, test } from '@playwright/test'

test('homepage layout', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  await expect(page).toHaveScreenshot('homepage.png', {
    animations: 'disabled',
  })
})
```

Prefer an application-ready signal over `networkidle` when the page maintains
long-lived requests or background polling.

## Responsive Matrix

```typescript
import { expect, test } from '@playwright/test'

const viewports = [
  { name: 'mobile', width: 375, height: 667 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
]

for (const viewport of viewports) {
  test(`dashboard at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/dashboard')
    await expect(page.getByTestId('dashboard')).toBeVisible()

    await expect(page).toHaveScreenshot(
      `dashboard-${viewport.name}.png`,
      { animations: 'disabled' }
    )
  })
}
```

Use device projects when touch input, user agent, or device scale factor matters;
use explicit viewports when only CSS breakpoints matter.

## Cross-Browser Projects

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
```

```typescript
test('catalog rendering', async ({ page, browserName }) => {
  await page.goto('/catalog')
  await expect(page.getByTestId('catalog')).toBeVisible()

  await expect(page).toHaveScreenshot(`catalog-${browserName}.png`, {
    animations: 'disabled',
  })
})
```

Playwright stores project-specific snapshots. Compare each browser with its own
reviewed baseline rather than expecting byte-identical rendering across engines.

## Interaction and Animation States

```typescript
test('modal open and closed states', async ({ page }) => {
  await page.goto('/')
  const modal = page.getByRole('dialog')

  await page.getByTestId('open-modal').click()
  await expect(modal).toBeVisible()
  await expect(modal).toHaveCSS('opacity', '1')
  await expect(modal).toHaveScreenshot('modal-open.png', {
    animations: 'disabled',
  })

  await page.getByRole('button', { name: 'Close' }).click()
  await expect(modal).toBeHidden()
  await expect(page).toHaveScreenshot('modal-closed.png', {
    animations: 'disabled',
  })
})
```

Capture meaningful end states. Capture intermediate animation frames only when
the animation itself is the contract and time can be controlled reliably.

## Dynamic Content

Mask content that is intentionally variable but not under test:

```typescript
await expect(page).toHaveScreenshot('dashboard.png', {
  animations: 'disabled',
  mask: [
    page.getByTestId('current-time'),
    page.getByTestId('session-id'),
  ],
})
```

Prefer replacing deterministic test data when content shape matters:

```typescript
await page.addInitScript(() => {
  Date.now = () => new Date('2024-01-01T12:00:00Z').valueOf()
})
```

Do not mask a region merely because it is difficult to stabilize if its layout
or styling is part of the intended assertion.

## Shared Stabilization Helper

```typescript
import type { Page } from '@playwright/test'

export async function stabilizeForScreenshot(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
      }
    `,
  })
}
```

Keep default masks out of a global helper unless those elements are irrelevant
to every visual contract. Passing masks at the assertion makes omissions visible
to reviewers.

## Focus and Contrast States

```typescript
test('form focus indicators', async ({ page }) => {
  await page.goto('/form')

  const fields = [
    page.getByLabel('Name'),
    page.getByLabel('Email'),
    page.getByRole('button', { name: 'Submit' }),
  ]

  for (const [index, field] of fields.entries()) {
    await field.focus()
    await expect(field).toBeFocused()
    await expect(field).toHaveScreenshot(`focus-${index}.png`)
  }
})

test('dark color scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/form')
  await expect(page.getByRole('form')).toHaveScreenshot('form-dark.png')
})
```

Visual checks can confirm focus indicators and theme rendering. They do not
replace semantic accessibility tests, keyboard navigation checks, or an
accessibility scanner.

## Common Failure Causes

| Symptom | Fix |
| --- | --- |
| Fonts shift between runs | Bundle the font and wait for `document.fonts.ready` |
| Cursor or caret differs | Blur the field or hide the caret before capture |
| Animation produces diffs | Use `animations: 'disabled'` and wait for the final state |
| Live data changes | Seed deterministic data, intercept the request, or mask the narrow region |
| Browser results differ | Use project-specific baselines |
| Full-page image is noisy | Capture the smallest locator that proves the behavior |
