import * as XLSX from 'xlsx';
import type {
  ExportSpreadsheetResponse,
  FinanceScope,
  ImportSpreadsheetInput,
  PaymentMethod,
  SpreadsheetBudget,
  SpreadsheetCategoryBudget,
  SpreadsheetDebtRow,
  SpreadsheetRow,
  SpreadsheetSheet,
  TransactionType,
} from '@finance-tracker/shared';
import { getCurrentMonthYear } from '@finance-tracker/shared';

export const SPREADSHEET_HEADERS = [
  'Data',
  'Tipo',
  'Categoria',
  'Descrição',
  'Valor (R$)',
  'Forma de Pagamento',
  'Membro',
] as const;

export const SPREADSHEET_BUDGET_HEADERS = [
  'ORÇAMENTO DO MÊS',
  'Categoria / Item',
  'Valor Planejado (R$)',
  'Realizado (R$)',
] as const;

export const SPREADSHEET_DEBT_HEADERS = [
  'DÍVIDAS E PARCELAMENTOS',
  'Credor',
  'Categoria',
  'Valor Parcela (R$)',
  'Parcela',
  'Dia Vencimento',
  'Status no Mês',
] as const;

const PAYMENT_TO_LABEL: Record<PaymentMethod, string> = {
  pix: 'PIX',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  meal_voucher: 'Vale Refeição',
  cash: 'Dinheiro',
};

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function formatMonthYearLabel(monthYear: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYear);
  if (!match) return monthYear;
  const year = match[1];
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  return `${MONTH_NAMES_PT[monthIdx] || match[2]} ${year}`;
}

export function parseCurrencyToCents(raw: unknown): number {
  if (typeof raw === 'number') {
    return raw > 0 ? Math.round(raw * 100) : 0;
  }
  if (typeof raw !== 'string') return 0;

  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
}

export function parseInstallmentFraction(raw: unknown): {
  currentInstallment: number;
  totalInstallments: number;
} {
  const str = String(raw ?? '').trim();
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(str);
  if (match) {
    const current = Math.max(1, Number.parseInt(match[1], 10) || 1);
    const total = Math.max(current, Number.parseInt(match[2], 10) || current);
    return { currentInstallment: current, totalInstallments: total };
  }
  const single = Number.parseInt(str, 10);
  if (!Number.isNaN(single) && single > 0) {
    return { currentInstallment: 1, totalInstallments: single };
  }
  return { currentInstallment: 1, totalInstallments: 1 };
}

export function parseTransactionType(raw: unknown): TransactionType {
  const normalized = String(raw ?? '').trim().toLowerCase();
  if (normalized === 'receita' || normalized === 'income' || normalized === 'entrada') {
    return 'income';
  }
  return 'expense';
}

export function parsePaymentMethod(raw: unknown): PaymentMethod {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('credito') || normalized === 'credit_card') return 'credit_card';
  if (normalized.includes('debito') || normalized === 'debit_card') return 'debit_card';
  if (normalized.includes('vale') || normalized === 'vr' || normalized === 'va' || normalized === 'meal_voucher') {
    return 'meal_voucher';
  }
  if (normalized.includes('dinheiro') || normalized === 'cash') return 'cash';
  return 'pix';
}

export function parseSpreadsheetDate(raw: unknown, fallbackMonthYear: string): string {
  if (typeof raw === 'number' && raw > 0) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + raw * 86400000);
    return date.toISOString().slice(0, 10);
  }
  const str = String(raw ?? '').trim();
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  return `${fallbackMonthYear}-01`;
}

export function buildSpreadsheetWorkbook(data: ExportSpreadsheetResponse): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const sheets =
    data.sheets.length > 0
      ? data.sheets
      : [{ monthYear: getCurrentMonthYear(), rows: [] }];

  for (const sheet of sheets) {
    const aoa: Array<Array<string | number>> = [];

    if (sheet.budget) {
      aoa.push([...SPREADSHEET_BUDGET_HEADERS]);
      aoa.push([
        'Renda Prevista',
        'Meta Familiar',
        Number(((sheet.budget.totalIncomeTarget || 0) / 100).toFixed(2)),
        '',
      ]);
      for (const cb of sheet.budget.categoryBudgets) {
        aoa.push([
          'Teto Categoria',
          cb.categoryName,
          Number((cb.plannedAmount / 100).toFixed(2)),
          Number(((cb.actualAmount || 0) / 100).toFixed(2)),
        ]);
      }
      aoa.push([]);
    }

    if (sheet.debts && sheet.debts.length > 0) {
      aoa.push([...SPREADSHEET_DEBT_HEADERS]);
      for (const d of sheet.debts) {
        aoa.push([
          d.title,
          d.creditor,
          d.categoryName,
          Number((d.installmentAmount / 100).toFixed(2)),
          `${d.currentInstallment}/${d.totalInstallments}`,
          d.dueDay,
          d.status === 'paid' ? 'Pago' : 'Pendente',
        ]);
      }
      aoa.push([]);
    }

    aoa.push([...SPREADSHEET_HEADERS]);
    for (const row of sheet.rows) {
      const [y, m, d] = row.date.split('-');
      aoa.push([
        `${d}/${m}/${y}`,
        row.type === 'income' ? 'Receita' : 'Despesa',
        row.categoryName,
        row.description,
        Number((row.amount / 100).toFixed(2)),
        PAYMENT_TO_LABEL[row.paymentMethod] || 'PIX',
        row.memberName || '',
      ]);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, sheet.monthYear);
  }

  return wb;
}

export function downloadFinanceSpreadsheet(
  data: ExportSpreadsheetResponse,
  filename = 'finance-tracker.xlsx',
): void {
  const wb = buildSpreadsheetWorkbook(data);
  XLSX.writeFile(wb, filename);
}

export function parseSpreadsheetWorkbookBuffer(
  buffer: ArrayBuffer,
  fallbackMonthYear: string = getCurrentMonthYear(),
  scope: FinanceScope = 'personal',
): ImportSpreadsheetInput {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheets: SpreadsheetSheet[] = [];

  for (const sheetName of wb.SheetNames) {
    const monthYear = /^\d{4}-\d{2}$/.test(sheetName.trim())
      ? sheetName.trim()
      : fallbackMonthYear;
    const ws = wb.Sheets[sheetName];
    const aoa = XLSX.utils.sheet_to_json<Array<unknown>>(ws, { header: 1, defval: '' });

    let budget: SpreadsheetBudget | undefined;
    const categoryBudgets: SpreadsheetCategoryBudget[] = [];
    let totalIncomeTarget = 0;
    const debtsList: SpreadsheetDebtRow[] = [];
    const rows: SpreadsheetRow[] = [];

    let section: 'none' | 'budget' | 'debts' | 'transactions' = 'none';

    for (const rawRow of aoa) {
      const cells = rawRow.map((c) => String(c ?? '').trim());
      const first = cells[0] || '';
      if (cells.every((c) => c === '')) {
        section = 'none';
        continue;
      }

      if (first === SPREADSHEET_BUDGET_HEADERS[0]) {
        section = 'budget';
        continue;
      }
      if (first === SPREADSHEET_DEBT_HEADERS[0]) {
        section = 'debts';
        continue;
      }
      if (first === SPREADSHEET_HEADERS[0]) {
        section = 'transactions';
        continue;
      }

      if (section === 'budget') {
        const planned = parseCurrencyToCents(rawRow[2]);
        if (first.toLowerCase().includes('renda')) {
          totalIncomeTarget = planned;
        } else if (cells[1]) {
          categoryBudgets.push({ categoryName: cells[1], plannedAmount: planned });
        }
        budget = { totalIncomeTarget, categoryBudgets };
      } else if (section === 'debts') {
        const installmentAmount = parseCurrencyToCents(rawRow[3]);
        if (first && cells[1] && installmentAmount > 0) {
          const frac = parseInstallmentFraction(rawRow[4]);
          debtsList.push({
            title: first,
            creditor: cells[1],
            categoryName: cells[2] || 'Outros',
            installmentAmount,
            currentInstallment: frac.currentInstallment,
            totalInstallments: frac.totalInstallments,
            dueDay: Math.min(31, Math.max(1, Number.parseInt(cells[5], 10) || 10)),
            status: cells[6]?.toLowerCase() === 'pago' ? 'paid' : 'pending',
          });
        }
      } else if (section === 'transactions' || /^\d{2}\/\d{2}\/\d{4}$|^\d{4}-\d{2}-\d{2}/.test(first)) {
        const amount = parseCurrencyToCents(rawRow[4]);
        if (amount <= 0 || !cells[3]) continue;
        rows.push({
          date: parseSpreadsheetDate(rawRow[0], monthYear),
          type: parseTransactionType(rawRow[1]),
          categoryName: cells[2] || 'Outros',
          description: cells[3],
          amount,
          paymentMethod: parsePaymentMethod(rawRow[5]),
          memberName: cells[6] || undefined,
        });
      }
    }

    sheets.push({
      monthYear,
      ...(budget ? { budget } : {}),
      ...(debtsList.length > 0 ? { debts: debtsList } : {}),
      rows,
    });
  }

  return { scope, sheets };
}
