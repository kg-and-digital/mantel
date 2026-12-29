import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

// Regenerate icons with `npm run icons` after changing public/logo.svg.
const background = { background: '#F9F8F6' }

export default defineConfig({
  preset: {
    ...preset,
    transparent: { ...preset.transparent, padding: 0.2, resizeOptions: background },
    maskable: { ...preset.maskable, resizeOptions: background },
    apple: { ...preset.apple, resizeOptions: background },
  },
  images: ['public/logo.svg'],
})
