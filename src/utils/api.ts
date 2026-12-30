import type { BackupPayload, Category, ShoppingItem, ShoppingList, User } from '../types/shopping';

const TOKEN_KEY = 'm3_shopping_auth_token_v1';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erro na requisição (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  login(cpf: string, password: string) {
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ cpf, password }),
    });
  },
  me() {
    return request<{ user: User }>('/api/auth/me');
  },

  // Users & Admin
  listUsers() {
    return request<{ users: User[] }>('/api/users');
  },
  createUser(payload: { name: string; cpf: string; password: string; isAdmin?: boolean }) {
    return request<{ user: User }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deleteUser(userId: string) {
    return request<{ ok: boolean }>(`/api/admin/users/${userId}`, { method: 'DELETE' });
  },

  // State
  getState() {
    return request<{ lists: ShoppingList[]; categories: Category[]; items: ShoppingItem[] }>(
      '/api/state'
    );
  },

  // Lists
  createList(name: string) {
    return request<{ list: ShoppingList }>('/api/lists', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },
  renameList(listId: string, name: string) {
    return request<{ ok: boolean }>(`/api/lists/${listId}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
  },
  deleteList(listId: string) {
    return request<{ ok: boolean }>(`/api/lists/${listId}`, { method: 'DELETE' });
  },

  // Shares
  shareListWithUser(listId: string, payload: { userId?: string; cpf?: string }) {
    return request<{ sharedUser: { id: string; name: string; cpf: string } }>(
      `/api/lists/${listId}/shares`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },
  removeShare(listId: string, userId: string) {
    return request<{ ok: boolean }>(`/api/lists/${listId}/shares/${userId}`, {
      method: 'DELETE',
    });
  },

  // Categories
  createCategory(listId: string, data: { name: string; icon: string }) {
    return request<{ category: Category }>(`/api/lists/${listId}/categories`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateCategory(categoryId: string, data: Partial<{ name: string; icon: string; isExpanded: boolean }>) {
    return request<{ ok: boolean }>(`/api/categories/${categoryId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  reorderCategories(listId: string, orderedIds: string[]) {
    return request<{ ok: boolean }>(`/api/lists/${listId}/categories/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    });
  },
  deleteCategory(categoryId: string) {
    return request<{ ok: boolean }>(`/api/categories/${categoryId}`, { method: 'DELETE' });
  },

  // Items
  createItem(
    listId: string,
    data: { categoryId: string; name: string; quantity: number; unit: string; price: number }
  ) {
    return request<{ item: ShoppingItem }>(`/api/lists/${listId}/items`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  updateItem(
    itemId: string,
    data: Partial<{
      categoryId: string;
      name: string;
      quantity: number;
      unit: string;
      price: number;
      isCompleted: boolean;
    }>
  ) {
    return request<{ ok: boolean }>(`/api/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  deleteItem(itemId: string) {
    return request<{ ok: boolean }>(`/api/items/${itemId}`, { method: 'DELETE' });
  },
  bulkDeleteItems(listId: string, itemIds: string[]) {
    return request<{ ok: boolean }>(`/api/lists/${listId}/items/bulk-delete`, {
      method: 'POST',
      body: JSON.stringify({ itemIds }),
    });
  },
  bulkCompleteItems(listId: string, itemIds: string[], isCompleted: boolean) {
    return request<{ ok: boolean }>(`/api/lists/${listId}/items/bulk-complete`, {
      method: 'POST',
      body: JSON.stringify({ itemIds, isCompleted }),
    });
  },

  // Backup
  restoreBackup(payload: BackupPayload, mode: 'merge' | 'replace') {
    return request<{ ok: boolean }>('/api/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ payload, mode }),
    });
  },
};
