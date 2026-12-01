import { useCurrency } from "@/lib/currency";
import { formatCordobas } from "@/lib/format";

/** Rediseño visual v2: price with a smaller currency symbol (C$ / US$) and a bold number. */
export function Price({ value }: { value: number }) {
  useCurrency();
  const text = formatCordobas(value);
  const space = text.indexOf(" ");
  if (space < 0) return <>{text}</>;
  return (
    <>
      <span className="pf-v2-cur">{text.slice(0, space)}</span>
      {text.slice(space + 1)}
    </>
  );
}
