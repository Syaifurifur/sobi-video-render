import React from 'react';
import { AbsoluteFill, Audio, Sequence, useCurrentFrame } from 'remotion';
import { TransitionBackdrop } from './components/Backdrops';
import {
  ChatMythBuster,
  ChecklistTicket,
  PodiumRanking,
  StatCounterHero,
  TerminalCommand,
} from './components/ExtraScenes';
import { KineticCaption } from './components/KineticCaption';
import {
  BeforeAfterWipe,
  BentoGrid,
  FlipDeck3D,
  RecruiterInbox,
  SkillRadarChart,
  SobiStageOutro,
  WindingRoadmap,
} from './components/ModularScenes';
import { SobiChoreographer } from './components/SobiChoreographer';
import { RenderProps } from './types';

export const DynamicComposition: React.FC<RenderProps> = ({
  meta,
  audioUrl,
  showMascot,
  amplitudes,
  scenes,
}) => {
  const frame = useCurrentFrame();

  let activeIndex = scenes.findIndex((s) => frame >= s.startFrame && frame < s.endFrame);
  if (activeIndex < 0) activeIndex = Math.max(0, scenes.length - 1);
  const activeScene = scenes[activeIndex];
  const prevScene = activeIndex > 0 ? scenes[activeIndex - 1] : undefined;
  const framesIntoScene = activeScene ? Math.max(0, frame - activeScene.startFrame) : 0;

  return (
    <AbsoluteFill>
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {activeScene && (
        <TransitionBackdrop
          prevId={prevScene?.backdrop}
          activeId={activeScene.backdrop}
          themeId={meta.theme}
          framesIntoScene={framesIntoScene}
          fadeFrames={10}
        />
      )}

      {scenes.map((scene) => {
        const commonProps = {
          durationFrames: scene.durationFrames,
          brand: meta.brand,
          campusName: meta.campusName,
          theme: meta.theme,
          showMascot,
          data: scene.data,
        };

        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames} layout="none">
            {scene.archetype === 'RecruiterInbox' && <RecruiterInbox {...commonProps} />}
            {scene.archetype === 'WindingRoadmap' && <WindingRoadmap {...commonProps} />}
            {scene.archetype === 'FlipDeck3D' && <FlipDeck3D {...commonProps} />}
            {scene.archetype === 'SkillRadarChart' && <SkillRadarChart {...commonProps} />}
            {scene.archetype === 'BeforeAfterWipe' && <BeforeAfterWipe {...commonProps} />}
            {scene.archetype === 'BentoGrid' && <BentoGrid {...commonProps} />}
            {scene.archetype === 'SobiStageOutro' && <SobiStageOutro {...commonProps} />}
            {scene.archetype === 'StatCounterHero' && <StatCounterHero {...commonProps} />}
            {scene.archetype === 'ChatMythBuster' && <ChatMythBuster {...commonProps} />}
            {scene.archetype === 'TerminalCommand' && <TerminalCommand {...commonProps} />}
            {scene.archetype === 'PodiumRanking' && <PodiumRanking {...commonProps} />}
            {scene.archetype === 'ChecklistTicket' && <ChecklistTicket {...commonProps} />}

            <KineticCaption words={scene.captionWords} backdrop={scene.backdrop} theme={meta.theme} />
          </Sequence>
        );
      })}

      {activeScene && (
        <SobiChoreographer
          showMascot={showMascot}
          amplitudes={amplitudes}
          archetype={activeScene.archetype}
          localFrame={framesIntoScene}
          sceneDurationFrames={activeScene.durationFrames}
          isLastScene={activeIndex === scenes.length - 1}
        />
      )}
    </AbsoluteFill>
  );
};
