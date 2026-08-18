import reactHooks from 'eslint-plugin-react-hooks'
import base from './base.js'
import tseslint from 'typescript-eslint'

/**
 * Hooks rules for anything rendering React -- web and React Native alike.
 *
 * exhaustive-deps is a warning rather than an error: it is right most of the
 * time and wrong often enough (deliberately-stale closures, refs used as
 * latches) that treating it as a build failure teaches people to disable it
 * wholesale, which is worse than reading the warnings.
 */
export default tseslint.config(...base, {
  plugins: { 'react-hooks': reactHooks },
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  },
})
