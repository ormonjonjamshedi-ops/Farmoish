import type { OrderStatus } from '@farmoish/contracts';
import type { UiText } from '../i18n/ui';

const LOOK = { sent: ['statusSent', 'info'], accepted: ['statusAccepted', 'good'], cancelled: ['statusCancelled', 'bad'], claimed: ['statusClaimed', 'info'], returned: ['statusReturned', 'bad'], done: ['statusDone', 'good'] } as const;

export const OrderStatusTag = ({ status, t }: { status: OrderStatus; t: UiText }) => <span className={`tag ${LOOK[status][1]}`}>{t[LOOK[status][0]]}</span>;
