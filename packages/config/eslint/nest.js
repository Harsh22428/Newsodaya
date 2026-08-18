import base from './base.js'
import tseslint from 'typescript-eslint'

export default tseslint.config(...base, {
  rules: {
    // Nest's DI + decorator metadata needs these relaxations.
    '@typescript-eslint/no-extraneous-class': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/consistent-type-imports': 'off',
  },
})
