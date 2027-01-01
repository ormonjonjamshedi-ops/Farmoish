import type { Lang } from '@farmoish/contracts';

/** +992900112233 → +992 90 011 22 33 */
export const showPhone = (phone: string) => phone.replace(/^(\+992)(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');

const MONTHS: Record<Lang, string[]> = {
  tg: ['январ', 'феврал', 'март', 'апрел', 'май', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
// Tajikistan has one time zone and no summer time. Browsers do not know the Tajik names of the months.
const inDushanbe = (time: Date) => new Date(time.getTime() + 5 * 3600_000);

/** 2099-03-05 → 5 март 2099, without the year when it is this one. */
export function showDay(day: string, lang: Lang) {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return `${date} ${MONTHS[lang][month - 1]}${year === inDushanbe(new Date()).getUTCFullYear() ? '' : ` ${year}`}`;
}

/** 2027-01 → Январ 2027. Russian names a month alone in another form than after a date. */
export function showMonth(month: string, lang: Lang) {
  const [year, number] = month.split('-').map(Number) as [number, number];
  const name = lang === 'tg' ? MONTHS.tg[number - 1]! : new Intl.DateTimeFormat('ru', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(year, number - 1));
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${year}`;
}

/** 27 декабр, 09:14, with the year when it is not this one. */
export function showDate(time: string, lang: Lang) {
  const date = inDushanbe(new Date(time));
  const year = date.getUTCFullYear();
  const day = `${date.getUTCDate()} ${MONTHS[lang][date.getUTCMonth()]}`;
  return `${day}${year === inDushanbe(new Date()).getUTCFullYear() ? '' : ` ${year}`}, ${date.toISOString().slice(11, 16)}`;
}
