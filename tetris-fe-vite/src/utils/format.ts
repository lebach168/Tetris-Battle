/** Minutes and seconds, such as 1:05. */
export function formatClock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** Day and time in the reader's time zone, such as "22 Dec, 21:41". */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
