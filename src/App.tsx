import React, { useCallback, useEffect, useState } from 'react';
import { AdminUsersModal } from './components/AdminUsersModal';
import { BackupModal } from './components/BackupModal';
import { CategoryModal } from './components/CategoryModal';
import { HomeView } from './components/HomeView';
import { ItemModal } from './components/ItemModal';
import { ListDetailView } from './components/ListDetailView';
import { ListModal } from './components/ListModal';
import { LoginScreen } from './components/LoginScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { TopAppBar } from './components/TopAppBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import type { BackupPayload, Category, ShoppingItem, ShoppingList } from './types/shopping';
import { api, getAuthToken } from './utils/api';
import { formatListForShare } from './utils/formatters';

const ShoppingApp: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();

  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAdminUsersOpen, setIsAdminUsersOpen] = useState(false);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [listToEdit, setListToEdit] = useState<ShoppingList | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<ShoppingItem | null>(null);
  const [defaultCategoryId, setDefaultCategoryId] = useState<string | undefined>(undefined);

  const [shareListTargetId, setShareListTargetId] = useState<string | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const fetchState = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.getState();
      setLists(data.lists);
      setCategories(data.categories);
      setItems(data.items);
    } catch (err) {
      console.error('Erro ao sincronizar estado:', err);
    }
  }, [user]);

  // Initial load + Realtime SSE + 3s fallback sync so changes always appear automatically
  useEffect(() => {
    if (!user) {
      setLists([]);
      setCategories([]);
      setItems([]);
      setActiveListId(null);
      setIsLiveConnected(false);
      return;
    }

    fetchState();

    const token = getAuthToken();
    let eventSource: EventSource | null = null;
    if (token) {
      eventSource = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
      eventSource.addEventListener('connected', () => setIsLiveConnected(true));
      eventSource.addEventListener('sync', () => {
        fetchState();
      });
      eventSource.onerror = () => {
        setIsLiveConnected(false);
      };
    }

    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchState();
      }
    }, 3000);

    return () => {
      eventSource?.close();
      clearInterval(pollInterval);
    };
  }, [user, fetchState]);

  useEffect(() => {
    setSelectedItemIds(new Set());
  }, [activeListId]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500">
        Carregando...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const activeList = lists.find((l) => l.id === activeListId) || null;
  const activeListItems = activeList ? items.filter((i) => i.listId === activeList.id) : [];
  const activeListCategories = activeList
    ? categories.filter((c) => c.listId === activeList.id).sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  const shareTargetList = lists.find((l) => l.id === shareListTargetId) || null;
  const shareText = shareTargetList ? formatListForShare(shareTargetList, categories, items) : '';

  const handleToggleSelectItem = (item: ShoppingItem) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  };

  const handleLongPressItem = (item: ShoppingItem) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (!activeListId) return;
    if (selectedItemIds.size === activeListItems.length) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(activeListItems.map((i) => i.id)));
    }
  };

  const handleDeleteSelected = async () => {
    if (!activeListId || selectedItemIds.size === 0) return;
    if (!confirm(`Deseja excluir os ${selectedItemIds.size} itens selecionados?`)) return;
    const ids = Array.from(selectedItemIds);
    setItems((prev) => prev.filter((i) => !selectedItemIds.has(i.id)));
    setSelectedItemIds(new Set());
    await api.bulkDeleteItems(activeListId, ids);
  };

  const handleBulkToggleCompleted = async (completed: boolean) => {
    if (!activeListId || selectedItemIds.size === 0) return;
    const ids = Array.from(selectedItemIds);
    setItems((prev) =>
      prev.map((item) =>
        selectedItemIds.has(item.id) ? { ...item, isCompleted: completed } : item
      )
    );
    setSelectedItemIds(new Set());
    await api.bulkCompleteItems(activeListId, ids, completed);
  };

  const handleSaveList = async (name: string) => {
    if (listToEdit) {
      setLists((prev) => prev.map((l) => (l.id === listToEdit.id ? { ...l, name } : l)));
      await api.renameList(listToEdit.id, name);
      setListToEdit(null);
    } else {
      const res = await api.createList(name);
      setLists((prev) => [res.list, ...prev]);
      setActiveListId(res.list.id);
    }
  };

  const handleDeleteList = async (list: ShoppingList) => {
    if (!confirm(`Excluir a lista "${list.name}" e todos os itens?`)) return;
    setLists((prev) => prev.filter((l) => l.id !== list.id));
    setCategories((prev) => prev.filter((c) => c.listId !== list.id));
    setItems((prev) => prev.filter((i) => i.listId !== list.id));
    if (activeListId === list.id) setActiveListId(null);
    await api.deleteList(list.id);
  };

  const handleToggleCategoryExpand = async (categoryId: string) => {
    const target = categories.find((c) => c.id === categoryId);
    if (!target) return;
    const nextExpanded = !target.isExpanded;
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, isExpanded: nextExpanded } : c))
    );
    await api.updateCategory(categoryId, { isExpanded: nextExpanded });
  };

  const handleReorderCategories = async (orderedIds: string[]) => {
    if (!activeListId) return;
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    setCategories((prev) =>
      prev.map((c) => (orderMap.has(c.id) ? { ...c, orderIndex: orderMap.get(c.id)! } : c))
    );
    await api.reorderCategories(activeListId, orderedIds);
  };

  const handleSaveCategory = async (data: { name: string; icon: string }) => {
    if (!activeListId) return;
    if (categoryToEdit) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === categoryToEdit.id ? { ...c, name: data.name, icon: data.icon } : c
        )
      );
      await api.updateCategory(categoryToEdit.id, data);
      setCategoryToEdit(null);
    } else {
      const res = await api.createCategory(activeListId, data);
      setCategories((prev) => [...prev, res.category]);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (!confirm(`Excluir categoria "${category.name}" e seus itens?`)) return;
    setCategories((prev) => prev.filter((c) => c.id !== category.id));
    setItems((prev) => prev.filter((i) => i.categoryId !== category.id));
    await api.deleteCategory(category.id);
  };

  const handleToggleItem = async (item: ShoppingItem) => {
    const nextCompleted = !item.isCompleted;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, isCompleted: nextCompleted } : i))
    );
    await api.updateItem(item.id, { isCompleted: nextCompleted });
  };

  const handleSaveItem = async (data: {
    categoryId: string;
    name: string;
    quantity: number;
    unit: string;
    price: number;
  }) => {
    if (!activeListId) return;
    if (itemToEdit) {
      setItems((prev) =>
        prev.map((i) => (i.id === itemToEdit.id ? { ...i, ...data } : i))
      );
      await api.updateItem(itemToEdit.id, data);
      setItemToEdit(null);
    } else {
      const res = await api.createItem(activeListId, data);
      setItems((prev) => [...prev, res.item]);
    }
  };

  const handleDeleteItem = async (item: ShoppingItem) => {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    await api.deleteItem(item.id);
  };

  const handleRestore = async (payload: BackupPayload, mode: 'merge' | 'replace') => {
    await api.restoreBackup(payload, mode);
    await fetchState();
    if (mode === 'replace') setActiveListId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <TopAppBar
        title={activeList ? activeList.name : 'Lista de Compras'}
        subtitle={
          activeList
            ? `${activeListCategories.length} categorias${
                !activeList.isOwner ? ` • Compartilhada por ${activeList.ownerName}` : ''
              }`
            : `Olá, ${user.name}`
        }
        showBack={!!activeList}
        onBack={() => {
          setSelectedItemIds(new Set());
          setActiveListId(null);
        }}
        onShare={activeList ? () => setShareListTargetId(activeList.id) : undefined}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenAdminUsers={user.isAdmin ? () => setIsAdminUsersOpen(true) : undefined}
        onLogout={logout}
        currentUser={user}
        isLiveConnected={isLiveConnected}
        isSelectionMode={selectedItemIds.size > 0}
        selectedCount={selectedItemIds.size}
        totalSelectableCount={activeListItems.length}
        onSelectAll={handleSelectAll}
        onClearSelection={() => setSelectedItemIds(new Set())}
        onDeleteSelected={handleDeleteSelected}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {activeList ? (
          <ListDetailView
            list={activeList}
            categories={categories}
            items={items}
            onToggleCategoryExpand={handleToggleCategoryExpand}
            onReorderCategories={handleReorderCategories}
            onToggleItem={handleToggleItem}
            onEditItemClick={(item) => {
              setItemToEdit(item);
              setDefaultCategoryId(item.categoryId);
              setIsItemModalOpen(true);
            }}
            onDeleteItemClick={handleDeleteItem}
            onAddItemToCategoryClick={(catId) => {
              setItemToEdit(null);
              setDefaultCategoryId(catId);
              setIsItemModalOpen(true);
            }}
            onAddGeneralItemClick={() => {
              setItemToEdit(null);
              setDefaultCategoryId(undefined);
              setIsItemModalOpen(true);
            }}
            onAddCategoryClick={() => {
              setCategoryToEdit(null);
              setIsCategoryModalOpen(true);
            }}
            onEditCategoryClick={(cat) => {
              setCategoryToEdit(cat);
              setIsCategoryModalOpen(true);
            }}
            onDeleteCategoryClick={handleDeleteCategory}
            onShareClick={() => setShareListTargetId(activeList.id)}
            isSelectionMode={selectedItemIds.size > 0}
            selectedItemIds={selectedItemIds}
            onToggleSelectItem={handleToggleSelectItem}
            onLongPressItem={handleLongPressItem}
            onDeleteSelected={handleDeleteSelected}
            onBulkToggleCompleted={handleBulkToggleCompleted}
          />
        ) : (
          <HomeView
            lists={lists}
            categories={categories}
            items={items}
            onSelectList={(id) => setActiveListId(id)}
            onCreateListClick={() => {
              setListToEdit(null);
              setIsListModalOpen(true);
            }}
            onRenameListClick={(list) => {
              setListToEdit(list);
              setIsListModalOpen(true);
            }}
            onDeleteListClick={handleDeleteList}
            onShareListClick={(list) => setShareListTargetId(list.id)}
          />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenBackup={() => setIsBackupOpen(true)}
        totalLists={lists.length}
        totalItems={items.length}
      />

      {user.isAdmin && (
        <AdminUsersModal
          isOpen={isAdminUsersOpen}
          onClose={() => setIsAdminUsersOpen(false)}
          currentUserId={user.id}
        />
      )}

      <ListModal
        isOpen={isListModalOpen}
        onClose={() => {
          setIsListModalOpen(false);
          setListToEdit(null);
        }}
        onSave={handleSaveList}
        listToEdit={listToEdit}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => {
          setIsCategoryModalOpen(false);
          setCategoryToEdit(null);
        }}
        onSave={handleSaveCategory}
        categoryToEdit={categoryToEdit}
      />

      <ItemModal
        isOpen={isItemModalOpen}
        onClose={() => {
          setIsItemModalOpen(false);
          setItemToEdit(null);
          setDefaultCategoryId(undefined);
        }}
        onSave={handleSaveItem}
        categories={activeListCategories}
        defaultCategoryId={defaultCategoryId}
        itemToEdit={itemToEdit}
        onOpenCreateCategory={() => {
          setIsItemModalOpen(false);
          setCategoryToEdit(null);
          setIsCategoryModalOpen(true);
        }}
      />

      <ShareModal
        isOpen={!!shareTargetList}
        onClose={() => setShareListTargetId(null)}
        list={shareTargetList}
        currentUserId={user.id}
        shareText={shareText}
        onShareChanged={fetchState}
      />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        lists={lists}
        categories={categories}
        items={items}
        onRestore={handleRestore}
      />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ShoppingApp />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
