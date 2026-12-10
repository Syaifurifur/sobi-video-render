import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BackdropId, CaptionWord, ThemeId } from '../types';
import { IS_DARK_BACKDROP } from './Backdrops';
import { getTheme } from './Theme';

const SANS = '"Liberation Sans", "DejaVu Sans", Arial, sans-serif';
const SERIF = '"Liberation Serif", Georgia, "Times New Roman", serif';

const AnchorHandle: React.FC<{ style: React.CSSProperties; borderColor: string }> = ({
  style,
  borderColor,
}) => (
  <span
    style={{
      position: 'absolute',
      width: 8,
      height: 8,
      backgroundColor: '#FFFFFF',
      border: `1.8px solid ${borderColor}`,
      borderRadius: 1,
      ...style,
    }}
  />
);

function buildBalancedPages(words: CaptionWord[]): CaptionWord[][] {
  const n = words.length;
  if (n <= 7) return [words];
  if (n <= 13) {
    const split = Math.ceil(n / 2);
    return [words.slice(0, split), words.slice(split)];
  }
  const perPage = Math.ceil(n / 3);
  return [
    words.slice(0, perPage),
    words.slice(perPage, perPage * 2),
    words.slice(perPage * 2),
  ].filter((p) => p.length > 0);
}

export const KineticCaption: React.FC<{
  words: CaptionWord[];
  backdrop: BackdropId;
  theme?: ThemeId;
}> = ({ words, backdrop, theme: themeId }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!words || words.length === 0) return null;

  const pages = buildBalancedPages(words);
  const activeWordIdx = words.findIndex((w) => frame >= w.startFrame && frame <= w.endFrame);
  const resolvedIdx =
    activeWordIdx >= 0
      ? activeWordIdx
      : words.reduce((acc, w, idx) => (frame >= w.startFrame ? idx : acc), 0);

  let pageIndex = 0;
  let running = 0;
  for (let p = 0; p < pages.length; p++) {
    running += pages[p].length;
    if (resolvedIdx < running) {
      pageIndex = p;
      break;
    }
  }
  const pageWords = pages[pageIndex] ?? pages[0];

  const isDarkBg = IS_DARK_BACKDROP[backdrop];
  const theme = getTheme(themeId);
  const activeColor = isDarkBg ? '#FFFFFF' : '#0F172A';
  const inactiveColor = isDarkBg ? 'rgba(255, 255, 255, 0.56)' : '#64748B';
  const serifColor = isDarkBg ? theme.serifDark : theme.serifLight;
  const figmaBorder = isDarkBg ? theme.figmaDark : theme.figmaLight;
  const figmaFill = isDarkBg ? 'rgba(255, 255, 255, 0.16)' : theme.primarySoft;

  return (
    <div
      style={{
        position: 'absolute',
        top: 132,
        left: 0,
        right: 0,
        zIndex: 45,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'baseline',
        gap: '12px 15px',
        padding: '0 64px',
        textAlign: 'center',
        lineHeight: 1.24,
        textShadow: isDarkBg ? '0 3px 16px rgba(15, 23, 42, 0.40)' : 'none',
      }}
    >
      {pageWords.map((w, idx) => {
        const spoken = frame >= w.startFrame;
        const snap = spoken
          ? spring({
              frame: frame - w.startFrame,
              fps,
              config: { damping: 18, stiffness: 230 },
            })
          : 0;
        const opacity = interpolate(snap, [0, 1], [0.44, 1]);
        const scale = interpolate(snap, [0, 1], [0.95, 1]);

        const isSerif = w.emphasis === 'serif-italic';
        const isFigma = w.emphasis === 'figma-box';

        return (
          <span
            key={`${pageIndex}-${idx}-${w.text}`}
            style={{
              position: 'relative',
              display: 'inline-block',
              fontFamily: isSerif ? SERIF : SANS,
              fontStyle: isSerif ? 'italic' : 'normal',
              fontWeight: isSerif ? 600 : 700,
              fontSize: 48,
              letterSpacing: '-0.02em',
              color: spoken ? (isSerif ? serifColor : activeColor) : inactiveColor,
              opacity,
              transform: `scale(${scale})`,
              padding: isFigma ? '2px 12px' : '2px 0',
              backgroundColor: isFigma && spoken ? figmaFill : 'transparent',
              border: isFigma && spoken ? `2px solid ${figmaBorder}` : '2px solid transparent',
              borderRadius: 4,
            }}
          >
            {w.text}
            {isFigma && spoken && (
              <>
                <AnchorHandle borderColor={figmaBorder} style={{ top: -5, left: -5 }} />
                <AnchorHandle borderColor={figmaBorder} style={{ top: -5, right: -5 }} />
                <AnchorHandle borderColor={figmaBorder} style={{ bottom: -5, left: -5 }} />
                <AnchorHandle borderColor={figmaBorder} style={{ bottom: -5, right: -5 }} />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
};
