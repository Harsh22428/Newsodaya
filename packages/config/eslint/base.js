import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      '.next/**',
      'node_modules/**',
      'build/**',
      'coverage/**',
      'drizzle/**',
      '**/*.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      // Everything here runs on Node, in a browser, or both. Without these,
      // no-undef flags fetch, console and process as undefined -- which is
      // noise, not signal.
      globals: { ...globals.node, ...globals.browser, ...globals.es2023 },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      // TypeScript already checks this, and it misfires on generated migration
      // files that reference types by name only.
      'no-undef': 'off',
    },
  },
  {
    // Plain JS: no type checker, so no-undef IS the only guard. Keep it on.
    files: ['**/*.mjs', '**/*.js'],
    rules: { 'no-undef': 'error' },
  },
  prettier,
)
