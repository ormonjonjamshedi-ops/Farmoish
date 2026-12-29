'use client';

/** Whether the SMS about the answer went out (T23). */
export function MessageState({ smsFailed }: { id: string; smsFailed: boolean; canResend: boolean }) {
  return <div className="actions">{smsFailed}</div>;
}
