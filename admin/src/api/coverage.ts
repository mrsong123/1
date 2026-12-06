import type { Transport } from '@kuaixietech/design-core';

export const totalsKeys = [
  'declaredTables', 'createDeclarations', 'controllerMappings', 'platformMappings',
  'businessMappings', 'registeredPages', 'legacyAdminListKinds', 'planItems',
  'duplicateDeclarationTables', 'missingDeclarationCandidates',
] as const;
export const planStatuses = [
  'REUSE_ENTRY', 'REUSE_PARTIAL', 'UNLOCATED_EXACT', 'EXTERNAL_PENDING',
  'DDL_AND_EXTERNAL_GAP', 'CONTRACT_CONFLICT', 'DDL_GAP', 'CONTRACT_GAP',
  'DDL_CONFLICT', 'DEPLOYMENT_GAP', 'FRONTEND_GAP',
] as const;
export const listStatuses = ['VERIFY_DDL_BEFORE_CONSUMPTION', 'REUSE_EXISTING_READ_ENTRY_VERIFY_BEHAVIOR', 'READ_UI_IMPLEMENTED_RUNTIME_PENDING'] as const;
type PlanStatus = typeof planStatuses[number];
type ListStatus = typeof listStatuses[number];
export interface Coverage {
  totals: Record<typeof totalsKeys[number], number>;
  plan: { id: string; goal: string; disposition: PlanStatus; frontend: string }[];
  adminListKinds: { kind: string; disposition: ListStatus }[];
}
function invalid(): never { throw new Error('COVERAGE_CONTRACT_INVALID'); }
function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}
function string(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return invalid();
  return value;
}
function status<T extends string>(value: unknown, options: readonly T[]): T {
  const candidate = options.find(item => item === value);
  return candidate ?? invalid();
}
function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : invalid();
}
export function parseCoverage(value: unknown): Coverage {
  const root = record(value);
  if (root.schemaVersion !== 1 || root.evidence !== 'STATIC_SOURCE_INVENTORY' || root.runtimeVerified !== false) return invalid();
  const rawTotals = record(root.totals);
  const totals = Object.fromEntries(totalsKeys.map(key => {
    const v = rawTotals[key];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) return invalid();
    return [key, v];
  })) as Coverage['totals'];
  const plan = array(root.plan).map(value => {
    const p = record(value);
    return { id: string(p.id), goal: string(p.goal), disposition: status(p.disposition, planStatuses), frontend: string(p.frontend) };
  });
  const adminListKinds = array(root.adminListKinds).map(value => {
    const p = record(value);
    return { kind: string(p.kind), disposition: status(p.disposition, listStatuses) };
  });
  if (plan.length !== totals.planItems || adminListKinds.length !== totals.legacyAdminListKinds ||
      new Set(plan.map(p => p.id)).size !== plan.length ||
      new Set(adminListKinds.map(p => p.kind)).size !== adminListKinds.length ||
      totals.controllerMappings !== totals.platformMappings + totals.businessMappings ||
      totals.createDeclarations < totals.declaredTables ||
      totals.duplicateDeclarationTables > totals.createDeclarations - totals.declaredTables) return invalid();
  return { totals, plan, adminListKinds };
}
export async function fetchCoverage(transport: Transport): Promise<Coverage> {
  return parseCoverage(await transport({ method: 'GET', path: '/api/portal/admin/business-coverage' }));
}
export function filterPlan(plan: Coverage['plan'], keyword: string, disposition: string) {
  const query = keyword.trim().toLocaleLowerCase();
  return plan.filter(p => (!disposition || p.disposition === disposition) &&
    (!query || [p.id, p.goal, p.frontend].some(value => value.toLocaleLowerCase().includes(query))));
}
