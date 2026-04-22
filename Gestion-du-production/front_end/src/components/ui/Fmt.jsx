export const fmt = {
  date: (d) => d ? new Date(d).toLocaleDateString("fr-FR") : "—",
  num:  (n) => n !== undefined && n !== null ? Number(n).toLocaleString("fr-FR") : "—",
  pct:  (n) => n !== undefined ? `${n}%` : "—",
  euro: (n) => n !== undefined ? `${Number(n).toLocaleString("fr-FR")} €` : "—",
};