import React, { useEffect, useState } from 'react';
import {
  Check,
  CircleAlert,
  Copy,
  MessageSquare,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { ShoppingList, User } from '../types/shopping';
import { api } from '../utils/api';
import { formatCpf } from '../utils/cpf';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  list: ShoppingList | null;
  currentUserId: string;
  shareText: string;
  onShareChanged: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  list,
  currentUserId,
  shareText,
  onShareChanged,
}) => {
  const [tab, setTab] = useState<'users' | 'whatsapp'>('users');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen || !list) return;
    setError(null);
    setTab(list.isOwner ? 'users' : 'whatsapp');
    api
      .listUsers()
      .then((res) => setAllUsers(res.users))
      .catch(() => {});
  }, [isOpen, list]);

  if (!isOpen || !list) return null;

  const sharedIds = new Set(list.sharedWith.map((u) => u.id));
  const availableUsers = allUsers.filter(
    (u) => u.id !== currentUserId && u.id !== list.ownerId && !sharedIds.has(u.id)
  );

  const handleAddShare = async () => {
    if (!selectedUserId) return;
    setError(null);
    setBusy(true);
    try {
      await api.shareListWithUser(list.id, { userId: selectedUserId });
      setSelectedUserId('');
      onShareChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveShare = async (userId: string) => {
    setError(null);
    try {
      await api.removeShare(list.id, userId);
      onShareChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-m3-primary" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Compartilhar Lista
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
            <button
              onClick={() => setTab('users')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 ${
                tab === 'users'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Com Usuários ({list.sharedWith.length})</span>
            </button>
            <button
              onClick={() => setTab('whatsapp')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 ${
                tab === 'whatsapp'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Texto / WhatsApp</span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {tab === 'users' ? (
            <>
              {list.isOwner ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Quem tiver acesso pode marcar itens, editar e ver tudo em tempo real sem
                    precisar atualizar a página.
                  </p>
                  <div className="flex gap-2">
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="">
                        {availableUsers.length > 0
                          ? 'Selecione um usuário cadastrado...'
                          : 'Nenhum outro usuário disponível'}
                      </option>
                      {availableUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({formatCpf(u.cpf)})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleAddShare}
                      disabled={!selectedUserId || busy}
                      className="px-4 py-2.5 bg-m3-primary text-white rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300">
                  Esta lista foi compartilhada com você por{' '}
                  <strong className="text-slate-900 dark:text-slate-100">{list.ownerName}</strong>.
                </div>
              )}

              {error && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <CircleAlert className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Pessoas com acesso
                </h3>
                {list.sharedWith.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                    Ainda não compartilhada com outros usuários.
                  </p>
                ) : (
                  list.sharedWith.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {u.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {formatCpf(u.cpf)}
                        </p>
                      </div>
                      {(list.isOwner || u.id === currentUserId) && (
                        <button
                          onClick={() => handleRemoveShare(u.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Remover acesso"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mensagem estruturada por categorias para envio no WhatsApp, Telegram ou SMS:
              </p>
              <pre className="w-full p-4 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-mono text-slate-800 dark:text-slate-200 overflow-y-auto max-h-60 whitespace-pre-wrap select-all">
                {shareText}
              </pre>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={handleCopy}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      <span>Copiar Mensagem</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleWhatsApp}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-m3-primary hover:opacity-90 text-white shadow-sm"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Enviar no WhatsApp</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
