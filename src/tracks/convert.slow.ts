// A tool, not a test: makes drawn tracks playable (see playable.ts) and has the game's judge try each one.
//   TRACKS_IN=<folder of track files> npm run test:tracks -- convert
// writes <folder>/playable/<same names> and <folder>/playable/report.txt. STRETCH=<n> changes the rows per drawn row.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parseTrackFile, trackFileOf } from '../online/trackFile';
import { judgeTrack } from './judge';
import { playable, PLAYABLE } from './playable';

const DIR = process.env.TRACKS_IN ?? '';
test.skipIf(!DIR)('convert a folder of drawn tracks', () => {
  const o = { ...PLAYABLE, stretch: Number(process.env.STRETCH ?? PLAYABLE.stretch) }, report: string[] = [];
  mkdirSync(`${DIR}/playable`, { recursive: true });
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.json')).sort()) {
    const file = parseTrackFile(readFileSync(`${DIR}/${f}`, 'utf8'));
    if ('errors' in file) { report.push(`${f}: not a track file: ${file.errors[0]}`); continue; }
    const p = playable(file.rows, o), v = judgeTrack(p.rows);
    writeFileSync(`${DIR}/playable/${f}`, trackFileOf(p.rows, [`Made playable from ${f}: ${o.stretch} rows per drawn row, ${p.bridges} crossings added, ${p.filled} tiles filled.`]));
    report.push(`${f}: ${file.rows.length} -> ${p.rows.length} rows, ${p.bridges} crossings, ${p.filled} tiles filled. `
      + (v.ok ? `ACCEPTED ${['EASY', 'MEDIUM', 'HARD'][v.band]}, about ${v.predicted} s, ${v.seconds} s on the clock` : `REFUSED: ${v.reasons[0]}`));
  }
  writeFileSync(`${DIR}/playable/report.txt`, report.join('\n') + '\n');
});
