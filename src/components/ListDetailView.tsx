import React, { useRef, useState } from 'react';
import { CircleCheck, FolderPlus, Plus, Share2, Trash2, Users } from 'lucide-react';
import type { Category, FinancialStats, ShoppingItem, ShoppingList } from '../types/shopping';
import { CategoryAccordion } from './CategoryAccordion';
import { FinancialSummary } from './FinancialSummary';

interface ListDetailViewProps {
  list: ShoppingList;
  categories: Category[];
  items: ShoppingItem[];
  onToggleCategoryExpand: (categoryId: string) => void;
  onReorderCategories: (orderedIds: string[]) => void;
  onToggleItem: (item: ShoppingItem) => void;
  onEditItemClick: (item: ShoppingItem) => void;
  onDeleteItemClick: (item: ShoppingItem) => void;
  onAddItemToCategoryClick: (categoryId: string) => void;
  onAddGeneralItemClick: () => void;
  onAddCategoryClick: () => void;
  onEditCategoryClick: (category: Category) => void;
  onDeleteCategoryClick: (category: Category) => void;
  onShareClick: () => void;
  isSelectionMode?: boolean;
  selectedItemIds?: Set<string>;
  onToggleSelectItem?: (item: ShoppingItem) => void;
  onLongPressItem?: (item: ShoppingItem) => void;
  onDeleteSelected?: () => void;
  onBulkToggleCompleted?: (completed: boolean) => void;
}

export const ListDetailView: React.FC<ListDetailViewProps> = ({
  list,
  categories,
  items,
  onToggleCategoryExpand,
  onReorderCategories,
  onToggleItem,
  onEditItemClick,
  onDeleteItemClick,
  onAddItemToCategoryClick,
  onAddGeneralItemClick,
  onAddCategoryClick,
  onEditCategoryClick,
  onDeleteCategoryClick,
  onShareClick,
  isSelectionMode = false,
  selectedItemIds = new Set(),
  onToggleSelectItem,
  onLongPressItem,
  onDeleteSelected,
  onBulkToggleCompleted,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const draggedIndexRef = useRef<number | null>(null);

  const listCategories = categories
    .filter((c) => c.listId === list.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const listItems = items.filter((i) => i.listId === list.id);

  const total = listItems.reduce(
    (sum, item) => sum + item.price * (item.quantity > 0 ? item.quantity : 1),
    0
  );
  const completedTotal = listItems
    .filter((i) => i.isCompleted)
    .reduce((sum, item) => sum + item.price * (item.quantity > 0 ? item.quantity : 1), 0);
  const completedCount = listItems.filter((i) => i.isCompleted).length;

  const stats: FinancialStats = {
    total,
    completedTotal,
    remainingTotal: total - completedTotal,
    totalItems: listItems.length,
    completedItems: completedCount,
    percentage: listItems.length > 0 ? (completedCount / listItems.length) * 100 : 0,
  };

  const getFilteredItems = (categoryId: string) => {
    const catItems = listItems.filter((i) => i.categoryId === categoryId);
    if (filter === 'pending') return catItems.filter((i) => !i.isCompleted);
    if (filter === 'completed') return catItems.filter((i) => i.isCompleted);
    return catItems;
  };

  const moveCategory = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= listCategories.length || fromIdx === toIdx) return;
    const ids = listCategories.map((c) => c.id);
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    onReorderCategories(ids);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-28 lg:pb-10">
      {/* Left Sticky Sidebar (Summary + Desktop Actions) */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
        <FinancialSummary stats={stats} />

        {/* Desktop quick actions */}
        {!isSelectionMode && (
          <div className="hidden lg:flex flex-col gap-2.5">
            <button
              onClick={onAddGeneralItemClick}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-m3-primary hover:opacity-95 text-white rounded-xl font-bold text-sm shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Adicionar Novo Item</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onAddCategoryClick}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-m3-primary text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs"
              >
                <FolderPlus className="w-4 h-4 text-m3-primary" />
                <span>Nova Categoria</span>
              </button>
              <button
                onClick={onShareClick}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-m3-primary text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs"
              >
                <Share2 className="w-4 h-4 text-m3-primary" />
                <span>Compartilhar</span>
              </button>
            </div>
          </div>
        )}

        {/* Shared participants info */}
        {(list.sharedWith.length > 0 || !list.isOwner) && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-m3-primary" />
                Participantes
              </span>
              <button
                onClick={onShareClick}
                className="text-[11px] font-bold text-m3-primary hover:underline"
              >
                Gerenciar
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                {list.ownerName} (Dono)
              </span>
              {list.sharedWith.map((u) => (
                <span
                  key={u.id}
                  className="px-2.5 py-1 rounded-lg bg-m3-primary-light text-m3-primary font-semibold"
                >
                  {u.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Column: Filters + Categories */}
      <section className="lg:col-span-8 space-y-4">
        {!isSelectionMode && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-full sm:w-auto">
              <button
                onClick={() => setFilter('all')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 text-xs font-bold rounded-lg ${
                  filter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Todos ({listItems.length})
              </button>
              <button
                onClick={() => setFilter('pending')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 text-xs font-bold rounded-lg ${
                  filter === 'pending'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Falta ({listItems.length - completedCount})
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`flex-1 sm:flex-initial px-3.5 py-2 text-xs font-bold rounded-lg ${
                  filter === 'completed'
                    ? 'bg-white dark:bg-slate-900 text-m3-primary shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                No Carrinho ({completedCount})
              </button>
            </div>

            <button
              onClick={onAddCategoryClick}
              className="lg:hidden flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-m3-primary bg-m3-primary-light hover:opacity-90 rounded-xl"
            >
              <FolderPlus className="w-4 h-4" />
              <span>+ Categoria</span>
            </button>
          </div>
        )}

        {listCategories.length === 0 ? (
          <div className="text-center py-14 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700">
            <span className="text-4xl mb-3 block">📂</span>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
              Nenhuma categoria criada
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-5">
              Adicione categorias como Hortifrúti 🍎 ou Açougue 🥩 para organizar seus itens.
            </p>
            <button
              onClick={onAddCategoryClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-m3-primary text-white rounded-xl text-xs sm:text-sm font-bold hover:opacity-95 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Criar Categoria
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {listCategories.map((category, idx) => {
              const allCatItems = listItems.filter((i) => i.categoryId === category.id);
              const completedCatItems = allCatItems.filter((i) => i.isCompleted).length;
              return (
                <CategoryAccordion
                  key={category.id}
                  category={category}
                  items={getFilteredItems(category.id)}
                  totalCategoryItemsCount={allCatItems.length}
                  completedCategoryItemsCount={completedCatItems}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < listCategories.length - 1}
                  onMoveUp={() => moveCategory(idx, idx - 1)}
                  onMoveDown={() => moveCategory(idx, idx + 1)}
                  onDragStart={() => {
                    draggedIndexRef.current = idx;
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedIndexRef.current !== null && draggedIndexRef.current !== idx) {
                      moveCategory(draggedIndexRef.current, idx);
                    }
                    draggedIndexRef.current = null;
                  }}
                  onToggleExpand={onToggleCategoryExpand}
                  onToggleItem={onToggleItem}
                  onEditItem={onEditItemClick}
                  onDeleteItem={onDeleteItemClick}
                  onAddItemToCategory={onAddItemToCategoryClick}
                  onEditCategory={onEditCategoryClick}
                  onDeleteCategory={onDeleteCategoryClick}
                  isSelectionMode={isSelectionMode}
                  selectedItemIds={selectedItemIds}
                  onToggleSelectItem={onToggleSelectItem}
                  onLongPressItem={onLongPressItem}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Selection Bar OR Mobile FAB */}
      {isSelectionMode ? (
        <div className="fixed bottom-5 inset-x-4 max-w-md mx-auto z-40 flex items-center justify-between gap-2 p-2.5 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700">
          <button
            onClick={() => onBulkToggleCompleted?.(true)}
            disabled={selectedItemIds.size === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
          >
            <CircleCheck className="w-4 h-4 text-m3-primary" />
            <span>Concluir selecionados</span>
          </button>
          <button
            onClick={onDeleteSelected}
            disabled={selectedItemIds.size === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white"
          >
            <Trash2 className="w-4 h-4" />
            <span>Excluir ({selectedItemIds.size})</span>
          </button>
        </div>
      ) : (
        <div className="lg:hidden fixed bottom-5 right-5 z-30 flex items-center gap-2">
          <button
            onClick={onAddGeneralItemClick}
            className="flex items-center gap-2 px-5 py-3.5 bg-m3-primary text-white rounded-2xl font-bold text-sm shadow-xl shadow-slate-950/25"
            aria-label="Adicionar Novo Item"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Novo Item</span>
          </button>
        </div>
      )}
    </div>
  );
};
