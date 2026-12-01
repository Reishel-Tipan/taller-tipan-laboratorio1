// Configuración de Jest para un proyecto NestJS en ESM ("type": "module")
/** @type {import('jest').Config} */
export default {
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  testEnvironment: 'node',
  // Muestra el resultado de cada caso (C01, C02, ...) también en terminales no interactivas
  reporters: ['default'],
  verbose: true,
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/../tsconfig.json' }],
  },
  // Permite importar './archivo.js' (nodenext) resolviendo el './archivo.ts'
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  collectCoverageFrom: ['**/*.(t|j)s', '!**/*.spec.ts', '!main.ts'],
  coverageDirectory: '../coverage',
  coverageReporters: ['text', 'lcov'],
};
