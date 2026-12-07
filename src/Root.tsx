import React from 'react';
import {Composition} from 'remotion';
import {Reloj} from './Reloj';
import {FPS, TOTAL_SEG} from './guion';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Reloj"
    component={Reloj}
    durationInFrames={Math.round(TOTAL_SEG * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
