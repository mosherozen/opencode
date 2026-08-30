# Component Visual Patterns

Capture a component's meaningful variants and interaction states with locator
screenshots. Give each state a stable test name and baseline name.

## Variant Matrix

```typescript
import { expect, test } from '@playwright/test'

const variants = [
  { name: 'basic', query: 'variant=basic' },
  { name: 'with-image', query: 'variant=with-image' },
  { name: 'loading', query: 'variant=loading' },
  { name: 'error', query: 'variant=error' },
]

for (const variant of variants) {
  test(`card ${variant.name}`, async ({ page }) => {
    await page.goto(`/storybook/card?${variant.query}`)
    const card = page.getByTestId('card')
    await expect(card).toBeVisible()
    await expect(card).toHaveScreenshot(`card-${variant.name}.png`, {
      animations: 'disabled',
    })
  })
}
```

Use a component harness, Storybook story, or dedicated route that supplies
deterministic props. Do not make the visual test depend on unrelated page data.

## Interaction States

```typescript
test.describe('primary button', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/buttons')
  })

  test('default', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Save' }))
      .toHaveScreenshot('button-default.png')
  })

  test('hover', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Save' })
    await button.hover()
    await expect(button).toHaveScreenshot('button-hover.png')
  })

  test('focus', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Save' })
    await button.focus()
    await expect(button).toBeFocused()
    await expect(button).toHaveScreenshot('button-focus.png')
  })

  test('disabled', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Save changes' })
    await expect(button).toBeDisabled()
    await expect(button).toHaveScreenshot('button-disabled.png')
  })
})
```

Keep loading, selected, expanded, invalid, and pressed states only when the
component exposes them.

## Form Validation

```typescript
test('contact form states', async ({ page }) => {
  await page.goto('/forms/contact')
  const form = page.getByTestId('contact-form')

  await expect(form).toHaveScreenshot('contact-initial.png')

  await page.getByLabel('Email').fill('invalid-email')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Enter a valid email')).toBeVisible()
  await expect(form).toHaveScreenshot('contact-invalid.png')

  await page.getByLabel('Email').fill('test@example.com')
  await expect(form).toHaveScreenshot('contact-valid.png')
})
```

Assert that validation is present before taking the screenshot. The screenshot
should not be the only proof that validation occurred.

## Modal and Scrolling States

```typescript
test('modal layout and scroll position', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('open-modal').click()

  const modal = page.getByRole('dialog')
  await expect(modal).toBeVisible()
  await expect(modal).toHaveScreenshot('modal-open.png', {
    animations: 'disabled',
  })

  const content = modal.getByTestId('modal-content')
  await content.evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2
  })
  await expect(modal).toHaveScreenshot('modal-scrolled.png', {
    animations: 'disabled',
  })
})
```

## Component Checklist

- Capture the smallest locator that contains the visual contract.
- Include only supported variants and states.
- Supply deterministic props and assets.
- Assert state semantically before taking the screenshot.
- Use stable locators based on role, label, or test ID.
- Keep each baseline name unique and descriptive.
