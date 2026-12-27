import {
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  Category,
  CostCenterKind,
  FinanceScope,
  TransactionType,
} from '@finance-tracker/shared';
import { backupDataSchema } from '@finance-tracker/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { CinematicEffectsSettingsCard } from '../components/effects/CinematicEffectsSettingsCard';
import { useCinematicEffects } from '../contexts/CinematicEffectsContext';
import { useFinanceFilter } from '../contexts/FinanceFilterContext';
import { financeApi } from '../features/finance/api/financeApi';
import {
  useCategories,
  useCostCenters,
  useFinanceMutations,
  useMembers,
} from '../features/finance/hooks/useFinanceData';
import {
  downloadFinanceSpreadsheet,
  parseSpreadsheetWorkbookBuffer,
} from '../lib/spreadsheet';

export function SettingsPage() {
  const { monthYear, setMonthYear } = useFinanceFilter();
  const { triggerEffect } = useCinematicEffects();
  const { data: members = [] } = useMembers(true);
  const { data: costCenters = [] } = useCostCenters(true);
  const { data: pfCategories = [] } = useCategories('personal');
  const { data: bjCategories = [] } = useCategories('business');
  const mutations = useFinanceMutations();

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Members
  const [newMemberName, setNewMemberName] = useState('');

  // Cost Centers
  const [newCcName, setNewCcName] = useState('');
  const [newCcKind, setNewCcKind] = useState<CostCenterKind>('household');

  // Categories
  const [catScope, setCatScope] = useState<FinanceScope>('personal');
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [editCatName, setEditCatName] = useState('');

  // Files
  const xlsxInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');

  const visibleCats = (catScope === 'personal' ? pfCategories : bjCategories).filter(
    (c) => c.type === catType,
  );

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    await mutations.createMember.mutateAsync({ name: newMemberName.trim(), avatarColor: 'indigo' });
    setNewMemberName('');
  }

  async function handleAddCostCenter(e: React.FormEvent) {
    e.preventDefault();
    if (!newCcName.trim()) return;
    await mutations.createCostCenter.mutateAsync({ name: newCcName.trim(), kind: newCcKind });
    setNewCcName('');
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await mutations.createCategory.mutateAsync({
      name: newCatName.trim(),
      scope: catScope,
      type: catType,
      color: catType === 'income' ? 'emerald' : 'indigo',
    });
    setNewCatName('');
  }

  async function handleSaveEditCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCat || !editCatName.trim()) return;
    await mutations.updateCategory.mutateAsync({
      id: editingCat.id,
      data: { name: editCatName.trim() },
    });
    setEditingCat(null);
  }

  async function handleExportXlsx() {
    try {
      setFeedback(null);
      const data = await financeApi.exportSpreadsheet(monthYear, 'personal');
      downloadFinanceSpreadsheet(data, `finance-tracker-${monthYear}.xlsx`);
      setFeedback({
        type: 'success',
        message: `Planilha exportada com ${data.sheets.length} aba(s) mensal(is).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Erro ao exportar .xlsx.' });
    }
  }

  async function handleImportXlsx(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setFeedback(null);
      const buf = await file.arrayBuffer();
      const parsed = parseSpreadsheetWorkbookBuffer(buf, monthYear, 'personal');
      const result = await mutations.importSpreadsheet.mutateAsync(parsed);
      if (result.importedMonths.length > 0 && !result.importedMonths.includes(monthYear)) {
        setMonthYear(result.importedMonths[result.importedMonths.length - 1]);
      }
      setFeedback({
        type: 'success',
        message: `Importação concluída: ${result.totalTransactions} transações em ${result.importedMonths.length} mês(es).`,
      });
      triggerEffect('confetti');
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Falha ao importar .xlsx.' });
    }
  }

  async function handleExportBackupJson() {
    try {
      setFeedback(null);
      const backup = await financeApi.exportBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finance-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', message: 'Backup JSON exportado com sucesso.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Erro ao exportar backup JSON.' });
    }
  }

  async function handleRestoreBackupJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setFeedback(null);
      const raw = JSON.parse(await file.text());
      const parsed = backupDataSchema.safeParse(raw);
      if (!parsed.success) {
        setFeedback({ type: 'error', message: 'Arquivo JSON de backup inválido.' });
        return;
      }
      await mutations.restoreBackup.mutateAsync({ mode: restoreMode, backup: parsed.data });
      setFeedback({
        type: 'success',
        message: `Backup restaurado com sucesso (modo: ${restoreMode === 'replace' ? 'Substituir tudo' : 'Mesclar'}).`,
      });
      triggerEffect('confetti');
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Falha ao restaurar backup.' });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações & Dados</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Gerencie membros, centros de custo, categorias, planilhas .xlsx e backup completo
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="ml-3">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Membros */}
        <Card className="p-4">
          <h2 className="text-base font-semibold">Membros da Família</h2>
          <p className="mb-3 text-xs text-slate-500">
            Perfis usados para atribuir gastos e filtrar a visão
          </p>

          <div className="mb-3 space-y-2">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/50"
              >
                <span className="font-semibold">{m.name}</span>
                <button
                  type="button"
                  onClick={() => void mutations.deleteMember.mutateAsync(m.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Remover membro"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddMember} className="flex gap-2">
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Nome do membro"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" /> Adicionar
            </Button>
          </form>
        </Card>

        {/* Centros de Custo */}
        <Card className="p-4">
          <h2 className="text-base font-semibold">Centros de Custo</h2>
          <p className="mb-3 text-xs text-slate-500">
            Etiquetas opcionais para agrupar despesas (Casa, Pets, Viagens)
          </p>

          <div className="mb-3 space-y-2">
            {costCenters.map((cc) => (
              <div
                key={cc.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div>
                  <span className="font-semibold">{cc.name}</span>
                  <span className="ml-2 text-[11px] text-slate-400">({cc.kind})</span>
                </div>
                <button
                  type="button"
                  onClick={() => void mutations.deleteCostCenter.mutateAsync(cc.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Remover centro de custo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCostCenter} className="flex gap-2">
            <input
              type="text"
              value={newCcName}
              onChange={(e) => setNewCcName(e.target.value)}
              placeholder="Ex: Casa, Pet, Reforma"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <select
              value={newCcKind}
              onChange={(e) => setNewCcKind(e.target.value as CostCenterKind)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="household">Casa</option>
              <option value="pet">Pet</option>
              <option value="dependent">Dependente</option>
              <option value="project">Projeto</option>
            </select>
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" /> Adicionar
            </Button>
          </form>
        </Card>
      </div>

      {/* Categorias PF & PJ */}
      <Card className="p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Categorias Financeiras</h2>
            <p className="text-xs text-slate-500">Crie, renomeie ou remova categorias PF e PJ</p>
          </div>
          <div className="flex gap-2">
            <select
              value={catScope}
              onChange={(e) => setCatScope(e.target.value as FinanceScope)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="personal">Pessoal (PF)</option>
              <option value="business">Empresa (PJ)</option>
            </select>
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as TransactionType)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="expense">Despesas</option>
              <option value="income">Receitas</option>
            </select>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {visibleCats.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
            >
              <span className="font-medium">{cat.name}</span>
              <button
                type="button"
                onClick={() => {
                  setEditingCat(cat);
                  setEditCatName(cat.name);
                }}
                className="text-slate-400 hover:text-emerald-600"
                title="Renomear"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => void mutations.deleteCategory.mutateAsync(cat.id)}
                className="text-slate-400 hover:text-rose-600"
                title="Excluir"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="flex max-w-md gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nome da nova categoria..."
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          />
          <Button type="submit">
            <Plus className="h-3.5 w-3.5" /> Criar Categoria
          </Button>
        </form>
      </Card>

      {/* Planilha & Backup JSON */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Planilha Mensal (.xlsx)
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Exporte ou importe abas mensais com orçamento, dívidas e transações PF
          </p>
          <input
            ref={xlsxInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImportXlsx}
            className="hidden"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={handleExportXlsx}>
              <Download className="h-4 w-4" /> Exportar (.xlsx)
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => xlsxInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" /> Importar (.xlsx)
            </Button>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-base font-semibold">Backup & Restauração (JSON)</h2>
          <p className="mb-4 text-xs text-slate-500">
            Exporta todas as 8 tabelas do banco em JSON local para segurança ou migração
          </p>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreBackupJson}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={handleExportBackupJson}>
              <Download className="h-4 w-4" /> Baixar Backup JSON
            </Button>
            <select
              value={restoreMode}
              onChange={(e) => setRestoreMode(e.target.value as 'merge' | 'replace')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="merge">Modo: Mesclar novos</option>
              <option value="replace">Modo: Substituir tudo</option>
            </select>
            <Button
              type="button"
              variant="secondary"
              onClick={() => backupInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" /> Restaurar JSON
            </Button>
          </div>
        </Card>
      </div>

      {/* Easter Egg: Efeitos Cinematográficos & Créditos Open Source */}
      <CinematicEffectsSettingsCard />

      {/* Modal Renomear Categoria */}
      <Modal
        open={Boolean(editingCat)}
        onClose={() => setEditingCat(null)}
        title="Renomear Categoria"
      >
        <form onSubmit={handleSaveEditCategory} className="space-y-4">
          <input
            type="text"
            required
            value={editCatName}
            onChange={(e) => setEditCatName(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingCat(null)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
