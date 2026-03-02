export function toClickhouseDate(date: Date | undefined | null): string {
  const d = date ?? new Date();
  return d.toISOString().replace('T', ' ').replace('Z', '').split('.')[0];
}