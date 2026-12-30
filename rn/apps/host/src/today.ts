// The day as a number, by the clock on the wall here: today's pick is another one each day.
export function dayNumber(now = new Date()): number {
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
}
