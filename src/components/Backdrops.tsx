import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BackdropId, ThemeId } from '../types';
import { getTheme } from './Theme';

export const IS_DARK_BACKDROP: Record<BackdropId, boolean> = {
  'midnight-navy': true,
  'warm-campus': false,
  'ice-arch': false,
  'cobalt-studio': false,
  'dark-grid': true,
  'soft-mesh': false,
};

const SingleBackdrop: React.FC<{ id: BackdropId; themeId?: ThemeId }> = ({ id, themeId }) => {
  const frame = useCurrentFrame();
  const theme = getTheme(themeId);

  if (id === 'midnight-navy' || id === 'dark-grid') {
    const drift = Math.sin(frame * 0.04) * 24;
    const isAltGrid = id === 'dark-grid';
    return (
      <AbsoluteFill style={{ backgroundColor: theme.darkBg, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            top: isAltGrid ? -80 + drift : -120 + drift,
            left: isAltGrid ? 220 : -140,
            width: 820,
            height: 820,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.darkGlowA} 0%, transparent 65%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -160 - drift,
            right: -120,
            width: 860,
            height: 860,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.darkGlowB} 0%, transparent 65%)`,
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage: isAltGrid
              ? 'radial-gradient(rgba(255, 255, 255, 0.14) 1.5px, transparent 1.5px)'
              : 'linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px)',
            backgroundSize: isAltGrid ? '44px 44px' : '64px 64px',
          }}
        />
      </AbsoluteFill>
    );
  }

  if (id === 'warm-campus') {
    const sway = Math.cos(frame * 0.035) * 20;
    return (
      <AbsoluteFill style={{ backgroundColor: theme.warmBg, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            top: -160 + sway,
            right: -180,
            width: 780,
            height: 780,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.warmGlowA} 0%, transparent 65%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -180 - sway,
            left: -160,
            width: 820,
            height: 820,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.warmGlowB} 0%, transparent 65%)`,
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage: 'linear-gradient(rgba(15, 23, 42, 0.038) 1px, transparent 1px)',
            backgroundSize: '100% 54px',
          }}
        />
      </AbsoluteFill>
    );
  }

  if (id === 'ice-arch' || id === 'soft-mesh') {
    const isMesh = id === 'soft-mesh';
    return (
      <AbsoluteFill
        style={{
          background: isMesh ? theme.lightBg : theme.iceBg,
          overflow: 'hidden',
        }}
      >
        {isMesh ? (
          <>
            <div
              style={{
                position: 'absolute',
                top: 120,
                left: -140,
                width: 720,
                height: 720,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.warmGlowB} 0%, transparent 68%)`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 80,
                right: -120,
                width: 780,
                height: 780,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${theme.warmGlowA} 0%, transparent 68%)`,
              }}
            />
            <AbsoluteFill
              style={{
                backgroundImage:
                  'linear-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
                backgroundSize: '56px 56px',
              }}
            />
          </>
        ) : (
          <>
            <div
              style={{
                position: 'absolute',
                top: -320,
                left: 160,
                width: 420,
                height: 2400,
                transform: 'rotate(24deg)',
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: -320,
                left: 620,
                width: 240,
                height: 2400,
                transform: 'rotate(24deg)',
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
              }}
            />
          </>
        )}
      </AbsoluteFill>
    );
  }

  const pulse = Math.sin(frame * 0.08) * 16;
  return (
    <AbsoluteFill
      style={{
        background: theme.studioBg,
        overflow: 'hidden',
      }}
    >
      {[540, 780, 1040].map((size, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: 540 - (size + pulse * (idx + 1) * 0.4) / 2,
            top: 615 - (size + pulse * (idx + 1) * 0.4) / 2,
            width: size + pulse * (idx + 1) * 0.4,
            height: size + pulse * (idx + 1) * 0.4,
            borderRadius: '50%',
            border: `2px solid ${theme.primarySoftBorder}`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

export const TransitionBackdrop: React.FC<{
  prevId?: BackdropId;
  activeId: BackdropId;
  themeId?: ThemeId;
  framesIntoScene: number;
  fadeFrames?: number;
}> = ({ prevId, activeId, themeId, framesIntoScene, fadeFrames = 10 }) => {
  const showCrossfade = prevId !== undefined && prevId !== activeId && framesIntoScene < fadeFrames;
  const opacity = showCrossfade
    ? interpolate(framesIntoScene, [0, fadeFrames], [0, 1], { extrapolateRight: 'clamp' })
    : 1;

  return (
    <AbsoluteFill>
      {showCrossfade && prevId && <SingleBackdrop id={prevId} themeId={themeId} />}
      <AbsoluteFill style={{ opacity }}>
        <SingleBackdrop id={activeId} themeId={themeId} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
