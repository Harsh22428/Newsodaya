import next from '@newsodaya/config/eslint/next'
export default [
  ...next,
  { ignores: ['src/payload-types.ts', 'src/app/(payload)/admin/importMap.js'] },
]
