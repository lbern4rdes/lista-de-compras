import React from 'react';
import { Check, Download, Moon, Palette, ShieldCheck, Smartphone, Sun, X } from 'lucide-react';
import { ACCENT_COLORS, useTheme } from '../context/ThemeContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBackup: () => void;
  totalLists: number;
  totalItems: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenBackup,
  totalLists,
  totalItems,
}) => {
  const { theme, setTheme, accentColor, setAccentColor } = useTheme();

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
            <Palette className="w-5 h-5 text-m3-primary" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Configurações
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 text-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Cor Predominante
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                  Substitua o verde padrão pela sua cor preferida
                </p>
              </div>
              <div
                className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center text-white"
                style={{ backgroundColor: accentColor }}
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ACCENT_COLORS.map((option) => {
                const active = accentColor.toLowerCase() === option.hex.toLowerCase();
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAccentColor(option.hex)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800/80 shadow-2xs font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 shadow-2xs"
                      style={{ backgroundColor: option.hex }}
                    />
                    <span className="truncate text-[11px] text-slate-800 dark:text-slate-200">
                      {option.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                title="Escolher cor personalizada"
              />
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                  Cor Personalizada
                </span>
                <span className="text-[10px] font-mono text-slate-400 uppercase">
                  {accentColor}
                </span>
              </div>
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                placeholder="#000000"
                maxLength={7}
                className="w-20 px-2 py-1 text-center font-mono text-xs uppercase bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Tema de Exibição
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all ${
                  theme === 'light'
                    ? 'border-m3-primary bg-m3-primary-light text-slate-900 dark:text-slate-100 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <Sun className="w-5 h-5 text-amber-500" />
                <span>Claro</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all ${
                  theme === 'dark'
                    ? 'border-m3-primary bg-m3-primary-light text-slate-900 dark:text-slate-100 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <Moon className="w-5 h-5 text-indigo-400" />
                <span>Escuro</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('system')}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all ${
                  theme === 'system'
                    ? 'border-m3-primary bg-m3-primary-light text-slate-900 dark:text-slate-100 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <Smartphone className="w-5 h-5 text-slate-500" />
                <span>Sistema</span>
              </button>
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <div className="space-y-3">
            <div className="flex items-start gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <ShieldCheck className="w-5 h-5 text-m3-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  Dados Salvos Localmente
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Todas as suas listas, categorias, itens e preços são salvos na memória local do
                  navegador/aparelho. Nenhum dado sai do seu dispositivo.
                </p>
                <p className="text-[10px] font-mono text-slate-400 mt-1">
                  Atualmente salvo: {totalLists} listas • {totalItems} itens
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                onOpenBackup();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl font-semibold text-slate-800 dark:text-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-m3-primary" />
              <span>Backup / Restaurar JSON</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold bg-m3-primary text-white rounded-xl shadow-xs transition-opacity hover:opacity-90 active:scale-95"
          >
            Concluído
          </button>
        </div>
      </div>
    </div>
  );
};
