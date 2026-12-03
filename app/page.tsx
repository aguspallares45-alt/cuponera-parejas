'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Ticket, History, X, Share2, Heart, Copy, Check } from 'lucide-react';
import { COUPON_TEMPLATES, Category, CouponTemplate } from '@/lib/templates';
import { CouponCard } from '@/components/CouponCard';

interface PersonalCoupon {
  id: string;
  title: string;
  description: string;
  category: Category;
  status: 'active' | 'redeemed';
  redeemedAt?: string;
}

const STORAGE_KEY = 'cuponera_parejas_v1';

function encodePayload(data: unknown): string {
  const json = JSON.stringify(data);
  return btoa(encodeURIComponent(json));
}

function decodePayload<T>(encoded: string): T | null {
  try {
    const json = decodeURIComponent(atob(encoded));
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

function CuponeraContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [coupons, setCoupons] = useState<PersonalCoupon[]>([]);
  const [tab, setTab] = useState<'active' | 'redeemed'>('active');
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('romance');

  useEffect(() => {
    let current: PersonalCoupon[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) current = JSON.parse(raw);
    } catch {
      current = [];
    }

    const sharedParam = searchParams.get('c');
    if (sharedParam) {
      const incoming = decodePayload<PersonalCoupon>(sharedParam);
      if (incoming && incoming.id && incoming.title) {
        const exists = current.some((item) => item.id === incoming.id);
        if (!exists) {
          current = [{ ...incoming, status: 'active', redeemedAt: undefined }, ...current];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
          } catch {
            // Ignorar error de storage
          }
          setToast(`¡Recibiste un cupón: "${incoming.title}"!`);
        } else {
          setToast(`El cupón "${incoming.title}" ya está en tu billetera.`);
        }
        router.replace('/', { scroll: false });
      }
    }

    setCoupons(current);
    setLoaded(true);
  }, [searchParams, router]);

  const saveCoupons = (next: PersonalCoupon[]) => {
    setCoupons(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  const applyTemplate = (tpl: CouponTemplate) => {
    setTitle(tpl.title);
    setDescription(tpl.description);
    setCategory(tpl.category);
  };

  const buildShareUrl = (coupon: PersonalCoupon) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    return `${origin}/?c=${encodePayload(coupon)}`;
  };

  const copyLink = async (coupon: PersonalCoupon) => {
    const url = buildShareUrl(coupon);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(coupon.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setToast(`Link: ${url}`);
    }
  };

  const shareCouponByLink = (coupon: PersonalCoupon) => {
    const shareUrl = buildShareUrl(coupon);
    const msg = encodeURIComponent(
      `🎟️ ¡Te regalé un cupón!\n\n*${coupon.title}*\n${coupon.description ? `"${coupon.description}"\n\n` : '\n'}Abrilo acá para guardarlo: ${shareUrl}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newCoupon: PersonalCoupon = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      category,
      status: 'active',
    };

    saveCoupons([newCoupon, ...coupons]);
    setTitle('');
    setDescription('');
    setCategory('romance');
    setShowCreate(false);
    shareCouponByLink(newCoupon);
  };

  const handleRedeem = async (id: string) => {
    const nowIso = new Date().toISOString();
    const updated = coupons.map((c) =>
      c.id === id ? { ...c, status: 'redeemed' as const, redeemedAt: nowIso } : c
    );
    saveCoupons(updated);
  };

  const visibleCoupons = coupons.filter((c) => c.status === tab);

  if (!loaded) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-600 font-medium">Cargando cuponera...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-24">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3.5">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Heart className="w-4 h-4 fill-rose-600" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 leading-tight">Cuponera de Parejas</h1>
              <p className="text-[11px] text-slate-500">Creá un vale y mandalo por link</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Regalar cupón
          </button>
        </div>

        <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 mt-3 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setTab('active')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" /> Disponibles ({coupons.filter((c) => c.status === 'active').length})
          </button>
          <button
            onClick={() => setTab('redeemed')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'redeemed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Canjeados ({coupons.filter((c) => c.status === 'redeemed').length})
          </button>
        </div>
      </header>

      <section className="max-w-lg mx-auto p-4 space-y-4">
        {toast && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast(null)} className="text-emerald-700 underline ml-2 cursor-pointer">
              Cerrar
            </button>
          </div>
        )}

        {visibleCoupons.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">
              {tab === 'active'
                ? 'Todavía no tenés cupones en tu billetera.'
                : 'Todavía no canjeaste ningún cupón.'}
            </p>
            <p className="text-xs text-slate-500">
              Tocá &ldquo;Regalar cupón&rdquo; para armar uno y enviárselo a tu pareja por WhatsApp.
            </p>
          </div>
        ) : (
          visibleCoupons.map((coupon) => (
            <div key={coupon.id} className="space-y-1.5">
              <CouponCard
                id={coupon.id}
                title={coupon.title}
                description={coupon.description}
                category={coupon.category}
                status={coupon.status}
                isMine={true}
                redeemedAt={coupon.redeemedAt}
                onRedeem={handleRedeem}
              />
              {coupon.status === 'active' && (
                <div className="flex items-center justify-end gap-4 pr-1">
                  <button
                    onClick={() => copyLink(coupon)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    {copiedId === coupon.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar link
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => shareCouponByLink(coupon)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">Regalar Cupón</h2>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Plantillas rápidas (1 clic)
              </p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {COUPON_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="shrink-0 text-left bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 transition cursor-pointer"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Título del cupón</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Masaje de 20 minutos"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detalle o condiciones
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ej: Sin apuros ni celulares."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                >
                  <option value="romance">Romance</option>
                  <option value="comida">Comida</option>
                  <option value="comodin">Comodín</option>
                  <option value="picante">Picante</option>
                  <option value="relax">Relax</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl transition cursor-pointer"
              >
                Guardar y Enviar por WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function CuponeraParejasPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <p className="text-slate-600 font-medium">Cargando cuponera...</p>
        </main>
      }
    >
      <CuponeraContent />
    </Suspense>
  );
}