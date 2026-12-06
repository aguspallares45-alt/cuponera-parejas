'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Plus,
  History,
  X,
  Heart,
  FolderPlus,
  Folder,
  Users,
  User as UserIcon,
  LogOut,
  Copy,
  Check,
  Link2,
  UserMinus,
  Trash2,
  Pencil,
  Search,
  Sparkles,
  Bell,
  Download,
  Calendar,
  MessageSquareQuote,
  Clock,
  Undo2,
  Dices,
  Swords,
  Coins,
  Volume2,
  VolumeX,
  BarChart3,
  Repeat,
  Timer,
  Flame,
  ChevronDown,
  ChevronUp,
  Gift,
  Camera,
  CalendarHeart,
  Eye,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { COUPON_TEMPLATES, Category, CouponTemplate } from '@/lib/templates';
import { CouponCard } from '@/components/CouponCard';

interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  couple_id: string | null;
  avatar_emoji?: string | null;
  avatar_color?: string | null;
}

interface Couple {
  id: string;
  name: string;
  invite_code: string;
}

interface CoupleMemberRow {
  couple_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  last_seen_at: string;
}

interface FolderItem {
  id: string;
  name: string;
  scope: 'personal' | 'shared';
  couple_id?: string | null;
}

interface CouponItem {
  id: string;
  title: string;
  description: string;
  category: Category;
  scope: 'personal' | 'shared';
  created_by: string;
  recipient_id: string | null;
  couple_id: string | null;
  folder_id: string | null;
  status: 'active' | 'redeemed';
  created_at?: string;
  redeemed_at: string | null;
  redeemed_by?: string | null;
  redemption_note?: string | null;
  expires_at?: string | null;
  max_uses?: number | null;
  uses_count?: number | null;
  reaction?: string | null;
  is_scratch?: boolean | null;
  scratched_at?: string | null;
  memory_photo_url?: string | null;
}

interface SpecialDateItem {
  id: string;
  couple_id: string;
  created_by: string;
  title: string;
  event_date: string;
  coupon_title: string;
  coupon_description?: string | null;
  coupon_category: Category;
  unlocked_year?: number | null;
}

interface UndoRedeemState {
  couponId: string;
  couponTitle: string;
  previousStatus: 'active' | 'redeemed';
  previousUsesCount: number;
  previousRedeemedAt: string | null;
  previousRedeemedBy: string | null;
  previousNote: string | null;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type OwnershipFilter = 'ALL' | 'FOR_ME' | 'MINE' | 'HISTORY';
type CategoryFilter = 'ALL' | Category;

const CATEGORY_OPTIONS: { value: Category; label: string; badgeClass: string }[] = [
  { value: 'romance', label: 'Romance', badgeClass: 'bg-rose-100 text-rose-700' },
  { value: 'comida', label: 'Comida', badgeClass: 'bg-amber-100 text-amber-800' },
  { value: 'comodin', label: 'Comodín', badgeClass: 'bg-indigo-100 text-indigo-700' },
  { value: 'picante', label: 'Picante', badgeClass: 'bg-red-100 text-red-700' },
  { value: 'relax', label: 'Relax', badgeClass: 'bg-emerald-100 text-emerald-700' },
];

const QUICK_REACTIONS = ['❤️', '🔥', '😍', '😂'];

const ROULETTE_COLORS = [
  '#e11d48',
  '#f59e0b',
  '#4f46e5',
  '#10b981',
  '#ec4899',
  '#0284c7',
  '#8b5cf6',
  '#ea580c',
];

const CONFETTI_PIECES = [
  { left: '6%', delay: '0ms', duration: '2100ms', color: '#e11d48', rot: '140deg' },
  { left: '14%', delay: '120ms', duration: '2400ms', color: '#f59e0b', rot: '220deg' },
  { left: '22%', delay: '60ms', duration: '1950ms', color: '#10b981', rot: '-160deg' },
  { left: '30%', delay: '200ms', duration: '2300ms', color: '#4f46e5', rot: '190deg' },
  { left: '38%', delay: '40ms', duration: '2050ms', color: '#ec4899', rot: '-210deg' },
  { left: '46%', delay: '160ms', duration: '2450ms', color: '#0284c7', rot: '175deg' },
  { left: '54%', delay: '90ms', duration: '2150ms', color: '#eab308', rot: '-145deg' },
  { left: '62%', delay: '220ms', duration: '2350ms', color: '#8b5cf6', rot: '240deg' },
  { left: '70%', delay: '30ms', duration: '2000ms', color: '#e11d48', rot: '-185deg' },
  { left: '78%', delay: '140ms', duration: '2250ms', color: '#10b981', rot: '165deg' },
  { left: '86%', delay: '80ms', duration: '2400ms', color: '#f97316', rot: '-230deg' },
  { left: '94%', delay: '180ms', duration: '2100ms', color: '#ec4899', rot: '155deg' },
];

const CHALLENGE_PRESETS: { label: string; optA: string; optB: string; wager?: string }[] = [
  { label: 'Comida', optA: 'Pizza', optB: 'Hamburguesas', wager: 'El que pierde invita el postre' },
  { label: 'Plan noche', optA: 'Ver peli en casa', optB: 'Salir a tomar algo', wager: 'El ganador elige primero' },
  { label: 'Actividad', optA: 'Paseo al aire libre', optB: 'Juegos / viciar', wager: 'El que pierde prepara café o mate' },
];

const AVATAR_EMOJIS = ['❤️', '🐻', '🦊', '🐱', '🐶', '✨', '🔥', '🍕', '🌙', '👑'];

const AVATAR_COLORS: { id: string; bg: string; ring: string }[] = [
  { id: 'rose', bg: 'bg-rose-100 text-rose-700', ring: 'ring-rose-500' },
  { id: 'amber', bg: 'bg-amber-100 text-amber-700', ring: 'ring-amber-500' },
  { id: 'indigo', bg: 'bg-indigo-100 text-indigo-700', ring: 'ring-indigo-500' },
  { id: 'emerald', bg: 'bg-emerald-100 text-emerald-700', ring: 'ring-emerald-500' },
  { id: 'slate', bg: 'bg-slate-200 text-slate-800', ring: 'ring-slate-700' },
];

function getAvatarStyle(colorId?: string | null) {
  return AVATAR_COLORS.find((c) => c.id === colorId) || AVATAR_COLORS[0];
}

function getCategoryMeta(cat: Category) {
  return CATEGORY_OPTIONS.find((c) => c.value === cat) || CATEGORY_OPTIONS[0];
}

function formatDateLabel(isoString?: string | null): string {
  if (!isoString) return 'Sin fecha';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Sin fecha';
  return date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatTimeOnly(isoString?: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isCouponExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const t = new Date(expiresAt).getTime();
  if (Number.isNaN(t)) return false;
  return t < Date.now();
}

function getMaxUses(coupon: CouponItem): number {
  return Math.max(1, coupon.max_uses ?? 1);
}

function getUsesCount(coupon: CouponItem): number {
  return Math.max(0, coupon.uses_count ?? (coupon.status === 'redeemed' ? 1 : 0));
}

function getWeekStartTimestamp(date: Date): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function computeWeeklyStreak(redeemedCoupons: CouponItem[]): number {
  const weekSet = new Set<number>();
  for (const c of redeemedCoupons) {
    if (!c.redeemed_at) continue;
    const dt = new Date(c.redeemed_at);
    if (!Number.isNaN(dt.getTime())) {
      weekSet.add(getWeekStartTimestamp(dt));
    }
  }
  if (weekSet.size === 0) return 0;

  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  const currentWeekStart = getWeekStartTimestamp(new Date());
  const lastWeekStart = currentWeekStart - oneWeekMs;

  let cursor = weekSet.has(currentWeekStart)
    ? currentWeekStart
    : weekSet.has(lastWeekStart)
    ? lastWeekStart
    : null;

  if (cursor === null) return 0;

  let streak = 0;
  while (weekSet.has(cursor)) {
    streak += 1;
    cursor -= oneWeekMs;
  }
  return streak;
}

async function compressImageFile(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas no disponible'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve({ blob, dataUrl });
            else reject(new Error('No se pudo comprimir'));
          },
          'image/jpeg',
          0.72
        );
      };
      img.onerror = () => reject(new Error('Imagen inválida'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsDataURL(file);
  });
}

function ScratchCouponCard({
  coupon,
  authorLabel,
  onReveal,
}: {
  coupon: CouponItem;
  authorLabel: string;
  onReveal: (couponId: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const revealedRef = useRef(false);
  const [percentScratched, setPercentScratched] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(260, Math.floor(rect.width * dpr));
    canvas.height = Math.max(130, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    const w = rect.width || 300;
    const h = rect.height || 140;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f43f5e');
    grad.addColorStop(0.5, '#ec4899');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = 14; x < w; x += 22) {
      for (let y = 14; y < h; y += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎁 ¡Cupón sorpresa!', w / 2, h / 2 - 6);
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.fillText('Raspá acá con el dedo o mouse para descubrirlo', w / 2, h / 2 + 14);
  }, [coupon.id]);

  const checkClearProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 32;
    let total = 0;
    for (let i = 3; i < imgData.length; i += step) {
      total += 1;
      if (imgData[i] < 128) transparent += 1;
    }
    const pct = total > 0 ? Math.round((transparent / total) * 100) : 0;
    setPercentScratched(pct);
    if (pct >= 42 && !revealedRef.current) {
      revealedRef.current = true;
      onReveal(coupon.id);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22 * dpr, 0, Math.PI * 2);
    ctx.fill();
  };

  return (
    <div className="relative rounded-2xl border-2 border-rose-300 bg-white p-4 shadow-xs overflow-hidden min-h-[126px]">
      <div className="space-y-1.5 pr-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700">
            <Gift className="w-3 h-3" /> Sorpresa · {authorLabel}
          </span>
          <button
            type="button"
            onClick={() => onReveal(coupon.id)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer z-20 relative"
          >
            <Eye className="w-3 h-3" /> Revelar todo
          </button>
        </div>
        <h3 className="text-base font-extrabold text-slate-900">{coupon.title}</h3>
        {coupon.description && <p className="text-xs text-slate-600">{coupon.description}</p>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          isDrawingRef.current = true;
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!isDrawingRef.current) return;
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          isDrawingRef.current = false;
          checkClearProgress();
        }}
        onPointerLeave={() => {
          if (isDrawingRef.current) {
            isDrawingRef.current = false;
            checkClearProgress();
          }
        }}
        className="absolute inset-0 w-full h-full touch-none cursor-crosshair z-10 rounded-2xl"
      />
      {percentScratched > 0 && percentScratched < 42 && (
        <span className="pointer-events-none absolute bottom-1.5 right-2.5 z-20 text-[10px] font-extrabold text-white drop-shadow">
          {percentScratched}% raspado
        </span>
      )}
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function generateRandomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'AMOR-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateRandomCode();
    const { data } = await supabase
      .from('couples')
      .select('id')
      .eq('invite_code', candidate)
      .maybeSingle();
    if (!data) {
      return candidate;
    }
  }
  return `${generateRandomCode()}-${Date.now().toString().slice(-2)}`;
}

function withTimeout<T, F = T>(promise: PromiseLike<T>, ms: number, fallback: F): Promise<T | F> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    Promise.resolve(promise)
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  };
}

function describeSectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', cx, cy, 'L', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y, 'Z'].join(
    ' '
  );
}

function formatWheelLines(title: string, maxLines = 2, maxCharsPerLine = 11): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['Cupón'];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }
      current = word.length > maxCharsPerLine ? word.slice(0, maxCharsPerLine) : word;
      if (lines.length >= maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

export default function CuponeraApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [couples, setCouples] = useState<Couple[]>([]);
  const [activeCoupleId, setActiveCoupleId] = useState<string | null>(null);
  const [memberships, setMemberships] = useState<CoupleMemberRow[]>([]);
  const [allRelatedProfiles, setAllRelatedProfiles] = useState<Profile[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [specialDates, setSpecialDates] = useState<SpecialDateItem[]>([]);

  const [scope, setScope] = useState<'shared' | 'personal'>('personal');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [toast, setToast] = useState<string | null>(null);
  const [undoRedeem, setUndoRedeem] = useState<UndoRedeemState | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [showStats, setShowStats] = useState<boolean>(false);
  const [uploadingPhotoForId, setUploadingPhotoForId] = useState<string | null>(null);

  const [showSpecialDatesModal, setShowSpecialDatesModal] = useState(false);
  const [specialTitleInput, setSpecialTitleInput] = useState('');
  const [specialDateInput, setSpecialDateInput] = useState('');
  const [specialCouponTitleInput, setSpecialCouponTitleInput] = useState('');
  const [specialCouponDescInput, setSpecialCouponDescInput] = useState('');
  const [specialCouponCatInput, setSpecialCouponCatInput] = useState<Category>('romance');
  const [savingSpecialDate, setSavingSpecialDate] = useState(false);

  const [coupleNameInput, setCoupleNameInput] = useState('Nuestra Cuponera');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [linkingCouple, setLinkingCouple] = useState(false);
  const [managingSpace, setManagingSpace] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileEmojiInput, setProfileEmojiInput] = useState('❤️');
  const [profileColorInput, setProfileColorInput] = useState('rose');
  const [savingProfile, setSavingProfile] = useState(false);

  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<FolderItem | null>(null);
  const [folderNameInput, setFolderNameInput] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('romance');
  const [couponFolderId, setCouponFolderId] = useState<string>('');
  const [expiresDateInput, setExpiresDateInput] = useState<string>('');
  const [maxUsesInput, setMaxUsesInput] = useState<number>(1);
  const [isScratchInput, setIsScratchInput] = useState<boolean>(false);

  const [showRoulette, setShowRoulette] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rouletteAngle, setRouletteAngle] = useState(0);
  const [rouletteWinner, setRouletteWinner] = useState<CouponItem | null>(null);
  const [rouletteNote, setRouletteNote] = useState('');
  const [redeemingWinner, setRedeemingWinner] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const [showDuel, setShowDuel] = useState(false);
  const [duelOptionA, setDuelOptionA] = useState('');
  const [duelOptionB, setDuelOptionB] = useState('');
  const [duelWager, setDuelWager] = useState('');
  const [isFlippingCoin, setIsFlippingCoin] = useState(false);
  const [coinRotationY, setCoinRotationY] = useState(0);
  const [coinAnimKey, setCoinAnimKey] = useState(0);
  const [duelWinnerSide, setDuelWinnerSide] = useState<'A' | 'B' | null>(null);
  const [duelError, setDuelError] = useState<string | null>(null);

  const loadedUserIdRef = useRef<string | null>(null);
  const loadingInFlightRef = useRef(false);
  const unlockedDatesCheckedRef = useRef<Set<string>>(new Set());
  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const confettiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem('cuponera_sound_enabled');
    if (saved !== null) {
      setSoundEnabled(saved === 'true');
    }
  }, []);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('cuponera_sound_enabled', String(next));
      }
      return next;
    });
  };

  const playTone = useCallback(
    (kind: 'tick' | 'win' | 'coin') => {
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (kind === 'tick') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(640, now);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
          osc.start(now);
          osc.stop(now + 0.05);
        } else if (kind === 'coin') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(1320, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now);
          osc.stop(now + 0.23);
        } else {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, now);
          osc.frequency.setValueAtTime(880, now + 0.09);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.36);
        }
      } catch {
        // Ignorar errores de audio
      }
    },
    [soundEnabled]
  );

  const clearRouletteTimers = () => {
    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
  };

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
      if (coinTimeoutRef.current) clearTimeout(coinTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(async (reg) => {
          const existing = await withTimeout(reg.pushManager.getSubscription(), 2500, null);
          setPushEnabled(Boolean(existing));
        })
        .catch(() => {});
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredInstallPrompt(null);
      setToast('¡App instalada en tu dispositivo!');
    }
  };

  const handleEnablePush = async () => {
    if (!user || typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setToast('Tu navegador no soporta notificaciones Push (en iPhone instalala primero en Inicio).');
      return;
    }

    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      setToast('Falta configurar NEXT_PUBLIC_VAPID_PUBLIC_KEY en las variables de entorno.');
      return;
    }

    setPushLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setToast('Permiso de notificaciones denegado en el navegador.');
        setPushLoading(false);
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const subJson = subscription.toJSON();
      if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
        await supabase.from('push_subscriptions').upsert(
          {
            user_id: user.id,
            endpoint: subJson.endpoint,
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
          { onConflict: 'endpoint' }
        );
        setPushEnabled(true);
        setToast('¡Notificaciones Push activadas en este dispositivo!');
      }
    } catch {
      setToast('No se pudieron activar las notificaciones Push.');
    }
    setPushLoading(false);
  };

  const triggerCouplePush = (coupleId: string, pushTitle: string, pushBody: string) => {
    if (!user) return;
    fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        coupleId,
        excludeUserId: user.id,
        title: pushTitle,
        body: pushBody,
        url: '/',
      }),
    }).catch(() => {});
  };

  const markCoupleSeen = useCallback(async (userId: string, coupleId: string) => {
    const nowIso = new Date().toISOString();
    await supabase
      .from('couple_members')
      .update({ last_seen_at: nowIso })
      .eq('couple_id', coupleId)
      .eq('user_id', userId);

    setMemberships((prev) =>
      prev.map((m) =>
        m.couple_id === coupleId && m.user_id === userId ? { ...m, last_seen_at: nowIso } : m
      )
    );
  }, []);

  const loadUserData = useCallback(
    async (
      currentUser: User,
      preferredCoupleId?: string | null,
      options?: { silent?: boolean }
    ) => {
      if (loadingInFlightRef.current && options?.silent) return;
      loadingInFlightRef.current = true;
      if (!options?.silent) {
        setDataLoading(true);
      }

      const fallbackProfile: Profile = {
        id: currentUser.id,
        email: currentUser.email ?? null,
        display_name:
          currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'Usuario',
        couple_id: null,
        avatar_emoji: '❤️',
        avatar_color: 'rose',
      };

      try {
        const profResult = await withTimeout(
          supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
          7000,
          { data: null }
        );

        const resolvedProfile: Profile = (profResult.data as Profile | null) || fallbackProfile;

        setProfile(resolvedProfile);
        setProfileNameInput(
          resolvedProfile.display_name || currentUser.user_metadata?.display_name || ''
        );
        setProfileEmojiInput(resolvedProfile.avatar_emoji || '❤️');
        setProfileColorInput(resolvedProfile.avatar_color || 'rose');

        const [
          memberResult,
          coupleResult,
          profileListResult,
          folderResult,
          couponResult,
          specialResult,
        ] = await withTimeout(
          Promise.all([
            supabase.from('couple_members').select('*'),
            supabase.from('couples').select('*').order('created_at', { ascending: true }),
            supabase.from('profiles').select('*'),
            supabase.from('folders').select('*').order('created_at', { ascending: true }),
            supabase.from('coupons').select('*').order('created_at', { ascending: false }),
            supabase.from('couple_special_dates').select('*').order('event_date', { ascending: true }),
          ]),
          8000,
          [
            { data: [] },
            { data: [] },
            { data: [resolvedProfile] },
            { data: [] },
            { data: [] },
            { data: [] },
          ] as const
        );

        const typedMembers = (memberResult.data as CoupleMemberRow[]) || [];
        const typedCouples = (coupleResult.data as Couple[]) || [];
        const typedProfiles = (profileListResult.data as Profile[]) || [];

        const mergedProfiles = typedProfiles.some((p) => p.id === currentUser.id)
          ? typedProfiles
          : [resolvedProfile, ...typedProfiles];

        const candidateId =
          preferredCoupleId !== undefined
            ? preferredCoupleId
            : resolvedProfile.couple_id && typedCouples.some((c) => c.id === resolvedProfile.couple_id)
            ? resolvedProfile.couple_id
            : typedCouples[0]?.id || null;

        let finalMembers = typedMembers;
        if (
          candidateId &&
          !typedMembers.some((m) => m.couple_id === candidateId && m.user_id === currentUser.id)
        ) {
          const syntheticRow: CoupleMemberRow = {
            couple_id: candidateId,
            user_id: currentUser.id,
            role: 'member',
            joined_at: new Date().toISOString(),
            last_seen_at: new Date().toISOString(),
          };
          finalMembers = [...typedMembers, syntheticRow];
          supabase
            .from('couple_members')
            .upsert(
              { couple_id: candidateId, user_id: currentUser.id },
              { onConflict: 'couple_id,user_id' }
            )
            .then(() => {});
        }

        setMemberships(finalMembers);
        setCouples(typedCouples);
        setAllRelatedProfiles(mergedProfiles);
        setFolders((folderResult.data as FolderItem[]) || []);
        setCoupons((couponResult.data as CouponItem[]) || []);
        setSpecialDates((specialResult.data as SpecialDateItem[]) || []);

        setActiveCoupleId(candidateId);
        if (!options?.silent) {
          if (candidateId) {
            setScope('shared');
          } else {
            setScope('personal');
          }
        }
        loadedUserIdRef.current = currentUser.id;
      } catch {
        setProfile((prev) => prev || fallbackProfile);
      } finally {
        loadingInFlightRef.current = false;
        setDataLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!user || !activeCoupleId || specialDates.length === 0) return;

    const today = new Date();
    const currentYear = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayMonthDay = `${mm}-${dd}`;

    const dueDates = specialDates.filter((sd) => {
      if (sd.couple_id !== activeCoupleId) return false;
      if (sd.unlocked_year === currentYear) return false;
      if (unlockedDatesCheckedRef.current.has(`${sd.id}-${currentYear}`)) return false;
      const parts = sd.event_date.split('-');
      if (parts.length !== 3) return false;
      return `${parts[1]}-${parts[2]}` === todayMonthDay;
    });

    if (dueDates.length === 0) return;

    dueDates.forEach(async (sd) => {
      const key = `${sd.id}-${currentYear}`;
      unlockedDatesCheckedRef.current.add(key);

      const { error: lockErr } = await supabase
        .from('couple_special_dates')
        .update({ unlocked_year: currentYear })
        .eq('id', sd.id)
        .or(`unlocked_year.is.null,unlocked_year.neq.${currentYear}`);

      if (lockErr) return;

      const baseCoupon = {
        title: `🎉 ${sd.coupon_title}`,
        description:
          sd.coupon_description?.trim() || `Cupón automático por fecha especial: ${sd.title}`,
        category: sd.coupon_category || 'romance',
        scope: 'shared' as const,
        created_by: sd.created_by,
        recipient_id: null,
        couple_id: activeCoupleId,
        folder_id: null,
        status: 'active' as const,
      };

      const { data: created } = await supabase
        .from('coupons')
        .insert({ ...baseCoupon, is_scratch: true, max_uses: 1, uses_count: 0 })
        .select()
        .single();

      if (created) {
        setCoupons((prev) => [created as CouponItem, ...prev]);
        setSpecialDates((prev) =>
          prev.map((item) => (item.id === sd.id ? { ...item, unlocked_year: currentYear } : item))
        );
        playTone('win');
        setToast(`🎂 ¡Hoy es "${sd.title}"! Se desbloqueó un cupón sorpresa para raspar.`);
      }
    });
  }, [user, activeCoupleId, specialDates, playTone]);

  useEffect(() => {
    let active = true;

    withTimeout(supabase.auth.getSession(), 6000, { data: { session: null }, error: null }).then(
      ({ data: { session } }) => {
        if (!active) return;
        const current = session?.user ?? null;
        setUser(current);
        setAuthLoading(false);

        if (current) {
          loadUserData(current);
        }
      }
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const current = session?.user ?? null;
      setUser(current);
      setAuthLoading(false);

      if (!current) {
        loadedUserIdRef.current = null;
        setDataLoading(false);
        setProfile(null);
        setCouples([]);
        setActiveCoupleId(null);
        setMemberships([]);
        setAllRelatedProfiles([]);
        setFolders([]);
        setCoupons([]);
        setSpecialDates([]);
        return;
      }

      if (event === 'TOKEN_REFRESHED' && loadedUserIdRef.current === current.id) {
        return;
      }

      if (loadedUserIdRef.current !== current.id) {
        loadUserData(current);
      } else if (event === 'SIGNED_IN') {
        loadUserData(current, undefined, { silent: true });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  useEffect(() => {
    if (!user || couples.length === 0) return;

    const channel = supabase
      .channel(`coupons-user-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'coupons',
        },
        () => {
          loadUserData(user, activeCoupleId, { silent: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, couples.length, activeCoupleId, loadUserData]);

  useEffect(() => {
    if (!user || scope !== 'shared' || !activeCoupleId) return;
    const timer = setTimeout(() => {
      markCoupleSeen(user.id, activeCoupleId);
    }, 2500);
    return () => clearTimeout(timer);
  }, [user, scope, activeCoupleId, coupons.length, markCoupleSeen]);

  const scopedCoupons = coupons.filter((c) =>
    scope === 'personal' ? c.scope === 'personal' : c.scope === 'shared' && c.couple_id === activeCoupleId
  );

  const stats = useMemo(() => {
    const currentUserId = user?.id ?? '';
    const redeemedList = scopedCoupons
      .filter((c) => c.status === 'redeemed')
      .sort((a, b) => {
        const ta = a.redeemed_at ? new Date(a.redeemed_at).getTime() : 0;
        const tb = b.redeemed_at ? new Date(b.redeemed_at).getTime() : 0;
        return tb - ta;
      });

    const catCounts: Record<Category, number> = {
      romance: 0,
      comida: 0,
      comodin: 0,
      picante: 0,
      relax: 0,
    };

    for (const c of redeemedList) {
      catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    }

    let topCategory: Category | null = null;
    let maxCatCount = 0;
    (Object.keys(catCounts) as Category[]).forEach((k) => {
      if (catCounts[k] > maxCatCount) {
        maxCatCount = catCounts[k];
        topCategory = k;
      }
    });

    const createdByMe = scopedCoupons.filter((c) => c.created_by === currentUserId).length;
    const createdByPartner = scopedCoupons.filter((c) => c.created_by !== currentUserId).length;
    const lastPlan = redeemedList[0] || null;
    const weeklyStreak = computeWeeklyStreak(redeemedList);

    return {
      totalCoupons: scopedCoupons.length,
      redeemedCount: redeemedList.length,
      createdByMe,
      createdByPartner,
      weeklyStreak,
      topCategoryLabel: topCategory ? getCategoryMeta(topCategory).label : 'Sin datos aún',
      lastPlanTitle: lastPlan ? lastPlan.title : 'Ninguno todavía',
      lastPlanDate: lastPlan?.redeemed_at ? formatDateLabel(lastPlan.redeemed_at) : null,
    };
  }, [scopedCoupons, user?.id]);

  const activeCouple = couples.find((c) => c.id === activeCoupleId) || null;
  const activeSpaceMemberIds = activeCoupleId
    ? Array.from(
        new Set([
          ...(user ? [user.id] : []),
          ...memberships.filter((m) => m.couple_id === activeCoupleId).map((m) => m.user_id),
        ])
      )
    : [];

  const members: Profile[] = activeSpaceMemberIds.map((memberId) => {
    const found = allRelatedProfiles.find((p) => p.id === memberId);
    if (found) return found;
    if (user && memberId === user.id) {
      return (
        profile || {
          id: user.id,
          email: user.email ?? null,
          display_name: user.user_metadata?.display_name || user.email?.split('@')[0] || 'Vos',
          couple_id: activeCoupleId,
          avatar_emoji: '❤️',
          avatar_color: 'rose',
        }
      );
    }
    return {
      id: memberId,
      email: null,
      display_name: 'Integrante',
      couple_id: activeCoupleId,
      avatar_emoji: '❤️',
      avatar_color: 'rose',
    };
  });

  const otherMembers = members.filter((m) => m.id !== user?.id);
  const firstOtherMember = otherMembers[0] || null;

  const getUnreadCountForCouple = (coupleId: string) => {
    if (!user) return 0;
    const myMembership = memberships.find((m) => m.couple_id === coupleId && m.user_id === user.id);
    const lastSeen = myMembership?.last_seen_at ? new Date(myMembership.last_seen_at).getTime() : 0;

    return coupons.filter((c) => {
      if (c.scope !== 'shared' || c.couple_id !== coupleId) return false;
      if (c.created_by === user.id || c.status !== 'active') return false;
      if (isCouponExpired(c.expires_at)) return false;
      if (!c.created_at) return false;
      return new Date(c.created_at).getTime() > lastSeen;
    }).length;
  };

  const totalUnreadShared = couples.reduce((acc, c) => acc + getUnreadCountForCouple(c.id), 0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profileNameInput.trim()) return;
    setSavingProfile(true);

    const cleanName = profileNameInput.trim();
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: cleanName,
        avatar_emoji: profileEmojiInput,
        avatar_color: profileColorInput,
      })
      .eq('id', user.id);

    if (!error) {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              display_name: cleanName,
              avatar_emoji: profileEmojiInput,
              avatar_color: profileColorInput,
            }
          : prev
      );
      setAllRelatedProfiles((prev) =>
        prev.map((p) =>
          p.id === user.id
            ? {
                ...p,
                display_name: cleanName,
                avatar_emoji: profileEmojiInput,
                avatar_color: profileColorInput,
              }
            : p
        )
      );
      setEditingProfile(false);
      setUndoRedeem(null);
      setToast('Perfil actualizado.');
    }

    setSavingProfile(false);
  };

  const resetCouponForm = () => {
    setEditingCouponId(null);
    setTitle('');
    setDescription('');
    setCategory('romance');
    setCouponFolderId('');
    setExpiresDateInput('');
    setMaxUsesInput(1);
    setIsScratchInput(false);
    setShowCreate(false);
  };

  const openCreateModal = (prefill?: {
    title?: string;
    description?: string;
    category?: Category;
  }) => {
    setEditingCouponId(null);
    setTitle(prefill?.title || '');
    setDescription(prefill?.description || '');
    setCategory(prefill?.category || 'romance');
    setCouponFolderId(selectedFolderId !== 'ALL' ? selectedFolderId : '');
    setExpiresDateInput('');
    setMaxUsesInput(1);
    setIsScratchInput(false);
    setShowCreate(true);
  };

  const openEditCouponModal = (couponId: string) => {
    const target = coupons.find((c) => c.id === couponId);
    if (!target) return;
    setEditingCouponId(target.id);
    setTitle(target.title);
    setDescription(target.description);
    setCategory(target.category);
    setCouponFolderId(target.folder_id || '');
    setMaxUsesInput(getMaxUses(target));
    setIsScratchInput(Boolean(target.is_scratch && !target.scratched_at));
    if (target.expires_at) {
      const d = new Date(target.expires_at);
      if (!Number.isNaN(d.getTime())) {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        setExpiresDateInput(`${yyyy}-${mm}-${dd}`);
      } else {
        setExpiresDateInput('');
      }
    } else {
      setExpiresDateInput('');
    }
    setShowCreate(true);
  };

  const openNewFolderModal = () => {
    setEditingFolder(null);
    setFolderNameInput('');
    setShowFolderModal(true);
  };

  const openEditFolderModal = (folder: FolderItem) => {
    setEditingFolder(folder);
    setFolderNameInput(folder.name);
    setShowFolderModal(true);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    if (authMode === 'register') {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() || email.split('@')[0] },
        },
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setUndoRedeem(null);
        setToast('¡Cuenta creada! Si tenés confirmación por mail activa, revisá tu bandeja.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError('Email o contraseña incorrectos.');
      }
    }

    setAuthSubmitting(false);
  };

  const handleSignOut = async () => {
    loadedUserIdRef.current = null;
    await supabase.auth.signOut();
  };

  const handleCreateCouple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLinkingCouple(true);

    const code = await generateUniqueInviteCode();
    const { data: createdCouple, error } = await supabase.rpc('create_couple_and_link', {
      p_name: coupleNameInput.trim() || 'Nuestra Cuponera',
      p_code: code,
    });

    if (error || !createdCouple) {
      setUndoRedeem(null);
      setToast('No se pudo crear el espacio compartido.');
      setLinkingCouple(false);
      return;
    }

    setCoupleNameInput('Nuestra Cuponera');
    await loadUserData(user, createdCouple.id);
    setUndoRedeem(null);
    setToast(`Espacio creado. Compartí el código único ${code} para invitar integrantes.`);
    setLinkingCouple(false);
  };

  const handleJoinCouple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inviteCodeInput.trim()) return;
    setLinkingCouple(true);

    const cleanCode = inviteCodeInput.trim().toUpperCase();
    const { data: foundCouple, error } = await supabase.rpc('join_couple_by_code', {
      p_code: cleanCode,
    });

    if (error || !foundCouple) {
      setUndoRedeem(null);
      setToast('No encontramos ningún espacio con ese código.');
      setLinkingCouple(false);
      return;
    }

    setInviteCodeInput('');
    await loadUserData(user, foundCouple.id);
    setUndoRedeem(null);
    setToast(`¡Te uniste a "${foundCouple.name}"!`);
    setLinkingCouple(false);
  };

  const handleLeaveCouple = async () => {
    if (!user || !activeCouple) return;
    const confirmed = window.confirm(
      `¿Querés salir de "${activeCouple.name}"? Tus otros espacios seguirán activos.`
    );
    if (!confirmed) return;

    setManagingSpace(true);
    const { error } = await supabase.rpc('leave_couple', { p_couple_id: activeCouple.id });
    if (error) {
      setUndoRedeem(null);
      setToast('No se pudo salir del espacio.');
      setManagingSpace(false);
      return;
    }

    setSelectedFolderId('ALL');
    setOwnershipFilter('ALL');
    await loadUserData(user);
    setUndoRedeem(null);
    setToast('Saliste del espacio compartido.');
    setManagingSpace(false);
  };

  const handleDeleteCouple = async () => {
    if (!user || !activeCouple) return;
    const confirmed = window.confirm(
      `¿Seguro que querés borrar "${activeCouple.name}" y todos sus cupones compartidos para todos los integrantes?`
    );
    if (!confirmed) return;

    setManagingSpace(true);
    const { error } = await supabase.rpc('delete_couple', { p_couple_id: activeCouple.id });
    if (error) {
      setUndoRedeem(null);
      setToast('No se pudo borrar la cuponera.');
      setManagingSpace(false);
      return;
    }

    setSelectedFolderId('ALL');
    setOwnershipFilter('ALL');
    await loadUserData(user);
    setUndoRedeem(null);
    setToast('Cuponera eliminada.');
    setManagingSpace(false);
  };

  const handleCopyInviteCode = async () => {
    if (!activeCouple) return;
    await navigator.clipboard.writeText(activeCouple.invite_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !folderNameInput.trim()) return;
    if (scope === 'shared' && !activeCoupleId) return;

    const cleanName = folderNameInput.trim();

    if (editingFolder) {
      const { data, error } = await supabase
        .from('folders')
        .update({ name: cleanName })
        .eq('id', editingFolder.id)
        .select()
        .single();

      if (!error && data) {
        setFolders((prev) => prev.map((f) => (f.id === editingFolder.id ? (data as FolderItem) : f)));
        setUndoRedeem(null);
        setToast('Carpeta actualizada.');
      }
    } else {
      const payload = {
        name: cleanName,
        scope,
        owner_id: scope === 'personal' ? user.id : null,
        couple_id: scope === 'shared' ? activeCoupleId : null,
      };

      const { data, error } = await supabase.from('folders').insert(payload).select().single();
      if (!error && data) {
        setFolders((prev) => [...prev, data as FolderItem]);
        setSelectedFolderId(data.id);
      }
    }

    setFolderNameInput('');
    setEditingFolder(null);
    setShowFolderModal(false);
  };

  const handleDeleteFolder = async (folderId: string) => {
    await supabase.from('folders').delete().eq('id', folderId);
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setCoupons((prev) => prev.map((c) => (c.folder_id === folderId ? { ...c, folder_id: null } : c)));
    if (selectedFolderId === folderId) setSelectedFolderId('ALL');
  };

  const applyTemplate = (tpl: CouponTemplate) => {
    setTitle(tpl.title);
    setDescription(tpl.description);
    setCategory(tpl.category);
  };

  const resolvedDisplayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Usuario';

  const buildExpiresIso = (dateStr: string): string | null => {
    if (!dateStr) return null;
    const endOfDay = new Date(`${dateStr}T23:59:59`);
    if (Number.isNaN(endOfDay.getTime())) return null;
    return endOfDay.toISOString();
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    if (scope === 'shared' && !activeCoupleId) {
      setUndoRedeem(null);
      setToast('Primero creá o unite a un espacio compartido.');
      return;
    }

    const cleanMaxUses = Math.max(1, Math.min(20, Number(maxUsesInput) || 1));
    const expiresIso = buildExpiresIso(expiresDateInput);
    const applyScratch = scope === 'shared' ? isScratchInput : false;

    if (editingCouponId) {
      const existing = coupons.find((c) => c.id === editingCouponId);
      const currentUses = existing ? getUsesCount(existing) : 0;
      const nextStatus: 'active' | 'redeemed' =
        currentUses >= cleanMaxUses ? 'redeemed' : 'active';

      const baseUpdate = {
        title: title.trim(),
        description: description.trim(),
        category,
        folder_id: couponFolderId || null,
      };

      const extendedUpdate = {
        ...baseUpdate,
        expires_at: expiresIso,
        max_uses: cleanMaxUses,
        status: nextStatus,
        is_scratch: applyScratch,
        scratched_at: applyScratch ? null : existing?.scratched_at || null,
      };

      let { data, error } = await supabase
        .from('coupons')
        .update(extendedUpdate)
        .eq('id', editingCouponId)
        .select()
        .single();

      if (error) {
        const fallback = await supabase
          .from('coupons')
          .update(baseUpdate)
          .eq('id', editingCouponId)
          .select()
          .single();
        data = fallback.data
          ? {
              ...fallback.data,
              expires_at: expiresIso,
              max_uses: cleanMaxUses,
              status: nextStatus,
              is_scratch: applyScratch,
            }
          : null;
        error = fallback.error;
      }

      if (!error && data) {
        setCoupons((prev) => prev.map((c) => (c.id === editingCouponId ? (data as CouponItem) : c)));
        setUndoRedeem(null);
        setToast('Cupón actualizado.');
      }
      resetCouponForm();
      return;
    }

    const basePayload = {
      title: title.trim(),
      description: description.trim(),
      category,
      scope,
      created_by: user.id,
      recipient_id: scope === 'shared' ? firstOtherMember?.id || null : user.id,
      couple_id: scope === 'shared' ? activeCoupleId : null,
      folder_id: couponFolderId || null,
      status: 'active' as const,
    };

    const extendedPayload = {
      ...basePayload,
      expires_at: expiresIso,
      max_uses: cleanMaxUses,
      uses_count: 0,
      reaction: null,
      is_scratch: applyScratch,
      scratched_at: null,
      memory_photo_url: null,
    };

    let { data, error } = await supabase.from('coupons').insert(extendedPayload).select().single();

    if (error) {
      const fallback = await supabase.from('coupons').insert(basePayload).select().single();
      data = fallback.data
        ? {
            ...fallback.data,
            expires_at: expiresIso,
            max_uses: cleanMaxUses,
            uses_count: 0,
            reaction: null,
            is_scratch: applyScratch,
            scratched_at: null,
            memory_photo_url: null,
          }
        : null;
      error = fallback.error;
    }

    if (!error && data) {
      setCoupons((prev) => [data as CouponItem, ...prev]);
      if (ownershipFilter === 'HISTORY') setOwnershipFilter('ALL');
      if (scope === 'shared' && activeCoupleId) {
        triggerCouplePush(
          activeCoupleId,
          applyScratch
            ? `🎁 ${resolvedDisplayName} te mandó un cupón sorpresa`
            : `🎟️ Nuevo cupón de ${resolvedDisplayName}`,
          applyScratch ? 'Entrá y raspalo para descubrir qué es' : title.trim()
        );
      }
      setUndoRedeem(null);
      setToast(
        scope === 'shared'
          ? applyScratch
            ? '¡Cupón sorpresa enviado! Tu pareja tendrá que rasparlo para descubrirlo.'
            : `¡Cupón enviado a "${activeCouple?.name || 'el espacio'}"!`
          : 'Cupón guardado en tu perfil individual.'
      );
    }

    resetCouponForm();
  };

  const handleRevealScratch = async (couponId: string) => {
    const nowIso = new Date().toISOString();
    setCoupons((prev) =>
      prev.map((c) => (c.id === couponId ? { ...c, scratched_at: nowIso } : c))
    );
    playTone('win');
    setToast('🎉 ¡Cupón sorpresa descubierto!');
    await supabase.from('coupons').update({ scratched_at: nowIso }).eq('id', couponId);
  };

  const handleUploadMemoryPhoto = async (couponId: string, file: File) => {
    if (!user) return;
    setUploadingPhotoForId(couponId);

    try {
      const { blob, dataUrl } = await compressImageFile(file);
      const path = `${user.id}/${couponId}-${Date.now()}.jpg`;
      let finalUrl = dataUrl;

      const { error: uploadErr } = await supabase.storage
        .from('coupon-memories')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });

      if (!uploadErr) {
        const { data: pubData } = supabase.storage.from('coupon-memories').getPublicUrl(path);
        if (pubData?.publicUrl) {
          finalUrl = pubData.publicUrl;
        }
      }

      setCoupons((prev) =>
        prev.map((c) => (c.id === couponId ? { ...c, memory_photo_url: finalUrl } : c))
      );

      const { error: dbErr } = await supabase
        .from('coupons')
        .update({ memory_photo_url: finalUrl })
        .eq('id', couponId);

      if (!dbErr) {
        playTone('coin');
        setToast('📸 ¡Foto de recuerdo guardada en el historial!');
      } else {
        setToast('Foto cargada en vista previa (ejecutá el SQL para guardarla en la nube).');
      }
    } catch {
      setToast('No se pudo procesar la foto seleccionada.');
    }

    setUploadingPhotoForId(null);
  };

  const handleCreateSpecialDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !user ||
      !activeCoupleId ||
      !specialTitleInput.trim() ||
      !specialDateInput ||
      !specialCouponTitleInput.trim()
    ) {
      return;
    }

    setSavingSpecialDate(true);
    const { data, error } = await supabase
      .from('couple_special_dates')
      .insert({
        couple_id: activeCoupleId,
        created_by: user.id,
        title: specialTitleInput.trim(),
        event_date: specialDateInput,
        coupon_title: specialCouponTitleInput.trim(),
        coupon_description: specialCouponDescInput.trim() || null,
        coupon_category: specialCouponCatInput,
      })
      .select()
      .single();

    if (!error && data) {
      setSpecialDates((prev) => [...prev, data as SpecialDateItem]);
      setSpecialTitleInput('');
      setSpecialDateInput('');
      setSpecialCouponTitleInput('');
      setSpecialCouponDescInput('');
      setSpecialCouponCatInput('romance');
      playTone('coin');
      setToast('📅 ¡Fecha especial agendada! El cupón se desbloqueará automáticamente ese día.');
    } else {
      setToast('No se pudo guardar la fecha especial (verificá que hayas ejecutado el SQL).');
    }
    setSavingSpecialDate(false);
  };

  const handleDeleteSpecialDate = async (id: string) => {
    await supabase.from('couple_special_dates').delete().eq('id', id);
    setSpecialDates((prev) => prev.filter((d) => d.id !== id));
    setToast('Fecha especial eliminada.');
  };

  const handleRepeatCoupon = async (sourceCoupon: CouponItem) => {
    if (!user) return;
    if (sourceCoupon.scope === 'shared' && !activeCoupleId) {
      setToast('Vinculá un espacio compartido para repetir este cupón.');
      return;
    }

    const basePayload = {
      title: sourceCoupon.title,
      description: sourceCoupon.description || '',
      category: sourceCoupon.category,
      scope: sourceCoupon.scope,
      created_by: user.id,
      recipient_id:
        sourceCoupon.scope === 'shared' ? firstOtherMember?.id || sourceCoupon.recipient_id : user.id,
      couple_id: sourceCoupon.scope === 'shared' ? activeCoupleId || sourceCoupon.couple_id : null,
      folder_id: sourceCoupon.folder_id || null,
      status: 'active' as const,
    };

    const maxUses = getMaxUses(sourceCoupon);
    let { data, error } = await supabase
      .from('coupons')
      .insert({
        ...basePayload,
        max_uses: maxUses,
        uses_count: 0,
        expires_at: null,
        reaction: null,
        is_scratch: false,
        scratched_at: null,
        memory_photo_url: null,
      })
      .select()
      .single();

    if (error) {
      const fallback = await supabase.from('coupons').insert(basePayload).select().single();
      data = fallback.data ? { ...fallback.data, max_uses: maxUses, uses_count: 0 } : null;
      error = fallback.error;
    }

    if (!error && data) {
      setCoupons((prev) => [data as CouponItem, ...prev]);
      setOwnershipFilter('ALL');
      playTone('coin');
      setToast(`¡Cupón "${sourceCoupon.title}" listo de nuevo en disponibles!`);
    } else {
      setToast('No se pudo repetir el cupón.');
    }
  };

  const handleSetReaction = async (couponId: string, emoji: string) => {
    const target = coupons.find((c) => c.id === couponId);
    if (!target) return;
    const nextReaction = target.reaction === emoji ? null : emoji;

    setCoupons((prev) =>
      prev.map((c) => (c.id === couponId ? { ...c, reaction: nextReaction } : c))
    );
    playTone('tick');

    await supabase.from('coupons').update({ reaction: nextReaction }).eq('id', couponId);
  };

  const handleSendPersonalToPartner = async (couponId: string) => {
    if (!activeCoupleId) {
      setUndoRedeem(null);
      setToast('Vinculá un espacio primero en la pestaña "Nuestra Pareja".');
      return;
    }

    const target = coupons.find((c) => c.id === couponId);
    const { data, error } = await supabase
      .from('coupons')
      .update({
        scope: 'shared',
        couple_id: activeCoupleId,
        recipient_id: firstOtherMember?.id || null,
        folder_id: null,
      })
      .eq('id', couponId)
      .select()
      .single();

    if (!error && data) {
      setCoupons((prev) => prev.map((c) => (c.id === couponId ? (data as CouponItem) : c)));
      if (target) {
        triggerCouplePush(
          activeCoupleId,
          `🎟️ ${resolvedDisplayName} te regaló un cupón`,
          target.title
        );
      }
      setUndoRedeem(null);
      setToast(`¡Cupón pasado a "${activeCouple?.name || 'el espacio compartido'}"!`);
    }
  };

  const handleRedeem = async (id: string, note?: string) => {
    if (!user) return;
    const target = coupons.find((c) => c.id === id);
    if (!target) return;

    if (isCouponExpired(target.expires_at)) {
      setToast('Este cupón ya venció y no se puede canjear.');
      return;
    }

    const prevStatus = target.status;
    const prevUses = getUsesCount(target);
    const maxUses = getMaxUses(target);
    const nextUses = prevUses + 1;
    const isFullyRedeemed = nextUses >= maxUses;

    const nowIso = new Date().toISOString();
    const cleanNote = note?.trim() || null;

    const baseUpdate = {
      status: isFullyRedeemed ? ('redeemed' as const) : ('active' as const),
      redeemed_at: nowIso,
      redeemed_by: user.id,
      redemption_note: cleanNote,
    };

    const extendedUpdate = {
      ...baseUpdate,
      uses_count: nextUses,
      scratched_at: target.scratched_at || nowIso,
    };

    let { data, error } = await supabase
      .from('coupons')
      .update(extendedUpdate)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      const fallback = await supabase
        .from('coupons')
        .update(baseUpdate)
        .eq('id', id)
        .select()
        .single();
      data = fallback.data
        ? { ...fallback.data, uses_count: nextUses, max_uses: maxUses }
        : null;
      error = fallback.error;
    }

    if (!error && data) {
      setCoupons((prev) => prev.map((c) => (c.id === id ? (data as CouponItem) : c)));
      setUndoRedeem({
        couponId: target.id,
        couponTitle: target.title,
        previousStatus: prevStatus,
        previousUsesCount: prevUses,
        previousRedeemedAt: target.redeemed_at,
        previousRedeemedBy: target.redeemed_by || null,
        previousNote: target.redemption_note || null,
      });

      playTone('win');

      if (target.couple_id) {
        triggerCouplePush(
          target.couple_id,
          `🔥 ${resolvedDisplayName} canjeó un cupón`,
          cleanNote ? `${target.title} — "${cleanNote}"` : target.title
        );
      }

      const creatorProfile = allRelatedProfiles.find((m) => m.id === target.created_by);
      const notifyEmail = creatorProfile?.email || user.email;
      const usageText = maxUses > 1 ? ` (uso ${nextUses}/${maxUses})` : '';
      const baseMsg = `Canjeaste "${target.title}"${usageText}.`;

      if (!notifyEmail) {
        setToast(`${baseMsg} (Sin correo registrado para avisar.)`);
        return;
      }

      setToast(`${baseMsg} Enviando aviso por correo a ${notifyEmail}...`);

      try {
        const isMine = target.created_by === user.id;
        const relationshipLabel = isMine ? 'TUYO (creado por vos)' : 'RECIBIDO / PARA VOS';
        const res = await fetch('/api/notify-redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toEmail: notifyEmail,
            couponTitle: target.title,
            couponDescription: target.description,
            redeemedByName: resolvedDisplayName,
            redeemedAt: nowIso,
            redemptionNote: cleanNote || undefined,
            relationshipLabel,
          }),
        });

        if (res.ok) {
          setToast(`${baseMsg} Correo enviado a ${notifyEmail}.`);
        } else {
          setToast(`${baseMsg} No se pudo enviar el correo a ${notifyEmail}.`);
        }
      } catch {
        setToast(`${baseMsg} Error de red al enviar el correo a ${notifyEmail}.`);
      }
    }
  };

  const handleUndoRedeem = async () => {
    if (!undoRedeem || undoing) return;
    setUndoing(true);

    const baseRestore = {
      status: undoRedeem.previousStatus,
      redeemed_at: undoRedeem.previousRedeemedAt,
      redeemed_by: undoRedeem.previousRedeemedBy,
      redemption_note: undoRedeem.previousNote,
    };

    let { data, error } = await supabase
      .from('coupons')
      .update({ ...baseRestore, uses_count: undoRedeem.previousUsesCount })
      .eq('id', undoRedeem.couponId)
      .select()
      .single();

    if (error) {
      const fallback = await supabase
        .from('coupons')
        .update(baseRestore)
        .eq('id', undoRedeem.couponId)
        .select()
        .single();
      data = fallback.data ? { ...fallback.data, uses_count: undoRedeem.previousUsesCount } : null;
      error = fallback.error;
    }

    if (!error && data) {
      setCoupons((prev) =>
        prev.map((c) => (c.id === undoRedeem.couponId ? (data as CouponItem) : c))
      );
      setToast(`Canje deshecho: "${undoRedeem.couponTitle}" volvió a su estado anterior.`);
      setUndoRedeem(null);
    } else {
      setToast('No se pudo deshacer el canje.');
    }

    setUndoing(false);
  };

  const handleDeleteCoupon = async (id: string) => {
    await supabase.from('coupons').delete().eq('id', id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    if (undoRedeem?.couponId === id) {
      setUndoRedeem(null);
    }
  };

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-600 font-medium">Cargando cuponera...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2">
              <Heart className="w-6 h-6 fill-rose-600" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Cuponera de Parejas</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Iniciá sesión para entrar a tu perfil y tus espacios compartidos
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tu nombre o apodo</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej: Agus"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            {authError && <p className="text-xs font-semibold text-red-600">{authError}</p>}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
            >
              {authSubmitting
                ? 'Procesando...'
                : authMode === 'login'
                ? 'Entrar a mi cuponera'
                : 'Registrarme'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const scopedFolders = folders.filter((f) =>
    scope === 'personal' ? f.scope === 'personal' : f.scope === 'shared' && f.couple_id === activeCoupleId
  );

  const scopedSpecialDates = specialDates.filter((d) => d.couple_id === activeCoupleId);

  const activeScopedCoupons = scopedCoupons.filter(
    (c) => c.status === 'active' && !isCouponExpired(c.expires_at)
  );
  const historyScopedCoupons = scopedCoupons.filter(
    (c) => c.status === 'redeemed' || isCouponExpired(c.expires_at)
  );

  const isHistoryView = ownershipFilter === 'HISTORY';
  const basePool = isHistoryView ? historyScopedCoupons : activeScopedCoupons;

  const ownershipFilteredCoupons = basePool.filter((c) => {
    if (isHistoryView) return true;
    if (ownershipFilter === 'MINE') return c.created_by === user.id;
    if (ownershipFilter === 'FOR_ME') {
      return scope === 'shared' ? c.created_by !== user.id : c.created_by === user.id;
    }
    return true;
  });

  const folderFilteredCoupons =
    selectedFolderId === 'ALL'
      ? ownershipFilteredCoupons
      : ownershipFilteredCoupons.filter((c) => c.folder_id === selectedFolderId);

  const visibleCoupons = folderFilteredCoupons
    .filter((c) => {
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.redemption_note && c.redemption_note.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (isHistoryView) {
        const timeA = a.redeemed_at ? new Date(a.redeemed_at).getTime() : 0;
        const timeB = b.redeemed_at ? new Date(b.redeemed_at).getTime() : 0;
        return timeB - timeA;
      }
      return 0;
    });

  const handleClearHistory = async () => {
    if (!user || visibleCoupons.length === 0) return;

    const confirmed = window.confirm(
      `¿Seguro que querés borrar ${visibleCoupons.length} ${
        visibleCoupons.length === 1 ? 'cupón del historial' : 'cupones del historial'
      }? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    setClearingHistory(true);
    const idsToDelete = visibleCoupons.map((c) => c.id);
    const { error } = await supabase.from('coupons').delete().in('id', idsToDelete);

    if (error) {
      setUndoRedeem(null);
      setToast('No se pudo borrar el historial.');
    } else {
      setCoupons((prev) => prev.filter((c) => !idsToDelete.includes(c.id)));
      if (undoRedeem && idsToDelete.includes(undoRedeem.couponId)) {
        setUndoRedeem(null);
      }
      setToast('Historial borrado.');
    }
    setClearingHistory(false);
  };

  const roulettePool = !isHistoryView
    ? visibleCoupons.filter((c) => !(c.is_scratch && !c.scratched_at && c.created_by !== user.id))
    : [];
  const wheelSlices = roulettePool.slice(0, 12);

  const openRouletteModal = () => {
    if (roulettePool.length === 0) {
      setToast('No hay cupones descubiertos disponibles en esta vista para sortear.');
      return;
    }
    if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
    setShowConfetti(false);
    setRouletteWinner(null);
    setRouletteNote('');
    setIsSpinning(false);
    setShowRoulette(true);
  };

  const closeRouletteModal = () => {
    clearRouletteTimers();
    if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
    setShowConfetti(false);
    setIsSpinning(false);
    setShowRoulette(false);
  };

  const openDuelModal = () => {
    if (coinTimeoutRef.current) clearTimeout(coinTimeoutRef.current);
    setIsFlippingCoin(false);
    setDuelWinnerSide(null);
    setDuelError(null);
    setShowDuel(true);
  };

  const closeDuelModal = () => {
    if (coinTimeoutRef.current) clearTimeout(coinTimeoutRef.current);
    setIsFlippingCoin(false);
    setShowDuel(false);
  };

  const handleFlipCoin = () => {
    if (isFlippingCoin) return;
    const cleanA = duelOptionA.trim();
    const cleanB = duelOptionB.trim();
    if (!cleanA || !cleanB) {
      setDuelError('Escribí las dos opciones para tirar la moneda.');
      return;
    }

    setDuelError(null);
    setDuelWinnerSide(null);
    setIsFlippingCoin(true);
    setCoinAnimKey((k) => k + 1);
    playTone('coin');

    const winner: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
    const currentMod = ((coinRotationY % 360) + 360) % 360;
    const targetMod = winner === 'A' ? 0 : 180;
    const delta = (targetMod - currentMod + 360) % 360;
    const fullSpins = 360 * 9;
    const nextRot = coinRotationY + fullSpins + delta;

    setCoinRotationY(nextRot);

    if (coinTimeoutRef.current) clearTimeout(coinTimeoutRef.current);
    coinTimeoutRef.current = setTimeout(() => {
      setIsFlippingCoin(false);
      setDuelWinnerSide(winner);
      playTone('win');
    }, 2550);
  };

  const handleCreateCouponFromDuel = () => {
    if (!winnerOptionText) return;
    const wagerText = duelWager.trim();
    closeDuelModal();
    openCreateModal({
      title: winnerOptionText,
      description: wagerText
        ? `Ganador del Desafío 1 a 1 (${duelOptionA.trim()} vs ${duelOptionB.trim()}). Apuesta: ${wagerText}.`
        : `Ganador del Desafío 1 a 1 (${duelOptionA.trim()} vs ${duelOptionB.trim()}).`,
      category: 'comodin',
    });
  };

  const handleSpinRoulette = () => {
    if (isSpinning || roulettePool.length === 0) return;
    clearRouletteTimers();
    if (confettiTimeoutRef.current) clearTimeout(confettiTimeoutRef.current);
    setShowConfetti(false);
    setIsSpinning(true);
    setRouletteWinner(null);
    setRouletteNote('');

    const chosenIndex = Math.floor(Math.random() * roulettePool.length);
    const chosenCoupon = roulettePool[chosenIndex];

    const sliceCount = Math.max(wheelSlices.length, 1);
    const visualIndex = chosenIndex % sliceCount;
    const sliceAngle = 360 / sliceCount;
    const targetSectorCenter = visualIndex * sliceAngle + sliceAngle / 2;

    const normalizedCurrent = ((rouletteAngle % 360) + 360) % 360;
    const desiredFinalMod = (360 - targetSectorCenter) % 360;
    const delta = (desiredFinalMod - normalizedCurrent + 360) % 360;
    const extraSpins = 360 * 6;
    const nextAngle = rouletteAngle + extraSpins + delta;

    setRouletteAngle(nextAngle);

    let tickCount = 0;
    tickIntervalRef.current = setInterval(() => {
      tickCount += 1;
      if (tickCount < 24) {
        playTone('tick');
      }
    }, 115);

    spinTimeoutRef.current = setTimeout(() => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      setIsSpinning(false);
      setRouletteWinner(chosenCoupon);
      playTone('win');
      setShowConfetti(true);
      confettiTimeoutRef.current = setTimeout(() => {
        setShowConfetti(false);
      }, 3500);
    }, 3250);
  };

  const handleRedeemRouletteWinner = async () => {
    if (!rouletteWinner || redeemingWinner) return;
    setRedeemingWinner(true);
    await handleRedeem(rouletteWinner.id, rouletteNote);
    setRedeemingWinner(false);
    closeRouletteModal();
  };

  const memberNames = otherMembers
    .map((m) => m.display_name || m.email || 'Integrante')
    .join(', ');

  const myAvatar = getAvatarStyle(profile?.avatar_color);

  const winnerCanRedeem = rouletteWinner
    ? scope === 'personal'
      ? true
      : rouletteWinner.created_by !== user.id
    : false;

  const winnerCreator = rouletteWinner
    ? allRelatedProfiles.find((m) => m.id === rouletteWinner.created_by)
    : null;

  const winnerFolder = rouletteWinner
    ? folders.find((f) => f.id === rouletteWinner.folder_id)
    : null;

  const winnerOptionText =
    duelWinnerSide === 'A'
      ? duelOptionA.trim()
      : duelWinnerSide === 'B'
      ? duelOptionB.trim()
      : '';

  const hasActiveSpace = !(scope === 'shared' && !activeCouple);

  return (
    <main className="min-h-screen bg-slate-50 pb-24 lg:pb-12">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 lg:px-8 py-3">
        <div className="max-w-lg lg:max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-base ${myAvatar.bg}`}>
              {profile?.avatar_emoji || '❤️'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm lg:text-base font-extrabold text-slate-900 leading-tight truncate">
                  {scope === 'shared'
                    ? activeCouple?.name || 'Nuestra Pareja'
                    : `Perfil de ${resolvedDisplayName}`}
                </h1>
                {stats.weeklyStreak > 0 && (
                  <span
                    title="Semanas seguidas canjeando cupones"
                    className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800"
                  >
                    <Flame className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                    {stats.weeklyStreak}s
                  </span>
                )}
              </div>
              <p className="text-[11px] lg:text-xs text-slate-500 truncate">
                {dataLoading && coupons.length === 0
                  ? 'Sincronizando cupones...'
                  : scope === 'shared'
                  ? otherMembers.length > 0
                    ? `Conectado con ${memberNames} (${members.length})`
                    : '1 integrante · Esperando que se sumen con el código'
                  : 'Tus cupones personales y borradores'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                soundEnabled
                  ? 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            {deferredInstallPrompt && (
              <button
                onClick={handleInstallPwa}
                title="Instalar App"
                className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-2.5 py-2 rounded-xl transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> App
              </button>
            )}
            <button
              type="button"
              onClick={openDuelModal}
              title="Desafío 1 a 1 con moneda"
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-2.5 lg:px-3.5 py-2 rounded-xl transition cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" /> Desafío
            </button>
            {hasActiveSpace && !isHistoryView && roulettePool.length > 0 && (
              <button
                type="button"
                onClick={openRouletteModal}
                title="Sortear un cupón disponible"
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-2.5 lg:px-3.5 py-2 rounded-xl transition cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" /> Ruleta
              </button>
            )}
            {hasActiveSpace && (
              <button
                onClick={() => openCreateModal()}
                className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 lg:px-4 py-2 rounded-xl transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> {scope === 'shared' ? 'Regalar' : 'Nuevo'}
              </button>
            )}
            <button
              onClick={handleSignOut}
              title="Cerrar sesión"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:hidden">
          <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 mt-3 bg-rose-50/70 border border-rose-100 p-1 rounded-xl">
            <button
              onClick={() => {
                setScope('shared');
                setSelectedFolderId('ALL');
                setOwnershipFilter('ALL');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === 'shared' ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-900/70 hover:text-rose-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Nuestra Pareja</span>
              {totalUnreadShared > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    scope === 'shared' ? 'bg-white text-rose-600' : 'bg-rose-600 text-white'
                  }`}
                >
                  {totalUnreadShared}
                </span>
              )}
            </button>
            <button
              onClick={() => {
                setScope('personal');
                setSelectedFolderId('ALL');
                setOwnershipFilter('ALL');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === 'personal' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" /> Mi Perfil
            </button>
          </div>

          {hasActiveSpace && (
            <>
              <div className="max-w-lg mx-auto flex items-center gap-1.5 mt-2 bg-slate-100 p-1.5 rounded-xl overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                {scope === 'shared' ? (
                  <>
                    <button
                      onClick={() => setOwnershipFilter('ALL')}
                      className={`flex-1 shrink-0 py-1.5 px-2.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                        ownershipFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Todos ({activeScopedCoupons.length})
                    </button>
                    <button
                      onClick={() => setOwnershipFilter('FOR_ME')}
                      className={`flex-1 shrink-0 py-1.5 px-2.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                        ownershipFilter === 'FOR_ME' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Para vos ({activeScopedCoupons.filter((c) => c.created_by !== user.id).length})
                    </button>
                    <button
                      onClick={() => setOwnershipFilter('MINE')}
                      className={`flex-1 shrink-0 py-1.5 px-2.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                        ownershipFilter === 'MINE' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Tuyos ({activeScopedCoupons.filter((c) => c.created_by === user.id).length})
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setOwnershipFilter('ALL')}
                    className={`flex-1 shrink-0 py-1.5 px-2.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                      ownershipFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Disponibles ({activeScopedCoupons.length})
                  </button>
                )}

                <button
                  onClick={() => setOwnershipFilter('HISTORY')}
                  className={`flex-1 shrink-0 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    ownershipFilter === 'HISTORY'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <History className="w-3 h-3 shrink-0" />
                  <span>Historial ({historyScopedCoupons.length})</span>
                </button>
              </div>

              <div className="max-w-lg mx-auto flex items-center gap-2 mt-2 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                <button
                  onClick={() => setSelectedFolderId('ALL')}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                    selectedFolderId === 'ALL'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Todas ({ownershipFilteredCoupons.length})
                </button>

                {scopedFolders.map((folder) => {
                  const count = ownershipFilteredCoupons.filter((c) => c.folder_id === folder.id).length;
                  const isSelected = selectedFolderId === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className={`shrink-0 inline-flex items-center rounded-full border text-xs font-bold transition ${
                        isSelected
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <button
                        onClick={() => setSelectedFolderId(folder.id)}
                        className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 cursor-pointer"
                      >
                        <Folder className="w-3 h-3" /> {folder.name} ({count})
                      </button>
                      <button
                        onClick={() => openEditFolderModal(folder)}
                        title="Renombrar carpeta"
                        className={`p-1 cursor-pointer ${
                          isSelected ? 'text-rose-100 hover:text-white' : 'text-slate-400 hover:text-slate-800'
                        }`}
                      >
                        <Pencil className="w-2.5 h-2.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteFolder(folder.id)}
                        title="Eliminar carpeta"
                        className={`pr-2 pl-0.5 py-1 rounded-r-full cursor-pointer ${
                          isSelected ? 'text-rose-200 hover:text-white' : 'text-slate-400 hover:text-red-600'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}

                <button
                  onClick={openNewFolderModal}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border border-dashed border-slate-300 text-slate-600 hover:border-rose-400 hover:text-rose-600 bg-slate-50 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" /> Nueva carpeta
                </button>
              </div>

              <div className="max-w-lg mx-auto flex items-center gap-1.5 mt-2 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                <button
                  onClick={() => setCategoryFilter('ALL')}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    categoryFilter === 'ALL'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todas las categorías
                </button>
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setCategoryFilter(cat.value)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      categoryFilter === cat.value
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="max-w-lg mx-auto mt-2 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isHistoryView
                      ? 'Buscar en el historial por título, detalle o nota...'
                      : 'Buscar cupón por título o detalle...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-rose-300"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      <div className="max-w-lg lg:max-w-6xl mx-auto p-4 lg:px-8 lg:py-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="hidden lg:grid grid-cols-2 gap-2 bg-white border border-slate-200 p-1.5 rounded-2xl shadow-2xs">
            <button
              onClick={() => {
                setScope('shared');
                setSelectedFolderId('ALL');
                setOwnershipFilter('ALL');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                scope === 'shared'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-rose-900/70 hover:bg-rose-50/70 hover:text-rose-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Nuestra Pareja</span>
              {totalUnreadShared > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    scope === 'shared' ? 'bg-white text-rose-600' : 'bg-rose-600 text-white'
                  }`}
                >
                  {totalUnreadShared}
                </span>
              )}
            </button>
            <button
              onClick={() => {
                setScope('personal');
                setSelectedFolderId('ALL');
                setOwnershipFilter('ALL');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                scope === 'personal'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <UserIcon className="w-4 h-4" /> Mi Perfil
            </button>
          </div>

          {hasActiveSpace && (
            <div className="hidden lg:block rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Carpetas
                </h2>
                <button
                  onClick={openNewFolderModal}
                  className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" /> Nueva
                </button>
              </div>

              <div className="space-y-1">
                <button
                  onClick={() => setSelectedFolderId('ALL')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedFolderId === 'ALL'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>Todas las carpetas</span>
                  <span className="text-[11px] opacity-80">{ownershipFilteredCoupons.length}</span>
                </button>

                {scopedFolders.map((folder) => {
                  const count = ownershipFilteredCoupons.filter((c) => c.folder_id === folder.id).length;
                  const isSelected = selectedFolderId === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className={`flex items-center justify-between rounded-xl text-xs font-bold transition ${
                        isSelected
                          ? 'bg-rose-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <button
                        onClick={() => setSelectedFolderId(folder.id)}
                        className="flex-1 flex items-center gap-2 px-3 py-2 text-left min-w-0 cursor-pointer"
                      >
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{folder.name}</span>
                        <span className="text-[11px] opacity-80 ml-auto">{count}</span>
                      </button>
                      <div className="flex items-center pr-1.5">
                        <button
                          onClick={() => openEditFolderModal(folder)}
                          title="Renombrar carpeta"
                          className={`p-1 rounded-lg cursor-pointer ${
                            isSelected ? 'text-rose-100 hover:text-white' : 'text-slate-400 hover:text-slate-800'
                          }`}
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteFolder(folder.id)}
                          title="Eliminar carpeta"
                          className={`p-1 rounded-lg cursor-pointer ${
                            isSelected ? 'text-rose-200 hover:text-white' : 'text-slate-400 hover:text-red-600'
                          }`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {hasActiveSpace && (
            <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
              <button
                type="button"
                onClick={() => setShowStats((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Estadísticas · {stats.redeemedCount} canjeados de {stats.totalCoupons}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Racha: {stats.weeklyStreak}{' '}
                      {stats.weeklyStreak === 1 ? 'semana seguida' : 'semanas seguidas'} · Top:{' '}
                      {stats.topCategoryLabel}
                    </p>
                  </div>
                </div>
                <span className="text-slate-500">
                  {showStats ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showStats && (
                <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-amber-700">Racha semanal</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                      {stats.weeklyStreak} {stats.weeklyStreak === 1 ? 'semana' : 'semanas'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Creados por vos</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">{stats.createdByMe}</p>
                  </div>
                  {scope === 'shared' ? (
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">De tu pareja / grupo</p>
                      <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                        {stats.createdByPartner}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Canjeados</p>
                      <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                        {stats.redeemedCount}
                      </p>
                    </div>
                  )}
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Categoría favorita</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {stats.topCategoryLabel}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-xl bg-rose-50/60 border border-rose-100 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-rose-600">Último plan canjeado</p>
                    <p className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">
                      {stats.lastPlanTitle}
                      {stats.lastPlanDate ? ` · ${stats.lastPlanDate}` : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {scope === 'personal' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center text-lg ${myAvatar.bg}`}>
                    {profile?.avatar_emoji || '❤️'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 truncate">{resolvedDisplayName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProfile((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> {editingProfile ? 'Cancelar' : 'Editar'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={pushLoading}
                  onClick={handleEnablePush}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    pushEnabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  {pushLoading
                    ? 'Activando...'
                    : pushEnabled
                    ? 'Push activas'
                    : 'Activar notificaciones Push'}
                </button>

                {deferredInstallPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallPwa}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Instalar App
                  </button>
                )}
              </div>

              {editingProfile && (
                <form onSubmit={handleSaveProfile} className="pt-2 border-t border-slate-100 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nombre visible</label>
                    <input
                      type="text"
                      required
                      value={profileNameInput}
                      onChange={(e) => setProfileNameInput(e.target.value)}
                      placeholder="Tu nombre o apodo"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ícono / Avatar</label>
                    <div className="flex flex-wrap gap-1.5">
                      {AVATAR_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setProfileEmojiInput(em)}
                          className={`w-8 h-8 rounded-xl text-base flex items-center justify-center border transition cursor-pointer ${
                            profileEmojiInput === em
                              ? 'border-rose-600 bg-rose-50 scale-105'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Color de perfil</label>
                    <div className="flex items-center gap-2">
                      {AVATAR_COLORS.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setProfileColorInput(col.id)}
                          className={`w-7 h-7 rounded-full ${col.bg} transition cursor-pointer ${
                            profileColorInput === col.id ? `ring-2 ${col.ring} scale-110` : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    {savingProfile ? 'Guardando...' : 'Guardar perfil'}
                  </button>
                </form>
              )}
            </div>
          )}

          {scope === 'shared' && activeCouple && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  Código ({members.length} {members.length === 1 ? 'integrante' : 'integrantes'}):
                </p>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
                  <span className="font-mono text-xs font-extrabold tracking-wider text-slate-900">
                    {activeCouple.invite_code}
                  </span>
                  <button
                    onClick={handleCopyInviteCode}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copiar
                      </>
                    )}
                  </button>
                </div>
              </div>

              {members.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const style = getAvatarStyle(m.avatar_color);
                    return (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-full px-2.5 py-0.5 text-slate-700"
                      >
                        <span className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] ${style.bg}`}>
                          {m.avatar_emoji || '❤️'}
                        </span>
                        {m.display_name || m.email || 'Integrante'}
                        {m.id === user.id ? ' (vos)' : ''}
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSpecialDatesModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                >
                  <CalendarHeart className="w-3.5 h-3.5" /> Fechas ({scopedSpecialDates.length})
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={managingSpace}
                    onClick={handleLeaveCouple}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Salir
                  </button>
                  <button
                    type="button"
                    disabled={managingSpace}
                    onClick={handleDeleteCouple}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Borrar
                  </button>
                </div>
              </div>
            </div>
          )}

          {scope === 'shared' && activeCouple && (
            <div className="hidden lg:block space-y-2.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-rose-600">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <h2 className="text-xs font-extrabold text-slate-800">
                    Crear otro espacio compartido
                  </h2>
                </div>
                <form onSubmit={handleCreateCouple} className="space-y-2">
                  <input
                    type="text"
                    value={coupleNameInput}
                    onChange={(e) => setCoupleNameInput(e.target.value)}
                    placeholder="Nombre del nuevo espacio"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    Generar código único
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <h2 className="text-xs font-extrabold text-slate-800">Unirme a otro código</h2>
                </div>
                <form onSubmit={handleJoinCouple} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    placeholder="AMOR-XXXXX"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono uppercase text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    Unirme
                  </button>
                </form>
              </div>
            </div>
          )}
        </aside>

        <section className="lg:col-span-8 space-y-4 mt-4 lg:mt-0">
          {hasActiveSpace && (
            <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {scope === 'shared' ? (
                    <>
                      <button
                        onClick={() => setOwnershipFilter('ALL')}
                        className={`py-1.5 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                          ownershipFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        Todos ({activeScopedCoupons.length})
                      </button>
                      <button
                        onClick={() => setOwnershipFilter('FOR_ME')}
                        className={`py-1.5 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                          ownershipFilter === 'FOR_ME' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        Para vos ({activeScopedCoupons.filter((c) => c.created_by !== user.id).length})
                      </button>
                      <button
                        onClick={() => setOwnershipFilter('MINE')}
                        className={`py-1.5 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                          ownershipFilter === 'MINE' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        Tuyos ({activeScopedCoupons.filter((c) => c.created_by === user.id).length})
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setOwnershipFilter('ALL')}
                      className={`py-1.5 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                        ownershipFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Disponibles ({activeScopedCoupons.length})
                    </button>
                  )}

                  <button
                    onClick={() => setOwnershipFilter('HISTORY')}
                    className={`inline-flex items-center gap-1.5 py-1.5 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                      ownershipFilter === 'HISTORY'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Historial ({historyScopedCoupons.length})</span>
                  </button>
                </div>

                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar cupón..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-rose-300"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setCategoryFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    categoryFilter === 'ALL'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todas las categorías
                </button>
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setCategoryFilter(cat.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      categoryFilter === cat.value
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {toast && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-800 flex items-center justify-between gap-2">
              <span className="min-w-0">{toast}</span>
              <div className="flex items-center gap-2 shrink-0">
                {undoRedeem && (
                  <button
                    type="button"
                    disabled={undoing}
                    onClick={handleUndoRedeem}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition cursor-pointer"
                  >
                    <Undo2 className="w-3 h-3" />
                    {undoing ? 'Deshaciendo...' : 'Deshacer'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setToast(null);
                    setUndoRedeem(null);
                  }}
                  className="text-emerald-700 underline cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}

          {dataLoading && coupons.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">Cargando tus cupones...</p>
              <p className="text-xs text-slate-500">Ya ingresaste; estamos trayendo tu información.</p>
            </div>
          ) : scope === 'shared' && !activeCouple ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-600">
                  <Heart className="w-5 h-5 fill-rose-600" />
                  <h2 className="text-base font-extrabold text-slate-900">Crear espacio compartido</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Generá un código único para armar una cuponera y compartilo con tu pareja o integrantes.
                </p>
                <form onSubmit={handleCreateCouple} className="space-y-2.5">
                  <input
                    type="text"
                    value={coupleNameInput}
                    onChange={(e) => setCoupleNameInput(e.target.value)}
                    placeholder="Nombre de la cuponera (ej: Nuestra Cuponera)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-sm transition cursor-pointer"
                  >
                    Generar código único
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-800">
                  <Link2 className="w-5 h-5" />
                  <h2 className="text-base font-extrabold text-slate-900">Ya tengo un código</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Si ya crearon el espacio, pegá acá el código para sumarte.
                </p>
                <form onSubmit={handleJoinCouple} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    placeholder="AMOR-XXXXX"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-sm transition cursor-pointer"
                  >
                    Unirme
                  </button>
                </form>
              </div>
            </div>
          ) : isHistoryView ? (
            <div className="space-y-3">
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs lg:text-sm font-extrabold text-slate-900">
                    Historial ({visibleCoupons.length})
                  </h2>
                  <p className="text-[11px] lg:text-xs text-slate-500">
                    Canjeados o vencidos en {scope === 'shared' ? activeCouple?.name : 'tu perfil'}
                  </p>
                </div>

                {visibleCoupons.length > 0 && (
                  <button
                    type="button"
                    disabled={clearingHistory}
                    onClick={handleClearHistory}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {clearingHistory ? 'Borrando...' : 'Borrar historial'}
                  </button>
                )}
              </div>

              {visibleCoupons.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-1.5">
                  <p className="text-sm font-bold text-slate-700">No hay cupones en el historial.</p>
                  <p className="text-xs text-slate-500">
                    Cuando canjees un cupón va a aparecer acá con su foto de recuerdo, reacción y botón para repetir.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {visibleCoupons.map((coupon) => {
                    const folderObj = folders.find((f) => f.id === coupon.folder_id);
                    const creatorProfile = allRelatedProfiles.find((m) => m.id === coupon.created_by);
                    const redeemerProfile = allRelatedProfiles.find((m) => m.id === coupon.redeemed_by);
                    const redeemerStyle = getAvatarStyle(redeemerProfile?.avatar_color);
                    const catMeta = getCategoryMeta(coupon.category);
                    const expired = isCouponExpired(coupon.expires_at);
                    const dateStr = formatDateLabel(coupon.redeemed_at || coupon.expires_at);
                    const timeStr = coupon.redeemed_at ? formatTimeOnly(coupon.redeemed_at) : '';
                    const creatorName =
                      coupon.created_by === user.id
                        ? 'vos'
                        : creatorProfile?.display_name || creatorProfile?.email || 'un integrante';
                    const redeemerName =
                      coupon.redeemed_by === user.id
                        ? 'Vos'
                        : redeemerProfile?.display_name || redeemerProfile?.email || 'Integrante';

                    return (
                      <div
                        key={coupon.id}
                        className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3 className="text-sm font-extrabold text-slate-900">{coupon.title}</h3>
                                {expired && coupon.status !== 'redeemed' && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                    Vencido
                                  </span>
                                )}
                              </div>
                              {coupon.description && (
                                <p className="text-xs text-slate-500 mt-0.5">{coupon.description}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${catMeta.badgeClass}`}>
                                {catMeta.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteCoupon(coupon.id)}
                                title="Borrar este cupón del historial"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {coupon.redemption_note && (
                            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 flex items-start gap-2">
                              <MessageSquareQuote className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                              <p className="text-xs text-slate-700">&ldquo;{coupon.redemption_note}&rdquo;</p>
                            </div>
                          )}

                          {coupon.memory_photo_url ? (
                            <div className="relative rounded-xl overflow-hidden border border-slate-200">
                              <img
                                src={coupon.memory_photo_url}
                                alt={`Recuerdo de ${coupon.title}`}
                                className="w-full max-h-52 object-cover"
                              />
                              <label className="absolute bottom-2 right-2 inline-flex items-center gap-1 bg-black/70 hover:bg-black text-white text-[11px] font-bold px-2.5 py-1 rounded-lg cursor-pointer">
                                <Camera className="w-3 h-3" />
                                {uploadingPhotoForId === coupon.id ? 'Subiendo...' : 'Cambiar foto'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleUploadMemoryPhoto(coupon.id, file);
                                  }}
                                />
                              </label>
                            </div>
                          ) : (
                            <div>
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer">
                                <Camera className="w-3.5 h-3.5 text-rose-600" />
                                {uploadingPhotoForId === coupon.id
                                  ? 'Subiendo recuerdo...'
                                  : 'Agregar foto recuerdo'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleUploadMemoryPhoto(coupon.id, file);
                                  }}
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {QUICK_REACTIONS.map((emoji) => {
                                const active = coupon.reaction === emoji;
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleSetReaction(coupon.id, emoji)}
                                    className={`px-2 py-1 rounded-lg text-xs border transition cursor-pointer ${
                                      active
                                        ? 'bg-rose-50 border-rose-300 scale-105 font-bold'
                                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {emoji}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRepeatCoupon(coupon)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                            >
                              <Repeat className="w-3 h-3" /> Repetir
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                              <span
                                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] ${redeemerStyle.bg}`}
                              >
                                {redeemerProfile?.avatar_emoji || '✅'}
                              </span>
                              <span>
                                {coupon.redeemed_by ? `Por ${redeemerName}` : 'Sin canjear'}
                                {scope === 'shared' ? ` · De ${creatorName}` : ''}
                              </span>
                            </div>

                            <div className="inline-flex items-center gap-2">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {dateStr}
                              </span>
                              {timeStr && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {timeStr}
                                </span>
                              )}
                              {folderObj && (
                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                                  <Folder className="w-2.5 h-2.5" /> {folderObj.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : visibleCoupons.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">
                {scope === 'shared'
                  ? 'No hay cupones disponibles con estos filtros.'
                  : 'Todavía no tenés cupones disponibles en tu perfil individual.'}
              </p>
              <p className="text-xs text-slate-500">
                {scope === 'shared'
                  ? 'Probá cambiar los filtros o tocá "Regalar" para mandar un cupón al espacio.'
                  : 'Creá un cupón personal y cuando quieras pasalo al espacio compartido con un toque.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleCoupons.map((coupon) => {
                const folderObj = folders.find((f) => f.id === coupon.folder_id);
                const isCreatedByMe = coupon.created_by === user.id;
                const creatorProfile = allRelatedProfiles.find((m) => m.id === coupon.created_by);
                const redeemerProfile = allRelatedProfiles.find((m) => m.id === coupon.redeemed_by);
                const creatorLabel =
                  creatorProfile?.display_name || creatorProfile?.email || 'tu pareja';

                if (
                  scope === 'shared' &&
                  !isCreatedByMe &&
                  coupon.is_scratch &&
                  !coupon.scratched_at
                ) {
                  return (
                    <ScratchCouponCard
                      key={coupon.id}
                      coupon={coupon}
                      authorLabel={`De ${creatorLabel}`}
                      onReveal={handleRevealScratch}
                    />
                  );
                }

                const canRedeem = scope === 'personal' ? true : !isCreatedByMe;
                const ownershipBadge =
                  scope === 'shared' ? (isCreatedByMe ? 'Tuyo' : 'Para vos') : 'Personal';
                const authorLabel =
                  scope === 'shared'
                    ? isCreatedByMe
                      ? 'Creado por vos'
                      : `De ${creatorLabel}`
                    : undefined;

                const redeemedByLabel = coupon.redeemed_by
                  ? `Canjeado por ${
                      redeemerProfile?.display_name ||
                      redeemerProfile?.email ||
                      (coupon.redeemed_by === user.id ? 'vos' : 'un integrante')
                    }`
                  : undefined;

                const maxUses = getMaxUses(coupon);
                const usesCount = getUsesCount(coupon);
                const showPendingScratchBadge =
                  isCreatedByMe && coupon.is_scratch && !coupon.scratched_at;

                return (
                  <div key={coupon.id} className="space-y-1.5">
                    {(maxUses > 1 || coupon.expires_at || showPendingScratchBadge) && (
                      <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] font-bold text-slate-600">
                        {showPendingScratchBadge && (
                          <span className="inline-flex items-center gap-1 bg-pink-50 text-pink-700 border border-pink-200 px-2 py-0.5 rounded-full">
                            <Gift className="w-3 h-3" /> Sorpresa sin raspar aún
                          </span>
                        )}
                        {maxUses > 1 && (
                          <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                            <Flame className="w-3 h-3" /> Usos: {usesCount}/{maxUses}
                          </span>
                        )}
                        {coupon.expires_at && (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                            <Timer className="w-3 h-3" /> Vence {formatDateLabel(coupon.expires_at)}
                          </span>
                        )}
                      </div>
                    )}
                    <CouponCard
                      id={coupon.id}
                      title={coupon.title}
                      description={coupon.description}
                      category={coupon.category}
                      folder={folderObj?.name}
                      status={coupon.status}
                      canRedeem={canRedeem}
                      isMine={isCreatedByMe}
                      ownershipBadge={ownershipBadge}
                      authorLabel={authorLabel}
                      redeemedAt={coupon.redeemed_at || undefined}
                      redeemedByLabel={redeemedByLabel}
                      redemptionNote={coupon.redemption_note || undefined}
                      onRedeem={handleRedeem}
                      onEdit={isCreatedByMe || scope === 'personal' ? openEditCouponModal : undefined}
                      onDelete={isCreatedByMe ? handleDeleteCoupon : undefined}
                      onSendToPartner={
                        scope === 'personal' && coupon.status === 'active' && activeCouple
                          ? handleSendPersonalToPartner
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}

          {scope === 'shared' && activeCouple && (
            <div className="lg:hidden pt-1 space-y-2.5">
              <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-rose-600">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <h2 className="text-xs font-extrabold text-slate-800">
                    Crear otro espacio (sin perder {activeCouple.name})
                  </h2>
                </div>
                <form onSubmit={handleCreateCouple} className="space-y-2">
                  <input
                    type="text"
                    value={coupleNameInput}
                    onChange={(e) => setCoupleNameInput(e.target.value)}
                    placeholder="Nombre del nuevo espacio"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    Generar código único
                  </button>
                </form>
              </div>

              <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-slate-700">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <h2 className="text-xs font-extrabold text-slate-800">
                    Unirme a otro código (manteniendo los actuales)
                  </h2>
                </div>
                <form onSubmit={handleJoinCouple} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    placeholder="AMOR-XXXXX"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono uppercase text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={linkingCouple}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    Unirme
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>

      {showSpecialDatesModal && activeCouple && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <CalendarHeart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Fechas especiales</h2>
                  <p className="text-[11px] text-slate-500">
                    Desbloquea un cupón sorpresa ese día
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSpecialDatesModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSpecialDate} className="space-y-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <p className="text-[11px] font-extrabold text-slate-700">Agendar nueva fecha</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={specialTitleInput}
                  onChange={(e) => setSpecialTitleInput(e.target.value)}
                  placeholder="Ej: Aniversario"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="date"
                  required
                  value={specialDateInput}
                  onChange={(e) => setSpecialDateInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>
              <input
                type="text"
                required
                value={specialCouponTitleInput}
                onChange={(e) => setSpecialCouponTitleInput(e.target.value)}
                placeholder="Título del cupón sorpresa (ej: Cena especial)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={specialCouponDescInput}
                  onChange={(e) => setSpecialCouponDescInput(e.target.value)}
                  placeholder="Detalle opcional"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
                <select
                  value={specialCouponCatInput}
                  onChange={(e) => setSpecialCouponCatInput(e.target.value as Category)}
                  className="rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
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
                disabled={savingSpecialDate}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
              >
                {savingSpecialDate ? 'Guardando...' : 'Agendar fecha especial'}
              </button>
            </form>

            <div className="space-y-2">
              {scopedSpecialDates.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-3">
                  Todavía no hay fechas especiales agendadas en este espacio.
                </p>
              ) : (
                scopedSpecialDates.map((sd) => (
                  <div
                    key={sd.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {sd.title} · <span className="text-rose-600">{sd.event_date}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Regalo: {sd.coupon_title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSpecialDate(sd.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showDuel && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-hidden">
          <style>{`
            @keyframes cuponeraCoinJump {
              0% {
                transform: translateY(0px) scale(1);
              }
              42% {
                transform: translateY(-54px) scale(1.14);
              }
              76% {
                transform: translateY(-8px) scale(1.02);
              }
              88% {
                transform: translateY(-18px) scale(1.05);
              }
              100% {
                transform: translateY(0px) scale(1);
              }
            }

            @keyframes cuponeraCoinSpin3D {
              0% {
                transform: rotateX(0deg) rotateY(0deg);
              }
              25% {
                transform: rotateX(18deg) rotateY(900deg);
              }
              55% {
                transform: rotateX(-16deg) rotateY(1980deg);
              }
              82% {
                transform: rotateX(10deg) rotateY(2880deg);
              }
              100% {
                transform: rotateX(0deg) rotateY(var(--coin-target-y, 0deg));
              }
            }
          `}</style>

          <div className="w-full max-w-md bg-white rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Swords className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Desafío 1 a 1</h2>
                  <p className="text-[11px] text-slate-500">
                    Dos opciones frente a frente, decide la moneda
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDuelModal}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CHALLENGE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isFlippingCoin}
                  onClick={() => {
                    setDuelOptionA(preset.optA);
                    setDuelOptionB(preset.optB);
                    if (preset.wager) setDuelWager(preset.wager);
                    setDuelWinnerSide(null);
                    setDuelError(null);
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 transition cursor-pointer"
                >
                  {preset.label}: {preset.optA} vs {preset.optB}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-extrabold text-rose-600 mb-1">
                  Opción 1 (Cara)
                </label>
                <input
                  type="text"
                  disabled={isFlippingCoin}
                  value={duelOptionA}
                  onChange={(e) => {
                    setDuelOptionA(e.target.value);
                    setDuelWinnerSide(null);
                  }}
                  placeholder="Ej: Pizza"
                  className="w-full rounded-xl border border-rose-200 bg-rose-50/40 px-3 py-2 text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-indigo-600 mb-1">
                  Opción 2 (Ceca)
                </label>
                <input
                  type="text"
                  disabled={isFlippingCoin}
                  value={duelOptionB}
                  onChange={(e) => {
                    setDuelOptionB(e.target.value);
                    setDuelWinnerSide(null);
                  }}
                  placeholder="Ej: Hamburguesas"
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2 text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Apuesta o regla del desafío (opcional)
              </label>
              <input
                type="text"
                disabled={isFlippingCoin}
                value={duelWager}
                onChange={(e) => setDuelWager(e.target.value)}
                placeholder="Ej: El que pierde lava los platos o invita algo"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>

            {duelError && <p className="text-xs font-bold text-red-600">{duelError}</p>}

            <div className="flex flex-col items-center justify-center pt-10 pb-2">
              <div
                key={coinAnimKey}
                style={{
                  animation: isFlippingCoin
                    ? 'cuponeraCoinJump 2.5s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                    : 'none',
                }}
              >
                <div
                  className="relative w-36 h-36"
                  style={{
                    perspective: '1100px',
                  }}
                >
                  <div
                    style={
                      {
                        transformStyle: 'preserve-3d',
                        '--coin-target-y': `${coinRotationY}deg`,
                        transform: isFlippingCoin
                          ? undefined
                          : `rotateX(0deg) rotateY(${coinRotationY}deg)`,
                        animation: isFlippingCoin
                          ? 'cuponeraCoinSpin3D 2.5s cubic-bezier(0.16, 0.88, 0.24, 1) forwards'
                          : 'none',
                      } as React.CSSProperties
                    }
                    className="w-full h-full relative"
                  >
                    <div
                      style={{ backfaceVisibility: 'hidden' }}
                      className="absolute inset-0 rounded-full bg-gradient-to-br from-rose-500 via-rose-600 to-rose-800 border-4 border-amber-300 ring-2 ring-amber-500/50 shadow-xl flex flex-col items-center justify-center p-3 text-center text-white"
                    >
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                        Opción 1
                      </span>
                      <span className="text-xs font-extrabold leading-tight line-clamp-2 mt-1">
                        {duelOptionA.trim() || 'A'}
                      </span>
                    </div>

                    <div
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 border-4 border-amber-300 ring-2 ring-amber-500/50 shadow-xl flex flex-col items-center justify-center p-3 text-center text-white"
                    >
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                        Opción 2
                      </span>
                      <span className="text-xs font-extrabold leading-tight line-clamp-2 mt-1">
                        {duelOptionB.trim() || 'B'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {duelWinnerSide && winnerOptionText ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                  ¡Ganó el desafío! ({duelWinnerSide === 'A' ? 'Opción 1' : 'Opción 2'})
                </p>
                <h3 className="text-base font-extrabold text-slate-900">{winnerOptionText}</h3>
                {duelWager.trim() && (
                  <p className="text-xs text-slate-600">Apuesta: &ldquo;{duelWager.trim()}&rdquo;</p>
                )}
                {hasActiveSpace && (
                  <button
                    type="button"
                    onClick={handleCreateCouponFromDuel}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Crear cupón con este resultado
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleFlipCoin}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Lanzar de nuevo
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isFlippingCoin}
                onClick={handleFlipCoin}
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm transition cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                {isFlippingCoin ? 'Girando moneda en el aire...' : '¡Lanzar moneda!'}
              </button>
            )}
          </div>
        </div>
      )}

      {showRoulette && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-hidden">
          <style>{`
            @keyframes cuponeraConfettiFall {
              0% {
                transform: translateY(-20px) rotate(0deg);
                opacity: 1;
              }
              100% {
                transform: translateY(85vh) rotate(var(--confetti-rot, 180deg));
                opacity: 0;
              }
            }
          `}</style>

          {showConfetti && (
            <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
              {CONFETTI_PIECES.map((piece, idx) => (
                <span
                  key={idx}
                  style={{
                    left: piece.left,
                    top: '-12px',
                    width: idx % 2 === 0 ? '9px' : '7px',
                    height: idx % 2 === 0 ? '14px' : '10px',
                    backgroundColor: piece.color,
                    ['--confetti-rot' as string]: piece.rot,
                    animation: `cuponeraConfettiFall ${piece.duration} ease-in ${piece.delay} forwards`,
                  }}
                  className="absolute rounded-xs block"
                />
              ))}
            </div>
          )}

          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Dices className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Ruleta de Cupones</h2>
                  <p className="text-[11px] text-slate-500">
                    {roulettePool.length}{' '}
                    {roulettePool.length === 1 ? 'cupón en juego' : 'cupones en juego'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRouletteModal}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex flex-col items-center justify-center pt-3 pb-1">
              <div className="z-10 -mb-2.5 w-0 h-0 border-l-[11px] border-l-transparent border-r-[11px] border-r-transparent border-t-[18px] border-t-slate-900 drop-shadow" />

              <div className="relative w-64 h-64 rounded-full p-2 bg-slate-900 shadow-inner">
                <div
                  className="w-full h-full rounded-full overflow-hidden"
                  style={{
                    transform: `rotate(${rouletteAngle}deg)`,
                    transition: isSpinning
                      ? 'transform 3.2s cubic-bezier(0.15, 0.85, 0.25, 1)'
                      : 'none',
                  }}
                >
                  <svg viewBox="0 0 200 200" className="w-full h-full">
                    {wheelSlices.length === 1 ? (
                      <g>
                        <circle cx="100" cy="100" r="98" fill={ROULETTE_COLORS[0]} />
                        {formatWheelLines(wheelSlices[0].title, 2, 16).map((line, lineIdx) => (
                          <text
                            key={lineIdx}
                            x="100"
                            y={54 + lineIdx * 13}
                            fill="#ffffff"
                            fontSize="10.5"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {line}
                          </text>
                        ))}
                      </g>
                    ) : (
                      wheelSlices.map((item, idx) => {
                        const sliceAngle = 360 / wheelSlices.length;
                        const startAngle = idx * sliceAngle;
                        const endAngle = startAngle + sliceAngle;
                        const midAngle = startAngle + sliceAngle / 2;
                        const radiusPos = wheelSlices.length <= 6 ? 63 : 66;
                        const textPos = polarToCartesian(100, 100, radiusPos, midAngle);
                        const fontSize =
                          wheelSlices.length <= 4 ? 8.8 : wheelSlices.length <= 7 ? 7.8 : 6.8;
                        const maxChars = wheelSlices.length <= 6 ? 11 : 9;
                        const lines = formatWheelLines(item.title, 2, maxChars);

                        return (
                          <g key={item.id}>
                            <path
                              d={describeSectorPath(100, 100, 98, startAngle, endAngle)}
                              fill={ROULETTE_COLORS[idx % ROULETTE_COLORS.length]}
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                            <g transform={`translate(${textPos.x}, ${textPos.y}) rotate(${midAngle})`}>
                              {lines.map((line, lineIdx) => {
                                const yOffset =
                                  lines.length === 1
                                    ? 0
                                    : lineIdx === 0
                                    ? -(fontSize * 0.58)
                                    : fontSize * 0.58;
                                return (
                                  <text
                                    key={lineIdx}
                                    x={0}
                                    y={yOffset}
                                    fill="#ffffff"
                                    fontSize={fontSize}
                                    fontWeight="800"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                  >
                                    {line}
                                  </text>
                                );
                              })}
                            </g>
                          </g>
                        );
                      })
                    )}
                    <circle cx="100" cy="100" r="18" fill="#0f172a" stroke="#ffffff" strokeWidth="3" />
                  </svg>
                </div>
              </div>
            </div>

            {rouletteWinner ? (
              <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                      ¡Salió sorteado!
                    </p>
                    <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                      {rouletteWinner.title}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      getCategoryMeta(rouletteWinner.category).badgeClass
                    }`}
                  >
                    {getCategoryMeta(rouletteWinner.category).label}
                  </span>
                </div>

                {rouletteWinner.description && (
                  <p className="text-xs text-slate-600">{rouletteWinner.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  {scope === 'shared' && (
                    <span>
                      {rouletteWinner.created_by === user.id
                        ? 'Creado por vos'
                        : `De ${winnerCreator?.display_name || winnerCreator?.email || 'un integrante'}`}
                    </span>
                  )}
                  {winnerFolder && (
                    <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2 py-0.5 rounded-full font-bold text-slate-700">
                      <Folder className="w-2.5 h-2.5" /> {winnerFolder.name}
                    </span>
                  )}
                </div>

                {winnerCanRedeem ? (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={rouletteNote}
                      onChange={(e) => setRouletteNote(e.target.value)}
                      placeholder="Nota opcional al canjear (ej: Hoy a la noche)"
                      className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      disabled={redeemingWinner}
                      onClick={handleRedeemRouletteWinner}
                      className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
                    >
                      {redeemingWinner ? 'Canjeando...' : 'Canjear este cupón ahora'}
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                    Este cupón lo creaste vos: le toca canjearlo a tu pareja.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSpinRoulette}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Girar de nuevo
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSpinning}
                onClick={handleSpinRoulette}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm transition cursor-pointer shadow-xs"
              >
                {isSpinning ? 'Girando...' : '¡Girar ruleta!'}
              </button>
            )}
          </div>
        </div>
      )}

      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingFolder
                  ? 'Renombrar carpeta'
                  : `Nueva carpeta (${scope === 'shared' ? activeCouple?.name || 'Compartida' : 'Personal'})`}
              </h2>
              <button
                onClick={() => {
                  setShowFolderModal(false);
                  setEditingFolder(null);
                  setFolderNameInput('');
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFolder} className="space-y-3">
              <input
                type="text"
                required
                autoFocus
                value={folderNameInput}
                onChange={(e) => setFolderNameInput(e.target.value)}
                placeholder="Ej: Amor, Finde, Escapada..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
              >
                {editingFolder ? 'Guardar cambios' : 'Crear carpeta'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingCouponId
                  ? 'Editar Cupón'
                  : scope === 'shared'
                  ? `Regalar en ${activeCouple?.name || 'el espacio'}`
                  : 'Nuevo Cupón Personal'}
              </h2>
              <button
                onClick={resetCouponForm}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingCouponId && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Plantillas rápidas (1 clic)
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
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
            )}

            <form onSubmit={handleSaveCoupon} className="space-y-3">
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
                    value={couponFolderId}
                    onChange={(e) => setCouponFolderId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                  >
                    <option value="">Sin carpeta</option>
                    {scopedFolders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vencimiento (opcional)
                  </label>
                  <input
                    type="date"
                    value={expiresDateInput}
                    onChange={(e) => setExpiresDateInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cantidad de usos
                  </label>
                  <select
                    value={maxUsesInput}
                    onChange={(e) => setMaxUsesInput(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                  >
                    <option value={1}>1 uso (clásico)</option>
                    <option value={2}>2 usos</option>
                    <option value={3}>3 usos</option>
                    <option value={5}>5 usos</option>
                  </select>
                </div>
              </div>

              {scope === 'shared' && (
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/50 px-3.5 py-2.5 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-rose-600 shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Regalo sorpresa (raspar para descubrir)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Tu pareja tendrá que raspar la tarjeta para ver qué dice
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isScratchInput}
                    onChange={(e) => setIsScratchInput(e.target.checked)}
                    className="w-4 h-4 accent-rose-600"
                  />
                </label>
              )}

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl transition cursor-pointer"
              >
                {editingCouponId
                  ? 'Guardar cambios'
                  : scope === 'shared'
                  ? 'Enviar cupón al espacio'
                  : 'Guardar en Mi Perfil'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}