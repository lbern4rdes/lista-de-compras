import React, { useState } from 'react';
import {
  ChevronRight,
  PenLine,
  Plus,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import type { Category, ShoppingItem, ShoppingList } from '../types/shopping';
import { formatCurrency } from '../utils/formatters';

interface HomeViewProps {
  lists: ShoppingList[];
  categories: Category[];
  items: ShoppingItem[];
  onSelectList: (listId: string) => void;
  onCreateListClick: () => void;
  onRenameListClick: (list: ShoppingList) => void;
  onDeleteListClick: (list: ShoppingList) => void;
  onShareListClick: (list: ShoppingList) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lists,
  categories,
  items,
  onSelectList,
  onCreateListClick,
  onRenameListClick,
  onDeleteListClick,
  onShareListClick,
}) => {
  const [activeTab, setActiveTab] = useState<'mine' | 'shared'>('mine');

  const myLists = lists.filter((l) => l.isOwner);
  const sharedLists = lists.filter((l) => !l.isOwner);
  const visibleLists = activeTab === 'mine' ? myLists : sharedLists;

  return (
    <div className="space-y-6 pb-24 sm:pb-10">
      {/* Top toolbar: Tabs + Create button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 sm:inline-flex gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-2xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('mine')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl ${
              activeTab === 'mine'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-m3-primary" />
            <span>Minhas Listas</span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {myLists.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('shared')}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl ${
              activeTab === 'shared'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 text-m3-primary" />
            <span>Compartilhadas</span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {sharedLists.length}
            </span>
          </button>
        </div>

        <button
          onClick={onCreateListClick}
          className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-m3-primary hover:opacity-95 rounded-xl shadow-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nova Lista</span>
        </button>
      </div>

      {/* Cards Grid or Empty State */}
      {visibleLists.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            {activeTab === 'mine' ? (
              <ShoppingCart className="w-8 h-8" />
            ) : (
              <Users className="w-8 h-8" />
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
            {activeTab === 'mine'
              ? 'Nenhuma lista criada ainda'
              : 'Nenhuma lista compartilhada com você'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6">
            {activeTab === 'mine'
              ? 'Crie sua primeira lista de compras e organize tudo por categorias com valores estimados.'
              : 'Quando alguém compartilhar uma lista com seu usuário, ela aparecerá aqui automaticamente.'}
          </p>
          {activeTab === 'mine' && (
            <button
              onClick={onCreateListClick}
              className="inline-flex items-center gap-2 px-5 py-3 bg-m3-primary text-white rounded-xl text-sm font-bold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Criar Nova Lista
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleLists.map((list) => {
            const listCats = categories.filter((c) => c.listId === list.id);
            const listItems = items.filter((i) => i.listId === list.id);
            const completed = listItems.filter((i) => i.isCompleted);
            const total = listItems.reduce(
              (acc, item) => acc + item.price * (item.quantity > 0 ? item.quantity : 1),
              0
            );
            const pct = listItems.length > 0 ? (completed.length / listItems.length) * 100 : 0;
            const isFinished = listItems.length > 0 && completed.length === listItems.length;

            return (
              <div
                key={list.id}
                onClick={() => onSelectList(list.id)}
                className={`group flex flex-col justify-between bg-white dark:bg-slate-900 border rounded-2xl p-5 cursor-pointer hover:shadow-md hover:border-m3-primary ${
                  isFinished
                    ? 'border-slate-200 dark:border-slate-800 opacity-75'
                    : 'border-slate-200/90 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-m3-primary-light text-m3-primary flex items-center justify-center shrink-0">
                        {list.isOwner ? (
                          <ShoppingBag className="w-5 h-5" />
                        ) : (
                          <Users className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate leading-snug">
                          {list.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {listCats.length} categorias • {listItems.length} itens
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onShareListClick(list)}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-m3-primary hover:bg-m3-primary-light rounded-lg"
                        title="Compartilhar"
                        aria-label="Compartilhar lista"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onRenameListClick(list)}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        title="Renomear"
                        aria-label="Renomear lista"
                      >
                        <PenLine className="w-4 h-4" />
                      </button>
                      {list.isOwner && (
                        <button
                          onClick={() => onDeleteListClick(list)}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          title="Excluir"
                          aria-label="Excluir lista"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Owner / Shared badges */}
                  {!list.isOwner && (
                    <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <Users className="w-3 h-3 text-m3-primary" />
                      <span>Compartilhada por {list.ownerName}</span>
                    </div>
                  )}
                  {list.isOwner && list.sharedWith.length > 0 && (
                    <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-m3-primary-light text-[11px] font-semibold text-m3-primary max-w-full">
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        Com: {list.sharedWith.map((u) => u.name.split(' ')[0]).join(', ')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {completed.length}/{listItems.length} no carrinho
                    </span>
                    <span className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(total)}
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-m3-primary rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-m3-primary pt-0.5">
                    <span>Abrir lista</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile Floating Action Button */}
      <div className="sm:hidden fixed bottom-5 right-5 z-30">
        <button
          onClick={onCreateListClick}
          className="flex items-center gap-2 px-5 py-3.5 bg-m3-primary text-white rounded-2xl font-bold text-sm shadow-xl shadow-slate-950/25"
          aria-label="Criar Nova Lista"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Nova Lista</span>
        </button>
      </div>
    </div>
  );
};
