import React, { useMemo } from 'react';
import type { ElementType } from '../../types/game';
import {
  type CreatureArchetypeId,
  getElementPalette,
} from '../../data/visualRegistry';

export interface PixelSpan {
  x: number;
  y: number;
  w: number;
  c: string;
}

/**
 * Run-length merges identical horizontal pixels into compact SVG <rect> spans.
 * Produces razor-sharp HD pixel art with minimal DOM nodes.
 */
export function matrixToSpans(rows: string[], palette: Record<string, string>): PixelSpan[] {
  const spans: PixelSpan[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = palette[ch];
      if (!color || ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      spans.push({ x, y, w, c: color });
      x += w;
    }
  }
  return spans;
}

export const PixelLayer: React.FC<{
  rows: string[];
  palette: Record<string, string>;
  className?: string;
}> = ({ rows, palette, className }) => {
  const spans = useMemo(() => matrixToSpans(rows, palette), [rows, palette]);
  return (
    <g className={className}>
      {spans.map((s, idx) => (
        <rect key={idx} x={s.x} y={s.y} width={s.w} height={1} fill={s.c} />
      ))}
    </g>
  );
};

export function buildCreaturePalette(
  archetypeId: CreatureArchetypeId,
  element: ElementType
): Record<string, string> {
  const el = getElementPalette(element);
  if (archetypeId === 'sprite_tribulation') {
    return {
      K: '#090612',
      M: '#3b2c5e',
      m: '#1c1330',
      L: '#6c5299',
      h: '#a48bd1',
      P: el.primary,
      p: el.bright,
      G: '#ffe88a',
      g: '#b08622',
      E: '#fff7cc',
      R: '#e05a5a',
      W: '#ffffff',
    };
  }
  if (archetypeId === 'sprite_rival') {
    return {
      K: '#0b0a0f',
      M: '#3b2c2d',
      m: '#1d1517',
      L: '#664945',
      h: '#8f6961',
      S: '#edcba8',
      s: '#bf906b',
      E: '#1a1116',
      G: '#e8c474',
      g: '#8f6b24',
      R: el.primary,
      W: '#dde7f0',
      P: el.primary,
      p: el.bright,
    };
  }
  if (archetypeId === 'sprite_demon') {
    return {
      K: '#08060c',
      M: '#331d36',
      m: '#170c1a',
      L: '#633561',
      h: '#944f8c',
      G: '#f2d99b',
      g: '#946e26',
      E: '#ff5252',
      R: '#bf2e3f',
      P: el.primary,
      p: el.bright,
      W: '#f7efe0',
    };
  }
  return {
    K: '#0a090e',
    M: el.primary,
    m: el.deep,
    L: el.bright,
    h: '#ffffff',
    P: el.primary,
    p: el.bright,
    d: el.shadow,
    G: '#f2d99b',
    g: '#9c7524',
    E: archetypeId === 'sprite_wolf' || archetypeId === 'sprite_fox' ? '#fff4a3' : '#ffe88a',
    R: '#e04f4f',
    W: '#f7f4ee',
  };
}
