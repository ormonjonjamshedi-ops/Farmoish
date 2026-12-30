import { cookies } from 'next/headers';

export type StepParams = Promise<{ step?: string }>;

/** The form is open again after a reload while the proof of the confirmed number lives (2 hours). */
export const isConfirmed = async (params: StepParams) => (await params).step === 'form' && (await cookies()).has('register_ticket');
