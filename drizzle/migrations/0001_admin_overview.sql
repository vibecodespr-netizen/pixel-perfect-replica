create or replace function public.admin_overview()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'orders_30d', (select count(*) from orders where created_at > now() - interval '30 days' and status <> 'cancelled'),
    'revenue_30d', (select coalesce(sum(total), 0) from orders where created_at > now() - interval '30 days' and status <> 'cancelled'),
    'open_orders', (select count(*) from orders where status not in ('completed', 'cancelled')),
    'upcoming_appointments', (select count(*) from appointments where starts_at > now() and status in ('booked', 'confirmed')),
    'low_stock', (select count(*) from product_variants where is_active and stock <= 2),
    'pending_reviews', (select count(*) from reviews where status = 'pending'),
    'new_messages', (select count(*) from contact_submissions where not is_handled),
    'new_prescriptions', (select count(*) from prescription_requests where status = 'new'),
    'products', (select count(*) from products),
    'sample_products', (select count(*) from products where is_sample),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'orders', coalesce(o.n, 0), 'revenue', coalesce(o.r, 0)) order by d), '[]'::jsonb)
      from generate_series(((now() at time zone 'Africa/Nairobi')::date - 13)::timestamp, ((now() at time zone 'Africa/Nairobi')::date)::timestamp, interval '1 day') d
      left join (
        select (created_at at time zone 'Africa/Nairobi')::date as day, count(*) as n, sum(total) as r
        from orders where status <> 'cancelled' group by 1
      ) o on o.day = d::date
    ),
    'top_products', (
      select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select i.name, sum(i.quantity) as quantity
        from order_items i join orders o on o.id = i.order_id
        where o.status <> 'cancelled' group by i.name order by 2 desc limit 5
      ) t
    )
  )
$$;
revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated, service_role;