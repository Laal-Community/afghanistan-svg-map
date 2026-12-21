/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  testMatch: ["**/__tests__/**/*.test.ts", "**/__tests__/**/*.test.tsx"],
  moduleNameMapper: {
    // Strip the .js suffix so Jest can resolve ./index.js -> ./index.ts
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: { jsx: "react-jsx", esModuleInterop: true, isolatedModules: true } }],
  },
  // Coverage (npm run test:coverage). types.ts only holds type declarations.
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/types.ts"],
  coverageReporters: ["text", "text-summary", "json-summary", "lcov"],
  // A little below the current numbers so CI catches real regressions.
  coverageThreshold: {
    global: { statements: 90, branches: 78, functions: 80, lines: 92 },
  },
};
