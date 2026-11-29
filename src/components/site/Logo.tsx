import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo-punto-fitness-320.webp.asset.json";
import { cn } from "@/lib/utils";

export function LogoImage({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <img
      src={logo.url}
      alt="Punto Fitness"
      width={320}
      height={320}
      className={cn("aspect-square rounded-full object-contain", className)}
      {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      decoding="async"
    />
  );
}

export function LogoLink({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex shrink-0 items-center rounded-full", className)} aria-label="Punto Fitness, inicio">
      <LogoImage className="h-11 w-11 md:h-12 md:w-12" priority />
    </Link>
  );
}
