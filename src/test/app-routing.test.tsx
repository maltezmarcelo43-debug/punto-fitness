import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("redirects the retired recommendations page to catalog", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    queryClient.setQueryData(["storefront"], { source: "live", backendOk: true, products: [], categories: [], brands: [], channels: [], band: { enabled: true, durationSeconds: 30 }, pageSize: 8 });
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ["/recomendaciones"] }), context: { queryClient } });
    await router.load();
    expect(router.state.location.pathname).toBe("/catalogo");
  });
  it("redirects the old favorites page to account", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    queryClient.setQueryData(["storefront"], { source: "live", backendOk: true, products: [], categories: [], brands: [], channels: [], band: { enabled: true, durationSeconds: 30 }, pageSize: 8 });
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ["/favoritos"] }), context: { queryClient } });
    await router.load();
    expect(router.state.location.pathname).toBe("/cuenta");
  });
});
