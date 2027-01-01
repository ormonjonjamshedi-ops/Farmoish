import type { Lang } from '@farmoish/contracts';

// Labels of the site. The messages of the spec's table live in @farmoish/contracts.
const tg = {
  appName: 'Farmoish', intro: 'Молро аз фирма бе занг фармоиш диҳед.', welcome: 'Хуш омадед',
  signIn: 'Даромадан', signOut: 'Баромадан', register: 'Бақайдгирӣ', forgot: 'Паролро фаромӯш кардам', retry: 'Аз нав', back: 'Бозгашт',
  phone: 'Рақами телефон', password: 'Парол', wait: 'Лаҳзае интизор шавед…', sending: 'Фиристода мешавад…',
  stepCategory: 'Категория', stepData: 'Маълумот', whoAreYou: 'Шумо кистед?', whoHint: 'Баъд рақамро бо SMS тасдиқ мекунед.',
  firm: 'Фирма', shop: 'Мағоза', firmHint: 'Ман мол мефурӯшам', shopHint: 'Ман барои мағоза мол мехарам',
  phoneHint: 'Ба ин рақам коди 6-рақама мефиристем.', sendCode: 'Фиристодани код', code: 'Коди SMS', codeSent: 'Код ба рақами {phone} рафт. 5 дақиқа кор мекунад.',
  adminCodeHint: 'Барои даромади админ код лозим аст.', confirm: 'Тасдиқ кардан', newCode: 'Коди нав', newCodeIn: 'Коди нав: баъди {n} сония', otherPhone: 'Рақами дигар',
  firmData: 'Маълумоти фирма', shopData: 'Маълумоти мағоза', firmName: 'Номи фирма', shopName: 'Номи мағоза', sendRequest: 'Фиристодани дархост',
  documents: 'Патент ё ҳуҷҷати андоз', chooseFile: 'Интихоби файл', photo: 'Сурати мағоза', choosePhoto: 'Интихоби сурат', otherPhoto: 'Сурати дигар', remove: 'Гирифтан',
  where: 'Мағоза дар куҷост?', whereHint: 'Ба ҷои мағоза дар харита пахш кунед. Нуқтаро кашидан ҳам мумкин аст.', address: 'Суроға', map: 'Харита',
  ownPassword: 'Пароли худро гузоред', ownPasswordHint: 'Пароли SMS дигар кор намекунад. На кам аз 8 аломат.', newPassword: 'Пароли нав', newPasswordHint: 'Дар дастгоҳҳои дигар аз ҳисоб мебароед.',
  repeatPassword: 'Паролро боз нависед', showPassword: 'Паролро нишон додан', hidePassword: 'Паролро пинҳон кардан', savePassword: 'Нигоҳ доштан ва даромадан', forgotHint: 'Рақамеро нависед, ки бо он медароед.',
  profile: 'Профил', requests: 'Дархостҳо', newFirm: 'Фирмаи нав', name: 'Ном', number: 'Рақам', docs: 'Ҳуҷҷатҳо', place: 'Ҷойгиршавӣ',
  pending: 'Интизори иҷозат', approved: 'Иҷозатдор', rejected: 'Радшуда', category: 'Категория', sentAt: 'Фиристода шуд', date: 'Сана', size: 'Андоза', reason: 'Сабаб',
  small: 'Хурд', large: 'Калон', resend: 'Дубора фиристодан', answer: 'Ҷавоб ба дархост', approve: 'Иҷозат додан', reject: 'Рад кардан', rejectReason: 'Сабаби рад',
  rejectSend: 'Рад кардан ва фиристодани SMS', cancel: 'Бекор кардан', firmSize: 'Андозаи фирма', sentDate: 'Санаи фиристодан', statusApproved: 'Иҷозат дода шуд', statusRejected: 'Рад шуд',
  addFirm: 'Илова кардани фирма', addFirmSend: 'Илова кардан ва фиристодани SMS',
  catalogue: 'Каталог', addProduct: 'Илова кардани мол', newProduct: 'Моли нав', productName: 'Номи мол', description: 'Тавсиф (ихтиёрӣ)', codeOptional: 'Коди мол (ихтиёрӣ)',
  boxPrice: 'Нархи коробка, сомонӣ', piecesPerBox: 'Дар коробка чанд штук?', piecePrice: 'Нархи штук, сомонӣ', save: 'Нигоҳ доштан', productPhoto: 'Сурати мол', openProduct: 'Кушодани он мол', hide: 'Пинҳон кардан', showAgain: 'Боз нишон додан', deleteIt: 'Нест кардан', deleteYes: 'Ҳа, нест кардан', product: 'Мол',
  discount: 'Тахфиф барои коробка (ихтиёрӣ)', discountPrice: 'Нархи тахфифи коробка, сомонӣ', discountDay: 'Рӯзи охири тахфиф', discountRemove: 'Гирифтани тахфиф', discountUntil: 'Тахфиф то {day}', search: 'Ҷустуҷӯ', searchHint: 'Номи мол ё код', scan: 'Скан кардани код', scanHint: 'Камераро ба коди қуттӣ рост кунед', close: 'Пӯшидан', logo: 'Логотип',
  productCode: 'Коди мол', boxUnit: 'Коробка', pieceUnit: 'Штук', somoni: 'сомонӣ', inBox: '{n} штук', hiddenMark: 'Пинҳон',
  firms: 'Фирмаҳо', basket: 'Корзина', toBasket: 'Ба корзина', quantity: 'Миқдор', unit: 'Воҳид', inBasket: 'Дар корзина: {n}', less: 'Кам кардан', more: 'Зиёд кардан', boxShort: 'коробка', pieceShort: 'штук', lineCount: 'Сатрҳо: {n}', productCount: 'Молҳо: {n}', total: 'Ҳамагӣ',
  payment: 'Пардохт ба карта', paymentHint: 'Мағоза «Ба карта»-ро интихоб карда метавонад, вақте ки ҳам карта ва ҳам рақамро нависед.', cardNumber: 'Рақами карта', receiptApp: 'Квитансия куҷо фиристода шавад?', receiptPhone: 'Рақами WhatsApp ё Telegram', saved: 'Нигоҳ дошта шуд', payWith: 'Намуди пардохт', payCash: 'Нақд', payCard: 'Ба карта', payCredit: 'Ба қарз', sendOrder: 'Фиристодан', orders: 'Заявкаҳо', change: 'Тағйир додан', cancelOrder: 'Бекор кардани заявка', cancelOrderYes: 'Ҳа, бекор кардан', no: 'Не', accept: 'Қабул кардан', otherDay: 'Рӯзи дигар', giveBack: 'Возврат кардан', giveBackYes: 'Ҳа, возврат кардан', reasonOptional: 'Сабаб (ихтиёрӣ)', today: 'Имрӯз', notices: 'Огоҳиномаҳо', unread: 'Нав', blocked: 'Маҳкам', statusBlocked: 'Маҳкам', block: 'Маҳкам кардан', blockYes: 'Ҳа, маҳкам кардан', blockReason: 'Сабаби маҳкам кардан', unblock: 'Кушодан', doneByMonth: '«Успешно» дар ҳар моҳ', shops: 'Мағозаҳо', orderTitle: 'Заявкаи № {n}', deliveryDay: 'Рӯзи овардан', print: 'Чоп', statusSent: 'Фиристода шуд', statusAccepted: 'Қабул шуд', statusCancelled: 'Бекор шуд', statusReturned: 'Возврат', statusClaimed: 'Возврат дархост шуд', shortage: 'Гирифтам, вале камбудӣ ҳаст', makeClaim: 'Возврат додан', claimCount: 'Миқдори возврат', claimWhy: 'Сабаб', commentOptional: 'Шарҳ (ихтиёрӣ)', sendYes: 'Ҳа, фиристодан', delivered: 'Расондам', received: 'Гирифтам, ҳамааш дуруст', confirmYes: 'Тасдиқ кардан', goods: 'Молҳо', claimTitle: 'Возврат', takeClaim: 'Возвратро қабул кардан', takeClaimYes: 'Ҳа, қабул кардан', refuseClaim: 'Возвратро рад кардан', refuseClaimYes: 'Ҳа, рад кардан', reasonShort: 'Кам омад', reasonBroken: 'Вайрон', reasonWrong: 'Хато омад', claimSum: 'Маблағи возврат', claimRest: 'Маблағи боқимонда', claimComment: 'Шарҳ', statusDone: 'Успешно',
};

const ru: typeof tg = {
  appName: 'Farmoish', intro: 'Заказывайте товар у фирм без звонков.', welcome: 'Добро пожаловать',
  signIn: 'Войти', signOut: 'Выйти', register: 'Регистрация', forgot: 'Забыли пароль?', retry: 'Повторить', back: 'Назад',
  phone: 'Номер телефона', password: 'Пароль', wait: 'Подождите…', sending: 'Отправляется…',
  stepCategory: 'Категория', stepData: 'Данные', whoAreYou: 'Кто вы?', whoHint: 'Затем подтвердите номер по SMS.',
  firm: 'Фирма', shop: 'Магазин', firmHint: 'Я продаю товар', shopHint: 'Я покупаю товар для магазина',
  phoneHint: 'На этот номер придёт код из 6 цифр.', sendCode: 'Отправить код', code: 'Код из SMS', codeSent: 'Код отправлен на {phone}. Он действует 5 минут.',
  adminCodeHint: 'Для входа администратора нужен код.', confirm: 'Подтвердить', newCode: 'Новый код', newCodeIn: 'Новый код через {n} сек.', otherPhone: 'Другой номер',
  firmData: 'Данные фирмы', shopData: 'Данные магазина', firmName: 'Название фирмы', shopName: 'Название магазина', sendRequest: 'Отправить заявку',
  documents: 'Патент или налоговый документ', chooseFile: 'Выбрать файл', photo: 'Фото магазина', choosePhoto: 'Выбрать фото', otherPhoto: 'Другое фото', remove: 'Убрать',
  where: 'Где находится магазин?', whereHint: 'Нажмите на карте на место магазина. Точку можно перетащить.', address: 'Адрес', map: 'Карта',
  ownPassword: 'Задайте свой пароль', ownPasswordHint: 'Пароль из SMS больше не будет действовать. Не меньше 8 символов.', newPassword: 'Новый пароль', newPasswordHint: 'На других устройствах вы выйдете из аккаунта.',
  repeatPassword: 'Повторите пароль', showPassword: 'Показать пароль', hidePassword: 'Скрыть пароль', savePassword: 'Сохранить и войти', forgotHint: 'Введите номер, с которым вы входите.',
  profile: 'Профиль', requests: 'Заявки', newFirm: 'Новая фирма', name: 'Название', number: 'Номер', docs: 'Документы', place: 'Место на карте',
  pending: 'Ожидают', approved: 'Одобрены', rejected: 'Отклонены', category: 'Категория', sentAt: 'Отправлена', date: 'Дата', size: 'Размер', reason: 'Причина',
  small: 'Малая', large: 'Крупная', resend: 'Отправить снова', answer: 'Ответ на заявку', approve: 'Одобрить', reject: 'Отклонить', rejectReason: 'Причина отказа',
  rejectSend: 'Отклонить и отправить SMS', cancel: 'Отмена', firmSize: 'Размер фирмы', sentDate: 'Дата отправки', statusApproved: 'Одобрена', statusRejected: 'Отклонена',
  addFirm: 'Добавить фирму', addFirmSend: 'Добавить и отправить SMS',
  catalogue: 'Каталог', addProduct: 'Добавить товар', newProduct: 'Новый товар', productName: 'Название товара', description: 'Описание (необязательно)', codeOptional: 'Код товара (необязательно)',
  boxPrice: 'Цена за коробку, сомони', piecesPerBox: 'Сколько штук в коробке?', piecePrice: 'Цена за штуку, сомони', save: 'Сохранить', productPhoto: 'Фото товара', openProduct: 'Открыть этот товар', hide: 'Скрыть', showAgain: 'Показать снова', deleteIt: 'Удалить', deleteYes: 'Да, удалить', product: 'Товар',
  discount: 'Скидка на коробку (необязательно)', discountPrice: 'Цена коробки со скидкой, сомони', discountDay: 'Последний день скидки', discountRemove: 'Убрать скидку', discountUntil: 'Скидка до {day}', search: 'Найти', searchHint: 'Название или код товара', scan: 'Сканировать код', scanHint: 'Наведите камеру на код на коробке', close: 'Закрыть', logo: 'Логотип',
  productCode: 'Код товара', boxUnit: 'Коробка', pieceUnit: 'Штука', somoni: 'сомони', inBox: '{n} шт.', hiddenMark: 'Скрыт',
  firms: 'Фирмы', basket: 'Корзина', toBasket: 'В корзину', quantity: 'Количество', unit: 'Единица', inBasket: 'В корзине: {n}', less: 'Меньше', more: 'Больше', boxShort: 'кор.', pieceShort: 'шт.', lineCount: 'Позиций: {n}', productCount: 'Товаров: {n}', total: 'Итого',
  payment: 'Оплата на карту', paymentHint: 'Магазин сможет выбрать «На карту», когда указаны и карта, и номер.', cardNumber: 'Номер карты', receiptApp: 'Куда присылать квитанцию?', receiptPhone: 'Номер WhatsApp или Telegram', saved: 'Сохранено', payWith: 'Способ оплаты', payCash: 'Наличными', payCard: 'На карту', payCredit: 'В долг', sendOrder: 'Отправить', orders: 'Заявки', change: 'Изменить', cancelOrder: 'Отменить заявку', cancelOrderYes: 'Да, отменить', no: 'Нет', accept: 'Принять', otherDay: 'Другой день', giveBack: 'Вернуть заявку', giveBackYes: 'Да, вернуть', reasonOptional: 'Причина (необязательно)', today: 'Сегодня', notices: 'Уведомления', unread: 'Новое', blocked: 'Заблокированы', statusBlocked: 'Аккаунт заблокирован', block: 'Заблокировать', blockYes: 'Да, заблокировать', blockReason: 'Причина блокировки', unblock: 'Разблокировать', doneByMonth: '«Успешно» по месяцам', shops: 'Магазины', orderTitle: 'Заявка № {n}', deliveryDay: 'День доставки', print: 'Печать', statusSent: 'Отправлена', statusAccepted: 'Принята', statusCancelled: 'Отменена', statusReturned: 'Возврат', statusClaimed: 'Запрошен возврат', shortage: 'Получил, но есть недостача', makeClaim: 'Оформить возврат', claimCount: 'Сколько вернуть', claimWhy: 'Причина', commentOptional: 'Комментарий (необязательно)', sendYes: 'Да, отправить', delivered: 'Доставил', received: 'Получил, всё верно', confirmYes: 'Подтвердить', goods: 'Товары', claimTitle: 'Возврат', takeClaim: 'Принять возврат', takeClaimYes: 'Да, принять', refuseClaim: 'Отклонить возврат', refuseClaimYes: 'Да, отклонить', reasonShort: 'Не хватает', reasonBroken: 'Испорчен', reasonWrong: 'Привезли не то', claimSum: 'Сумма возврата', claimRest: 'Остаток', claimComment: 'Комментарий', statusDone: 'Успешно',
};

export const ui: Record<Lang, typeof tg> = { tg, ru };
export type UiText = typeof tg;
