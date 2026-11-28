// يتحقق من دقة حساب مواعيد الصلاة داخل التطبيق (طريقة الهيئة المصرية العامة للمساحة)
// بمقارنتها بواجهة Aladhan البرمجية (method=5 هي نفس الطريقة).
//
// التشغيل: node tools/verify-prayer-times.mjs
// يحتاج إنترنت، لكن التطبيق نفسه لا يحتاجه.

import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';

const PLACES = [
  { name: 'الجيزة', lat: 30.0131, lon: 31.2089 },
  { name: 'القاهرة', lat: 30.0444, lon: 31.2357 },
  { name: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
  { name: 'أسوان', lat: 24.0889, lon: 32.8998 },
];

const DATES = ['28-11-2026', '15-01-2027', '21-06-2027', '01-03-2027'];

const KEYS = [
  ['fajr', 'Fajr'],
  ['sunrise', 'Sunrise'],
  ['dhuhr', 'Dhuhr'],
  ['asr', 'Asr'],
  ['maghrib', 'Maghrib'],
  ['isha', 'Isha'],
];

function hhmm(date) {
  return date.toTimeString().slice(0, 5);
}

function minutes(value) {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

async function reference(place, date) {
  const url =
    `https://api.aladhan.com/v1/timings/${date}` +
    `?latitude=${place.lat}&longitude=${place.lon}&method=5`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Aladhan HTTP ${response.status}`);
  const payload = await response.json();
  return payload.data.timings;
}

const params = () => {
  const p = CalculationMethod.Egyptian();
  p.madhab = Madhab.Shafi;
  return p;
};

let worst = 0;
let checks = 0;

for (const place of PLACES) {
  for (const date of DATES) {
    const [day, month, year] = date.split('-').map(Number);
    const times = new PrayerTimes(
      new Coordinates(place.lat, place.lon),
      new Date(year, month - 1, day, 12, 0, 0),
      params(),
    );
    const theirs = await reference(place, date);
    const row = [];
    for (const [key, theirKey] of KEYS) {
      const mine = hhmm(times[key]);
      const diff = Math.abs(minutes(mine) - minutes(theirs[theirKey]));
      worst = Math.max(worst, diff);
      checks += 1;
      row.push(`${key}: ${mine} (${diff === 0 ? 'مطابق' : `فرق ${diff} د`})`);
    }
    console.log(`${place.name} ${date} → ${row.join(' | ')}`);
  }
}

console.log(`\nعدد المقارنات: ${checks} — أقصى فرق: ${worst} دقيقة`);
if (worst > 2) {
  console.error('الفرق أكبر من المتوقع، راجع إعدادات طريقة الحساب.');
  process.exit(1);
}
