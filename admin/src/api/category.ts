import type { Transport } from '@kuaixietech/design-core';
import { CATEGORY_CREATE_PATH, CATEGORY_DEACTIVATE_PATH, fetchBusinessPage, type Row } from './business';

export type Category = { id: string; name: string; parentId: string | null; level: 1 | 2 | 3; active: boolean; region: string | null };
export type CategoryNode = Category & { path: string; valid: boolean; available: boolean; depth: number };
export type CategoryCommand = { type: 'create'; name: string; parentId: string | null; level: 1 | 2 | 3 } | { type: 'deactivate'; id: string };
export const categoryErrors = ['ERR:BAD_NAME', 'ERR:BAD_LEVEL', 'ERR:BAD_PARENT', 'ERR:INACTIVE_PARENT', 'ERR:DUPLICATE_NAME', 'ERR:NO_ID', 'ERR:NO_ROW', 'ERR:ACTIVE_DESCENDANT', 'ERR:CATEGORY_REFERENCED', 'ERR:CATEGORY_TREE_INVALID'] as const;
export type CategoryResult = 'OK' | typeof categoryErrors[number];
const exactId = (value: string) => /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
function fromRow(row: Row): Category {
  if (typeof row.id !== 'string' || !exactId(row.id) || typeof row.name !== 'string' || !row.name.trim() || typeof row.active !== 'boolean' || ![1, 2, 3].includes(Number(row.level))) throw new Error('CATEGORY_LIST_INVALID');
  if (row.parent_id !== null && row.parent_id !== undefined && (typeof row.parent_id !== 'string' || !exactId(row.parent_id))) throw new Error('CATEGORY_LIST_INVALID');
  return { id: row.id, name: row.name, parentId: (row.parent_id ?? null) as string | null, level: row.level as Category['level'], active: row.active, region: typeof row.region === 'string' ? row.region : null };
}
export async function fetchCategories(transport: Transport): Promise<Category[]> {
  const entries: Category[] = [];
  const ids = new Set<string>();
  for (let page = 1; page <= 100; page++) {
    const result = await fetchBusinessPage(transport, 'categories', page, 100);
    for (const row of result.rows) {
      const category = fromRow(row);
      if (ids.has(category.id)) throw new Error('CATEGORY_LIST_CHANGED');
      ids.add(category.id); entries.push(category);
    }
    if (!result.hasNext) return entries;
  }
  throw new Error('CATEGORY_LIST_LIMIT');
}
/** Orphans and malformed links remain visible, but cannot serve as parents. */
export function categoryTree(entries: Category[]): CategoryNode[] {
  const byId = new Map(entries.map(c => [c.id, c]));
  if (byId.size !== entries.length) throw new Error('CATEGORY_LIST_CHANGED');
  const resolved = new Map<string, CategoryNode>();
  function resolve(c: Category): CategoryNode {
    const previous = resolved.get(c.id);
    if (previous) return previous;
    const parent = c.parentId ? byId.get(c.parentId) : undefined;
    // Level must decrease on every ancestor edge, so malformed cycles cannot recurse.
    const parentNode = parent && parent.level === c.level - 1 ? resolve(parent) : undefined;
    const valid = c.level === 1 ? c.parentId === null : Boolean(parentNode?.valid);
    const node = { ...c, valid, available: valid && c.active && (c.level === 1 || Boolean(parentNode?.available)), depth: valid ? c.level - 1 : 0, path: valid && parentNode ? `${parentNode.path} / ${c.name}` : c.name };
    resolved.set(c.id, node); return node;
  }
  const children = new Map<string, CategoryNode[]>();
  const roots: CategoryNode[] = [], invalid: CategoryNode[] = [];
  for (const entry of entries) {
    const node = resolve(entry);
    if (!node.valid) invalid.push(node);
    else if (node.parentId === null) roots.push(node);
    else { const group = children.get(node.parentId) ?? []; group.push(node); children.set(node.parentId, group); }
  }
  const output: CategoryNode[] = [];
  const append = (node: CategoryNode) => { output.push(node); for (const child of children.get(node.id) ?? []) append(child); };
  for (const root of roots) append(root);
  return [...output, ...invalid];
}
export function categoryCreate(name: string, parent?: CategoryNode): CategoryCommand {
  const normalized = name.trim();
  if (!normalized || normalized.length > 64) throw new Error('CATEGORY_NAME_INVALID');
  if (parent && (!parent.available || parent.level === 3 || !exactId(parent.id))) throw new Error('CATEGORY_PARENT_INVALID');
  return { type: 'create', name: normalized, parentId: parent?.id ?? null, level: (parent ? parent.level + 1 : 1) as 1 | 2 | 3 };
}
export async function executeCategory(transport: Transport, command: CategoryCommand): Promise<CategoryResult> {
  if (command.type === 'create') {
    if (!command.name.trim() || command.name.length > 64 || ![1, 2, 3].includes(command.level) || (command.level === 1 ? command.parentId !== null : command.parentId === null || !exactId(command.parentId))) throw new Error('CATEGORY_COMMAND_INVALID');
  } else if (!exactId(command.id)) throw new Error('CATEGORY_COMMAND_INVALID');
  const result = command.type === 'create'
    ? await transport({ method: 'POST', path: CATEGORY_CREATE_PATH, body: { name: command.name.trim(), parentId: command.parentId, level: command.level } })
    : await transport({ method: 'POST', path: CATEGORY_DEACTIVATE_PATH, body: { id: command.id } });
  if (result === 'OK' || categoryErrors.some(error => error === result)) return result as CategoryResult;
  throw new Error('CATEGORY_RESULT_UNKNOWN');
}
