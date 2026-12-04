'use client';

import { useCallback, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Plus,
  Ticket,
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
  CheckCircle2,
  Clock,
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
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type OwnershipFilter = 'ALL' | 'FOR_ME' | 'MINE';
type CategoryFilter = 'ALL' | Category;

const CATEGORY_OPTIONS: { value: Category; label: string; badgeClass: string }[] = [
  { value: 'romance', label: 'Romance', badgeClass: 'bg-rose-100 text-rose-700' },
  { value: 'comida', label: 'Comida', badgeClass: 'bg-amber-100 text-amber-800' },
  { value: 'comodin', label: 'Comodín', badgeClass: 'bg-indigo-100 text-indigo-700' },
  { value: 'picante', label: 'Picante', badgeClass: 'bg-red-100 text-red-700' },
  { value: 'relax', label: 'Relax', badgeClass: 'bg-emerald-100 text-emerald-700' },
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

function formatDayGroupLabel(isoString?: string | null): string {
  if (!isoString) return 'Sin fecha registrada';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Sin fecha registrada';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';

  return date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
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

export default function CuponeraApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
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

  const [scope, setScope] = useState<'shared' | 'personal'>('personal');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [tab, setTab] = useState<'active' | 'redeemed'>('active');
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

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

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(async (reg) => {
          const existing = await reg.pushManager.getSubscription();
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

  const loadUserData = useCallback(async (currentUser: User, preferredCoupleId?: string | null) => {
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .maybeSingle();

    const fallbackProfile: Profile = prof || {
      id: currentUser.id,
      email: currentUser.email ?? null,
      display_name: currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'Usuario',
      couple_id: null,
      avatar_emoji: '❤️',
      avatar_color: 'rose',
    };

    setProfile(fallbackProfile);
    setProfileNameInput(
      fallbackProfile.display_name || currentUser.user_metadata?.display_name || ''
    );
    setProfileEmojiInput(fallbackProfile.avatar_emoji || '❤️');
    setProfileColorInput(fallbackProfile.avatar_color || 'rose');

    const [
      { data: memberRows },
      { data: coupleRows },
      { data: profileRows },
      { data: folderRows },
      { data: couponRows },
    ] = await Promise.all([
      supabase.from('couple_members').select('*'),
      supabase.from('couples').select('*').order('created_at', { ascending: true }),
      supabase.from('profiles').select('*'),
      supabase.from('folders').select('*').order('created_at', { ascending: true }),
      supabase.from('coupons').select('*').order('created_at', { ascending: false }),
    ]);

    const typedMembers = (memberRows as CoupleMemberRow[]) || [];
    const typedCouples = (coupleRows as Couple[]) || [];
    const typedProfiles = (profileRows as Profile[]) || [];

    // Garantizar que el perfil actual siempre esté presente en la lista de perfiles relacionados
    const mergedProfiles = typedProfiles.some((p) => p.id === currentUser.id)
      ? typedProfiles
      : [fallbackProfile, ...typedProfiles];

    const candidateId =
      preferredCoupleId !== undefined
        ? preferredCoupleId
        : fallbackProfile.couple_id && typedCouples.some((c) => c.id === fallbackProfile.couple_id)
        ? fallbackProfile.couple_id
        : typedCouples[0]?.id || null;

    // Si hay un espacio activo pero no existe fila de membresía para el usuario, la sincronizamos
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
    setFolders((folderRows as FolderItem[]) || []);
    setCoupons((couponRows as CouponItem[]) || []);

    setActiveCoupleId(candidateId);
    if (candidateId) {
      setScope('shared');
    } else {
      setScope('personal');
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const current = session?.user ?? null;
      setUser(current);
      if (current) {
        loadUserData(current).finally(() => setAuthLoading(false));
      } else {
        setAuthLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const current = session?.user ?? null;
      setUser(current);
      if (current) {
        loadUserData(current);
      } else {
        setProfile(null);
        setCouples([]);
        setActiveCoupleId(null);
        setMemberships([]);
        setAllRelatedProfiles([]);
        setFolders([]);
        setCoupons([]);
      }
    });

    return () => subscription.unsubscribe();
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
          loadUserData(user, activeCoupleId);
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
      if (!c.created_at) return false;
      return new Date(c.created_at).getTime() > lastSeen;
    }).length;
  };

  const totalUnreadShared = couples.reduce((acc, c) => acc + getUnreadCountForCouple(c.id), 0);

  const handleSwitchCouple = async (nextCoupleId: string) => {
    if (!user) return;
    setActiveCoupleId(nextCoupleId);
    setSelectedFolderId('ALL');
    setOwnershipFilter('ALL');
    setScope('shared');

    await supabase.from('profiles').update({ couple_id: nextCoupleId }).eq('id', user.id);
    setProfile((prev) => (prev ? { ...prev, couple_id: nextCoupleId } : prev));
  };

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
    setShowCreate(false);
  };

  const openCreateModal = () => {
    setEditingCouponId(null);
    setTitle('');
    setDescription('');
    setCategory('romance');
    setCouponFolderId(selectedFolderId !== 'ALL' ? selectedFolderId : '');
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
      setToast('No se pudo crear el espacio compartido.');
      setLinkingCouple(false);
      return;
    }

    setCoupleNameInput('Nuestra Cuponera');
    await loadUserData(user, createdCouple.id);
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
      setToast('No encontramos ningún espacio con ese código.');
      setLinkingCouple(false);
      return;
    }

    setInviteCodeInput('');
    await loadUserData(user, foundCouple.id);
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
      setToast('No se pudo salir del espacio.');
      setManagingSpace(false);
      return;
    }

    setSelectedFolderId('ALL');
    setOwnershipFilter('ALL');
    await loadUserData(user);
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
      setToast('No se pudo borrar la cuponera.');
      setManagingSpace(false);
      return;
    }

    setSelectedFolderId('ALL');
    setOwnershipFilter('ALL');
    await loadUserData(user);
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

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    if (scope === 'shared' && !activeCoupleId) {
      setToast('Primero creá o unite a un espacio compartido.');
      return;
    }

    if (editingCouponId) {
      const { data, error } = await supabase
        .from('coupons')
        .update({
          title: title.trim(),
          description: description.trim(),
          category,
          folder_id: couponFolderId || null,
        })
        .eq('id', editingCouponId)
        .select()
        .single();

      if (!error && data) {
        setCoupons((prev) => prev.map((c) => (c.id === editingCouponId ? (data as CouponItem) : c)));
        setToast('Cupón actualizado.');
      }
      resetCouponForm();
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      scope,
      created_by: user.id,
      recipient_id: scope === 'shared' ? firstOtherMember?.id || null : user.id,
      couple_id: scope === 'shared' ? activeCoupleId : null,
      folder_id: couponFolderId || null,
      status: 'active',
    };

    const { data, error } = await supabase.from('coupons').insert(payload).select().single();
    if (!error && data) {
      setCoupons((prev) => [data as CouponItem, ...prev]);
      if (scope === 'shared' && activeCoupleId) {
        triggerCouplePush(
          activeCoupleId,
          `🎟️ Nuevo cupón de ${resolvedDisplayName}`,
          title.trim()
        );
      }
      setToast(
        scope === 'shared'
          ? `¡Cupón enviado a "${activeCouple?.name || 'el espacio'}"!`
          : 'Cupón guardado en tu perfil individual.'
      );
    }

    resetCouponForm();
  };

  const handleSendPersonalToPartner = async (couponId: string) => {
    if (!activeCoupleId) {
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
      setToast(`¡Cupón pasado a "${activeCouple?.name || 'el espacio compartido'}"!`);
    }
  };

  const handleRedeem = async (id: string, note?: string) => {
    if (!user) return;
    const target = coupons.find((c) => c.id === id);
    const nowIso = new Date().toISOString();
    const cleanNote = note?.trim() || null;

    const { data, error } = await supabase
      .from('coupons')
      .update({
        status: 'redeemed',
        redeemed_at: nowIso,
        redeemed_by: user.id,
        redemption_note: cleanNote,
      })
      .eq('id', id)
      .select()
      .single();

    if (!error && data) {
      setCoupons((prev) => prev.map((c) => (c.id === id ? (data as CouponItem) : c)));

      if (target) {
        const isMine = target.created_by === user.id;
        const relationshipLabel = isMine ? 'TUYO (creado por vos)' : 'RECIBIDO / PARA VOS';
        const creatorProfile = allRelatedProfiles.find((m) => m.id === target.created_by);
        const notifyEmail = creatorProfile?.email || user.email;

        if (notifyEmail) {
          fetch('/api/notify-redeem', {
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
          }).catch(() => {});
        }

        if (target.couple_id) {
          triggerCouplePush(
            target.couple_id,
            `🔥 ${resolvedDisplayName} canjeó un cupón`,
            cleanNote ? `${target.title} — "${cleanNote}"` : target.title
          );
        }

        setToast(`Canjeaste un cupón ${isMine ? 'TUYO' : 'RECIBIDO'}: "${target.title}".`);
      }
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    await supabase.from('coupons').delete().eq('id', id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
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
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-2">
              <Heart className="w-6 h-6 fill-rose-600" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">Cuponera de Parejas</h1>
            <p className="text-xs text-slate-500">
              Iniciá sesión para entrar a tu perfil y tus espacios compartidos
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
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

  const scopedCoupons = coupons.filter((c) =>
    scope === 'personal' ? c.scope === 'personal' : c.scope === 'shared' && c.couple_id === activeCoupleId
  );

  const ownershipFilteredCoupons = scopedCoupons.filter((c) => {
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

  const categoryAndSearchFiltered = folderFilteredCoupons.filter((c) => {
    if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      (c.description && c.description.toLowerCase().includes(q)) ||
      (c.redemption_note && c.redemption_note.toLowerCase().includes(q))
    );
  });

  const visibleCoupons = categoryAndSearchFiltered
    .filter((c) => c.status === tab)
    .sort((a, b) => {
      if (tab === 'redeemed') {
        const timeA = a.redeemed_at ? new Date(a.redeemed_at).getTime() : 0;
        const timeB = b.redeemed_at ? new Date(b.redeemed_at).getTime() : 0;
        return timeB - timeA;
      }
      return 0;
    });

  // Agrupación por día para la bitácora de historial (tab === 'redeemed')
  const redeemedGroups: { dateLabel: string; items: CouponItem[] }[] = [];
  if (tab === 'redeemed') {
    for (const item of visibleCoupons) {
      const label = formatDayGroupLabel(item.redeemed_at);
      const lastGroup = redeemedGroups[redeemedGroups.length - 1];
      if (lastGroup && lastGroup.dateLabel === label) {
        lastGroup.items.push(item);
      } else {
        redeemedGroups.push({ dateLabel: label, items: [item] });
      }
    }
  }

  const redeemedByMeCount = visibleCoupons.filter((c) => c.redeemed_by === user.id).length;
  const redeemedByOthersCount = visibleCoupons.length - redeemedByMeCount;

  const memberNames = otherMembers
    .map((m) => m.display_name || m.email || 'Integrante')
    .join(', ');

  const myAvatar = getAvatarStyle(profile?.avatar_color);

  return (
    <main className="min-h-screen bg-slate-50 pb-24">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-8 h-8 shrink-0 rounded-xl flex items-center justify-center text-sm ${myAvatar.bg}`}>
              {profile?.avatar_emoji || '❤️'}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-slate-900 leading-tight truncate">
                {scope === 'shared'
                  ? activeCouple?.name || 'Nuestra Pareja'
                  : `Perfil de ${resolvedDisplayName}`}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                {scope === 'shared'
                  ? otherMembers.length > 0
                    ? `Conectado con ${memberNames} (${members.length})`
                    : '1 integrante · Esperando que se sumen con el código'
                  : 'Tus cupones personales y borradores'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {deferredInstallPrompt && (
              <button
                onClick={handleInstallPwa}
                title="Instalar App"
                className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-2.5 py-2 rounded-xl transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> App
              </button>
            )}
            {!(scope === 'shared' && !activeCouple) && (
              <button
                onClick={openCreateModal}
                className="flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition cursor-pointer"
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

        {scope === 'shared' && couples.length > 1 && (
          <div className="max-w-lg mx-auto flex items-center gap-1.5 mt-2 overflow-x-auto pb-1">
            {couples.map((c) => {
              const isCurrent = c.id === activeCoupleId;
              const unread = getUnreadCountForCouple(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => handleSwitchCouple(c.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  <span>{c.name}</span>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">
                      +{unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {!(scope === 'shared' && !activeCouple) && (
          <>
            {scope === 'shared' && (
              <div className="max-w-lg mx-auto grid grid-cols-3 gap-1.5 mt-2 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setOwnershipFilter('ALL')}
                  className={`py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    ownershipFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Todos ({scopedCoupons.length})
                </button>
                <button
                  onClick={() => setOwnershipFilter('FOR_ME')}
                  className={`py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    ownershipFilter === 'FOR_ME' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Para vos ({scopedCoupons.filter((c) => c.created_by !== user.id).length})
                </button>
                <button
                  onClick={() => setOwnershipFilter('MINE')}
                  className={`py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    ownershipFilter === 'MINE' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Tuyos ({scopedCoupons.filter((c) => c.created_by === user.id).length})
                </button>
              </div>
            )}

            <div className="max-w-lg mx-auto flex items-center gap-2 mt-2 overflow-x-auto pb-1">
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

            <div className="max-w-lg mx-auto flex items-center gap-1.5 mt-2 overflow-x-auto pb-1">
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
                placeholder="Buscar cupón por título, detalle o nota..."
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

            <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 mt-2 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setTab('active')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" /> Disponibles (
                {categoryAndSearchFiltered.filter((c) => c.status === 'active').length})
              </button>
              <button
                onClick={() => setTab('redeemed')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tab === 'redeemed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                <History className="w-3.5 h-3.5" /> Canjeados (
                {categoryAndSearchFiltered.filter((c) => c.status === 'redeemed').length})
              </button>
            </div>
          </>
        )}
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
                <Pencil className="w-3 h-3" /> {editingProfile ? 'Cancelar' : 'Editar perfil'}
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
                  ? 'Notificaciones Push activas'
                  : 'Activar notificaciones Push'}
              </button>

              {deferredInstallPrompt && (
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Instalar como App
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
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700">
                Código actual ({members.length} {members.length === 1 ? 'integrante' : 'integrantes'}):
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

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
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
                <Trash2 className="w-3.5 h-3.5" /> Borrar cuponera
              </button>
            </div>
          </div>
        )}

        {scope === 'shared' && !activeCouple ? (
          <div className="space-y-4">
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
        ) : visibleCoupons.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">
              {tab === 'active'
                ? scope === 'shared'
                  ? 'No hay cupones disponibles con estos filtros.'
                  : 'Todavía no tenés cupones disponibles en tu perfil individual.'
                : 'Todavía no hay cupones canjeados en esta vista.'}
            </p>
            <p className="text-xs text-slate-500">
              {tab === 'redeemed'
                ? 'Cuando canjees un cupón vas a ver acá la bitácora ordenada por día, hora y nota.'
                : scope === 'shared'
                ? 'Probá cambiar los filtros o tocá "Regalar" para mandar un cupón al espacio.'
                : 'Creá un cupón personal y cuando quieras pasalo al espacio compartido con un toque.'}
            </p>
          </div>
        ) : tab === 'redeemed' ? (
          /* BITÁCORA VISUAL DE HISTORIAL DE CANJEADOS */
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    Bitácora de canjes ({visibleCoupons.length})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {scope === 'shared'
                      ? `${redeemedByMeCount} canjeados por vos · ${redeemedByOthersCount} por otros`
                      : 'Historial de tus cupones personales usados'}
                  </p>
                </div>
              </div>
            </div>

            {redeemedGroups.map((group) => (
              <div key={group.dateLabel} className="space-y-2.5">
                <div className="flex items-center gap-2 px-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-600" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    {group.dateLabel}
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="relative pl-4 border-l-2 border-rose-200 space-y-3 ml-1.5">
                  {group.items.map((coupon) => {
                    const folderObj = folders.find((f) => f.id === coupon.folder_id);
                    const isCreatedByMe = coupon.created_by === user.id;
                    const creatorProfile = allRelatedProfiles.find((m) => m.id === coupon.created_by);
                    const redeemerProfile = allRelatedProfiles.find((m) => m.id === coupon.redeemed_by);
                    const redeemerStyle = getAvatarStyle(redeemerProfile?.avatar_color);
                    const catMeta = getCategoryMeta(coupon.category);
                    const timeStr = formatTimeOnly(coupon.redeemed_at);

                    const redeemerName =
                      coupon.redeemed_by === user.id
                        ? 'Vos'
                        : redeemerProfile?.display_name || redeemerProfile?.email || 'Integrante';

                    const originText =
                      scope === 'shared'
                        ? isCreatedByMe
                          ? 'Regalado por vos'
                          : `Regalo de ${creatorProfile?.display_name || creatorProfile?.email || 'integrante'}`
                        : 'Cupón personal';

                    return (
                      <div
                        key={coupon.id}
                        className="relative bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5"
                      >
                        {/* Punto de timeline */}
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-slate-50 absolute -left-[22px] top-5" />

                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-7 h-7 shrink-0 rounded-xl flex items-center justify-center text-xs ${redeemerStyle.bg}`}
                            >
                              {redeemerProfile?.avatar_emoji || '✅'}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 truncate">
                                {redeemerName}{' '}
                                <span className="font-medium text-slate-500">canjeó este cupón</span>
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                {timeStr && (
                                  <span className="inline-flex items-center gap-0.5 font-semibold text-slate-600">
                                    <Clock className="w-3 h-3" /> {timeStr} hs
                                  </span>
                                )}
                                <span>· {originText}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${catMeta.badgeClass}`}
                            >
                              {catMeta.label}
                            </span>
                            {isCreatedByMe && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCoupon(coupon.id)}
                                title="Eliminar del historial"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="pt-0.5">
                          <h3 className="text-sm font-extrabold text-slate-900">{coupon.title}</h3>
                          {coupon.description && (
                            <p className="text-xs text-slate-600 mt-0.5">{coupon.description}</p>
                          )}
                        </div>

                        {coupon.redemption_note ? (
                          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 px-3 py-2 flex items-start gap-2">
                            <MessageSquareQuote className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-950 italic">
                              &ldquo;{coupon.redemption_note}&rdquo;
                            </p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400 italic">Sin nota de canje</p>
                        )}

                        {folderObj && (
                          <div className="pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                              <Folder className="w-2.5 h-2.5" /> {folderObj.name}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* LISTA DE CUPONES DISPONIBLES */
          visibleCoupons.map((coupon) => {
            const folderObj = folders.find((f) => f.id === coupon.folder_id);
            const isCreatedByMe = coupon.created_by === user.id;
            const creatorProfile = allRelatedProfiles.find((m) => m.id === coupon.created_by);
            const redeemerProfile = allRelatedProfiles.find((m) => m.id === coupon.redeemed_by);
            const canRedeem = scope === 'personal' ? true : !isCreatedByMe;
            const ownershipBadge =
              scope === 'shared' ? (isCreatedByMe ? 'Tuyo' : 'Para vos') : 'Personal';
            const authorLabel =
              scope === 'shared'
                ? isCreatedByMe
                  ? 'Creado por vos'
                  : `De ${creatorProfile?.display_name || creatorProfile?.email || 'un integrante'}`
                : undefined;

            const redeemedByLabel = coupon.redeemed_by
              ? `Canjeado por ${
                  redeemerProfile?.display_name ||
                  redeemerProfile?.email ||
                  (coupon.redeemed_by === user.id ? 'vos' : 'un integrante')
                }`
              : undefined;

            return (
              <CouponCard
                key={coupon.id}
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
            );
          })
        )}

        {scope === 'shared' && activeCouple && (
          <div className="pt-2 space-y-3">
            <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-600">
                <Sparkles className="w-4 h-4" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Crear otro espacio (sin perder {activeCouple.name})
                </h2>
              </div>
              <form onSubmit={handleCreateCouple} className="space-y-2">
                <input
                  type="text"
                  value={coupleNameInput}
                  onChange={(e) => setCoupleNameInput(e.target.value)}
                  placeholder="Nombre del nuevo espacio"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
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

            <div className="bg-white border border-slate-200 rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-slate-800">
                <Link2 className="w-4 h-4" />
                <h2 className="text-sm font-extrabold text-slate-900">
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
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono uppercase text-slate-900"
                />
                <button
                  type="submit"
                  disabled={linkingCouple}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  Unirme
                </button>
              </form>
            </div>
          </div>
        )}
      </section>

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