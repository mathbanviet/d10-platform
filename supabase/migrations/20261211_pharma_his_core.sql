-- ============================================================================
-- SCHOOLI PHARMA POS & HIS CORE SCHEMA (CHẶNG 1)
-- Chuẩn hóa Danh mục Dược/Vật tư, Kho Lô FEFO, Đơn thuốc HIS & Sổ cái POS
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. CƠ SỞ / CHI NHÁNH (Nhà thuốc hoặc Khoa/Phòng khám)
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  facility_type text not null check (facility_type in ('pharmacy', 'clinic', 'hospital')),
  national_facility_code text, -- Mã cơ sở KCB / Mã liên thông cơ sở dược
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. DANH MỤC HOẠT CHẤT (Phục vụ bắt trùng hoạt chất, dị ứng, tương tác)
create table if not exists public.active_ingredients (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- VD: ING-PARA, ING-AMOX
  inn_name text not null unique,       -- Tên gốc quốc tế (INN): Paracetamol, Amoxicillin
  atc_code text,                       -- Mã phân loại ATC (nếu có)
  therapeutic_group text not null,     -- Nhóm dược lý
  is_high_alert boolean not null default false, -- Thuốc cảnh báo cao (LASA / nguy cơ cao)
  created_at timestamptz not null default now()
);

-- 3. DANH MỤC THUỐC & VẬT TƯ Y TẾ
create table if not exists public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  barcode text unique,                 -- EAN-13 / mã vạch hộp
  national_drug_code text,             -- Mã ánh xạ danh mục quốc gia / BHYT
  registration_no text,                -- Số đăng ký lưu hành (VD: VD-12345-24)
  trade_name text not null,            -- Tên thương mại
  dosage_form text not null,           -- Viên nén, Viên nang, Siro, Bơm tiêm, Ống tiêm...
  strength_text text not null,         -- VD: 500mg, 250mg/5mL, 875mg/125mg
  manufacturer text,
  item_kind text not null check (item_kind in ('drug', 'supplement', 'medical_supply', 'cosmeceutical')),
  control_class text not null default 'otc' check (
    control_class in ('otc', 'rx', 'antibiotic', 'narcotic', 'psychotropic', 'precursor', 'cold_chain')
  ),
  storage_temp text not null default 'room_15_30' check (
    storage_temp in ('room_15_30', 'cool_8_15', 'cold_2_8')
  ),
  base_unit text not null,             -- Đơn vị cơ sở nhỏ nhất để giữ tồn kho (viên, mL, gói, cái)
  default_retail_price numeric(14, 2) not null default 0 check (default_retail_price >= 0),
  vat_rate numeric(5, 2) not null default 5.00 check (vat_rate >= 0 and vat_rate <= 100),
  min_stock_base integer not null default 0 check (min_stock_base >= 0),
  is_bhyt_covered boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_catalog_items_trade_name on public.catalog_items (lower(trade_name));
create index if not exists idx_catalog_items_barcode on public.catalog_items (barcode);
create index if not exists idx_catalog_items_control on public.catalog_items (control_class);

-- 4. BẢNG LIÊN KẾT THUỐC ↔ HOẠT CHẤT (Hỗ trợ thuốc phối hợp nhiều hoạt chất)
create table if not exists public.item_ingredients (
  item_id uuid not null references public.catalog_items(id) on delete cascade,
  ingredient_id uuid not null references public.active_ingredients(id) on delete restrict,
  strength_value numeric(12, 4),
  strength_unit text,                  -- mg, mcg, g, UI, mL
  primary key (item_id, ingredient_id)
);

-- 5. QUY ĐỔI ĐƠN VỊ TÍNH (VD: 1 Hộp = 100 Viên, 1 Vỉ = 10 Viên)
create table if not exists public.item_unit_conversions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.catalog_items(id) on delete cascade,
  unit_name text not null,             -- Hộp, Vỉ, Chai, Viên...
  factor_to_base integer not null check (factor_to_base >= 1),
  unit_barcode text,                   -- Mã vạch riêng cho vỉ/lẻ nếu có
  retail_price numeric(14, 2) not null check (retail_price >= 0),
  is_default_sale boolean not null default false,
  unique (item_id, unit_name)
);

-- 6. TỒN KHO THEO LÔ & HẠN SỬ DỤNG (FEFO)
create table if not exists public.inventory_lots (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  item_id uuid not null references public.catalog_items(id) on delete restrict,
  lot_number text not null,
  manufacture_date date,
  expiry_date date not null,
  cost_price_base numeric(14, 4) not null default 0 check (cost_price_base >= 0),
  qty_on_hand_base integer not null default 0 check (qty_on_hand_base >= 0),
  qty_reserved_base integer not null default 0 check (qty_reserved_base >= 0),
  lot_status text not null default 'active' check (
    lot_status in ('active', 'quarantined', 'recalled', 'expired')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (facility_id, item_id, lot_number, expiry_date),
  check (qty_reserved_base <= qty_on_hand_base)
);

create index if not exists idx_inventory_lots_fefo
  on public.inventory_lots (facility_id, item_id, expiry_date asc)
  where lot_status = 'active' and qty_on_hand_base > 0;

-- 7. SỔ CÁI BIẾN ĐỘNG TỒN KHO BẤT BIẾN (Append-only Ledger)
create table if not exists public.inventory_ledger (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  item_id uuid not null references public.catalog_items(id) on delete restrict,
  lot_id uuid not null references public.inventory_lots(id) on delete restrict,
  movement_type text not null check (
    movement_type in ('purchase_in', 'pos_sale', 'his_dispense', 'customer_return', 'stocktake_adj', 'transfer_out', 'transfer_in', 'expired_writeoff')
  ),
  qty_delta_base integer not null check (qty_delta_base <> 0),
  balance_after_base integer not null check (balance_after_base >= 0),
  ref_table text,                      -- pos_invoices, prescriptions, stocktakes...
  ref_id uuid,
  note text,
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_ledger_lot on public.inventory_ledger (lot_id, created_at desc);

-- 8. LƯỢT KHÁM BỆNH HIS (Encounter-centric)
create table if not exists public.his_encounters (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  encounter_code text not null unique,
  patient_ref_code text not null,      -- Mã BN nội bộ (tách PII sang bảng bảo mật riêng khi triển khai thực tế)
  coverage_type text not null default 'self_pay' check (coverage_type in ('bhyt', 'self_pay', 'private_insurance')),
  bhyt_card_no text,                   -- Lưu chuẩn mã thẻ BHYT / định danh
  bhyt_benefit_rate numeric(5, 2) default 0 check (bhyt_benefit_rate >= 0 and bhyt_benefit_rate <= 100),
  vitals_json jsonb not null default '{}'::jsonb, -- Huyết áp, mạch, nhiệt độ, cân nặng, chiều cao
  icd10_primary text,
  icd10_secondary text[] not null default '{}',
  clinical_note text,
  status text not null default 'waiting' check (
    status in ('waiting', 'in_exam', 'awaiting_labs', 'prescribed', 'completed', 'cancelled')
  ),
  practitioner_code text,              -- Mã chứng chỉ hành nghề bác sĩ
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. ĐƠN THUỐC ĐIỆN TỬ (Liên thông HIS ↔ POS)
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  encounter_id uuid references public.his_encounters(id) on delete set null,
  rx_code text not null unique,        -- Mã đơn nội bộ
  national_rx_code text unique,        -- Mã đơn thuốc quốc gia (14 ký tự khi liên thông)
  rx_type text not null default 'normal' check (rx_type in ('normal', 'narcotic', 'psychotropic')),
  prescriber_code text,
  diagnosis_summary text,
  valid_until date,
  status text not null default 'issued' check (
    status in ('draft', 'issued', 'partially_dispensed', 'fully_dispensed', 'cancelled')
  ),
  sync_status text not null default 'pending' check (sync_status in ('pending', 'synced', 'failed')),
  created_at timestamptz not null default now()
);

create table if not exists public.prescription_items (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  item_id uuid not null references public.catalog_items(id) on delete restrict,
  prescribed_qty_base integer not null check (prescribed_qty_base > 0),
  dispensed_qty_base integer not null default 0 check (dispensed_qty_base >= 0),
  dosage_morning text default '',
  dosage_noon text default '',
  dosage_afternoon text default '',
  dosage_evening text default '',
  meal_timing text default 'Sau ăn',
  usage_note text default '',
  check (dispensed_qty_base <= prescribed_qty_base)
);

-- 10. CA THU NGÂN POS (Chốt ca & Đối soát quỹ)
create table if not exists public.pos_shifts (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  cashier_id uuid,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  opening_cash numeric(14, 2) not null default 0 check (opening_cash >= 0),
  expected_cash numeric(14, 2) not null default 0,
  counted_cash numeric(14, 2),
  qr_total numeric(14, 2) not null default 0,
  card_total numeric(14, 2) not null default 0,
  variance_note text,
  status text not null default 'open' check (status in ('open', 'closed', 'audited'))
);

-- 11. HÓA ĐƠN BÁN LẺ POS & CẤP PHÁT THEO LÔ
create table if not exists public.pos_invoices (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete restrict,
  shift_id uuid references public.pos_shifts(id) on delete restrict,
  prescription_id uuid references public.prescriptions(id) on delete set null,
  invoice_no text not null unique,
  payment_method text not null check (payment_method in ('cash', 'vietqr', 'card', 'mixed', 'bhyt_copay')),
  subtotal_amount numeric(14, 2) not null default 0,
  discount_amount numeric(14, 2) not null default 0,
  vat_amount numeric(14, 2) not null default 0,
  bhyt_covered_amount numeric(14, 2) not null default 0,
  patient_payable_amount numeric(14, 2) not null default 0,
  status text not null default 'completed' check (status in ('completed', 'voided', 'partially_returned', 'returned')),
  einvoice_status text not null default 'pending' check (einvoice_status in ('pending', 'issued', 'failed', 'cancelled')),
  einvoice_ref text,
  created_at timestamptz not null default now()
);

create table if not exists public.pos_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.pos_invoices(id) on delete cascade,
  item_id uuid not null references public.catalog_items(id) on delete restrict,
  lot_id uuid not null references public.inventory_lots(id) on delete restrict,
  sold_unit_name text not null,
  sold_qty numeric(12, 3) not null check (sold_qty > 0),
  base_qty integer not null check (base_qty > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  line_total numeric(14, 2) not null check (line_total >= 0)
);

-- 12. NHẬT KÝ KIỂM TOÁN BẤT BIẾN (Audit Trail)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid references public.facilities(id) on delete set null,
  actor_id uuid,
  action text not null,                -- VOID_INVOICE, ADJUST_LOT, DISPENSE_RX, CLOSE_SHIFT...
  target_table text not null,
  target_id uuid,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- HÀM POSTGRESQL PHÂN BỔ LÔ FEFO AN TOÀN (CHẶN LÔ HẾT HẠN)
-- ============================================================================
create or replace function public.fn_preview_fefo_allocation(
  p_facility_id uuid,
  p_item_id uuid,
  p_required_base_qty integer
)
returns table (
  lot_id uuid,
  lot_number text,
  expiry_date date,
  allocated_base_qty integer,
  days_to_expiry integer
)
language plpgsql
as $$
declare
  v_remaining integer := p_required_base_qty;
  v_rec record;
  v_take integer;
begin
  if p_required_base_qty <= 0 then
    return;
  end if;

  for v_rec in
    select
      il.id,
      il.lot_number,
      il.expiry_date,
      (il.qty_on_hand_base - il.qty_reserved_base) as available_qty,
      (il.expiry_date - current_date) as days_left
    from public.inventory_lots il
    where il.facility_id = p_facility_id
      and il.item_id = p_item_id
      and il.lot_status = 'active'
      and il.expiry_date > current_date
      and (il.qty_on_hand_base - il.qty_reserved_base) > 0
    order by il.expiry_date asc, il.created_at asc
  loop
    exit when v_remaining <= 0;
    v_take := least(v_remaining, v_rec.available_qty);
    lot_id := v_rec.id;
    lot_number := v_rec.lot_number;
    expiry_date := v_rec.expiry_date;
    allocated_base_qty := v_take;
    days_to_expiry := v_rec.days_left;
    v_remaining := v_remaining - v_take;
    return next;
  end loop;
end;
$$;