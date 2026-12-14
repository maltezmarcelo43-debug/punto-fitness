import { beforeEach, describe, expect, it, vi } from "vitest";
import { mediaUrl } from "@/lib/media";

const state = vi.hoisted(() => ({
  rows: {} as Record<string, Record<string, unknown>[]>,
  bundleError: false,
  download: vi.fn(),
  queried: [] as string[],
}));

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/storefront.server", () => ({
  publicClient: () => ({
    from: (table: string) => {
      state.queried.push(table);
      const filters: [string, unknown][] = [];
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => {
          filters.push([column, value]);
          return query;
        },
        in: () => query,
        limit: () => query,
        then: (resolve: (result: unknown) => unknown) =>
          Promise.resolve({
            data: (state.rows[table] ?? []).filter((row) =>
              filters.every(([key, value]) => row[key] === value),
            ),
            error: table === "bundles" && state.bundleError ? { message: "Read failed" } : null,
          }).then(resolve),
      };
      return query;
    },
  }),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { storage: { from: () => ({ download: state.download }) } },
}));

import { Route } from "@/routes/api/public/media";
const get = (
  Route as unknown as {
    server: { handlers: { GET: (args: { request: Request }) => Promise<Response> } };
  }
).server.handlers.GET;
const path = "home/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.webp";
const request = () => get({ request: new Request(`https://tienda.test${mediaUrl(path)}`) });

beforeEach(() => {
  state.rows = {};
  state.bundleError = false;
  state.queried = [];
  state.download.mockReset();
  state.download.mockResolvedValue({
    data: {
      size: 12,
      arrayBuffer: async () => new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]).buffer,
    },
    error: null,
  });
});

describe("public combo images", () => {
  it("serves an active combo image from private storage to an anonymous request", async () => {
    state.rows.bundles = [{ active: true, image_url: mediaUrl(path) }];
    const response = await request();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(state.download).toHaveBeenCalledWith(path);
  });

  it.each([
    [],
    [{ active: false, image_url: mediaUrl(path) }],
    [{ active: true, image_url: mediaUrl(path.replace("22222222-", "33333333-")) }],
    [{ active: true, image_url: null }],
  ])("keeps inactive, unrelated and detached uploads private: %j", async (...rows) => {
    state.rows.bundles = rows.flat() as Record<string, unknown>[];
    expect((await request()).status).toBe(404);
    expect(state.download).not.toHaveBeenCalled();
  });

  it("does not download when combo authorization fails", async () => {
    state.bundleError = true;
    expect((await request()).status).toBe(503);
    expect(state.download).not.toHaveBeenCalled();
  });

  it("serves existing product photos without depending on the combo table", async () => {
    state.rows.products = [{ published: true, image_url: mediaUrl(path), gallery: [] }];
    state.bundleError = true;
    expect((await request()).status).toBe(200);
    expect(state.queried).not.toContain("bundles");
  });
});
