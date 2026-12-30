import {
  DEFAULT_CATEGORIES,
  DEFAULT_ITEMS,
  DEFAULT_LISTS,
  DEFAULT_TEMPLATES,
  DEFAULT_UNITS,
} from '../data/defaultData';
import type { BackupPayload, Category, ItemTemplate, ShoppingItem, ShoppingList } from '../types/shopping';

export const STORAGE_KEYS = {
  LISTS: 'm3_shopping_lists_v1',
  CATEGORIES: 'm3_shopping_categories_v1',
  ITEMS: 'm3_shopping_items_v1',
  TEMPLATES: 'm3_shopping_templates_v1',
  CUSTOM_UNITS: 'm3_shopping_custom_units_v1',
  THEME: 'm3_shopping_theme_v1',
  ACCENT_COLOR: 'm3_shopping_accent_color_v1',
} as const;

export const storage = {
  loadData(): { lists: ShoppingList[]; categories: Category[]; items: ShoppingItem[] } {
    try {
      const listsRaw = localStorage.getItem(STORAGE_KEYS.LISTS);
      const categoriesRaw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      const itemsRaw = localStorage.getItem(STORAGE_KEYS.ITEMS);
      return {
        lists: listsRaw ? JSON.parse(listsRaw) : DEFAULT_LISTS,
        categories: categoriesRaw ? JSON.parse(categoriesRaw) : DEFAULT_CATEGORIES,
        items: itemsRaw ? JSON.parse(itemsRaw) : DEFAULT_ITEMS,
      };
    } catch (err) {
      console.error('Error loading data from localStorage, falling back to defaults', err);
      return { lists: DEFAULT_LISTS, categories: DEFAULT_CATEGORIES, items: DEFAULT_ITEMS };
    }
  },

  saveData(lists: ShoppingList[], categories: Category[], items: ShoppingItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.LISTS, JSON.stringify(lists));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
    } catch (err) {
      console.error('Failed to save to localStorage', err);
    }
  },

  loadTemplates(): ItemTemplate[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
      if (raw) return JSON.parse(raw);
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(DEFAULT_TEMPLATES));
      return DEFAULT_TEMPLATES;
    } catch {
      return DEFAULT_TEMPLATES;
    }
  },

  saveTemplate(
    name: string,
    unit?: string,
    price?: number,
    categoryName?: string,
    categoryIcon?: string
  ): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      const templates = storage.loadTemplates();
      const idx = templates.findIndex((t) => t.name.toLowerCase() === trimmed.toLowerCase());
      if (idx >= 0) {
        templates[idx] = {
          ...templates[idx],
          name: trimmed,
          defaultUnit: unit || templates[idx].defaultUnit,
          defaultPrice: price && price > 0 ? price : templates[idx].defaultPrice,
          categoryName: categoryName || templates[idx].categoryName,
          categoryIcon: categoryIcon || templates[idx].categoryIcon,
          usageCount: templates[idx].usageCount + 1,
          lastUsedAt: Date.now(),
        };
      } else {
        templates.push({
          name: trimmed,
          defaultUnit: unit || 'un',
          defaultPrice: price || 0,
          categoryName: categoryName || 'Geral',
          categoryIcon: categoryIcon || '🛒',
          usageCount: 1,
          lastUsedAt: Date.now(),
        });
      }
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    } catch (err) {
      console.error('Failed to save template', err);
    }
  },

  getTemplateSuggestions(query: string): ItemTemplate[] {
    const templates = storage.loadTemplates();
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...templates]
        .sort((a, b) => b.usageCount - a.usageCount || b.lastUsedAt - a.lastUsedAt)
        .slice(0, 8);
    }
    return templates
      .filter((t) => t.name.toLowerCase().includes(q))
      .sort((a, b) => {
        const aStarts = a.name.toLowerCase().startsWith(q);
        const bStarts = b.name.toLowerCase().startsWith(q);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return b.usageCount - a.usageCount;
      })
      .slice(0, 8);
  },

  loadUnits(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_UNITS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem(STORAGE_KEYS.CUSTOM_UNITS, JSON.stringify(DEFAULT_UNITS));
      return DEFAULT_UNITS;
    } catch {
      return DEFAULT_UNITS;
    }
  },

  saveCustomUnit(unit: string): void {
    const normalized = unit.trim().toLowerCase();
    if (!normalized) return;
    try {
      const units = storage.loadUnits();
      if (!units.includes(normalized)) {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_UNITS, JSON.stringify([...units, normalized]));
      }
    } catch (err) {
      console.error('Failed to save custom unit', err);
    }
  },

  exportBackupJson(lists: ShoppingList[], categories: Category[], items: ShoppingItem[]): string {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      appName: 'ListaDeComprasMaterial3',
      lists,
      categories,
      items,
      templates: storage.loadTemplates(),
    };
    return JSON.stringify(payload, null, 2);
  },

  downloadBackupFile(lists: ShoppingList[], categories: Category[], items: ShoppingItem[]): void {
    const json = storage.exportBackupJson(lists, categories, items);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `backup_lista_compras_${dateStr}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  },

  validateBackupJson(rawText: string): { isValid: boolean; data?: BackupPayload; error?: string } {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return { isValid: false, error: 'O arquivo JSON não contém um objeto válido.' };
      }
      if (!Array.isArray(parsed.lists) || !Array.isArray(parsed.categories) || !Array.isArray(parsed.items)) {
        return { isValid: false, error: 'Estrutura inválida: deve conter listas, categorias e itens.' };
      }
      for (const l of parsed.lists) {
        if (!l.id || !l.name) {
          return { isValid: false, error: 'Listas no arquivo possuem formato inválido (faltam id ou name).' };
        }
      }
      for (const c of parsed.categories) {
        if (!c.id || !c.listId || !c.name) {
          return { isValid: false, error: 'Categorias no arquivo possuem formato inválido.' };
        }
      }
      for (const i of parsed.items) {
        if (!i.id || !i.categoryId || !i.listId || !i.name) {
          return { isValid: false, error: 'Itens no arquivo possuem formato inválido.' };
        }
      }
      return { isValid: true, data: parsed as BackupPayload };
    } catch {
      return { isValid: false, error: 'Sintaxe JSON inválida. O arquivo pode estar corrompido.' };
    }
  },

  triggerHapticFeedback(): void {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  },
};
