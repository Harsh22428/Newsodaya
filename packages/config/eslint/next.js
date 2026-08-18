import react from './react.js'
import tseslint from 'typescript-eslint'

export default tseslint.config(...react, {
  files: ['**/*.tsx'],
  rules: {
    '@typescript-eslint/no-explicit-any': 'warn',
  },
})
