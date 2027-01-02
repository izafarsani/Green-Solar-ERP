export function formatDocNumber(prefix: string, nextSeq: number): string {
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}
