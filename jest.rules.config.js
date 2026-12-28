const { transform } = require('jest-expo/jest-preset');

// The rules tests need plain Node and a running emulator, so they run apart from the app tests.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/rules/**/*.test.ts'],
  transform,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
