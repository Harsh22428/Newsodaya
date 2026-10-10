/**
 * Editorial ordering for state lists.
 *
 * Every state is covered, but they are not equally read: Uttar Pradesh and
 * Delhi lead, then the large Hindi-belt and metro states, then everything
 * else alphabetically. One list so the home block, the footer and any future
 * picker agree on the order.
 */
const PRIORITY = [
  'uttar-pradesh',
  'delhi',
  'bihar',
  'madhya-pradesh',
  'rajasthan',
  'maharashtra',
  'west-bengal',
  'gujarat',
  'haryana',
  'punjab',
  'jharkhand',
  'uttarakhand',
]

export interface StateRef {
  slug: string
  name_hi: string | null
  name_en: string | null
}

export function orderStates<T extends StateRef>(states: T[]): T[] {
  const rank = (s: T) => {
    const i = PRIORITY.indexOf(s.slug)
    return i === -1 ? PRIORITY.length : i
  }
  return [...states].sort(
    (a, b) => rank(a) - rank(b) || (a.name_en ?? a.slug).localeCompare(b.name_en ?? b.slug),
  )
}

/** How many states count as "the big ones" wherever the list is cut short. */
export const PRIORITY_STATE_COUNT = PRIORITY.length
