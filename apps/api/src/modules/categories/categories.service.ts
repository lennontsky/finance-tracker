import crypto from 'node:crypto';
import { and, asc, eq } from 'drizzle-orm';
import type {
  CreateCategoryInput,
  FinanceScope,
  TransactionType,
  UpdateCategoryInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { categories } from '../../db/schema.js';

export async function listCategories(
  filterType?: TransactionType,
  scope: FinanceScope = 'personal',
) {
  const conditions = [eq(categories.scope, scope)];
  if (filterType) {
    conditions.push(eq(categories.type, filterType));
  }

  return db.query.categories.findMany({
    where: and(...conditions),
    orderBy: [asc(categories.createdAt)],
  });
}

export async function createCategory(data: CreateCategoryInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const [created] = await db
    .insert(categories)
    .values({
      id,
      name: data.name.trim(),
      color: data.color ?? 'indigo',
      icon: data.icon ?? 'Tag',
      type: data.type ?? 'expense',
      scope: data.scope ?? 'personal',
      isDefault: Boolean(data.isDefault),
      createdAt: now,
    })
    .returning();
  return created;
}

export async function updateCategory(id: string, data: UpdateCategoryInput) {
  const existing = await db.query.categories.findFirst({ where: eq(categories.id, id) });
  if (!existing) return null;

  const [updated] = await db
    .update(categories)
    .set({
      name: data.name !== undefined ? data.name.trim() : existing.name,
      color: data.color ?? existing.color,
      icon: data.icon ?? existing.icon,
      type: data.type ?? existing.type,
      scope: data.scope ?? existing.scope,
      isDefault: data.isDefault !== undefined ? Boolean(data.isDefault) : existing.isDefault,
    })
    .where(eq(categories.id, id))
    .returning();
  return updated;
}

export async function deleteCategory(id: string) {
  const existing = await db.query.categories.findFirst({ where: eq(categories.id, id) });
  if (!existing) return false;
  await db.delete(categories).where(eq(categories.id, id));
  return true;
}
