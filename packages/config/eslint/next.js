import base from './base.js'
import tseslint from 'typescript-eslint'

export default tseslint.config(...base, {
  files: ['**/*.tsx'],
  rules: {
    '@typescript-eslint/no-explicit-any': 'warn',
  },
})
