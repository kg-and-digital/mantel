import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const appCss = read('../src/index.css')
const brandPage = read('../../foundations/brand.html')

// foundations/brand.html is a static page for reviewing the brand. It copies the colour tokens, so this
// fails if they drift from the app's stylesheet: update the page when a colour changes.

/** --color-* values inside the first block that follows `selector` in `css`. */
function colours(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(selector)
  if (start < 0) throw new Error(`No ${selector} block`)
  const open = css.indexOf('{', start)
  const close = css.indexOf('}', open)
  const values: Record<string, string> = {}
  for (const m of css.slice(open, close).matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi)) {
    values[m[1]] = m[2].toLowerCase()
  }
  return values
}

describe('brand page', () => {
  it('shows exactly the light colours the app uses', () => {
    const app = colours(appCss, '@theme')
    expect(Object.keys(app).length).toBeGreaterThan(20)
    expect(colours(brandPage, ':root {')).toEqual(app)
  })

  it('shows exactly the dark colours the app uses', () => {
    // A colour missing from a dark block keeps its light value, so compare what each one ends up as.
    const dark = (css: string, light: string, selector: string) => ({
      ...colours(css, light),
      ...colours(css, selector),
    })
    const app = dark(appCss, '@theme', ":root[data-theme='dark']")
    expect(dark(brandPage, ':root {', ":root[data-theme='dark']")).toEqual(app)
    // Each file also repeats its dark values for the device setting; both copies must agree.
    expect(dark(appCss, '@theme', ":root:not([data-theme='light'])")).toEqual(app)
    expect(dark(brandPage, ':root {', ":root:not([data-theme='light'])")).toEqual(app)
  })
})
