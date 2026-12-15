// Jest en modo ESM para las pruebas HTTP del Lab 04 (el proyecto usa "type": "module")
export default {
  rootDir: '..',
  testRegex: 'test/auth\\.e2e-spec\\.ts$',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/tsconfig.json' }],
  },
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  maxWorkers: 1,
};
