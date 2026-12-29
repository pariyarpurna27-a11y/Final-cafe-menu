-- Adds sign-up and one separate cafe per owner. Keeps your existing data.
-- Run in Supabase: SQL Editor > New query > paste all > Run
begin;

-- 1. Cafe profile for each owner
alter table public.owners add column if not exists cafe_name text not null default 'My Cafe';
alter table public.owners add column if not exists slug text;
update public.owners set slug = substr(replace(gen_random_uuid()::text, '-', ''), 1, 10) where slug is null;
alter table public.owners alter column slug set default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
alter table public.owners alter column slug set not null;
create unique index if not exists owners_slug_key on public.owners (slug);
alter table public.owners add column if not exists created_at timestamptz not null default now();

-- 2. Every record belongs to one owner; old records go to your first owner
do $$
declare t text; first_owner uuid;
begin
  select user_id into first_owner from public.owners order by created_at, user_id limit 1;
  foreach t in array array['cafe_tables','menu_items','orders','waiter_calls','expenses','manual_income'] loop
    execute format('alter table public.%I add column if not exists owner_id uuid references public.owners(user_id) on delete cascade', t);
    if first_owner is not null then
      execute format('update public.%I set owner_id = $1 where owner_id is null', t) using first_owner;
    else
      execute format('delete from public.%I where owner_id is null', t);
    end if;
    execute format('alter table public.%I alter column owner_id set not null', t);
  end loop;
end $$;

-- 3. Table numbers are separate for each cafe
alter table public.orders drop constraint if exists orders_table_code_fkey;
alter table public.waiter_calls drop constraint if exists waiter_calls_table_code_fkey;
alter table public.orders drop constraint if exists orders_table_fkey;
alter table public.waiter_calls drop constraint if exists waiter_calls_table_fkey;
alter table public.cafe_tables drop constraint if exists cafe_tables_pkey;
alter table public.cafe_tables add constraint cafe_tables_pkey primary key (owner_id, code);
alter table public.orders add constraint orders_table_fkey
  foreign key (owner_id, table_code) references public.cafe_tables(owner_id, code) on delete cascade;
alter table public.waiter_calls add constraint waiter_calls_table_fkey
  foreign key (owner_id, table_code) references public.cafe_tables(owner_id, code) on delete cascade;

-- 4. A new sign-up gets a cafe with tables T01 to T08
create or replace function public.create_cafe_for_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.owners (user_id, cafe_name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'cafe_name'), 80), ''), 'My Cafe'))
  on conflict (user_id) do nothing;
  insert into public.cafe_tables (owner_id, code)
  select new.id, 'T0' || n from generate_series(1, 8) as n
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists create_cafe_on_signup on auth.users;
create trigger create_cafe_on_signup after insert on auth.users
for each row execute function public.create_cafe_for_new_user();

-- 5. Each owner sees only their own cafe
drop policy if exists "owner" on public.cafe_tables;
create policy "owner" on public.cafe_tables for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.menu_items;
create policy "owner" on public.menu_items for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.orders;
create policy "owner" on public.orders for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.waiter_calls;
create policy "owner" on public.waiter_calls for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.expenses;
create policy "owner" on public.expenses for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.manual_income;
create policy "owner" on public.manual_income for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner" on public.order_items;
create policy "owner" on public.order_items for all to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()))
  with check (exists (select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()));

grant insert (owner_id, table_code) on public.waiter_calls to anon;

-- 6. Functions used by the website
create or replace function public.get_my_cafe()
returns table (id uuid, slug text, cafe_name text)
language sql stable security definer set search_path = '' as $$
  select o.user_id, o.slug, o.cafe_name from public.owners o where o.user_id = auth.uid();
$$;

-- Find a cafe from its QR link; an old link without one opens the first cafe
create or replace function public.get_cafe(p_slug text)
returns table (id uuid, slug text, cafe_name text)
language sql stable security definer set search_path = '' as $$
  select o.user_id, o.slug, o.cafe_name from public.owners o
  where coalesce(p_slug, '') = '' or o.slug = p_slug
  order by o.created_at, o.user_id limit 1;
$$;

drop function if exists public.place_order(text, text, jsonb);
create or replace function public.place_order(p_cafe text, p_table text, p_note text, p_items jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_order public.orders;
  v_item record;
  v_menu public.menu_items;
  v_subtotal numeric := 0;
begin
  select c.id into v_owner from public.get_cafe(p_cafe) c;
  if v_owner is null then raise exception 'This cafe link is not valid'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Cart is empty or too large';
  end if;

  insert into public.orders (owner_id, table_code, note)
  values (v_owner, p_table, left(coalesce(p_note, ''), 300))
  returning * into v_order;

  for v_item in select * from jsonb_to_recordset(p_items) as x(id bigint, qty int) loop
    select * into v_menu from public.menu_items
    where id = v_item.id and owner_id = v_owner and in_stock;
    if not found then raise exception 'A dish in your cart is not available'; end if;
    insert into public.order_items (order_id, menu_item_id, name, price, qty)
    values (v_order.id, v_menu.id, v_menu.name, v_menu.price, v_item.qty);
    v_subtotal := v_subtotal + v_menu.price * v_item.qty;
  end loop;

  update public.orders
  set subtotal = v_subtotal,
      tax = round(v_subtotal * 0.10),
      total = v_subtotal + round(v_subtotal * 0.10)
  where id = v_order.id
  returning * into v_order;

  return jsonb_build_object('id', v_order.id, 'token', v_order.token, 'total', v_order.total);
end $$;

revoke execute on function public.create_cafe_for_new_user(), public.get_my_cafe(),
  public.get_cafe(text), public.place_order(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.get_my_cafe() to authenticated;
grant execute on function public.get_cafe(text), public.place_order(text, text, text, jsonb)
  to anon, authenticated;

commit;
notify pgrst, 'reload schema';
