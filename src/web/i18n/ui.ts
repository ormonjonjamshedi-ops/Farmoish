import type { Lang } from '@farmoish/contracts';

// Labels of the site. The messages of the spec's table live in @farmoish/contracts.
const tg = {
  appName: 'Farmoish',
  signIn: 'Даромадан',
  register: 'Бақайдгирӣ',
  intro: 'Фармоиши мол аз фирмаҳо барои мағозаҳо',
};

const ru: typeof tg = {
  appName: 'Farmoish',
  signIn: 'Войти',
  register: 'Регистрация',
  intro: 'Заказ товаров у фирм для магазинов',
};

export const ui: Record<Lang, typeof tg> = { tg, ru };
export type UiText = typeof tg;
