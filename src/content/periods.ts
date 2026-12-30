const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "Sept. 2021" becomes the middle of that month, in years */
function toYears(text: string) {
  const match = text.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/);
  const month = match ? MONTHS.indexOf(match[1].toLowerCase()) : -1;
  return match && month >= 0 ? Number(match[2]) + (month + 0.5) / 12 : null;
}

/** Reads "Sept. 2021 – June 2023" or "since July 2023" */
export function readPeriod(text: string) {
  const ongoing = /^since\b/i.test(text.trim());
  const [from, to = ''] = text.split(/[–—-]/);
  const start = toYears(from);
  const end = ongoing ? null : toYears(to);
  if (start === null || (!ongoing && (end === null || end < start))) return null;
  return { start, end, ongoing };
}
