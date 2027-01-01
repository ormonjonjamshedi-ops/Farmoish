const shapes = {
  list: <path d="M8 4h8v3H8zM8 5.5H5V21h14V5.5h-3M8.5 12h7M8.5 16h5" />, plus: <path d="M12 5v14M5 12h14" />,
  box: <path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5zM3 7.5L12 12l9-4.5M12 12v9" />, search: <><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></>,
  scan: <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8.5v7M11 8.5v7M13.5 8.5v7M16.5 8.5v7" />,
  out: <path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4" />, user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-9 16-9 16 0" /></>,
  shop: <path d="M4 12v8h16v-8M10 20v-5h4v5M5 4h14l2 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0z" />,
  firm: <><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z" /><circle cx="7" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></>,
  cart: <><path d="M3 4h2.5l2.3 11h10.4l2.3-8H6.2" /><circle cx="9.5" cy="19.5" r="1.6" /><circle cx="17" cy="19.5" r="1.6" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2" />,
  bell: <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20a2.2 2.2 0 0 0 4 0" />,
  minus: <path d="M5 12h14" />,
  next: <path d="M9 5l7 7-7 7" />, back: <path d="M15 5l-7 7 7 7" />, check: <path d="M5 13l4.5 4.5L19 7" />, close: <path d="M6 6l12 12M18 6L6 18" />,
  warn: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.1" /></>, clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  file: <path d="M6 3h8l5 5v13H6zM14 3v5h5" />, image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.8" /><path d="M4 18l5.5-5.5 4 4 2.5-2.5 4.5 4.5" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>, sms: <path d="M4 5h16v12H10l-4 4v-4H4zM8 11h8" />,
  eye: <><path d="M2 12q10-14 20 0q-10 14-20 0z" /><circle cx="12" cy="12" r="3" /></>, eyeOff: <><path d="M2 12q10-14 20 0q-10 14-20 0z" /><circle cx="12" cy="12" r="3" /><path d="M4 3l16 18" /></>,
  wifi: <path d="M3 9q9-7 18 0M6.5 13q5.5-4 11 0M10 17q2-1.5 4 0M4 3l16 18" />, spin: <path d="M12 3a9 9 0 1 1-9 9" />,
};
export type IconName = keyof typeof shapes;

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg className={name === 'spin' ? 'icon spin' : 'icon'} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{shapes[name]}</svg>
);
