import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { formattedDate } from './dates';

const SAMPLE = '2024-06-22T13:03:28+0000';

describe('formattedDate', () => {
  it('formats the full date pattern when not condensed', () => {
    const formatted = formattedDate(SAMPLE);
    expect(formatted).toBe(dayjs(SAMPLE).format('dddd, MMMM D, YYYY @ h:mm A'));
    // structural pin: "Weekday, Month D, YYYY @ h:mm AM/PM"
    expect(formatted).toMatch(/^\w+, \w+ \d{1,2}, \d{4} @ \d{1,2}:\d{2} (AM|PM)$/);
  });

  it('formats the condensed pattern when requested', () => {
    const formatted = formattedDate(SAMPLE, { condensed: true });
    expect(formatted).toBe(dayjs(SAMPLE).format('ddd, MMM D, YYYY'));
    // structural pin: "Wday, Mon D, YYYY"
    expect(formatted).toMatch(/^\w{3}, \w{3} \d{1,2}, \d{4}$/);
  });

  it('produces different output for the two modes', () => {
    expect(formattedDate(SAMPLE)).not.toBe(formattedDate(SAMPLE, { condensed: true }));
  });
});
