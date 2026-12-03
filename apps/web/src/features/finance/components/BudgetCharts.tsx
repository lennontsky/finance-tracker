import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Category } from '@finance-tracker/shared';
import { useTheme } from '../../../contexts/ThemeContext';
import { formatCentsToBRL } from '../../../lib/currency';

const PALETTE = [
  '#10b981',
  '#6366f1',
  '#f59e0b',
  '#0ea5e9',
  '#a855f7',
  '#f43f5e',
  '#3b82f6',
  '#f97316',
];

export function BudgetDonutChart({
  categories,
  budgetCaps,
}: {
  categories: Category[];
  budgetCaps: Record<string, number>;
}) {
  const data = categories
    .map((cat, idx) => ({
      name: cat.name,
      value: (budgetCaps[cat.id] || 0) / 100,
      cents: budgetCaps[cat.id] || 0,
      color: PALETTE[idx % PALETTE.length],
    }))
    .filter((d) => d.cents > 0);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-slate-400">
        Defina tetos orçamentários nas categorias para visualizar a distribuição.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val: number) => formatCentsToBRL(Math.round(val * 100))}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BudgetVsActualBarChart({
  categories,
  budgetCaps,
  categoryExpenses,
}: {
  categories: Category[];
  budgetCaps: Record<string, number>;
  categoryExpenses: Record<string, number>;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const data = categories
    .map((cat) => ({
      name: cat.name.length > 12 ? `${cat.name.slice(0, 11)}…` : cat.name,
      Planejado: (budgetCaps[cat.id] || 0) / 100,
      Realizado: (categoryExpenses[cat.id] || 0) / 100,
    }))
    .filter((d) => d.Planejado > 0 || d.Realizado > 0);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-slate-400">
        Nenhum teto ou gasto registrado neste mês ainda.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
          <XAxis dataKey="name" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} />
          <YAxis
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
            tickFormatter={(v) => `R$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
          />
          <Tooltip formatter={(val: number) => formatCentsToBRL(Math.round(val * 100))} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="Planejado" fill="#6366f1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Realizado" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
