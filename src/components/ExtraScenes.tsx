import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { asArr, asStr, ModularSceneProps, MONO, MotionShell, SANS } from './ModularScenes';
import { SmartIcon } from './SmartIcon';
import { getTheme } from './Theme';

/* -------------------------------------------------------------------------- */
/* 8. StatCounterHero                                                         */
/* -------------------------------------------------------------------------- */
function parseMetricValue(metricRaw: string): { prefix: string; target: number; suffix: string; decimals: number } {
  const m = /^([^0-9.-]*)([0-9]+(?:\.[0-9]+)?)(.*)$/.exec(metricRaw.trim());
  if (!m) return { prefix: '', target: 87, suffix: '%', decimals: 0 };
  const numStr = m[2];
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  return {
    prefix: m[1] || '',
    target: Number.parseFloat(numStr) || 0,
    suffix: m[3] || '',
    decimals,
  };
}

export const StatCounterHero: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const metricRaw = asStr(data.metric, '87%');
  const label = asStr(data.label, 'Kesiapan Karier Praktis');
  const sub = asStr(data.sub, 'Lulusan dengan portofolio proyek nyata jauh lebih cepat diterima kerja.');
  const badge = asStr(data.badge, 'DATA RISET INDUSTRI');
  const highlights = asArr<{ icon?: string; text?: string }>(data.highlights, [
    { icon: 'trending-up', text: 'Peluang 3x Lebih Cepat' },
    { icon: 'award', text: 'Tervalidasi Industri' },
  ]).slice(0, 2);

  const { prefix, target, suffix, decimals } = parseMetricValue(metricRaw);
  const progress = interpolate(frame, [at(0.06), at(0.64)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = 1 - Math.pow(1 - progress, 3);
  const currentNum = (target * eased).toFixed(decimals);

  const radius = 168;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(0.92, Math.max(0.15, target <= 100 ? target / 100 : 0.85)) * eased);

  const cardIn = spring({ frame, fps, config: { damping: 16, stiffness: 180 } });
  const h1 = spring({ frame: Math.max(0, frame - at(0.32)), fps, config: { damping: 15, stiffness: 185 } });
  const h2 = spring({ frame: Math.max(0, frame - at(0.50)), fps, config: { damping: 15, stiffness: 185 } });

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 400,
          left: 85,
          width: 910,
          borderRadius: 42,
          backgroundColor: 'rgba(15, 23, 42, 0.90)',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 72px rgba(0, 0, 0, 0.42)',
          padding: '44px 42px 46px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: cardIn,
          transform: `scale(${0.92 + cardIn * 0.08})`,
        }}
      >
        <div
          style={{
            backgroundColor: theme.accent,
            color: theme.accentInk,
            borderRadius: 999,
            padding: '8px 22px',
            fontFamily: MONO,
            fontSize: 20,
            fontWeight: 900,
            marginBottom: 24,
          }}
        >
          {badge}
        </div>

        <div style={{ position: 'relative', width: 390, height: 390, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="390" height="390" viewBox="0 0 390 390" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="195" cy="195" r={radius} fill="none" stroke="rgba(148, 163, 184, 0.18)" strokeWidth="24" />
            <circle
              cx="195"
              cy="195"
              r={radius}
              fill="none"
              stroke={theme.barPalette[0]}
              strokeWidth="24"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center' }}>
            <div style={{ fontFamily: SANS, fontSize: 108, fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.04em', lineHeight: 1 }}>
              {`${prefix}${currentNum}${suffix}`}
            </div>
          </div>
        </div>

        <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 900, color: '#FFFFFF', textAlign: 'center', marginTop: 18 }}>
          {label}
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 500,
            color: '#CBD5E1',
            textAlign: 'center',
            lineHeight: 1.42,
            marginTop: 12,
            maxWidth: 760,
          }}
        >
          {sub}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1175,
          left: 85,
          width: 910,
          display: 'flex',
          gap: 18,
        }}
      >
        {highlights.map((item, idx) => {
          const anim = idx === 0 ? h1 : h2;
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                borderRadius: 26,
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid rgba(148, 163, 184, 0.28)',
                padding: '22px 24px',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                opacity: anim,
                transform: `translateY(${(1 - anim) * 24}px)`,
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: theme.primary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <SmartIcon
                  name={asStr(item.icon, '')}
                  size={28}
                  color="#FFFFFF"
                  fallback={idx === 0 ? 'trending-up' : 'award'}
                />
              </div>
              <div style={{ fontFamily: SANS, fontSize: 23, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.3 }}>
                {asStr(item.text, '')}
              </div>
            </div>
          );
        })}
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. ChatMythBuster                                                          */
/* -------------------------------------------------------------------------- */
export const ChatMythBuster: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const contactName = asStr(data.contactName, 'Mentor Karier · Sobi');
  const mythTag = asStr(data.mythTag, 'MITOS');
  const myth = asStr(data.myth, '"Kuliah cuma buang waktu, yang penting langsung kerja aja."');
  const reply = asStr(
    data.reply,
    'Faktanya, posisi strategis & kenaikan gaji tetap butuh ijazah + portofolio terarah!'
  );
  const proofBadge = asStr(data.proofBadge, 'Fakta Terverifikasi · Dunia Kerja');

  const cardIn = spring({ frame, fps, config: { damping: 16, stiffness: 185 } });
  const mythIn = spring({ frame: Math.max(0, frame - at(0.10)), fps, config: { damping: 15, stiffness: 185 } });
  const replyIn = spring({ frame: Math.max(0, frame - at(0.40)), fps, config: { damping: 14, stiffness: 185 } });
  const stampIn = spring({ frame: Math.max(0, frame - at(0.68)), fps, config: { damping: 13, stiffness: 210 } });

  const showTyping = frame >= at(0.24) && frame < at(0.40);
  const dotBounce = (offset: number) => Math.abs(Math.sin((frame + offset) * 0.35)) * -6;

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 405,
          left: 80,
          width: 920,
          borderRadius: 38,
          backgroundColor: '#FFFFFF',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 76px rgba(15, 23, 42, 0.14)',
          overflow: 'hidden',
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 28}px)`,
        }}
      >
        <div
          style={{
            background: theme.cardGradients[0],
            padding: '26px 34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 16,
                backgroundColor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SmartIcon name="message-circle" size={28} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 900, color: '#FFFFFF' }}>{contactName}</div>
              <div style={{ fontFamily: MONO, fontSize: 18, color: 'rgba(255,255,255,0.82)' }}>● Online · Konsultasi</div>
            </div>
          </div>
          <span
            style={{
              backgroundColor: theme.accent,
              color: theme.accentInk,
              borderRadius: 999,
              padding: '8px 18px',
              fontFamily: SANS,
              fontSize: 19,
              fontWeight: 900,
            }}
          >
            MITOS vs FAKTA
          </span>
        </div>

        <div style={{ padding: '36px 34px', backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              alignSelf: 'flex-start',
              maxWidth: '84%',
              backgroundColor: '#FFFFFF',
              border: '2px solid #FECACA',
              borderRadius: '28px 28px 28px 8px',
              padding: '24px 28px',
              boxShadow: '0 14px 32px rgba(239, 68, 68, 0.08)',
              opacity: mythIn,
              transform: `translateX(${(1 - mythIn) * -28}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <SmartIcon name="alert" size={22} color="#EF4444" />
              <span style={{ fontFamily: MONO, fontSize: 18, fontWeight: 800, color: '#DC2626' }}>{mythTag}</span>
            </div>
            <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 700, color: '#1E293B', lineHeight: 1.38 }}>
              {myth}
            </div>
          </div>

          {showTyping && (
            <div
              style={{
                alignSelf: 'flex-end',
                backgroundColor: theme.primarySoft,
                border: `1.5px solid ${theme.primarySoftBorder}`,
                borderRadius: 24,
                padding: '16px 24px',
                display: 'flex',
                gap: 8,
              }}
            >
              {[0, 4, 8].map((off, idx) => (
                <span
                  key={idx}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: theme.primary,
                    transform: `translateY(${dotBounce(off)}px)`,
                  }}
                />
              ))}
            </div>
          )}

          <div
            style={{
              alignSelf: 'flex-end',
              maxWidth: '86%',
              background: theme.cardGradients[0],
              borderRadius: '28px 28px 8px 28px',
              padding: '26px 30px',
              boxShadow: '0 18px 42px rgba(15, 23, 42, 0.16)',
              opacity: replyIn,
              transform: `translateX(${(1 - replyIn) * 28}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <SmartIcon name="check-circle" size={22} color={theme.accent} />
              <span style={{ fontFamily: MONO, fontSize: 18, fontWeight: 800, color: theme.accent }}>FAKTA</span>
            </div>
            <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.38 }}>
              {reply}
            </div>
          </div>

          <div
            style={{
              alignSelf: 'center',
              marginTop: 8,
              backgroundColor: '#ECFDF5',
              border: '2px solid #10B981',
              borderRadius: 999,
              padding: '14px 28px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              opacity: stampIn,
              transform: `scale(${0.86 + stampIn * 0.14})`,
            }}
          >
            <SmartIcon name="shield-check" size={26} color="#059669" />
            <span style={{ fontFamily: SANS, fontSize: 23, fontWeight: 900, color: '#065F46' }}>{proofBadge}</span>
          </div>
        </div>
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. TerminalCommand                                                        */
/* -------------------------------------------------------------------------- */
export const TerminalCommand: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const windowTitle = asStr(data.windowTitle, 'career-check.sh');
  const command = asStr(data.command, 'scan-kampus --siap-kerja');
  const progressLabel = asStr(data.progressLabel, 'SKOR KESIAPAN KARIER');
  const lines = asArr<{ icon?: string; text?: string; status?: string }>(data.lines, [
    { icon: 'cpu', text: 'Kurikulum praktik & proyek industri', status: 'TERPASANG' },
    { icon: 'award', text: 'Sertifikasi kompetensi resmi', status: 'LULUS' },
    { icon: 'briefcase', text: 'Penyaluran magang & karier', status: 'AKTIF' },
  ]).slice(0, 4);

  const winIn = spring({ frame, fps, config: { damping: 16, stiffness: 180 } });
  const typedCount = Math.min(
    command.length,
    Math.floor(interpolate(frame, [at(0.05), at(0.28)], [0, command.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  );
  const barPct = Math.round(
    interpolate(frame, [at(0.25), at(0.84)], [8, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 410,
          left: 75,
          width: 930,
          borderRadius: 34,
          backgroundColor: '#0F172A',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 80px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden',
          opacity: winIn,
          transform: `scale(${0.92 + winIn * 0.08})`,
        }}
      >
        <div
          style={{
            backgroundColor: '#1E293B',
            padding: '20px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(148,163,184,0.2)',
          }}
        >
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#EF4444' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: '#10B981' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SmartIcon name="terminal" size={20} color="#94A3B8" />
            <span style={{ fontFamily: MONO, fontSize: 20, color: '#CBD5E1', fontWeight: 700 }}>{windowTitle}</span>
          </div>
          <span style={{ width: 48 }} />
        </div>

        <div style={{ padding: '32px 34px 38px' }}>
          <div
            style={{
              backgroundColor: 'rgba(2, 6, 23, 0.72)',
              borderRadius: 20,
              border: '1px solid rgba(148, 163, 184, 0.22)',
              padding: '22px 26px',
              fontFamily: MONO,
              fontSize: 27,
              color: theme.accent,
              marginBottom: 28,
            }}
          >
            <span style={{ color: '#38BDF8', marginRight: 12 }}>$</span>
            {command.slice(0, typedCount)}
            {frame % 24 < 12 && <span style={{ color: '#FFFFFF' }}>▌</span>}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 30 }}>
            {lines.map((line, idx) => {
              const trigger = at(0.28 + idx * 0.14);
              const pop =
                frame >= trigger
                  ? spring({ frame: frame - trigger, fps, config: { damping: 16, stiffness: 190 } })
                  : 0;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'rgba(30, 41, 59, 0.88)',
                    border: '1.5px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: 22,
                    padding: '20px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    opacity: pop,
                    transform: `translateX(${(1 - pop) * 24}px)`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <SmartIcon name={asStr(line.icon, '')} size={28} color="#34D399" fallback="check-circle" />
                    <span style={{ fontFamily: SANS, fontSize: 26, fontWeight: 700, color: '#F8FAFC' }}>
                      {asStr(line.text, '')}
                    </span>
                  </div>
                  <span
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.18)',
                      border: '1px solid #10B981',
                      color: '#6EE7B7',
                      borderRadius: 999,
                      padding: '6px 16px',
                      fontFamily: MONO,
                      fontSize: 18,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {asStr(line.status, 'OK')}
                  </span>
                </div>
              );
            })}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontFamily: MONO, fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>{progressLabel}</span>
              <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 900, color: theme.accent }}>{barPct}%</span>
            </div>
            <div style={{ height: 18, borderRadius: 999, backgroundColor: '#1E293B', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${barPct}%`, backgroundColor: theme.accent, borderRadius: 999 }} />
            </div>
          </div>
        </div>
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 11. PodiumRanking                                                          */
/* -------------------------------------------------------------------------- */
export const PodiumRanking: React.FC<ModularSceneProps> = ({ durationFrames, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const title = asStr(data.title, 'Perbandingan Peluang Diterima Kerja');
  const takeaway = asStr(data.takeaway, 'Skill + ijazah + proyek nyata unggul di peringkat teratas');
  const rawItems = asArr<{ rank?: string; label?: string; value?: string; score?: number; icon?: string }>(data.items, [
    { rank: '#1', label: 'Skill + Ijazah', value: '95%', score: 95, icon: 'crown' },
    { rank: '#2', label: 'Portofolio', value: '72%', score: 72, icon: 'laptop' },
    { rank: '#3', label: 'Teori Saja', value: '45%', score: 45, icon: 'book' },
  ]).slice(0, 3);

  // Visual podium order: #2 left, #1 center, #3 right
  const ordered = [rawItems[1] ?? rawItems[0], rawItems[0], rawItems[2] ?? rawItems[0]];
  const cardIn = spring({ frame, fps, config: { damping: 16, stiffness: 180 } });
  const barGrow = interpolate(frame, [at(0.10), at(0.68)], [0.08, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const eased = 1 - Math.pow(1 - barGrow, 3);

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 405,
          left: 75,
          width: 930,
          borderRadius: 38,
          backgroundColor: '#FFFFFF',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 76px rgba(15, 23, 42, 0.14)',
          padding: '38px 36px 40px',
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 26}px)`,
        }}
      >
        <div style={{ textAlign: 'center', fontFamily: SANS, fontSize: 34, fontWeight: 900, color: '#0F172A', marginBottom: 34 }}>
          {title}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20, height: 590, paddingBottom: 12 }}>
          {ordered.map((it, idx) => {
            const isTop = idx === 1;
            const rawScore = typeof it.score === 'number' ? Math.min(100, Math.max(25, it.score)) : isTop ? 95 : idx === 0 ? 72 : 48;
            const barH = Math.round(rawScore * 4.4 * eased);

            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                }}
              >
                <div
                  style={{
                    backgroundColor: isTop ? theme.accent : theme.primarySoft,
                    color: isTop ? theme.accentInk : theme.primaryDark,
                    border: `2px solid ${isTop ? '#0F172A' : theme.primarySoftBorder}`,
                    borderRadius: 999,
                    padding: '8px 20px',
                    fontFamily: MONO,
                    fontSize: 24,
                    fontWeight: 900,
                    marginBottom: 14,
                  }}
                >
                  {asStr(it.value, `${rawScore}%`)}
                </div>

                <div
                  style={{
                    width: '100%',
                    height: barH,
                    minHeight: 150,
                    borderRadius: '28px 28px 18px 18px',
                    background: isTop ? theme.cardGradients[0] : idx === 0 ? '#E2E8F0' : '#F1F5F9',
                    border: isTop ? '3px solid rgba(255,255,255,0.4)' : '2px solid #CBD5E1',
                    padding: '24px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: isTop ? '0 24px 50px rgba(15, 23, 42, 0.24)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 18,
                      backgroundColor: isTop ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <SmartIcon
                      name={asStr(it.icon, '')}
                      size={32}
                      color={isTop ? theme.accent : theme.primary}
                      fallback={isTop ? 'crown' : idx === 0 ? 'laptop' : 'book'}
                    />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        fontFamily: MONO,
                        fontSize: 22,
                        fontWeight: 900,
                        color: isTop ? theme.accent : '#64748B',
                        marginBottom: 6,
                      }}
                    >
                      {asStr(it.rank, isTop ? '#1' : idx === 0 ? '#2' : '#3')}
                    </div>
                    <div
                      style={{
                        fontFamily: SANS,
                        fontSize: 25,
                        fontWeight: 900,
                        color: isTop ? '#FFFFFF' : '#0F172A',
                        lineHeight: 1.25,
                      }}
                    >
                      {asStr(it.label, '')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 26,
            backgroundColor: theme.primarySoft,
            border: `1.5px solid ${theme.primarySoftBorder}`,
            borderRadius: 20,
            padding: '20px 26px',
            textAlign: 'center',
            fontFamily: SANS,
            fontSize: 25,
            fontWeight: 800,
            color: theme.primaryDark,
          }}
        >
          {takeaway}
        </div>
      </div>
    </MotionShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 12. ChecklistTicket                                                        */
/* -------------------------------------------------------------------------- */
export const ChecklistTicket: React.FC<ModularSceneProps> = ({ durationFrames, campusName, theme: themeId, data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = getTheme(themeId);
  const at = (r: number) => Math.round(durationFrames * r);

  const headerTag = asStr(data.headerTag, 'TIKET KARIER KAMPUS');
  const title = asStr(data.title, campusName ? `Keunggulan ${campusName}` : 'Bekal Wajib Lulusan Siap Kerja');
  const footerText = asStr(data.footerText, campusName ? `📍 ${campusName}` : '✓ Siap Berangkat ke Industri');
  const items = asArr<{ icon?: string; title?: string; sub?: string }>(data.items, [
    { icon: 'graduation-cap', title: 'Gelar S1 Terakreditasi', sub: 'Diakui perusahaan nasional & BUMN' },
    { icon: 'laptop', title: 'Portofolio Proyek Nyata', sub: 'Bukan sekadar teori di kertas' },
    { icon: 'clock', title: 'Jadwal Kuliah Fleksibel', sub: 'Tetap bisa bekerja & magang' },
    { icon: 'users', title: 'Jejaring Alumni & Mentor', sub: 'Akses langsung ke dunia industri' },
  ]).slice(0, 4);

  const cardIn = spring({ frame, fps, config: { damping: 16, stiffness: 185 } });

  return (
    <MotionShell durationFrames={durationFrames}>
      <div
        style={{
          position: 'absolute',
          top: 400,
          left: 80,
          width: 920,
          borderRadius: 38,
          backgroundColor: '#FFFFFF',
          border: `2px solid ${theme.primarySoftBorder}`,
          boxShadow: '0 32px 76px rgba(15, 23, 42, 0.14)',
          overflow: 'hidden',
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 26}px)`,
        }}
      >
        <div style={{ background: theme.cardGradients[0], padding: '32px 38px' }}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: theme.accent,
              color: theme.accentInk,
              borderRadius: 999,
              padding: '7px 18px',
              fontFamily: MONO,
              fontSize: 18,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {headerTag}
          </span>
          <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.15 }}>
            {title}
          </div>
        </div>

        <div style={{ position: 'relative', height: 28, backgroundColor: '#FFFFFF', display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '100%', borderTop: `3px dashed ${theme.primarySoftBorder}` }} />
        </div>

        <div style={{ padding: '16px 36px 30px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {items.map((it, idx) => {
            const delay = at(0.10 + idx * 0.17);
            const pop =
              frame >= delay
                ? spring({ frame: frame - delay, fps, config: { damping: 15, stiffness: 190 } })
                : 0;
            return (
              <div
                key={idx}
                style={{
                  borderRadius: 24,
                  backgroundColor: theme.primarySoft,
                  border: `1.5px solid ${theme.primarySoftBorder}`,
                  padding: '20px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 18,
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * 20}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 18,
                      backgroundColor: '#FFFFFF',
                      border: `1.5px solid ${theme.primarySoftBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <SmartIcon name={asStr(it.icon, '')} size={30} color={theme.primary} fallback="check-circle" />
                  </div>
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 900, color: '#0F172A' }}>
                      {asStr(it.title, '')}
                    </div>
                    <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 600, color: '#475569', marginTop: 4 }}>
                      {asStr(it.sub, '')}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    backgroundColor: '#10B981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transform: `scale(${pop})`,
                  }}
                >
                  <SmartIcon name="check" size={24} color="#FFFFFF" strokeWidth={3} />
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderTop: `1.5px solid ${theme.primarySoftBorder}`,
            padding: '20px 36px',
            textAlign: 'center',
            fontFamily: SANS,
            fontSize: 23,
            fontWeight: 800,
            color: theme.primaryDark,
          }}
        >
          {footerText}
        </div>
      </div>
    </MotionShell>
  );
};
