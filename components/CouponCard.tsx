'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Sparkles,
  Clock,
  Share2,
  Folder,
  Trash2,
  Send,
  Pencil,
  MessageSquareHeart,
  X,
} from 'lucide-react';
import { Category } from '@/lib/templates';

interface CouponProps {
  id: string;
  title: string;
  description: string;
  category: Category;
  folder?: string;
  status: 'active' | 'redeemed';
  canRedeem: boolean;
  isMine?: boolean;
  ownershipBadge?: string;
  authorLabel?: string;
  redeemedAt?: string;
  redeemedByLabel?: string;
  redemptionNote?: string;
  onRedeem?: (id: string, note?: string) => Promise<void>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onSendToPartner?: (id: string) => Promise<void>;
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
  canRedeem,
  isMine = false,
  ownershipBadge,
  authorLabel,
  redeemedAt,
  redeemedByLabel,
  redemptionNote,
  onRedeem,
  onEdit,
  onDelete,
  onSendToPartner,
}: CouponProps) {
  const [loading, setLoading] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.romance;

  const confirmRedeem = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onRedeem || loading) return;
    setLoading(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([50, 30, 80]);
    }
    await onRedeem(id, noteInput.trim() || undefined);
    setNoteInput('');
    setShowNoteBox(false);
    setLoading(false);
  };

  const handleSend = async () => {
    if (!onSendToPartner || loading) return;
    setLoading(true);
    await onSendToPartner(id);
    setLoading(false);
  };

  const shareWhatsApp = () => {
    const notePart = redemptionNote ? `\n💬 *"${redemptionNote}"*\n` : '\n';
    const text = encodeURIComponent(
      `🎟️ ¡Acabo de canjear mi cupón!\n\n*${title}*${notePart}${description ? `"${description}"\n\n` : '\n'}¡Ya sabés qué toca! 😉`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const formattedTimestamp = redeemedAt
    ? new Date(redeemedAt).toLocaleString('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : 'Usado';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 p-5 transition-all shadow-sm ${style.bg} ${
        status === 'redeemed' ? 'opacity-80 grayscale-[0.25]' : ''
      }`}
    >
      <div className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-r-2 border-inherit" />
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white border-l-2 border-inherit" />

      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center flex-wrap gap-1.5">
          <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${style.badge}`}>
            {style.label}
          </span>
          {ownershipBadge && (
            <span
              className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${
                isMine
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-rose-100 text-rose-800 border-rose-200'
              }`}
            >
              {ownershipBadge}
            </span>
          )}
          {folder && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-white/80 border border-slate-200 px-2 py-0.5 rounded-full">
              <Folder className="w-3 h-3 text-slate-500" /> {folder}
            </span>
          )}
          {authorLabel && (
            <span className="text-[11px] font-semibold text-slate-600 bg-white/70 px-2 py-0.5 rounded-full">
              {authorLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {status === 'redeemed' && (
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> CANJEADO
            </span>
          )}
          {onEdit && (
            <button
              onClick={() => onEdit(id)}
              title="Editar cupón"
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white/80 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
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
      <p className="text-sm text-slate-600 mt-1 mb-3 min-h-[2.25rem]">{description}</p>

      {status === 'redeemed' && (redeemedByLabel || redemptionNote) && (
        <div className="mb-3 rounded-xl bg-white/85 border border-slate-200/80 p-2.5 space-y-1">
          {redeemedByLabel && (
            <p className="text-[11px] font-bold text-slate-700">{redeemedByLabel}</p>
          )}
          {redemptionNote && (
            <p className="text-xs italic text-slate-800 flex items-start gap-1.5">
              <MessageSquareHeart className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <span>&ldquo;{redemptionNote}&rdquo;</span>
            </p>
          )}
        </div>
      )}

      <div className="border-t-2 border-dashed border-slate-300/80 my-3" />

      <div className="flex flex-col gap-2 pt-1">
        {status === 'active' && canRedeem && !showNoteBox && (
          <button
            onClick={() => setShowNoteBox(true)}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            Canjear Cupón Ahora
          </button>
        )}

        {status === 'active' && canRedeem && showNoteBox && (
          <form onSubmit={confirmRedeem} className="rounded-xl bg-white p-3 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                Nota o reacción al canjear (opcional)
              </label>
              <button
                type="button"
                onClick={() => setShowNoteBox(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder='Ej: "¡Tremenda noche!" o "¿Para hoy?"'
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-3 rounded-lg transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loading ? 'Canjeando...' : 'Confirmar canje'}
            </button>
          </form>
        )}

        {status === 'active' && !canRedeem && (
          <span className="text-xs font-medium text-slate-500 italic text-center py-1">
            Tuyo (creado por vos) · Esperando que lo canjee otro integrante
          </span>
        )}

        {status === 'active' && onSendToPartner && (
          <button
            onClick={handleSend}
            disabled={loading}
            className="w-full flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {loading ? 'Enviando...' : 'Enviar al espacio compartido'}
          </button>
        )}

        {status === 'redeemed' && (
          <div className="w-full flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formattedTimestamp}
            </span>
            <button
              onClick={shareWhatsApp}
              className="flex items-center gap-1 text-emerald-700 font-semibold hover:underline cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Avisar por WhatsApp
            </button>
          </div>
        )}
      </div>
    </div>
  );
}