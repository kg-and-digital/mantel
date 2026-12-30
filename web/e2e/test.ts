import { test as base, expect } from '@playwright/test'

/**
 * Every end-to-end test runs through this: it fails if the page breaks the Content-Security-Policy
 * (pocketbase/pb_hooks/security_headers.pb.js), so a blocked script, style or image is caught wherever it happens.
 */
export const test = base.extend<{ cspWatch: void }>({
  cspWatch: [
    async ({ page }, use) => {
      const violations: string[] = []
      page.on('console', (msg) => {
        if (/Content[- ]Security[- ]Policy/i.test(msg.text())) violations.push(msg.text())
      })
      await use()
      expect(violations, 'Content-Security-Policy violations').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
export type { Page } from '@playwright/test'
