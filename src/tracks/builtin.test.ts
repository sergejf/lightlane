import { BUILTINS } from './builtin';
import { SPECS } from './generated';

test('the 13 built-in race tracks: the twelve in order, four per band, then Endurance in the hard band', () => {
  expect(BUILTINS.map(b => b.def.name)).toEqual([...SPECS.map(s => s.name), 'Endurance']);
  expect(BUILTINS.map(b => b.band)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  expect(BUILTINS.every(b => b.tune === b.band && b.expertTicks > 0)).toBe(true);
});
