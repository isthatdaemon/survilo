import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Gift,
  Snowflake,
  Candy,
  Sparkles,
  Copy,
  Check,
  Lock,
  Unlock,
  Mail,
  UserPlus,
  Trees,
  Info,
  Eye,
  EyeOff,
  Send,
  X,
  Search,
  UserX,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  Share2,
  ImagePlus,
  Youtube,
  ShieldCheck,
  Clock,
} from 'lucide-react';

type Tab = 'about' | 'register' | 'tree' | 'profile';
type AuthMode = 'register' | 'login';
type Lang = 'ka' | 'en';

interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  treeCode: string;
}

const SUPABASE_URL = 'https://yhfduzogzgziiywvztpe.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InloZmR1em9nemd6aWl5d3Z6dHBlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwNjk2ODIsImV4cCI6MjExMjY0NTY4Mn0.BCrAq02GfBgeVGK3I8kxpH51EcX_s6pSs4-WoxFrx-Y';
const AUTH_STORAGE_KEY = 'natvra_ge_auth_user_v1';
const LANG_STORAGE_KEY = 'natvra_ge_lang_v1';
const SENT_COUNTS_STORAGE_KEY = 'natvra_ge_sent_counts_v1';
type TreeDesignId = 'classic' | 'nordic' | 'geometric' | 'starlight';
type GiftType = 'snowflake' | 'ornament' | 'candy' | 'other' | 'bell' | 'angel' | 'reindeer' | 'crown';

interface Letter {
  id: string;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  giftType: GiftType;
  createdAt: string;
  youtubeUrl?: string;
  photoDataUrl?: string;
  senderUserId?: string;
  senderEmail?: string;
}

function extractYoutubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v') || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface UserTree {
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  treeDesign: TreeDesignId;
  letters: Letter[];
  sentLettersCount?: number;
}

const STORAGE_KEY = 'natvra_ge_trees_v2';
const PAGE_SIZE = 10;

function formatSenderFirstName(senderName: string, isAnonymous: boolean): string {
  if (isAnonymous) return 'ანონიმური';
  const first = senderName.trim().split(/\s+/)[0];
  return first || 'ანონიმური';
}
const ROOM_BG = '/assets/room-bg.jpg';
const ABOUT_DECOR = '/assets/decor-bells.png';
const BRAND_LOGO = '/assets/logo.png';
const NIGHT_VILLAGE_BG = '/assets/village-bg.jpg';
const CARD_FRAME_BG = '/assets/card-frame.jpg';
const SOUND_ON_ICON = '/assets/sound-on.png';
const SOUND_OFF_ICON = '/assets/sound-off.png';
const BG_MUSIC_URL = '/assets/christmas-bg-loop.mp3';

const SNOWFLAKES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: ((i * 17) % 90) + 5,
  size: (i % 3) + 2.5,
  duration: 3.2 + (i % 5) * 0.7,
  delay: -(i * 0.41),
  opacity: 0.6 + (i % 3) * 0.15,
}));

const BG_SNOWFLAKES = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  left: ((i * 23 + 3) % 96) + 2,
  size: (i % 3) + 2,
  duration: 6.5 + (i % 6) * 1.4,
  delay: -(i * 0.65),
  opacity: 0.25 + (i % 4) * 0.12,
}));

const NIGHT_STARS = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 96) + 2,
  top: ((i * 19 + 5) % 92) + 3,
  size: (i % 3) + 1.5,
  duration: 2.2 + (i % 4) * 0.8,
  delay: -(i * 0.35),
}));

const TREE_DESIGNS: { id: TreeDesignId; name: string; subtitle: string; minSent: number; image: string }[] = [
  {
    id: 'classic',
    name: 'კლასიკური',
    subtitle: 'მარტივი იარუსები',
    minSent: 0,
    image: '/assets/tree-classic.png',
  },
  {
    id: 'nordic',
    name: 'სკანდინავიური',
    subtitle: 'ნაზი კონტური',
    minSent: 0,
    image: '/assets/tree-nordic.png',
  },
  {
    id: 'geometric',
    name: 'დათოვლილი',
    subtitle: 'თეთრი წიწვები',
    minSent: 10,
    image: '/assets/tree-snowy.png',
  },
  {
    id: 'starlight',
    name: 'ვარსკვლავა',
    subtitle: 'საზეიმო სპირალი',
    minSent: 25,
    image: '/assets/tree-starlight.png',
  },
];

const GIFT_TYPES: { id: GiftType; label: string; minSent: number; image: string }[] = [
  {
    id: 'snowflake',
    label: 'ფიფქი',
    minSent: 0,
    image: '/assets/gift-snowflake.png',
  },
  {
    id: 'ornament',
    label: 'სათამაშო',
    minSent: 0,
    image: '/assets/gift-ornament.png',
  },
  {
    id: 'candy',
    label: 'ტკბილეული',
    minSent: 0,
    image: '/assets/gift-candy.png',
  },
  {
    id: 'other',
    label: 'სხვა',
    minSent: 0,
    image: '/assets/gift-other.png',
  },
  {
    id: 'bell',
    label: 'ოქროს ზარი',
    minSent: 5,
    image: '/assets/gift-bell.png',
  },
  {
    id: 'angel',
    label: 'ანგელოზი',
    minSent: 10,
    image: '/assets/gift-angel.png',
  },
  {
    id: 'reindeer',
    label: 'ირემი',
    minSent: 25,
    image: '/assets/gift-reindeer.png',
  },
  {
    id: 'crown',
    label: 'გვირგვინი',
    minSent: 50,
    image: '/assets/gift-crown.png',
  },
];

const ORNAMENT_POSITIONS: { x: number; y: number }[] = [
  { x: 150, y: 74 },
  { x: 116, y: 116 },
  { x: 184, y: 116 },
  { x: 96, y: 164 },
  { x: 150, y: 154 },
  { x: 204, y: 164 },
  { x: 78, y: 214 },
  { x: 126, y: 206 },
  { x: 174, y: 206 },
  { x: 222, y: 214 },
];

const INITIAL_TREES: Record<string, UserTree> = {
  'NATVRA-2026': {
    code: 'NATVRA-2026',
    firstName: 'ნინო',
    lastName: 'ბერიძე',
    email: 'nino@natvra.ge',
    treeDesign: 'classic',
    letters: [
      {
        id: 'demo-1',
        senderName: 'გიორგი',
        isAnonymous: false,
        message: 'გილოცავ დამდეგ შობა-ახალ წელს! გისურვებ ბევრ ღიმილს, სითბოს და ყველა ნატვრის ასრულებას 2027 წელს.',
        giftType: 'snowflake',
        createdAt: '2026-12-10',
      },
      {
        id: 'demo-2',
        senderName: 'ანონიმური',
        isAnonymous: true,
        message: 'მადლობა, რომ ყოველთვის ასეთი კეთილი და ყურადღებიანი ხარ. ბედნიერი 25 დეკემბერი!',
        giftType: 'ornament',
        createdAt: '2026-12-11',
      },
      {
        id: 'demo-3',
        senderName: 'მარიამი',
        isAnonymous: false,
        message: 'ტკბილი და ჯადოსნური დღესასწაულები! მალე შევხვდეთ ცხელ შოკოლადზე.',
        giftType: 'candy',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-4',
        senderName: 'დათო კახიძე',
        isAnonymous: false,
        message: 'წარმატებები ყველა ახალ წამოწყებაში — წინ საუკეთესო წელი გელოდება!',
        giftType: 'other',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-5',
        senderName: 'სალომე',
        isAnonymous: false,
        message: 'ჯანმრთელობა, სიხარული და თბილი დღეები არ მოგკლებოდეს!',
        giftType: 'snowflake',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-6',
        senderName: 'ლუკა',
        isAnonymous: false,
        message: 'ყველა ჩანაფიქრი აგსრულებოდეს 2027 წელს!',
        giftType: 'ornament',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-7',
        senderName: 'ანონიმური',
        isAnonymous: true,
        message: 'შენი ღიმილი ყოველთვის ათბობს გარშემო ყველას.',
        giftType: 'candy',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-8',
        senderName: 'თამარი',
        isAnonymous: false,
        message: 'საუკეთესო მოგზაურობები და ახალი თავგადასავლები გქონოდეს!',
        giftType: 'other',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-9',
        senderName: 'ნიკა',
        isAnonymous: false,
        message: 'გილოცავ შობა-ახალ წელს, სულ წინსვლა და გამარჯვებები!',
        giftType: 'snowflake',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-10',
        senderName: 'ელენე',
        isAnonymous: false,
        message: 'ბედნიერი და მშვიდობიანი წელი გქონდეს!',
        giftType: 'ornament',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-11',
        senderName: 'ანონიმური',
        isAnonymous: true,
        message: 'საიდუმლო სანტასგან: არასოდეს შეწყვიტო ოცნება!',
        giftType: 'candy',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-12',
        senderName: 'ირაკლი',
        isAnonymous: false,
        message: 'მრავალ შობა-ახალ წელს დაესწარი ბედნიერად!',
        giftType: 'other',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-13',
        senderName: 'ქეთი',
        isAnonymous: false,
        message: 'მეორე გვერდის პირველი საჩუქარი! ძალიან მიყვარხარ.',
        giftType: 'snowflake',
        createdAt: '2026-12-12',
      },
      {
        id: 'demo-14',
        senderName: 'ანონიმური',
        isAnonymous: true,
        message: 'კიდევ ერთი თბილი სურვილი საახალწლოდ!',
        giftType: 'other',
        createdAt: '2026-12-12',
      },
    ],
  },
};

function GiftIcon({ type, className = 'w-5 h-5' }: { type: GiftType; className?: string }) {
  const gift = GIFT_TYPES.find((g) => g.id === type) || GIFT_TYPES[0];
  return (
    <img
      src={gift.image}
      alt={gift.label}
      className={`${className} object-contain`}
    />
  );
}

function TreeIllustration({
  design,
  letters = [],
  onSelectLetter,
  compact = false,
  fullScreen = false,
}: {
  design: TreeDesignId;
  letters?: Letter[];
  onSelectLetter?: (letter: Letter) => void;
  compact?: boolean;
  fullScreen?: boolean;
}) {
  const designObj = TREE_DESIGNS.find((d) => d.id === design) || TREE_DESIGNS[0];

  if (compact) {
    return (
      <div className="w-full h-20 sm:h-24 flex items-center justify-center overflow-hidden rounded-lg bg-[#0B1022]/85">
        <img
          src={designObj.image}
          alt={designObj.name}
          className="max-h-full max-w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className="relative aspect-[4/3] h-[36dvh] sm:h-[58dvh] max-w-full max-h-full mx-auto select-none rounded-2xl overflow-hidden border border-red-500/25 shadow-2xl bg-[#0B1022]"
      aria-label="საახალწლო ნაძვის ხე"
    >
      <style>{`
        @keyframes natvraSnow {
          0% { top: -6%; transform: translateX(0px); opacity: 0; }
          12% { opacity: 0.92; }
          88% { opacity: 0.92; }
          100% { top: 104%; transform: translateX(8px); opacity: 0; }
        }
      `}</style>

      {/* Exact 4:3 Cozy Room Background (Full Window, Rug, and Fireplace Always Visible) */}
      <img
        src={ROOM_BG}
        alt="მყუდრო ოთახი ბუხრით და ფანჯრით"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Animated Falling Snow Locked to Window Glass */}
      <div
        className="absolute left-[6%] top-[16%] w-[22%] h-[46%] overflow-hidden pointer-events-none z-10"
        aria-hidden="true"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            style={{
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animation: `natvraSnow ${flake.duration}s linear ${flake.delay}s infinite`,
            }}
            className="absolute rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.95)]"
          />
        ))}
      </div>

      {/* Tree Standing Centered on the Green Rug */}
      <div className="absolute bottom-[11%] left-1/2 -translate-x-1/2 h-[72%] aspect-square z-20">
        <div className="absolute bottom-[3%] left-1/2 -translate-x-1/2 w-[48%] h-3 rounded-full bg-slate-900/20 blur-sm pointer-events-none" />
        <img
          src={designObj.image}
          alt={designObj.name}
          className="relative w-full h-full object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)]"
        />
        {letters.slice(0, ORNAMENT_POSITIONS.length).map((letter, idx) => {
          const pos = ORNAMENT_POSITIONS[idx];
          const leftPct = (pos.x / 300) * 100;
          const topPct = (pos.y / 310) * 100;
          const giftObj = GIFT_TYPES.find((g) => g.id === letter.giftType) || GIFT_TYPES[0];
          const displayName = formatSenderFirstName(letter.senderName, letter.isAnonymous);
          return (
            <button
              key={letter.id}
              type="button"
              onClick={() => onSelectLetter?.(letter)}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className="z-30 hover:z-40 absolute -translate-x-1/2 -translate-y-1/2 bg-transparent border-0 p-0 flex flex-col items-center transition-transform duration-200 ease-out hover:scale-[1.18] active:scale-95 focus:outline-none group"
              aria-label={`წერილი: ${displayName}`}
              title={displayName}
            >
              <img
                src={giftObj.image}
                alt={giftObj.label}
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain pointer-events-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)] transition-transform duration-200"
              />
              <span className="-mt-0.5 px-1.5 py-[1px] rounded-full bg-[#0B1022]/90 text-white text-[8px] sm:text-[9px] font-semibold leading-tight shadow-md whitespace-nowrap border border-red-500/40">
                {displayName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const [trees, setTrees] = useState<Record<string, UserTree>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...INITIAL_TREES, ...parsed };
      }
    } catch {
      // Fallback to in-memory initial state
    }
    return INITIAL_TREES;
  });

  const initialUrlTree = useMemo(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('tree');
      return code ? code.trim().toUpperCase() : '';
    } catch {
      return '';
    }
  }, []);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<Tab>(() => (initialUrlTree ? 'tree' : 'about'));
  const [currentTreeCode, setCurrentTreeCode] = useState<string>(() => initialUrlTree || 'NATVRA-2026');
  const [codeInput, setCodeInput] = useState<string>(() => initialUrlTree || 'NATVRA-2026');
  const [treePage, setTreePage] = useState<number>(0);
  const [selectedLetter, setSelectedLetter] = useState<Letter | null>(null);
  const [showWriteModal, setShowWriteModal] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.14;
    audio.muted = isMuted;
    if (!isMuted && audio.paused) {
      audio.play().catch(() => {});
    }
  }, [isMuted]);

  useEffect(() => {
    const unlockAudio = () => {
      const audio = audioRef.current;
      if (!audio || isMuted) return;
      audio.volume = 0.14;
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [isMuted]);

  const toggleBgMusic = () => {
    const audio = audioRef.current;
    setIsMuted((prev) => {
      const next = !prev;
      if (audio) {
        audio.volume = 0.14;
        audio.muted = next;
        if (next) {
          audio.pause();
        } else {
          audio.play().catch(() => {});
        }
      }
      return next;
    });
  };

  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'ka') return saved;
    } catch {}
    return 'ka';
  });
  const tr = (ka: string, en: string) => (lang === 'ka' ? ka : en);

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [sentCountsByUser, setSentCountsByUser] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(SENT_COUNTS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const sentCountKey = authUser?.id || 'guest';
  const sentLettersCount = sentCountsByUser[sentCountKey] || 0;

  useEffect(() => {
    try {
      localStorage.setItem(SENT_COUNTS_STORAGE_KEY, JSON.stringify(sentCountsByUser));
    } catch {}
  }, [sentCountsByUser]);

  // Registration / Login Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [gdprAccepted, setGdprAccepted] = useState(false);
  const [showGdprModal, setShowGdprModal] = useState(false);
  const [countdown, setCountdown] = useState(() => {
    const now = new Date();
    const target = new Date(now.getFullYear(), 11, 25, 0, 0, 0).getTime();
    const diff = Math.max(0, target - now.getTime());
    return {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    };
  });
  const [selectedDesign, setSelectedDesign] = useState<TreeDesignId>('classic');
  const [regError, setRegError] = useState('');
  const [newlyRegisteredCode, setNewlyRegisteredCode] = useState<string | null>(null);

  // Write Letter Form State
  const [recipientCode, setRecipientCode] = useState('NATVRA-2026');
  const [senderName, setSenderName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [giftType, setGiftType] = useState<GiftType>('snowflake');
  const [message, setMessage] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [writeError, setWriteError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {}
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trees));
    } catch {}
  }, [trees]);

  useEffect(() => {
    try {
      if (authUser) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {}
  }, [authUser]);

  // Sync trees and letters from Supabase Database on load
  const syncFromSupabase = async (specificCode?: string) => {
    try {
      const treeQuery = specificCode
        ? `${SUPABASE_URL}/rest/v1/trees?code=eq.${encodeURIComponent(specificCode)}&select=*`
        : `${SUPABASE_URL}/rest/v1/trees?select=*`;
      const letterQuery = specificCode
        ? `${SUPABASE_URL}/rest/v1/letters?tree_code=eq.${encodeURIComponent(specificCode)}&select=*&order=created_at.asc`
        : `${SUPABASE_URL}/rest/v1/letters?select=*&order=created_at.asc`;

      const headers = {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      };
      const [tRes, lRes] = await Promise.all([
        fetch(treeQuery, { headers }),
        fetch(letterQuery, { headers }),
      ]);
      if (!tRes.ok) return;
      const dbTrees: any[] = await tRes.json();
      const dbLetters: any[] = lRes.ok ? await lRes.json() : [];

      if (!Array.isArray(dbTrees) || dbTrees.length === 0) return;

      const lettersByCode: Record<string, Letter[]> = {};
      for (const l of dbLetters) {
        const c = (l.tree_code || '').toUpperCase();
        if (!c) continue;
        if (!lettersByCode[c]) lettersByCode[c] = [];
        lettersByCode[c].push({
          id: String(l.id),
          senderName: l.sender_name || 'ანონიმური',
          isAnonymous: Boolean(l.is_anonymous),
          message: l.message || '',
          giftType: (l.gift_type as GiftType) || 'snowflake',
          createdAt: String(l.created_at || '').slice(0, 10),
          youtubeUrl: l.youtube_url || undefined,
          photoDataUrl: l.photo_url || undefined,
          senderUserId: l.sender_user_id || undefined,
          senderEmail: l.sender_email || undefined,
        });
      }

      setTrees((prev) => {
        const next = { ...prev };
        for (const t of dbTrees) {
          const c = (t.code || '').toUpperCase();
          if (!c) continue;
          const localMap = new Map((next[c]?.letters || []).map((lt) => [lt.id, lt]));
          const remoteLetters = (lettersByCode[c] || []).map((rl) => {
            const loc = localMap.get(rl.id);
            return {
              ...rl,
              youtubeUrl: rl.youtubeUrl || loc?.youtubeUrl,
              photoDataUrl: rl.photoDataUrl || loc?.photoDataUrl,
            };
          });
          next[c] = {
            code: c,
            firstName: t.first_name || next[c]?.firstName || '',
            lastName: t.last_name || next[c]?.lastName || '',
            email: t.email || next[c]?.email || '',
            treeDesign: (t.tree_design as TreeDesignId) || next[c]?.treeDesign || 'classic',
            letters: lRes.ok ? remoteLetters : (next[c]?.letters || []),
            sentLettersCount: typeof t.sent_letters_count === 'number' ? t.sent_letters_count : next[c]?.sentLettersCount,
          };
        }
        return next;
      });

      if (authUser) {
        let userSentCount: number | null = null;
        if (!specificCode && lRes.ok) {
          userSentCount = dbLetters.filter(
            (l) =>
              (l.sender_user_id && l.sender_user_id === authUser.id) ||
              (l.sender_email && String(l.sender_email).toLowerCase() === authUser.email.toLowerCase())
          ).length;
        } else {
          try {
            const uRes = await fetch(
              `${SUPABASE_URL}/rest/v1/letters?or=(sender_user_id.eq.${encodeURIComponent(authUser.id)},sender_email.eq.${encodeURIComponent(authUser.email)})&select=id`,
              { headers }
            );
            if (uRes.ok) {
              const uRows = await uRes.json();
              if (Array.isArray(uRows)) userSentCount = uRows.length;
            }
          } catch {}
        }
        const ownTreeRow = dbTrees.find((t) => (t.code || '').toUpperCase() === authUser.treeCode.toUpperCase());
        const treeSentCol = ownTreeRow && typeof ownTreeRow.sent_letters_count === 'number' ? ownTreeRow.sent_letters_count : null;
        const resolvedCount = userSentCount !== null
          ? (treeSentCol !== null ? Math.max(userSentCount, treeSentCol) : userSentCount)
          : treeSentCol;
        if (resolvedCount !== null) {
          setSentCountsByUser((prev) => ({
            ...prev,
            [authUser.id]: resolvedCount,
          }));
        }
      }
    } catch {}
  };

  useEffect(() => {
    syncFromSupabase();
  }, []);

  useEffect(() => {
    if (activeTab === 'tree' || activeTab === 'profile') {
      syncFromSupabase(currentTreeCode);
    }
  }, [activeTab, currentTreeCode]);

  useEffect(() => {
    const start = Date.now();
    const duration = 3500;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setLoadProgress(pct);
      if (elapsed >= duration) {
        clearInterval(interval);
        setIsLoading(false);
      }
    }, 40);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const target = new Date(now.getFullYear(), 11, 25, 0, 0, 0).getTime();
      const diff = Math.max(0, target - now.getTime());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const isDec25OrLater = useMemo(() => {
    const now = new Date();
    return now.getMonth() === 11 && now.getDate() >= 25;
  }, []);

  const activeTree = trees[currentTreeCode.trim().toUpperCase()] || null;
  const recipientTree = trees[recipientCode.trim().toUpperCase()] || null;
  const totalTreePages = activeTree ? Math.max(1, Math.ceil(activeTree.letters.length / PAGE_SIZE)) : 1;
  const safeTreePage = Math.min(treePage, totalTreePages - 1);
  const pagedLetters = activeTree
    ? activeTree.letters.slice(safeTreePage * PAGE_SIZE, (safeTreePage + 1) * PAGE_SIZE)
    : [];

  const getTreeShareUrl = (code: string) => {
    try {
      const url = new URL(window.location.href);
      if (url.protocol === 'about:' || url.origin === 'null') {
        return `${window.location.href.split('?')[0]}?tree=${encodeURIComponent(code)}`;
      }
      url.searchParams.set('tree', code);
      return url.toString();
    } catch {
      return `?tree=${encodeURIComponent(code)}`;
    }
  };

  useEffect(() => {
    if (activeTab !== 'tree' || !currentTreeCode) return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('tree') !== currentTreeCode) {
        url.searchParams.set('tree', currentTreeCode);
        window.history.replaceState(null, '', url.toString());
      }
    } catch {}
  }, [activeTab, currentTreeCode]);

  const copyToClipboard = async (code: string) => {
    const shareUrl = getTreeShareUrl(code);
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      try {
        const el = document.createElement('textarea');
        el.value = shareUrl;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.top = '-9999px';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.focus();
        el.select();
        copied = document.execCommand('copy');
        document.body.removeChild(el);
      } catch {}
    }
    setCopiedCode(code);
    setToast(tr('ლინკი დაკოპირდა!', 'Tree link copied!'));
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const shareTreeLink = async (code: string) => {
    const shareUrl = getTreeShareUrl(code);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'სურვილო',
          text: tr(
            `დამიტოვე საახალწლო წერილი და საჩუქარი ჩემს ნაძვის ხეზე! (${code})`,
            `Leave a New Year wish and gift on my tree! (${code})`
          ),
          url: shareUrl,
        });
        return;
      } catch {}
    }
    copyToClipboard(code);
  };

  const generateUniqueCode = () => {
    let code = '';
    do {
      const num = Math.floor(1000 + Math.random() * 9000);
      code = `NATVRA-${num}`;
    } while (trees[code]);
    return code;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      setRegError(tr('გთხოვ შეავსო ყველა სავალდებულო ველი.', 'Please fill in all required fields.'));
      return;
    }
    if (!email.includes('@')) {
      setRegError(tr('მიუთითე სწორი ელ.ფოსტის მისამართი.', 'Please enter a valid email address.'));
      return;
    }
    if (password.length < 6) {
      setRegError(tr('პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს.', 'Password must be at least 6 characters.'));
      return;
    }
    if (!gdprAccepted) {
      setRegError(tr('გთხოვ დაეთანხმო კონფიდენციალურობის პოლიტიკას (GDPR).', 'Please accept the Privacy Policy (GDPR).'));
      return;
    }

    setAuthBusy(true);
    let userId = `local-${Date.now()}`;

    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            tree_design: selectedDesign,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.msg || data.error_description || tr('რეგისტრაციის შეცდომა.', 'Registration error.'));
        setAuthBusy(false);
        return;
      }
      userId = data.user?.id || data.id || userId;
    } catch {
      setRegError(tr('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not connect to server.'));
      setAuthBusy(false);
      return;
    }

    const code = generateUniqueCode();
    const newTree: UserTree = {
      code,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      treeDesign: selectedDesign,
      letters: [],
    };

    try {
      const dbRes = await fetch(`${SUPABASE_URL}/rest/v1/trees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          code,
          user_id: userId,
          first_name: newTree.firstName,
          last_name: newTree.lastName,
          email: newTree.email,
          tree_design: selectedDesign,
        }),
      });
      if (!dbRes.ok) {
        const errBody = await dbRes.json().catch(() => ({}));
        setToast(errBody.message || tr('შენიშვნა: trees ცხრილი Supabase-ში ჯერ არ არის შექმნილი.', 'Note: trees table is not created in Supabase yet.'));
      }
    } catch {}

    const loggedUser: AuthUser = {
      id: userId,
      email: newTree.email,
      firstName: newTree.firstName,
      lastName: newTree.lastName,
      treeCode: code,
    };

    setTrees((prev) => ({ ...prev, [code]: newTree }));
    setAuthUser(loggedUser);
    setNewlyRegisteredCode(code);
    setCurrentTreeCode(code);
    setCodeInput(code);
    setRecipientCode(code);
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('');
    setAuthBusy(false);
    setToast(tr('თქვენი ნაძვის ხე წარმატებით შეიქმნა!', 'Your Christmas tree has been created!'));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!email.trim() || !password.trim()) {
      setRegError(tr('შეიყვანე ელ.ფოსტა და პაროლი.', 'Enter your email and password.'));
      return;
    }

    setAuthBusy(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error_description || data.msg || tr('არასწორი ელ.ფოსტა ან პაროლი.', 'Invalid email or password.'));
        setAuthBusy(false);
        return;
      }
      const u = data.user;
      let existingTree = Object.values(trees).find((t) => t.email.toLowerCase() === normalizedEmail);
      if (!existingTree) {
        try {
          const tRes = await fetch(`${SUPABASE_URL}/rest/v1/trees?email=eq.${encodeURIComponent(email.trim())}&select=*`, {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            },
          });
          if (tRes.ok) {
            const rows = await tRes.json();
            if (Array.isArray(rows) && rows[0]) {
              existingTree = {
                code: rows[0].code,
                firstName: rows[0].first_name || '',
                lastName: rows[0].last_name || '',
                email: rows[0].email || email.trim(),
                treeDesign: rows[0].tree_design || 'classic',
                letters: [],
              };
            }
          }
        } catch {}
      }

      const code = existingTree?.code || generateUniqueCode();
      if (!existingTree) {
        const created: UserTree = {
          code,
          firstName: u?.user_metadata?.first_name || tr('მომხმარებელი', 'User'),
          lastName: u?.user_metadata?.last_name || '',
          email: email.trim(),
          treeDesign: u?.user_metadata?.tree_design || 'classic',
          letters: [],
        };
        setTrees((prev) => ({ ...prev, [code]: created }));
      } else {
        await syncFromSupabase(code);
      }

      setAuthUser({
        id: u?.id || `sb-${Date.now()}`,
        email: email.trim(),
        firstName: existingTree?.firstName || u?.user_metadata?.first_name || tr('მომხმარებელი', 'User'),
        lastName: existingTree?.lastName || u?.user_metadata?.last_name || '',
        treeCode: code,
      });
      setCurrentTreeCode(code);
      setCodeInput(code);
      setActiveTab('profile');
      setEmail('');
      setPassword('');
      setAuthBusy(false);
      setToast(tr('წარმატებით შეხვედი პროფილში!', 'Signed in to your profile!'));
    } catch {
      setRegError(tr('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not connect to server.'));
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    setNewlyRegisteredCode(null);
    setActiveTab('register');
    setToast(tr('პროფილიდან გამოხვედი.', 'Signed out of your profile.'));
  };

  const handleUpdateProfileTreeDesign = async (design: TreeDesignId) => {
    if (!authUser) return;
    const designMeta = TREE_DESIGNS.find((d) => d.id === design);
    if (designMeta && sentLettersCount < designMeta.minSent) {
      setToast(
        tr(
          `${designMeta.name} ნაძვის ხე გაიხსნება ${designMeta.minSent} წერილის გაგზავნის შემდეგ (გაგზავნილია ${sentLettersCount}/${designMeta.minSent})`,
          `${designMeta.name} unlocks after sending ${designMeta.minSent} letters (${sentLettersCount}/${designMeta.minSent})`
        )
      );
      return;
    }
    setTrees((prev) => {
      const t = prev[authUser.treeCode];
      if (!t) return prev;
      return { ...prev, [authUser.treeCode]: { ...t, treeDesign: design } };
    });
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/trees?code=eq.${encodeURIComponent(authUser.treeCode)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ tree_design: design }),
      });
    } catch {}
    setToast(tr('ნაძვის ხის დიზაინი განახლდა!', 'Tree design updated!'));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setWriteError(tr('გთხოვ აირჩიო სურათის ფაილი (JPG, PNG, WEBP).', 'Please select an image file.'));
      return;
    }
    try {
      setWriteError('');
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch {
      setWriteError(tr('ფოტოს დამუშავება ვერ მოხერხდა.', 'Could not process the selected photo.'));
    }
  };

  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    setWriteError('');

    const normalizedCode = recipientCode.trim().toUpperCase();
    if (authUser && normalizedCode === authUser.treeCode.toUpperCase()) {
      setWriteError(tr('საკუთარ ნაძვის ხეზე წერილის დამატება დაუშვებელია.', 'You cannot leave a letter on your own tree.'));
      return;
    }
    if (authUser) {
      const alreadyLocal = trees[normalizedCode]?.letters.some(
        (l) =>
          (l.senderUserId && l.senderUserId === authUser.id) ||
          (l.senderEmail && l.senderEmail.toLowerCase() === authUser.email.toLowerCase())
      );
      if (alreadyLocal) {
        setWriteError(
          tr(
            'ამ ნაძვის ხეზე უკვე დაწერილი გაქვს წერილი (1 მომხმარებელი = 1 წერილი).',
            'You have already written a letter on this tree (1 letter per tree).'
          )
        );
        return;
      }
      try {
        const dupRes = await fetch(
          `${SUPABASE_URL}/rest/v1/letters?tree_code=eq.${encodeURIComponent(normalizedCode)}&or=(sender_user_id.eq.${encodeURIComponent(authUser.id)},sender_email.eq.${encodeURIComponent(authUser.email)})&select=id`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            },
          }
        );
        if (dupRes.ok) {
          const dupRows = await dupRes.json();
          if (Array.isArray(dupRows) && dupRows.length > 0) {
            setWriteError(
              tr(
                'ამ ნაძვის ხეზე უკვე დაწერილი გაქვს წერილი (1 მომხმარებელი = 1 წერილი).',
                'You have already written a letter on this tree (1 letter per tree).'
              )
            );
            return;
          }
        }
      } catch {}
    }
    if (!trees[normalizedCode]) {
      setWriteError(tr('ამ კოდით ნაძვის ხე ვერ მოიძებნა. სცადე NATVRA-2026.', 'No tree found with this code. Try NATVRA-2026.'));
      return;
    }
    if (!isAnonymous && !senderName.trim()) {
      setWriteError(tr('შეიყვანე შენი სახელი ან აირჩიე ანონიმურად გაგზავნა.', 'Enter your name or choose anonymous.'));
      return;
    }
    if (!message.trim()) {
      setWriteError(tr('გთხოვ დაწერო წერილის ტექსტი.', 'Please write a message.'));
      return;
    }
    if (message.length > 500) {
      setWriteError(tr('წერილი არ უნდა აღემატებოდეს 500 სიმბოლოს.', 'Message must not exceed 500 characters.'));
      return;
    }
    const giftMeta = GIFT_TYPES.find((g) => g.id === giftType);
    if (giftMeta && sentLettersCount < giftMeta.minSent) {
      setWriteError(
        tr(
          `საჩუქარი „${giftMeta.label}“ გაიხსნება ${giftMeta.minSent} წერილის გაგზავნის შემდეგ.`,
          `Gift "${giftMeta.label}" unlocks after sending ${giftMeta.minSent} letters.`
        )
      );
      return;
    }
    const trimmedYt = youtubeUrl.trim();
    if (trimmedYt && !extractYoutubeId(trimmedYt)) {
      setWriteError(tr('გთხოვ შეიყვანო სწორი YouTube ვიდეო ლინკი.', 'Please enter a valid YouTube video URL.'));
      return;
    }

    const newLetter: Letter = {
      id: `ltr-${Date.now()}`,
      senderName: isAnonymous ? 'ანონიმური' : senderName.trim(),
      isAnonymous,
      message: message.trim(),
      giftType,
      createdAt: new Date().toISOString().slice(0, 10),
      youtubeUrl: trimmedYt || undefined,
      photoDataUrl: photoDataUrl || undefined,
      senderUserId: authUser?.id,
      senderEmail: authUser?.email,
    };

    try {
      const targetTree = trees[normalizedCode];
      if (targetTree) {
        await fetch(`${SUPABASE_URL}/rest/v1/trees?on_conflict=code`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: 'resolution=ignore-duplicates,return=minimal',
          },
          body: JSON.stringify({
            code: targetTree.code,
            user_id: targetTree.code === 'NATVRA-2026' ? 'demo' : 'user',
            first_name: targetTree.firstName,
            last_name: targetTree.lastName,
            email: targetTree.email,
            tree_design: targetTree.treeDesign,
          }),
        });
      }
      const basePayload = {
        id: newLetter.id,
        tree_code: normalizedCode,
        sender_name: newLetter.senderName,
        is_anonymous: newLetter.isAnonymous,
        message: newLetter.message,
        gift_type: newLetter.giftType,
        created_at: new Date().toISOString(),
      };
      const fullPayload = {
        ...basePayload,
        youtube_url: newLetter.youtubeUrl || null,
        photo_url: newLetter.photoDataUrl || null,
        sender_user_id: authUser?.id || null,
        sender_email: authUser?.email || null,
      };
      let lRes = await fetch(`${SUPABASE_URL}/rest/v1/letters`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(fullPayload),
      });
      if (!lRes.ok) {
        const errBody = await lRes.json().catch(() => ({}));
        const errMsg = String(errBody?.message || '');
        if (errMsg.includes('youtube_url') || errMsg.includes('photo_url') || errMsg.includes('sender_user_id') || errMsg.includes('sender_email')) {
          lRes = await fetch(`${SUPABASE_URL}/rest/v1/letters`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              Prefer: 'return=minimal',
            },
            body: JSON.stringify(basePayload),
          });
        } else {
          setWriteError(errMsg || tr('ბაზაში შენახვა ვერ მოხერხდა (შეამოწმე letters ცხრილი).', 'Failed to save to database (check letters table).'));
          return;
        }
      }
      if (!lRes.ok) {
        const errBody2 = await lRes.json().catch(() => ({}));
        setWriteError(errBody2.message || tr('ბაზაში შენახვა ვერ მოხერხდა (შეამოწმე letters ცხრილი).', 'Failed to save to database (check letters table).'));
        return;
      }
    } catch {}

    setTrees((prev) => ({
      ...prev,
      [normalizedCode]: {
        ...prev[normalizedCode],
        letters: [...prev[normalizedCode].letters, newLetter],
      },
    }));
    const nextSentCount = (sentCountsByUser[sentCountKey] || 0) + 1;
    setSentCountsByUser((prev) => ({
      ...prev,
      [sentCountKey]: nextSentCount,
    }));
    if (authUser) {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/trees?code=eq.${encodeURIComponent(authUser.treeCode)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ sent_letters_count: nextSentCount }),
        });
      } catch {}
    }

    setMessage('');
    setSenderName('');
    setYoutubeUrl('');
    setPhotoDataUrl('');
    const updatedCount = (trees[normalizedCode]?.letters.length ?? 0) + 1;
    setCurrentTreeCode(normalizedCode);
    setTreePage(Math.max(0, Math.ceil(updatedCount / PAGE_SIZE) - 1));
    setCodeInput(normalizedCode);
    setShowWriteModal(false);
    setToast(tr('წერილი და საჩუქარი ნაძვის ხეზე დაემატა!', 'Letter and gift added to the tree!'));
    setActiveTab('tree');
  };

  const handleLookupTree = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) return;
    setCurrentTreeCode(normalized);
    setTreePage(0);
    setSelectedLetter(null);
    setActiveTab('tree');
    await syncFromSupabase(normalized);
  };

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-gradient-to-b from-[#070B19] via-[#0D132B] to-[#160C1C] text-slate-900 font-sans relative">
      <audio ref={audioRef} src={BG_MUSIC_URL} loop preload="auto" />
      <style>{`
        @keyframes natvraFadeSlide {
          from { opacity: 0; transform: translateY(8px) scale(0.99); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes natvraModalIn {
          from { opacity: 0; transform: scale(0.94) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes natvraFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .animate-natvra-tab { animation: natvraFadeSlide 0.32s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @keyframes natvraTwinkle {
          0%, 100% { opacity: 0.25; transform: scale(0.9); }
          50% { opacity: 0.95; transform: scale(1.2); }
        }
        @keyframes natvraBgSnow {
          0% { transform: translateY(-10vh) translateX(0px); opacity: 0; }
          10% { opacity: 0.75; }
          90% { opacity: 0.75; }
          100% { transform: translateY(105vh) translateX(18px); opacity: 0; }
        }
        .animate-natvra-modal { animation: natvraModalIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) both; }
      `}</style>

      {/* 3.5-Second Festive Night Loading Screen */}
      {isLoading && (
        <div className="fixed inset-0 z-[100] bg-gradient-to-b from-[#070B19] via-[#0D132B] to-[#160C1C] flex flex-col items-center justify-center p-6 select-none">
          <div
            style={{ animation: 'natvraFloat 2.2s ease-in-out infinite' }}
            className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center drop-shadow-[0_0_24px_rgba(220,38,38,0.55)] mb-4"
          >
            <img src={BRAND_LOGO} alt="სურვილო ლოგო" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-5">სურვილო</h1>
          <div className="w-56 sm:w-64 h-2 bg-white/10 rounded-full overflow-hidden mb-2.5 border border-white/10">
            <div
              style={{ width: `${loadProgress}%` }}
              className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full transition-all duration-75 ease-linear"
            />
          </div>
          <p className="text-xs text-slate-300 font-medium">
            {tr('იტვირთება საახალწლო სურვილები...', 'Loading New Year wishes...')} {loadProgress}%
          </p>
        </div>
      )}

      {/* Full-Viewport Blurred Snowy New Year Village, Forest & Mountains Background */}
      <img
        src={NIGHT_VILLAGE_BG}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover blur-[3px] scale-105 pointer-events-none select-none z-0"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#070B19]/55 via-[#0A1024]/50 to-[#120A18]/70 pointer-events-none z-0"
      />
      {/* Twinkling New Year Night Stars */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        {NIGHT_STARS.map((star) => (
          <span
            key={star.id}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animation: `natvraTwinkle ${star.duration}s ease-in-out ${star.delay}s infinite`,
            }}
            className="absolute rounded-full bg-white/80 shadow-[0_0_6px_rgba(255,255,255,0.8)]"
          />
        ))}
      </div>
      {/* Falling Snowflakes on Full Night Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        {BG_SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            style={{
              left: `${flake.left}%`,
              top: '-4%',
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animation: `natvraBgSnow ${flake.duration}s linear ${flake.delay}s infinite`,
            }}
            className="absolute rounded-full bg-white/80 shadow-[0_0_6px_rgba(255,255,255,0.75)]"
          />
        ))}
      </div>

      {/* Floating Frosted-Glass Header */}
      <header className="relative z-20 shrink-0 px-3 sm:px-6 pt-2.5 sm:pt-3 pb-1">
        <div className="max-w-6xl mx-auto h-13 sm:h-14 px-3 sm:px-5 rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.32)] grid grid-cols-3 items-center">
        {/* Left: Brand */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className="flex items-center gap-2 text-left focus:outline-none group"
          >
            <img
              src={BRAND_LOGO}
              alt="სურვილო ლოგო"
              className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-[0_0_10px_rgba(220,38,38,0.45)] group-hover:scale-105 transition-transform"
            />
            <span className="font-bold text-sm sm:text-lg tracking-tight text-white block leading-none">
              {tr('სურვილო', 'Survilo')}
            </span>
          </button>
        </div>

        {/* Center: Segmented Nav Pill */}
        <div className="flex items-center justify-center">
          <nav
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.07] border border-white/15 backdrop-blur-md"
            aria-label={tr('მთავარი ნავიგაცია', 'Main Navigation')}
          >
            {[
              { id: 'about' as Tab, label: tr('შესახებ', 'About'), icon: Info },
              { id: 'tree' as Tab, label: tr('ნაძვის ხე', 'Tree'), icon: Trees },
            ].map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-1.5 px-3 sm:px-4 h-8 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    active
                      ? 'bg-red-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.45)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Sound Toggle + Language Switcher + Auth / Profile */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleBgMusic}
            title={isMuted ? tr('ხმის ჩართვა', 'Unmute Music') : tr('ხმის გათიშვა', 'Mute Music')}
            aria-label={isMuted ? tr('ხმის ჩართვა', 'Unmute Music') : tr('ხმის გათიშვა', 'Mute Music')}
            className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 hover:scale-110 transition-transform shrink-0 bg-transparent border-0 p-0.5 focus:outline-none"
          >
            <img
              src={isMuted ? SOUND_OFF_ICON : SOUND_ON_ICON}
              alt={isMuted ? tr('ხმა გათიშულია', 'Muted') : tr('ხმა ჩართულია', 'Sound On')}
              className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
            />
          </button>
          <div className="inline-flex items-center h-8 sm:h-9 rounded-xl bg-white/[0.07] border border-white/15 p-0.5 text-[11px] font-bold backdrop-blur-md">
            <button
              type="button"
              onClick={() => setLang('ka')}
              className={`px-2 h-full rounded-lg transition-colors ${
                lang === 'ka' ? 'bg-red-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              KA
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 h-full rounded-lg transition-colors ${
                lang === 'en' ? 'bg-red-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              ENG
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (authUser) {
                setActiveTab('profile');
              } else {
                setActiveTab('register');
                setNewlyRegisteredCode(null);
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 h-8 sm:h-9 rounded-xl text-xs sm:text-sm font-medium transition-all ${
              activeTab === (authUser ? 'profile' : 'register')
                ? 'bg-red-600 text-white shadow-[0_0_12px_rgba(220,38,38,0.45)]'
                : 'bg-white/[0.07] border border-white/15 text-slate-200 hover:bg-white/15 hover:text-white backdrop-blur-md'
            }`}
          >
            {authUser ? <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> : <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
            <span className="hidden xs:inline sm:inline">
              {authUser ? (authUser.firstName || tr('პროფილი', 'Profile')) : tr('შესვლა / რეგ.', 'Sign In / Up')}
            </span>
          </button>
        </div>
        </div>
      </header>

      {/* Main Single-Viewport Content (No Scrolling) */}
      <main className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-6 overflow-hidden relative z-10">
        {/* TAB 1: ABOUT & HOW IT WORKS (NO DEMO TREE) */}
        {activeTab === 'about' && (
          <div key="tab-about" style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }} className="animate-natvra-tab relative w-full max-w-2xl bg-[#0A0F22]/95 backdrop-blur-md border border-amber-400/35 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] text-slate-100 p-6 sm:p-9 flex flex-col gap-4 overflow-hidden">
            <img
              src={ABOUT_DECOR}
              alt="საახალწლო დეკორაცია"
              className="hidden sm:block absolute -top-2 -right-2 w-28 h-28 object-contain pointer-events-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] opacity-95"
            />
            <div className="flex flex-wrap items-center gap-2 self-start">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/60 border border-red-500/30 text-red-300 text-xs font-semibold">
                <Calendar className="w-3.5 h-3.5" />
                <span>{tr('წერილები გაიხსნება 25 დეკემბერს', 'Letters unlock on December 25')}</span>
              </div>
              {!isDec25OrLater && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161F3D]/90 border border-amber-400/35 text-amber-200 text-xs font-mono font-semibold">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {String(countdown.days).padStart(2, '0')} {tr('დღე', 'd')} : {String(countdown.hours).padStart(2, '0')} {tr('სთ', 'h')} : {String(countdown.minutes).padStart(2, '0')} {tr('წთ', 'm')} : {String(countdown.seconds).padStart(2, '0')} {tr('წმ', 's')}
                  </span>
                </div>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl font-bold text-white leading-tight">
              {tr('აჩუქე თბილი სიტყვა', 'Gift a warm wish on')} <span className="text-red-400">{tr('სურვილოს ხეზე', 'Survilo Tree')}</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {tr(
                'სურვილო არის საახალწლო სივრცე, სადაც მეგობრები ერთმანეთს უტოვებენ ანონიმურ ან სახელობით წერილებსა და სიმბოლურ საჩუქრებს. მიზანი მარტივია — შევქმნათ ჯადოსნური საახალწლო განწყობა და 25 დეკემბერს გავუზიაროთ სითბო საყვარელ ადამიანებს.',
                'Survilo is a festive space where friends leave anonymous or named letters and symbolic gifts on each other’s Christmas trees. Share your unique code and unwrap every warm wish together on December 25.'
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="text-xs font-bold text-red-400 mb-0.5">{tr('1. შექმენი ხე', '1. Create a Tree')}</div>
                <div className="text-[11px] text-slate-300 leading-snug">
                  {tr('გაიარე რეგისტრაცია და აირჩიე დიზაინი.', 'Sign up with email and pick your tree style.')}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="text-xs font-bold text-red-400 mb-0.5">{tr('2. გააზიარე კოდი', '2. Share Your Code')}</div>
                <div className="text-[11px] text-slate-300 leading-snug">
                  {tr('მიიღე უნიკალური კოდი წერილებისთვის.', 'Get a unique code for friends to send gifts.')}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="text-xs font-bold text-red-400 mb-0.5">{tr('3. 25 დეკემბერი', '3. December 25')}</div>
                <div className="text-[11px] text-slate-300 leading-snug">
                  {tr('გახსენი და წაიკითხე ყველა წერილი.', 'Unlock and read all your festive letters.')}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab(authUser ? 'profile' : 'register')}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>{authUser ? tr('ჩემი პროფილი', 'My Profile') : tr('შექმენი ნაძვის ხე', 'Create My Tree')}</span>
              </button>
              <form onSubmit={handleLookupTree} className="flex items-center gap-1.5 flex-1 min-w-[210px] max-w-xs">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder={tr('შეიყვანე ნაძვის ხის კოდი', 'Enter tree code')}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-[#0B1022]/90 text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#161F3D] hover:bg-red-950/60 text-red-300 border border-red-500/30 text-xs font-semibold transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{tr('ძებნა', 'Find')}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: EMAIL AUTH (REGISTER / LOGIN) & CHOOSE TREE DESIGN */}
        {activeTab === 'register' && (
          <div key="tab-register" style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }} className="animate-natvra-tab w-full max-w-3xl bg-[#0A0F22]/95 backdrop-blur-md border border-amber-400/35 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] text-slate-100 p-5 sm:p-7">
            {newlyRegisteredCode ? (
              <div className="text-center py-4 sm:py-6 flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-red-950/60 border border-red-500/30 text-red-400 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h2 className="text-lg sm:text-2xl font-bold text-white">
                  {tr('გილოცავ! შენი ნაძვის ხე მზადაა', 'Congratulations! Your Tree is Ready')}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                  {tr(
                    'შეინახე შენი უნიკალური კოდი. მისი დახმარებით 25 დეკემბერს ნახავ ყველა წერილს, ხოლო მეგობრები ამ კოდით დაგიტოვებენ საჩუქრებს.',
                    'Save your unique code. Friends can use it to leave gifts on your tree, and you will unlock them on December 25.'
                  )}
                </p>
                <div className="flex items-center gap-2 bg-[#161F3D] border border-red-500/30 px-4 py-2.5 rounded-xl">
                  <span className="font-mono text-lg sm:text-xl font-bold text-red-400 tracking-wider">
                    {newlyRegisteredCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(newlyRegisteredCode)}
                    className="p-1.5 rounded-lg bg-[#0B1022] border border-white/15 text-red-400 hover:bg-red-600 hover:text-white transition-colors"
                    title={tr('კოდის კოპირება', 'Copy code')}
                  >
                    {copiedCode === newlyRegisteredCode ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold"
                  >
                    {tr('პროფილზე გადასვლა', 'Go to Profile')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tree')}
                    className="px-4 py-2 rounded-xl border border-red-500/30 text-red-300 hover:bg-red-950/60 text-xs sm:text-sm font-semibold"
                  >
                    {tr('ჩემი ნაძვის ხის ნახვა', 'View My Tree')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={authMode === 'register' ? handleRegister : handleLogin} className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
                <div className="md:col-span-6 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl bg-[#0B1022] p-0.5 border border-white/15">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setRegError('');
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          authMode === 'register' ? 'bg-red-600 text-white' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {tr('რეგისტრაცია', 'Sign Up')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setRegError('');
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          authMode === 'login' ? 'bg-red-600 text-white' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {tr('შესვლა', 'Sign In')}
                      </button>
                    </div>
                  </div>

                  {authMode === 'register' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-200 mb-0.5">{tr('სახელი', 'First Name')}</label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder={tr('მაგ: ანა', 'e.g. Ana')}
                          className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-200 mb-0.5">{tr('გვარი', 'Last Name')}</label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder={tr('მაგ: კახიძე', 'e.g. Smith')}
                          className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-medium text-slate-200 mb-0.5">{tr('ელ.ფოსტა', 'Email')}</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-200 mb-0.5">{tr('პაროლი', 'Password')}</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={tr('მინიმუმ 6 სიმბოლო', 'Min. 6 characters')}
                        className="w-full px-3 py-1.5 pr-9 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-400"
                        aria-label={tr('პაროლის ჩვენება', 'Show password')}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {authMode === 'register' && (
                    <div className="flex items-start gap-2 pt-0.5">
                      <input
                        id="gdpr-consent"
                        type="checkbox"
                        checked={gdprAccepted}
                        onChange={(e) => setGdprAccepted(e.target.checked)}
                        className="mt-0.5 rounded border-white/20 bg-[#0B1022] text-red-600 focus:ring-red-500 cursor-pointer"
                      />
                      <label htmlFor="gdpr-consent" className="text-[11px] text-slate-300 leading-snug cursor-pointer">
                        {tr('ვეთანხმები', 'I agree to the')}{' '}
                        <button
                          type="button"
                          onClick={() => setShowGdprModal(true)}
                          className="text-amber-300 hover:text-amber-200 underline font-semibold"
                        >
                          {tr('კონფიდენციალურობის პოლიტიკას (GDPR)', 'Privacy Policy (GDPR)')}
                        </button>
                      </label>
                    </div>
                  )}

                  {regError && (
                    <p className="text-[11px] text-red-300 font-medium bg-red-950/60 border border-red-500/30 px-2.5 py-1.5 rounded-lg">
                      {regError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="mt-1 w-full py-2 sm:py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
                  >
                    {authBusy
                      ? tr('იტვირთება...', 'Loading...')
                      : authMode === 'register'
                        ? tr('რეგისტრაცია და კოდის მიღება', 'Sign Up & Get Code')
                        : tr('პროფილში შესვლა', 'Sign In to Profile')}
                  </button>
                </div>

                {/* Tree Design Picker */}
                <div className="md:col-span-6 flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {authMode === 'register'
                      ? tr('აირჩიე ნაძვის ხის დიზაინი', 'Choose Your Tree Design')
                      : tr('შენი ნაძვის ხის არჩევანი', 'Tree Style Preview')}
                  </span>
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    {TREE_DESIGNS.map((d) => {
                      const unlocked = sentLettersCount >= d.minSent;
                      const selected = selectedDesign === d.id && unlocked;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            if (!unlocked) {
                              setToast(
                                tr(
                                  `${d.name} იხსნება ${d.minSent} წერილის გაგზავნის შემდეგ`,
                                  `${d.name} unlocks after ${d.minSent} sent letters`
                                )
                              );
                              return;
                            }
                            setSelectedDesign(d.id);
                          }}
                          className={`relative p-2 rounded-xl border text-center flex flex-col items-center justify-center transition-all ${
                            !unlocked
                              ? 'border-white/10 bg-[#0B1022]/75 opacity-60 cursor-not-allowed'
                              : selected
                              ? 'border-red-500 bg-red-950/60 ring-2 ring-red-500/40'
                              : 'border-white/10 bg-[#161F3D]/70 hover:border-red-500/40'
                          }`}
                        >
                          {!unlocked && (
                            <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/75 border border-amber-400/40 text-amber-300 text-[9px] font-bold">
                              <Lock className="w-2.5 h-2.5" />
                              {d.minSent} {tr('წერ.', 'Ltr.')}
                            </span>
                          )}
                          <TreeIllustration design={d.id} compact />
                          <span className="text-xs font-semibold text-slate-100 mt-1">{d.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {unlocked ? d.subtitle : tr(`მინ. ${d.minSent} წერილი`, `Min ${d.minSent} letters`)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 5: USER PROFILE */}
        {activeTab === 'profile' && authUser && (() => {
          const myTree = trees[authUser.treeCode];
          const letterCount = myTree?.letters.length || 0;
          return (
            <div key="tab-profile" style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }} className="animate-natvra-tab w-full max-w-3xl bg-[#0A0F22]/95 backdrop-blur-md border border-amber-400/35 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] text-slate-100 p-5 sm:p-7 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-red-600 text-white font-bold text-base flex items-center justify-center border-2 border-red-400/50">
                    {(authUser.firstName[0] || 'ნ').toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white">
                      {authUser.firstName} {authUser.lastName}
                    </h2>
                    <p className="text-xs text-slate-400">{authUser.email}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-600 border border-red-500/30 text-red-300 hover:text-white text-xs font-semibold transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tr('გასვლა', 'Sign Out')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-6 flex flex-col gap-3">
                  <div className="p-3.5 rounded-xl bg-[#161F3D]/85 border border-white/10 flex flex-col gap-2">
                    <span className="text-[11px] font-medium text-slate-400">{tr('შენი უნიკალური ნაძვის ხის კოდი', 'Your Unique Tree Code')}</span>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1022] border border-red-500/30 px-3 py-2 rounded-xl">
                      <span className="font-mono text-xs sm:text-sm font-bold text-red-400 truncate max-w-[165px]">
                        ?tree={authUser.treeCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(authUser.treeCode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#161F3D] hover:bg-red-600 text-xs text-white transition-colors"
                        >
                          {copiedCode === authUser.treeCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{tr('ლინკი', 'Copy')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => shareTreeLink(authUser.treeCode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-xs text-white transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{tr('გაზიარება', 'Share')}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-xl bg-[#161F3D]/85 border border-white/10">
                      <div className="text-[10px] text-slate-400">{tr('მიღებული', 'Received')}</div>
                      <div className="text-base font-bold text-white">{letterCount}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#161F3D]/85 border border-white/10">
                      <div className="text-[10px] text-slate-400">{tr('გაგზავნილი', 'Sent')}</div>
                      <div className="text-base font-bold text-amber-300">{sentLettersCount}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#161F3D]/85 border border-white/10">
                      <div className="text-[10px] text-slate-400">{tr('სტატუსი', 'Status')}</div>
                      <div className="text-[11px] font-bold text-emerald-400 flex items-center gap-1 mt-1">
                        {isDec25OrLater ? <Unlock className="w-3 h-3 shrink-0" /> : <Lock className="w-3 h-3 text-red-400 shrink-0" />}
                        <span className="truncate">{isDec25OrLater ? tr('გახსნილი', 'Open') : tr('25 დეკ.', 'Dec 25')}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentTreeCode(authUser.treeCode);
                      setCodeInput(authUser.treeCode);
                      setTreePage(0);
                      setActiveTab('tree');
                    }}
                    className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Trees className="w-4 h-4" />
                    <span>{tr('ჩემი ნაძვის ხის ნახვა', 'View My Tree')}</span>
                  </button>
                </div>

                <div className="md:col-span-6 flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-200">{tr('შეცვალე ნაძვის ხის დიზაინი', 'Change Tree Design')}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {TREE_DESIGNS.map((d) => {
                      const unlocked = sentLettersCount >= d.minSent;
                      const selected = (myTree?.treeDesign || 'classic') === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => handleUpdateProfileTreeDesign(d.id)}
                          className={`relative p-2 rounded-xl border text-center flex flex-col items-center justify-center transition-all ${
                            !unlocked
                              ? 'border-white/10 bg-[#0B1022]/75 opacity-60 cursor-not-allowed'
                              : selected
                              ? 'border-red-500 bg-red-950/60 ring-2 ring-red-500/40'
                              : 'border-white/10 bg-[#161F3D]/70 hover:border-red-500/40'
                          }`}
                        >
                          {!unlocked && (
                            <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/75 border border-amber-400/40 text-amber-300 text-[9px] font-bold">
                              <Lock className="w-2.5 h-2.5" />
                              {sentLettersCount}/{d.minSent}
                            </span>
                          )}
                          <TreeIllustration design={d.id} compact />
                          <span className="text-xs font-semibold text-slate-100 mt-1">{d.name}</span>
                          {!unlocked && (
                            <span className="text-[10px] text-amber-300/90">
                              {tr(`გააგზავნე ${d.minSent} წერილი`, `Send ${d.minSent} letters`)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB 4: VIEW TREE & LETTERS */}
        {activeTab === 'tree' && (
          <div key="tab-tree" className="animate-natvra-tab w-full max-w-6xl h-full max-h-[88dvh] bg-[#0A0F22]/90 backdrop-blur-md border border-white/15 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.65)] text-slate-100 p-4 sm:p-5 flex flex-col gap-2.5">
            {/* Top Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                {activeTree && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#161F3D] border border-white/10 text-slate-200 font-semibold">
                    {activeTree.code}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {activeTree && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeTree.code)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 bg-[#161F3D] text-xs font-medium text-red-300 hover:bg-red-950/60 transition-colors"
                    title={getTreeShareUrl(activeTree.code)}
                  >
                    {copiedCode === activeTree.code ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode === activeTree.code ? tr('დაკოპირდა!', 'Copied!') : tr('ლინკის კოპირება', 'Copy Link')}</span>
                  </button>
                )}

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                    isDec25OrLater
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                      : 'bg-[#161F3D] text-slate-300 border-white/15'
                  }`}
                >
                  {isDec25OrLater ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-red-400" />}
                  <span>{isDec25OrLater ? tr('25 დეკემბერი (გახსნილია)', 'Dec 25 (Unlocked)') : tr('დალუქულია 25 დეკემბრამდე', 'Locked until Dec 25')}</span>
                </span>
              </div>
            </div>

            {activeTree ? (
              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                {/* Tree Canvas */}
                <div className="md:col-span-8 h-full min-h-0 flex flex-col items-center justify-center bg-[#0B1022]/60 rounded-xl border border-white/10 p-2 relative">
                  <TreeIllustration
                    design={activeTree.treeDesign}
                    letters={pagedLetters}
                    onSelectLetter={(l) => setSelectedLetter(l)}
                  />
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 mt-1.5 px-1">
                    <p className="text-[11px] sm:text-xs text-slate-400">
                      {tr('დააჭირე საჩუქარს წერილის სანახავად', 'Tap a gift to open its letter')}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeTreePage === 0}
                        onClick={() => setTreePage((p) => Math.max(0, p - 1))}
                        className="p-1 rounded-lg border border-white/15 bg-[#0B1022] text-red-400 hover:bg-red-950/60 disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="წინა გვერდი"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-semibold text-slate-200 px-1.5">
                        {tr('გვერდი', 'Page')} {safeTreePage + 1} / {totalTreePages}
                      </span>
                      <button
                        type="button"
                        disabled={safeTreePage >= totalTreePages - 1}
                        onClick={() => setTreePage((p) => Math.min(totalTreePages - 1, p + 1))}
                        className="p-1 rounded-lg border border-white/15 bg-[#0B1022] text-red-400 hover:bg-red-950/60 disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="შემდეგი გვერდი"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Owner Info & Letters Summary */}
                <div className="md:col-span-4 flex flex-col gap-2.5 justify-center">
                  <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                    <div className="text-xs text-red-400 font-semibold">{tr('ნაძვის ხის მფლობელი', 'Tree Owner')}</div>
                    <div className="text-base sm:text-lg font-bold text-white">
                      {activeTree.firstName} {activeTree.lastName}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      {tr('მიმაგრებული წერილები:', 'Attached letters:')} <strong>{activeTree.letters.length}</strong>
                    </div>
                  </div>

                  {!isDec25OrLater && (
                    <div className="p-2.5 rounded-xl bg-[#161F3D]/85 border border-amber-400/25 flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{tr('გახსნამდე დარჩენილი დრო', 'Time until unlock')}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        {[
                          { val: countdown.days, label: tr('დღე', 'Days') },
                          { val: countdown.hours, label: tr('საათი', 'Hrs') },
                          { val: countdown.minutes, label: tr('წუთი', 'Min') },
                          { val: countdown.seconds, label: tr('წამი', 'Sec') },
                        ].map((unit) => (
                          <div key={unit.label} className="rounded-lg bg-[#0B1022]/90 border border-white/10 py-1.5 px-1">
                            <div className="text-sm sm:text-base font-bold font-mono text-white leading-none">
                              {String(unit.val).padStart(2, '0')}
                            </div>
                            <div className="text-[9px] text-slate-400 mt-0.5">{unit.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-3 rounded-xl border border-white/15 bg-[#161F3D]/85 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                      <span>{tr('სტატუსი', 'Status')}</span>
                      <span className={isDec25OrLater ? 'text-emerald-400' : 'text-red-400'}>
                        {isDec25OrLater ? tr('გახსნილია', 'Unlocked') : tr('დახურულია 25 დეკემბრამდე', 'Locked until Dec 25')}
                      </span>
                    </div>

                    {activeTree.letters.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {tr('ჯერ წერილები არ არის. გაუზიარე კოდი მეგობრებს ან თავად დატოვე პირველი სურვილი!', 'No letters yet. Share your code or leave the first wish!')}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {pagedLetters.slice(0, 6).map((ltr) => (
                          <button
                            key={ltr.id}
                            type="button"
                            onClick={() => setSelectedLetter(ltr)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0B1022] hover:bg-red-950/60 text-red-300 text-[11px] font-medium border border-red-500/30"
                          >
                            <GiftIcon type={ltr.giftType} className="w-3.5 h-3.5" />
                            <span>{formatSenderFirstName(ltr.senderName, ltr.isAnonymous)}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {authUser && activeTree.code.toUpperCase() === authUser.treeCode.toUpperCase() ? (
                      <p className="mt-1 text-[11px] text-slate-300 bg-[#0B1022]/70 border border-white/10 rounded-lg px-2.5 py-2 leading-snug">
                        {tr('ეს შენი ნაძვის ხეა — დააკოპირე ლინკი და გაუგზავნე მეგობრებს წერილების მისაღებად.', 'This is your tree — copy your link and share it with friends to receive letters.')}
                      </p>
                    ) : authUser && activeTree.letters.some(
                      (l) =>
                        (l.senderUserId && l.senderUserId === authUser.id) ||
                        (l.senderEmail && l.senderEmail.toLowerCase() === authUser.email.toLowerCase())
                    ) ? (
                      <div className="mt-1 text-[11px] text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-lg px-2.5 py-2 leading-snug font-medium text-center">
                        {tr('ამ ნაძვის ხეზე უკვე დაწერილი გაქვს წერილი (1/1)', 'You already left a letter on this tree (1/1)')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRecipientCode(activeTree.code);
                          setWriteError('');
                          setShowWriteModal(true);
                        }}
                        className="mt-1 w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                      >
                        {tr('დატოვე წერილი ამ ხეზე', 'Leave a Letter on This Tree')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2">
                <Trees className="w-10 h-10 text-red-300" />
                <p className="text-sm font-semibold text-slate-200">
                  კოდით „{currentTreeCode}“ ნაძვის ხე ვერ მოიძებნა
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCodeInput('NATVRA-2026');
                    setCurrentTreeCode('NATVRA-2026');
                    setTreePage(0);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                >
                  {tr('დემო ხის გახსნა (NATVRA-2026)', 'Open Demo Tree (NATVRA-2026)')}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Letter Detail Modal */}
      {selectedLetter && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedLetter(null)}
        >
          <div
            style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }} className="animate-natvra-modal w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#0A0F22] border border-amber-400/40 rounded-2xl shadow-2xl text-slate-100 p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedLetter(null)}
              className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/60"
              aria-label="დახურვა"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
                <GiftIcon type={selectedLetter.giftType} className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-red-400 font-semibold">
                  {GIFT_TYPES.find((g) => g.id === selectedLetter.giftType)?.label}
                </div>
                <div className="text-sm font-bold text-white">
                  გამომგზავნი: {formatSenderFirstName(selectedLetter.senderName, selectedLetter.isAnonymous)}
                </div>
              </div>
            </div>

            {isDec25OrLater ? (
              <div className="flex flex-col gap-3">
                <div className="p-3.5 rounded-xl bg-[#161F3D] border border-white/10 text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {selectedLetter.message}
                </div>
                {selectedLetter.photoDataUrl && (
                  <div className="rounded-xl overflow-hidden border border-white/15 bg-black/30">
                    <img
                      src={selectedLetter.photoDataUrl}
                      alt={tr('წერილის ფოტო', 'Letter photo')}
                      className="w-full max-h-56 object-contain"
                    />
                  </div>
                )}
                {selectedLetter.youtubeUrl && (() => {
                  const ytId = extractYoutubeId(selectedLetter.youtubeUrl);
                  if (!ytId) return null;
                  return (
                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/15 bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${ytId}`}
                        title="YouTube video"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#161F3D] border border-red-500/30 text-center flex flex-col items-center gap-2">
                <Lock className="w-6 h-6 text-red-400" />
                <p className="text-xs sm:text-sm font-semibold text-slate-100">
                  {tr('წერილი დალუქულია და გაიხსნება 25 დეკემბერს!', 'This letter is sealed until December 25!')}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* In-Page Write Letter Modal */}
      {showWriteModal && activeTree && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowWriteModal(false)}
        >
          <div
            style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }} className="animate-natvra-modal w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#0A0F22] border border-amber-400/40 rounded-2xl shadow-2xl text-slate-100 p-5 sm:p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowWriteModal(false)}
              className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/60 transition-colors"
              aria-label="დახურვა"
            >
              <X className="w-4 h-4" />
            </button>

            <form onSubmit={handleSendLetter} className="flex flex-col gap-2.5 sm:gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  {tr('დატოვე წერილი ამ ხეზე', 'Leave a Letter on This Tree')}
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-400">
                  ადრესატი: <strong className="text-red-400">{activeTree.firstName} {activeTree.lastName}</strong> ({activeTree.code})
                </p>
              </div>

              {/* Sender Name + Anonymous Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-7">
                  <label className="block text-[11px] font-medium text-slate-200 mb-1">{tr('შენი სახელი', 'Your Name')}</label>
                  <input
                    type="text"
                    disabled={isAnonymous}
                    value={isAnonymous ? 'ანონიმური' : senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="შეიყვანე სახელი"
                    className="w-full px-3 py-1.5 sm:py-2 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 disabled:bg-[#0B1022]/50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsAnonymous((v) => !v)}
                  className={`sm:col-span-5 flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors ${
                    isAnonymous
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-[#161F3D] text-slate-200 border-white/15 hover:bg-red-950/60'
                  }`}
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>{tr('ანონიმურად', 'Anonymous')}</span>
                </button>
              </div>

              {/* Gift Type Selector */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-slate-200">
                    {tr('აირჩიე საჩუქრის ტიპი', 'Choose Gift Type')}
                  </span>
                  <span className="text-[10px] font-semibold text-amber-300">
                    {tr(`გაგზავნილი წერილები: ${sentLettersCount}`, `Sent letters: ${sentLettersCount}`)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {GIFT_TYPES.map((g) => {
                    const unlocked = sentLettersCount >= g.minSent;
                    const active = giftType === g.id && unlocked;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            setToast(
                              tr(
                                `„${g.label}“ გაიხსნება ${g.minSent} წერილის გაგზავნის შემდეგ (${sentLettersCount}/${g.minSent})`,
                                `"${g.label}" unlocks after sending ${g.minSent} letters (${sentLettersCount}/${g.minSent})`
                              )
                            );
                            return;
                          }
                          setGiftType(g.id);
                        }}
                        className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1.5 rounded-lg border text-[11px] font-medium transition-all ${
                          !unlocked
                            ? 'bg-[#0B1022]/75 text-slate-400 border-white/10 opacity-60 cursor-not-allowed'
                            : active
                            ? 'bg-red-600 text-white border-red-600 shadow-sm'
                            : 'bg-[#161F3D] text-slate-200 border-white/15 hover:bg-red-950/60 hover:text-red-300'
                        }`}
                      >
                        {!unlocked && (
                          <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1 py-[1px] rounded-full bg-black/75 border border-amber-400/40 text-amber-300 text-[8px] font-bold">
                            <Lock className="w-2 h-2" />
                            {g.minSent}
                          </span>
                        )}
                        <GiftIcon type={g.id} className="w-7 h-7 shrink-0 rounded-md p-0.5" />
                        <span className="truncate max-w-full">{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Textarea (Max 500 chars) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-200">წერილი</label>
                  <span
                    className={`text-[11px] font-mono ${
                      message.length >= 480 ? 'text-red-400 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {message.length} / 500
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="დაწერე თბილი საახალწლო სურვილი (მაქს. 500 სიმბოლო)..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Optional YouTube Video + Photo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-7 relative">
                  <Youtube className="w-4 h-4 text-red-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder={tr('YouTube ლინკი (არასავალდებულო)', 'YouTube link (optional)')}
                    className="w-full pl-8 pr-2.5 py-1.5 sm:py-2 text-xs rounded-lg bg-[#0B1022] text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div className="sm:col-span-5">
                  {photoDataUrl ? (
                    <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#161F3D] border border-amber-400/40">
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={photoDataUrl} alt="Preview" className="w-7 h-7 rounded object-cover shrink-0" />
                        <span className="text-[11px] text-amber-200 truncate">{tr('ფოტო არჩეულია', 'Photo added')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPhotoDataUrl('')}
                        className="p-1 rounded text-slate-300 hover:text-red-400"
                        title={tr('წაშლა', 'Remove')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-lg bg-[#161F3D] hover:bg-red-950/60 border border-dashed border-white/25 hover:border-red-400/50 text-xs font-medium text-slate-200 cursor-pointer transition-colors">
                      <ImagePlus className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>{tr('ფოტოს ატვირთვა', 'Upload Photo')}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              {writeError && (
                <p className="text-[11px] text-red-300 font-medium bg-red-950/60 border border-red-500/30 px-2.5 py-1.5 rounded-lg">
                  {writeError}
                </p>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 py-2 sm:py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{tr('გაგზავნა და ნაძვის ხეზე მიმაგრება', 'Send & Hang on Tree')}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating GDPR Policy Trigger */}
      <button
        type="button"
        onClick={() => setShowGdprModal(true)}
        className="fixed bottom-2.5 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A0F22]/85 hover:bg-[#161F3D] border border-white/15 text-[10px] font-semibold text-slate-300 hover:text-white backdrop-blur-md transition-colors shadow"
      >
        <ShieldCheck className="w-3 h-3 text-emerald-400" />
        <span>GDPR</span>
      </button>

      {/* GDPR Privacy Policy Modal */}
      {showGdprModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowGdprModal(false)}
        >
          <div
            style={{ backgroundImage: `linear-gradient(rgba(10, 15, 34, 0.55), rgba(10, 15, 34, 0.55)), url(${CARD_FRAME_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}
            className="animate-natvra-modal w-full max-w-lg max-h-[88dvh] overflow-y-auto bg-[#0A0F22] border border-amber-400/40 rounded-2xl shadow-2xl text-slate-100 p-5 sm:p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGdprModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="დახურვა"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {tr('კონფიდენციალურობის პოლიტიკა (GDPR)', 'Privacy Policy (GDPR)')}
                </h3>
                <p className="text-[11px] text-slate-400">ნატვრა • Natvra.GE</p>
              </div>
            </div>
            <div className="flex flex-col gap-2.5 text-xs text-slate-200 leading-relaxed">
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="font-bold text-amber-300 mb-1">
                  {tr('1. რა მონაცემებს ვაგროვებთ', '1. Data We Collect')}
                </div>
                <p className="text-slate-300">
                  {tr(
                    'რეგისტრაციისას მითითებული სახელი, გვარი, ელ.ფოსტა, არჩეული ნაძვის ხის დიზაინი და თქვენ მიერ გაგზავნილი წერილები/საჩუქრები.',
                    'Your first name, last name, email address, selected tree design, and the letters/gifts you send.'
                  )}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="font-bold text-amber-300 mb-1">
                  {tr('2. მონაცემთა დამუშავების მიზანი', '2. Purpose of Processing')}
                </div>
                <p className="text-slate-300">
                  {tr(
                    'მონაცემები გამოიყენება მხოლოდ თქვენი პერსონალური ნაძვის ხის შესაქმნელად, წერილების გასაგზავნად, გაგზავნილი წერილების რაოდენობის დასათვლელად და ახალი დიზაინების გასახსნელად.',
                    'Data is used solely to create your personal tree, deliver letters, count sent letters, and unlock new designs.'
                  )}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="font-bold text-amber-300 mb-1">
                  {tr('3. შენახვა და უსაფრთხოება', '3. Storage & Security')}
                </div>
                <p className="text-slate-300">
                  {tr(
                    'მონაცემები ინახება Supabase-ის დაცულ სერვერებზე. ინფორმაცია არ გადაეცემა მესამე პირებს და არ გამოიყენება სარეკლამო მიზნებისთვის. 25 დეკემბრამდე წერილების შიგთავსი დალუქულია.',
                    'Data is stored securely on Supabase servers, never shared with third parties, and never used for advertising. Letter contents stay sealed until Dec 25.'
                  )}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#161F3D]/85 border border-white/10">
                <div className="font-bold text-amber-300 mb-1">
                  {tr('4. თქვენი უფლებები (GDPR)', '4. Your GDPR Rights')}
                </div>
                <p className="text-slate-300">
                  {tr(
                    'თქვენ გაქვთ უფლება მოითხოვოთ თქვენი პერსონალური მონაცემების ნახვა, შესწორება ან სრული წაშლა ნებისმიერ დროს.',
                    'You have the right to request access, correction, or complete deletion of your personal data at any time.'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGdprModal(false)}
              className="mt-4 w-full py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
            >
              {tr('გასაგებია', 'Got it')}
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#161F3D] border border-red-500/30 text-white text-xs sm:text-sm px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-red-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}