/** Precio en formato español: 1.250,50 € */
export function euros(n: number | string | null | undefined): string {
  const v = Number(n) || 0;
  const [ent, dec] = Math.abs(v).toFixed(2).split(".");
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${v < 0 ? "-" : ""}${miles},${dec} €`;
}
