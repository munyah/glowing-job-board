// Pinned before nextJest/jsdom initialize so worker processes inherit a
// fixed timezone from the start (mutating process.env.TZ later, e.g. in
// jest.setup.ts, does not reliably re-flow into an already-initialized
// jsdom Realm's cached timezone).
process.env.TZ = 'UTC'

import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/e2e/', '<rootDir>/src/__tests__/fixtures/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts'],
}

export default createJestConfig(config)
