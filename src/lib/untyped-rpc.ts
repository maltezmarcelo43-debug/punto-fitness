// Calls a database function that is not yet in the generated Supabase types
// (for example right after a migration is written but before types are regenerated).
type RpcClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
};

export function untypedRpc(client: unknown, fn: string, args: Record<string, unknown>) {
  return (client as RpcClient).rpc(fn, args);
}

type Result = PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
export type UntypedBuilder = Result & {
  select: (columns?: string) => UntypedBuilder;
  order: (column: string, options?: { ascending: boolean }) => UntypedBuilder;
  insert: (values: Record<string, unknown> | Record<string, unknown>[]) => UntypedBuilder;
  update: (values: Record<string, unknown>) => UntypedBuilder;
  delete: () => UntypedBuilder;
  eq: (column: string, value: unknown) => UntypedBuilder;
  not: (column: string, operator: string, value: unknown) => UntypedBuilder;
  limit: (count: number) => UntypedBuilder;
};

/** True when the error means "this database function does not exist (yet)". */
export function isMissingFunction(error: { message: string; code?: string } | null): boolean {
  return !!error && (error.code === "PGRST202" || error.code === "42883" || /could not find the function/i.test(error.message));
}

/** Same idea as untypedRpc, for a table that is not in the generated types yet. */
export function untypedFrom(client: unknown, table: string): UntypedBuilder {
  return (client as { from: (t: string) => UntypedBuilder }).from(table);
}
