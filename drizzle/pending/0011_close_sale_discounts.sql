-- PENDING / NOT APPLIED. Requires 0009_discount_codes.sql and 0010_bundles.sql first.
-- Same admin_close_sale as 0007, with ONE change: loyalty points are earned on the money the customer
-- actually pays (subtotal - points discount - discount code - combo discount).
-- Without this, customers would also earn points on the part of the price a code or combo removed.
-- Permissions are unchanged (create or replace keeps the existing grants).

create or replace function public.admin_close_sale(_order_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_o record; v_acc record; v_paid numeric(12,2); v_total numeric(12,2); v_earn int; v_carry numeric(12,2);
begin
  if not public.has_role(v_uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  select * into v_o from public.orders where id = _order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if v_o.closed_at is not null then
    return jsonb_build_object('already_closed', true, 'points_earned', v_o.points_earned, 'linked', v_o.user_id is not null);
  end if;
  if v_o.cancelled_at is not null or v_o.status = 'cancelado' then raise exception 'ORDER_CANCELLED'; end if;
  v_paid := greatest(v_o.subtotal - v_o.points_discount - v_o.code_discount - v_o.bundle_discount, 0);
  perform set_config('pf.loyalty', 'on', true);
  if v_o.user_id is not null then
    insert into public.loyalty_accounts (user_id) values (v_o.user_id) on conflict do nothing;
    select * into v_acc from public.loyalty_accounts where user_id = v_o.user_id for update;
    if v_o.points_redeemed > 0 then
      update public.loyalty_accounts set reserved = reserved - v_o.points_redeemed where user_id = v_o.user_id;
      insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, actor)
        values (v_o.user_id, v_o.id, 'redeem', v_o.points_redeemed, v_o.points_discount, v_uid);
    end if;
    v_total := v_acc.carry + v_paid;
    v_earn := floor(v_total / 200)::int;
    v_carry := v_total - v_earn * 200;
    update public.loyalty_accounts set balance = balance + v_earn, lifetime_earned = lifetime_earned + v_earn, carry = v_carry, updated_at = now()
      where user_id = v_o.user_id;
    insert into public.loyalty_ledger (user_id, order_id, kind, points, amount, carry_after, actor)
      values (v_o.user_id, v_o.id, 'earn', v_earn, v_paid, v_carry, v_uid);
  end if;
  update public.orders set status = 'cerrado', closed_at = now(), closed_by = v_uid,
    points_earned = case when v_o.user_id is null then null else v_earn end where id = v_o.id;
  perform set_config('pf.loyalty', 'off', true);
  return jsonb_build_object('already_closed', false, 'points_earned', v_earn, 'paid', v_paid, 'linked', v_o.user_id is not null);
end $$;
