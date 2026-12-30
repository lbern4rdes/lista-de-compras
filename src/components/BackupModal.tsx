import React, { useRef, useState } from 'react';
import {
  CircleAlert,
  CircleCheck,
  CirclePlus,
  Download,
  FileJson,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { BackupPayload, Category, ShoppingItem, ShoppingList } from '../types/shopping';
import { storage } from '../utils/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  lists: ShoppingList[];
  categories: Category[];
  items: ShoppingItem[];
  onRestore: (payload: BackupPayload, mode: 'merge' | 'replace') => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  lists,
  categories,
  items,
  onRestore,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validatedData, setValidatedData] = useState<BackupPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    storage.downloadBackupFile(lists, categories, items);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError(null);
    setValidatedData(null);
    setRestored(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      const result = storage.validateBackupJson(content);
      if (!result.isValid || !result.data) {
        setError(result.error || 'Arquivo JSON inválido.');
      } else {
        setValidatedData(result.data);
      }
    };
    reader.onerror = () => setError('Erro ao ler o arquivo selecionado.');
    reader.readAsText(file);
  };

  const handleApplyRestore = (mode: 'merge' | 'replace') => {
    if (!validatedData) return;
    onRestore(validatedData, mode);
    setRestored(true);
    setTimeout(() => {
      setRestored(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="w-full max-w-md max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transition-colors"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <FileJson className="w-4 h-4 text-m3-primary" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Backup e Restauração (.json)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1">
              1. Fazer Backup dos Dados
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Salva todas as suas {lists.length} listas, categorias e itens em um arquivo .json seguro.
            </p>
            <button
              onClick={handleDownload}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200/80 dark:border-emerald-800 rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              Baixar Arquivo JSON de Backup
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-1">
              2. Restaurar de Arquivo JSON
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Selecione um arquivo de backup previamente exportado para restaurar.
            </p>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl transition-colors"
            >
              <Upload className="w-4 h-4" />
              {selectedFile ? selectedFile.name : 'Escolher Arquivo .JSON'}
            </button>

            {error && (
              <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                <CircleAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {validatedData && !error && (
              <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold">
                  <CircleCheck className="w-4 h-4" />
                  <span>Arquivo válido verificado!</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                  Conteúdo: {validatedData.lists.length} listas, {validatedData.categories.length}{' '}
                  categorias, {validatedData.items.length} itens.
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 pt-1">
                  Como deseja restaurar?
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => handleApplyRestore('merge')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors"
                  >
                    <CirclePlus className="w-3.5 h-3.5 text-emerald-600" />
                    Mesclar
                  </button>
                  <button
                    onClick={() => handleApplyRestore('replace')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Substituir
                  </button>
                </div>
              </div>
            )}

            {restored && (
              <div className="mt-3 p-3 bg-emerald-600 text-white rounded-xl text-xs font-bold text-center animate-pulse">
                Restauração concluída com sucesso!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
