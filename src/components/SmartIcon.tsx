import React from 'react';

const ICON_PATHS: Record<string, string[]> = {
  alert: [
    'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
    'M12 9v4',
    'M12 17h.01',
  ],
  'alert-triangle': [
    'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
    'M12 9v4',
    'M12 17h.01',
  ],
  'alert-circle': ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M12 8v4', 'M12 16h.01'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
  'x-circle': ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M15 9l-6 6', 'M9 9l6 6'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  'shield-check': ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  'shield-off': [
    'M19.69 14a6.9 6.9 0 0 0 .31-2V5l-8-3-3.16 1.18',
    'M4.73 4.73L4 5v7c0 6 8 10 8 10a20.29 20.29 0 0 0 5.62-4.38',
    'M1 1l22 22',
  ],
  'trending-up': ['M23 6l-9.5 9.5-5-5L1 18', 'M17 6h6v6'],
  'trending-down': ['M23 18l-9.5-9.5-5 5L1 6', 'M17 18h6v-6'],
  check: ['M20 6L9 17l-5-5'],
  'check-circle': ['M22 11.08V12a10 10 0 1 1-5.93-9.14', 'M22 4L12 14.01l-3-3'],
  award: [
    'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
    'M8.21 13.89L7 23l5-3 5 3-1.21-9.12',
  ],
  trophy: [
    'M6 9H4.5a2.5 2.5 0 0 1 0-5H6',
    'M18 9h1.5a2.5 2.5 0 0 0 0-5H18',
    'M4 22h16',
    'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22',
    'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22',
    'M18 2H6v7a6 6 0 0 0 12 0V2z',
  ],
  'file-text': [
    'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
    'M14 2v6h6',
    'M16 13H8',
    'M16 17H8',
    'M10 9H8',
  ],
  file: ['M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z', 'M13 2v7h7'],
  'dollar-sign': [
    'M12 1v22',
    'M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  ],
  wallet: [
    'M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4',
    'M4 6v12c0 1.1.9 2 2 2h14v-4',
    'M18 12a2 2 0 0 0 0 4h4v-4h-4z',
  ],
  users: [
    'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M23 21v-2a4 4 0 0 0-3-3.87',
    'M16 3.13a4 4 0 0 1 0 7.75',
  ],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  clock: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M12 6v6l4 2'],
  calendar: [
    'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z',
    'M16 2v4',
    'M8 2v4',
    'M3 10h18',
  ],
  'map-pin': [
    'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z',
    'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  ],
  mail: [
    'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z',
    'M22 6l-10 7L2 6',
  ],
  inbox: [
    'M22 12h-6l-2 3h-4l-2-3H2',
    'M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  ],
  bell: ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
  filter: ['M22 3H2l8 9.46V19l4 2v-8.54L22 3z'],
  briefcase: [
    'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
    'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
  ],
  'graduation-cap': ['M22 10v6', 'M2 10l10-5 10 5-10 5z', 'M6 12v5c3 3 9 3 12 0v-5'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  laptop: [
    'M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0l1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16',
  ],
  cpu: [
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M9 9h6v6H9z',
    'M9 1v3',
    'M15 1v3',
    'M9 20v3',
    'M15 20v3',
    'M20 9h3',
    'M20 14h3',
    'M1 9h3',
    'M1 14h3',
  ],
  rocket: [
    'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z',
    'M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z',
    'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0',
    'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
  ],
  star: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  sparkles: [
    'M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z',
  ],
  target: [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
    'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
    'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  ],
  zap: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
  heart: [
    'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  ],
  'message-circle': [
    'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  ],
  building: [
    'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z',
    'M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2',
    'M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2',
    'M10 6h4',
    'M10 10h4',
    'M10 14h4',
    'M10 18h4',
  ],
  globe: [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
    'M2 12h20',
    'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
  ],
  lock: [
    'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z',
    'M7 11V7a5 5 0 0 1 10 0v4',
  ],
  unlock: [
    'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z',
    'M7 11V7a5 5 0 0 1 9.9-1',
  ],
  'bar-chart': ['M12 20V10', 'M18 20V4', 'M6 20v-4'],
  layers: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  compass: [
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
    'M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z',
  ],
  lightbulb: [
    'M9 18h6',
    'M10 22h4',
    'M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14',
  ],
  'thumbs-up': [
    'M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3',
  ],
  'thumbs-down': [
    'M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17',
  ],
  phone: [
    'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  ],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  flame: [
    'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  ],
  crown: ['M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14'],
  terminal: ['M4 17l6-6-6-6', 'M12 19h8'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35'],
  megaphone: [
    'M3 11l18-5v12L3 14v-3z',
    'M11.6 16.8a3 3 0 1 1-5.8-1.6',
  ],
  play: ['M5 3l14 9-14 9V3z'],
};

const HAS_EMOJI = /\p{Extended_Pictographic}/u;

function resolveFuzzyKey(slug: string): string | null {
  if (!slug) return null;
  if (slug.includes('shield') && slug.includes('off')) return 'shield-off';
  if (slug.includes('shield')) return 'shield-check';
  if (slug.includes('warn') || slug.includes('alert') || slug.includes('danger')) return 'alert';
  if (slug === 'x' || slug.includes('reject') || slug.includes('cross') || slug.includes('close') || slug.includes('cancel')) {
    return 'x';
  }
  if (slug.includes('trend') && slug.includes('down')) return 'trending-down';
  if (slug.includes('trend') || slug.includes('growth') || slug.includes('up')) return 'trending-up';
  if (slug.includes('check') || slug.includes('valid') || slug.includes('verify') || slug.includes('ok')) {
    return 'check-circle';
  }
  if (slug.includes('award') || slug.includes('medal') || slug.includes('badge')) return 'award';
  if (slug.includes('trophy') || slug.includes('win')) return 'trophy';
  if (slug.includes('file') || slug.includes('doc') || slug.includes('cv') || slug.includes('resume') || slug.includes('ijazah')) {
    return 'file-text';
  }
  if (slug.includes('dollar') || slug.includes('money') || slug.includes('salary') || slug.includes('gaji') || slug.includes('price') || slug.includes('biaya')) {
    return 'dollar-sign';
  }
  if (slug.includes('wallet') || slug.includes('pay') || slug.includes('hemat')) return 'wallet';
  if (slug.includes('user') || slug.includes('people') || slug.includes('team') || slug.includes('alumni') || slug.includes('network')) {
    return 'users';
  }
  if (slug.includes('clock') || slug.includes('time') || slug.includes('flex') || slug.includes('waktu')) return 'clock';
  if (slug.includes('cal')) return 'calendar';
  if (slug.includes('map') || slug.includes('pin') || slug.includes('loc') || slug.includes('lokasi')) return 'map-pin';
  if (slug.includes('mail') || slug.includes('email') || slug.includes('inbox') || slug.includes('dm')) return 'mail';
  if (slug.includes('bell')) return 'bell';
  if (slug.includes('filter') || slug.includes('ats') || slug.includes('funnel')) return 'filter';
  if (slug.includes('briefcase') || slug.includes('work') || slug.includes('job') || slug.includes('career') || slug.includes('karir')) {
    return 'briefcase';
  }
  if (slug.includes('grad') || slug.includes('campus') || slug.includes('kampus') || slug.includes('kuliah') || slug.includes('cap') || slug.includes('school')) {
    return 'graduation-cap';
  }
  if (slug.includes('book') || slug.includes('learn') || slug.includes('study')) return 'book';
  if (slug.includes('code') || slug.includes('dev')) return 'code';
  if (slug.includes('cpu') || slug.includes('tech') || slug.includes('ai')) return 'cpu';
  if (slug.includes('laptop') || slug.includes('computer')) return 'laptop';
  if (slug.includes('rocket') || slug.includes('fast') || slug.includes('boost')) return 'rocket';
  if (slug.includes('star')) return 'star';
  if (slug.includes('spark')) return 'sparkles';
  if (slug.includes('target') || slug.includes('goal')) return 'target';
  if (slug.includes('zap') || slug.includes('bolt') || slug.includes('power')) return 'zap';
  if (slug.includes('heart')) return 'heart';
  if (slug.includes('chat') || slug.includes('comment') || slug.includes('message')) return 'message-circle';
  if (slug.includes('build') || slug.includes('office') || slug.includes('corp')) return 'building';
  if (slug.includes('globe') || slug.includes('web') || slug.includes('world')) return 'globe';
  if (slug.includes('unlock')) return 'unlock';
  if (slug.includes('lock')) return 'lock';
  if (slug.includes('chart') || slug.includes('bar') || slug.includes('stat')) return 'bar-chart';
  if (slug.includes('layer') || slug.includes('stack')) return 'layers';
  if (slug.includes('compass') || slug.includes('path')) return 'compass';
  if (slug.includes('bulb') || slug.includes('idea')) return 'lightbulb';
  if (slug.includes('thumb')) return 'thumbs-up';
  if (slug.includes('phone') || slug.includes('call')) return 'phone';
  if (slug.includes('send')) return 'send';
  if (slug.includes('flame') || slug.includes('fire') || slug.includes('hot')) return 'flame';
  if (slug.includes('crown') || slug.includes('top') || slug.includes('rank')) return 'crown';
  if (slug.includes('term') || slug.includes('cmd')) return 'terminal';
  if (slug.includes('search') || slug.includes('find')) return 'search';
  if (slug.includes('mega') || slug.includes('promo')) return 'megaphone';
  if (slug.includes('play') || slug.includes('video')) return 'play';
  return null;
}

export const SmartIcon: React.FC<{
  name?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
  fallback?: string;
}> = ({ name, size = 32, color = '#FFFFFF', strokeWidth = 2.2, fallback = 'sparkles' }) => {
  const raw = typeof name === 'string' ? name.trim() : '';
  const slug = raw.toLowerCase().replace(/[_\s]+/g, '-');

  if (slug && ICON_PATHS[slug]) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ display: 'block', flexShrink: 0 }}
      >
        {ICON_PATHS[slug].map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
    );
  }

  if (raw && HAS_EMOJI.test(raw)) {
    return (
      <span
        style={{
          fontSize: Math.round(size * 0.92),
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif',
        }}
      >
        {raw}
      </span>
    );
  }

  const fuzzy = resolveFuzzyKey(slug);
  const finalKey = fuzzy && ICON_PATHS[fuzzy] ? fuzzy : ICON_PATHS[fallback] ? fallback : 'sparkles';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {ICON_PATHS[finalKey].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
};
