import { expect, test } from './test.ts'

test('the app is served with security headers', async ({ request }) => {
  const res = await request.get('/')
  const headers = res.headers()
  expect(headers['content-security-policy']).toContain("script-src 'self'")
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('no-referrer')
  expect(headers['strict-transport-security']).toContain('max-age=')
})

test("the admin dashboard keeps PocketBase's own policy", async ({ request }) => {
  const res = await request.get('/_/')
  expect(res.headers()['content-security-policy']).not.toContain("script-src 'self';")
})
