import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DURACION_PASO, PASOS, TOTAL_SEG, TRANSICION, pasoEn} from './guion';
import {Armado, Camara, dibujo} from './modelo';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// Giro por el camino corto: de 160° a -8° no da la vuelta entera.
const lerpAngulo = (a: number, b: number, p: number) => {
  const d = (((b - a) % 360) + 540) % 360 - 180;
  return a + d * p;
};

const armar = (a: Armado, b: Armado, p: number): Armado => ({
  dial: lerp(a.dial, b.dial, p),
  front: lerp(a.front, b.front, p),
  pend: lerp(a.pend, b.pend, p),
  train: lerp(a.train, b.train, p),
});

export const Reloj: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const i = pasoEn(t);
  const local = t - i * DURACION_PASO;
  const p = easeInOutCubic(clamp01(local / TRANSICION));
  const desde = i === 0 ? PASOS[0] : PASOS[i - 1];
  const hasta = PASOS[i];

  // La cámara nunca se queda quieta: una deriva de 0,05° con periodo del video.
  const deriva = 0.05 * Math.sin(2 * Math.PI * t / TOTAL_SEG);
  const cam: Camara = {
    az: (lerpAngulo(desde.cam.az, hasta.cam.az, p) + deriva) * Math.PI / 180,
    el: lerp(desde.cam.el, hasta.cam.el, p) * Math.PI / 180 + 0.03 * Math.sin(Math.PI * t / (TOTAL_SEG / 2)),
    z: lerp(desde.cam.z, hasta.cam.z, p),
    c: [
      lerp(desde.cam.c[0], hasta.cam.c[0], p),
      lerp(desde.cam.c[1], hasta.cam.c[1], p),
      lerp(desde.cam.c[2], hasta.cam.c[2], p),
    ],
  };

  // Rueda de escape: medio diente (6°) por tic, un tic por segundo.
  const n = Math.floor(t);
  const f = t - n;
  const esc = n < 1 ? 0 : 6 * (n - 1 + (1 - Math.pow(1 - Math.min(1, f / 0.18), 3)));
  const pendulo = Math.sin(Math.PI * t);

  const cuerpo = dibujo(cam, armar(desde.ex, hasta.ex, p), hasta.hl, esc, pendulo);

  const aparece = clamp01(local / 0.45);
  const segundos = Math.floor(t);
  const mm = String(Math.floor(segundos / 60) % 100).padStart(2, '0');
  const ss = String(segundos % 60).padStart(2, '0');
  const progreso = ((t % TOTAL_SEG) / TOTAL_SEG) * 100;

  return (
    <AbsoluteFill style={{backgroundColor: '#0b0d12', fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'}}>
      <AbsoluteFill style={{background: 'radial-gradient(120% 80% at 50% 40%, #1c212c 0%, #0d1016 70%)'}} />

      <div style={{position: 'absolute', top: 84, left: 64, right: 64, display: 'flex', justifyContent: 'space-between', fontSize: 30, color: '#9aa0ab', fontVariantNumeric: 'tabular-nums'}}>
        <span>Fig. 1 · Reloj de péndulo</span>
        <span>{`Tic ${Math.floor(t)} · ${mm}:${ss}`}</span>
      </div>
      <div style={{position: 'absolute', top: 150, left: 64, right: 64, height: 6, background: '#262b36', borderRadius: 4, overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${progreso}%`, background: '#e8b84a'}} />
      </div>

      <svg viewBox="0 0 640 480" style={{position: 'absolute', top: 300, left: 0, width: 1080, height: 810}}>
        <g
          stroke="#07080a"
          strokeOpacity={0.5}
          strokeWidth={0.6}
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{__html: cuerpo}}
        />
      </svg>

      <div style={{position: 'absolute', top: 1180, left: 72, right: 72, opacity: aparece, transform: `translateY(${(1 - aparece) * 24}px)`}}>
        <div style={{fontSize: 56, fontWeight: 700, color: '#e8b84a', marginBottom: 22}}>{hasta.titulo}</div>
        <div style={{fontSize: 40, lineHeight: 1.45, color: '#f2efe6'}}>{hasta.texto}</div>
      </div>

      <div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', gap: 14, justifyContent: 'center'}}>
        {PASOS.map((_, k) => (
          <div key={k} style={{width: 66, height: 8, borderRadius: 4, background: k === i ? '#e8b84a' : '#3a4050'}} />
        ))}
      </div>

      <div style={{position: 'absolute', bottom: 74, left: 72, right: 72, fontSize: 24, lineHeight: 1.4, color: '#6f7685'}}>
        Modelo simplificado para entender el mecanismo: proporciones aproximadas, no un plano de fabricación.
      </div>
    </AbsoluteFill>
  );
};
