export function formatPKR(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString("en-US");
  return amount < 0 ? `-PKR ${formatted}` : `PKR ${formatted}`;
}

export function formatShortPKR(amount: number): string {
  if (amount >= 1_000_000) return `PKR ${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `PKR ${(amount / 1_000).toFixed(0)}k`;
  return `PKR ${amount}`;
}
