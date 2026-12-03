import { z } from 'zod';

export const createMemberSchema = z.object({
  name: z.string().trim().min(1, 'Nome do membro é obrigatório').max(80),
  avatarColor: z.string().trim().min(1).default('indigo'),
  isActive: z.boolean().default(true),
});

export type CreateMemberInput = z.input<typeof createMemberSchema>;

export const updateMemberSchema = createMemberSchema.partial();

export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export const memberSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  avatarColor: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export type Member = z.infer<typeof memberSchema>;

export const costCenterKindSchema = z.enum([
  'household',
  'member',
  'dependent',
  'pet',
  'project',
]);

export type CostCenterKind = z.infer<typeof costCenterKindSchema>;

export const createCostCenterSchema = z.object({
  name: z.string().trim().min(1, 'Nome do centro de custo é obrigatório').max(80),
  kind: costCenterKindSchema.default('household'),
  icon: z.string().trim().min(1).default('Home'),
  isActive: z.boolean().default(true),
});

export type CreateCostCenterInput = z.input<typeof createCostCenterSchema>;

export const updateCostCenterSchema = createCostCenterSchema.partial();

export type UpdateCostCenterInput = z.infer<typeof updateCostCenterSchema>;

export const costCenterSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  kind: costCenterKindSchema,
  icon: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export type CostCenter = z.infer<typeof costCenterSchema>;
