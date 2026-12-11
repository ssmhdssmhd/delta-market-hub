import type { DoorCode } from '../types'

const DAY = 86_400_000
const SH_OFFSET = 8 * 3_600_000

/** 统一按北京时间（UTC+8）计算轮换日，避免本地时区导致错码 */
function shanghaiParts(at: Date) {
  const sh = new Date(at.getTime() + SH_OFFSET)
  return {
    y: sh.getUTCFullYear(),
    m: sh.getUTCMonth(),
    d: sh.getUTCDate(),
    h: sh.getUTCHours()
  }
}

export function rotationDayIndex(at: Date, resetHour: number): number {
  const p = shanghaiParts(at)
  let dayStart = Date.UTC(p.y, p.m, p.d)
  if (p.h < resetHour) dayStart -= DAY
  return Math.floor(dayStart / DAY)
}

export function nextResetAt(at: Date, resetHour: number): Date {
  const p = shanghaiParts(at)
  let next = Date.UTC(p.y, p.m, p.d, resetHour) - SH_OFFSET
  if (at.getTime() >= next) next += DAY
  return new Date(next)
}

export function resolveCode(door: DoorCode, at: Date, resetHour = 8): string {
  if (!door.codes.length) return '——'
  if (door.rotation === 'fixed') return door.codes[0]
  const index = rotationDayIndex(at, resetHour) % door.codes.length
  return door.codes[(index + door.codes.length) % door.codes.length]
}

export function rotationLabel(door: DoorCode): string {
  return door.rotation === 'fixed' ? '固定密码' : '每日轮换'
}
