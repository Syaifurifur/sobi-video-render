import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { SceneArchetype } from '../types';

type SobiPose = 'closed' | 'small' | 'medium' | 'wide' | 'smile';

const POSE_SRC: Record<SobiPose, string> = {
  closed: 'sobi/sobi-closed.png',
  small: 'sobi/sobi-small.png',
  medium: 'sobi/sobi-medium.png',
  wide: 'sobi/sobi-wide.png',
  smile: 'sobi/sobi-smile.png',
};

const POSES: SobiPose[] = ['closed', 'small', 'medium', 'wide', 'smile'];

function getPlacementByArchetype(
  archetype: SceneArchetype,
  localFrame: number,
  durationFrames: number
): { x: number; y: number; width: number } {
  if (archetype === 'RecruiterInbox') {
    return { x: 540, y: 1525, width: 310 };
  }
  if (archetype === 'WindingRoadmap') {
    const t = Math.min(1, Math.max(0, localFrame / Math.max(1, durationFrames)));
    let x = 215;
    let y = 540;
    if (t < 0.33) {
      const k = t / 0.33;
      const e = k * k * (3 - 2 * k);
      x = interpolate(e, [0, 1], [215, 825]);
      y = interpolate(e, [0, 1], [540, 825]);
    } else if (t < 0.66) {
      const k = (t - 0.33) / 0.33;
      const e = k * k * (3 - 2 * k);
      x = interpolate(e, [0, 1], [825, 210]);
      y = interpolate(e, [0, 1], [825, 1110]);
    } else {
      const k = (t - 0.66) / 0.34;
      const e = k * k * (3 - 2 * k);
      x = interpolate(e, [0, 1], [210, 825]);
      y = interpolate(e, [0, 1], [1110, 1405]);
    }
    return { x, y, width: 195 };
  }
  if (archetype === 'FlipDeck3D') {
    return { x: 885, y: 1645, width: 215 };
  }
  if (archetype === 'SkillRadarChart') {
    return { x: 205, y: 1665, width: 210 };
  }
  if (archetype === 'BeforeAfterWipe') {
    return { x: 895, y: 1685, width: 205 };
  }
  if (archetype === 'StatCounterHero') {
    return { x: 870, y: 1650, width: 215 };
  }
  if (archetype === 'ChatMythBuster') {
    return { x: 205, y: 1665, width: 215 };
  }
  if (archetype === 'TerminalCommand') {
    return { x: 875, y: 1650, width: 210 };
  }
  if (archetype === 'PodiumRanking') {
    return { x: 880, y: 1675, width: 205 };
  }
  if (archetype === 'ChecklistTicket') {
    return { x: 885, y: 1695, width: 195 };
  }
  return { x: 895, y: 1705, width: 195 };
}

export const SobiChoreographer: React.FC<{
  showMascot: boolean;
  amplitudes: number[];
  archetype: SceneArchetype;
  localFrame: number;
  sceneDurationFrames: number;
  isLastScene: boolean;
}> = ({ showMascot, amplitudes, archetype, localFrame, sceneDurationFrames, isLastScene }) => {
  const frame = useCurrentFrame();

  if (!showMascot || archetype === 'SobiStageOutro') return null;

  const { x, y, width } = getPlacementByArchetype(archetype, localFrame, sceneDurationFrames);
  const height = width * (500 / 600);

  const sceneFade =
    interpolate(localFrame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) *
    (isLastScene
      ? 1
      : interpolate(localFrame, [Math.max(8, sceneDurationFrames - 7), sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }));

  const getAmp = (idx: number) =>
    amplitudes[Math.min(Math.max(0, idx), Math.max(0, amplitudes.length - 1))] ?? 0;
  const smoothedAmp = (getAmp(frame - 1) + getAmp(frame) + getAmp(frame + 1)) / 3;

  const isHappyBlink = frame % 115 >= 108;
  let activePose: SobiPose = 'closed';
  if (smoothedAmp < 0.08) {
    activePose = isHappyBlink ? 'smile' : 'closed';
  } else if (smoothedAmp < 0.28) {
    activePose = 'small';
  } else if (smoothedAmp < 0.56) {
    activePose = 'medium';
  } else {
    activePose = 'wide';
  }

  const floatBob = Math.sin(frame * 0.12) * (archetype === 'RecruiterInbox' ? 8 : 5);
  const speakScale = 1 + smoothedAmp * 0.045;
  const speakTilt = Math.sin(frame * 0.28) * smoothedAmp * 3.5;

  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - height / 2 + floatBob,
        width,
        height,
        transform: `scale(${speakScale}) rotate(${speakTilt}deg)`,
        opacity: sceneFade,
        filter: 'drop-shadow(0 18px 28px rgba(37, 99, 235, 0.28))',
        pointerEvents: 'none',
        zIndex: 62,
      }}
    >
      {POSES.map((pose) => (
        <Img
          key={pose}
          src={staticFile(POSE_SRC[pose])}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            opacity: pose === activePose ? 1 : 0,
          }}
        />
      ))}
    </div>
  );
};
