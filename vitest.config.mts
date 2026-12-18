import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    unstubEnvs: true,
    unstubGlobals: true,
    restoreMocks: true,
  },
})
