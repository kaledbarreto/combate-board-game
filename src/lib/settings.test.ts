import { expect, it } from 'vitest';
import { parseSettings } from './settings';

it('usa o padrão para ajustes ausentes, corrompidos ou inválidos', () => {
  const defaults = { sound: true, volume: 100, effects: true };
  for (const raw of [null, '', '{', 'null', '3', '{"volume":"alto","sound":1}']) {
    expect(parseSettings(raw)).toEqual(defaults);
  }
  expect(parseSettings('{"sound":false,"volume":30}')).toEqual({ sound: false, volume: 30, effects: true });
  expect(parseSettings('{"volume":900}').volume).toBe(100);
});
