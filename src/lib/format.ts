const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => AR[Number(d)]);
}

/** 05:04 → «5:04 ص» */
export function formatClock(date: Date): string {
  const hours24 = date.getHours();
  const minutes = date.getMinutes();
  const suffix = hours24 < 12 ? 'ص' : 'م';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** "06:30" → «6:30 ص» */
export function formatClockFromHHMM(value: string): string {
  const [hoursRaw, minutesRaw] = value.split(':');
  const hours = Number(hoursRaw);
  const minutes = Number(minutesRaw);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value;
  const suffix = hours < 12 ? 'ص' : 'م';
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function isValidHHMM(value: string): boolean {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match !== null;
}

export function normalizeHHMM(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (digits.length === 3) return `0${digits[0]}:${digits.slice(1)}`;
  if (digits.length === 4) return `${digits.slice(0, 2)}:${digits.slice(2)}`;
  return value.trim();
}

export function formatDateAr(date: Date): string {
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const months = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ];
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

/**
 * التاريخ الهجري (أم القرى). لو الجهاز مش داعم التقويم الهجري بترجع null
 * بدل ما تعرض تاريخ ميلادي بالغلط على إنه هجري.
 */
export function formatHijriAr(date: Date): string | null {
  try {
    const formatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    if (formatter.resolvedOptions().calendar !== 'islamic-umalqura') return null;
    const parts = formatter.formatToParts(date);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const text = `${pick('day')} ${pick('month')} ${pick('year')}`.trim();
    return text.length > 0 ? toArabicDigits(text) : null;
  } catch {
    return null;
  }
}
