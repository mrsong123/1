import type { Transport } from '@kuaixietech/design-core';
import { cny } from '@suixinggou/shared';
import {isOperationsAdminPath} from './operations';

export const BUSINESS_LIST_PATH = '/api/rpc/admin_console_list';
export const PRODUCT_OFF_SHELF_PATH = '/api/rpc/admin_force_off_shelf';
export const CATEGORY_CREATE_PATH = '/api/rpc/admin_create_category';
export const CATEGORY_DEACTIVATE_PATH = '/api/rpc/admin_deactivate_category';
export const PRODUCT_INSPECT_PATH = '/api/rpc/admin_product_inspect';
export const SKU_ALLOCATIONS_PATH = '/api/rpc/admin_sku_allocations';
export const isBusinessAdminPath = (path: string) => isOperationsAdminPath(path)||[BUSINESS_LIST_PATH, PRODUCT_OFF_SHELF_PATH, CATEGORY_CREATE_PATH, CATEGORY_DEACTIVATE_PATH, PRODUCT_INSPECT_PATH, SKU_ALLOCATIONS_PATH,'/api/rpc/close_pk'].includes(path);
export const canonicalRequestKey = (key: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
export async function forceProductOffShelf(transport: Transport, id: string, key: string) {
  if (!id.trim() || id.length > 36 || !canonicalRequestKey(key)) throw new Error('PRODUCT_REQUEST_INVALID');
  const result = await transport({ method: 'POST', path: PRODUCT_OFF_SHELF_PATH, body: { id }, headers: { 'Idempotency-Key': key } });
  if (result === 'OK' || result === 'ERR:NO_ROW' || result === 'ERR:REQUEST_KEY_CONFLICT' || result === 'ERR:BAD_REQUEST_KEY' || result === 'ERR:NO_ID') return result;
  throw new Error('PRODUCT_RESULT_UNKNOWN');
}
export const businessKinds = ['products', 'trips', 'demands', 'orders', 'categories', 'carrierKyc', 'buyerKyc', 'enterpriseKyc', 'proofRecipes', 'channelConfigs', 'cancels', 'disputes', 'invoices', 'community', 'broadcast', 'adminLogs', 'errorLogs', 'notifyQueue', 'pools', 'users', 'finance', 'withdrawals', 'privacyPool', 'invite'] as const;
export type BusinessKind = typeof businessKinds[number];
export const businessGroups: { key: string; kinds: readonly BusinessKind[] }[] = [
  { key: 'groupCommerce', kinds: ['products', 'trips', 'demands', 'orders', 'pools'] },
  { key: 'groupIdentity', kinds: ['users', 'carrierKyc', 'buyerKyc', 'enterpriseKyc'] },
  { key: 'groupConfiguration', kinds: ['categories', 'proofRecipes', 'channelConfigs'] },
  { key: 'groupAfterSales', kinds: ['cancels', 'disputes', 'invoices'] },
  { key: 'groupContent', kinds: ['community', 'broadcast'] },
  { key: 'groupOperations', kinds: ['notifyQueue', 'adminLogs', 'errorLogs'] },
  { key: 'groupFinance', kinds: ['finance', 'withdrawals'] },
  { key: 'groupResources', kinds: ['privacyPool', 'invite'] },
];
export const pageSizes = [20, 50, 100] as const;
export type PageSize = typeof pageSizes[number];
type Scalar = string | number | boolean | null;
export type Row = Record<string, Scalar>;
type Columns = { required: readonly string[]; list: readonly string[]; detail: readonly string[]; money: readonly string[]; decimal?: readonly string[]; integer?: readonly string[]; flags?: readonly string[]; numericIds?: readonly string[]; jsonArrays?: readonly string[]; maskedKey?: 'virtual_number' | 'code' };
export const businessColumns: Record<BusinessKind, Columns> = {
  products: { required: ['id', 'name', 'price', 'stock', 'status'], list: ['name', 'region', 'price', 'stock', 'status', 'created_at'], detail: ['id', 'owner_id'], money: ['price'] },
  trips: { required: ['id', 'destination', 'verify_status', 'status'], list: ['origin_city', 'destination', 'transport_mode', 'depart_date', 'verify_status', 'status'], detail: ['id', 'owner_id', 'owner_name', 'visibility', 'carry_mode', 'pool_status', 'verify_reason'], money: [] },
  demands: { required: ['id', 'title', 'status'], list: ['title', 'city', 'expect_price', 'expect_transport', 'status', 'deadline', 'created_at'], detail: ['id', 'publisher_id', 'visibility', 'estimated_days', 'expect_days', 'pk_mode'], money: ['expect_price'] },
  orders: { required: ['id', 'order_no', 'item_name', 'status', 'goods_amount', 'service_fee'], list: ['order_no', 'item_name', 'status', 'goods_amount', 'service_fee', 'created_at'], detail: ['id', 'buyer_id', 'vendor_id', 'package_weight_g', 'postage_quote', 'receipt_amount', 'receipt_currency', 'settlement_currency', 'settlement_goods', 'insurance_premium', 'buyer_deposit', 'vendor_deposit', 'buyer_deposit_status', 'vendor_deposit_status'], money: ['goods_amount', 'service_fee'] },
  categories: { required: ['id', 'name', 'level', 'active'], list: ['name', 'level', 'parent_id', 'region', 'active', 'sort_order'], detail: ['id'], money: [], integer: ['level', 'sort_order'], flags: ['active'], numericIds: ['id', 'parent_id'] },
  carrierKyc: { required: ['id', 'carrier_verify_status'], list: ['nickname', 'username', 'carrier_profession', 'carrier_verify_status', 'created_at'], detail: ['id', 'carrier_verify_reason'], money: [] },
  buyerKyc: { required: ['id', 'buyer_verify_status'], list: ['nickname', 'username', 'buyer_verify_status', 'created_at'], detail: ['id'], money: [] },
  enterpriseKyc: { required: ['id', 'enterprise_verify_status', 'user_role'], list: ['nickname', 'enterprise_name', 'user_role', 'enterprise_verify_status', 'created_at'], detail: ['id'], money: [] },
  proofRecipes: { required: ['id', 'trip_type', 'transport_mode', 'active', 'items'], list: ['trip_type', 'transport_mode', 'country_code', 'active', 'sort_order'], detail: ['id', 'items', 'note'], money: [], integer: ['sort_order'], flags: ['active'], jsonArrays: ['items'] },
  channelConfigs: { required: ['id', 'channel_type', 'provider', 'enabled'], list: ['channel_type', 'provider', 'enabled', 'updated_at'], detail: ['id'], money: [], flags: ['enabled'] },
  cancels: { required: ['id', 'order_id', 'applicant_role', 'reason_type', 'status', 'withdrawn'], list: ['order_id', 'applicant_role', 'reason_type', 'status', 'withdrawn', 'created_at'], detail: ['id', 'applicant_id', 'reason_detail'], money: [], flags: ['withdrawn'] },
  disputes: { required: ['id', 'order_id', 'type', 'stage', 'expect_resolution', 'description'], list: ['order_id', 'type', 'stage', 'expect_resolution', 'refund_amount', 'created_at'], detail: ['id', 'description'], money: [], decimal: ['refund_amount'] },
  invoices: { required: ['id', 'order_id', 'status', 'title_type', 'invoice_kind', 'amount'], list: ['order_id', 'title_type', 'invoice_kind', 'amount', 'status', 'created_at'], detail: ['id', 'user_id', 'invoice_no', 'reject_reason'], money: [], decimal: ['amount'] },
  community: { required: ['id', 'kind', 'status'], list: ['title', 'kind', 'status', 'created_at'], detail: ['id', 'author_id', 'removed_reason'], money: [] },
  broadcast: { required: ['id', 'title', 'kind', 'pinned', 'active'], list: ['title', 'kind', 'pinned', 'active', 'created_at'], detail: ['id'], money: [], flags: ['pinned', 'active'] },
  adminLogs: { required: ['id', 'action'], list: ['action', 'target_type', 'operator_id', 'created_at'], detail: ['id'], money: [] },
  errorLogs: { required: ['id', 'scope', 'status'], list: ['scope', 'status', 'created_at', 'resolved_at'], detail: ['id'], money: [], numericIds: ['id'] },
  notifyQueue: { required: ['id', 'kind', 'channel', 'status'], list: ['kind', 'channel', 'status', 'created_at'], detail: ['id', 'user_id'], money: [] },
  pools: { required: ['id', 'destination', 'carry_mode', 'pool_status', 'pool_slots', 'status'], list: ['destination', 'pool_status', 'pool_slots', 'depart_date', 'status'], detail: ['id', 'owner_id', 'carry_mode'], money: [], integer: ['pool_slots'] },
  users: { required: ['id', 'user_role', 'is_admin', 'balance', 'points', 'performance_score'], list: ['nickname', 'username', 'user_role', 'is_admin', 'carrier_verify_status', 'buyer_verify_status', 'created_at'], detail: ['id', 'balance', 'points', 'performance_score', 'banned_until', 'invite_tier'], money: ['balance'], integer: ['points', 'performance_score'], flags: ['is_admin'] },
  finance: { required: ['id', 'user_id', 'kind', 'amount'], list: ['user_id', 'kind', 'amount', 'balance_after', 'created_at'], detail: ['id', 'order_id'], money: ['amount'], decimal: ['balance_after'] },
  withdrawals: { required: ['id', 'user_id', 'amount', 'channel', 'status'], list: ['user_id', 'amount', 'channel', 'status', 'created_at'], detail: ['id'], money: [], decimal: ['amount'] },
  privacyPool: { required: ['virtual_number', 'pool_code', 'status'], list: ['virtual_number', 'pool_code', 'status', 'updated_at'], detail: [], money: [], maskedKey: 'virtual_number' },
  invite: { required: ['code'], list: ['code', 'used_at', 'created_at'], detail: ['used_by', 'created_by'], money: [], maskedKey: 'code' },
};
const invalid = (): never => { throw new Error('BUSINESS_LIST_CONTRACT_INVALID'); };
function numericId(value: unknown): string {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n) return value;
  return invalid();
}
function categoryNumericId(raw: unknown, exact: unknown): string {
  if (exact === null || exact === undefined) return numericId(raw);
  if (typeof exact !== 'string') return invalid();
  const id = numericId(exact);
  if (typeof raw === 'string' && raw === id) return id;
  // The legacy JSON number may already be rounded by the parser; only use its string alias.
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0 && Number(id) === raw) return id;
  return invalid();
}
function flag(value: unknown): boolean {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  return invalid();
}
function jsonArray(value: unknown): string {
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch { return invalid(); }
  }
  if (!Array.isArray(parsed)) return invalid();
  try { return JSON.stringify(parsed); } catch { return invalid(); }
}
export function parseRows(kind: BusinessKind, value: unknown, max: number): Row[] {
  const spec = businessColumns[kind];
  if (!spec || !Array.isArray(value) || value.length > max) return invalid();
  const ids = new Set<string>();
  return value.map((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return invalid();
    const input = item as Record<string, unknown>;
    const rawKey = input[spec.maskedKey ?? 'id'];
    const id = kind === 'categories' ? categoryNumericId(rawKey, input.id_exact) : spec.numericIds?.includes('id') ? numericId(rawKey) : rawKey;
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) return invalid();
    ids.add(id);
    // A masked resource key is for display only. Keep no original key in stored UI rows.
    const row: Row = spec.maskedKey ? { id: 'masked-row-' + index } : {};
    for (const key of [...spec.list, ...spec.detail]) {
      let cell = input[key] ?? null;
      if (key === spec.maskedKey) {
        if (typeof cell !== 'string' || !cell.trim() || cell.length > 32) return invalid();
        const suffix = key === 'code' ? 2 : 4;
        cell = cell.length > suffix * 2 ? '••••' + cell.slice(-suffix) : '••••';
      }
      if (kind === 'categories' && key === 'id') cell = id;
      else if (kind === 'categories' && key === 'parent_id') {
        if (cell !== null) cell = categoryNumericId(cell, input.parent_id_exact);
        else if (input.parent_id_exact !== null && input.parent_id_exact !== undefined) return invalid();
      } else if (cell !== null && spec.numericIds?.includes(key)) cell = numericId(cell);
      if (cell !== null && spec.flags?.includes(key)) cell = flag(cell);
      if (cell !== null && spec.jsonArrays?.includes(key)) cell = jsonArray(cell);
      if (cell !== null && spec.integer?.includes(key) && (typeof cell !== 'number' || !Number.isSafeInteger(cell))) return invalid();
      if (kind === 'categories' && key === 'level' && ![1, 2, 3].includes(Number(cell))) return invalid();
      if (cell !== null && typeof cell !== 'string' && typeof cell !== 'boolean' && (typeof cell !== 'number' || !Number.isFinite(cell))) return invalid();
      if (cell !== null && (spec.money.includes(key) || spec.decimal?.includes(key)) && !((typeof cell === 'number' || (typeof cell === 'string' && /^-?\d+(?:\.\d+)?$/.test(cell))) && Number.isFinite(Number(cell)))) return invalid();
      row[key] = cell;
    }
    for (const key of spec.required) {
      const cell = row[key];
      if (cell === null || cell === undefined) return invalid();
      if (spec.money.includes(key) || spec.decimal?.includes(key) || spec.flags?.includes(key) || spec.integer?.includes(key) || spec.numericIds?.includes(key) || spec.jsonArrays?.includes(key)) continue;
      if (key === 'stock') {
        if (typeof cell !== 'number' || !Number.isSafeInteger(cell)) return invalid();
      } else if (typeof cell !== 'string' || !cell.trim()) return invalid();
    }
    return row;
  });
}
export async function fetchBusinessPage(transport: Transport, kind: BusinessKind, page: number, size: PageSize) {
  if (!businessKinds.includes(kind) || !pageSizes.includes(size) || !Number.isSafeInteger(page) || page < 1 || (page - 1) * size > 2147483647 - size) throw new Error('BUSINESS_PAGE_INVALID');
  const response = await transport({ method: 'POST', path: BUSINESS_LIST_PATH, body: { kind, limit: size + 1, offset: (page - 1) * size } });
  const rows = parseRows(kind, response, size + 1);
  return { rows: rows.slice(0, size), hasNext: rows.length > size };
}
export function filterBusinessRows(rows: Row[], kind: BusinessKind, keyword: string) {
  const query = keyword.trim().toLocaleLowerCase();
  return query ? rows.filter(row => businessColumns[kind].list.some(key => String(row[key] ?? '').toLocaleLowerCase().includes(query))) : rows;
}
export function displayCell(row: Row, kind: BusinessKind, key: string): string {
  const value = row[key];
  if (value === null || value === undefined) return '—';
  return businessColumns[kind].money.includes(key) ? cny(typeof value === 'boolean' ? Number(value) : value) : String(value);
}
export function businessFieldLabel(kind: BusinessKind, key: string): string {
  if (key === 'title') return kind === 'demands' ? 'title_field' : 'recordTitle';
  if (key === 'name' && kind === 'categories') return 'categoryName';
  if (key === 'description' && kind === 'disputes') return 'issueDescription';
  if (key === 'amount' && kind === 'finance') return 'ledgerAmount';
  return key;
}
export function businessFlagLabel(key: string, value: boolean): string {
  if (key === 'is_admin') return value ? 'adminAccount' : 'regularAccount';
  if (key === 'withdrawn') return value ? 'withdrawnValue' : 'notWithdrawnValue';
  if (key === 'pinned') return value ? 'pinnedValue' : 'notPinnedValue';
  return value ? 'enabledValue' : 'disabledValue';
}
