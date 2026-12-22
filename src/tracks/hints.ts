import type { Placed } from '../gen/generate';

/** The controls, taught along a first track where each is first needed. Null when the track's pieces give no place for one of them. */
export function controlHints(pieces: Placed[]): { row: number; text: string }[] | null {
  const green = pieces.find(p => p.name === 'green' || p.name === 'fork'), fork = pieces.find(p => p.name === 'fork'), gap = pieces.find(p => p.name === 'gap');
  if (!green || !fork || !gap || gap.row < green.row) return null; // speed is taught before the jump that needs it
  return [
    { row: 3, text: 'Hold ↑ to speed up' },
    { row: 12, text: '← → to steer' },
    { row: green.core, text: 'Stay on green to keep accelerating' },
    { row: fork.core + Math.max(0, fork.greens - 25), text: 'This green ends in a hole: steer off it, or jump with Space' },
    { row: gap.row, text: 'Space to jump the gap' },
  ].sort((a, b) => a.row - b.row);
}
