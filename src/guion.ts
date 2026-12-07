// Guion del short: siete pasos, cinco segundos cada uno.
// El título va arriba, la figura en medio y esta explicación abajo.

export type Camara = {az: number; el: number; z: number; c: [number, number, number]};
export type Armado = {dial: number; front: number; pend: number; train: number};

export type Paso = {
  titulo: string;
  texto: string;
  cam: Camara;
  ex: Armado;
  hl: 'dial' | 'train' | 'pend' | 'esc' | null;
};

export const FPS = 30;
export const DURACION_PASO = 5;
export const TRANSICION = 1.3;

export const PASOS: Paso[] = [
  {
    titulo: 'El péndulo marca el ritmo',
    texto: 'Pero el tic lo da una rueda de 30 dientes que casi nadie ve. Abrimos el reloj para encontrarla.',
    cam: {az: -20, el: 24, z: 1, c: [0, 30, -20]},
    ex: {dial: 0, front: 0, pend: 0, train: 0},
    hl: null,
  },
  {
    titulo: 'Quitamos la esfera',
    texto: 'Las manecillas van montadas sobre un eje que atraviesa el reloj. Sin esfera se ven el eje y la placa.',
    cam: {az: -35, el: 28, z: 0.9, c: [0, 40, -10]},
    ex: {dial: 1, front: 0, pend: 0, train: 0},
    hl: 'dial',
  },
  {
    titulo: 'Quitamos la placa de adelante',
    texto: 'Aquí está el tren de engranajes: seis ruedas en tres niveles, cada una con su número de dientes.',
    cam: {az: 28, el: 34, z: 0.8, c: [0, 50, -10]},
    ex: {dial: 1, front: 1, pend: 0, train: 0},
    hl: 'train',
  },
  {
    titulo: 'Ahora, por detrás',
    texto: 'El péndulo se conecta al ancla por una horquilla, y el ancla empuja la rueda de escape en cada balanceo. Un péndulo de un metro tarda unos 2 segundos en ir y volver.',
    cam: {az: 160, el: 22, z: 0.8, c: [0, -40, -60]},
    ex: {dial: 1, front: 1, pend: 1, train: 0},
    hl: 'pend',
  },
  {
    titulo: 'La rueda que hace el tic',
    texto: 'La rueda de escape tiene 30 dientes. El ancla la sujeta y la suelta en cada balanceo: medio diente por tic.',
    cam: {az: -8, el: 30, z: 1.7, c: [-40, 20, 20]},
    ex: {dial: 1, front: 1, pend: 0, train: 0},
    hl: 'esc',
  },
  {
    titulo: 'La cadena de reducción',
    texto: 'De la rueda de escape a la manecilla de minutos: 30 con 60, 10 con 60 y 12 con 60. Eso da 60 a 1.',
    cam: {az: 45, el: 40, z: 0.85, c: [0, 25, 0]},
    ex: {dial: 1, front: 1, pend: 0, train: 1},
    hl: 'train',
  },
  {
    titulo: 'Cerramos',
    texto: 'Cada minuto son 60 tics y una vuelta de la rueda de escape. Próxima pregunta: ¿por qué este reloj se adelanta cuando hace frío?',
    cam: {az: -20, el: 24, z: 1, c: [0, 30, -20]},
    ex: {dial: 0, front: 0, pend: 0, train: 0},
    hl: null,
  },
];

export const TOTAL_SEG = PASOS.length * DURACION_PASO;

export const pasoEn = (t: number) =>
  Math.max(0, Math.min(PASOS.length - 1, Math.floor(t / DURACION_PASO)));
