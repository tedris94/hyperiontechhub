export function splitCaTotal(
  caTotal: number,
  numTests = 3,
  exam = 0,
  seed = '',
  maxTest = 20,
): number[] {
  const tests = Math.max(1, numTests)
  const capBase = Math.max(1, maxTest)
  let total = Math.round(Math.max(0, Math.min(tests * capBase, caTotal)))
  if (total === 0) return Array.from({ length: tests }, () => 0)

  let cap = capBase
  if (exam > 0 && total <= tests * (exam - 1)) cap = Math.min(capBase, exam - 1)
  cap = Math.max(1, cap)
  if (total > tests * cap) cap = capBase

  const base = Math.floor(total / tests)
  const parts = Array.from({ length: tests }, () => base)
  let rem = total - base * tests
  let hash = hashSeed(`${seed}:catotal`)
  for (let r = 0; r < rem; r++) parts[(hash + r * 7) % tests] += 1

  for (let p = 0; p < 6; p++) {
    const h = hashSeed(`${seed}:pass${p}`)
    const from = h % tests
    const to = (from + 1 + ((h >> 3) % Math.max(1, tests - 1))) % tests
    if (from === to) continue
    let delta = 1 + ((h >> 7) % 3)
    delta = Math.min(delta, parts[from] - Math.max(0, base - 3), Math.min(cap, base + 3) - parts[to])
    if (delta > 0) {
      parts[from] -= delta
      parts[to] += delta
    }
  }
  return parts
}

export function splitTotalScore(total: number, seed = ''): { tests: number[]; exam: number; total: number } {
  const clamped = Math.max(0, Math.min(100, Math.round(total)))
  const exam = Math.min(40, Math.round(clamped * 0.4))
  const ca = clamped - exam
  const tests = splitCaTotal(ca, 3, exam, seed, 20)
  return { tests, exam, total: tests.reduce((a, b) => a + b, 0) + exam }
}

function hashSeed(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function asciiDigits(text: string): string {
  const map: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
  }
  return text.replace(/[٠-٩]/g, (d) => map[d] || d)
}
