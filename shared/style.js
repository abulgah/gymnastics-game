// Only cosmetic preferences live here. Career stars and skill stats are separate.
export const colors = {
  skin: '#c98f6d', hair: '#2a170d', eye: '#5a3a1e', tie: '#c22a5e',
  bag: '#243465', warmup: '#26689a', practice: '#157766', main: '#16255e', trim: '#d8dcf0', legs: '#10131f'
};
export const options = {
  wrist: ['Bare', 'Wraps'], training: ['Match', 'Practice kit'], hairdo: ['Bun', 'Braid', 'Ponytail'], accessory: ['Tie', 'Bow'],
  face: ['Classic', 'Soft', 'Defined'], finish: ['Salute', 'Victory', 'Flourish'],
  pattern: ['Sweep', 'Chevron', 'Aurora', 'Solid'], crystals: ['Light', 'Off', 'Bright'],
  emblem: ['None', 'Star', 'Diamond']
};
export function profile(raw = {}) {
  const p = { nickname: typeof raw?.nickname === 'string' ? Array.from(raw.nickname.trim().replace(/[\x00-\x1f]/g, '')).slice(0,16).join('') : '' };
  for (const [key, fallback] of Object.entries(colors))
    p[key] = typeof raw?.[key] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[key]) ? raw[key] : fallback;
  for (const [key, choices] of Object.entries(options))
    p[key] = choices.includes(raw?.[key]) ? raw[key] : choices[0];
  return p;
}
export function outfit(p, preset) {
  if (!preset) return p;
  const result = { ...p, pattern: 'Sweep', crystals: 'Light', emblem: 'None' };
  for (const k of ['main','trim','legs']) result[k] = preset[k] ?? colors[k];
  return result;
}
