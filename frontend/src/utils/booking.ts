export const INCLUDED_GUESTS = 3;
export const EXTRA_GUEST_FEE = 150;

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parse = (s: string) => new Date(`${s}T00:00:00`);

export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const nightsBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / 86400000);

export const stayPrice = (price: number, nights: number, guests: number) => {
  const extra = Math.max(0, guests - INCLUDED_GUESTS);
  return (price + extra * EXTRA_GUEST_FEE) * nights;
};

export const km = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180;
  const h = Math.sin((c - a) * r / 2) ** 2 +
    Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};