export function getCurrentMonthYear(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayDateString(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftMonthYear(monthYear: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYear);
  if (!match) return monthYear;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const date = new Date(Date.UTC(year, monthIndex + deltaMonths, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getInstallmentIndexForMonth(
  startMonthYear: string,
  targetMonthYear: string,
): number {
  const [startY, startM] = startMonthYear.split('-').map(Number);
  const [targetY, targetM] = targetMonthYear.split('-').map(Number);
  if (!startY || !startM || !targetY || !targetM) return 0;
  return (targetY - startY) * 12 + (targetM - startM) + 1;
}

export function isNotFutureDateString(val: string, referenceDate: Date = new Date()): boolean {
  const localToday = getTodayDateString(referenceDate);
  const utcToday = referenceDate.toISOString().slice(0, 10);
  const maxAllowed = localToday > utcToday ? localToday : utcToday;
  return val <= maxAllowed;
}
