const parts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function manila(value: string | number) {
  const found = Object.fromEntries(
    parts.formatToParts(new Date(value)).map((part) => [part.type, part.value]),
  )
  return {
    date: `${found.day} ${found.month} ${found.year}`,
    time: `${found.hour}:${found.minute}`,
  }
}

/** "22 Dec 2026, 14:05" in Asia/Manila. */
export function formatDateTime(value: string | number): string {
  const { date, time } = manila(value)
  return `${date}, ${time}`
}

export const formatTime = (value: string | number) => manila(value).time

/** Rounds down, so a value below the review threshold never displays as the threshold. */
export function formatConfidence(confidence: number): string {
  // The small addition undoes float error: 0.57 * 100 is 56.999999999999996.
  return `${Math.floor(confidence * 100 + 1e-9)}%`
}

export const formatAttempts = (attempts: number) =>
  `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`

export const shortId = (submissionId: string) => submissionId.slice(0, 8)

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`
