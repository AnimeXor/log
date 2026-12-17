type IconName =
  | 'play'
  | 'pause'
  | 'restart'
  | 'prev'
  | 'next'
  | 'replay'
  | 'expand'
  | 'close'
  | 'menu'
  | 'check'
  | 'x'
  | 'info'
  | 'eye'
  | 'video'
  | 'arrowLeft'
  | 'arrowRight'
  | 'sparkle'
  | 'cube'
  | 'end';

const PATHS: Record<IconName, string> = {
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z',
  restart: 'M5 5v6h6M5.6 15a7 7 0 1 0 1.1-7.4L5 11',
  prev: 'M6 5v14M19 5l-10 7 10 7z',
  next: 'M18 5v14M5 5l10 7-10 7z',
  end: 'M18 5v14M4 5l9 7-9 7zM10 5l9 7',
  replay: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  close: 'M5 5l14 14M19 5L5 19',
  menu: 'M4 6h16M4 12h16M4 18h16',
  check: 'M4.5 12.5l5 5 10-11',
  x: 'M6 6l12 12M18 6L6 18',
  info: 'M12 8h.01M11 11h1v6h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  video: 'M3 6.5h12v11H3zM15 10l6-3.5v11L15 14',
  arrowLeft: 'M15 5l-7 7 7 7',
  arrowRight: 'M9 5l7 7-7 7',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
};

const FILLED: Partial<Record<IconName, boolean>> = { play: true, pause: true, prev: false, next: false };

export function Icon({ name, size = 20, title }: { name: IconName; size?: number; title?: string }) {
  const filled = FILLED[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}
