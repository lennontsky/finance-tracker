import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { closeDatabase, db } from './client.js';
import { categories, costCenters, members } from './schema.js';

export const DEFAULT_MEMBERS = [
  { name: 'Member A', avatarColor: 'indigo' },
  { name: 'Member B', avatarColor: 'emerald' },
];

export const DEFAULT_COST_CENTERS = [
  { name: 'Casa / Família', kind: 'household' as const, icon: 'Home' },
  { name: 'Pets', kind: 'pet' as const, icon: 'PawPrint' },
];

export const DEFAULT_PERSONAL_CATEGORIES = [
  // Despesas PF
  { name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense' as const, isDefault: true },
  { name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense' as const, isDefault: true },
  { name: 'Pets', color: 'emerald', icon: 'HeartHandshake', type: 'expense' as const, isDefault: true },
  { name: 'Saúde', color: 'rose', icon: 'Activity', type: 'expense' as const, isDefault: true },
  { name: 'Transporte', color: 'blue', icon: 'Car', type: 'expense' as const, isDefault: true },
  { name: 'Lazer', color: 'orange', icon: 'Smile', type: 'expense' as const, isDefault: true },
  { name: 'Família', color: 'purple', icon: 'Users', type: 'expense' as const, isDefault: true },
  { name: 'Outros', color: 'sky', icon: 'Tag', type: 'expense' as const, isDefault: true },

  // Receitas PF
  { name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income' as const, isDefault: true },
  { name: 'Freelance / Extra', color: 'sky', icon: 'Laptop', type: 'income' as const, isDefault: true },
  { name: 'Investimentos', color: 'indigo', icon: 'TrendingUp', type: 'income' as const, isDefault: true },
  { name: 'Reembolsos / Benefícios', color: 'amber', icon: 'Receipt', type: 'income' as const, isDefault: true },
  { name: 'Outros (Receita)', color: 'purple', icon: 'PlusCircle', type: 'income' as const, isDefault: true },
];

export const DEFAULT_BUSINESS_CATEGORIES = [
  { name: 'Faturamento', color: 'emerald', icon: 'TrendingUp', type: 'income' as const, isDefault: true },
  { name: 'Impostos', color: 'rose', icon: 'Receipt', type: 'expense' as const, isDefault: true },
  { name: 'Encargos', color: 'amber', icon: 'FileText', type: 'expense' as const, isDefault: true },
  { name: 'Contador', color: 'indigo', icon: 'Calculator', type: 'expense' as const, isDefault: true },
  { name: 'Despesas operacionais', color: 'sky', icon: 'Briefcase', type: 'expense' as const, isDefault: true },
  { name: 'Retirada / Pró-labore', color: 'purple', icon: 'ArrowRightLeft', type: 'expense' as const, isDefault: true },
];

export async function seedDefaults() {
  const now = new Date().toISOString();

  const existingMembers = await db.query.members.findMany();
  if (existingMembers.length === 0) {
    for (const m of DEFAULT_MEMBERS) {
      await db.insert(members).values({
        id: crypto.randomUUID(),
        name: m.name,
        avatarColor: m.avatarColor,
        isActive: true,
        createdAt: now,
      });
    }
  }

  const existingCostCenters = await db.query.costCenters.findMany();
  if (existingCostCenters.length === 0) {
    for (const cc of DEFAULT_COST_CENTERS) {
      await db.insert(costCenters).values({
        id: crypto.randomUUID(),
        name: cc.name,
        kind: cc.kind,
        icon: cc.icon,
        isActive: true,
        createdAt: now,
      });
    }
  }

  const existingCategories = await db.query.categories.findMany();

  const seedScopeIfMissing = async (
    scope: 'personal' | 'business',
    defaults: Array<{
      name: string;
      color: string;
      icon: string;
      type: 'expense' | 'income';
      isDefault: boolean;
    }>,
  ) => {
    const scopeCats = existingCategories.filter((c) => c.scope === scope);
    const hasExpense = scopeCats.some((c) => c.type === 'expense');
    const hasIncome = scopeCats.some((c) => c.type === 'income');

    const toInsert = defaults.filter((d) => {
      if (scopeCats.length === 0) return true;
      if (d.type === 'expense' && !hasExpense) return true;
      if (d.type === 'income' && !hasIncome) return true;
      return false;
    });

    for (const cat of toInsert) {
      await db.insert(categories).values({
        id: crypto.randomUUID(),
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        type: cat.type,
        scope,
        isDefault: cat.isDefault,
        createdAt: now,
      });
    }
  };

  await seedScopeIfMissing('personal', DEFAULT_PERSONAL_CATEGORIES);
  await seedScopeIfMissing('business', DEFAULT_BUSINESS_CATEGORIES);
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectRun) {
  try {
    await seedDefaults();
    console.info('Finance Tracker default seed applied.');
  } finally {
    await closeDatabase();
  }
}
