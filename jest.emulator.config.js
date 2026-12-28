const { transform } = require('jest-expo/jest-preset');

// These tests need plain Node and running emulators, so they run apart from the app tests.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/{rules,sync}/**/*.test.ts'],
  transform,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
