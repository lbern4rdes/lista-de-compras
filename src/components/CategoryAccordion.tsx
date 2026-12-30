import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  EllipsisVertical,
  GripVertical,
  PenLine,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Category, ShoppingItem } from '../types/shopping';
import { formatCurrency } from '../utils/formatters';
import { ItemRow } from './ItemRow';

interface CategoryAccordionProps {
  category: Category;
  items: ShoppingItem[];
  totalCategoryItemsCount: number;
  completedCategoryItemsCount: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  onToggleExpand: (categoryId: string) => void;
  onToggleItem: (item: ShoppingItem) => void;
  onEditItem: (item: ShoppingItem) => void;
  onDeleteItem: (item: ShoppingItem) => void;
  onAddItemToCategory: (categoryId: string) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (category: Category) => void;
  isSelectionMode?: boolean;
  selectedItemIds?: Set<string>;
  onToggleSelectItem?: (item: ShoppingItem) => void;
  onLongPressItem?: (item: ShoppingItem) => void;
}

export const CategoryAccordion: React.FC<CategoryAccordionProps> = ({
  category,
  items,
  totalCategoryItemsCount,
  completedCategoryItemsCount,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onToggleExpand,
  onToggleItem,
  onEditItem,
  onDeleteItem,
  onAddItemToCategory,
  onEditCategory,
  onDeleteCategory,
  isSelectionMode = false,
  selectedItemIds = new Set(),
  onToggleSelectItem,
  onLongPressItem,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const isAllCompleted =
    totalCategoryItemsCount > 0 && completedCategoryItemsCount === totalCategoryItemsCount;

  const sortedItems = [...items].sort((a, b) =>
    a.isCompleted === b.isCompleted ? a.createdAt - b.createdAt : a.isCompleted ? 1 : -1
  );
  const categoryTotal = items.reduce(
    (sum, item) => sum + item.price * (item.quantity > 0 ? item.quantity : 1),
    0
  );

  return (
    <div
      draggable={!isSelectionMode}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`rounded-2xl overflow-hidden border ${
        isAllCompleted
          ? 'bg-slate-200/75 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700 grayscale opacity-60'
          : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs'
      }`}
    >
      <div
        onClick={() => onToggleExpand(category.id)}
        className={`flex items-center justify-between px-3 sm:px-4 py-3.5 cursor-pointer select-none ${
          isAllCompleted
            ? 'hover:bg-slate-200/90 dark:hover:bg-slate-800/50'
            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {!isSelectionMode && (
            <div
              className="text-slate-300 dark:text-slate-600 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0"
              title="Arraste para reordenar"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}

          <span className="text-2xl shrink-0 select-none" role="img" aria-label={category.name}>
            {category.icon || '📦'}
          </span>

          <div className="min-w-0 flex-1 pr-1">
            <div className="flex items-center gap-2">
              <h3
                className={`text-sm sm:text-base font-extrabold truncate leading-tight ${
                  isAllCompleted
                    ? 'line-through text-slate-500 dark:text-slate-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {category.name}
              </h3>
              {isAllCompleted && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Concluída
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {completedCategoryItemsCount}/{totalCategoryItemsCount} itens
              {items.length > 0 && ` • ${formatCurrency(categoryTotal)}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {!isSelectionMode && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 mr-1">
              <button
                onClick={onMoveUp}
                disabled={!canMoveUp}
                className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded-md"
                title="Mover para cima"
                aria-label="Mover para cima"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onMoveDown}
                disabled={!canMoveDown}
                className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 rounded-md"
                title="Mover para baixo"
                aria-label="Mover para baixo"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!isSelectionMode && (
            <button
              onClick={() => onAddItemToCategory(category.id)}
              className="w-8 h-8 flex items-center justify-center text-m3-primary hover:bg-m3-primary-light rounded-lg"
              title={`Adicionar item a ${category.name}`}
              aria-label="Adicionar item"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}

          {!isSelectionMode && (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
                aria-label="Opções da categoria"
              >
                <EllipsisVertical className="w-4 h-4" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40 bg-black/10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 py-1 text-xs">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onEditCategory(category);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      Renomear Categoria
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onDeleteCategory(category);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir Categoria
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <button
            onClick={() => onToggleExpand(category.id)}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
            aria-label={category.isExpanded ? 'Recolher categoria' : 'Expandir categoria'}
          >
            <ChevronDown className={`w-4 h-4 ${category.isExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {category.isExpanded && (
        <div className="bg-slate-50/70 dark:bg-slate-950/30 border-t border-slate-200/70 dark:border-slate-800/80 p-2.5 sm:p-3 space-y-2">
          {sortedItems.length === 0 ? (
            <div className="text-center py-6 px-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nenhum item nesta categoria.
              </p>
              {!isSelectionMode && (
                <button
                  onClick={() => onAddItemToCategory(category.id)}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-m3-primary bg-m3-primary-light hover:opacity-90 rounded-xl"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Item
                </button>
              )}
            </div>
          ) : (
            <>
              {sortedItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onToggle={onToggleItem}
                  onEdit={onEditItem}
                  onDelete={onDeleteItem}
                  isSelectionMode={isSelectionMode}
                  isSelected={selectedItemIds.has(item.id)}
                  onToggleSelect={onToggleSelectItem}
                  onLongPress={onLongPressItem}
                />
              ))}
              {!isSelectionMode && (
                <button
                  onClick={() => onAddItemToCategory(category.id)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-m3-primary hover:bg-m3-primary-light rounded-xl"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  Adicionar item em {category.name}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
