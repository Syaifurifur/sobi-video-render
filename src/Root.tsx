import React from 'react';
import { CalculateMetadataFunction, Composition } from 'remotion';
import { DynamicComposition } from './DynamicComposition';
import { DEFAULT_PROPS, RenderProps } from './types';

const calculateDynamicMetadata: CalculateMetadataFunction<RenderProps> = async ({ props }) => {
  return {
    fps: props.meta?.fps ?? 30,
    width: props.meta?.width ?? 1080,
    height: props.meta?.height ?? 1920,
    durationInFrames: Math.max(30, props.meta?.totalFrames ?? 120),
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="DynamicExplainer"
      component={DynamicComposition}
      durationInFrames={DEFAULT_PROPS.meta.totalFrames}
      fps={DEFAULT_PROPS.meta.fps}
      width={DEFAULT_PROPS.meta.width}
      height={DEFAULT_PROPS.meta.height}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateDynamicMetadata}
    />
  );
};
