// Calls a database function that is not yet in the generated Supabase types
// (for example right after a migration is written but before types are regenerated).
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export function untypedRpc(client: unknown, fn: string, args: Record<string, unknown>) {
  return (client as RpcClient).rpc(fn, args);
}

type Result = PromiseLike<{ data: unknown; error: { message: string } | null }>;
export type UntypedBuilder = Result & {
  select: (columns?: string) => UntypedBuilder;
  order: (column: string, options?: { ascending: boolean }) => UntypedBuilder;
  insert: (values: Record<string, unknown>) => UntypedBuilder;
  update: (values: Record<string, unknown>) => UntypedBuilder;
  eq: (column: string, value: unknown) => UntypedBuilder;
};

/** Same idea as untypedRpc, for a table that is not in the generated types yet. */
export function untypedFrom(client: unknown, table: string): UntypedBuilder {
  return (client as { from: (t: string) => UntypedBuilder }).from(table);
}
