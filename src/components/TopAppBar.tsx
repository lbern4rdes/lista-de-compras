import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  EllipsisVertical,
  LogOut,
  Settings,
  Share2,
  ShoppingBag,
  Square,
  SquareCheckBig,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from '../types/shopping';

interface TopAppBarProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  onShare?: () => void;
  onOpenSettings: () => void;
  onOpenBackup: () => void;
  onOpenAdminUsers?: () => void;
  onLogout: () => void;
  currentUser: User;
  isLiveConnected: boolean;
  isSelectionMode?: boolean;
  selectedCount?: number;
  totalSelectableCount?: number;
  onSelectAll?: () => void;
  onClearSelection?: () => void;
  onDeleteSelected?: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  onShare,
  onOpenSettings,
  onOpenBackup,
  onOpenAdminUsers,
  onLogout,
  currentUser,
  isLiveConnected,
  isSelectionMode = false,
  selectedCount = 0,
  totalSelectableCount = 0,
  onSelectAll,
  onClearSelection,
  onDeleteSelected,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  if (isSelectionMode) {
    const allSelected = selectedCount > 0 && selectedCount === totalSelectableCount;
    return (
      <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 select-none">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={onClearSelection}
              className="w-10 h-10 -ml-1 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl shrink-0"
              title="Cancelar seleção"
              aria-label="Cancelar seleção"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-bold text-white truncate">
              {selectedCount} {selectedCount === 1 ? 'item selecionado' : 'itens selecionados'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onSelectAll && (
              <button
                onClick={onSelectAll}
                className="px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 rounded-xl flex items-center gap-1.5"
              >
                {allSelected ? (
                  <SquareCheckBig className="w-4 h-4 text-m3-primary" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
                <span>{allSelected ? 'Desmarcar' : 'Todos'}</span>
              </button>
            )}
            {onDeleteSelected && (
              <button
                onClick={onDeleteSelected}
                disabled={selectedCount === 0}
                className={`px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 ${
                  selectedCount > 0
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Excluir</span>
              </button>
            )}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 select-none">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Back or Brand */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {showBack && onBack ? (
            <button
              onClick={onBack}
              className="w-10 h-10 -ml-1 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl shrink-0"
              title="Voltar às Listas"
              aria-label="Voltar"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-m3-primary text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate tracking-tight leading-tight">
                {title}
              </h1>
              <span
                title={isLiveConnected ? 'Sincronização em tempo real ativa' : 'Reconectando...'}
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  isLiveConnected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isLiveConnected ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                />
                <span className="hidden xs:inline">{isLiveConnected ? 'Ao vivo' : 'Offline'}</span>
              </span>
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate leading-none mt-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onShare && (
            <button
              onClick={onShare}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-m3-primary bg-m3-primary-light hover:opacity-90 rounded-xl"
              title="Compartilhar lista"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
          )}

          {currentUser.isAdmin && onOpenAdminUsers && (
            <button
              onClick={onOpenAdminUsers}
              className="hidden md:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              title="Gerenciar Usuários"
            >
              <Users className="w-4 h-4 text-slate-500" />
              <span>Usuários</span>
            </button>
          )}

          <button
            onClick={onOpenSettings}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            title="Configurações"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>Tema</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 pl-2.5 pr-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Menu da conta"
              aria-label="Mais opções"
            >
              <div className="w-7 h-7 rounded-lg bg-m3-primary-light text-m3-primary font-extrabold text-xs flex items-center justify-center uppercase">
                {currentUser.name.slice(0, 1)}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                {currentUser.name.split(' ')[0]}
              </span>
              <EllipsisVertical className="w-4 h-4 text-slate-400" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-50 bg-black/15"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-12 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 py-1.5 overflow-hidden text-xs">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {currentUser.isAdmin ? 'Administrador' : 'Usuário'}
                    </p>
                  </div>

                  {currentUser.isAdmin && onOpenAdminUsers && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAdminUsers();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <span>Gerenciar Usuários</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Settings className="w-4 h-4 text-m3-primary" />
                    <span>Configurações & Tema</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenBackup();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Backup / Restaurar JSON</span>
                  </button>

                  <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair da conta</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
