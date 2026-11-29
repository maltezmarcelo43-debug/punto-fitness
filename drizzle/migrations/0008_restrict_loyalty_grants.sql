revoke all on public.loyalty_accounts, public.loyalty_ledger from public, anon, authenticated;
grant select on public.loyalty_accounts, public.loyalty_ledger to authenticated;
grant all on public.loyalty_accounts, public.loyalty_ledger to service_role;