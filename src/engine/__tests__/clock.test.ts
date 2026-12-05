import { addClockMinutes, formatClock12, formatDuration } from '../clock';

test('adds minutes and wraps past midnight', () => {
  expect(addClockMinutes('23:00', 90)).toBe('00:30');
  expect(addClockMinutes('00:15', -30)).toBe('23:45');
});
test('formats 12-hour clock text', () => {
  expect(formatClock12('23:05')).toBe('11:05 PM');
  expect(formatClock12('00:00')).toBe('12:00 AM');
  expect(formatClock12('12:30')).toBe('12:30 PM');
  expect(formatClock12('07:00')).toBe('7:00 AM');
});
test('formats durations', () => {
  expect(formatDuration(480)).toBe('8 h');
  expect(formatDuration(450)).toBe('7 h 30 min');
  expect(formatDuration(45)).toBe('45 min');
});
