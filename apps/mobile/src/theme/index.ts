import { useColorScheme } from 'react-native'
import { darkTheme, lightTheme, type NativeTheme } from '@newsodaya/ui-tokens/native'

/**
 * Theme hook.
 *
 * The palette comes from @newsodaya/ui-tokens, the same TS source the web CSS
 * is generated from -- which is the whole reason the tokens live in TypeScript
 * rather than in a stylesheet. React Native has no CSS custom properties, so a
 * plain object is the only portable form.
 */
export function useTheme(): NativeTheme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme
}

export { lightTheme, darkTheme }
export type { NativeTheme }
