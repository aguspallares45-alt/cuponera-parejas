'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Plus,
  Ticket,
  History,
  X,
  Share2,
  Heart,
  Copy,
  Check,
  FolderPlus,
  Folder,
  Mail,
} from 'lucide-react';
import { COUPON_TEMPLATES, Category, CouponTemplate } from '@/lib/templates';
import { CouponCard } from '@/components/CouponCard';

interface PersonalCoupon {
  id: string;
  title: string;
  description: string;
  category: Category;
  folder?: string;
  status: 'active' | 'redeemed';
  redeemedAt?: string;
}

const STORAGE_KEY = 'cuponera_parejas_v1';
const FOLDERS_KEY = 'cuponera_parejas_folders_v1';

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
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [tab, setTab] = useState<'active' | 'redeemed'>('active');
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lastCreatedCoupon, setLastCreatedCoupon] = useState<PersonalCoupon | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal crear carpeta
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Modal crear cupón
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('romance');
  const [couponFolder, setCouponFolder] = useState<string>('');

  useEffect(() => {
    let currentCoupons: PersonalCoupon[] = [];
    let currentFolders: string[] = [];

    try {
      const rawCoupons = localStorage.getItem(STORAGE_KEY);
      if (rawCoupons) currentCoupons = JSON.parse(rawCoupons);
    } catch {
      currentCoupons = [];
    }

    try {
      const rawFolders = localStorage.getItem(FOLDERS_KEY);
      if (rawFolders) currentFolders = JSON.parse(rawFolders);
    } catch {
      currentFolders = [];
    }

    const sharedParam = searchParams.get('c');
    if (sharedParam) {
      const incoming = decodePayload<PersonalCoupon>(sharedParam);
      if (incoming && incoming.id && incoming.title) {
        const exists = currentCoupons.some((item) => item.id === incoming.id);
        if (!exists) {
          const cleanFolder = incoming.folder?.trim() || undefined;
          currentCoupons = [
            { ...incoming, folder: cleanFolder, status: 'active', redeemedAt: undefined },
            ...currentCoupons,
          ];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(currentCoupons));
          } catch {
            // Ignorar error de storage
          }

          if (cleanFolder && !currentFolders.includes(cleanFolder)) {
            currentFolders = [...currentFolders, cleanFolder];
            try {
              localStorage.setItem(FOLDERS_KEY, JSON.stringify(currentFolders));
            } catch {
              // Ignorar error de storage
            }
          }

          setToast(`¡Recibiste un cupón: "${incoming.title}"!`);
        } else {
          setToast(`El cupón "${incoming.title}" ya está en tu billetera.`);
        }
        router.replace('/', { scroll: false });
      }
    }

    setCoupons(currentCoupons);
    setFolders(currentFolders);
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

  const saveFolders = (next: string[]) => {
    setFolders(next);
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;

    const alreadyExists = folders.some((f) => f.toLowerCase() === trimmed.toLowerCase());
    if (alreadyExists) {
      setToast(`La carpeta "${trimmed}" ya existe.`);
      setNewFolderName('');
      setShowFolderModal(false);
      return;
    }

    const updated = [...folders, trimmed];
    saveFolders(updated);
    setSelectedFolder(trimmed);
    setNewFolderName('');
    setShowFolderModal(false);
  };

  const handleDeleteFolder = (folderToDelete: string) => {
    const updatedFolders = folders.filter((f) => f !== folderToDelete);
    saveFolders(updatedFolders);

    const updatedCoupons = coupons.map((c) =>
      c.folder === folderToDelete ? { ...c, folder: undefined } : c
    );
    saveCoupons(updatedCoupons);

    if (selectedFolder === folderToDelete) {
      setSelectedFolder('ALL');
    }
  };

  const openCreateModal = () => {
    setCouponFolder(selectedFolder !== 'ALL' ? selectedFolder : '');
    setShowCreate(true);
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

  const shareCouponByWhatsApp = (coupon: PersonalCoupon) => {
    const shareUrl = buildShareUrl(coupon);
    const msg = encodeURIComponent(
      `🎟️ ¡Te regalé un cupón!\n\n*${coupon.title}*\n${coupon.description ? `"${coupon.description}"\n\n` : '\n'}Abrilo acá para guardarlo: ${shareUrl}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const shareCouponByMail = (coupon: PersonalCoupon) => {
    const shareUrl = buildShareUrl(coupon);
    const subject = encodeURIComponent(`🎟️ Te regalé un cupón: ${coupon.title}`);
    const body = encodeURIComponent(
      `¡Te regalé un cupón!\n\n${coupon.title}\n${coupon.description ? `${coupon.description}\n\n` : '\n'}Abrilo desde este enlace para guardarlo en tu cuponera:\n${shareUrl}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newCoupon: PersonalCoupon = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      category,
      folder: couponFolder || undefined,
      status: 'active',
    };

    saveCoupons([newCoupon, ...coupons]);
    setLastCreatedCoupon(newCoupon);
    setToast(null);
    setTitle('');
    setDescription('');
    setCategory('romance');
    setCouponFolder('');
    setShowCreate(false);
  };

  const handleRedeem = async (id: string) => {
    const nowIso = new Date().toISOString();
    const updated = coupons.map((c) =>
      c.id === id ? { ...c, status: 'redeemed' as const, redeemedAt: nowIso } : c
    );
    saveCoupons(updated);
  };

  const handleDeleteCoupon = (id: string) => {
    const updated = coupons.filter((c) => c.id !== id);
    saveCoupons(updated);
    if (lastCreatedCoupon?.id === id) {
      setLastCreatedCoupon(null);
    }
  };

  const folderFilteredCoupons =
    selectedFolder === 'ALL' ? coupons : coupons.filter((c) => c.folder === selectedFolder);

  const visibleCoupons = folderFilteredCoupons.filter((c) => c.status === tab);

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
              <p className="text-[11px] text-slate-500">Creá un vale y compartilo cuando quieras</p>
            </div>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Regalar cupón
          </button>
        </div>

        {/* Barra de carpetas personalizadas */}
        <div className="max-w-lg mx-auto flex items-center gap-2 mt-3 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedFolder('ALL')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              selectedFolder === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            Todas ({coupons.length})
          </button>

          {folders.map((folderName) => {
            const count = coupons.filter((c) => c.folder === folderName).length;
            const isSelected = selectedFolder === folderName;
            return (
              <div
                key={folderName}
                className={`shrink-0 inline-flex items-center rounded-full border text-xs font-bold transition ${
                  isSelected
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                }`}
              >
                <button
                  onClick={() => setSelectedFolder(folderName)}
                  className="inline-flex items-center gap-1 pl-3 pr-2 py-1.5 cursor-pointer"
                >
                  <Folder className="w-3 h-3" /> {folderName} ({count})
                </button>
                <button
                  onClick={() => handleDeleteFolder(folderName)}
                  title={`Eliminar carpeta ${folderName}`}
                  className={`pr-2 pl-0.5 py-1.5 rounded-r-full cursor-pointer ${
                    isSelected ? 'text-rose-200 hover:text-white' : 'text-slate-400 hover:text-red-600'
                  }`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          <button
            onClick={() => setShowFolderModal(true)}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border border-dashed border-slate-300 text-slate-600 hover:border-rose-400 hover:text-rose-600 bg-slate-50 transition cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Nueva carpeta
          </button>
        </div>

        {/* Pestañas Disponibles / Canjeados */}
        <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 mt-2.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setTab('active')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" /> Disponibles (
            {folderFilteredCoupons.filter((c) => c.status === 'active').length})
          </button>
          <button
            onClick={() => setTab('redeemed')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              tab === 'redeemed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Canjeados (
            {folderFilteredCoupons.filter((c) => c.status === 'redeemed').length})
          </button>
        </div>
      </header>

      <section className="max-w-lg mx-auto p-4 space-y-4">
        {lastCreatedCoupon && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-rose-900">
                Cupón &ldquo;{lastCreatedCoupon.title}&rdquo; guardado. ¿Querés compartirlo ahora?
              </span>
              <button
                onClick={() => setLastCreatedCoupon(null)}
                className="text-slate-500 hover:text-slate-800 underline cursor-pointer shrink-0"
              >
                Cerrar
              </button>
            </div>
            <div className="flex items-center flex-wrap gap-3">
              <button
                onClick={() => copyLink(lastCreatedCoupon)}
                className="inline-flex items-center gap-1 font-bold text-slate-700 hover:text-slate-950 cursor-pointer"
              >
                {copiedId === lastCreatedCoupon.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Enlace copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copiar enlace
                  </>
                )}
              </button>
              <button
                onClick={() => shareCouponByWhatsApp(lastCreatedCoupon)}
                className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" /> WhatsApp
              </button>
              <button
                onClick={() => shareCouponByMail(lastCreatedCoupon)}
                className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" /> Mail
              </button>
            </div>
          </div>
        )}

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
                ? selectedFolder === 'ALL'
                  ? 'Todavía no tenés cupones en tu billetera.'
                  : `No hay cupones disponibles en "${selectedFolder}".`
                : 'Todavía no canjeaste ningún cupón acá.'}
            </p>
            <p className="text-xs text-slate-500">
              Tocá &ldquo;Regalar cupón&rdquo; para armar uno y enviarlo cuando quieras.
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
                folder={coupon.folder}
                status={coupon.status}
                isMine={true}
                redeemedAt={coupon.redeemedAt}
                onRedeem={handleRedeem}
                onDelete={handleDeleteCoupon}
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
                        <Copy className="w-3.5 h-3.5" /> Copiar enlace
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => shareCouponByWhatsApp(coupon)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                  <button
                    onClick={() => shareCouponByMail(coupon)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-700 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" /> Mail
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      {/* Modal crear carpeta */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">Nueva carpeta</h2>
              <button
                onClick={() => setShowFolderModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateFolder} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la carpeta</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Ej: Amor, Finde, Amigos..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
              >
                Crear carpeta
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal crear cupón */}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Carpeta (opcional)</label>
                  <select
                    value={couponFolder}
                    onChange={(e) => setCouponFolder(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                  >
                    <option value="">Sin carpeta</option>
                    {folders.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl transition cursor-pointer"
              >
                Guardar cupón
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