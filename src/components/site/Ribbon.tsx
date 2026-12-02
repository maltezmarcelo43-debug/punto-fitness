/** Rediseño visual v2: compact pill badge whose color depends on the label. */
function tone(label: string): string {
  const t = label.toLowerCase();
  if (t.startsWith("-") || t.includes("%") || t.includes("oferta")) return "sale";
  if (t.includes("nuevo")) return "new";
  if (t.includes("vendido")) return "best";
  if (t.includes("ltimas")) return "last";
  if (t.includes("sin ") || t.includes("cero") || t.includes("vegan")) return "health";
  return "default";
}

export function Ribbon({ label, className = "" }: { label: string; className?: string }) {
  return <span className={`pf-v2-ribbon ${className}`} data-tone={tone(label)}>{label}</span>;
}
