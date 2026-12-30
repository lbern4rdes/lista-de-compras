import React, { useRef } from 'react';
import { Check, Circle, CircleCheck, Pen, Trash2 } from 'lucide-react';
import type { ShoppingItem } from '../types/shopping';
import { formatCurrency } from '../utils/formatters';
import { storage } from '../utils/storage';

interface ItemRowProps {
  item: ShoppingItem;
  onToggle: (item: ShoppingItem) => void;
  onEdit: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (item: ShoppingItem) => void;
  onLongPress?: (item: ShoppingItem) => void;
}

export const ItemRow: React.FC<ItemRowProps> = ({
  item,
  onToggle,
  onEdit,
  onDelete,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelect,
  onLongPress,
}) => {
  const subtotal = item.price * (item.quantity > 0 ? item.quantity : 1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressedRef = useRef(false);

  const startPress = () => {
    longPressedRef.current = false;
    timerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      storage.triggerHapticFeedback();
      onLongPress?.(item);
    }, 450);
  };

  const cancelPress = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div
      onClick={(e) => {
        if (longPressedRef.current) {
          e.stopPropagation();
          return;
        }
        e.stopPropagation();
        storage.triggerHapticFeedback();
        if (isSelectionMode) {
          onToggleSelect?.(item);
        } else {
          onToggle(item);
        }
      }}
      onTouchStart={startPress}
      onTouchEnd={cancelPress}
      onTouchMove={cancelPress}
      onMouseDown={startPress}
      onMouseUp={cancelPress}
      onMouseLeave={cancelPress}
      onContextMenu={(e) => {
        e.preventDefault();
        storage.triggerHapticFeedback();
        onLongPress?.(item);
      }}
      className={`group flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl cursor-pointer select-none border ${
        isSelected
          ? 'bg-m3-primary-light border-m3-primary'
          : item.isCompleted
            ? 'bg-slate-100/80 dark:bg-slate-800/30 border-transparent opacity-60'
            : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {isSelectionMode ? (
          <div className="w-7 h-7 flex items-center justify-center shrink-0">
            {isSelected ? (
              <CircleCheck className="w-6 h-6 text-m3-primary fill-current" />
            ) : (
              <Circle className="w-6 h-6 text-slate-300 dark:text-slate-600" />
            )}
          </div>
        ) : (
          <div
            onClick={(e) => {
              e.stopPropagation();
              storage.triggerHapticFeedback();
              onToggle(item);
            }}
            className="w-7 h-7 flex items-center justify-center shrink-0"
          >
            <div
              className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${
                item.isCompleted
                  ? 'bg-m3-primary border-m3-primary text-white'
                  : 'border-slate-300 dark:border-slate-600 bg-transparent group-hover:border-m3-primary'
              }`}
            >
              {item.isCompleted && <Check className="w-4 h-4 stroke-[3]" />}
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-semibold truncate leading-snug ${
              item.isCompleted && !isSelectionMode
                ? 'line-through text-slate-400 dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {item.name}
          </p>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
              {item.unit === 'un' || item.unit === 'x'
                ? `${item.quantity} un`
                : `${item.quantity} ${item.unit}`}
            </span>
            <span>× {formatCurrency(item.price)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span
          className={`text-sm font-extrabold font-mono tabular-nums mr-1 ${
            item.isCompleted && !isSelectionMode
              ? 'text-slate-400 dark:text-slate-500 line-through'
              : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {formatCurrency(subtotal)}
        </span>

        {!isSelectionMode && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(item);
              }}
              className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              title="Editar item"
              aria-label="Editar item"
            >
              <Pen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item);
              }}
              className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
              title="Excluir item"
              aria-label="Excluir item"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
