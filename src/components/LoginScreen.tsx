import React, { useState } from 'react';
import { CircleAlert, KeyRound, LogIn, ShoppingBag, Users, Wifi, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCpf, stripCpf } from '../utils/cpf';

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = stripCpf(cpf);
    if (digits.length !== 11) {
      setError('Digite um CPF válido com 11 números.');
      return;
    }
    if (!password) {
      setError('Digite sua senha.');
      return;
    }

    setSubmitting(true);
    try {
      await login(digits, password);
    } catch (err) {
      setError((err as Error).message || 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-900/5 dark:shadow-none border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {/* Left brand panel (desktop) */}
        <div className="hidden lg:flex flex-col justify-between p-10 bg-m3-primary text-white relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-72 h-72 rounded-full bg-black/10 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight leading-none">Lista de Compras</p>
              <p className="text-xs text-white/75 mt-1">Colaborativa em tempo real</p>
            </div>
          </div>

          <div className="relative z-10 space-y-5 my-10">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
              Organize suas compras junto com quem você quiser.
            </h2>
            <p className="text-sm text-white/85 leading-relaxed">
              Crie listas por categoria, acompanhe o valor no carrinho e compartilhe com sua família
              ou equipe com atualização automática.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15">
              <Users className="w-4 h-4 mb-1.5" />
              <p className="font-bold">Listas Compartilhadas</p>
              <p className="text-white/75 text-[11px] mt-0.5">Editem juntos simultaneamente</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15">
              <Wifi className="w-4 h-4 mb-1.5" />
              <p className="font-bold">Tempo Real</p>
              <p className="text-white/75 text-[11px] mt-0.5">Marcou, atualiza na hora</p>
            </div>
          </div>
        </div>

        {/* Right login form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="lg:hidden flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-2xl bg-m3-primary text-white flex items-center justify-center shadow-sm">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                Lista de Compras
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Web App colaborativo
              </p>
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              Entrar na sua conta
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Informe seu CPF e senha para continuar
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                CPF
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="username"
                  required
                  placeholder="000.000.000-00"
                  value={cpf}
                  onChange={(e) => setCpf(formatCpf(e.target.value))}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Senha
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                <CircleAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 text-sm font-bold text-white bg-m3-primary hover:opacity-95 active:scale-[0.99] disabled:opacity-60 rounded-xl shadow-md shadow-emerald-900/10"
            >
              <LogIn className="w-4 h-4" />
              <span>{submitting ? 'Entrando...' : 'Entrar'}</span>
            </button>
          </form>

          <div className="mt-6 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <p className="font-bold text-slate-700 dark:text-slate-300 mb-0.5">
              Acesso Administrador inicial
            </p>
            <p className="font-mono text-[11px]">CPF: 000.000.000-00 • Senha: admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
};
