import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { useTheme } from '@/theme'

/**
 * The five-item bottom bar from the sketch (PRD §6.1).
 *
 * Five is the ceiling: Devanagari labels are wider than Latin, and a sixth tab
 * makes them ellipsise on a 360px screen. That is why शॉर्ट खबरें and
 * सत्यापन/संपादकीय share one tab with a badge rather than getting one each.
 */
const TABS = [
  { name: 'index', title: 'होम', icon: '⌂' },
  { name: 'rashifal', title: 'राशिफल', icon: '☼' },
  { name: 'short-news', title: 'शॉर्ट खबरें', icon: '≡' },
  { name: 'public-report', title: 'पब्लिक रिपोर्ट', icon: '◈' },
  { name: 'profile', title: 'प्रोफाइल', icon: '◎' },
] as const

export default function TabsLayout() {
  const t = useTheme()

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: t.color.dawn3,
        tabBarInactiveTintColor: t.color.fgSoft,
        tabBarStyle: { backgroundColor: t.color.surface, borderTopColor: t.color.border },
        // 11px so the longest label, पब्लिक रिपोर्ट, fits without truncating.
        tabBarLabelStyle: { fontSize: 11 },
        headerStyle: { backgroundColor: t.color.surface },
        headerTintColor: t.color.fg,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontSize: 20, lineHeight: 22 }}>{tab.icon}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  )
}
