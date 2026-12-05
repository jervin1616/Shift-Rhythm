import { contrast, dark, kindsDark, kindsLight, light } from '../palette';

const AA = 4.5;

describe.each([
  ['light', light, kindsLight],
  ['dark', dark, kindsDark],
] as const)('%s palette contrast (WCAG AA 4.5:1)', (_name, p, kinds) => {
  test.each([
    ['text on page', p.text, p.bg],
    ['text on card', p.text, p.surface],
    ['text on inset', p.text, p.surface2],
    ['muted on page', p.muted, p.bg],
    ['muted on card', p.muted, p.surface],
    ['muted on inset', p.muted, p.surface2],
    ['button text on primary', p.onPrimary, p.primary],
    ['primary link on card', p.primary, p.surface],
    ['primary on tab bar', p.primary, p.tabBar],
    ['muted on tab bar', p.muted, p.tabBar],
    ['hero text', p.heroText, p.hero],
    ['hero muted text', p.heroMuted, p.hero],
    ['danger on card', p.danger, p.surface],
    ['success on card', p.success, p.surface],
  ])('%s', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  test('every timeline kind color is readable', () => {
    for (const [kind, k] of Object.entries(kinds)) {
      expect({ kind, ok: contrast(k.fg, k.bg) >= AA }).toEqual({ kind, ok: true });
    }
  });
});

test('dark page is truly dark and not pure white text', () => {
  expect(contrast(dark.bg, '#000000')).toBeLessThan(1.2);
  expect(dark.text).not.toBe('#FFFFFF');
});
