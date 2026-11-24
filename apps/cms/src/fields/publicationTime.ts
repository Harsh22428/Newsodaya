const istOffset = 330 * 60_000

export function istDateTime(date: Date): string {
  return new Date(date.getTime() + istOffset).toISOString().slice(0, 16)
}

export function istDateKey(date = new Date()): string {
  return istDateTime(date).slice(0, 10)
}

export function fromIstDateTime(value: string): string {
  return new Date(`${value}+05:30`).toISOString()
}
