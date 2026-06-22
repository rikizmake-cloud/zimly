-- ============================================
-- ZIMLY — סכמת מסד נתונים מלאה
-- ============================================

-- הפעלת UUID
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================
-- PROFILES — בעלי דירות
-- ============================================
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text not null,
  phone text,
  email text not null,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "בעל דירה רואה רק את הפרופיל שלו"
  on public.profiles for all
  using (auth.uid() = id);

-- יצירת פרופיל אוטומטית בהרשמה
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- PROPERTIES — דירות
-- ============================================
create table public.properties (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  slug text unique not null, -- כתובת URL של הדירה
  is_active boolean default true,

  -- מידע בסיסי
  title text not null,
  description text,
  address text not null,
  city text not null,
  area text, -- אזור (ירושלים והסביבה וכו')

  -- גודל ומבנה
  size_sqm integer,
  num_rooms integer,
  num_rooms_closed integer, -- חדרים סגורים (מתאימים לזוג)
  num_rooms_open integer,   -- חדרים פתוחים / לילדים
  num_mattresses integer,
  floor integer,
  property_type text check (property_type in ('apartment','villa','private_house','institution','other')),

  -- מחירים
  price_weeknight integer,  -- מחיר ללילה ימות השבוע
  price_shabbat_thu integer, -- שישי מחמישי
  price_shabbat_fri integer, -- שישי מששי
  price_summer integer,     -- יולי-אוגוסט
  price_bein_hazmanim integer, -- בין הזמנים אב/תשרי
  price_holiday integer,    -- חגים
  price_custom jsonb,       -- מחירים מיוחדים לתאריכים ספציפיים

  min_nights integer default 1,
  discount_nights_threshold integer, -- מעל כמה לילות יש הנחה
  discount_percent integer,

  -- כללי הזמנה
  deposit_percent integer default 10,
  require_owner_approval boolean default false,
  require_approval_before_payment boolean default false,

  -- כללי תאריכים
  must_include_motzash boolean default false, -- חובה לילה מוצ"ש למי שסוגר שבת
  shabbat_min_start_day text, -- יום מינימלי לכניסה (sunday/thursday/friday)
  booking_rules_notes text, -- כללים מיוחדים בטקסט חופשי

  -- תקופות פעילות
  active_periods text[] default '{}', -- shabbat, holidays, bein_hazmanim, weekends, all_year, one_time

  -- מאפיינים
  has_pool boolean default false,
  has_yard boolean default false,
  has_balcony boolean default false,
  has_ac boolean default false,
  has_parking boolean default false,
  has_sukka boolean default false,
  has_crib boolean default false,
  has_trampoline boolean default false,
  has_playground boolean default false,
  has_kitchen boolean default false,
  has_stove boolean default false, -- פלטה
  has_oven boolean default false,
  has_shabbat_urn boolean default false, -- מיחם לשבת
  has_linen boolean default false,
  linen_extra_cost boolean default false,
  linen_cost_amount integer,
  has_towels boolean default false,
  has_cleaning_supplies boolean default false,
  has_shampoo boolean default false,
  is_accessible boolean default false,

  -- קרבה לשירותים
  near_synagogue boolean default false,
  synagogue_distance_meters integer,
  near_public_transport boolean default false,
  transport_distance_meters integer,
  near_supermarket boolean default false,
  supermarket_distance_meters integer,

  -- מידע פרטי (רק לדיירים מאושרים)
  private_key_instructions text,
  private_directions text,
  private_synagogue_details text,
  private_special_instructions text,
  private_map_embed_url text,

  -- זמני כניסה ויציאה
  checkin_time text default '15:00',
  checkout_time text default '10:00',

  -- בנק לקבלת העברות
  bank_name text,
  bank_branch text,
  bank_account text,
  bank_account_name text,

  -- כותרת חופשית למידע נוסף
  extra_info text,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.properties enable row level security;

-- בעל דירה מנהל את הדירות שלו
create policy "בעל דירה מנהל דירות שלו"
  on public.properties for all
  using (auth.uid() = owner_id);

-- כולם רואים דירות פעילות
create policy "דירות פעילות גלויות לכולם"
  on public.properties for select
  using (is_active = true);

-- ============================================
-- PROPERTY_IMAGES — תמונות דירה
-- ============================================
create table public.property_images (
  id uuid default uuid_generate_v4() primary key,
  property_id uuid references public.properties(id) on delete cascade not null,
  url text not null,
  is_cover boolean default false,
  sort_order integer default 0,
  created_at timestamptz default now()
);

alter table public.property_images enable row level security;

create policy "בעל דירה מנהל תמונות"
  on public.property_images for all
  using (exists (
    select 1 from public.properties
    where id = property_id and owner_id = auth.uid()
  ));

create policy "תמונות גלויות לכולם"
  on public.property_images for select using (true);

-- ============================================
-- BLOCKED_DATES — תאריכים חסומים
-- ============================================
create table public.blocked_dates (
  id uuid default uuid_generate_v4() primary key,
  property_id uuid references public.properties(id) on delete cascade not null,
  date date not null,
  reason text, -- 'booking' / 'owner_block' / 'maintenance'
  booking_id uuid, -- אם חסום בגלל הזמנה
  unique(property_id, date)
);

alter table public.blocked_dates enable row level security;

create policy "בעל דירה מנהל תאריכים חסומים"
  on public.blocked_dates for all
  using (exists (
    select 1 from public.properties
    where id = property_id and owner_id = auth.uid()
  ));

create policy "תאריכים חסומים גלויים לכולם"
  on public.blocked_dates for select using (true);

-- ============================================
-- BOOKINGS — הזמנות
-- ============================================
create table public.bookings (
  id uuid default uuid_generate_v4() primary key,
  property_id uuid references public.properties(id) not null,

  -- פרטי הדייר
  tenant_name text not null,
  tenant_email text not null,
  tenant_phone text not null,
  tenant_id_encrypted text not null, -- ת.ז. מוצפנת
  tenant_address text,
  num_people integer not null,

  -- תאריכים
  checkin_date date not null,
  checkout_date date not null,
  num_nights integer generated always as (checkout_date - checkin_date) stored,

  -- מחיר
  total_price integer not null,
  deposit_amount integer not null,
  deposit_percent integer not null,

  -- סטטוס
  status text default 'pending_approval'
    check (status in (
      'pending_approval',   -- ממתין לאישור בעל דירה
      'approved',           -- אושר — ממתין לחוזה
      'contract_sent',      -- חוזה נשלח
      'contract_signed',    -- חוזה נחתם
      'pending_payment',    -- ממתין לתשלום מקדמה
      'payment_uploaded',   -- אסמכתא הועלתה
      'confirmed',          -- אושר סופית — תאריכים נתפסו
      'cancelled'           -- בוטל
    )),

  -- חוזה
  contract_pdf_url text,
  contract_signed_at timestamptz,

  -- תשלום
  deposit_receipt_url text,
  deposit_approved_at timestamptz,
  payment_method text default 'bank_transfer',

  -- אימות דייר (קוד למייל)
  tenant_auth_code text,
  tenant_auth_code_expires_at timestamptz,
  tenant_verified boolean default false,

  -- הערות
  notes text,
  owner_notes text,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.bookings enable row level security;

-- בעל דירה רואה הזמנות של הדירות שלו
create policy "בעל דירה רואה הזמנות שלו"
  on public.bookings for all
  using (exists (
    select 1 from public.properties
    where id = property_id and owner_id = auth.uid()
  ));

-- דייר רואה את ההזמנה שלו (לפי מייל + קוד)
create policy "דייר מאומת רואה הזמנה שלו"
  on public.bookings for select
  using (
    tenant_verified = true
    and tenant_email = current_setting('app.current_tenant_email', true)
  );

-- ============================================
-- PROPERTY_VIEWS — ספירת צפיות
-- ============================================
create table public.property_views (
  id uuid default uuid_generate_v4() primary key,
  property_id uuid references public.properties(id) on delete cascade not null,
  viewed_at timestamptz default now()
);

alter table public.property_views enable row level security;

create policy "כולם יכולים להוסיף צפייה"
  on public.property_views for insert with check (true);

create policy "בעל דירה רואה צפיות שלו"
  on public.property_views for select
  using (exists (
    select 1 from public.properties
    where id = property_id and owner_id = auth.uid()
  ));

-- ============================================
-- MESSAGES — הודעות בין בעל דירה לדייר
-- ============================================
create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  booking_id uuid references public.bookings(id) on delete cascade not null,
  sender text check (sender in ('owner', 'system')) not null,
  content text not null,
  sent_at timestamptz default now()
);

alter table public.messages enable row level security;

create policy "בעל דירה מנהל הודעות"
  on public.messages for all
  using (exists (
    select 1 from public.bookings b
    join public.properties p on p.id = b.property_id
    where b.id = booking_id and p.owner_id = auth.uid()
  ));

-- ============================================
-- FUNCTIONS שימושיות
-- ============================================

-- בדיקת זמינות תאריכים
create or replace function public.check_availability(
  p_property_id uuid,
  p_checkin date,
  p_checkout date
)
returns boolean language plpgsql security definer as $$
declare
  blocked_count integer;
begin
  select count(*) into blocked_count
  from public.blocked_dates
  where property_id = p_property_id
    and date >= p_checkin
    and date < p_checkout;

  return blocked_count = 0;
end;
$$;

-- חסימת תאריכים אחרי אישור הזמנה
create or replace function public.block_booking_dates(
  p_booking_id uuid
)
returns void language plpgsql security definer as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id;

  insert into public.blocked_dates (property_id, date, reason, booking_id)
  select
    v_booking.property_id,
    generate_series(v_booking.checkin_date, v_booking.checkout_date - 1, '1 day')::date,
    'booking',
    p_booking_id
  on conflict (property_id, date) do nothing;
end;
$$;

-- updated_at אוטומטי
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger properties_updated_at before update on public.properties
  for each row execute procedure public.update_updated_at();

create trigger bookings_updated_at before update on public.bookings
  for each row execute procedure public.update_updated_at();
