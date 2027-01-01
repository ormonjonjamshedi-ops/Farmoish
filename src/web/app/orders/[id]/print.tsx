'use client';

import { useReady } from '../../../ui/hydration';

/** The browser's own printing; the print styles leave out the menu and the buttons (004-AC18). */
export const PrintButton = ({ label }: { label: string }) => (
  <button type="button" className="button plain small" disabled={!useReady()} onClick={() => window.print()}>{label}</button>
);
