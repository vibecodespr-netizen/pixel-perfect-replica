-- 0002_sample_content_and_independence.sql
-- Idempotent seed/repair for the eight labelled sample products, three sample
-- articles, owner admin invitation and private storage buckets. Safe to run on
-- a fresh database (after 0000/0001) or on a database seeded out-of-band.

-- ========== Sample products ==========

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  '07908c8c-a484-406c-934e-bdb8dc392933', 'sample-aviator-gold', 'Sample Aviator Sunglasses', null,
  (select id from public.categories where slug = 'sunglasses' limit 1),
  null, 'Sample listing for trying out the shop. A thin metal aviator with tinted lenses.',
  6500, null, 'unisex', 'aviator', 'metal', 'full-rim',
  array['square', 'heart', 'oblong', 'oval']::text[], 58, 14, 140,
  array['https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=1200&q=80']::text[], true, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('2cb3c88a-71ae-44a7-a71f-372a5e7aba34', '07908c8c-a484-406c-934e-bdb8dc392933', 'Gold', '#C9A24B', null, 3, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('cd22632a-7a67-465f-a282-4461b06ed994', '07908c8c-a484-406c-934e-bdb8dc392933', 'Silver', '#B8BEC6', null, 2, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  '4103a96a-1ec5-459d-89e7-fd2cb77b27fb', 'sample-cat-eye-burgundy', 'Sample Cat-Eye Frame', null,
  (select id from public.categories where slug = 'eyeglasses' limit 1),
  null, 'Sample listing for trying out the shop. A glossy cat-eye acetate frame.',
  5200, null, 'women', 'cat-eye', 'acetate', 'full-rim',
  array['square', 'diamond', 'oval']::text[], 52, 17, 140,
  array['https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1200&q=80']::text[], true, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('30f73d2e-72ba-4d59-b65f-1a1aaa420c9e', '4103a96a-1ec5-459d-89e7-fd2cb77b27fb', 'Burgundy', '#5E1224', null, 5, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('332b2913-f816-4c02-a4b9-217c2eb9f214', '4103a96a-1ec5-459d-89e7-fd2cb77b27fb', 'Black', '#16181D', null, 0, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  'c2119e72-990e-46d8-bc1b-90fad68dba44', 'sample-geometric-rose', 'Sample Geometric Frame', null,
  (select id from public.categories where slug = 'eyeglasses' limit 1),
  null, 'Sample listing for trying out the shop. A hexagonal frame in thin rose-gold metal.',
  5900, null, 'women', 'geometric', 'metal', 'full-rim',
  array['round', 'oval', 'diamond']::text[], 51, 18, 140,
  array['https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=80']::text[], true, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('49c94b16-fa90-4471-b72a-e804becd26bd', 'c2119e72-990e-46d8-bc1b-90fad68dba44', 'Rose Gold', '#C98F7A', null, 1, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  'c8c06ae0-a11d-4704-9417-8e7584f1e7bb', 'sample-oval-silver', 'Sample Oval Metal Frame', null,
  (select id from public.categories where slug = 'blue-light' limit 1),
  null, 'Sample listing for trying out the shop. A slim oval frame in brushed metal.',
  5600, null, 'unisex', 'oval', 'metal', 'full-rim',
  array['square', 'heart', 'diamond']::text[], 50, 19, 140,
  array['https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80']::text[], false, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('c2d5eb5d-64d7-486c-9f89-89eb0e40d846', 'c8c06ae0-a11d-4704-9417-8e7584f1e7bb', 'Silver', '#B8BEC6', null, 3, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('06f35199-03ad-4d7a-9e6d-a1fa6fc3b461', 'c8c06ae0-a11d-4704-9417-8e7584f1e7bb', 'Gunmetal', '#4A4F57', null, 3, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  '426a510b-10e9-4ff0-9a4c-9ec8b3d79a4f', 'sample-rectangle-black', 'Sample Rectangle Frame', null,
  (select id from public.categories where slug = 'eyeglasses' limit 1),
  null, 'Sample listing for trying out the shop. A matte rectangular acetate frame.',
  3800, null, 'unisex', 'rectangle', 'acetate', 'full-rim',
  array['round', 'oval']::text[], 53, 18, 145,
  array['https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80']::text[], true, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('56cf1766-672f-4847-b230-b51c3c12edf9', '426a510b-10e9-4ff0-9a4c-9ec8b3d79a4f', 'Matte Black', '#16181D', null, 8, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('e0302d6c-d766-4754-9727-625e9afa3e1a', '426a510b-10e9-4ff0-9a4c-9ec8b3d79a4f', 'Navy', '#071D35', null, 3, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  'f1e42f77-5def-41cd-9fcf-8c611db82701', 'sample-round-tortoise', 'Sample Round Frame', null,
  (select id from public.categories where slug = 'eyeglasses' limit 1),
  null, 'Sample listing for trying out the shop. A round acetate frame in a warm tortoiseshell pattern.',
  4500, null, 'unisex', 'round', 'acetate', 'full-rim',
  array['square', 'heart', 'diamond']::text[], 49, 20, 145,
  array['https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80']::text[], true, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('10aae7bc-0022-4fdd-8c3a-1f6a33341f83', 'f1e42f77-5def-41cd-9fcf-8c611db82701', 'Black', '#16181D', null, 4, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('f5552568-2af0-4b28-a512-5d6d45b56f5b', 'f1e42f77-5def-41cd-9fcf-8c611db82701', 'Tortoise', '#7A4B24', null, 6, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  'a2442856-175f-42f7-a0f9-85a022404eaa', 'sample-square-crystal', 'Sample Square Crystal Frame', null,
  (select id from public.categories where slug = 'blue-light' limit 1),
  null, 'Sample listing for trying out the shop. A bold square frame in clear acetate.',
  4900, null, 'unisex', 'square', 'acetate', 'full-rim',
  array['round', 'oval', 'oblong']::text[], 52, 19, 145,
  array['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1200&q=80']::text[], false, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('e005b7aa-b4a2-490a-a391-adc813ce66f5', 'a2442856-175f-42f7-a0f9-85a022404eaa', 'Crystal', '#DCE7EC', null, 5, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, category_id, collection_id, description,
  price_kes, compare_at_price_kes, gender, frame_shape, frame_material, rim_type,
  face_shapes, lens_width_mm, bridge_width_mm, temple_length_mm,
  images, is_featured, is_sample, is_active, created_at
) values (
  '00815d2f-b446-4e5f-be85-1e1f23619ee9', 'sample-wayfarer-navy', 'Sample Wayfarer Sunglasses', null,
  (select id from public.categories where slug = 'sunglasses' limit 1),
  null, 'Sample listing for trying out the shop. A classic wayfarer shape in matte navy.',
  4200, null, 'unisex', 'wayfarer', 'acetate', 'full-rim',
  array['round', 'oval', 'heart', 'oblong']::text[], 54, 18, 145,
  array['https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1200&q=80']::text[], false, true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.product_variants (id, product_id, color_name, color_hex, sku, stock, is_active, created_at)
values ('b3f3b7f8-9da9-441d-a121-ab2820ad9d1f', '00815d2f-b446-4e5f-be85-1e1f23619ee9', 'Navy', '#12294A', null, 7, true, '2026-12-28T13:07:10.167559+00:00')
on conflict (id) do nothing;

-- ========== Sample blog articles ==========
alter table public.blog_posts add column if not exists is_sample boolean not null default false;


insert into public.blog_posts (id, slug, title, excerpt, body, cover_image, author, published_at, is_active, is_sample, created_at)
values (
  '2255d990-5bff-4ca5-97ae-549c1887a6cb', 'how-often-should-you-have-an-eye-examination', 'Sample: How often should you have an eye examination?', 'Clear sight today does not always mean healthy eyes. Here is a simple guide to when to book.', 'Many eye conditions develop slowly and without pain, so it is easy to assume everything is fine. A routine eye examination checks more than whether you need glasses: it also looks at the health of the front and back of your eyes.

## A general guide

- Children: before starting school, then as advised by the practitioner, because vision changes quickly while a child is growing.
- Adults with no symptoms: about every two years is a commonly recommended interval.
- Adults over 40: more regularly, because reading vision changes and the risk of conditions such as glaucoma rises with age.
- People with diabetes, high blood pressure or a family history of eye disease: follow the schedule your eye-care professional or doctor gives you, which is often yearly.

## Book sooner if you notice

- Blurred or double vision, or frequent headaches after reading or screen work.
- Squinting, or holding books and phones further away than before.
- Trouble seeing at night or while driving.

## Seek urgent care for

- Sudden loss of vision, flashes of light, a curtain or shadow across your sight, or a painful red eye. These need same-day medical attention, not a routine appointment.

This article is general education and does not replace an examination or advice from a qualified eye-care professional.', 'https://images.unsplash.com/photo-1582104495764-28b9c6497f64?auto=format&fit=crop&w=1200&q=80', 'DEW OPTICALS',
  '2026-12-28T13:07:10.167559+00:00', true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.blog_posts (id, slug, title, excerpt, body, cover_image, author, published_at, is_active, is_sample, created_at)
values (
  '59e4bf96-36d3-471d-9451-167bd3c1e79e', 'blue-light-and-screens-what-actually-helps', 'Sample: Screens and tired eyes: what actually helps', 'Long days on a phone or laptop can leave eyes dry and strained. These habits make the biggest difference.', 'Tired, dry or aching eyes after hours on a screen are very common. This is usually called digital eye strain, and it mostly comes from how we use screens: we blink less, focus at one distance for a long time, and often work with glare or poor lighting.

## Habits that help

- Follow the 20-20-20 rule: every 20 minutes, look at something about 20 feet (6 metres) away for 20 seconds.
- Blink fully and often. Staring at a screen can halve your blink rate, which dries the eye surface.
- Place the screen about an arm''s length away, with the top of the screen at or just below eye level.
- Reduce glare: avoid sitting with a bright window directly behind or in front of the screen.
- Make text bigger rather than leaning in.

## Where lenses fit in

An up-to-date prescription matters most: even a small uncorrected error makes the eyes work harder. An anti-reflective coating reduces glare from screens and overhead lights. Blue-light filtering lenses are a comfort choice that some wearers prefer for screen-heavy days and evening use; they are not a treatment for eye disease.

If strain continues despite these changes, book an eye examination so the cause can be checked properly.

This article is general education and does not replace advice from a qualified eye-care professional.', 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1200&q=80', 'DEW OPTICALS',
  '2026-12-28T13:07:10.167559+00:00', true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

insert into public.blog_posts (id, slug, title, excerpt, body, cover_image, author, published_at, is_active, is_sample, created_at)
values (
  '98d1a925-1f1c-4fb8-b8eb-e5ef51baa266', 'choosing-frames-for-your-face-shape', 'Sample: Choosing frames for your face shape', 'A few simple principles make it much easier to find frames that suit you.', 'There are no strict rules in eyewear, but one principle is a reliable starting point: frames tend to flatter when they contrast with the outline of your face.

## Starting points by face shape

- Round: angular shapes such as rectangle and square add definition.
- Square: round and oval frames soften a strong jawline.
- Oval: most shapes work; keep the frame about as wide as the widest part of your face.
- Heart: lighter or bottom-heavy frames, and aviators, balance a broader forehead.
- Diamond: oval and cat-eye frames draw attention to the eyes.
- Oblong: deeper frames shorten the look of a longer face.

## Fit matters as much as shape

- Your eyes should sit near the centre of each lens.
- The frame should not rest on your cheeks when you smile.
- Temples should reach your ears without pressing on the side of your head.

## Think about your prescription

Stronger prescriptions usually look and feel better in smaller, rounder frames with thinner (high-index) lenses. Our team can advise once we know your prescription.

Try our Frame Finder for suggestions, then visit a branch so a team member can check the fit in person.', 'https://images.unsplash.com/photo-1516762689617-e16ffcef465d?auto=format&fit=crop&w=1200&q=80', 'DEW OPTICALS',
  '2026-12-28T13:07:10.167559+00:00', true, true, '2026-12-28T13:07:10.167559+00:00'
)
on conflict (slug) do nothing;

-- Label pre-existing launch articles (databases seeded outside migrations).
update public.blog_posts set is_sample = true where slug in (
  'how-often-should-you-have-an-eye-examination',
  'blue-light-and-screens-what-actually-helps',
  'choosing-frames-for-your-face-shape'
);
update public.blog_posts set title = 'Sample: ' || title
where slug in (
  'how-often-should-you-have-an-eye-examination',
  'blue-light-and-screens-what-actually-helps',
  'choosing-frames-for-your-face-shape'
) and title not ilike 'Sample:%';
update public.blog_posts set cover_image = 'https://images.unsplash.com/photo-1582104495764-28b9c6497f64?auto=format&fit=crop&w=1200&q=80'
where slug = 'how-often-should-you-have-an-eye-examination' and cover_image like '/__l5e/%';
update public.blog_posts set cover_image = 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&w=1200&q=80'
where slug = 'blue-light-and-screens-what-actually-helps' and cover_image like '/__l5e/%';
update public.blog_posts set cover_image = 'https://images.unsplash.com/photo-1516762689617-e16ffcef465d?auto=format&fit=crop&w=1200&q=80'
where slug = 'choosing-frames-for-your-face-shape' and cover_image like '/__l5e/%';

-- Repair any product photo paths proxied by the old preview platform.
update public.products set images = (
  select array(
    select case lower(regexp_replace(u, '^.*/', ''))
      when 'aviator-gold.webp' then 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=1200&q=80'
      when 'cateye-burgundy.webp' then 'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1200&q=80'
      when 'geo-rosegold.webp' then 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=80'
      when 'oval-silver.webp' then 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=80'
      when 'rect-black.webp' then 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80'
      when 'round-tortoise.webp' then 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80'
      when 'square-clear.webp' then 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1200&q=80'
      when 'wayfarer-navy.webp' then 'https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1200&q=80'
      else u
    end
    from unnest(images) as u
  )
) where exists (select 1 from unnest(images) u where u like '/__l5e/%');

-- ========== Verified contact details (exact owner-supplied channels) ==========
update public.site_settings set
  phone = '254796409585',
  whatsapp = '254796409585',
  email = 'dewopticals@gmail.com',
  facebook_url = 'https://www.facebook.com/profile.php?id=61598309064204',
  youtube_url = 'https://youtube.com/@dewopticals?si=h9e6_0o4g4nybuvo',
  tiktok_url = 'https://www.tiktok.com/@dewopticals?is_from_webapp=1&sender_device=pc',
  instagram_url = null,
  updated_at = now()
where id = 1;

-- ========== Owner access: first admin invitation ==========
insert into public.invitations (email, role)
select 'dewopticals@gmail.com', 'admin'
where not exists (select 1 from public.invitations where email = 'dewopticals@gmail.com');

-- ========== Private storage buckets (server uses service role) ==========
insert into storage.buckets (id, name, public)
values ('media', 'media', false), ('prescriptions', 'prescriptions', false)
on conflict (id) do nothing;

-- ========== Overview now reports sample articles too ==========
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
    'sample_blog_posts', (select count(*) from blog_posts where is_sample),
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
