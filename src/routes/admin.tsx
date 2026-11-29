import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AdminAuth } from "@/components/admin/AdminAuth";
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { ProductsPanel } from "@/components/admin/ProductsPanel";
import { BrandsPanel } from "@/components/admin/BrandsPanel";
import { CategoriesPanel } from "@/components/admin/CategoriesPanel";
import { ChannelsPanel, SettingsPanel } from "@/components/admin/ChannelsSettingsPanel";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administración · Punto Fitness" },
      { name: "description", content: "Panel de administración de Punto Fitness." },
      { property: "og:title", content: "Administración · Punto Fitness" },
      { property: "og:description", content: "Panel de administración." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const TABS = [
  ["pedidos", "Pedidos", OrdersPanel],
  ["productos", "Productos", ProductsPanel],
  ["marcas", "Marcas", BrandsPanel],
  ["categorias", "Categorías", CategoriesPanel],
  ["canales", "Canales", ChannelsPanel],
  ["ajustes", "Ajustes", SettingsPanel],
] as const;

function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <h1 className="mb-6 text-2xl font-extrabold">Administración</h1>
      <AdminAuth>
        {(signOut) => (
          <Tabs defaultValue="pedidos">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <TabsList className="h-auto flex-wrap bg-card">
                {TABS.map(([v, l]) => <TabsTrigger key={v} value={v} className="min-h-10">{l}</TabsTrigger>)}
              </TabsList>
              <Button variant="outline" size="sm" onClick={signOut}>Cerrar sesión</Button>
            </div>
            {TABS.map(([v, , C]) => <TabsContent key={v} value={v}><C /></TabsContent>)}
          </Tabs>
        )}
      </AdminAuth>
    </div>
  );
}
