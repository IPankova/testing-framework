export function futureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

export function randomString(prefix = 'test', length = 6): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 2 + length)}`;
}
