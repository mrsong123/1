import type { Transport } from '@kuaixietech/design-core';
import { PRODUCT_INSPECT_PATH, SKU_ALLOCATIONS_PATH, pageSizes, type PageSize } from './business';

export type ProductInspection = {
  product: { id: string; owner_id: string; name: string; spu_code: string | null; category_id: string | null; category_name: string | null; region: string; price: string; stock: number; status: string; deleted_flag: boolean; stock_warn: number; ship_mode: string; stock_count_mode: string; created_at: string | null; updated_at: string | null; held_stock: number; booked_stock: number };
  skus: { id: string; product_id: string; sku_code: string | null; spec_values_json: string; price: string; stock: number; status: string; sales_count: number; region_count: number; region_stock: number; channel_count: number; channel_stock: number }[];
  hasNext: boolean;
};
const invalid = (): never => { throw new Error('PRODUCT_INSPECTION_CONTRACT_INVALID'); };
function record(value: unknown): Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid(); return value as Record<string, unknown>; }
function string(value: unknown): string { if (typeof value !== 'string' || !value.trim()) return invalid(); return value; }
function nullable(value: unknown): string | null { return value === null || value === undefined ? null : typeof value === 'string' ? value : invalid(); }
function integer(value: unknown): number { if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) return invalid(); return value; }
function money(value: unknown): string { const amount = typeof value === 'number' || typeof value === 'string' ? String(value) : ''; if (!/^\d+(?:\.\d+)?$/.test(amount) || !Number.isFinite(Number(amount))) return invalid(); return amount; }
function flag(value: unknown): boolean { if (value === true || value === 1 || value === '1') return true; if (value === false || value === 0 || value === '0') return false; return invalid(); }
function specs(value: unknown): string {
  let decoded: unknown = value;
  if (typeof value === 'string') { try { decoded = JSON.parse(value); } catch { return invalid(); } }
  const fields = record(decoded);
  if (Object.values(fields).some(item => typeof item !== 'string')) return invalid();
  return JSON.stringify(fields);
}
export function parseProductInspection(value: unknown, id: string, size: number): ProductInspection {
  const data = record(value); const p = record(data.product);
  const categoryId = nullable(p.category_id);
  if (p.id !== id || (categoryId !== null && (!/^[1-9]\d{0,18}$/.test(categoryId) || BigInt(categoryId) > 9223372036854775807n))) return invalid();
  if (!Array.isArray(data.skus) || data.skus.length > size || typeof data.hasNext !== 'boolean' || (data.hasNext && data.skus.length !== size)) return invalid();
  const ids = new Set<string>();
  const skus = data.skus.map(item => {
    const s = record(item); const skuId = string(s.id);
    if (s.product_id !== id || ids.has(skuId)) return invalid(); ids.add(skuId);
    return { id: skuId, product_id: id, sku_code: nullable(s.sku_code), spec_values_json: specs(s.spec_values_json), price: money(s.price), stock: integer(s.stock), status: string(s.status), sales_count: integer(s.sales_count), region_count: integer(s.region_count), region_stock: integer(s.region_stock), channel_count: integer(s.channel_count), channel_stock: integer(s.channel_stock) };
  });
  return { product: { id, owner_id: string(p.owner_id), name: string(p.name), spu_code: nullable(p.spu_code), category_id: categoryId, category_name: nullable(p.category_name), region: string(p.region), price: money(p.price), stock: integer(p.stock), status: string(p.status), deleted_flag: flag(p.deleted_flag), stock_warn: integer(p.stock_warn), ship_mode: string(p.ship_mode), stock_count_mode: string(p.stock_count_mode), created_at: nullable(p.created_at), updated_at: nullable(p.updated_at), held_stock: integer(p.held_stock), booked_stock: integer(p.booked_stock) }, skus, hasNext: data.hasNext };
}
export async function fetchProductInspection(transport: Transport, id: string, page: number, size: PageSize) {
  if (!id.trim() || id.length > 36 || !Number.isSafeInteger(page) || page < 1 || !pageSizes.includes(size) || (page - 1) * size > 2147483647 - size) throw new Error('PRODUCT_INSPECTION_REQUEST_INVALID');
  const data = await transport({ method: 'POST', path: PRODUCT_INSPECT_PATH, body: { id, limit: size, offset: (page - 1) * size } });
  return parseProductInspection(data, id, size);
}
export function allocationState(sku: ProductInspection['skus'][number], kind: 'region' | 'channel'): 'unconfigured' | 'consistent' | 'mismatch' {
  const count = kind === 'region' ? sku.region_count : sku.channel_count;
  const stock = kind === 'region' ? sku.region_stock : sku.channel_stock;
  if (count === 0) return stock === 0 ? 'unconfigured' : 'mismatch';
  return (kind === 'region' ? stock === sku.stock : stock <= sku.stock) ? 'consistent' : 'mismatch';
}
/** Matches the existing shop low-stock quantity rule, excluding its merchant alert suppression policy. */
export function inventoryThreshold(product: ProductInspection['product']): 'notListed' | 'thresholdReached' | 'aboveThreshold' {
  if (product.deleted_flag || product.status !== 'on') return 'notListed';
  return product.stock - product.booked_stock <= product.stock_warn ? 'thresholdReached' : 'aboveThreshold';
}
export type AllocationKind = 'region' | 'channel';
export type SkuAllocations = { productId: string; skuId: string; kind: AllocationKind; rows: { id: string; sku_id: string; allocation_code: string; stock: number }[]; hasNext: boolean };
export function parseSkuAllocations(value: unknown, productId: string, skuId: string, kind: AllocationKind, size: number): SkuAllocations {
  const data = record(value);
  if (data.productId !== productId || data.skuId !== skuId || data.kind !== kind || !Array.isArray(data.rows) || data.rows.length > size || typeof data.hasNext !== 'boolean' || (data.hasNext && data.rows.length !== size)) return invalid();
  const ids = new Set<string>(), codes = new Set<string>();
  const rows = data.rows.map(item => {
    const row = record(item); const id = string(row.id); const code = string(row.allocation_code);
    if (row.sku_id !== skuId || ids.has(id) || codes.has(code)) return invalid();
    ids.add(id); codes.add(code); return { id, sku_id: skuId, allocation_code: code, stock: integer(row.stock) };
  });
  return { productId, skuId, kind, rows, hasNext: data.hasNext };
}
export async function fetchSkuAllocations(transport: Transport, productId: string, skuId: string, kind: AllocationKind, page: number, size: PageSize) {
  if (!productId.trim() || productId.length > 36 || !skuId.trim() || skuId.length > 36 || !['region', 'channel'].includes(kind) || !Number.isSafeInteger(page) || page < 1 || !pageSizes.includes(size) || (page - 1) * size > 2147483647 - size) throw new Error('SKU_ALLOCATION_REQUEST_INVALID');
  const data = await transport({ method: 'POST', path: SKU_ALLOCATIONS_PATH, body: { productId, skuId, kind, limit: size, offset: (page - 1) * size } });
  return parseSkuAllocations(data, productId, skuId, kind, size);
}
