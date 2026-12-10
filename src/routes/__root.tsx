import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import redesignCss from "../styles-v1.css?url";
import redesignV2Css from "../styles-v2.css?url";
import redesignV3Css from "../styles-v3.css?url";
import { Toaster } from "@/components/ui/sonner";
import { WhatsAppSoonGuard } from "@/components/site/WhatsAppSoonGuard";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CartDrawer } from "@/components/site/CartDrawer";
import { MobileNavigation } from "@/components/site/MobileNavigation";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { PageFade } from "@/components/site/PageFade";
import { BackToTop } from "@/components/site/BackToTop";
import { mobileNavigationVisible } from "@/lib/mobile-navigation";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { loadStoredCurrency } from "@/lib/currency";
import { CustomerAuthProvider } from "@/lib/customer-auth";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { META_PIXEL_SCRIPT } from "@/lib/meta-pixel";
import { MetaPixelPageView } from "@/components/site/MetaPixelPageView";

// Rediseño visual v3: illustrated 404 with a search box.
function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md text-center">
        <svg viewBox="0 0 200 120" className="mx-auto h-32 w-auto" aria-hidden="true">
          <circle cx="100" cy="60" r="52" fill="var(--color-primary-soft)" />
          <text x="100" y="78" textAnchor="middle" fontSize="52" fontWeight="800" fontStyle="italic" fill="var(--color-primary)" fontFamily="Montserrat, sans-serif">404</text>
          <path d="M30 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="var(--color-highlight)" />
          <path d="M168 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--color-highlight)" />
          <circle cx="172" cy="26" r="4" fill="var(--color-highlight)" />
        </svg>
        <h1 className="mt-4 text-2xl font-extrabold text-foreground">Esta página no existe</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Puede que el enlace esté roto o que la página se haya movido. Busca lo que necesitas:
        </p>
        <form action="/catalogo" method="get" role="search" className="mt-5 flex gap-2">
          <label htmlFor="notfound-search" className="sr-only">Buscar productos</label>
          <input id="notfound-search" name="q" type="search" maxLength={80} placeholder="Proteína, creatina…" className="h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-hidden" />
          <button type="submit" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Buscar</button>
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link to="/" className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold hover:border-primary">Ir al inicio</Link>
          <Link to="/catalogo" className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold hover:border-primary">Ver catálogo</Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          No se pudo cargar la página
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo salió mal. Intenta de nuevo o vuelve al inicio.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Reintentar
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ir al inicio
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Punto Fitness · Suplementos en Nicaragua" },
      { name: "description", content: "Tienda de suplementos deportivos en Nicaragua. Arma tu pedido y coordinamos la entrega." },
      { property: "og:title", content: "Punto Fitness · Suplementos en Nicaragua" },
      { property: "og:description", content: "Tienda de suplementos deportivos en Nicaragua. Arma tu pedido y coordinamos la entrega." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#ffffff" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "stylesheet", href: redesignCss },
      { rel: "stylesheet", href: redesignV2Css },
      { rel: "stylesheet", href: redesignV3Css },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: META_PIXEL_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useLocation({ select: (location) => location.pathname });
  const showMobileNavigation = mobileNavigationVisible(pathname);
  useEffect(() => { loadStoredCurrency(); }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <CustomerAuthProvider>
      <CartProvider>
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
          Saltar al contenido
        </a>
        <div className={`${showMobileNavigation ? "pf-site-shell " : "min-h-dvh "}flex flex-col`}>
          <Header />
          <main id="contenido" className={showMobileNavigation ? undefined : "flex-1"}>
            {/* Required: nested routes render here. */}
            <Outlet />
          </main>
          <Footer />
        </div>
        <CartDrawer />
        {showMobileNavigation && <MobileNavigation />}
        <WhatsAppFloat />
        <PageFade />
        <BackToTop />
        <Toaster position="bottom-center" />
        <WhatsAppSoonGuard />
        <MetaPixelPageView />
      </CartProvider>
      </CustomerAuthProvider>
    </QueryClientProvider>
  );
}
