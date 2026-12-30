import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ShoppingList } from '../types/shopping';

interface ListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
  listToEdit?: ShoppingList | null;
}

export const ListModal: React.FC<ListModalProps> = ({ isOpen, onClose, onSave, listToEdit }) => {
  const [name, setName] = useState('');

  useEffect(() => {
    setName(listToEdit ? listToEdit.name : '');
  }, [isOpen, listToEdit]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div
        className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transition-colors"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {listToEdit ? 'Renomear Lista' : 'Nova Lista de Compras'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSave(name.trim());
            onClose();
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nome da Lista *
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="ex: Supermercado Semanal, Churrasco..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-m3-primary hover:opacity-90 rounded-xl shadow-sm transition-colors"
            >
              {listToEdit ? 'Salvar' : 'Criar Lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
