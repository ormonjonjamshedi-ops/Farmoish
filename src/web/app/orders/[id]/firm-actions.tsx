'use client';

import type { FirmOrder } from '@farmoish/contracts';
import { useId, useState } from 'react';
import { useLang, useText } from '../../../i18n/context';
import { showDay } from '../../../lib/format';
import { useEarlyChoice } from '../../../ui/hydration';
import { FieldError, Note, Submit, TextArea } from '../../../ui/parts';
import { Failure } from '../../../ui/send';
import { useAct } from './act';
import { ConfirmAsk } from './confirm';

type Ask = 'day' | 'return' | 'confirm' | 'take' | 'refuse';

/** What the firm may do with an order: a day, another day, a return (004-AC30 … AC35), «Расондам», the answer to the shop's return (005-AC20). */
export function FirmActions({ order }: { order: FirmOrder }) {
  const t = useText();
  const [asking, setAsking] = useState<Ask>();
  const [day, setDay] = useState<string>();
  const [reason, setReason] = useState('');
  const action = useAct('firm', order);
  const { busy, failure, setFailure, wrong, setWrong, act } = action;
  const { can, days } = order;
  if (!can.accept && !can.day && !can.return && !can.confirm && !can.answer) return null;

  const turn = (to?: Ask) => { setAsking(to); setFailure(undefined); setWrong(undefined); };
  const choice = days && <DayChoice days={days} value={day} wrong={wrong?.code === 'P56'} onChange={(next) => { setDay(next); setWrong(undefined); }} />;
  const sendDay = (action: 'accept' | 'day') => () => (day ? act(action, { day }) : setWrong({ code: 'P56' }));
  const takeClaim = () => act('claim/accept');
  const back = <button type="button" className="button plain" disabled={busy} onClick={() => turn()}>{t.no}</button>;

  if (asking === 'confirm') return <ConfirmAsk side="firm" order={order} action={action} onNo={() => turn()} />;
  if (asking === 'take') {
    return (
      <section className="card no-print">
        <Note code="P78" />
        <Failure failure={failure} retry={takeClaim} />
        <Submit type="button" busy={busy} busyText={t.sending} onClick={takeClaim}>{t.takeClaimYes}</Submit>
        {back}
      </section>
    );
  }
  if (asking === 'return' || asking === 'refuse') {
    const refuse = asking === 'refuse';
    const say = () => act(refuse ? 'claim/reject' : 'return', { reason });
    return (
      <section className="card no-print">
        <Note code={refuse ? 'P79' : 'P57'} />
        <TextArea label={t.reasonOptional} value={reason} error={wrong?.code} errorValues={wrong?.values} onChange={(value) => { setReason(value); setWrong(undefined); }} />
        <Failure failure={failure} retry={say} />
        <Submit type="button" kind="danger" busy={busy} busyText={t.sending} onClick={say}>{refuse ? t.refuseClaimYes : t.giveBackYes}</Submit>
        {back}
      </section>
    );
  }
  if (asking === 'day' && can.day) {
    return (
      <section className="card no-print">
        {choice}
        <Failure failure={failure} retry={sendDay('day')} />
        <Submit type="button" busy={busy} busyText={t.sending} onClick={sendDay('day')}>{t.save}</Submit>
        {back}
      </section>
    );
  }
  return (
    <section className="card no-print">
      {can.accept && (
        <>
          {choice}
          {order.payment === 'credit' && <Note code="P69" tone="info" />}
          <Failure failure={failure} retry={sendDay('accept')} />
          <Submit type="button" busy={busy} busyText={t.sending} onClick={sendDay('accept')}>{t.accept}</Submit>
        </>
      )}
      {can.answer && (
        <>
          <Submit type="button" busy={false} onClick={() => turn('take')}>{t.takeClaim}</Submit>
          <Submit type="button" kind="danger" busy={false} onClick={() => turn('refuse')}>{t.refuseClaim}</Submit>
        </>
      )}
      {can.confirm && <Submit type="button" busy={false} onClick={() => turn('confirm')}>{t.delivered}</Submit>}
      {can.day && <Submit type="button" kind="plain" busy={false} onClick={() => turn('day')}>{t.otherDay}</Submit>}
      {can.return && <Submit type="button" kind="danger" busy={false} disabled={busy} onClick={() => turn('return')}>{t.giveBack}</Submit>}
    </section>
  );
}

const next = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** The days the firm may name, as buttons; nothing is chosen beforehand. The first one is always today. */
function DayChoice({ days, value, wrong, onChange }: { days: { first: string; last: string }; value?: string; wrong: boolean; onChange: (day: string) => void }) {
  const t = useText();
  const lang = useLang();
  const id = useId();
  const group = useEarlyChoice<string>(onChange);
  const all: string[] = [];
  for (let day = days.first; day <= days.last; day = next(day)) all.push(day);
  return (
    <fieldset ref={group} className="plain-set" aria-describedby={wrong ? id : undefined}>
      <legend className="label">{t.deliveryDay}</legend>
      <div className="choices days">
        {all.map((day) => (
          <label className="choice" key={day}>
            <input type="radio" name={`${id}-day`} value={day} checked={value === day} onChange={() => onChange(day)} />
            <span>{day === days.first && <small>{t.today}, </small>}{showDay(day, lang)}</span>
          </label>
        ))}
      </div>
      <FieldError id={id} code={wrong ? 'P56' : undefined} values={{ day: showDay(days.last, lang) }} />
    </fieldset>
  );
}
