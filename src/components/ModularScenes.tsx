import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThemeId } from '../types';
import { SmartIcon } from './SmartIcon';
import { getTheme } from './Theme';

export const SANS = '"Liberation Sans", "DejaVu Sans", Arial, sans-serif';
export const MONO = '"DejaVu Sans Mono", Consolas, "Courier New", monospace';

export interface ModularSceneProps {
  durationFrames: number;
  brand: string;
  campusName?: string;
  theme?: ThemeId;
  showMascot: boolean;
  data: Record<string, unknown>;
}

export function asStr(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.trim() ? v : fallback;
}

export function asArr<T>(v: unknown, fallback: T[]): T[] {
  return Array.isArray(v) && v.length > 0 ? (v as T[]) : fallback;
}

export const MotionShell: React.FC<{
  durationFrames: number;
  skipExit?: boolean;
  children: React.ReactNode;
}> = ({ durationFrames, skipExit = false, children }) => {
  const frame = useCurrentFrame();
  const enterOp = interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const enterScale = interpolate(frame, [0, 10], [0.95, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const enterY = interpolate(frame, [0, 10], [18, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const exitStart = Math.max(10, durationFrames - 8);
  const exitOp = skipExit
    ? 1
    : interpolate(frame, [exitStart, durationFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exitScale = skipExit
    ? 1
    : interpolate(frame, [exitStart, durationFrames], [1, 0.96], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: enterOp * exitOp,
        transform: `translateY(${enterY}px) scale(${enterScale * exitScale})`,
      }}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. RecruiterInbox                                                          */
/* -------------------------------------------------------------------------- */
export const RecruiterInbox: React.FC<ModularSceneProps> = ({ durationFrames, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (r: number) => Math.round(durationFrames * r);

  const headerText = asStr(data.headerText, 'Notifikasi · 2 pesan baru');
  const notifications = asArr<{ sender?: string; time?: string; message?: string; icon?: string; tone?: string }>(
    data.notifications,
    [
      {
        sender: 'HRD Tech Corp',
        time: 'baru saja',
        message: '"Maaf, skill praktik belum sesuai kebutuhan tim kami."',
        icon: '📩',
        tone: 'red',
      },
      {
        sender: 'Hiring Manager',
        time: '3m lalu',
        message: '"Portofolio proyek nyata masih kosong."',
        icon: '💼',
        tone: 'amber',
      },
    ]
  ).slice(0, 2);
  const stampText = asStr(data.stampText, 'TEORI SAJA TIDAK CUKUP');

  const bar = spring({ frame, fps, config: { damping: 16, stiffness: 185 } });
  const n1 = spring({ frame: Math.max(0, frame - at(0.14)), fps, config: { damping: 15, stiffness: 180 } });
  const n2 = spring({ frame: Math.max(0, frame - at(0.38)), fps, config: { damping: 15, stiffness: 180 } });
  const stamp = spring({ frame: Math.max(0, frame - at(0.64)), fps, config: { damping: 13, stiffness: 220 } });

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 370,
          left: '50%',
          transform: `translateX(-50%) scale(${0.92 + bar * 0.08})`,
          opacity: bar,
          backgroundColor: 'rgba(255, 255, 255, 0.10)',
          border: '1.5px solid rgba(148, 163, 184, 0.28)',
          borderRadius: 999,
          padding: '12px 28px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#EF4444' }} />
        <span style={{ fontFamily: SANS, fontSize: 24, fontWeight: 700, color: '#E2E8F0', whiteSpace: 'nowrap' }}>
          {headerText}
        </span>
      </div>

      {notifications.map((item, idx) => {
        const anim = idx === 0 ? n1 : n2;
        const isAmber = item.tone === 'amber';
        const borderCol = isAmber ? 'rgba(245, 158, 11, 0.48)' : 'rgba(239, 68, 68, 0.48)';
        const senderCol = isAmber ? '#FCD34D' : '#FCA5A5';
        const iconBg = isAmber ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.18)';
        const iconBorder = isAmber ? '#F59E0B' : '#EF4444';

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: idx === 0 ? 475 : 760,
              left: 75,
              width: 930,
              borderRadius: 30,
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              border: `2px solid ${borderCol}`,
              boxShadow: '0 26px 60px rgba(0, 0, 0, 0.45)',
              padding: '28px 32px',
              opacity: anim,
              transform: `translateY(${(1 - anim) * 45}px) scale(${0.92 + anim * 0.08})`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    backgroundColor: iconBg,
                    border: `1.5px solid ${iconBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <SmartIcon
                    name={asStr(item.icon, '')}
                    size={26}
                    color={isAmber ? '#FCD34D' : '#FCA5A5'}
                    fallback={idx === 0 ? 'mail' : 'briefcase'}
                  />
                </div>
                <span style={{ fontFamily: SANS, fontSize: 24, fontWeight: 800, color: senderCol }}>
                  {asStr(item.sender, idx === 0 ? 'Alert 1' : 'Alert 2')}
                </span>
              </div>
              <span style={{ fontFamily: MONO, fontSize: 19, color: '#94A3B8' }}>
                {asStr(item.time, 'baru saja')}
              </span>
            </div>
            <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.32 }}>
              {asStr(item.message, '')}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          top: 1085,
          left: '50%',
          transform: `translateX(-50%) rotate(-2deg) scale(${stamp})`,
          opacity: stamp,
          backgroundColor: '#EF4444',
          border: '3px solid #FFFFFF',
          borderRadius: 22,
          padding: '20px 38px',
          boxShadow: '0 22px 50px rgba(239, 68, 68, 0.38)',
          fontFamily: SANS,
          fontSize: 32,
          fontWeight: 900,
          color: '#FFFFFF',
          whiteSpace: 'nowrap',
        }}
      >
        {stampText}
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. WindingRoadmap                                                          */
/* -------------------------------------------------------------------------- */
export const WindingRoadmap: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const pathLen = 1800;
  const draw = interpolate(frame, [0, at(0.85)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const inputSteps = asArr<{ title?: string; sub?: string }>(data.steps, [
    { title: 'Langkah 1', sub: 'Mulai dari pondasi kuat' },
    { title: 'Langkah 2', sub: 'Bangun ekosistem tepat' },
    { title: 'Langkah 3', sub: 'Praktik & relasi nyata' },
    { title: 'Langkah 4', sub: 'Siap hadapi masa depan' },
  ]).slice(0, 4);

  const slots = [
    { x: 455, y: 445, accent: '#64748B', delay: at(0.06) },
    { x: 80, y: 725, accent: theme.primary, delay: at(0.28) },
    { x: 465, y: 1015, accent: theme.barPalette[0], delay: at(0.52) },
    { x: 80, y: 1300, accent: '#10B981', delay: at(0.74) },
  ];

  const pathD = 'M 230 530 C 780 570, 840 730, 540 825 C 240 920, 220 1120, 780 1390';

  return (
    <MotionShell durationFrames={durationFrames}>
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <mask id="dynamicRoadMask">
            <path
              d={pathD}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="26"
              strokeLinecap="round"
              strokeDasharray={pathLen}
              strokeDashoffset={pathLen * (1 - draw)}
            />
          </mask>
        </defs>
        <path d={pathD} fill="none" stroke={theme.primarySoftBorder} strokeWidth="20" strokeLinecap="round" />
        <g mask="url(#dynamicRoadMask)">
          <path d={pathD} fill="none" stroke={theme.primary} strokeWidth="16" strokeLinecap="round" />
          <path d={pathD} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="16 18" strokeLinecap="round" />
        </g>
      </svg>

      {inputSteps.map((st, idx) => {
        const slot = slots[idx] ?? slots[3];
        const p =
          frame >= slot.delay
            ? spring({ frame: frame - slot.delay, fps, config: { damping: 15, stiffness: 185 } })
            : 0;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: slot.x,
              top: slot.y,
              width: 535,
              borderRadius: 28,
              backgroundColor: '#FFFFFF',
              border: `2.5px solid ${slot.accent}`,
              boxShadow: '0 22px 50px rgba(15, 23, 42, 0.11)',
              padding: '22px 26px',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              opacity: p,
              transform: `scale(${0.88 + p * 0.12}) translateY(${(1 - p) * 24}px)`,
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                backgroundColor: slot.accent,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: SANS,
                fontSize: 26,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {`0${idx + 1}`}
            </div>
            <div>
              <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 900, color: '#0F172A' }}>
                {asStr(st.title, `Tahap ${idx + 1}`)}
              </div>
              <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 600, color: '#64748B', marginTop: 4 }}>
                {asStr(st.sub, '')}
              </div>
            </div>
          </div>
        );
      })}
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. FlipDeck3D                                                              */
/* -------------------------------------------------------------------------- */
export const FlipDeck3D: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const theme = getTheme(themeId);
  const t = frame / Math.max(1, durationFrames);

  const cards = asArr<{ tag?: string; title?: string; desc?: string; badge?: string; icon?: string }>(
    data.cards,
    [
      { tag: 'POIN 1', title: 'Akreditasi Resmi', desc: 'Diakui nasional dan dunia industri.', badge: 'Terpercaya', icon: 'award' },
      { tag: 'POIN 2', title: 'Kurikulum Praktik', desc: 'Langsung mengerjakan proyek nyata.', badge: '70% Praktik', icon: 'laptop' },
      { tag: 'POIN 3', title: 'Peluang Karier', desc: 'Magang dan mentor praktisi aktif.', badge: 'Siap Kerja', icon: 'rocket' },
    ]
  ).slice(0, 3);

  const count = cards.length;
  const activeIdx = Math.min(count - 1, Math.floor(t * count));
  const segLen = 1 / count;
  const localProgress = (t - activeIdx * segLen) / segLen;

  const enterAngle = interpolate(localProgress, [0, 0.22], [28, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const enterScale = interpolate(localProgress, [0, 0.22], [0.90, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const palettes = theme.cardGradients;
  const card = cards[activeIdx];

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 430,
          left: 85,
          width: 910,
          height: 830,
          perspective: '1400px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 40,
            backgroundColor: '#CBD5E1',
            transform: 'translateY(36px) scale(0.92)',
            opacity: 0.55,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 40,
            backgroundColor: theme.primarySoftBorder,
            transform: 'translateY(18px) scale(0.96)',
            opacity: 0.75,
          }}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 40,
            background: palettes[activeIdx % palettes.length],
            border: '2px solid rgba(255, 255, 255, 0.28)',
            boxShadow: '0 36px 80px rgba(15, 23, 42, 0.28)',
            padding: '50px 48px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transform: `rotateY(${enterAngle}deg) scale(${enterScale})`,
            transformStyle: 'preserve-3d',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                backgroundColor: theme.accent,
                color: theme.accentInk,
                borderRadius: 999,
                padding: '10px 24px',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {asStr(card.tag, `0${activeIdx + 1}`)}
            </span>
            <span style={{ fontFamily: MONO, fontSize: 24, fontWeight: 700, color: 'rgba(255,255,255,0.82)' }}>
              {`0${activeIdx + 1} / 0${count}`}
            </span>
          </div>

          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div
              style={{
                width: 150,
                height: 150,
                margin: '0 auto 28px',
                borderRadius: 36,
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                border: '2px solid rgba(255, 255, 255, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SmartIcon
                name={asStr(card.icon, '')}
                size={72}
                color="#FFFFFF"
                fallback={['award', 'laptop', 'rocket'][activeIdx % 3]}
              />
            </div>
            <div style={{ fontFamily: SANS, fontSize: 50, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.12, marginBottom: 20 }}>
              {asStr(card.title, 'Keunggulan')}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 500, color: 'rgba(255, 255, 255, 0.88)', lineHeight: 1.45 }}>
              {asStr(card.desc, '')}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                border: '1.5px solid rgba(255, 255, 255, 0.35)',
                borderRadius: 999,
                padding: '12px 28px',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 800,
                color: '#FFFFFF',
              }}
            >
              ✓ {asStr(card.badge, 'Terverifikasi')}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1320,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 14,
          backgroundColor: '#FFFFFF',
          padding: '12px 24px',
          borderRadius: 999,
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.10)',
        }}
      >
        {cards.map((_, i) => (
          <div
            key={i}
            style={{
              width: i === activeIdx ? 40 : 14,
              height: 14,
              borderRadius: 999,
              backgroundColor: i === activeIdx ? theme.primary : '#CBD5E1',
            }}
          />
        ))}
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. SkillRadarChart                                                         */
/* -------------------------------------------------------------------------- */
export const SkillRadarChart: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const grow = interpolate(frame, [at(0.06), at(0.76)], [0.22, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const easedGrow = 1 - Math.pow(1 - grow, 3);

  const axes = asArr<string>(data.axes, ['Praktik', 'Proyek Nyata', 'Sertifikasi', 'Networking']);
  const barColors = theme.barPalette;
  const bars = asArr<{ label?: string; target?: number }>(data.bars, [
    { label: 'Praktik Langsung', target: 95 },
    { label: 'Portofolio Nyata', target: 92 },
    { label: 'Sertifikasi Resmi', target: 100 },
  ]).slice(0, 3);

  const cx = 250;
  const cy = 240;
  const maxR = 165;
  const polyPoints = [
    `${cx},${cy - maxR * 0.96 * easedGrow}`,
    `${cx + maxR * 0.92 * easedGrow},${cy}`,
    `${cx},${cy + maxR * 0.98 * easedGrow}`,
    `${cx - maxR * 0.90 * easedGrow},${cy}`,
  ].join(' ');

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 390,
          left: 110,
          width: 860,
          height: 550,
          borderRadius: 34,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '2px solid rgba(59, 130, 246, 0.42)',
          boxShadow: '0 28px 64px rgba(0, 0, 0, 0.40)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="500" height="480" viewBox="0 0 500 480" style={{ overflow: 'visible' }}>
          {[0.33, 0.66, 1.0].map((r, idx) => (
            <polygon
              key={idx}
              points={`${cx},${cy - maxR * r} ${cx + maxR * r},${cy} ${cx},${cy + maxR * r} ${cx - maxR * r},${cy}`}
              fill="none"
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="2"
            />
          ))}
          <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />
          <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />

          <polygon points={polyPoints} fill="rgba(56, 189, 248, 0.34)" stroke="#38BDF8" strokeWidth="4" />

          <text x={cx} y={cy - maxR - 22} textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily={SANS}>
            {asStr(axes[0], 'Praktik')}
          </text>
          <text x={cx + maxR + 20} y={cy + 8} textAnchor="start" fill="#93C5FD" fontSize="22" fontWeight="800" fontFamily={SANS}>
            {asStr(axes[1], 'Proyek')}
          </text>
          <text x={cx} y={cy + maxR + 34} textAnchor="middle" fill="#CCFF00" fontSize="22" fontWeight="800" fontFamily={SANS}>
            {asStr(axes[2], 'Sertifikasi')}
          </text>
          <text x={cx - maxR - 20} y={cy + 8} textAnchor="end" fill="#93C5FD" fontSize="22" fontWeight="800" fontFamily={SANS}>
            {asStr(axes[3], 'Relasi')}
          </text>
        </svg>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 985,
          left: 110,
          width: 860,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {bars.map((b, idx) => {
          const target = typeof b.target === 'number' ? Math.min(100, Math.max(10, b.target)) : 95;
          const pct = Math.round(target * easedGrow);
          const col = barColors[idx % barColors.length];
          return (
            <div
              key={idx}
              style={{
                borderRadius: 24,
                backgroundColor: 'rgba(15, 23, 42, 0.90)',
                border: '1.5px solid rgba(148, 163, 184, 0.25)',
                padding: '20px 26px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontFamily: SANS, fontSize: 23, fontWeight: 700, color: '#F8FAFC' }}>
                  {asStr(b.label, `Metrik ${idx + 1}`)}
                </span>
                <span style={{ fontFamily: MONO, fontSize: 24, fontWeight: 900, color: col }}>{pct}%</span>
              </div>
              <div style={{ height: 18, borderRadius: 999, backgroundColor: '#1E293B', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, backgroundColor: col, borderRadius: 999 }} />
              </div>
            </div>
          );
        })}
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. BeforeAfterWipe                                                         */
/* -------------------------------------------------------------------------- */
export const BeforeAfterWipe: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const splitPct = interpolate(frame, [at(0.24), at(0.60)], [96, 2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const beforeLabel = asStr(data.beforeLabel, '❌ Cara Lama');
  const afterLabel = asStr(data.afterLabel, '✅ Pilihan Tepat');
  const beforeFooter = asStr(data.beforeFooter, '⚠️ Waktu terbuang tanpa arah');
  const afterFooter = asStr(data.afterFooter, '🎯 Lulus Percaya Diri & Siap Bersaing');

  const beforeItems = asArr<{ icon?: string; title?: string; sub?: string }>(data.beforeItems, [
    { icon: '❓', title: 'Bingung Mulai dari Mana', sub: 'Lulus tanpa arah yang jelas' },
    { icon: '📄', title: 'Minim Portofolio', sub: 'Susah bersaing di seleksi kerja' },
    { icon: '⏳', title: 'Lama Adaptasi', sub: 'Kalah cepat di dunia kerja' },
  ]).slice(0, 3);

  const afterItems = asArr<{ icon?: string; title?: string; sub?: string }>(data.afterItems, [
    { icon: '🚀', title: 'Siap Berkarya Saat Lulus', sub: 'Terbiasa kerja dengan target nyata' },
    { icon: '💼', title: 'Portofolio + Sertifikasi', sub: 'Bukti skill yang dicari industri' },
    { icon: '🤝', title: 'Mentor & Jaringan Luas', sub: 'Terhubung langsung ke peluang karier' },
  ]).slice(0, 3);

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 415,
          left: 75,
          width: 930,
          height: 1020,
          borderRadius: 38,
          overflow: 'hidden',
          border: '2.5px solid rgba(15, 23, 42, 0.12)',
          boxShadow: '0 32px 80px rgba(15, 23, 42, 0.16)',
          backgroundColor: '#FFFFFF',
        }}
      >
        {/* AFTER */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(165deg, #EFF6FF 0%, #FFFFFF 55%, #ECFDF5 100%)',
            padding: '44px 42px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: MONO, fontSize: 20, fontWeight: 700, color: '#059669' }}>AFTER</span>
            <span
              style={{
                backgroundColor: '#10B981',
                color: '#FFFFFF',
                borderRadius: 999,
                padding: '10px 24px',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {afterLabel}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {afterItems.map((it, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2px solid #93C5FD',
                  borderRadius: 26,
                  padding: '28px 28px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  boxShadow: '0 14px 32px rgba(37, 99, 235, 0.10)',
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    backgroundColor: '#ECFDF5',
                    border: '2px solid #A7F3D0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <SmartIcon
                    name={asStr(it.icon, '')}
                    size={36}
                    color="#059669"
                    fallback={['trending-up', 'check-circle', 'award'][idx % 3]}
                  />
                </div>
                <div>
                  <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 900, color: '#0F172A' }}>
                    {asStr(it.title, '')}
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: '#475569', marginTop: 6 }}>
                    {asStr(it.sub, '')}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              backgroundColor: theme.primaryDark,
              color: '#FFFFFF',
              borderRadius: 22,
              padding: '22px 28px',
              textAlign: 'center',
              fontFamily: SANS,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            {afterFooter}
          </div>
        </div>

        {/* BEFORE */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(165deg, #FEF2F2 0%, #F8FAFC 100%)',
            padding: '44px 42px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                borderRadius: 999,
                padding: '10px 24px',
                fontFamily: SANS,
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              {beforeLabel}
            </span>
            <span style={{ fontFamily: MONO, fontSize: 20, fontWeight: 700, color: '#DC2626' }}>BEFORE</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {beforeItems.map((it, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '2px solid #FECACA',
                  borderRadius: 26,
                  padding: '28px 28px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    backgroundColor: '#FEF2F2',
                    border: '2px solid #FECACA',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <SmartIcon
                    name={asStr(it.icon, '')}
                    size={36}
                    color="#DC2626"
                    fallback={['alert', 'x', 'shield-off'][idx % 3]}
                  />
                </div>
                <div>
                  <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 900, color: '#475569' }}>
                    {asStr(it.title, '')}
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: '#94A3B8', marginTop: 6 }}>
                    {asStr(it.sub, '')}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              backgroundColor: '#E2E8F0',
              color: '#475569',
              borderRadius: 22,
              padding: '22px 28px',
              textAlign: 'center',
              fontFamily: SANS,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            {beforeFooter}
          </div>
        </div>

        {/* Slider Bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${splitPct}%`,
            width: 6,
            backgroundColor: theme.primary,
            transform: 'translateX(-3px)',
            boxShadow: '0 0 24px rgba(15, 23, 42, 0.35)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 68,
              height: 68,
              borderRadius: '50%',
              backgroundColor: theme.primary,
              border: '4px solid #FFFFFF',
              boxShadow: '0 12px 30px rgba(15, 23, 42, 0.30)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontFamily: SANS,
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            ◀▶
          </div>
        </div>
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. BentoGrid                                                               */
/* -------------------------------------------------------------------------- */
export const BentoGrid: React.FC<ModularSceneProps> = ({ durationFrames, brand, campusName, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const heroTitle = asStr(data.heroTitle, brand);
  const heroSub = asStr(data.heroSub, 'Pendidikan Modern & Siap Kerja');
  const heroBadge = asStr(data.heroBadge, '★ Pilihan Terbaik');
  const showCampusTag =
    Boolean(campusName && campusName.trim()) &&
    !heroSub.toLowerCase().includes((campusName ?? '').trim().toLowerCase());
  const tiles = asArr<{ icon?: string; title?: string; desc?: string }>(data.tiles, [
    { icon: '💻', title: 'Pendidikan Modern', desc: 'Kurikulum relevan era digital & industri.' },
    { icon: '⏰', title: 'Waktu Fleksibel', desc: 'Tetap bisa kuliah sambil kerja.' },
    { icon: '💰', title: 'Ramah di Kantong', desc: 'Biaya terjangkau & peluang beasiswa luas.' },
  ]);
  const chips = asArr<string>(data.chips, ['✓ Akreditasi Unggul', '✓ Career Center', '✓ Sertifikasi Resmi']).slice(0, 3);

  const t1 = spring({ frame: Math.max(0, frame - at(0.04)), fps, config: { damping: 15, stiffness: 185 } });
  const t2 = spring({ frame: Math.max(0, frame - at(0.22)), fps, config: { damping: 15, stiffness: 185 } });
  const t3 = spring({ frame: Math.max(0, frame - at(0.40)), fps, config: { damping: 15, stiffness: 185 } });
  const t4 = spring({ frame: Math.max(0, frame - at(0.58)), fps, config: { damping: 15, stiffness: 185 } });
  const t5 = spring({ frame: Math.max(0, frame - at(0.74)), fps, config: { damping: 15, stiffness: 185 } });

  return (
    <MotionShell durationFrames={durationFrames}>
      <div style={{ position: 'absolute', top: 415, left: 70, width: 940, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            borderRadius: 34,
            background: theme.cardGradients[0],
            padding: '36px 40px',
            boxShadow: '0 26px 60px rgba(15, 23, 42, 0.22)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: t1,
            transform: `scale(${0.92 + t1 * 0.08})`,
          }}
        >
          <div>
            <div style={{ fontFamily: SANS, fontSize: 50, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.05 }}>
              {heroTitle}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 24, fontWeight: 600, color: 'rgba(255,255,255,0.88)', marginTop: 8 }}>
              {heroSub}
            </div>
            {showCampusTag && (
              <div
                style={{
                  display: 'inline-block',
                  marginTop: 12,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.30)',
                  borderRadius: 999,
                  padding: '6px 16px',
                  fontFamily: SANS,
                  fontSize: 19,
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                📍 {campusName}
              </div>
            )}
          </div>
          <div
            style={{
              backgroundColor: theme.accent,
              color: theme.accentInk,
              borderRadius: 999,
              padding: '12px 24px',
              fontFamily: SANS,
              fontSize: 22,
              fontWeight: 900,
              whiteSpace: 'nowrap',
            }}
          >
            {heroBadge}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20 }}>
          <div
            style={{
              flex: 1.1,
              borderRadius: 32,
              backgroundColor: '#FFFFFF',
              border: `2px solid ${theme.primarySoftBorder}`,
              padding: '32px 30px',
              boxShadow: '0 22px 50px rgba(15, 23, 42, 0.09)',
              opacity: t2,
              transform: `translateY(${(1 - t2) * 26}px)`,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                backgroundColor: theme.primarySoft,
                border: `1.5px solid ${theme.primarySoftBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
              }}
            >
              <SmartIcon name={asStr(tiles[0]?.icon, '')} size={38} color={theme.primary} fallback="clock" />
            </div>
            <div style={{ fontFamily: SANS, fontSize: 31, fontWeight: 900, color: '#0F172A', marginBottom: 10 }}>
              {asStr(tiles[0]?.title, 'Modern')}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: '#64748B', lineHeight: 1.4 }}>
              {asStr(tiles[0]?.desc, '')}
            </div>
          </div>

          <div
            style={{
              flex: 0.9,
              borderRadius: 32,
              background: 'linear-gradient(155deg, #F59E0B 0%, #EA580C 100%)',
              padding: '32px 30px',
              boxShadow: '0 22px 50px rgba(234, 88, 12, 0.22)',
              opacity: t3,
              transform: `translateY(${(1 - t3) * 26}px)`,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
              }}
            >
              <SmartIcon name={asStr(tiles[1]?.icon, '')} size={38} color="#FFFFFF" fallback="wallet" />
            </div>
            <div style={{ fontFamily: SANS, fontSize: 31, fontWeight: 900, color: '#FFFFFF', marginBottom: 10 }}>
              {asStr(tiles[1]?.title, 'Fleksibel')}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: 'rgba(255,255,255,0.92)', lineHeight: 1.4 }}>
              {asStr(tiles[1]?.desc, '')}
            </div>
          </div>
        </div>

        <div
          style={{
            borderRadius: 34,
            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            padding: '32px 38px',
            boxShadow: '0 24px 55px rgba(16, 185, 129, 0.22)',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: t4,
            transform: `translateY(${(1 - t4) * 26}px)`,
          }}
        >
          <div
            style={{
              width: 82,
              height: 82,
              borderRadius: 24,
              backgroundColor: 'rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <SmartIcon name={asStr(tiles[2]?.icon, '')} size={42} color="#FFFFFF" fallback="map-pin" />
          </div>
          <div>
            <div style={{ fontFamily: SANS, fontSize: 33, fontWeight: 900, color: '#FFFFFF' }}>
              {asStr(tiles[2]?.title, 'Terjangkau')}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 600, color: 'rgba(255,255,255,0.94)', marginTop: 6 }}>
              {asStr(tiles[2]?.desc, '')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 14, opacity: t5, transform: `translateY(${(1 - t5) * 18}px)` }}>
          {chips.map((c, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #CBD5E1',
                borderRadius: 20,
                padding: '16px 14px',
                textAlign: 'center',
                fontFamily: SANS,
                fontSize: 21,
                fontWeight: 800,
                color: '#0F172A',
                boxShadow: '0 10px 24px rgba(15, 23, 42, 0.06)',
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. SobiStageOutro                                                          */
/* -------------------------------------------------------------------------- */
export const SobiStageOutro: React.FC<ModularSceneProps> = ({ durationFrames, brand, campusName, theme: themeId, showMascot, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const kicker = asStr(data.kicker, '✨ LANGKAH PERTAMAMU DIMULAI HARI INI');
  const keyword = asStr(data.keyword, 'KULIAH').toUpperCase();
  const benefitLine = asStr(data.benefitLine, '📩 Info lengkapnya otomatis dikirim ke DM kamu');
  const tagline = asStr(data.tagline, 'Tempat Tepat untuk Masa Depan Hebat');

  const sobiEnter = spring({ frame, fps, config: { damping: 14, stiffness: 175 } });
  const cardEnter = spring({ frame: Math.max(0, frame - at(0.14)), fps, config: { damping: 16, stiffness: 180 } });
  const followed = frame >= at(0.38);
  const followPop = followed
    ? spring({ frame: frame - at(0.38), fps, config: { damping: 12, stiffness: 220 } })
    : 1;
  const commentPulse = frame >= at(0.50) ? 1 + Math.sin((frame - at(0.50)) * 0.25) * 0.04 : 1;
  const brandPop = spring({ frame: Math.max(0, frame - at(0.62)), fps, config: { damping: 16, stiffness: 175 } });
  const bob = Math.sin(frame * 0.12) * 8;

  return (
    <MotionShell durationFrames={durationFrames} skipExit>
      {showMascot && (
        <div
          style={{
            position: 'absolute',
            top: 430 + bob,
            left: '50%',
            transform: `translateX(-50%) scale(${0.82 + sobiEnter * 0.18})`,
            opacity: sobiEnter,
            width: 340,
            height: 283,
            filter: 'drop-shadow(0 24px 36px rgba(37, 99, 235, 0.30))',
          }}
        >
          <Img src={staticFile('sobi/sobi-smile.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          top: showMascot ? 790 : 620,
          left: 85,
          width: 910,
          borderRadius: 36,
          backgroundColor: '#FFFFFF',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 72px rgba(15, 23, 42, 0.14)',
          padding: '40px 38px',
          opacity: cardEnter,
          transform: `translateY(${(1 - cardEnter) * 32}px)`,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: theme.primarySoft,
              color: theme.primaryDark,
              border: `1.5px solid ${theme.primarySoftBorder}`,
              borderRadius: 999,
              padding: '8px 22px',
              fontFamily: SANS,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            {kicker}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 18, marginBottom: 28 }}>
          <div
            style={{
              flex: 1,
              borderRadius: 22,
              padding: '24px 20px',
              textAlign: 'center',
              backgroundColor: followed ? '#10B981' : '#0F172A',
              color: '#FFFFFF',
              fontFamily: SANS,
              fontSize: 30,
              fontWeight: 900,
              transform: `scale(${followed ? 0.96 + followPop * 0.04 : 1})`,
              boxShadow: followed ? '0 16px 34px rgba(16, 185, 129, 0.30)' : '0 16px 34px rgba(15, 23, 42, 0.22)',
            }}
          >
            {followed ? '✓ Following' : '+ Follow'}
          </div>

          <div
            style={{
              flex: 1.35,
              borderRadius: 22,
              padding: '24px 20px',
              textAlign: 'center',
              backgroundColor: theme.accent,
              border: '3px solid #0F172A',
              color: theme.accentInk,
              fontFamily: SANS,
              fontSize: 30,
              fontWeight: 900,
              transform: `scale(${commentPulse})`,
              boxShadow: '0 16px 34px rgba(15, 23, 42, 0.14)',
            }}
          >
            {`💬 Komen "${keyword}"`}
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1.5px solid #E2E8F0',
            borderRadius: 20,
            padding: '20px 24px',
            textAlign: 'center',
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 700,
            color: '#334155',
          }}
        >
          {benefitLine}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: showMascot ? 1275 : 1120,
          left: 0,
          right: 0,
          textAlign: 'center',
          opacity: brandPop,
          transform: `translateY(${(1 - brandPop) * 20}px)`,
        }}
      >
        <div style={{ fontFamily: SANS, fontSize: 70, fontWeight: 900, letterSpacing: '-0.03em', color: theme.primaryDark }}>
          {brand}
        </div>
        {campusName && campusName.trim() && (
          <div
            style={{
              display: 'inline-block',
              marginTop: 12,
              backgroundColor: '#FFFFFF',
              border: `1.5px solid ${theme.primarySoftBorder}`,
              borderRadius: 999,
              padding: '8px 24px',
              fontFamily: SANS,
              fontSize: 22,
              fontWeight: 800,
              color: theme.primaryDark,
              boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            }}
          >
            📍 {campusName}
          </div>
        )}
        <div style={{ fontFamily: SANS, fontSize: 23, fontWeight: 700, color: '#475569', marginTop: 12 }}>
          {tagline}
        </div>
      </div>
    </MotionShell>
  );
};
