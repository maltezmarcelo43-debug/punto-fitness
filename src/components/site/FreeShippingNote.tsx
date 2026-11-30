import { Link } from "@tanstack/react-router";

/** Underlined link to the page that explains who gets free shipping. */
export function FreeShippingNote({ label = "Aplican restricciones" }: { label?: string }) {
  return (
    <Link to="/envio-gratis" className="underline underline-offset-2 hover:text-primary">{label}</Link>
  );
}
