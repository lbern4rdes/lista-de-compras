import React, { useEffect, useRef, useState } from 'react';
import { FolderPlus, Minus, Plus, Sparkles, X } from 'lucide-react';
import type { Category, ItemTemplate, ShoppingItem } from '../types/shopping';
import { formatCurrency } from '../utils/formatters';
import { storage } from '../utils/storage';

interface ItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    categoryId: string;
    name: string;
    quantity: number;
    unit: string;
    price: number;
  }) => void;
  categories: Category[];
  defaultCategoryId?: string;
  itemToEdit?: ShoppingItem | null;
  onOpenCreateCategory?: () => void;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  isOpen,
  onClose,
  onSave,
  categories,
  defaultCategoryId,
  itemToEdit,
  onOpenCreateCategory,
}) => {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('un');
  const [priceText, setPriceText] = useState('');
  const [suggestions, setSuggestions] = useState<ItemTemplate[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isCustomUnit, setIsCustomUnit] = useState(false);
  const [units, setUnits] = useState<string[]>([]);
  const [prefilled, setPrefilled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUnits(storage.loadUnits());
    if (itemToEdit) {
      setName(itemToEdit.name);
      setCategoryId(itemToEdit.categoryId);
      setQuantity(itemToEdit.quantity);
      setUnit(itemToEdit.unit);
      setPriceText(itemToEdit.price > 0 ? itemToEdit.price.toString() : '');
      setIsCustomUnit(!['un', 'kg', 'g', 'pct', 'L', 'ml', 'cx'].includes(itemToEdit.unit));
      setSuggestions([]);
      setShowSuggestions(false);
      setPrefilled(false);
    } else {
      setName('');
      setCategoryId(defaultCategoryId || categories[0]?.id || '');
      setQuantity(1);
      setUnit('un');
      setPriceText('');
      setIsCustomUnit(false);
      setPrefilled(false);
      setSuggestions(storage.getTemplateSuggestions(''));
    }
  }, [isOpen, itemToEdit, defaultCategoryId, categories]);

  const handleNameChange = (value: string) => {
    setName(value);
    setPrefilled(false);
    setSuggestions(storage.getTemplateSuggestions(value));
    setShowSuggestions(true);
  };

  const applyTemplate = (tpl: ItemTemplate) => {
    setName(tpl.name);
    setUnit(tpl.defaultUnit || 'un');
    if (tpl.defaultPrice > 0) setPriceText(tpl.defaultPrice.toString());
    if (tpl.categoryName) {
      const matched = categories.find(
        (c) => c.name.toLowerCase() === tpl.categoryName.toLowerCase()
      );
      if (matched) setCategoryId(matched.id);
    }
    setShowSuggestions(false);
    setPrefilled(true);
  };

  const adjustQuantity = (delta: number) => {
    const step = unit === 'kg' || unit === 'L' ? 0.5 : 1;
    const next = Math.max(step, Math.round((quantity + delta * step) * 10) / 10);
    setQuantity(next);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="w-full max-w-md max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transition-colors"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {itemToEdit ? 'Editar Item' : 'Adicionar Item'}
            </h2>
            {prefilled && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800">
                <Sparkles className="w-3 h-3" />
                Pré-preenchido
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const parsedPrice = parseFloat(priceText.replace(',', '.')) || 0;
            const chosenCategoryId = categoryId || categories[0]?.id || '';
            const chosenUnit = unit.trim() || 'un';
            storage.saveCustomUnit(chosenUnit);
            const cat = categories.find((c) => c.id === chosenCategoryId);
            storage.saveTemplate(name.trim(), chosenUnit, parsedPrice, cat?.name, cat?.icon);
            onSave({
              categoryId: chosenCategoryId,
              name: name.trim(),
              quantity: quantity > 0 ? quantity : 1,
              unit: chosenUnit,
              price: parsedPrice >= 0 ? parsedPrice : 0,
            });
            onClose();
          }}
          className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
        >
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nome do Item *
            </label>
            <input
              ref={inputRef}
              type="text"
              required
              autoFocus
              placeholder="ex: Leite, Maçã, Picanha, Sabão..."
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="mt-1.5 p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg max-h-48 overflow-y-auto space-y-1 z-30">
                <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-500" />
                  Sugestões Salvas (Toque para pré-preencher)
                </div>
                {suggestions.map((tpl, idx) => (
                  <button
                    key={`${tpl.name}-${idx}`}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/80 active:bg-slate-200 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-base">{tpl.categoryIcon || '🛒'}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {tpl.name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {tpl.categoryName || 'Geral'} • {tpl.defaultUnit}
                        </p>
                      </div>
                    </div>
                    {tpl.defaultPrice > 0 && (
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono tabular-nums ml-2">
                        {formatCurrency(tpl.defaultPrice)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Categoria
              </label>
              {onOpenCreateCategory && (
                <button
                  type="button"
                  onClick={onOpenCreateCategory}
                  className="flex items-center gap-1 text-[11px] font-bold text-m3-primary hover:underline"
                >
                  <Plus className="w-3 h-3 stroke-[2.5]" />
                  Nova Categoria
                </button>
              )}
            </div>
            {categories.length > 0 ? (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-slate-400"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                onClick={onOpenCreateCategory}
                className="w-full py-2.5 px-3 border border-dashed border-m3-primary rounded-xl text-xs font-semibold text-m3-primary flex items-center justify-center gap-1.5 hover:bg-m3-primary-light"
              >
                <FolderPlus className="w-4 h-4" />
                Criar categoria para esta lista
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Quantidade
            </label>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
              <button
                type="button"
                onClick={() => adjustQuantity(-1)}
                className="w-10 h-10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 rounded-lg transition-transform"
              >
                <Minus className="w-4 h-4 stroke-[2.5]" />
              </button>
              <input
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 1)}
                className="flex-1 text-center bg-transparent border-0 text-base font-bold text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
              />
              <button
                type="button"
                onClick={() => adjustQuantity(1)}
                className="w-10 h-10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 rounded-lg transition-transform"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Unidade de Medida
              </label>
              <button
                type="button"
                onClick={() => setIsCustomUnit(!isCustomUnit)}
                className="text-[11px] font-bold text-m3-primary hover:underline"
              >
                {isCustomUnit ? 'Escolher pré-definida' : '+ Digitar personalizada'}
              </button>
            </div>
            {isCustomUnit ? (
              <input
                type="text"
                placeholder="ex: bandeja, fardo, dúzia, lata, pote..."
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-slate-400"
              />
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-slate-50/50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                {units.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      unit === u
                        ? 'bg-m3-primary text-white shadow-2xs font-bold'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Preço Unitário Estimado (R$)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-sm font-semibold text-slate-400">
                R$
              </span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-slate-400"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-m3-primary hover:opacity-90 active:scale-95 rounded-xl shadow-xs transition-all"
            >
              {itemToEdit ? 'Salvar Alterações' : 'Adicionar à Lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
