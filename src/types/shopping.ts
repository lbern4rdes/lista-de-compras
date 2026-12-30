export interface User {
  id: string;
  name: string;
  cpf: string;
  isAdmin: boolean;
  createdAt: number;
}

export interface SharedUserInfo {
  id: string;
  name: string;
  cpf: string;
}

export interface ShoppingList {
  id: string;
  ownerId: string;
  ownerName: string;
  isOwner: boolean;
  name: string;
  createdAt: number;
  updatedAt?: number;
  sharedWith: SharedUserInfo[];
}

export interface Category {
  id: string;
  listId: string;
  name: string;
  icon: string;
  orderIndex: number;
  isExpanded: boolean;
}

export interface ShoppingItem {
  id: string;
  categoryId: string;
  listId: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
  isCompleted: boolean;
  createdAt: number;
}

export interface ItemTemplate {
  name: string;
  defaultUnit: string;
  defaultPrice: number;
  categoryName: string;
  categoryIcon: string;
  usageCount: number;
  lastUsedAt: number;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  appName?: string;
  lists: ShoppingList[];
  categories: Category[];
  items: ShoppingItem[];
  templates?: ItemTemplate[];
}

export interface FinancialStats {
  total: number;
  completedTotal: number;
  remainingTotal: number;
  totalItems: number;
  completedItems: number;
  percentage: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AccentColorOption {
  id: string;
  name: string;
  hex: string;
}
