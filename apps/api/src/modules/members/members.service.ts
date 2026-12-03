import crypto from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import type {
  CreateCostCenterInput,
  CreateMemberInput,
  UpdateCostCenterInput,
  UpdateMemberInput,
} from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import { costCenters, members } from '../../db/schema.js';

export async function listMembers(includeInactive = false) {
  const rows = await db.query.members.findMany({
    orderBy: [asc(members.createdAt)],
  });
  return includeInactive ? rows : rows.filter((m) => m.isActive);
}

export async function createMember(data: CreateMemberInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const [created] = await db
    .insert(members)
    .values({
      id,
      name: data.name.trim(),
      avatarColor: data.avatarColor ?? 'indigo',
      isActive: data.isActive ?? true,
      createdAt: now,
    })
    .returning();
  return created;
}

export async function updateMember(id: string, data: UpdateMemberInput) {
  const existing = await db.query.members.findFirst({ where: eq(members.id, id) });
  if (!existing) return null;

  const [updated] = await db
    .update(members)
    .set({
      name: data.name !== undefined ? data.name.trim() : existing.name,
      avatarColor: data.avatarColor ?? existing.avatarColor,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(members.id, id))
    .returning();
  return updated;
}

export async function deleteMember(id: string) {
  const existing = await db.query.members.findFirst({ where: eq(members.id, id) });
  if (!existing) return false;
  await db.delete(members).where(eq(members.id, id));
  return true;
}

export async function listCostCenters(includeInactive = false) {
  const rows = await db.query.costCenters.findMany({
    orderBy: [asc(costCenters.createdAt)],
  });
  return includeInactive ? rows : rows.filter((c) => c.isActive);
}

export async function createCostCenter(data: CreateCostCenterInput) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const [created] = await db
    .insert(costCenters)
    .values({
      id,
      name: data.name.trim(),
      kind: data.kind ?? 'household',
      icon: data.icon ?? 'Home',
      isActive: data.isActive ?? true,
      createdAt: now,
    })
    .returning();
  return created;
}

export async function updateCostCenter(id: string, data: UpdateCostCenterInput) {
  const existing = await db.query.costCenters.findFirst({ where: eq(costCenters.id, id) });
  if (!existing) return null;

  const [updated] = await db
    .update(costCenters)
    .set({
      name: data.name !== undefined ? data.name.trim() : existing.name,
      kind: data.kind ?? existing.kind,
      icon: data.icon ?? existing.icon,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive,
    })
    .where(eq(costCenters.id, id))
    .returning();
  return updated;
}

export async function deleteCostCenter(id: string) {
  const existing = await db.query.costCenters.findFirst({ where: eq(costCenters.id, id) });
  if (!existing) return false;
  await db.delete(costCenters).where(eq(costCenters.id, id));
  return true;
}
