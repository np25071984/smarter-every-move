import js from '@eslint/js'
import tseslint from 'typescript-eslint'

// The pure core: the checkers and chess rules, AI, lessons, puzzles, progress and the texts (docs/IMPLEMENTATION.md §1).
const core = ['src/rules/**/*.ts', 'src/chess/**/*.ts', 'src/ai/**/*.ts', 'src/lessons/**/*.ts', 'src/puzzles/**/*.ts', 'src/progress/**/*.ts', 'src/i18n/**/*.ts']

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: core,
    ignores: ['src/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['**/ui/**', '**/app/**'], message: 'The core imports nothing from the interface.' }] }],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'localStorage', 'navigator', 'performance', 'Date', 'setTimeout', 'setInterval', 'requestAnimationFrame'].map((name) => ({
          name,
          message: 'The core is pure: no browser, storage, clock or timer.',
        })),
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "MemberExpression[object.name='Math'][property.name='random']", message: 'Randomness comes from the generator passed in, so tests can repeat a game.' },
      ],
    },
  },
)
