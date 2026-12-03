'use client';

import { useState } from 'react';
import { CheckCircle2, Sparkles, Clock, Share2, Folder, Trash2 } from 'lucide-react';
import { Category } from '@/lib/templates';

interface CouponProps {
  id: string;
  title: string;
  description: string;
  category: Category;
  folder?: string;
  status: 'active' | 'redeemed';
  isMine: boolean;
  redeemedAt?: string;
  onRedeem?: (id: string) => Promise<void>;
  onDelete?: (id: string) => void;
}

const CATEGORY_STYLES: Record<Category, { bg: string; badge: string; label: string }> = {
  romance: { bg: 'border-rose-200 bg-rose-50/60', badge: 'bg-rose-500 text-white', label: 'Romance' },
  comida: { bg: 'border-amber-200 bg-amber-50/60', badge: 'bg-amber-500 text-white', label: 'Comida' },
  comodin: { bg: 'border-indigo-200 bg-indigo-50/60', badge: 'bg-indigo-600 text-white', label: 'Comodín' },
  picante: { bg: 'border-red-300 bg-red-50/70', badge: 'bg-red-600 text-white', label: 'Picante' },
  relax: { bg: 'border-teal-200 bg-teal-50/60', badge: 'bg-teal-600 text-white', label: 'Relax' },
};

export function CouponCard({
  id,
  title,
  description,
  category,
  folder,
  status,
  isMine,
  redeemedAt,
  onRedeem,
  onDelete,
}: CouponProps) {
  const [loading, setLoading] = useState(false);
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.romance;

  const handleRedeem = async () => {
    if (!onRedeem || loading) return;
    setLoading(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([50, 30, 80]);
    }
    await onRedeem(id);
    setLoading(false);
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(
      `🎟️ ¡Acabo de canjear mi cupón!\n\n*${title}*\n${description ? `"${description}"\n\n` : '\n'}¡Ya sabés qué toca! 😉`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 p-5 transition-all shadow-sm ${style.bg} ${
        status === 'redeemed' ? 'opacity-75 grayscale-[0.3]' : ''
      }`}
    >
      <div className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-r-2 border-inherit" />
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-l-2 border-inherit" />

      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center flex-wrap gap-1.5">
          <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${style.badge}`}>
            {style.label}
          </span>
          {folder && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-white/80 border border-slate-200 px-2 py-0.5 rounded-full">
              <Folder className="w-3 h-3 text-slate-500" /> {folder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {status === 'redeemed' && (
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> CANJEADO
            </span>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(id)}
              title="Eliminar cupón"
              className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white/80 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <h3 className="text-lg font-extrabold text-slate-900 leading-tight">{title}</h3>
      {description && <p className="text-sm text-slate-600 mt-1 mb-4">{description}</p>}

      <div className="border-t-2 border-dashed border-slate-300/80 my-3" />

      <div className="flex items-center justify-between pt-1">
        {status === 'active' && isMine ? (
          <button
            onClick={handleRedeem}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            {loading ? 'Canjeando...' : 'Canjear Cupón Ahora'}
          </button>
        ) : status === 'redeemed' ? (
          <div className="w-full flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {redeemedAt ? new Date(redeemedAt).toLocaleDateString('es-AR') : 'Usado'}
            </span>
            <button
              onClick={shareWhatsApp}
              className="flex items-center gap-1 text-emerald-700 font-semibold hover:underline cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Avisar por WhatsApp
            </button>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-500 italic">Cupón disponible</span>
        )}
      </div>
    </div>
  );
}