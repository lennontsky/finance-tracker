import type { BackupData, BackupTablesData, RestoreBackupInput } from '@finance-tracker/shared';
import { db } from '../../db/client.js';
import {
  budgets,
  categories,
  costCenters,
  debts,
  members,
  recurringBills,
  recurringBillSkips,
  transactions,
} from '../../db/schema.js';

function chunk<T>(items: T[], size = 50): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

const tablesInDeleteOrder = [
  transactions,
  debts,
  recurringBillSkips,
  recurringBills,
  budgets,
  categories,
  costCenters,
  members,
];

const tablesInInsertOrder: Array<{
  name: keyof BackupTablesData;
  table: any;
}> = [
  { name: 'members', table: members },
  { name: 'costCenters', table: costCenters },
  { name: 'categories', table: categories },
  { name: 'budgets', table: budgets },
  { name: 'recurringBills', table: recurringBills },
  { name: 'recurringBillSkips', table: recurringBillSkips },
  { name: 'debts', table: debts },
  { name: 'transactions', table: transactions },
];

export async function exportBackup(): Promise<BackupData> {
  const [
    membersData,
    costCentersData,
    categoriesData,
    budgetsData,
    recurringBillsData,
    recurringBillSkipsData,
    debtsData,
    transactionsData,
  ] = await Promise.all([
    db.select().from(members),
    db.select().from(costCenters),
    db.select().from(categories),
    db.select().from(budgets),
    db.select().from(recurringBills),
    db.select().from(recurringBillSkips),
    db.select().from(debts),
    db.select().from(transactions),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      members: membersData as BackupTablesData['members'],
      costCenters: costCentersData as BackupTablesData['costCenters'],
      categories: categoriesData as BackupTablesData['categories'],
      budgets: budgetsData as BackupTablesData['budgets'],
      recurringBills: recurringBillsData as BackupTablesData['recurringBills'],
      recurringBillSkips: recurringBillSkipsData as BackupTablesData['recurringBillSkips'],
      debts: debtsData as BackupTablesData['debts'],
      transactions: transactionsData as BackupTablesData['transactions'],
    },
  };
}

export async function restoreBackup(input: RestoreBackupInput): Promise<{
  mode: 'replace' | 'merge';
  insertedCounts: Record<string, number>;
}> {
  const insertedCounts: Record<string, number> = {};

  await db.transaction(async (tx) => {
    if (input.mode === 'replace') {
      for (const table of tablesInDeleteOrder) {
        await tx.delete(table);
      }
    }

    for (const { name, table } of tablesInInsertOrder) {
      const rows = input.backup.data[name] as unknown[];
      if (!rows || rows.length === 0) {
        insertedCounts[name] = 0;
        continue;
      }

      let count = 0;
      for (const batch of chunk(rows, 50)) {
        if (input.mode === 'merge') {
          const inserted = await tx
            .insert(table)
            .values(batch as any[])
            .onConflictDoNothing()
            .returning({ id: table.id });
          count += inserted.length;
        } else {
          await tx.insert(table).values(batch as any[]);
          count += batch.length;
        }
      }
      insertedCounts[name] = count;
    }
  });

  return { mode: input.mode, insertedCounts };
}
