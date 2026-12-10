import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
  writeBatch,
  doc,
  setDoc,
  deleteDoc
} from 'firebase/firestore';
import {
  Trophy,
  Medal,
  Wind,
  Calendar,
  Search,
  Copy,
  Check,
  UserCheck,
  X,
  Upload,
  Sparkles,
  Award,
  ArrowRight,
  Home,
  Radio,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderUp,
  Database,
  Users,
  Flag,
  Layers,
  Trash2,
  GitMerge,
  Edit3,
  Save,
  Plus,
  ScanSearch,
  BookOpen,
  Cloud,
  CloudOff,
  Timer,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

// Safe Lucide icon renderer (prevents React 18 UMD/ESM object-as-child errors)
function renderLucideIcon(IconComp, className = 'h-4 w-4') {
  if (!IconComp) return null;
  if (React.isValidElement(IconComp)) {
    return React.cloneElement(IconComp, { className });
  }
  if (typeof IconComp === 'function' || (typeof IconComp === 'object' && IconComp.$$typeof)) {
    const Comp = IconComp;
    return <Comp className={className} />;
  }
  return null;
}

// ============================================================================
// 0. FIREBASE INITIALIZATION (xctf-records)
// ============================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyBrMH40glPNV-gVN6zYKZfaJ1v_VUIGvlk',
  authDomain: 'xctf-records.firebaseapp.com',
  projectId: 'xctf-records',
  storageBucket: 'xctf-records.firebasestorage.app',
  messagingSenderId: '721565772255',
  appId: '1:721565772255:web:c3561b1983c74a94f97c6a',
  measurementId: 'G-9VE9FGJW3K'
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
const CHUNKS_COLLECTION = 'performances_chunks';
const PERF_COLLECTION = 'performances';
const ROSTER_COLLECTION = 'master_roster';
const COMP_COLLECTION = 'master_competitions';
const EVENTS_COLLECTION = 'master_events';
const STANDARDS_COLLECTION = 'qual_standards';
const CHUNK_SIZE = 500;
const CURRENT_SEASON_YEAR = String(new Date().getFullYear());

// ============================================================================
// 1. CANONICAL EVENTS & 2026-27 CENTENNIAL CONFERENCE STANDARDS
// ============================================================================
const EVENT_CATEGORIES = [
  'ALL',
  'Sprints & Hurdles',
  'Mid-Distance & Distance',
  'Jumps',
  'Throws',
  'Relays',
  'Multi-Events',
  'Specialty / Non-Standard'
];

const INITIAL_EVENTS_CATALOG = [
  // ================= MEN'S INDOOR =================
  { eventId: 'IN_55M', name: '55m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_60M', name: '60m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 7.21, ccDisplay: '7.21', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_200M', name: '200m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 23.38, ccDisplay: '23.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_300M', name: '300m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_400M', name: '400m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 52.38, ccDisplay: '52.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_500M', name: '500m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_600M', name: '600m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_800M', name: '800m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 125.38, ccDisplay: '2:05.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_1000M', name: '1000m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_1500M', name: '1500m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_MILE', name: 'Mile', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 275.22, ccDisplay: '4:35.22', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_3000M', name: '3000m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 543.50, ccDisplay: '9:03.50', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_5000M', name: '5000m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 963.00, ccDisplay: '16:03.00', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_55H', name: '55m Hurdles', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_60H', name: '60m Hurdles', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 9.35, ccDisplay: '9.35', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_4X200', name: '4x200m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X400', name: '4x400m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X800', name: '4x800m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X1600', name: '4x1600m Relay', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'IN_SMR', name: 'Sprint Medley Relay', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'IN_DMR', name: 'Distance Medley Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_HJ', name: 'High Jump', gender: 'M', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 1.78, ccDisplay: '1.78m (5\' 10")' },
  { eventId: 'IN_PV', name: 'Pole Vault', gender: 'M', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 3.80, ccDisplay: '3.80m (12\' 5.5")' },
  { eventId: 'IN_LJ', name: 'Long Jump', gender: 'M', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 6.20, ccDisplay: '6.20m (20\' 4.25")' },
  { eventId: 'IN_TJ', name: 'Triple Jump', gender: 'M', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 12.35, ccDisplay: '12.35m (40\' 6.25")' },
  { eventId: 'IN_SP', name: 'Shot Put', gender: 'M', season: 'INDOOR', category: 'Throws', type: 'FIELD', ccStandard: 12.60, ccDisplay: '12.60m (41\' 4.25")' },
  { eventId: 'IN_WT', name: 'Weight Throw', gender: 'M', season: 'INDOOR', category: 'Throws', type: 'FIELD', ccStandard: 12.50, ccDisplay: '12.50m (41\' 0.25")' },
  { eventId: 'IN_HEP', name: 'Heptathlon', gender: 'M', season: 'INDOOR', category: 'Multi-Events', type: 'MULTI' },

  // ================= MEN'S OUTDOOR =================
  { eventId: 'OUT_100M', name: '100m', gender: 'M', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 11.45, ccDisplay: '11.45', ncaaNote: '~10.43 Top 22 DIII' },
  { eventId: 'OUT_200M', name: '200m', gender: 'M', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 23.15, ccDisplay: '23.15', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_400M', name: '400m', gender: 'M', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 51.80, ccDisplay: '51.80', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_800M', name: '800m', gender: 'M', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 120.50, ccDisplay: '2:00.50', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_1500M', name: '1500m', gender: 'M', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 249.74, ccDisplay: '4:09.74', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_MILE', name: 'Mile', gender: 'M', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'OUT_3000M', name: '3000m', gender: 'M', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'OUT_3000S', name: '3000m Steeplechase', gender: 'M', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 625.00, ccDisplay: '10:25.00', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_5000M', name: '5000m', gender: 'M', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 944.58, ccDisplay: '15:44.58', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_10000M', name: '10000m', gender: 'M', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 2040.51, ccDisplay: '34:00.51', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_110H', name: '110m Hurdles', gender: 'M', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 19.70, ccDisplay: '19.70', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_400H', name: '400m Hurdles', gender: 'M', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 61.50, ccDisplay: '1:01.50', ncaaNote: 'Top 22 DIII List' },
  { eventId: 'OUT_4X100', name: '4x100m Relay', gender: 'M', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X200', name: '4x200m Relay', gender: 'M', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X400', name: '4x400m Relay', gender: 'M', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X800', name: '4x800m Relay', gender: 'M', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_SMR', name: 'Sprint Medley Relay', gender: 'M', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_DMR', name: 'Distance Medley Relay', gender: 'M', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_HJ', name: 'High Jump', gender: 'M', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 1.78, ccDisplay: '1.78m (5\' 10")' },
  { eventId: 'OUT_PV', name: 'Pole Vault', gender: 'M', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 3.85, ccDisplay: '3.85m (12\' 7.5")' },
  { eventId: 'OUT_LJ', name: 'Long Jump', gender: 'M', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 6.25, ccDisplay: '6.25m (20\' 6.25")' },
  { eventId: 'OUT_TJ', name: 'Triple Jump', gender: 'M', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 12.40, ccDisplay: '12.40m (40\' 8.25")' },
  { eventId: 'OUT_SP', name: 'Shot Put', gender: 'M', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 12.60, ccDisplay: '12.60m (41\' 4.25")' },
  { eventId: 'OUT_DT', name: 'Discus', gender: 'M', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 36.50, ccDisplay: '36.50m (119\' 9")' },
  { eventId: 'OUT_HT', name: 'Hammer Throw', gender: 'M', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 36.00, ccDisplay: '36.00m (118\' 1")' },
  { eventId: 'OUT_JT', name: 'Javelin', gender: 'M', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 44.00, ccDisplay: '44.00m (144\' 4")' },
  { eventId: 'OUT_DEC', name: 'Decathlon', gender: 'M', season: 'OUTDOOR', category: 'Multi-Events', type: 'MULTI' },

  // ================= WOMEN'S INDOOR =================
  { eventId: 'IN_55M', name: '55m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_60M', name: '60m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 8.25, ccDisplay: '8.25' },
  { eventId: 'IN_200M', name: '200m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 27.45, ccDisplay: '27.45' },
  { eventId: 'IN_300M', name: '300m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_400M', name: '400m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 62.80, ccDisplay: '1:02.80' },
  { eventId: 'IN_500M', name: '500m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_600M', name: '600m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_800M', name: '800m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 153.42, ccDisplay: '2:33.42' },
  { eventId: 'IN_1000M', name: '1000m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_1500M', name: '1500m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_MILE', name: 'Mile', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 340.06, ccDisplay: '5:40.06' },
  { eventId: 'IN_3000M', name: '3000m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 675.06, ccDisplay: '11:15.06' },
  { eventId: 'IN_5000M', name: '5000m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 1185.00, ccDisplay: '19:45.00' },
  { eventId: 'IN_55H', name: '55m Hurdles', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_60H', name: '60m Hurdles', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 10.45, ccDisplay: '10.45' },
  { eventId: 'IN_4X200', name: '4x200m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X400', name: '4x400m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X800', name: '4x800m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X1600', name: '4x1600m Relay', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'IN_SMR', name: 'Sprint Medley Relay', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'IN_DMR', name: 'Distance Medley Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_HJ', name: 'High Jump', gender: 'W', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 1.48, ccDisplay: '1.48m (4\' 10.25")' },
  { eventId: 'IN_PV', name: 'Pole Vault', gender: 'W', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 2.90, ccDisplay: '2.90m (9\' 6.25")' },
  { eventId: 'IN_LJ', name: 'Long Jump', gender: 'W', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 4.95, ccDisplay: '4.95m (16\' 3")' },
  { eventId: 'IN_TJ', name: 'Triple Jump', gender: 'W', season: 'INDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 10.15, ccDisplay: '10.15m (33\' 3.75")' },
  { eventId: 'IN_SP', name: 'Shot Put', gender: 'W', season: 'INDOOR', category: 'Throws', type: 'FIELD', ccStandard: 10.30, ccDisplay: '10.30m (33\' 9.5")' },
  { eventId: 'IN_WT', name: 'Weight Throw', gender: 'W', season: 'INDOOR', category: 'Throws', type: 'FIELD', ccStandard: 11.20, ccDisplay: '11.20m (36\' 9")' },
  { eventId: 'IN_PENT', name: 'Pentathlon', gender: 'W', season: 'INDOOR', category: 'Multi-Events', type: 'MULTI' },

  // ================= WOMEN'S OUTDOOR =================
  { eventId: 'OUT_100M', name: '100m', gender: 'W', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 13.10, ccDisplay: '13.10', ncaaNote: '~11.89 Top 22 DIII' },
  { eventId: 'OUT_200M', name: '200m', gender: 'W', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 27.10, ccDisplay: '27.10' },
  { eventId: 'OUT_400M', name: '400m', gender: 'W', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 62.10, ccDisplay: '1:02.10' },
  { eventId: 'OUT_800M', name: '800m', gender: 'W', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 148.50, ccDisplay: '2:28.50' },
  { eventId: 'OUT_1500M', name: '1500m', gender: 'W', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 302.06, ccDisplay: '5:02.06' },
  { eventId: 'OUT_MILE', name: 'Mile', gender: 'W', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'OUT_3000M', name: '3000m', gender: 'W', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'OUT_3000S', name: '3000m Steeplechase', gender: 'W', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 775.00, ccDisplay: '12:55.00' },
  { eventId: 'OUT_5000M', name: '5000m', gender: 'W', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 1206.03, ccDisplay: '20:06.03' },
  { eventId: 'OUT_10000M', name: '10000m', gender: 'W', season: 'OUTDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 2700.00, ccDisplay: '45:00.00' },
  { eventId: 'OUT_100H', name: '100m Hurdles', gender: 'W', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 19.41, ccDisplay: '19.41' },
  { eventId: 'OUT_400H', name: '400m Hurdles', gender: 'W', season: 'OUTDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 73.50, ccDisplay: '1:13.50' },
  { eventId: 'OUT_4X100', name: '4x100m Relay', gender: 'W', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X200', name: '4x200m Relay', gender: 'W', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X400', name: '4x400m Relay', gender: 'W', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_4X800', name: '4x800m Relay', gender: 'W', season: 'OUTDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_SMR', name: 'Sprint Medley Relay', gender: 'W', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_DMR', name: 'Distance Medley Relay', gender: 'W', season: 'OUTDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
  { eventId: 'OUT_HJ', name: 'High Jump', gender: 'W', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 1.48, ccDisplay: '1.48m (4\' 10.25")' },
  { eventId: 'OUT_PV', name: 'Pole Vault', gender: 'W', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 2.95, ccDisplay: '2.95m (9\' 8")' },
  { eventId: 'OUT_LJ', name: 'Long Jump', gender: 'W', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 5.00, ccDisplay: '5.00m (16\' 5")' },
  { eventId: 'OUT_TJ', name: 'Triple Jump', gender: 'W', season: 'OUTDOOR', category: 'Jumps', type: 'FIELD', ccStandard: 10.25, ccDisplay: '10.25m (33\' 7.5")' },
  { eventId: 'OUT_SP', name: 'Shot Put', gender: 'W', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 10.35, ccDisplay: '10.35m (33\' 11.5")' },
  { eventId: 'OUT_DT', name: 'Discus', gender: 'W', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 31.50, ccDisplay: '31.50m (103\' 4")' },
  { eventId: 'OUT_HT', name: 'Hammer Throw', gender: 'W', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 33.50, ccDisplay: '33.50m (109\' 11")' },
  { eventId: 'OUT_JT', name: 'Javelin', gender: 'W', season: 'OUTDOOR', category: 'Throws', type: 'FIELD', ccStandard: 31.00, ccDisplay: '31.00m (101\' 8")' },
  { eventId: 'OUT_HEP', name: 'Heptathlon', gender: 'W', season: 'OUTDOOR', category: 'Multi-Events', type: 'MULTI' },

  // ================= CROSS COUNTRY (MEN & WOMEN) =================
  { eventId: 'XC_1.24MI', name: '1.24 Mile', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3K', name: '3K', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3.4MI', name: '3.4 Mile', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_4K', name: '4K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_4MI', name: '4 Mile', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_5K', name: '5K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_5MI', name: '5 Mile', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_6K', name: '6K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_8K', name: '8K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_10K', name: '10K', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_1.24MI', name: '1.24 Mile', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3K', name: '3K', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3.4MI', name: '3.4 Mile', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_4K', name: '4K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_4MI', name: '4 Mile', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_5K', name: '5K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_5MI', name: '5 Mile', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_6K', name: '6K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' }
];

// Realistic Gettysburg College Track & Field / XC seed when Firestore is empty
const FALLBACK_SAMPLE = [
  { id: 'S1', athleteId: 'HIST_ARIF_HUSAIN', name: 'Arif Husain', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '1993 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.64', sortValue: 10.64, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 1, 1993', place: '1st' },
  { id: 'S2', athleteId: 'HIST_DON_ARDINGER', name: 'Don Ardinger', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '1965 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.74', sortValue: 10.74, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'MAC Championships', meetDate: 'May 15, 1965', place: '1st' },
  { id: 'S3', athleteId: 'TFRRS_6951201', name: 'Ryan Dwyer', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '2019 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.98', sortValue: 10.98, wind: '+1.4', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Paul Kaiser Classic', meetDate: 'Apr 27, 2019', place: '2nd' },
  { id: 'S4', athleteId: 'TFRRS_7482190', name: 'Kyle Northrup', gender: 'M', classYear: 'JR-3', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '2022 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.98', sortValue: 10.98, wind: '+0.9', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 7, 2022', place: '3rd' },
  { id: 'S5', athleteId: 'TFRRS_8110422', name: 'Andres Nunez-Castaneda', gender: 'M', classYear: 'FR-1', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '11.02', sortValue: 11.02, wind: '+1.8', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Mason-Dixon Invitational', meetDate: 'Apr 18, 2026', place: '1st' },
  { id: 'S6', athleteId: 'TFRRS_8110422', name: 'Andres Nunez-Castaneda', gender: 'M', classYear: 'FR-1', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.95', sortValue: 10.95, wind: '+2.6', isWindAided: true, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Coach P Invite', meetDate: 'Apr 17, 2026', place: '2nd' },
  { id: 'S7', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '11.58', sortValue: 11.58, wind: '+0.1', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Paul Kaiser Classic', meetDate: 'Apr 25, 2026', place: '4th' },
  { id: 'S8', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m (DEC)', markDisplay: '11.74', sortValue: 11.74, wind: '+1.0', isWindAided: false, round: 'Finals', multiParent: 'DEC', isMultiSubEvent: true, parentMultiEvent: 'OUT_DEC', meetName: 'SU Outdoor River Hawk Multi', meetDate: 'Apr 10-11, 2026', place: '6th' },
  { id: 'S9', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_DEC', eventName: 'Decathlon', markDisplay: '4440', secondaryDisplay: '4440 pts', sortValue: 4440, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'SU Outdoor River Hawk Multi', meetDate: 'Apr 10-11, 2026', place: '11th' },
  { id: 'S10', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_300M', eventName: '300m', markDisplay: '37.42', sortValue: 37.42, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Diplomat Open', meetDate: 'Dec 6, 2025', place: '5th' },
  { id: 'S11', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_600M', eventName: '600m', markDisplay: '1:26.15', sortValue: 86.15, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Bison Opener', meetDate: 'Dec 5, 2025', place: '4th' },
  { id: 'S12', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_1000M', eventName: '1000m (HEP)', markDisplay: '3:33.13', sortValue: 213.13, wind: '', isWindAided: false, round: 'Finals', multiParent: 'HEP', isMultiSubEvent: true, parentMultiEvent: 'IN_HEP', meetName: 'Centennial Conference Indoor Championships', meetDate: 'Feb 28, 2026', place: '7th' },
  { id: 'S13', athleteId: 'TFRRS_RELAY_1', name: 'Gettysburg Distance Relay', gender: 'M', classYear: '', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_4X1600', eventName: '4x1600m Relay', markDisplay: '18:12.40', sortValue: 1092.4, wind: '', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Penn State National Open', meetDate: 'Jan 31, 2026', place: '3rd' },
  { id: 'S14', athleteId: 'TFRRS_8291044', name: 'Lillian Boudreau', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '12.48', sortValue: 12.48, wind: '+1.1', isWindAided: false, round: 'Finals', multiParent: '', isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 2, 2026', place: '2nd' },
  { id: 'S15', athleteId: 'TFRRS_8301922', name: 'Caryn Rippey', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'XC', seasonLabel: '2025 Cross Country', eventId: 'XC_6K', eventName: '6K', markDisplay: '22:14.20', sortValue: 1334.2, wind: '', isWindAided: false, round: '', multiParent: '', isMultiSubEvent: false, meetName: 'NCAA Mid-Atlantic Regional', meetDate: 'Nov 15, 2025', place: '18th' },
  { id: 'S16', athleteId: 'TFRRS_7912088', name: 'Michael Miller', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'XC', seasonLabel: '2024 Cross Country', eventId: 'XC_8K', eventName: '8K', markDisplay: '25:48.10', sortValue: 1548.1, wind: '', isWindAided: false, round: '', multiParent: '', isMultiSubEvent: false, meetName: 'Paul Short Run', meetDate: 'Oct 5, 2024', place: '42nd' }
];

// ============================================================================
// 2. PARSING, NORMALIZATION & LIVE / POST-MEET ANALYTICS HELPERS
// ============================================================================
function metersToFeetInches(meters) {
  const totalInches = meters / 0.0254;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round((totalInches - feet * 12) * 4) / 4;
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  const inchStr = inches % 1 === 0 ? String(inches) : inches.toFixed(2).replace(/\.?0+$/, '');
  return `${feet}' ${inchStr}"`;
}

function parseMarkValue(rawMark, eventType) {
  const str = String(rawMark || '')
    .trim()
    .replace(/^J(?=\d)/i, '')
    .replace(/[#^*]+$/g, '');
  if (!str || /^(?:DNS|DNF|DQ|NH|FOUL|ND|FS|--)$/i.test(str)) return null;

  if (eventType === 'MULTI') {
    const pts = parseInt(str.replace(/[^\d]/g, ''), 10);
    if (!pts || pts < 500) return null;
    return { markDisplay: String(pts), secondaryDisplay: `${pts} pts`, sortValue: pts };
  }

  if (eventType === 'FIELD') {
    const mMatch = str.match(/(\d{1,2}\.\d{2})\s*m?/i);
    if (mMatch) {
      const meters = parseFloat(mMatch[1]);
      return {
        markDisplay: `${meters.toFixed(2)}m`,
        secondaryDisplay: metersToFeetInches(meters),
        sortValue: meters
      };
    }
    const impMatch = str.match(/(\d{1,3})['\-]\s*(\d{1,2}(?:\.\d+)?)"?/);
    if (impMatch) {
      const feet = parseInt(impMatch[1], 10);
      const inches = parseFloat(impMatch[2]);
      const meters = (feet * 12 + inches) * 0.0254;
      return {
        markDisplay: `${meters.toFixed(2)}m`,
        secondaryDisplay: `${feet}' ${inches}"`,
        sortValue: Number(meters.toFixed(4))
      };
    }
    return null;
  }

  const timeMatch = str.match(/(?:(\d{1,2}):)?(\d{1,2}\.\d{1,2})/);
  if (!timeMatch) return null;
  const mins = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
  const secs = parseFloat(timeMatch[2]);
  const totalSeconds = Number((mins * 60 + secs).toFixed(3));
  const markDisplay =
    mins > 0 ? `${mins}:${secs < 10 ? '0' : ''}${secs.toFixed(2)}` : secs.toFixed(2);

  return { markDisplay, secondaryDisplay: '', sortValue: totalSeconds };
}

function normalizeNameKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeEventAliasKey(rawEvent, gender = '') {
  const cleanEv = String(rawEvent || '')
    .toLowerCase()
    .replace(/\s*\((?:multi|dec|hep|pent)\)\s*/gi, '')
    .replace(/[^a-z0-9\s.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const gPrefix = String(gender || '').toUpperCase();
  return gPrefix ? `${gPrefix}:${cleanEv}` : cleanEv;
}

// Built-in canonicalizer for specialty, legacy, relay, and variable XC event labels/IDs
function canonicalizeImportedEvent(rawEventId, rawEventName, rawGender, rawSeasonType) {
  const g = String(rawGender || '').toUpperCase() === 'W' ? 'W' : 'M';
  const s = String(rawSeasonType || 'OUTDOOR').toUpperCase();
  const idClean = String(rawEventId || '').trim().toUpperCase();
  const nameClean = String(rawEventName || '').trim();
  const normName = nameClean
    .toLowerCase()
    .replace(/\s*\((?:multi|dec|hep|pent)\)\s*/gi, '')
    .replace(/\bmeters?\b/gi, 'm')
    .replace(/\bhurdles?\b/gi, 'h')
    .replace(/\brelay\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Direct match against INITIAL_EVENTS_CATALOG for this gender & season
  const exactInSeason = INITIAL_EVENTS_CATALOG.find(
    (ev) =>
      ev.gender === g &&
      ev.season === s &&
      (ev.eventId === idClean || ev.name.toLowerCase() === normName)
  );
  if (exactInSeason) {
    return { eventId: exactInSeason.eventId, eventName: exactInSeason.name, seasonType: s };
  }

  // Specialty & Non-Traditional event mappings
  if (s === 'XC' || /^XC_/.test(idClean) || /\b(?:xc|cross country)\b/i.test(`${idClean} ${nameClean}`)) {
    if (/1\.24|1\s*24\s*mi/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_1.24MI', eventName: '1.24 Mile', seasonType: 'XC' };
    }
    if (/3\.4|3\s*4\s*mi/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_3.4MI', eventName: '3.4 Mile', seasonType: 'XC' };
    }
    if (/\b3000m?\b|\b3k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_3K', eventName: '3K', seasonType: 'XC' };
    }
    if (/\b4000m?\b|\b4k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_4K', eventName: '4K', seasonType: 'XC' };
    }
    if (/\b4\s*mi(?:le)?s?\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_4MI', eventName: '4 Mile', seasonType: 'XC' };
    }
    if (/\b5000m?\b|\b5k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_5K', eventName: '5K', seasonType: 'XC' };
    }
    if (/\b5\s*mi(?:le)?s?\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_5MI', eventName: '5 Mile', seasonType: 'XC' };
    }
    if (/\b6000m?\b|\b6k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_6K', eventName: '6K', seasonType: 'XC' };
    }
    if (/\b8000m?\b|\b8k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_8K', eventName: '8K', seasonType: 'XC' };
    }
    if (/\b10000m?\b|\b10k\b/i.test(`${idClean} ${normName}`)) {
      return { eventId: 'XC_10K', eventName: '10K', seasonType: 'XC' };
    }
  }

  const prefix = s === 'INDOOR' ? 'IN' : 'OUT';
  const specialtyLookup = [
    { match: /(?:^|_)55\s*h(?:urdles?)?(?:$|\b)/i, code: '55H', label: '55m Hurdles', indoorOnly: true },
    { match: /(?:^|_)55\s*m?(?:$|\b)/i, code: '55M', label: '55m', indoorOnly: true },
    { match: /(?:^|_)300\s*m?(?:$|\b)/i, code: '300M', label: '300m', indoorOnly: true },
    { match: /(?:^|_)500\s*m?(?:$|\b)/i, code: '500M', label: '500m', indoorOnly: true },
    { match: /(?:^|_)600\s*m?(?:$|\b)/i, code: '600M', label: '600m', indoorOnly: true },
    { match: /(?:^|_)1000\s*m?(?:$|\b)/i, code: '1000M', label: '1000m', indoorOnly: true },
    { match: /(?:^|_)1500\s*m?(?:$|\b)/i, code: '1500M', label: '1500m', indoorOnly: false },
    { match: /4\s*x?\s*200/i, code: '4X200', label: '4x200m Relay', indoorOnly: false },
    { match: /4\s*x?\s*800/i, code: '4X800', label: '4x800m Relay', indoorOnly: false },
    { match: /4\s*x?\s*1600/i, code: '4X1600', label: '4x1600m Relay', indoorOnly: false },
    { match: /sprint\s*medley|\bsmr\b/i, code: 'SMR', label: 'Sprint Medley Relay', indoorOnly: false },
    { match: /distance\s*medley|\bdmr\b/i, code: 'DMR', label: 'Distance Medley Relay', indoorOnly: false }
  ];

  const combinedStr = `${idClean} ${normName}`;
  for (const item of specialtyLookup) {
    if (item.match.test(combinedStr)) {
      const targetSeason = item.indoorOnly ? 'INDOOR' : s;
      const targetPrefix = targetSeason === 'INDOOR' ? 'IN' : 'OUT';
      return {
        eventId: `${targetPrefix}_${item.code}`,
        eventName: item.label,
        seasonType: targetSeason
      };
    }
  }

  // Fallback to any event in INITIAL_EVENTS_CATALOG matching gender + eventId
  const anyById = INITIAL_EVENTS_CATALOG.find(
    (ev) => ev.gender === g && ev.eventId === idClean
  );
  if (anyById) {
    return { eventId: anyById.eventId, eventName: anyById.name, seasonType: anyById.season };
  }

  return {
    eventId: idClean || `${prefix}_${normName.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
    eventName: nameClean || idClean,
    seasonType: s
  };
}

function normalizeRoundLabel(rawRound) {
  const s = String(rawRound || '').trim();
  if (!s) return '';
  if (/^p(?:relim)?s?$/i.test(s) || /prelim/i.test(s)) return 'Prelims';
  if (/^s(?:emi)?f?s?$/i.test(s) || /semi/i.test(s)) return 'Semifinals';
  if (/^f(?:inal)?s?$/i.test(s) || /final/i.test(s)) return 'Finals';
  return s;
}

// Parse 19-column (and legacy 21-column) TSV copied directly from Google Sheets Master_Performances
function parseMasterTsv(rawTsv) {
  const lines = String(rawTsv || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);

  const parsed = [];
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (/^dedupKey\tathleteId\t/i.test(rawLine)) continue;
    const cols = rawLine.split('\t');
    if (cols.length < 12) continue;

    // Detect clean 19-column schema vs legacy 21-column schema
    const isLegacy21Col =
      cols.length >= 20 &&
      (/^(?:TRUE|FALSE)$/i.test(String(cols[14] || '').trim()) ||
        /^https?:\/\//i.test(String(cols[20] || '').trim()));

    const dedupKey = cols[0].trim();
    const athleteId = cols[1].trim();
    const name = cols[2].trim();
    const classYear = cols[3].trim();
    const gender = cols[4].trim().toUpperCase() === 'W' ? 'W' : 'M';
    const rawSeasonType = cols[5].trim().toUpperCase();
    const seasonLabel = cols[6].trim();
    const rawEventId = cols[7].trim();
    const rawEventName = cols[8].trim();
    const canonicalEv = canonicalizeImportedEvent(
      rawEventId,
      rawEventName,
      gender,
      rawSeasonType
    );
    const seasonType = canonicalEv.seasonType;
    const eventId = canonicalEv.eventId;
    const eventName = canonicalEv.eventName;
    const markDisplay = cols[9].trim();
    const secondaryDisplay = cols[10].trim();
    const sortValue = Number(cols[11]);
    const wind = (cols[12] || '').trim();
    const isWindAided =
      String(cols[13] || '').toUpperCase() === 'TRUE' ||
      (wind !== '' && parseFloat(wind) > 2.0);

    let round = '';
    let multiParent = '';
    let isMultiSubEvent = false;
    let parentMultiEvent = '';
    let multiPoints = '';
    let meetName = '';
    let meetDate = '';
    let place = '';
    let sourceUrl = '';

    if (isLegacy21Col) {
      isMultiSubEvent = String(cols[14] || '').toUpperCase() === 'TRUE';
      parentMultiEvent = (cols[15] || '').trim();
      multiParent = parentMultiEvent.replace(/^(?:IN|OUT)_/i, '').toUpperCase();
      multiPoints = (cols[16] || '').trim();
      meetName = (cols[17] || '').trim();
      meetDate = (cols[18] || '').trim();
      place = (cols[19] || '').trim();
      sourceUrl = (cols[20] || '').trim();
    } else {
      // Clean 19-Column Schema:
      // 14: round | 15: multiParent (DEC/HEP/PENT) | 16: meetName | 17: meetDate | 18: place
      round = normalizeRoundLabel(cols[14]);
      multiParent = (cols[15] || '').trim().toUpperCase();
      isMultiSubEvent = Boolean(multiParent);
      parentMultiEvent = multiParent
        ? multiParent === 'DEC'
          ? 'OUT_DEC'
          : multiParent === 'PENT'
          ? 'IN_PENT'
          : seasonType === 'INDOOR'
          ? 'IN_HEP'
          : 'OUT_HEP'
        : '';
      meetName = (cols[16] || '').trim();
      meetDate = (cols[17] || '').trim();
      place = (cols[18] || '').trim();
    }

    if (!markDisplay || !Number.isFinite(sortValue) || sortValue <= 0) continue;
    const baseKey =
      dedupKey ||
      `${athleteId}|${meetDate}|${eventId}|${round || 'FINAL'}|${markDisplay}|${
        multiParent ? `MULTI_${multiParent}` : 'OPEN'
      }`;
    const safeDocId = `${baseKey}_${i}`.replace(/[\/\\#?[\]]/g, '_');

    parsed.push({
      id: safeDocId,
      athleteId,
      name,
      classYear,
      gender,
      seasonType,
      seasonLabel,
      eventId,
      eventName: multiParent ? `${eventName} (${multiParent})` : eventName,
      markDisplay,
      secondaryDisplay,
      sortValue,
      wind,
      isWindAided,
      round,
      multiParent,
      isMultiSubEvent,
      parentMultiEvent,
      multiPoints,
      meetName,
      meetDate,
      place,
      sourceUrl,
      isActive: /\b2026\b/.test(`${seasonLabel} ${meetDate}`)
    });
  }
  return parsed;
}

// Parse Pre-TFRRS Archival Top-10 tables from gettysburgsports.com (# hand-timed, ^ yard-converted)
// AND multi-event XC spreadsheets formatted as: Name | Event | Date | Time | Place
function parsePreTfrrsArchivalText(rawText, { gender = 'M', seasonType = 'OUTDOOR', eventMeta }) {
  if (!eventMeta && seasonType !== 'XC') return [];
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed = [];
  lines.forEach((line, idx) => {
    const cols = line.includes('\t')
      ? line.split('\t').map((c) => c.trim())
      : line.split(/\s{2,}/).map((c) => c.trim());

    if (cols.length < 3) return;
    // Skip header rows (e.g., "Time | Name | Date | Location" or "Name | Event | Date | Time | Place | Distance")
    if (
      (/^(?:time|mark|distance|points|score|rank|#)$/i.test(cols[0]) && /^name|athlete/i.test(cols[1] || '')) ||
      (/^name|athlete/i.test(cols[0]) && /^event|meet|distance/i.test(cols[1] || ''))
    ) {
      return;
    }

    // Layout C (XC Spreadsheet): Name | Event (Meet Name) | Date | Time | Place | Distance
    if (
      seasonType === 'XC' &&
      cols.length >= 6 &&
      /[a-zA-Z]{2,}/.test(cols[0]) &&
      parseMarkValue(cols[3], 'TRACK') !== null &&
      /(?:\d+(?:\.\d+)?\s*(?:k|km|m|mi|mile)|cross\s*country)/i.test(cols[5])
    ) {
      const name = cols[0];
      const meetName = cols[1] || 'Gettysburg XC Record Book';
      const rawDate = cols[2] || 'Historical';
      const rawMarkToken = cols[3];
      const rawPlace = (cols[4] || '').trim();
      const rawDistance = cols[5];

      const canonicalEv = canonicalizeImportedEvent('', rawDistance, gender, 'XC');
      const isHandTimed = rawMarkToken.includes('#');
      const isConverted = rawMarkToken.includes('^');
      const markParsed = parseMarkValue(rawMarkToken, 'TRACK');
      if (!markParsed) return;

      const yearMatch = rawDate.match(/\b(?:19|20)\d{2}\b/);
      const seasonYr = yearMatch ? yearMatch[0] : 'Historical';
      const cleanId = `HIST_${normalizeNameKey(name).toUpperCase().replace(/\s+/g, '_')}`;
      const displaySuffix = `${isHandTimed ? '#' : ''}${isConverted ? '^' : ''}`;

      parsed.push({
        id: `${cleanId}|${rawDate}|${canonicalEv.eventId}|${markParsed.markDisplay}|${idx}`.replace(
          /[\/\\#?[\]]/g,
          '_'
        ),
        athleteId: cleanId,
        name,
        classYear: '',
        gender,
        seasonType: 'XC',
        seasonLabel: `${seasonYr} Cross Country`,
        eventId: canonicalEv.eventId,
        eventName: canonicalEv.eventName,
        markDisplay: `${markParsed.markDisplay}${displaySuffix}`,
        secondaryDisplay: '',
        sortValue: markParsed.sortValue,
        wind: '',
        isWindAided: false,
        isHandTimed,
        isConverted,
        round: '',
        multiParent: '',
        isMultiSubEvent: false,
        parentMultiEvent: '',
        meetName,
        meetDate: rawDate,
        place: rawPlace,
        sourceUrl: 'https://gettysburgsports.com',
        isActive: false
      });
      return;
    }

    if (!eventMeta) return;

    let name = '';
    let rawMarkToken = '';
    let rest = [];
    let rankClean = '';

    // Layout A (gettysburgsports.com): Mark/Time | Name | Date/Year | Location/Meet
    if (parseMarkValue(cols[0], eventMeta.type) !== null && /[a-zA-Z]{2,}/.test(cols[1] || '')) {
      rawMarkToken = cols[0];
      name = cols[1];
      rest = cols.slice(2);
    } else {
      // Layout B: [Optional Rank] | Name | Mark/Time | Date/Year | Location/Meet
      rankClean = /^\d{1,2}[.)]?$/.test(cols[0]) ? cols[0].replace(/[^\d]/g, '') : '';
      const startOffset = rankClean ? 1 : 0;
      name = cols[startOffset] || '';
      rawMarkToken = cols[startOffset + 1] || '';
      rest = cols.slice(startOffset + 2);
    }

    if (!name || !rawMarkToken) return;
    const isHandTimed = rawMarkToken.includes('#');
    const isConverted = rawMarkToken.includes('^');
    const markParsed = parseMarkValue(rawMarkToken, eventMeta.type);
    if (!markParsed) return;

    const cleanRest = rest
      .map((c) => c.replace(/^\(\s*\)$/, '').replace(/^\((.+)\)$/, '$1').trim())
      .filter(Boolean);
    const yearCol = cleanRest.find((c) => /\b(?:19|20)\d{2}\b/.test(c)) || 'Historical';
    const meetCol = cleanRest.find((c) => c !== yearCol) || 'Gettysburg Record Book';
    const cleanId = `HIST_${normalizeNameKey(name).toUpperCase().replace(/\s+/g, '_')}`;
    const displaySuffix = `${isHandTimed ? '#' : ''}${isConverted ? '^' : ''}`;

    parsed.push({
      id: `${cleanId}|${yearCol}|${eventMeta.eventId}|${markParsed.markDisplay}|${idx}`.replace(/[\/\\#?[\]]/g, '_'),
      athleteId: cleanId,
      name,
      classYear: '',
      gender,
      seasonType,
      seasonLabel: `${yearCol} ${seasonType === 'INDOOR' ? 'Indoor' : seasonType === 'XC' ? 'XC' : 'Outdoor'}`,
      eventId: eventMeta.eventId,
      eventName: eventMeta.name,
      markDisplay: `${markParsed.markDisplay}${displaySuffix}`,
      secondaryDisplay: markParsed.secondaryDisplay,
      sortValue: markParsed.sortValue,
      wind: '',
      isWindAided: false,
      isHandTimed,
      isConverted,
      round: seasonType === 'XC' ? '' : 'Finals',
      multiParent: '',
      isMultiSubEvent: false,
      parentMultiEvent: '',
      multiPoints: '',
      meetName: meetCol,
      meetDate: yearCol,
      place: rankClean ? `${rankClean}` : '',
      sourceUrl: 'https://gettysburgsports.com',
      isActive: false
    });
  });

  return parsed;
}

// Universal Smart-Paste parser for raw scoreboard / TFRRS / Flash Results / DirectAthletics text
const SMART_EVENT_PATTERNS = [
  { re: /\b1\.24\s*mi(?:le)?s?\b/i, code: 'XC_1.24MI', name: '1.24 Mile', type: 'TRACK', xcOnly: true },
  { re: /\b3\.4\s*mi(?:le)?s?\b/i, code: 'XC_3.4MI', name: '3.4 Mile', type: 'TRACK', xcOnly: true },
  { re: /\b4\s*mi(?:le)?s?\b/i, code: 'XC_4MI', name: '4 Mile', type: 'TRACK', xcOnly: true },
  { re: /\b5\s*mi(?:le)?s?\b/i, code: 'XC_5MI', name: '5 Mile', type: 'TRACK', xcOnly: true },
  { re: /\b4000\s*m(?:eter)?s?\b|\b4k\b/i, code: 'XC_4K', name: '4K', type: 'TRACK', xcOnly: true },
  { re: /\b55\s*m(?:eter)?s?\s*hurdle|\b55h\b/i, code: '55H', name: '55m Hurdles', type: 'TRACK' },
  { re: /\b55\s*m(?:eter)?s?\b/i, code: '55M', name: '55m', type: 'TRACK' },
  { re: /\b60\s*m(?:eter)?s?\s*hurdle|\b60h\b/i, code: '60H', name: '60m Hurdles', type: 'TRACK' },
  { re: /\b60\s*m(?:eter)?s?\b/i, code: '60M', name: '60m', type: 'TRACK' },
  { re: /\b100\s*m(?:eter)?s?\s*hurdle|\b100h\b/i, code: '100H', name: '100m Hurdles', type: 'TRACK' },
  { re: /\b110\s*m(?:eter)?s?\s*hurdle|\b110h\b/i, code: '110H', name: '110m Hurdles', type: 'TRACK' },
  { re: /\b100\s*m(?:eter)?s?\b/i, code: '100M', name: '100m', type: 'TRACK' },
  { re: /\b200\s*m(?:eter)?s?\b/i, code: '200M', name: '200m', type: 'TRACK' },
  { re: /\b300\s*m(?:eter)?s?\b/i, code: '300M', name: '300m', type: 'TRACK' },
  { re: /\b400\s*m(?:eter)?s?\s*hurdle|\b400h\b/i, code: '400H', name: '400m Hurdles', type: 'TRACK' },
  { re: /\b400\s*m(?:eter)?s?\b/i, code: '400M', name: '400m', type: 'TRACK' },
  { re: /\b500\s*m(?:eter)?s?\b/i, code: '500M', name: '500m', type: 'TRACK' },
  { re: /\b600\s*m(?:eter)?s?\b/i, code: '600M', name: '600m', type: 'TRACK' },
  { re: /\b800\s*m(?:eter)?s?\b/i, code: '800M', name: '800m', type: 'TRACK' },
  { re: /\b1000\s*m(?:eter)?s?\b/i, code: '1000M', name: '1000m', type: 'TRACK' },
  { re: /\b1500\s*m(?:eter)?s?\b/i, code: '1500M', name: '1500m', type: 'TRACK' },
  { re: /\bmile\b/i, code: 'MILE', name: 'Mile', type: 'TRACK' },
  { re: /\b3000\s*m(?:eter)?s?\s*steeple|\bsteeple/i, code: '3000S', name: '3000m Steeplechase', type: 'TRACK' },
  { re: /\b3000\s*m(?:eter)?s?\b|\b3k\b/i, code: '3000M', name: '3000m', type: 'TRACK' },
  { re: /\b5000\s*m(?:eter)?s?\b|\b5k\b|\b3\.1\s*mi/i, code: '5000M', name: '5000m', type: 'TRACK' },
  { re: /\b6000\s*m(?:eter)?s?\b|\b6k\b|\b3\.73\s*mi/i, code: '6K', name: '6K', type: 'TRACK' },
  { re: /\b8000\s*m(?:eter)?s?\b|\b8k\b|\b4\.97\s*mi/i, code: '8K', name: '8K', type: 'TRACK' },
  { re: /\b10000\s*m(?:eter)?s?\b|\b10k\b|\b6\.2\s*mi/i, code: '10000M', name: '10000m', type: 'TRACK' },
  { re: /4\s*x\s*100/i, code: '4X100', name: '4x100m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*200/i, code: '4X200', name: '4x200m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*400/i, code: '4X400', name: '4x400m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*800/i, code: '4X800', name: '4x800m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*1600/i, code: '4X1600', name: '4x1600m Relay', type: 'TRACK', isRelay: true },
  { re: /sprint medley|\bsmr\b/i, code: 'SMR', name: 'Sprint Medley Relay', type: 'TRACK', isRelay: true },
  { re: /distance medley|\bdmr\b/i, code: 'DMR', name: 'Distance Medley Relay', type: 'TRACK', isRelay: true },
  { re: /high jump|\bhj\b/i, code: 'HJ', name: 'High Jump', type: 'FIELD' },
  { re: /pole vault|\bpv\b/i, code: 'PV', name: 'Pole Vault', type: 'FIELD' },
  { re: /long jump|\blj\b/i, code: 'LJ', name: 'Long Jump', type: 'FIELD' },
  { re: /triple jump|\btj\b/i, code: 'TJ', name: 'Triple Jump', type: 'FIELD' },
  { re: /shot put|\bsp\b/i, code: 'SP', name: 'Shot Put', type: 'FIELD' },
  { re: /discus|\bdt\b/i, code: 'DT', name: 'Discus', type: 'FIELD' },
  { re: /hammer|\bht\b/i, code: 'HT', name: 'Hammer Throw', type: 'FIELD' },
  { re: /javelin|\bjt\b/i, code: 'JT', name: 'Javelin', type: 'FIELD' },
  { re: /weight throw|\bwt\b/i, code: 'WT', name: 'Weight Throw', type: 'FIELD' },
  { re: /decathlon|\bdec\b/i, code: 'DEC', name: 'Decathlon', type: 'MULTI' },
  { re: /heptathlon|\bhep\b/i, code: 'HEP', name: 'Heptathlon', type: 'MULTI' },
  { re: /pentathlon|\bpent\b/i, code: 'PENT', name: 'Pentathlon', type: 'MULTI' }
];

function parseSmartMeetText(rawText, { seasonType = 'OUTDOOR', meetName = 'Live / Staged Meet', meetDate = '2026', rosterMap }) {
  const rawStr = String(rawText || '');
  const lines = rawStr
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Auto-detect Cross Country when pasted text or meet name contains XC markers or 6K/8K distances
  const hasExplicitXcSignal =
    seasonType === 'XC' ||
    /\b(?:xc|cross\s*country|6k|8k|6000\s*m|8000\s*m|1\.24\s*mi|3\.4\s*mi|4\s*mi|5\s*mi)\b/i.test(
      `${meetName}\n${lines.slice(0, 25).join('\n')}`
    );
  const effectiveSeasonType = hasExplicitXcSignal ? 'XC' : seasonType;

  const resolveSmartEventId = (evObj) => {
    if (!evObj) return '';
    if (evObj.xcOnly || /^XC_/.test(evObj.code)) return evObj.code;
    if (effectiveSeasonType === 'XC') {
      if (evObj.code === '3000M') return 'XC_3K';
      if (evObj.code === '5000M') return 'XC_5K';
      if (evObj.code === '6K') return 'XC_6K';
      if (evObj.code === '8K') return 'XC_8K';
      if (evObj.code === '10000M') return 'XC_10K';
      return `XC_${evObj.code}`;
    }
    const prefix = effectiveSeasonType === 'INDOOR' ? 'IN' : 'OUT';
    return `${prefix}_${evObj.code}`;
  };

  const resolveSmartEventName = (evObj) => {
    if (!evObj) return '';
    if (effectiveSeasonType === 'XC') {
      if (evObj.code === '3000M') return '3K';
      if (evObj.code === '5000M') return '5K';
      if (evObj.code === '10000M') return '10K';
    }
    return evObj.name;
  };

  // Helper for XC rows where both Avg Mile/KM Pace (e.g. 5:18.4) and Total Race Time (e.g. 26:21.5) appear
  const pickBestRaceTimeMark = (candidates, evType) => {
    const valid = candidates
      .map((tok) => ({ tok, parsed: parseMarkValue(tok, evType) }))
      .filter((x) => x.parsed !== null);
    if (valid.length === 0) return null;
    if (effectiveSeasonType === 'XC' && valid.length > 1) {
      // Total XC race time is always longer (higher sortValue) than per-mile/per-km pace
      valid.sort((a, b) => b.parsed.sortValue - a.parsed.sortValue);
    }
    return valid[0];
  };

  // Detect PrimeTime Timing (live.pttiming.com / Karmarush) multi-line copy-paste
  const isPtTiming = /PrimeTime Timing|Karmarush|Place\tAthlete\t(?:Result|Mark)/i.test(rawStr);

  let detectedMeetName = meetName;
  let detectedMeetDate = meetDate;
  if (!isPtTiming) {
    const topBanner = lines.slice(0, 6);
    const titleCandidate = topBanner.find(
      (l) =>
        /\b20\d{2}\b/.test(l) &&
        !/^(?:results|performance list|heat sheets|preliminaries|finals)$/i.test(l) &&
        !SMART_EVENT_PATTERNS.some((p) => p.re.test(l))
    );
    if (titleCandidate && (!meetName || meetName === 'Live / Staged Meet' || meetName === 'AthleticLIVE Meet')) {
      detectedMeetName = titleCandidate;
    }
    const dateCandidate = topBanner.find((l) => /^\d{1,2}\/\d{1,2}(?:-\d{1,2})?\/\d{2,4}$/.test(l));
    if (dateCandidate) detectedMeetDate = dateCandidate;
  }

  let currentGender = 'M';
  let currentEvent = null;
  let currentRound = 'Finals';
  let currentMultiParent = '';
  let inMeetProHeatBreakdown = false;
  const results = [];
  const seenMeetProKeys = new Set();

  function headerLinesPreview(arr) {
    return arr.slice(0, 10).join(' ');
  }

  if (isPtTiming) {
    const tableHeaderMatches = lines.filter((l) => /^Place\tAthlete\t(?:Result|Mark)/i.test(l));
    const isCompiledResults = tableHeaderMatches.length > 1 || /Compiled Results/i.test(headerLinesPreview(lines));

    if (!isCompiledResults) {
      const resultsIdx = lines.findIndex((l) => /^Place\tAthlete\t(?:Result|Mark)/i.test(l));
      const headerSlice = resultsIdx > 0 ? lines.slice(0, Math.min(resultsIdx, 14)) : lines.slice(0, 14);
      for (const hLine of headerSlice) {
        const evMatch = SMART_EVENT_PATTERNS.find((p) => p.re.test(hLine));
        if (evMatch) {
          currentEvent = evMatch;
          if (/\b(?:women|female)\b/i.test(hLine)) currentGender = 'W';
          else if (/\b(?:men|male)\b/i.test(hLine)) currentGender = 'M';
          currentRound = /semi/i.test(hLine) ? 'Semifinals' : /1st\s*round|prelim|trial/i.test(hLine) ? 'Prelims' : 'Finals';
          break;
        }
      }
      const roundHeaderLine = headerSlice.find((l) => /\|\s*(?:Final|Semi|1st Round|Prelim)/i.test(l));
      if (roundHeaderLine) {
        currentRound = /semi/i.test(roundHeaderLine)
          ? 'Semifinals'
          : /1st\s*round|prelim/i.test(roundHeaderLine)
          ? 'Prelims'
          : 'Finals';
      }
    }

    const firstTableIdx = lines.findIndex((l) => /^Place\tAthlete\t(?:Result|Mark)/i.test(l));
    const startIdx = isCompiledResults ? 0 : firstTableIdx >= 0 ? firstTableIdx + 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const line = lines[i];

      if (isCompiledResults && !/\bgettysburg\b/i.test(line) && !line.includes('\t') && line.length < 65) {
        const evMatch = SMART_EVENT_PATTERNS.find((p) => p.re.test(line));
        if (evMatch) {
          currentEvent = evMatch;
          if (/\b(?:women|female)\b/i.test(line)) currentGender = 'W';
          else if (/\b(?:men|male)\b/i.test(line)) currentGender = 'M';
          currentRound = /semi/i.test(line) ? 'Semifinals' : /1st\s*round|prelim|trial/i.test(line) ? 'Prelims' : 'Finals';
          continue;
        }
      }

      if (!/\bgettysburg\b/i.test(line)) continue;

      const prevLine = i > 0 ? lines[i - 1] : '';
      let place = '';
      let athleteName = '';
      let classYear = '';
      let rawMark = '';
      let wind = '';

      const prevCols = prevLine.split('\t').map((c) => c.trim());
      if (prevCols.length >= 2 && /^(?:[T=]?\d{1,3}[T=]?)$/i.test(prevCols[0])) {
        place = prevCols[0].replace(/=/g, '');
        athleteName = prevCols[1];
      } else if (prevCols[0] && /[a-zA-Z]{2,}/.test(prevCols[0]) && !/^\d/.test(prevCols[0])) {
        athleteName = prevCols[0];
      }

      const curCols = line.split('\t').map((c) => c.trim());
      const yrMatch = line.match(/\[(FR|SO|JR|SR)(?:-\d)?\]/i);
      if (yrMatch) classYear = yrMatch[1].toUpperCase();

      if (currentEvent) {
        const nextLine = i + 1 < lines.length ? lines[i + 1] : '';
        const markCandidates = [
          ...curCols.filter((c) => !/gettysburg/i.test(c)),
          nextLine.split('\t')[0]?.trim() || ''
        ];
        const picked = pickBestRaceTimeMark(markCandidates, currentEvent.type);
        if (picked) rawMark = picked.tok;

        const windMatch = `${line} ${nextLine}`.match(/\(?([+-]?\d\.\d)\)?/);
        if (windMatch && windMatch[1] !== rawMark) wind = windMatch[1];

        const parsedMark = picked ? picked.parsed : parseMarkValue(rawMark, currentEvent.type);
        if (parsedMark) {
          const finalName = currentEvent.isRelay ? athleteName || 'Gettysburg Relay' : athleteName;
          let ptRelayRunners = '';
          if (currentEvent.isRelay) {
            const legLines = [];
            for (let k = 1; k <= 3 && i + k < lines.length; k++) {
              const cand = lines[i + k];
              if (/^\d+\t|gettysburg/i.test(cand)) break;
              if (/,/.test(cand) && cand.length < 120) legLines.push(cand);
            }
            ptRelayRunners = legLines.join(', ');
          }
          if (finalName) {
            const matchedRoster = rosterMap?.get(normalizeNameKey(finalName));
            const resolvedGender =
              effectiveSeasonType === 'XC' && matchedRoster?.gender
                ? matchedRoster.gender
                : currentGender;
            const effectiveEvForRow =
              effectiveSeasonType === 'XC' && !explicitHeaderEvent
                ? SMART_EVENT_PATTERNS.find((p) => p.code === (resolvedGender === 'W' ? '6K' : '8K')) ||
                  currentEvent
                : currentEvent;
            const eventId = resolveSmartEventId(effectiveEvForRow);
            const eventLabel = resolveSmartEventName(effectiveEvForRow);
            const isWindAided = wind !== '' && parseFloat(wind) > 2.0;
            const athleteId =
              matchedRoster?.athleteId || `STAGE_${normalizeNameKey(finalName).replace(/\s+/g, '_')}`;

            results.push({
              id: `${athleteId}|${meetDate}|${eventId}|${currentRound}|${parsedMark.markDisplay}|${i}`.replace(
                /[\/\\#?[\]]/g,
                '_'
              ),
              athleteId,
              name: matchedRoster?.name || finalName,
              relayRunners: ptRelayRunners,
              classYear: classYear || matchedRoster?.classYear || '',
              gender: resolvedGender,
              seasonType: effectiveSeasonType,
              seasonLabel: `${CURRENT_SEASON_YEAR} ${
                effectiveSeasonType === 'INDOOR'
                  ? 'Indoor'
                  : effectiveSeasonType === 'XC'
                  ? 'Cross Country'
                  : 'Outdoor'
              }`,
              eventId,
              eventName: eventLabel,
              eventType: effectiveEvForRow.type,
              markDisplay: parsedMark.markDisplay,
              secondaryDisplay: parsedMark.secondaryDisplay,
              sortValue: parsedMark.sortValue,
              wind,
              isWindAided,
              round: effectiveSeasonType === 'XC' ? '' : currentRound,
              roundLabel: effectiveSeasonType === 'XC' ? '' : currentRound,
              multiParent: '',
              isMultiSubEvent: false,
              parentMultiEvent: '',
              meetName,
              meetDate,
              place,
              isActive: true
            });
          }
        }
      }
    }
    return results;
  }

  let explicitHeaderEvent = false;

  // If effectiveSeasonType is XC and no explicit distance header appeared yet, default to 8K (Men) / 6K (Women)
  if (effectiveSeasonType === 'XC') {
    const firstHeaderEv = lines
      .slice(0, 15)
      .filter((l) => !/\bgettysburg\b/i.test(l))
      .map((l) => ({ line: l, ev: SMART_EVENT_PATTERNS.find((p) => p.re.test(l)) }))
      .find((x) => x.ev);
    if (firstHeaderEv) {
      currentEvent = firstHeaderEv.ev;
      explicitHeaderEvent = true;
      if (/\b(?:women|female)\b/i.test(firstHeaderEv.line)) currentGender = 'W';
      else if (/\b(?:men|male)\b/i.test(firstHeaderEv.line)) currentGender = 'M';
    } else {
      const topStr = lines.slice(0, 12).join(' ');
      if (/\b(?:women|female)\b/i.test(topStr)) {
        currentGender = 'W';
        currentEvent = SMART_EVENT_PATTERNS.find((p) => p.code === '6K') || null;
      } else {
        currentGender = 'M';
        currentEvent = SMART_EVENT_PATTERNS.find((p) => p.code === '8K') || null;
      }
    }
    currentRound = '';
  }

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (/^(?:Preliminaries|Prelims)$/i.test(line)) {
      currentRound = 'Prelims';
      inMeetProHeatBreakdown = false;
      continue;
    }
    if (/^(?:Semifinals|Semis)$/i.test(line)) {
      currentRound = 'Semifinals';
      inMeetProHeatBreakdown = false;
      continue;
    }
    if (/^Finals$/i.test(line)) {
      currentRound = 'Finals';
      inMeetProHeatBreakdown = false;
      continue;
    }

    if (/^(?:Prelims|Semifinals|Finals)\s+(?:Heat|Section):\s*\d+/i.test(line)) {
      inMeetProHeatBreakdown = true;
      continue;
    }

    const multiHeaderMatch = line.match(/^(Decathlon|Heptathlon|Pentathlon):\s*#\d+\s+(.+)$/i);
    if (multiHeaderMatch) {
      const multiKind = multiHeaderMatch[1].toLowerCase();
      const subTitle = multiHeaderMatch[2].replace(/\b(?:decathlon|heptathlon|pentathlon)\b/gi, '').trim();
      const subEvMatch = SMART_EVENT_PATTERNS.find((p) => p.re.test(subTitle));
      if (subEvMatch) {
        currentEvent = subEvMatch;
        currentMultiParent =
          multiKind === 'decathlon' ? 'OUT_DEC' : multiKind === 'heptathlon' ? 'OUT_HEP' : 'IN_PENT';
        if (/\b(?:women|female)\b/i.test(subTitle)) currentGender = 'W';
        else if (/\b(?:men|male)\b/i.test(subTitle)) currentGender = 'M';
        currentRound = 'Finals';
        continue;
      }
    }

    const evMatch = SMART_EVENT_PATTERNS.find((p) => p.re.test(line));
    const looksLikeHeader =
      evMatch &&
      !/\bgettysburg\b/i.test(line) &&
      !/^\d+\)/.test(line) &&
      (line.length < 75 ||
        /\b(?:men|women|varsity|championship|open|prelim|semi|final|event|heptathlon|decathlon|pentathlon|cross\s*country|xc)\b/i.test(
          line
        ));

    if (looksLikeHeader) {
      currentEvent = evMatch;
      explicitHeaderEvent = true;
      currentMultiParent = '';
      inMeetProHeatBreakdown = false;
      if (/\b(?:women|female)\b/i.test(line)) currentGender = 'W';
      else if (/\b(?:men|male)\b/i.test(line)) currentGender = 'M';
      currentRound =
        effectiveSeasonType === 'XC'
          ? ''
          : /semi/i.test(line)
          ? 'Semifinals'
          : /prelim|trial/i.test(line) && !/final/i.test(line)
          ? 'Prelims'
          : 'Finals';
      continue;
    }

    // Also detect standalone gender headers in XC results (e.g., "Women's Results" / "Men's Individual Results")
    if (
      effectiveSeasonType === 'XC' &&
      !/\bgettysburg\b/i.test(line) &&
      line.length < 55 &&
      /\b(?:women|men)(?:'s)?\b/i.test(line) &&
      !/\d{1,2}:\d{2}/.test(line)
    ) {
      if (/\bwomen\b/i.test(line)) {
        currentGender = 'W';
        if (!currentEvent || currentEvent.code === '8K') {
          currentEvent = SMART_EVENT_PATTERNS.find((p) => p.code === '6K') || currentEvent;
        }
      } else if (/\bmen\b/i.test(line)) {
        currentGender = 'M';
        if (!currentEvent || currentEvent.code === '6K') {
          currentEvent = SMART_EVENT_PATTERNS.find((p) => p.code === '8K') || currentEvent;
        }
      }
      continue;
    }

    if (!currentEvent || inMeetProHeatBreakdown) continue;

    if (/^\d+\)/.test(line) || /^(?:FOUL|PASS|X|O|XO|XXO|XXX|\d+\.\d{2}m?\()/i.test(line)) {
      continue;
    }

    const cols = line.includes('\t') ? line.split('\t').map((c) => c.trim()) : null;
    let place = '';
    let athleteName = '';
    let relayRunners = '';
    let classYear = '';
    let rawMark = '';
    let wind = '';

    if (cols && cols.length >= 3) {
      const hasTeamCol = cols.some((c) => /gettysburg/i.test(c));
      if (!hasTeamCol && cols.length >= 4) continue;
      place = /^\d+/.test(cols[0]) ? cols[0] : '';
      const nameCandidate = cols.find(
        (c, ci) =>
          ci <= 3 &&
          /[a-zA-Z]{2,}/.test(c) &&
          !/gettysburg/i.test(c) &&
          !/^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(c) &&
          !/^\d+$/.test(c)
      );
      athleteName = nameCandidate || '';
      const yrCol = cols.find((c) => /^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(c));
      classYear = yrCol || '';
      const markCandidates = cols.filter(
        (c) => c !== place && c !== athleteName && !/gettysburg/i.test(c)
      );
      const picked = pickBestRaceTimeMark(markCandidates, currentEvent.type);
      rawMark = picked ? picked.tok : '';
      const windCol = cols.find((c) => /^[+-]?\d\.\d$/.test(c) && c !== rawMark);
      wind = windCol || '';
    } else {
      if (!/\bgettysburg\b/i.test(line)) continue;

      const placeMatch = line.match(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i);
      if (placeMatch) place = placeMatch[1];

      if (currentEvent.isRelay) {
        const squadMatch = line.match(/Gettysburg\s+'([A-Z])'/i);
        athleteName = squadMatch ? `Gettysburg '${squadMatch[1].toUpperCase()}'` : 'Gettysburg Relay';
        const afterTeam = line.split(/Gettysburg(?:\s+'[A-Z]')?/i)[1] || '';
        const markMatch = afterTeam.match(/(J?\d{1,2}:\d{2}\.\d{1,2}|J?\d{1,3}\.\d{2})/);
        if (!markMatch) continue;
        rawMark = markMatch[1];

        const legs = [];
        for (let offset = 1; offset <= 2 && idx + offset < lines.length; offset++) {
          const nextL = lines[idx + offset];
          if (!/^\d+\)/.test(nextL)) break;
          const parts = nextL.split(/\s*\d+\)\s*/).filter(Boolean);
          parts.forEach((part) => {
            const cleanedLeg = part
              .replace(/\b(?:FR|SO|JR|SR)(?:-\d)?\b/gi, '')
              .replace(/\s+/g, ' ')
              .trim();
            if (cleanedLeg.includes(',')) {
              const [last, first] = cleanedLeg.split(',').map((s) => s.trim());
              legs.push(first && last ? `${first[0]}. ${last}` : cleanedLeg);
            } else if (cleanedLeg) {
              legs.push(cleanedLeg);
            }
          });
        }
        relayRunners = legs.join(', ');
      } else {
        const parts = line.split(/\bGettysburg(?:\s+College)?\b/i);
        const beforeTeam = (parts[0] || '').replace(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i, '').trim();
        const afterTeam = (parts[1] || '').trim();

        const yrMatch = beforeTeam.match(/\b((?:FR|SO|JR|SR)(?:-\d)?)\b/i);
        if (yrMatch) classYear = yrMatch[1].toUpperCase();

        // Strip trailing bib/team-score numbers between athlete name and Gettysburg in XC lines
        athleteName = beforeTeam
          .replace(/\b(?:FR|SO|JR|SR)(?:-\d)?\b/gi, ' ')
          .replace(/\b\d+\b/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const afterTokens = afterTeam.split(/\s+/).filter(Boolean);
        const picked = pickBestRaceTimeMark(afterTokens, currentEvent.type);
        if (!picked) continue;
        rawMark = picked.tok;

        const markIdx = afterTokens.indexOf(rawMark);
        const nextTok = markIdx >= 0 ? afterTokens[markIdx + 1] || '' : '';
        const windClean = nextTok.replace(/[()]/g, '');
        if (/^[+-]?\d\.\d$/.test(windClean)) {
          wind = windClean;
        }
      }
    }

    if (athleteName.includes(',')) {
      const [last, first] = athleteName.split(',').map((s) => s.trim());
      if (first && last) athleteName = `${first} ${last}`;
    }

    const parsedMark = parseMarkValue(rawMark, currentEvent.type);
    if (!parsedMark) continue;

    const finalName = currentEvent.isRelay ? athleteName || 'Gettysburg Relay' : athleteName;
    if (!finalName) continue;

    const matchedRoster = rosterMap?.get(normalizeNameKey(finalName));
    const resolvedGender =
      effectiveSeasonType === 'XC' && matchedRoster?.gender
        ? matchedRoster.gender
        : currentGender;
    const effectiveEvForRow =
      effectiveSeasonType === 'XC' && !explicitHeaderEvent
        ? SMART_EVENT_PATTERNS.find((p) => p.code === (resolvedGender === 'W' ? '6K' : '8K')) ||
          currentEvent
        : currentEvent;
    const eventId = resolveSmartEventId(effectiveEvForRow);
    const eventLabel = resolveSmartEventName(effectiveEvForRow);

    const isWindAided = wind !== '' && parseFloat(wind) > 2.0;
    const athleteId =
      matchedRoster?.athleteId || `STAGE_${normalizeNameKey(finalName).replace(/\s+/g, '_')}`;
    const isMultiSubEvent = Boolean(currentMultiParent);
    const shortMulti = currentMultiParent.replace(/^(?:IN|OUT)_/, '');
    const meetProDedupKey = `${athleteId}|${eventId}|${currentRound}|${parsedMark.markDisplay}`;
    if (seenMeetProKeys.has(meetProDedupKey)) continue;
    seenMeetProKeys.add(meetProDedupKey);

    results.push({
      id: `${athleteId}|${detectedMeetDate}|${eventId}|${currentRound}|${parsedMark.markDisplay}|${idx}`.replace(
        /[\/\\#?[\]]/g,
        '_'
      ),
      athleteId,
      name: matchedRoster?.name || finalName,
      relayRunners,
      classYear: classYear || matchedRoster?.classYear || '',
      gender: resolvedGender,
      seasonType: effectiveSeasonType,
      seasonLabel: `${CURRENT_SEASON_YEAR} ${
        effectiveSeasonType === 'INDOOR'
          ? 'Indoor'
          : effectiveSeasonType === 'XC'
          ? 'Cross Country'
          : 'Outdoor'
      }`,
      eventId,
      eventName: shortMulti ? `${eventLabel} (${shortMulti})` : eventLabel,
      eventType: effectiveEvForRow.type,
      markDisplay: parsedMark.markDisplay,
      secondaryDisplay: parsedMark.secondaryDisplay,
      sortValue: parsedMark.sortValue,
      wind,
      isWindAided,
      round: effectiveSeasonType === 'XC' ? '' : currentRound,
      roundLabel: effectiveSeasonType === 'XC' ? '' : currentRound,
      multiParent: shortMulti,
      isMultiSubEvent,
      parentMultiEvent: currentMultiParent,
      meetName: detectedMeetName,
      meetDate: detectedMeetDate,
      place,
      isActive: true
    });
  }

  return results;
}

// Evaluate live or staged marks against historical database for SR / FR / Top-10 / PR / SB / CC badges
function evaluateMarksAgainstHistory(
  incomingMarks,
  historicalPerformances,
  eventsCatalog,
  compMetadataMap = {}
) {
  if (!Array.isArray(incomingMarks) || incomingMarks.length === 0) return [];

  const eventMetaMap = new Map();
  eventsCatalog.forEach((ev) => eventMetaMap.set(`${ev.gender}|${ev.eventId}`, ev));

  const resolveMarkLocation = (rec) => {
    const directLoc = String(rec.location || '').trim();
    if (directLoc) return directLoc;
    const compKey = `${String(rec.meetName || '').trim()}|${String(rec.meetDate || '').trim()}|${String(
      rec.seasonType || 'OUTDOOR'
    ).trim()}`;
    return String(compMetadataMap[compKey]?.location || '').trim();
  };

  const marksByGenderEvent = new Map();
  const marksByCourseGenderEvent = new Map();
  const marksByAthleteEvent = new Map();

  const registerPoolMark = (p, includeInAthleteHistory) => {
    const val = Number(p.sortValue);
    if (!Number.isFinite(val) || val <= 0) return;

    const evKey = `${p.gender}|${p.eventId}`;
    if (!marksByGenderEvent.has(evKey)) marksByGenderEvent.set(evKey, []);
    marksByGenderEvent.get(evKey).push(p);

    const loc = resolveMarkLocation(p).toLowerCase();
    if (loc) {
      const courseEvKey = `${loc}|${p.gender}|${p.eventId}`;
      if (!marksByCourseGenderEvent.has(courseEvKey)) marksByCourseGenderEvent.set(courseEvKey, []);
      marksByCourseGenderEvent.get(courseEvKey).push(p);
    }

    if (includeInAthleteHistory) {
      if (p.athleteId) {
        const athIdKey = `${p.athleteId}|${p.eventId}`;
        if (!marksByAthleteEvent.has(athIdKey)) marksByAthleteEvent.set(athIdKey, []);
        marksByAthleteEvent.get(athIdKey).push(p);
      }
      const normName = normalizeNameKey(p.name);
      if (normName) {
        const athNameKey = `NAME:${normName}|${p.eventId}`;
        if (!marksByAthleteEvent.has(athNameKey)) marksByAthleteEvent.set(athNameKey, []);
        marksByAthleteEvent.get(athNameKey).push(p);
      }
    }
  };

  for (let i = 0; i < historicalPerformances.length; i++) {
    registerPoolMark(historicalPerformances[i], true);
  }
  // Include incoming batch marks in event-level pool so multiple athletes in the same meet are ranked accurately against each other
  for (let i = 0; i < incomingMarks.length; i++) {
    registerPoolMark(incomingMarks[i], false);
  }

  return incomingMarks.map((m) => {
    const isXC =
      m.seasonType === 'XC' || /^(?:XC_|(?:IN|OUT)_(?:6K|8K)$)/i.test(String(m.eventId || ''));
    const meta = eventMetaMap.get(`${m.gender}|${m.eventId}`);
    const isDesc =
      meta?.type === 'FIELD' ||
      meta?.type === 'MULTI' ||
      m.eventType === 'FIELD' ||
      m.eventType === 'MULTI';
    const isBetter = (a, b) => (isDesc ? a > b : a < b);

    const eventPool = marksByGenderEvent.get(`${m.gender}|${m.eventId}`) || [];
    const officialEventMarks = eventPool.filter((p) => !p.isWindAided);

    const bestByAthlete = new Map();
    for (let i = 0; i < officialEventMarks.length; i++) {
      const p = officialEventMarks[i];
      const key = p.athleteId || p.name;
      const prev = bestByAthlete.get(key);
      if (!prev || isBetter(p.sortValue, prev.sortValue)) {
        bestByAthlete.set(key, p);
      }
    }

    const topPerformers = Array.from(bestByAthlete.values()).sort((a, b) =>
      isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue
    );

    let allTimeRank = null;
    let isSchoolRecord = false;
    let isFreshmanRecord = false;
    let courseRank = null;
    const markLoc = resolveMarkLocation(m);

    if (isXC && markLoc) {
      const coursePool = marksByCourseGenderEvent.get(`${markLoc.toLowerCase()}|${m.gender}|${m.eventId}`) || [];
      const bestOnCourseByAth = new Map();
      for (let i = 0; i < coursePool.length; i++) {
        const p = coursePool[i];
        const key = p.athleteId || normalizeNameKey(p.name) || p.name;
        const prev = bestOnCourseByAth.get(key);
        if (!prev || isBetter(p.sortValue, prev.sortValue)) {
          bestOnCourseByAth.set(key, p);
        }
      }
      const courseTopPerformers = Array.from(bestOnCourseByAth.values()).sort((a, b) =>
        a.sortValue - b.sortValue
      );
      const existingCourseBest =
        bestOnCourseByAth.get(m.athleteId) ||
        courseTopPerformers.find((p) => normalizeNameKey(p.name) === normalizeNameKey(m.name)) ||
        null;
      const improvesCourseBest =
        !existingCourseBest ||
        Number(existingCourseBest.sortValue) === Number(m.sortValue) ||
        isBetter(m.sortValue, existingCourseBest.sortValue);

      if (improvesCourseBest) {
        const betterOnCourse = courseTopPerformers.filter(
          (p) =>
            (p.athleteId || p.name) !== (m.athleteId || m.name) &&
            normalizeNameKey(p.name) !== normalizeNameKey(m.name) &&
            isBetter(p.sortValue, m.sortValue)
        ).length;
        if (betterOnCourse < 20) {
          courseRank = betterOnCourse + 1;
        }
      }
    }

    if (!isXC) {
      const existingAthleteBest =
        bestByAthlete.get(m.athleteId) ||
        topPerformers.find((p) => normalizeNameKey(p.name) === normalizeNameKey(m.name)) ||
        null;
      const improvesOwnBest =
        !existingAthleteBest ||
        Number(existingAthleteBest.sortValue) === Number(m.sortValue) ||
        isBetter(m.sortValue, existingAthleteBest.sortValue);

      if (!m.isWindAided && improvesOwnBest) {
        const betterCount = topPerformers.filter(
          (p) =>
            (p.athleteId || p.name) !== (m.athleteId || m.name) &&
            normalizeNameKey(p.name) !== normalizeNameKey(m.name) &&
            isBetter(p.sortValue, m.sortValue)
        ).length;
        const tenthMarkVal = topPerformers[9]?.sortValue;
        const tiedForTenth =
          tenthMarkVal !== undefined && Number(m.sortValue) === Number(tenthMarkVal);
        if (betterCount < 10 || tiedForTenth) allTimeRank = betterCount + 1;
        if (allTimeRank === 1) isSchoolRecord = true;
      }

      if (!m.isWindAided && /^FR/i.test(String(m.classYear || ''))) {
        let bestFr = null;
        for (let i = 0; i < officialEventMarks.length; i++) {
          const p = officialEventMarks[i];
          if (/^FR/i.test(String(p.classYear || ''))) {
            if (!bestFr || isBetter(p.sortValue, bestFr.sortValue)) bestFr = p;
          }
        }
        if (
          !bestFr ||
          Number(bestFr.sortValue) === Number(m.sortValue) ||
          isBetter(m.sortValue, bestFr.sortValue)
        ) {
          isFreshmanRecord = true;
        }
      }
    }

    const athPoolById = m.athleteId ? marksByAthleteEvent.get(`${m.athleteId}|${m.eventId}`) || [] : [];
    const normMName = normalizeNameKey(m.name);
    const athPoolByName = normMName ? marksByAthleteEvent.get(`NAME:${normMName}|${m.eventId}`) || [] : [];
    const mergedAthMap = new Map();
    athPoolById.forEach((p) => mergedAthMap.set(p.id || `${p.meetDate}|${p.markDisplay}`, p));
    athPoolByName.forEach((p) => mergedAthMap.set(p.id || `${p.meetDate}|${p.markDisplay}`, p));
    const athleteOfficialMarks = Array.from(mergedAthMap.values()).filter((p) => !p.isWindAided);

    let careerBest = null;
    let seasonBest = null;
    for (let i = 0; i < athleteOfficialMarks.length; i++) {
      const p = athleteOfficialMarks[i];
      if (!careerBest || isBetter(p.sortValue, careerBest.sortValue)) {
        careerBest = p;
      }
      if (String(p.seasonLabel || p.meetDate || '').includes(CURRENT_SEASON_YEAR)) {
        if (!seasonBest || isBetter(p.sortValue, seasonBest.sortValue)) {
          seasonBest = p;
        }
      }
    }

    const isCareerPR = Boolean(careerBest && isBetter(m.sortValue, careerBest.sortValue));
    const isSeasonBest =
      !isCareerPR && Boolean(seasonBest && isBetter(m.sortValue, seasonBest.sortValue));

    let meetsCC = false;
    if (meta?.ccStandard && !m.isWindAided) {
      meetsCC = isDesc ? m.sortValue >= meta.ccStandard : m.sortValue <= meta.ccStandard;
    }

    return {
      ...m,
      location: markLoc,
      isSchoolRecord,
      isFreshmanRecord,
      allTimeRank,
      courseRank,
      courseName: markLoc,
      isCareerPR,
      isSeasonBest,
      meetsCC,
      previousBest: careerBest ? careerBest.markDisplay : null
    };
  });
}

// Official World Athletics / NCAA Combined-Event Scoring Tables (Fallback when cp is omitted)
const MULTI_SCORING_PARAMS = {
  M: {
    OUT_100M: { type: 'T', a: 25.4347, b: 18.0, c: 1.81 },
    OUT_LJ: { type: 'F_CM', a: 0.14354, b: 220.0, c: 1.4 },
    OUT_SP: { type: 'F_M', a: 51.39, b: 1.5, c: 1.05 },
    OUT_HJ: { type: 'F_CM', a: 0.8465, b: 75.0, c: 1.42 },
    OUT_400M: { type: 'T', a: 1.53775, b: 82.0, c: 1.81 },
    OUT_110H: { type: 'T', a: 5.74352, b: 28.5, c: 1.92 },
    OUT_DT: { type: 'F_M', a: 12.91, b: 4.0, c: 1.1 },
    OUT_PV: { type: 'F_CM', a: 0.2797, b: 100.0, c: 1.35 },
    OUT_JT: { type: 'F_M', a: 10.14, b: 7.0, c: 1.08 },
    OUT_1500M: { type: 'T', a: 0.03768, b: 480.0, c: 1.85 },
    IN_60M: { type: 'T', a: 58.015, b: 11.5, c: 1.81 },
    IN_LJ: { type: 'F_CM', a: 0.14354, b: 220.0, c: 1.4 },
    IN_SP: { type: 'F_M', a: 51.39, b: 1.5, c: 1.05 },
    IN_HJ: { type: 'F_CM', a: 0.8465, b: 75.0, c: 1.42 },
    IN_60H: { type: 'T', a: 20.5173, b: 15.5, c: 1.92 },
    IN_PV: { type: 'F_CM', a: 0.2797, b: 100.0, c: 1.35 },
    IN_1000M: { type: 'T', a: 0.08713, b: 305.5, c: 1.85 }
  },
  W: {
    OUT_100H: { type: 'T', a: 9.23076, b: 26.7, c: 1.835 },
    OUT_HJ: { type: 'F_CM', a: 1.84523, b: 75.0, c: 1.348 },
    OUT_SP: { type: 'F_M', a: 56.0211, b: 1.5, c: 1.05 },
    OUT_200M: { type: 'T', a: 4.99087, b: 42.5, c: 1.81 },
    OUT_LJ: { type: 'F_CM', a: 0.188807, b: 210.0, c: 1.41 },
    OUT_JT: { type: 'F_M', a: 15.9803, b: 3.8, c: 1.04 },
    OUT_800M: { type: 'T', a: 0.11193, b: 254.0, c: 1.88 },
    IN_60H: { type: 'T', a: 20.0479, b: 17.0, c: 1.835 },
    IN_HJ: { type: 'F_CM', a: 1.84523, b: 75.0, c: 1.348 },
    IN_SP: { type: 'F_M', a: 56.0211, b: 1.5, c: 1.05 },
    IN_LJ: { type: 'F_CM', a: 0.188807, b: 210.0, c: 1.41 },
    IN_800M: { type: 'T', a: 0.11193, b: 254.0, c: 1.88 }
  }
};

function computeMultiSubEventPoints(mark) {
  if (Number.isFinite(Number(mark.multiPoints)) && Number(mark.multiPoints) > 0) {
    return Math.round(Number(mark.multiPoints));
  }
  const spec = MULTI_SCORING_PARAMS[mark.gender]?.[mark.eventId];
  const val = Number(mark.sortValue);
  if (!spec || !Number.isFinite(val) || val <= 0) return 0;
  let diff = 0;
  if (spec.type === 'T') diff = spec.b - val;
  else if (spec.type === 'F_CM') diff = val * 100 - spec.b;
  else diff = val - spec.b;
  if (diff <= 0) return 0;
  return Math.floor(spec.a * Math.pow(diff, spec.c));
}

function computeRecordBook({
  performances,
  eventMeta,
  scope = 'PERFORMERS',
  windLegalOnly = false,
  currentSeasonOnly = false,
  currentYear = CURRENT_SEASON_YEAR,
  limit = 10
}) {
  if (!eventMeta) return { rows: [], schoolRecord: null, freshmanRecord: null, ccQualifiersCount: 0 };

  const isDesc = eventMeta.type === 'FIELD' || eventMeta.type === 'MULTI';

  const pool = performances
    .filter((p) => {
      if (p.gender !== eventMeta.gender || p.eventId !== eventMeta.eventId) return false;
      if (windLegalOnly && p.isWindAided) return false;
      if (currentSeasonOnly && !String(p.seasonLabel || p.meetDate || '').includes(currentYear))
        return false;
      return Number.isFinite(Number(p.sortValue)) && Number(p.sortValue) > 0;
    })
    .sort((a, b) => (isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue));

  const officialPool = performances
    .filter(
      (p) =>
        p.gender === eventMeta.gender &&
        p.eventId === eventMeta.eventId &&
        !p.isWindAided &&
        Number.isFinite(Number(p.sortValue)) &&
        Number(p.sortValue) > 0
    )
    .sort((a, b) => (isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue));

  const schoolRecord = officialPool[0] || null;
  const freshmanRecord = officialPool.find((p) => /^FR/i.test(String(p.classYear || ''))) || null;

  let rankedSource = pool;
  if (eventMeta.isRelay) {
    // Group identical relay marks so individual TFRRS leg rows + combined squad rows collapse into 1 relay entry
    const byRelayMark = new Map();
    for (const row of pool) {
      const markKey = `${Number(row.sortValue).toFixed(3)}|${row.round || 'FINAL'}`;
      if (!byRelayMark.has(markKey)) byRelayMark.set(markKey, []);
      byRelayMark.get(markKey).push(row);
    }

    const consolidatedRelays = [];
    byRelayMark.forEach((group) => {
      // Prefer a combined squad row (e.g., "Tyler Trout, Gianluca Leblanc, ...") if one exists
      const combinedRow =
        group.find((r) => String(r.name || '').includes(',')) ||
        group.find((r) => /^HIST_|^STAGE_|^TFRRS_RELAY/i.test(String(r.athleteId || '')));

      if (combinedRow) {
        // Also collect any runner names from individual rows if combinedRow only says "Gettysburg Relay"
        const indivNames = Array.from(
          new Set(
            group
              .filter((r) => !String(r.name || '').includes(',') && !/^Gettysburg/i.test(r.name))
              .map((r) => r.name)
          )
        );
        const resolvedName =
          /^Gettysburg/i.test(combinedRow.name) && indivNames.length > 0
            ? indivNames.join(', ')
            : combinedRow.name;
        const anyActive = group.some((r) => r.isActive);
        consolidatedRelays.push({
          ...combinedRow,
          name: resolvedName,
          isActive: anyActive
        });
      } else {
        // Only individual TFRRS leg rows exist: merge all unique runner names onto the first row
        const uniqueRunners = Array.from(new Set(group.map((r) => r.name).filter(Boolean)));
        const anyActive = group.some((r) => r.isActive);
        consolidatedRelays.push({
          ...group[0],
          name: uniqueRunners.join(', '),
          isActive: anyActive
        });
      }
    });

    consolidatedRelays.sort((a, b) => a.sortValue - b.sortValue);

    if (scope === 'PERFORMERS') {
      const seenQuartets = new Set();
      rankedSource = [];
      for (const row of consolidatedRelays) {
        const quartetKey = String(row.name || '')
          .split(',')
          .map((s) => normalizeNameKey(s))
          .filter(Boolean)
          .sort()
          .join('|');
        const dedupId = quartetKey || row.athleteId || row.name;
        if (!seenQuartets.has(dedupId)) {
          seenQuartets.add(dedupId);
          rankedSource.push(row);
        }
      }
    } else {
      rankedSource = consolidatedRelays;
    }
  } else if (scope === 'PERFORMERS') {
    const seenAthletes = new Set();
    rankedSource = [];
    for (const row of pool) {
      const key = row.athleteId || row.name;
      if (!seenAthletes.has(key)) {
        seenAthletes.add(key);
        rankedSource.push(row);
      }
    }
  }

  // Include anyone tied at the cutoff rank (e.g., multiple athletes tied at #10)
  const cutoffValue = rankedSource[limit - 1]?.sortValue;
  const sliced =
    cutoffValue === undefined
      ? rankedSource
      : rankedSource.filter((r, idx) => idx < limit || Number(r.sortValue) === Number(cutoffValue));

  const rows = sliced.map((row) => {
    const firstSameIdx = sliced.findIndex((r) => Number(r.sortValue) === Number(row.sortValue));
    const hasTie = sliced.filter((r) => Number(r.sortValue) === Number(row.sortValue)).length > 1;
    const rankNum = firstSameIdx + 1;

    let meetsCC = false;
    let ccDeltaLabel = null;
    if (eventMeta.ccStandard) {
      meetsCC = isDesc ? row.sortValue >= eventMeta.ccStandard : row.sortValue <= eventMeta.ccStandard;
    }

    let srDeltaLabel = null;
    if (schoolRecord && Number.isFinite(Number(schoolRecord.sortValue))) {
      const diffFromSr = Number((row.sortValue - schoolRecord.sortValue).toFixed(2));
      if (rankNum === 1 && diffFromSr === 0 && !row.isWindAided) {
        srDeltaLabel = 'SR';
      } else if (eventMeta.type === 'MULTI') {
        const ptsDiff = Math.round(row.sortValue - schoolRecord.sortValue);
        srDeltaLabel = `${ptsDiff > 0 ? '+' : ''}${ptsDiff} pts`;
      } else if (isDesc) {
        srDeltaLabel = `${diffFromSr > 0 ? '+' : ''}${diffFromSr.toFixed(2)}m`;
      } else {
        srDeltaLabel = `${diffFromSr > 0 ? '+' : ''}${diffFromSr.toFixed(2)}s`;
      }
    }

    return {
      ...row,
      rankNum,
      rankLabel: String(rankNum),
      isTie: hasTie,
      isCurrentSeason: String(row.seasonLabel || row.meetDate || '').includes(currentYear),
      meetsCC,
      ccDeltaLabel,
      srDeltaLabel
    };
  });

  const ccQualifiersCount = eventMeta.ccStandard
    ? rankedSource.filter((r) =>
        isDesc ? r.sortValue >= eventMeta.ccStandard : r.sortValue <= eventMeta.ccStandard
      ).length
    : 0;

  return { rows, schoolRecord, freshmanRecord, ccQualifiersCount };
}

function toggleSortConfig(prev, key) {
  if (prev.key === key) {
    return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
  }
  return { key, dir: 'asc' };
}

function SortableHeader({ label, sortKey, sortConfig, onToggle, className = '' }) {
  const active = sortConfig.key === sortKey;
  return (
    <th className={`px-4 py-2.5 select-none ${className}`}>
      <button
        type="button"
        onClick={() => onToggle(sortKey)}
        className={`inline-flex items-center gap-1 uppercase transition hover:text-[#002F6C] ${
          active ? 'font-extrabold text-[#002F6C]' : ''
        }`}
      >
        <span>{label}</span>
        {active ? (
          sortConfig.dir === 'asc' ? (
            <ArrowUp className="h-3 w-3 text-[#E87722]" />
          ) : (
            <ArrowDown className="h-3 w-3 text-[#E87722]" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  );
}

// ============================================================================
// 3. MAIN COMMAND CENTER COMPONENT (4-PILLAR ARCHITECTURE)
// ============================================================================
export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [activeSection, setActiveSection] = useState('home'); // 'home' | 'history' | 'records' | 'inmeet' | 'postmeet'
  const [performances, setPerformances] = useState([]);
  const [rosterOverrides, setRosterOverrides] = useState({});
  const [eventsCatalog, setEventsCatalog] = useState(INITIAL_EVENTS_CATALOG);
  const [nameAliases, setNameAliases] = useState({});
  const [eventAliases, setEventAliases] = useState({});
  const [newNameAliasSource, setNewNameAliasSource] = useState('');
  const [newNameAliasTargetId, setNewNameAliasTargetId] = useState('');
  const [newEventAliasSource, setNewEventAliasSource] = useState('');
  const [newEventAliasGender, setNewEventAliasGender] = useState('M');
  const [newEventAliasTargetId, setNewEventAliasTargetId] = useState('OUT_100M');
  const [aliasStatusMsg, setAliasStatusMsg] = useState('');
  const [applyingAliasesToDb, setApplyingAliasesToDb] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isFallbackMode, setIsFallbackMode] = useState(false);

  // Cloud Sync Status Indicator State ('syncing' | 'synced' | 'error' | 'seed')
  const [cloudStatus, setCloudStatus] = useState('syncing');
  const [cloudSourceDetail, setCloudSourceDetail] = useState('Connecting to xctf-records...');

  // Section 1: Master Data State
  const [historyTab, setHistoryTab] = useState('import'); // 'import' | 'roster' | 'competitions' | 'events' | 'committed'
  const [importMode, setImportMode] = useState('sheets'); // 'sheets' | 'pretfrrs' | 'ai_single_meet'
  const [nonTradOnlyImport, setNonTradOnlyImport] = useState(false);
  const [sheetsPasteText, setSheetsPasteText] = useState('');
  const [preTfrrsGender, setPreTfrrsGender] = useState('M');
  const [preTfrrsSeason, setPreTfrrsSeason] = useState('OUTDOOR');
  const [preTfrrsEventId, setPreTfrrsEventId] = useState('OUT_100M');
  const [preTfrrsText, setPreTfrrsText] = useState('');
  const [aiSingleCompKey, setAiSingleCompKey] = useState('');
  const [aiSingleMeetName, setAiSingleMeetName] = useState('');
  const [aiSingleLocation, setAiSingleLocation] = useState('');
  const [aiSingleMeetDate, setAiSingleMeetDate] = useState('');
  const [aiSingleSeason, setAiSingleSeason] = useState('OUTDOOR');
  const [aiSingleDefaultXcEvent, setAiSingleDefaultXcEvent] = useState('AUTO');
  const [aiSingleDefaultGender, setAiSingleDefaultGender] = useState('AUTO');
  const [aiSingleGettysburgOnly, setAiSingleGettysburgOnly] = useState(false);
  const [aiSingleRawText, setAiSingleRawText] = useState('');
  const [aiSingleStagedRows, setAiSingleStagedRows] = useState([]);
  const [importEventOverrides, setImportEventOverrides] = useState({});
  const [aiSingleParsing, setAiSingleParsing] = useState(false);
  const [aiSingleStatus, setAiSingleStatus] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [aliasOverrides, setAliasOverrides] = useState({});
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [sheetsSyncProgress, setSheetsSyncProgress] = useState('');

  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterGenderFilter, setRosterGenderFilter] = useState('ALL');
  const [rosterActiveOnly, setRosterActiveOnly] = useState(false);
  const [rosterDuplicatesOnly, setRosterDuplicatesOnly] = useState(false);
  const [rosterSort, setRosterSort] = useState({ key: 'name', dir: 'asc' });
  const [rosterPage, setRosterPage] = useState(1);
  const [editingRosterId, setEditingRosterId] = useState(null);
  const [editRosterDraft, setEditRosterDraft] = useState({
    name: '',
    gender: 'M',
    isActive: false,
    aliasesText: ''
  });
  const [mergingRosterId, setMergingRosterId] = useState(null);
  const [mergeTargetAthleteId, setMergeTargetAthleteId] = useState('');
  const [mergingInProgress, setMergingInProgress] = useState(false);

  // Master Roster Quick-Add & Mass Importer State
  const [quickAddRosterName, setQuickAddRosterName] = useState('');
  const [quickAddRosterGender, setQuickAddRosterGender] = useState('M');
  const [quickAddRosterActive, setQuickAddRosterActive] = useState(true);
  const [quickAddRosterCustomId, setQuickAddRosterCustomId] = useState('');
  const [savingQuickRoster, setSavingQuickRoster] = useState(false);
  const [showMassRosterImporter, setShowMassRosterImporter] = useState(false);
  const [massRosterDefaultGender, setMassRosterDefaultGender] = useState('M');
  const [massRosterDefaultActive, setMassRosterDefaultActive] = useState(true);
  const [massRosterPasteText, setMassRosterPasteText] = useState('');
  const [syncingMassRoster, setSyncingMassRoster] = useState(false);
  const [rosterActionStatus, setRosterActionStatus] = useState('');

  // Normalize seasonLabel from date + seasonType (fixes "5/2/2026 Outdoor" -> "2026 Outdoor")
  function normalizeSeasonLabelFromDate(meetDate, seasonType, fallbackLabel = '') {
    const yrMatch = String(meetDate || fallbackLabel || '').match(/\b(19\d{2}|20\d{2})\b/);
    let yr = yrMatch ? parseInt(yrMatch[1], 10) : null;
    if (!yr) return fallbackLabel || '';
    const mMatch = String(meetDate || '').match(/^(?:12\/|dec|20\d\d-12-)/i);
    if (seasonType === 'INDOOR' && mMatch) yr += 1;
    const suffix =
      seasonType === 'INDOOR' ? 'Indoor' : seasonType === 'XC' ? 'Cross Country' : 'Outdoor';
    return `${yr} ${suffix}`;
  }

  // Format ISO dates like "2026-12-04" into clean TFRRS style "Dec 4, 2026" while preserving ranges ("May 1-3, 2026") & years ("1976")
  function formatFlexibleMeetDate(rawDate) {
    const s = String(rawDate || '').trim();
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!iso) return s;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = parseInt(iso[2], 10) - 1;
    const day = parseInt(iso[3], 10);
    if (mIdx >= 0 && mIdx < 12 && day >= 1 && day <= 31) {
      return `${months[mIdx]} ${day}, ${iso[1]}`;
    }
    return s;
  }

  // Derive normalized meet series (strips leading year like "2024 Paul Short Run" -> "Paul Short Run")
  function deriveMeetSeriesName(rawMeetName) {
    return String(rawMeetName || '')
      .replace(/^\b(?:19|20)\d{2}\b\s*[-–:]?\s*/i, '')
      .replace(/\s+\b(?:19|20)\d{2}\b$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const [compSearch, setCompSearch] = useState('');
  const [compSubView, setCompSubView] = useState('editions'); // 'venues' | 'series' | 'editions'
  const [compSeasonFilter, setCompSeasonFilter] = useState('ALL');
  const [compMissingLocationOnly, setCompMissingLocationOnly] = useState(false);
  const [compSort, setCompSort] = useState({ key: 'meetDate', dir: 'desc' });
  const [compPage, setCompPage] = useState(1);

  // Tier 1: Venues & Courses state
  const [venueSearch, setVenueSearch] = useState('');
  const [venueTypeFilter, setVenueTypeFilter] = useState('ALL');
  const [quickAddVenueName, setQuickAddVenueName] = useState('');
  const [quickAddVenueType, setQuickAddVenueType] = useState('OUTDOOR');
  const [savingQuickVenue, setSavingQuickVenue] = useState(false);
  const [editingVenueName, setEditingVenueName] = useState(null);
  const [editVenueDraft, setEditVenueDraft] = useState({ name: '', venueType: 'OUTDOOR' });

  // Tier 2: Competition Series state
  const [seriesSearch, setSeriesSearch] = useState('');
  const [seriesSeasonFilter, setSeriesSeasonFilter] = useState('ALL');
  const [editingSeriesName, setEditingSeriesName] = useState(null);
  const [editSeriesDraftName, setEditSeriesDraftName] = useState('');

  const [editingCompKey, setEditingCompKey] = useState(null);
  const [editCompDraft, setEditCompDraft] = useState({
    meetName: '',
    location: '',
    meetDate: '',
    seasonType: 'OUTDOOR',
    aliasesText: ''
  });
  const [compMetadataMap, setCompMetadataMap] = useState({});
  const [venueMetadataMap, setVenueMetadataMap] = useState({});
  const [selectedCompKeys, setSelectedCompKeys] = useState({});
  const [bulkCompLocation, setBulkCompLocation] = useState('');
  const [bulkCompLocationType, setBulkCompLocationType] = useState('');
  const [bulkCompMeetName, setBulkCompMeetName] = useState('');
  const [applyingBulkComp, setApplyingBulkComp] = useState(false);
  const [showVenueMergeBar, setShowVenueMergeBar] = useState(false);
  const [mergeSourceVenue, setMergeSourceVenue] = useState('');
  const [mergeTargetVenue, setMergeTargetVenue] = useState('');
  const [mergeTargetVenueType, setMergeTargetVenueType] = useState('');
  const [mergingCompKey, setMergingCompKey] = useState(null);
  const [mergeTargetCompKey, setMergeTargetCompKey] = useState('');
  const [mergingCompInProgress, setMergingCompInProgress] = useState(false);

  // Competitions Quick-Add & Mass Importer State
  const [quickAddCompMeetName, setQuickAddCompMeetName] = useState('');
  const [quickAddCompLocation, setQuickAddCompLocation] = useState('');
  const [quickAddCompDate, setQuickAddCompDate] = useState('');
  const [quickAddCompSeason, setQuickAddCompSeason] = useState('OUTDOOR');
  const [quickAddCompLocationType, setQuickAddCompLocationType] = useState('OUTDOOR');
  const [savingQuickComp, setSavingQuickComp] = useState(false);
  const [showMassCompImporter, setShowMassCompImporter] = useState(false);
  const [massCompDefaultSeason, setMassCompDefaultSeason] = useState('OUTDOOR');
  const [massCompPasteText, setMassCompPasteText] = useState('');
  const [syncingMassComp, setSyncingMassComp] = useState(false);
  const [compActionStatus, setCompActionStatus] = useState('');

  const [eventsTabGender, setEventsTabGender] = useState('M');
  const [eventsTabSeason, setEventsTabSeason] = useState('OUTDOOR');
  const [eventsSort, setEventsSort] = useState({ key: 'default', dir: 'asc' });
  const [editingEventKey, setEditingEventKey] = useState(null);
  const [editEventDraft, setEditEventDraft] = useState({ name: '', category: '', ccDisplay: '', ccStandard: '', aliasesText: '' });

  const [dbSearch, setDbSearch] = useState('');
  const [dbSeasonFilter, setDbSeasonFilter] = useState('ALL');
  const [dbSort, setDbSort] = useState({ key: 'meetDate', dir: 'desc' });
  const [dbPage, setDbPage] = useState(1);
  const [showDuplicatesPanel, setShowDuplicatesPanel] = useState(false);
  const [dismissedDuplicateKeys, setDismissedDuplicateKeys] = useState({});
  const [exactMarkDuplicatesOnly, setExactMarkDuplicatesOnly] = useState(false);
  const [editingDbRowId, setEditingDbRowId] = useState(null);
  const [editDbDraft, setEditDbDraft] = useState({});

  // Section 2: Record Book State
  const [gender, setGender] = useState('M');
  const [season, setSeason] = useState('OUTDOOR');
  const [category, setCategory] = useState('ALL');
  const [eventId, setEventId] = useState('OUT_100M');
  const [scope, setScope] = useState('PERFORMERS');
  const [windLegalOnly, setWindLegalOnly] = useState(false);
  const [currentSeasonOnly, setCurrentSeasonOnly] = useState(false);
  const [topLimit, setTopLimit] = useState(10);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [recordsViewMode, setRecordsViewMode] = useState('leaderboard'); // 'leaderboard' | 'courseSeries' | 'seasonExport'
  const [courseFilterMode, setCourseFilterMode] = useState('LOCATION'); // 'LOCATION' | 'SERIES'
  const [selectedCourseOrSeries, setSelectedCourseOrSeries] = useState('');
  const [courseGenderFilter, setCourseGenderFilter] = useState('M');
  const [courseEventId, setCourseEventId] = useState('XC_8K');
  const [courseScope, setCourseScope] = useState('PERFORMERS');
  const [copiedCourseHtml, setCopiedCourseHtml] = useState(false);
  const [selectedExportSeason, setSelectedExportSeason] = useState('');
  const [exportGenderFilter, setExportGenderFilter] = useState('ALL');
  const [copiedSeasonExport, setCopiedSeasonExport] = useState(false);

  // Section 3: Live Meet Tracking State
  const [inMeetTab, setInMeetTab] = useState('live');
  const [athleticLiveUrl, setAthleticLiveUrl] = useState('');
  const [fetchingLive, setFetchingLive] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveMeetTitle, setLiveMeetTitle] = useState('AthleticLIVE Meet');
  const [liveMeetDate, setLiveMeetDate] = useState(CURRENT_SEASON_YEAR);
  const [liveLocation, setLiveLocation] = useState('');
  const [liveSeasonType, setLiveSeasonType] = useState('OUTDOOR');
  const [liveSelectedCompKey, setLiveSelectedCompKey] = useState('');
  const [liveSmartPaste, setLiveSmartPaste] = useState('');
  const [liveRawMarks, setLiveRawMarks] = useState([]);
  const [liveUpcomingEntries, setLiveUpcomingEntries] = useState([]);
  const [showStillToCompete, setShowStillToCompete] = useState(true);
  const [groupLiveRounds, setGroupLiveRounds] = useState(true);
  const [deckSearchQuery, setDeckSearchQuery] = useState('');

  const [standardsGender, setStandardsGender] = useState('M');
  const [standardsSeason, setStandardsSeason] = useState('OUTDOOR');
  const [standardsTargetYear, setStandardsTargetYear] = useState('');
  const [showAllStandardEvents, setShowAllStandardEvents] = useState(false);
  const [standardsSort, setStandardsSort] = useState({ key: 'default', dir: 'asc' });
  const [editingStandardKey, setEditingStandardKey] = useState(null);
  const [editStandardDraft, setEditStandardDraft] = useState({ ccDisplay: '', ccStandard: '', ncaaNote: '' });

  // Section 4: Post-Meet & SID State
  const [postMeetName, setPostMeetName] = useState('');
  const [postMeetDate, setPostMeetDate] = useState(CURRENT_SEASON_YEAR);
  const [postMeetLocation, setPostMeetLocation] = useState('');
  const [postMeetSeason, setPostMeetSeason] = useState('OUTDOOR');
  const [postSelectedCompKey, setPostSelectedCompKey] = useState('');
  const [postMeetPaste, setPostMeetPaste] = useState('');
  const [stagedPostMarks, setStagedPostMarks] = useState([]);
  const [postGenderFilter, setPostGenderFilter] = useState('ALL');
  const [postBadgeFilter, setPostBadgeFilter] = useState('ALL');
  const [editingStagedId, setEditingStagedId] = useState(null);
  const [editStagedDraft, setEditStagedDraft] = useState({});
  const [committingPost, setCommittingPost] = useState(false);
  const [postCommitMessage, setPostCommitMessage] = useState('');
  const [copiedSidRecap, setCopiedSidRecap] = useState(false);
  const [sidRecapMode, setSidRecapMode] = useState('basic'); // 'basic' | 'enhanced'
  const [sidEnhancedView, setSidEnhancedView] = useState('preview'); // 'preview' | 'html'
  const [menTeamScore, setMenTeamScore] = useState('');
  const [womenTeamScore, setWomenTeamScore] = useState('');
  const [recapBadgeVisibility, setRecapBadgeVisibility] = useState({
    schoolRecord: true,
    freshmanRecord: true,
    top10: true,
    pr: true,
    sb: true,
    cc: true,
    prelimDelta: true
  });

  // Global Athlete Search & Modal State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAthlete, setSelectedAthlete] = useState(null);
  const [pendingDeleteAction, setPendingDeleteAction] = useState(null);
  // pendingDeleteAction shape: { title, description, badgeText, onConfirm }

  // ==========================================================================
  // CHUNKED FIRESTORE WRITER (Saves ~20,000 marks across safe sub-1MB batches)
  // ==========================================================================
  async function persistMasterChunksToFirebase(recordsList, previousRecordsList = null) {
    const cleanList = recordsList.map((rec) => {
      const {
        resolvedAthleteId,
        matchedName,
        isReconciled,
        isSchoolRecord,
        isFreshmanRecord,
        allTimeRank,
        isCareerPR,
        isSeasonBest,
        meetsCC,
        previousBest,
        eventType,
        roundLabel,
        qualIndicator,
        diiiRankLabel,
        diiiRankNum,
        pairedPrelim,
        roundDeltaStr,
        roundImproved,
        hasCompletedFinal,
        isAdvancingPrelim,
        relayRunners,
        ...clean
      } = rec;
      return clean;
    });

    const totalChunks = Math.max(1, Math.ceil(cleanList.length / CHUNK_SIZE));
    const existingChunkSnap = await getDocs(collection(db, CHUNKS_COLLECTION));
    const existingChunkIds = new Set();
    existingChunkSnap.forEach((d) => existingChunkIds.add(d.id));

    const dirtyChunkIndices = new Set();
    if (!Array.isArray(previousRecordsList) || previousRecordsList.length === 0) {
      for (let i = 0; i < totalChunks; i++) dirtyChunkIndices.add(i);
    } else {
      const prevCleanList = previousRecordsList.map((rec) => {
        const {
          resolvedAthleteId,
          matchedName,
          isReconciled,
          isSchoolRecord,
          isFreshmanRecord,
          allTimeRank,
          isCareerPR,
          isSeasonBest,
          meetsCC,
          previousBest,
          eventType,
          roundLabel,
          qualIndicator,
          diiiRankLabel,
          diiiRankNum,
          pairedPrelim,
          roundDeltaStr,
          roundImproved,
          hasCompletedFinal,
          isAdvancingPrelim,
          relayRunners,
          ...clean
        } = rec;
        return clean;
      });

      for (let i = 0; i < totalChunks; i++) {
        const nextSlice = cleanList.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        const prevSlice = prevCleanList.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        const docId = `chunk_${i}`;
        if (!existingChunkIds.has(docId) || JSON.stringify(nextSlice) !== JSON.stringify(prevSlice)) {
          dirtyChunkIndices.add(i);
        }
      }
    }

    const dirtyList = Array.from(dirtyChunkIndices).sort((a, b) => a - b);

    const DOCS_PER_BATCH = 2;
    for (let start = 0; start < dirtyList.length; start += DOCS_PER_BATCH) {
      const batch = writeBatch(db);
      const end = Math.min(dirtyList.length, start + DOCS_PER_BATCH);
      for (let idxPos = start; idxPos < end; idxPos++) {
        const i = dirtyList[idxPos];
        const slice = cleanList.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        batch.set(doc(db, CHUNKS_COLLECTION, `chunk_${i}`), {
          chunkIndex: i,
          totalChunks,
          count: slice.length,
          updatedAt: new Date().toISOString(),
          records: slice
        });
      }
      await batch.commit();
    }

    const staleDocs = [];
    existingChunkIds.forEach((docId) => {
      const m = docId.match(/^chunk_(\d+)$/);
      if (m && Number(m[1]) >= totalChunks) {
        staleDocs.push(docId);
      }
    });
    if (staleDocs.length > 0) {
      const cleanupBatch = writeBatch(db);
      staleDocs.forEach((docId) => cleanupBatch.delete(doc(db, CHUNKS_COLLECTION, docId)));
      await cleanupBatch.commit();
    }

    return { totalChunks, dirtyChunkCount: dirtyList.length };
  }

  // ==========================================================================
  // MULTI-PATH FIRESTORE AUTO-DISCOVERY & LOADER
  // ==========================================================================
  async function fetchFromFirebase() {
    setLoading(true);
    setCloudStatus('syncing');
    setCloudSourceDetail('Scanning xctf-records...');

    try {
      const [
        chunkSnap,
        perfSnap,
        histSnap,
        artifactSnap,
        rosterSnap,
        legacyRosterSnap,
        compSnap,
        eventsSnap,
        standardsSnap
      ] = await Promise.all([
        getDocs(collection(db, CHUNKS_COLLECTION)).catch(() => null),
        getDocs(collection(db, PERF_COLLECTION)).catch(() => null),
        getDocs(collection(db, 'historicalRecords')).catch(() => null),
        getDocs(collection(db, 'artifacts', 'xctf-records', 'public', 'data', 'performances')).catch(
          () => null
        ),
        getDocs(collection(db, ROSTER_COLLECTION)).catch(() => null),
        getDocs(collection(db, 'roster')).catch(() => null),
        getDocs(collection(db, COMP_COLLECTION)).catch(() => null),
        getDocs(collection(db, EVENTS_COLLECTION)).catch(() => null),
        getDocs(collection(db, STANDARDS_COLLECTION)).catch(() => null)
      ]);

      const overrides = {};
      const loadedNameAliases = {};
      if (legacyRosterSnap) {
        legacyRosterSnap.forEach((d) => {
          const data = d.data() || {};
          if (data.recordType !== 'NAME_ALIAS') {
            overrides[d.id] = data;
          }
        });
      }
      if (rosterSnap) {
        rosterSnap.forEach((d) => {
          const data = d.data() || {};
          if (data.recordType === 'NAME_ALIAS' && data.sourceKey) {
            loadedNameAliases[data.sourceKey] = {
              docId: d.id,
              sourceName: data.sourceName || data.sourceKey,
              targetAthleteId: data.targetAthleteId || '',
              targetName: data.targetName || '',
              gender: data.gender || 'M'
            };
          } else {
            overrides[d.id] = { ...(overrides[d.id] || {}), ...data };
          }
        });
      }
      setRosterOverrides(overrides);
      setNameAliases(loadedNameAliases);

      const loadedCompMeta = {};
      const loadedVenueMeta = {};
      const loadedDismissedDups = {};
      if (compSnap && !compSnap.empty) {
        compSnap.forEach((d) => {
          const data = d.data() || {};
          if (data.recordType === 'VENUE' && data.name) {
            const vName = String(data.name).trim();
            if (vName) {
              loadedVenueMeta[vName] = {
                docId: d.id,
                name: vName,
                venueType: String(data.venueType || '').trim().toUpperCase()
              };
            }
          } else if (data.recordType === 'DISMISSED_DUP' && data.clusterKey) {
            loadedDismissedDups[data.clusterKey] = {
              docId: d.id,
              clusterKey: data.clusterKey
            };
          } else if (data.meetName) {
            const k = `${String(data.meetName).trim()}|${String(data.meetDate || '').trim()}|${String(
              data.seasonType || 'OUTDOOR'
            ).trim()}`;
            loadedCompMeta[k] = data;
          }
        });
      }
      setCompMetadataMap(loadedCompMeta);
      setVenueMetadataMap(loadedVenueMeta);
      setDismissedDuplicateKeys(loadedDismissedDups);

      const savedEventsMap = new Map();
      const loadedEventAliases = {};
      if (eventsSnap && !eventsSnap.empty) {
        eventsSnap.forEach((d) => {
          const data = d.data() || {};
          if (data.recordType === 'EVENT_ALIAS' && data.sourceKey) {
            loadedEventAliases[data.sourceKey] = {
              docId: d.id,
              sourceLabel: data.sourceLabel || data.sourceKey,
              gender: data.gender || 'M',
              targetEventId: data.targetEventId || '',
              targetEventName: data.targetEventName || ''
            };
          } else if (data?.gender && data?.eventId) {
            savedEventsMap.set(`${data.gender}-${data.eventId}`, data);
          }
        });
      }
      setEventAliases(loadedEventAliases);
      const savedStandardsMap = new Map();
      if (standardsSnap && !standardsSnap.empty) {
        standardsSnap.forEach((d) => {
          const data = d.data();
          if (data?.gender && data?.eventId) {
            savedStandardsMap.set(`${data.gender}-${data.eventId}`, data);
          }
        });
      }
      if (savedEventsMap.size > 0 || savedStandardsMap.size > 0) {
        setEventsCatalog((prev) =>
          prev.map((ev) => {
            const key = `${ev.gender}-${ev.eventId}`;
            const evOv = savedEventsMap.get(key) || {};
            const stdOv = savedStandardsMap.get(key) || {};
            return { ...ev, ...evOv, ...stdOv };
          })
        );
      }

      const mergedById = new Map();
      const sourcesFound = [];

      const ingestRecord = (raw, fallbackId) => {
        if (!raw || !raw.markDisplay) return;
        const id = String(raw.id || fallbackId || '').replace(/[\/\\#?[\]]/g, '_');
        const ov = overrides[raw.athleteId];
        const multiParent = String(
          raw.multiParent || (raw.parentMultiEvent ? raw.parentMultiEvent.replace(/^(?:IN|OUT)_/i, '') : '')
        )
          .trim()
          .toUpperCase();
        const resolvedGender = ov?.gender || raw.gender || 'M';
        const resolvedSeasonType = String(raw.seasonType || 'OUTDOOR').trim().toUpperCase();
        // Repair any record whose eventName was edited (e.g. "4K") while eventId remained "XC_8K"
        const cleanRawEvName = String(raw.eventName || '').replace(/\s*\((?:DEC|HEP|PENT|MULTI)\)\s*/gi, '').trim();
        const repairedEv =
          cleanRawEvName && raw.eventId
            ? canonicalizeImportedEvent(cleanRawEvName, cleanRawEvName, resolvedGender, resolvedSeasonType)
            : null;
        const finalEventId =
          repairedEv &&
          repairedEv.eventId !== raw.eventId &&
          INITIAL_EVENTS_CATALOG.some(
            (ev) => ev.gender === resolvedGender && ev.season === resolvedSeasonType && ev.eventId === repairedEv.eventId
          )
            ? repairedEv.eventId
            : raw.eventId;

        mergedById.set(id, {
          ...raw,
          id,
          eventId: finalEventId,
          round: normalizeRoundLabel(raw.round || raw.roundLabel || ''),
          multiParent,
          isMultiSubEvent: Boolean(multiParent) || Boolean(raw.isMultiSubEvent),
          sortValue: Number(raw.sortValue || 0),
          name: ov?.name || raw.name,
          gender: resolvedGender,
          isActive: ov?.isActive !== undefined ? Boolean(ov.isActive) : Boolean(raw.isActive)
        });
      };

      if (chunkSnap && !chunkSnap.empty) {
        let chunkCount = 0;
        const sortedChunks = [];
        chunkSnap.forEach((d) => sortedChunks.push({ id: d.id, data: d.data() }));
        sortedChunks.sort((a, b) => (a.data.chunkIndex || 0) - (b.data.chunkIndex || 0));
        sortedChunks.forEach((c) => {
          const arr = Array.isArray(c.data.records) ? c.data.records : [];
          arr.forEach((rec, idx) => {
            ingestRecord(rec, `${c.id}_${idx}`);
            chunkCount++;
          });
        });
        if (chunkCount > 0) sourcesFound.push('performances_chunks');
      }

      if (perfSnap && !perfSnap.empty) {
        perfSnap.forEach((d) => ingestRecord(d.data(), d.id));
        sourcesFound.push('performances');
      }

      if (histSnap && !histSnap.empty) {
        histSnap.forEach((d) => ingestRecord(d.data(), d.id));
        sourcesFound.push('historicalRecords');
      }

      if (artifactSnap && !artifactSnap.empty) {
        artifactSnap.forEach((d) => ingestRecord(d.data(), d.id));
        sourcesFound.push('artifacts/xctf-records');
      }

      const loaded = Array.from(mergedById.values());

      if (loaded.length > 0) {
        setPerformances(loaded);
        setIsFallbackMode(false);
        setCloudStatus('synced');
        const extraCollections = [
          Object.keys(overrides).length > 0 ? 'master_roster' : null,
          compSnap && !compSnap.empty ? 'master_competitions' : null,
          savedEventsMap.size > 0 ? 'master_events' : null,
          savedStandardsMap.size > 0 ? 'qual_standards' : null,
          Object.keys(loadedNameAliases).length + Object.keys(loadedEventAliases).length > 0
            ? 'master_aliases'
            : null
        ].filter(Boolean);
        setCloudSourceDetail(
          `Cloud Synced • ${loaded.length.toLocaleString()} marks (${[...sourcesFound, ...extraCollections].join(' + ')})`
        );
      } else {
        setPerformances(
          FALLBACK_SAMPLE.map((row) => {
            const ov = overrides[row.athleteId];
            return ov
              ? {
                  ...row,
                  name: ov.name || row.name,
                  gender: ov.gender || row.gender,
                  isActive: ov.isActive !== undefined ? Boolean(ov.isActive) : row.isActive
                }
              : row;
          })
        );
        setIsFallbackMode(true);
        setCloudStatus('seed');
        setCloudSourceDetail('Connected (0 DB Docs) • Preview Seed Active');
      }
    } catch (err) {
      setPerformances(FALLBACK_SAMPLE);
      setIsFallbackMode(true);
      setCloudStatus('error');
      setCloudSourceDetail(`Cloud Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!mounted) return;
      setAuthUser(user);
      if (user) {
        fetchFromFirebase();
      }
    });

    signInAnonymously(auth).catch((err) => {
      if (!mounted) return;
      setCloudStatus('error');
      setCloudSourceDetail(`Auth Error (Enable Anonymous Auth in Firebase Console): ${err.message}`);
      fetchFromFirebase();
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const effectivePerformances = useMemo(() => {
    return performances.map((p) => {
      const ov = rosterOverrides[p.athleteId];
      if (!ov) return p;
      return {
        ...p,
        name: ov.name || p.name,
        gender: ov.gender || p.gender,
        isActive: ov.isActive !== undefined ? Boolean(ov.isActive) : Boolean(p.isActive)
      };
    });
  }, [performances, rosterOverrides]);

  const masterRosterList = useMemo(() => {
    const byId = new Map();
    effectivePerformances.forEach((p) => {
      const key = p.athleteId || p.name;
      if (!key) return;
      if (!byId.has(key)) {
        byId.set(key, {
          athleteId: key,
          name: p.name,
          gender: p.gender || 'M',
          isActive: Boolean(p.isActive),
          markCount: 1
        });
      } else {
        const existing = byId.get(key);
        existing.markCount += 1;
        if (p.isActive) existing.isActive = true;
      }
    });
    Object.entries(rosterOverrides).forEach(([athleteId, ov]) => {
      if (!byId.has(athleteId) && ov?.name) {
        byId.set(athleteId, {
          athleteId,
          name: ov.name,
          gender: ov.gender || 'M',
          isActive: Boolean(ov.isActive),
          markCount: 0
        });
      }
    });
    return Array.from(byId.values());
  }, [effectivePerformances, rosterOverrides]);

  const duplicateNameSet = useMemo(() => {
    const countsByNormName = new Map();
    masterRosterList.forEach((a) => {
      const k = normalizeNameKey(a.name);
      if (!k) return;
      countsByNormName.set(k, (countsByNormName.get(k) || 0) + 1);
    });
    const dups = new Set();
    countsByNormName.forEach((cnt, k) => {
      if (cnt > 1) dups.add(k);
    });
    return dups;
  }, [masterRosterList]);

  const rosterByName = useMemo(() => {
    const map = new Map();
    masterRosterList.forEach((a) => {
      map.set(normalizeNameKey(a.name), a);
    });
    Object.entries(nameAliases).forEach(([aliasKey, entry]) => {
      if (!entry?.targetAthleteId && !entry?.targetName) return;
      const targetObj =
        masterRosterList.find((a) => a.athleteId === entry.targetAthleteId) ||
        map.get(normalizeNameKey(entry.targetName)) || {
          athleteId: entry.targetAthleteId || `ALIAS_${aliasKey.toUpperCase().replace(/\s+/g, '_')}`,
          name: entry.targetName,
          gender: entry.gender || 'M',
          isActive: true
        };
      map.set(aliasKey, targetObj);
    });
    return map;
  }, [masterRosterList, nameAliases]);

  const parsedMassRosterRows = useMemo(() => {
    const lines = String(massRosterPasteText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    const seenBatchNames = new Set();

    lines.forEach((rawLine, idx) => {
      if (/^(?:name|athlete|full\s*name|first\s*name)\b/i.test(rawLine)) return;

      const delimiter = rawLine.includes('\t') ? '\t' : rawLine.includes(',') ? ',' : null;
      let cols = delimiter
        ? rawLine.split(delimiter).map((c) => c.replace(/^["']|["']$/g, '').trim())
        : [rawLine];

      // Handle "Last, First" CSV format when comma-separated with 2 name columns
      if (
        delimiter === ',' &&
        cols.length >= 2 &&
        !/^(?:M|W|Men|Women|Male|Female|Active|Inactive|TRUE|FALSE|TFRRS_|ROSTER_|HIST_)/i.test(
          cols[1]
        ) &&
        /^[a-zA-Z'-]+$/.test(cols[0]) &&
        /^[a-zA-Z'.\s-]+$/.test(cols[1])
      ) {
        cols = [`${cols[1]} ${cols[0]}`.replace(/\s+/g, ' ').trim(), ...cols.slice(2)];
      }

      let name = (cols[0] || '').trim();
      if (!name || name.length < 2) return;

      let gender = massRosterDefaultGender;
      let isActive = massRosterDefaultActive;
      let customId = '';

      cols.slice(1).forEach((tok) => {
        if (!tok) return;
        if (/^(?:W|Women|Women's|Female|F)$/i.test(tok)) gender = 'W';
        else if (/^(?:M|Men|Men's|Male)$/i.test(tok)) gender = 'M';
        else if (/^(?:Inactive|Alumni|Graduated|False|No|0)$/i.test(tok)) isActive = false;
        else if (/^(?:Active|True|Yes|1)$/i.test(tok)) isActive = true;
        else if (/^(?:TFRRS_|ROSTER_|HIST_|\d{5,})/i.test(tok)) {
          customId = /^\d+$/.test(tok) ? `TFRRS_${tok}` : tok;
        }
      });

      const normKey = normalizeNameKey(name);
      if (!normKey || seenBatchNames.has(normKey)) return;
      seenBatchNames.add(normKey);

      const existing = rosterByName.get(normKey) || null;
      const athleteId =
        existing?.athleteId ||
        customId ||
        `ROSTER_${normKey.toUpperCase().replace(/\s+/g, '_')}`;

      parsed.push({
        key: `${athleteId}_${idx}`,
        name: existing?.name || name,
        gender,
        isActive,
        athleteId,
        isExisting: Boolean(existing)
      });
    });

    return parsed;
  }, [massRosterPasteText, massRosterDefaultGender, massRosterDefaultActive, rosterByName]);

  const activeRosterCount = useMemo(
    () => masterRosterList.filter((a) => a.isActive).length,
    [masterRosterList]
  );

  function resolveEventAlias(rawEventName, rawEventId, rowGender) {
    const g = rowGender === 'W' ? 'W' : 'M';
    const keyWithGender = normalizeEventAliasKey(rawEventName, g);
    const keyPlain = normalizeEventAliasKey(rawEventName, '');
    const aliasMatch = eventAliases[keyWithGender] || eventAliases[keyPlain] || null;
    if (aliasMatch?.targetEventId) {
      const catEv = eventsCatalog.find(
        (ev) => ev.gender === (aliasMatch.gender || g) && ev.eventId === aliasMatch.targetEventId
      );
      return {
        eventId: aliasMatch.targetEventId,
        eventName: aliasMatch.targetEventName || catEv?.name || rawEventName,
        matchedAlias: aliasMatch
      };
    }
    const directEv = eventsCatalog.find((ev) => ev.gender === g && ev.eventId === rawEventId);
    return {
      eventId: rawEventId,
      eventName: directEv?.name || rawEventName,
      matchedAlias: null
    };
  }

  const filteredMasterRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    const list = masterRosterList.filter((a) => {
      if (rosterGenderFilter !== 'ALL' && a.gender !== rosterGenderFilter) return false;
      if (rosterActiveOnly && !a.isActive) return false;
      if (rosterDuplicatesOnly && !duplicateNameSet.has(normalizeNameKey(a.name))) return false;
      if (q && !String(a.name || '').toLowerCase().includes(q) && !String(a.athleteId || '').toLowerCase().includes(q)) return false;
      return true;
    });
    const mult = rosterSort.dir === 'asc' ? 1 : -1;
    const getLastNameSortKey = (fullName) => {
      const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
      if (parts.length <= 1) return (parts[0] || '').toLowerCase();
      const last = parts[parts.length - 1].toLowerCase();
      const first = parts.slice(0, -1).join(' ').toLowerCase();
      return `${last}, ${first}`;
    };
    return [...list].sort((a, b) => {
      if (rosterSort.key === 'gender') {
        return mult * String(a.gender || '').localeCompare(String(b.gender || ''));
      }
      if (rosterSort.key === 'markCount') {
        return mult * ((a.markCount || 0) - (b.markCount || 0));
      }
      if (rosterSort.key === 'isActive') {
        return mult * (Number(Boolean(b.isActive)) - Number(Boolean(a.isActive)));
      }
      const nameCmp = mult * getLastNameSortKey(a.name).localeCompare(getLastNameSortKey(b.name));
      if (nameCmp !== 0) return nameCmp;
      return (b.markCount || 0) - (a.markCount || 0);
    });
  }, [masterRosterList, rosterSearch, rosterGenderFilter, rosterActiveOnly, rosterDuplicatesOnly, duplicateNameSet, rosterSort]);

  const filteredCompetitions = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    const byKey = new Map();
    Object.entries(compMetadataMap).forEach(([key, meta]) => {
      if (!meta?.meetName) return;
      const meetName = String(meta.meetName || '').trim();
      const meetDate = String(meta.meetDate || '').trim();
      const seasonType = String(meta.seasonType || 'OUTDOOR').trim();
      const location = String(meta.location || '').trim();
      byKey.set(key, {
        key,
        meetName,
        location,
        meetDate,
        seasonType,
        markCount: 0,
        aliases: Array.isArray(meta.aliases) ? meta.aliases : []
      });
    });
    effectivePerformances.forEach((p) => {
      const meetName = String(p.meetName || '').trim();
      const meetDate = String(p.meetDate || '').trim();
      const seasonType = String(p.seasonType || 'OUTDOOR').trim();
      if (!meetName) return;
      const key = `${meetName}|${meetDate}|${seasonType}`;
      const meta = compMetadataMap[key] || {};
      const location = String(p.location || meta.location || '').trim();
      if (!byKey.has(key)) {
        byKey.set(key, {
          key,
          meetName,
          location,
          meetDate,
          seasonType,
          markCount: 1,
          aliases: Array.isArray(meta.aliases) ? meta.aliases : []
        });
      } else {
        const prev = byKey.get(key);
        prev.markCount += 1;
        if (!prev.location && location) prev.location = location;
      }
    });
    const list = Array.from(byKey.values()).filter((m) => {
      if (compSeasonFilter !== 'ALL' && m.seasonType !== compSeasonFilter) return false;
      if (compMissingLocationOnly && m.location) return false;
      if (
        q &&
        !m.meetName.toLowerCase().includes(q) &&
        !m.location.toLowerCase().includes(q) &&
        !m.meetDate.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const mult = compSort.dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      if (compSort.key === 'meetDate') {
        const cleanDateForSort = (dStr) =>
          String(dStr || '').replace(/(\b[A-Za-z]+\.?\s+\d{1,2})\s*-\s*\d{1,2}/, '$1');
        const da = Date.parse(cleanDateForSort(a.meetDate));
        const dbDate = Date.parse(cleanDateForSort(b.meetDate));
        if (Number.isFinite(da) && Number.isFinite(dbDate)) {
          return mult * (da - dbDate);
        }
        return mult * a.meetDate.localeCompare(b.meetDate);
      }
      if (compSort.key === 'location') {
        return mult * a.location.localeCompare(b.location);
      }
      if (compSort.key === 'seasonType') {
        return mult * a.seasonType.localeCompare(b.seasonType);
      }
      if (compSort.key === 'markCount') {
        return mult * (a.markCount - b.markCount);
      }
      return mult * a.meetName.localeCompare(b.meetName);
    });
  }, [effectivePerformances, compMetadataMap, compSearch, compSeasonFilter, compMissingLocationOnly, compSort]);

  const canonicalLocationsList = useMemo(() => {
    const infoMap = new Map();
    const recordLoc = (rawLoc, seasonHint) => {
      const loc = String(rawLoc || '').trim();
      if (!loc) return;
      if (!infoMap.has(loc)) {
        infoMap.set(loc, { count: 0, seasonCounts: { INDOOR: 0, OUTDOOR: 0, XC: 0 } });
      }
      const entry = infoMap.get(loc);
      entry.count += 1;
      const st = String(seasonHint || '').trim().toUpperCase();
      if (st === 'INDOOR' || st === 'OUTDOOR' || st === 'XC') {
        entry.seasonCounts[st] += 1;
      }
    };

    effectivePerformances.forEach((p) => {
      const k = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      const loc = String(p.location || compMetadataMap[k]?.location || '').trim();
      const vType = compMetadataMap[k]?.locationType || p.seasonType || 'OUTDOOR';
      recordLoc(loc, vType);
    });
    Object.values(compMetadataMap).forEach((meta) => {
      const loc = String(meta?.location || '').trim();
      if (loc && !infoMap.has(loc)) {
        recordLoc(loc, meta?.locationType || meta?.seasonType || 'OUTDOOR');
        infoMap.get(loc).count = 0;
      }
    });
    Object.values(venueMetadataMap).forEach((vMeta) => {
      const loc = String(vMeta?.name || '').trim();
      if (loc && !infoMap.has(loc)) {
        infoMap.set(loc, { count: 0, seasonCounts: { INDOOR: 0, OUTDOOR: 0, XC: 0 } });
      }
    });

    return Array.from(infoMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, data]) => {
        const explicitType = venueMetadataMap[name]?.venueType;
        let inferredType = 'OUTDOOR';
        if (explicitType === 'INDOOR' || explicitType === 'OUTDOOR' || explicitType === 'XC') {
          inferredType = explicitType;
        } else {
          const { INDOOR, OUTDOOR, XC } = data.seasonCounts;
          if (XC >= INDOOR && XC >= OUTDOOR && XC > 0) inferredType = 'XC';
          else if (INDOOR >= OUTDOOR && INDOOR > 0) inferredType = 'INDOOR';
          else inferredType = 'OUTDOOR';
        }
        return { name, count: data.count, venueType: inferredType };
      });
  }, [effectivePerformances, compMetadataMap, venueMetadataMap]);

  const venueTypeByName = useMemo(() => {
    const map = new Map();
    canonicalLocationsList.forEach((loc) => map.set(loc.name, loc.venueType));
    return map;
  }, [canonicalLocationsList]);

  const scheduledCompetitionsOptions = useMemo(() => {
    const byKey = new Map();
    Object.entries(compMetadataMap).forEach(([key, meta]) => {
      if (!meta?.meetName) return;
      byKey.set(key, {
        key,
        meetName: String(meta.meetName || '').trim(),
        location: String(meta.location || '').trim(),
        meetDate: String(meta.meetDate || '').trim(),
        seasonType: String(meta.seasonType || 'OUTDOOR').trim()
      });
    });
    effectivePerformances.forEach((p) => {
      const meetName = String(p.meetName || '').trim();
      const meetDate = String(p.meetDate || '').trim();
      const seasonType = String(p.seasonType || 'OUTDOOR').trim();
      if (!meetName) return;
      const key = `${meetName}|${meetDate}|${seasonType}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          key,
          meetName,
          location: String(p.location || compMetadataMap[key]?.location || '').trim(),
          meetDate,
          seasonType
        });
      }
    });

    const cleanDateForSort = (dStr) =>
      String(dStr || '').replace(/(\b[A-Za-z]+\.?\s+\d{1,2})\s*-\s*\d{1,2}/, '$1');

    return Array.from(byKey.values()).sort((a, b) => {
      const da = Date.parse(cleanDateForSort(a.meetDate));
      const dbDate = Date.parse(cleanDateForSort(b.meetDate));
      if (Number.isFinite(da) && Number.isFinite(dbDate) && da !== dbDate) {
        return dbDate - da;
      }
      return a.meetName.localeCompare(b.meetName);
    });
  }, [compMetadataMap, effectivePerformances]);

  function handleSelectLiveScheduledCompetition(compKey) {
    setLiveSelectedCompKey(compKey);
    if (!compKey) return;
    const found = scheduledCompetitionsOptions.find((c) => c.key === compKey);
    if (!found) return;
    setLiveMeetTitle(found.meetName);
    setLiveMeetDate(found.meetDate || CURRENT_SEASON_YEAR);
    setLiveLocation(found.location || '');
    setLiveSeasonType(found.seasonType || 'OUTDOOR');
  }

  function handleSelectPostScheduledCompetition(compKey) {
    setPostSelectedCompKey(compKey);
    if (!compKey) return;
    const found = scheduledCompetitionsOptions.find((c) => c.key === compKey);
    if (!found) return;
    setPostMeetName(found.meetName);
    setPostMeetDate(found.meetDate || CURRENT_SEASON_YEAR);
    setPostMeetLocation(found.location || '');
    setPostMeetSeason(found.seasonType || 'OUTDOOR');
  }

  function handleSelectAiSingleScheduledCompetition(compKey) {
    setAiSingleCompKey(compKey);
    if (!compKey) return;
    const found = scheduledCompetitionsOptions.find((c) => c.key === compKey);
    if (!found) return;
    setAiSingleMeetName(found.meetName);
    setAiSingleMeetDate(found.meetDate || '');
    setAiSingleLocation(found.location || '');
    setAiSingleSeason(found.seasonType || 'OUTDOOR');
  }

  // Deterministic, zero-API-key parser for any pre-TFRRS single-meet format (PDF, HTML, Hy-Tek, newspaper, tables)
  function parseLegacySingleMeetDeterministic(
    rawInput,
    {
      resolvedMeetName,
      resolvedMeetDate,
      resolvedLocation,
      resolvedSeason,
      defaultGender,
      defaultXcEvent = 'AUTO',
      gettysburgOnly
    }
  ) {
    const LEGACY_EVENT_PATTERNS = [
      ...SMART_EVENT_PATTERNS,
      { re: /\b100\s*y(?:d|ard)?s?\b/i, code: '100M', name: '100m', type: 'TRACK', converted: true },
      { re: /\b220\s*y(?:d|ard)?s?\b/i, code: '200M', name: '200m', type: 'TRACK', converted: true },
      { re: /\b440\s*y(?:d|ard)?s?\b/i, code: '400M', name: '400m', type: 'TRACK', converted: true },
      { re: /\b880\s*y(?:d|ard)?s?\b/i, code: '800M', name: '800m', type: 'TRACK', converted: true },
      { re: /\b2[\s-]*mi(?:le)?s?\b/i, code: '3000M', name: '3000m', type: 'TRACK', converted: true },
      { re: /\b3[\s-]*mi(?:le)?s?\b/i, code: '5000M', name: '5000m', type: 'TRACK', converted: true }
    ];

    const lines = String(rawInput || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let currentGender = defaultGender === 'W' ? 'W' : 'M';
    const explicitXcPreset =
      resolvedSeason === 'XC' && defaultXcEvent && defaultXcEvent !== 'AUTO'
        ? LEGACY_EVENT_PATTERNS.find(
            (p) => p.code === defaultXcEvent || `XC_${p.code}` === defaultXcEvent
          ) || null
        : null;
    let currentEvent =
      resolvedSeason === 'XC'
        ? explicitXcPreset ||
          LEGACY_EVENT_PATTERNS.find((p) => p.code === (currentGender === 'W' ? '6K' : '8K')) ||
          null
        : null;
    let currentRound = resolvedSeason === 'XC' ? '' : 'Finals';
    let currentMultiParent = '';

    const seasonLabel = normalizeSeasonLabelFromDate(
      resolvedMeetDate,
      resolvedSeason,
      `${resolvedMeetDate} ${
        resolvedSeason === 'INDOOR'
          ? 'Indoor'
          : resolvedSeason === 'XC'
          ? 'Cross Country'
          : 'Outdoor'
      }`
    );

    const extracted = [];

    lines.forEach((rawLine, idx) => {
      // Skip obvious table column headers
      if (
        /^(?:pl(?:ace)?|rank|pos|#)\s*[\t|,]\s*(?:name|athlete|runner|team)/i.test(rawLine) ||
        /^(?:name|athlete)\s*[\t|,]\s*(?:event|mark|time|result|place)/i.test(rawLine)
      ) {
        return;
      }

      // Check for section / event header lines
      const multiHeaderMatch = rawLine.match(/^(Decathlon|Heptathlon|Pentathlon):\s*#\d+\s+(.+)$/i);
      if (multiHeaderMatch) {
        const multiKind = multiHeaderMatch[1].toLowerCase();
        const subTitle = multiHeaderMatch[2]
          .replace(/\b(?:decathlon|heptathlon|pentathlon)\b/gi, '')
          .trim();
        const subEv = LEGACY_EVENT_PATTERNS.find((p) => p.re.test(subTitle));
        if (subEv) {
          currentEvent = subEv;
          currentMultiParent =
            multiKind === 'decathlon' ? 'DEC' : multiKind === 'heptathlon' ? 'HEP' : 'PENT';
          if (defaultGender === 'AUTO') {
            if (/\b(?:women|female|girls)\b/i.test(subTitle)) currentGender = 'W';
            else if (/\b(?:men|male|boys)\b/i.test(subTitle)) currentGender = 'M';
          }
          currentRound = 'Finals';
          return;
        }
      }

      const evMatch = LEGACY_EVENT_PATTERNS.find((p) => p.re.test(rawLine));
      const hasMarkOnLine =
        /(?:\d{1,2}:\d{2}\.\d{1,2}|\b\d{1,2}\.\d{2}\s*m?\b|\d{1,3}['\-]\s*\d{1,2})/.test(rawLine);
      const isEventHeader =
        evMatch &&
        !hasMarkOnLine &&
        !/\bgettysburg\b/i.test(rawLine) &&
        rawLine.length < 90;

      if (isEventHeader) {
        currentEvent = evMatch;
        currentMultiParent = '';
        if (defaultGender === 'AUTO') {
          if (/\b(?:women|female|girls)\b/i.test(rawLine)) currentGender = 'W';
          else if (/\b(?:men|male|boys)\b/i.test(rawLine)) currentGender = 'M';
        }
        currentRound =
          resolvedSeason === 'XC'
            ? ''
            : /semi/i.test(rawLine)
            ? 'Semifinals'
            : /prelim|trial/i.test(rawLine) && !/final/i.test(rawLine)
            ? 'Prelims'
            : 'Finals';
        return;
      }

      // Gender-only section header (e.g. "WOMEN'S RESULTS" or "Men's Events")
      if (
        !hasMarkOnLine &&
        rawLine.length < 55 &&
        /\b(?:women|men|female|male)(?:'s)?\b/i.test(rawLine) &&
        defaultGender === 'AUTO'
      ) {
        if (/\b(?:women|female)\b/i.test(rawLine)) {
          currentGender = 'W';
          if (resolvedSeason === 'XC' && (!currentEvent || currentEvent.code === '8K')) {
            currentEvent = LEGACY_EVENT_PATTERNS.find((p) => p.code === '6K') || currentEvent;
          }
        } else if (/\b(?:men|male)\b/i.test(rawLine)) {
          currentGender = 'M';
          if (resolvedSeason === 'XC' && (!currentEvent || currentEvent.code === '6K')) {
            currentEvent = LEGACY_EVENT_PATTERNS.find((p) => p.code === '8K') || currentEvent;
          }
        }
        return;
      }

      if (gettysburgOnly && !/\bgettysburg\b/i.test(rawLine)) return;

      // Split into columns (tab, pipe, or 2+ spaces)
      const cols = rawLine.includes('\t')
        ? rawLine.split('\t').map((c) => c.trim()).filter(Boolean)
        : rawLine.includes('|')
        ? rawLine.split('|').map((c) => c.trim()).filter(Boolean)
        : rawLine.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);

      // Check if an inline event appears inside a tabular row (e.g. "100m | John Doe | 11.04 | 1st")
      let rowEvent = currentEvent;
      let inlineEvColIdx = -1;
      if (cols.length >= 3) {
        inlineEvColIdx = cols.findIndex(
          (c) =>
            c.length < 32 &&
            !/\d{1,2}:\d{2}/.test(c) &&
            LEGACY_EVENT_PATTERNS.some((p) => p.re.test(c))
        );
        if (inlineEvColIdx !== -1) {
          rowEvent = LEGACY_EVENT_PATTERNS.find((p) => p.re.test(cols[inlineEvColIdx])) || rowEvent;
        }
      }

      if (!rowEvent) return;

      let place = '';
      let athleteName = '';
      let rawMarkToken = '';
      let wind = '';

      if (cols.length >= 2) {
        // Detect place token
        const placeColIdx = cols.findIndex(
          (c, ci) => ci <= 1 && /^(?:[T=]?\d{1,3}(?:st|nd|rd|th|\.)?)$/i.test(c)
        );
        if (placeColIdx !== -1) {
          place = cols[placeColIdx].replace(/[^\d]/g, '');
        }

        // Detect mark token
        const markCandidates = cols
          .map((tok, ci) => ({ tok, ci, parsed: parseMarkValue(tok, rowEvent.type) }))
          .filter((x) => x.parsed !== null && x.ci !== placeColIdx && x.ci !== inlineEvColIdx);

        if (markCandidates.length === 0) return;
        if (resolvedSeason === 'XC' && markCandidates.length > 1) {
          markCandidates.sort((a, b) => b.parsed.sortValue - a.parsed.sortValue);
        }
        rawMarkToken = markCandidates[0].tok;
        const markColIdx = markCandidates[0].ci;

        // Detect wind token
        const windCol = cols.find(
          (c, ci) =>
            ci !== markColIdx &&
            ci !== placeColIdx &&
            /^\(?[+-]?\d\.\d\)?$/.test(c)
        );
        if (windCol) wind = windCol.replace(/[()]/g, '');

        // Detect athlete/relay name column
        const nameCol = cols.find(
          (c, ci) =>
            ci !== placeColIdx &&
            ci !== markColIdx &&
            ci !== inlineEvColIdx &&
            !/^gettysburg(?:\s+college)?$/i.test(c) &&
            !/^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(c) &&
            !/^\(?[+-]?\d\.\d\)?$/.test(c) &&
            !/^\d+$/.test(c) &&
            /[a-zA-Z]{2,}/.test(c)
        );
        athleteName =
          nameCol || (rowEvent.isRelay ? 'Gettysburg Relay' : '');
      } else {
        // Single space-delimited line fallback (e.g., "1. Arif Husain Gettysburg 10.64# +1.2")
        const placeM = rawLine.match(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i);
        if (placeM) place = placeM[1];
        const withoutPlace = rawLine.replace(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i, '');
        const withoutTeam = withoutPlace.replace(/\bGettysburg(?:\s+College)?\b/gi, ' ');
        const tokens = withoutTeam.split(/\s+/).filter(Boolean);
        const markCand = tokens
          .map((tok, ti) => ({ tok, ti, parsed: parseMarkValue(tok, rowEvent.type) }))
          .filter((x) => x.parsed !== null);
        if (markCand.length === 0) return;
        if (resolvedSeason === 'XC' && markCand.length > 1) {
          markCand.sort((a, b) => b.parsed.sortValue - a.parsed.sortValue);
        }
        rawMarkToken = markCand[0].tok;
        const markTi = markCand[0].ti;
        const nameTokens = tokens
          .slice(0, markTi)
          .filter((t) => !/^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(t) && !/^\d+$/.test(t));
        athleteName = nameTokens.join(' ').trim() || (rowEvent.isRelay ? 'Gettysburg Relay' : '');
        const nextTok = (tokens[markTi + 1] || '').replace(/[()]/g, '');
        if (/^[+-]?\d\.\d$/.test(nextTok)) wind = nextTok;
      }

      if (!athleteName || !rawMarkToken) return;
      if (athleteName.includes(',')) {
        const [last, first] = athleteName.split(',').map((s) => s.trim());
        if (first && last) athleteName = `${first} ${last}`;
      }

      const isHandTimed = rawMarkToken.includes('#');
      const isConverted = rawMarkToken.includes('^') || Boolean(rowEvent.converted);
      const parsedMark = parseMarkValue(rawMarkToken, rowEvent.type);
      if (!parsedMark) return;

      const canonicalEv = canonicalizeImportedEvent(
        rowEvent.code,
        rowEvent.name,
        currentGender,
        resolvedSeason
      );
      const displaySuffix = `${isHandTimed ? '#' : ''}${isConverted ? '^' : ''}`;
      const isWindAided = wind !== '' && parseFloat(wind) > 2.0;
      const cleanHistId = `HIST_${normalizeNameKey(athleteName).toUpperCase().replace(/\s+/g, '_')}`;
      const parentMultiEvent = currentMultiParent
        ? currentMultiParent === 'DEC'
          ? 'OUT_DEC'
          : currentMultiParent === 'PENT'
          ? 'IN_PENT'
          : resolvedSeason === 'INDOOR'
          ? 'IN_HEP'
          : 'OUT_HEP'
        : '';

      extracted.push({
        id: `${cleanHistId}|${resolvedMeetDate}|${canonicalEv.eventId}|${
          currentRound || 'FINAL'
        }|${parsedMark.markDisplay}|${idx}`.replace(/[\/\\#?[\]]/g, '_'),
        athleteId: cleanHistId,
        name: athleteName,
        relayRunners: '',
        classYear: '',
        gender: currentGender,
        seasonType: canonicalEv.seasonType || resolvedSeason,
        seasonLabel,
        eventId: canonicalEv.eventId,
        eventName: currentMultiParent
          ? `${canonicalEv.eventName} (${currentMultiParent})`
          : canonicalEv.eventName,
        markDisplay: `${parsedMark.markDisplay}${displaySuffix}`,
        secondaryDisplay: parsedMark.secondaryDisplay,
        sortValue: parsedMark.sortValue,
        wind,
        isWindAided,
        isHandTimed,
        isConverted,
        round: currentRound,
        multiParent: currentMultiParent,
        isMultiSubEvent: Boolean(currentMultiParent),
        parentMultiEvent,
        meetName: resolvedMeetName,
        location: resolvedLocation,
        meetDate: resolvedMeetDate,
        place,
        isActive: false
      });
    });

    return extracted;
  }

  async function handleParseAiSingleMeetResults() {
    const rawInput = String(aiSingleRawText || '').trim();
    if (!rawInput) return;

    setAiSingleParsing(true);
    setAiSingleStatus('Extracting pre-TFRRS meet results...');

    const selectedComp = aiSingleCompKey
      ? scheduledCompetitionsOptions.find((c) => c.key === aiSingleCompKey) || null
      : null;
    const resolvedMeetName = (selectedComp?.meetName || aiSingleMeetName || 'Historical Meet').trim();
    const resolvedMeetDate = formatFlexibleMeetDate(
      (selectedComp?.meetDate || aiSingleMeetDate || 'Historical').trim()
    );
    const resolvedLocation = (selectedComp?.location || aiSingleLocation || '').trim();
    const resolvedSeason = selectedComp?.seasonType || aiSingleSeason || 'OUTDOOR';
    const userApiKey = String(geminiApiKey || '').trim();

    // If no Gemini API key is provided, run the built-in zero-key universal parser directly (avoids HTTP 403)
    if (!userApiKey) {
      const localRows = parseLegacySingleMeetDeterministic(rawInput, {
        resolvedMeetName,
        resolvedMeetDate,
        resolvedLocation,
        resolvedSeason,
        defaultGender: aiSingleDefaultGender,
        defaultXcEvent: aiSingleDefaultXcEvent,
        gettysburgOnly: aiSingleGettysburgOnly
      });
      setAiSingleStagedRows(localRows);
      setImportEventOverrides({});
      setAiSingleStatus(
        localRows.length > 0
          ? `✓ Extracted ${localRows.length} historical mark(s) for "${resolvedMeetName}" (Local Universal Parser). Review & link athletes below before syncing.`
          : 'No marks matched with the local parser. Make sure event headers (e.g. "Men 100m") are included, or paste a Gemini API key for unstructured text.'
      );
      setAiSingleParsing(false);
      return;
    }

    const catalogPromptList = eventsCatalog
      .filter((ev) => ev.season === resolvedSeason)
      .map((ev) => `${ev.eventId} (${ev.gender === 'W' ? 'Women' : 'Men'} ${ev.name}, ${ev.type})`)
      .join('; ');

    const systemPrompt = `You are a track & field and cross country archivist extracting historical pre-TFRRS meet results for Gettysburg College (Bulldogs / Bullets).
The pasted text may come from ANY legacy format: OCR scanned PDFs, old Hy-Tek flat-text printouts, newspaper box scores, Sidearm HTML tables, hand-timed (#) or yard-converted (^) results, imperial (18' 4.5") or metric (5.60m) field marks, relays, or combined events.

Rules:
1. ${
      aiSingleGettysburgOnly
        ? 'ONLY extract performances belonging to Gettysburg College / Gettysburg athletes or Gettysburg relays. Ignore other schools.'
        : 'The pasted text is ALREADY filtered to Gettysburg performances (or does not list school names on every line), so extract ALL valid athlete/relay performances.'
    }
2. Determine gender ("M" or "W") from event/section headers or context. If ambiguous and defaultGender is "${aiSingleDefaultGender}", use "${
      aiSingleDefaultGender === 'W' ? 'W' : 'M'
    }".
3. Map each event to the closest canonical eventId for season "${resolvedSeason}" from this list: [${catalogPromptList}]. For legacy yard races (e.g., 100y -> OUT_100M, 440y -> OUT_400M, 880y -> OUT_800M, 2-Mile -> OUT_3000M), map to the standard metric equivalent and preserve "^" on markRaw if converted.
4. Keep hand-timed "#" or converted "^" symbols on markRaw. For field events, return either metric (e.g. "5.62m") or imperial (e.g. "18-05.25" or "18' 5.25\\"").
5. Normalize round to "Prelims", "Semifinals", "Finals", or "" (blank for XC).
6. If multi-event sub-event (e.g., Decathlon 100m), set multiParent to "DEC", "HEP", or "PENT"; otherwise "".
7. Ignore DNS, DNF, DQ, NH, FOUL, ND, FS rows with no valid mark.`;

    const payload = {
      contents: [
        {
          parts: [
            {
              text: `Meet: ${resolvedMeetName}\nDate: ${resolvedMeetDate}\nSeason: ${resolvedSeason}\n\nRAW MEET RESULTS:\n${rawInput}`
            }
          ]
        }
      ],
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              athleteName: { type: 'STRING' },
              gender: { type: 'STRING' },
              eventId: { type: 'STRING' },
              rawEventName: { type: 'STRING' },
              markRaw: { type: 'STRING' },
              wind: { type: 'STRING' },
              round: { type: 'STRING' },
              place: { type: 'STRING' },
              multiParent: { type: 'STRING' },
              relayRunners: { type: 'STRING' }
            },
            required: ['athleteName', 'gender', 'eventId', 'rawEventName', 'markRaw']
          }
        }
      }
    };

    try {
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(
        userApiKey
      )}`;

      let response = null;
      const delays = [1000, 2000, 4000];
      for (let attempt = 0; attempt <= delays.length; attempt++) {
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok || attempt === delays.length) break;
        await new Promise((r) => setTimeout(r, delays[attempt]));
      }

      if (!response || !response.ok) {
        const fallbackRows = parseLegacySingleMeetDeterministic(rawInput, {
          resolvedMeetName,
          resolvedMeetDate,
          resolvedLocation,
          resolvedSeason,
          defaultGender: aiSingleDefaultGender,
          defaultXcEvent: aiSingleDefaultXcEvent,
          gettysburgOnly: aiSingleGettysburgOnly
        });
        setAiSingleStagedRows(fallbackRows);
        setImportEventOverrides({});
        setAiSingleStatus(
          `Gemini API returned HTTP ${
            response?.status || 'Error'
          } — automatically fell back to Local Parser (${fallbackRows.length} mark(s) extracted).`
        );
        return;
      }

      const result = await response.json();
      const rawJson = result?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      const extracted = JSON.parse(rawJson);

      if (!Array.isArray(extracted) || extracted.length === 0) {
        setAiSingleStagedRows([]);
        setAiSingleStatus(
          'No valid Gettysburg marks were detected. Try toggling "Gettysburg-Only Filter" OFF if the paste omits school names.'
        );
        return;
      }

      const seasonLabel = normalizeSeasonLabelFromDate(
        resolvedMeetDate,
        resolvedSeason,
        `${resolvedMeetDate} ${
          resolvedSeason === 'INDOOR'
            ? 'Indoor'
            : resolvedSeason === 'XC'
            ? 'Cross Country'
            : 'Outdoor'
        }`
      );

      const normalizedRows = [];
      extracted.forEach((item, idx) => {
        const rawName = String(item.athleteName || '').trim();
        if (!rawName) return;

        const g =
          aiSingleDefaultGender === 'M' || aiSingleDefaultGender === 'W'
            ? aiSingleDefaultGender
            : String(item.gender || '').toUpperCase() === 'W'
            ? 'W'
            : 'M';

        const canonicalEv = canonicalizeImportedEvent(
          item.eventId,
          item.rawEventName || item.eventId,
          g,
          resolvedSeason
        );
        const evMeta = eventsCatalog.find(
          (ev) => ev.gender === g && ev.eventId === canonicalEv.eventId
        );
        const evType = evMeta?.type || 'TRACK';

        const rawMarkStr = String(item.markRaw || '').trim();
        const isHandTimed = rawMarkStr.includes('#');
        const isConverted = rawMarkStr.includes('^');
        const parsedMark = parseMarkValue(rawMarkStr, evType);
        if (!parsedMark) return;

        const displaySuffix = `${isHandTimed ? '#' : ''}${isConverted ? '^' : ''}`;
        const windVal = String(item.wind || '').trim();
        const isWindAided = windVal !== '' && parseFloat(windVal) > 2.0;
        const roundVal =
          resolvedSeason === 'XC' ? '' : normalizeRoundLabel(item.round || 'Finals');
        const multiParent = String(item.multiParent || '')
          .trim()
          .toUpperCase();
        const isMultiSubEvent = Boolean(multiParent);
        const parentMultiEvent = multiParent
          ? multiParent === 'DEC'
            ? 'OUT_DEC'
            : multiParent === 'PENT'
            ? 'IN_PENT'
            : resolvedSeason === 'INDOOR'
            ? 'IN_HEP'
            : 'OUT_HEP'
          : '';

        const cleanHistId = `HIST_${normalizeNameKey(rawName).toUpperCase().replace(/\s+/g, '_')}`;
        const safeId = `${cleanHistId}|${resolvedMeetDate}|${canonicalEv.eventId}|${
          roundVal || 'FINAL'
        }|${parsedMark.markDisplay}|${idx}`.replace(/[\/\\#?[\]]/g, '_');

        normalizedRows.push({
          id: safeId,
          athleteId: cleanHistId,
          name: rawName,
          relayRunners: String(item.relayRunners || '').trim(),
          classYear: '',
          gender: g,
          seasonType: canonicalEv.seasonType || resolvedSeason,
          seasonLabel,
          eventId: canonicalEv.eventId,
          eventName: multiParent
            ? `${canonicalEv.eventName} (${multiParent})`
            : canonicalEv.eventName,
          markDisplay: `${parsedMark.markDisplay}${displaySuffix}`,
          secondaryDisplay: parsedMark.secondaryDisplay,
          sortValue: parsedMark.sortValue,
          wind: windVal,
          isWindAided,
          isHandTimed,
          isConverted,
          round: roundVal,
          multiParent,
          isMultiSubEvent,
          parentMultiEvent,
          meetName: resolvedMeetName,
          location: resolvedLocation,
          meetDate: resolvedMeetDate,
          place: String(item.place || '').trim(),
          isActive: false
        });
      });

      setAiSingleStagedRows(normalizedRows);
      setImportEventOverrides({});
      setAiSingleStatus(
        `✓ Extracted ${normalizedRows.length} historical mark(s) for "${resolvedMeetName}". Review & link athletes below before syncing.`
      );
    } catch (err) {
      const fallbackRows = parseLegacySingleMeetDeterministic(rawInput, {
        resolvedMeetName,
        resolvedMeetDate,
        resolvedLocation,
        resolvedSeason,
        defaultGender: aiSingleDefaultGender,
        defaultXcEvent: aiSingleDefaultXcEvent,
        gettysburgOnly: aiSingleGettysburgOnly
      });
      setAiSingleStagedRows(fallbackRows);
      setImportEventOverrides({});
      setAiSingleStatus(
        `AI Error (${err.message}) — fell back to Local Parser (${fallbackRows.length} mark(s) extracted).`
      );
    } finally {
      setAiSingleParsing(false);
    }
  }

  const enrichedVenuesList = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    const meetCountsByLoc = new Map();
    const markCountsByLoc = new Map();

    const seenMeetKeys = new Set();
    Object.entries(compMetadataMap).forEach(([k, meta]) => {
      if (!meta?.meetName) return;
      seenMeetKeys.add(k);
      const loc = String(meta.location || '').trim();
      if (loc) meetCountsByLoc.set(loc, (meetCountsByLoc.get(loc) || 0) + 1);
    });

    effectivePerformances.forEach((p) => {
      const mName = String(p.meetName || '').trim();
      const mDate = String(p.meetDate || '').trim();
      const sType = String(p.seasonType || 'OUTDOOR').trim();
      if (!mName) return;
      const k = `${mName}|${mDate}|${sType}`;
      const loc = String(p.location || compMetadataMap[k]?.location || '').trim();
      if (!loc) return;
      markCountsByLoc.set(loc, (markCountsByLoc.get(loc) || 0) + 1);
      if (!seenMeetKeys.has(k)) {
        seenMeetKeys.add(k);
        meetCountsByLoc.set(loc, (meetCountsByLoc.get(loc) || 0) + 1);
      }
    });

    return canonicalLocationsList
      .map((loc) => ({
        name: loc.name,
        venueType: loc.venueType,
        meetCount: meetCountsByLoc.get(loc.name) || 0,
        markCount: markCountsByLoc.get(loc.name) || 0
      }))
      .filter((v) => {
        if (venueTypeFilter !== 'ALL' && v.venueType !== venueTypeFilter) return false;
        if (q && !v.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [
    canonicalLocationsList,
    compMetadataMap,
    effectivePerformances,
    venueSearch,
    venueTypeFilter
  ]);

  const competitionSeriesList = useMemo(() => {
    const q = seriesSearch.trim().toLowerCase();
    const bySeries = new Map();

    const allEditions = new Map();
    Object.entries(compMetadataMap).forEach(([key, meta]) => {
      if (!meta?.meetName) return;
      allEditions.set(key, {
        key,
        meetName: String(meta.meetName || '').trim(),
        location: String(meta.location || '').trim(),
        meetDate: String(meta.meetDate || '').trim(),
        seasonType: String(meta.seasonType || 'OUTDOOR').trim(),
        markCount: 0
      });
    });

    effectivePerformances.forEach((p) => {
      const meetName = String(p.meetName || '').trim();
      const meetDate = String(p.meetDate || '').trim();
      const seasonType = String(p.seasonType || 'OUTDOOR').trim();
      if (!meetName) return;
      const key = `${meetName}|${meetDate}|${seasonType}`;
      const meta = compMetadataMap[key] || {};
      const location = String(p.location || meta.location || '').trim();
      if (!allEditions.has(key)) {
        allEditions.set(key, {
          key,
          meetName,
          location,
          meetDate,
          seasonType,
          markCount: 1
        });
      } else {
        const prev = allEditions.get(key);
        prev.markCount += 1;
        if (!prev.location && location) prev.location = location;
      }
    });

    allEditions.forEach((ed) => {
      const sName = deriveMeetSeriesName(ed.meetName) || ed.meetName;
      if (!bySeries.has(sName)) {
        bySeries.set(sName, {
          seriesName: sName,
          editions: [],
          totalMarks: 0,
          seasons: new Set(),
          locations: new Set()
        });
      }
      const entry = bySeries.get(sName);
      entry.editions.push(ed);
      entry.totalMarks += ed.markCount;
      entry.seasons.add(ed.seasonType);
      if (ed.location) entry.locations.add(ed.location);
    });

    return Array.from(bySeries.values())
      .map((s) => ({
        seriesName: s.seriesName,
        editionCount: s.editions.length,
        editions: s.editions,
        totalMarks: s.totalMarks,
        seasons: Array.from(s.seasons),
        locations: Array.from(s.locations)
      }))
      .filter((s) => {
        if (seriesSeasonFilter !== 'ALL' && !s.seasons.includes(seriesSeasonFilter)) return false;
        if (
          q &&
          !s.seriesName.toLowerCase().includes(q) &&
          !s.locations.some((l) => l.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.editionCount - a.editionCount || a.seriesName.localeCompare(b.seriesName));
  }, [compMetadataMap, effectivePerformances, seriesSearch, seriesSeasonFilter]);

  function getVenueTypeBadge(rawVenueType) {
    const t = String(rawVenueType || '').trim().toUpperCase();
    if (t === 'XC') {
      return {
        label: 'XC',
        className: 'bg-emerald-100 text-emerald-800 border border-emerald-300'
      };
    }
    if (t === 'INDOOR') {
      return {
        label: 'INDOOR',
        className: 'bg-indigo-100 text-indigo-800 border border-indigo-300'
      };
    }
    return {
      label: 'OUTDOOR',
      className: 'bg-amber-100 text-amber-900 border border-amber-300'
    };
  }

  const parsedMassCompRows = useMemo(() => {
    const lines = String(massCompPasteText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    const seenKeys = new Set();

    lines.forEach((rawLine, idx) => {
      if (/^(?:meet|competition|event|name)\b/i.test(rawLine)) return;

      const delimiter = rawLine.includes('\t') ? '\t' : rawLine.includes('|') ? '|' : ',';
      const cols = rawLine
        .split(delimiter)
        .map((c) => c.replace(/^["']|["']$/g, '').trim());

      const meetName = (cols[0] || '').trim();
      if (!meetName || meetName.length < 2) return;

      let location = '';
      let meetDate = '';
      let seasonType = massCompDefaultSeason;

      if (/\bindoor\b/i.test(meetName)) seasonType = 'INDOOR';
      else if (/\b(?:xc|cross\s*country)\b/i.test(meetName)) seasonType = 'XC';

      cols.slice(1).forEach((tok) => {
        if (!tok) return;
        if (/^(?:INDOOR|IN)$/i.test(tok)) {
          seasonType = 'INDOOR';
        } else if (/^(?:OUTDOOR|OUT)$/i.test(tok)) {
          seasonType = 'OUTDOOR';
        } else if (/^(?:XC|CROSS\s*COUNTRY)$/i.test(tok)) {
          seasonType = 'XC';
        } else if (
          /\b(?:19|20)\d{2}\b/.test(tok) ||
          /^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z.]*\s+\d{1,2}/i.test(tok) ||
          /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(tok)
        ) {
          meetDate = formatFlexibleMeetDate(tok);
        } else if (!location) {
          location = tok;
        }
      });

      const key = `${meetName}|${meetDate}|${seasonType}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      parsed.push({
        idx,
        key,
        meetName,
        location,
        meetDate,
        seasonType,
        isExisting: Boolean(compMetadataMap[key])
      });
    });

    return parsed;
  }, [massCompPasteText, massCompDefaultSeason, compMetadataMap]);

  const sortedMasterEvents = useMemo(() => {
    const list = eventsCatalog.filter(
      (ev) => ev.gender === eventsTabGender && ev.season === eventsTabSeason
    );
    if (eventsSort.key === 'default') return list;
    const mult = eventsSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (eventsSort.key === 'name') {
        return mult * a.name.localeCompare(b.name);
      }
      if (eventsSort.key === 'category') {
        return mult * a.category.localeCompare(b.category);
      }
      if (eventsSort.key === 'ccStandard') {
        const va = Number.isFinite(Number(a.ccStandard)) ? Number(a.ccStandard) : 999999;
        const vb = Number.isFinite(Number(b.ccStandard)) ? Number(b.ccStandard) : 999999;
        return mult * (va - vb);
      }
      return 0;
    });
  }, [eventsCatalog, eventsTabGender, eventsTabSeason, eventsSort]);
  // ==========================================================================
  async function handleToggleRosterActive(athlete) {
    const nextActive = !athlete.isActive;
    const nextOverride = {
      name: athlete.name,
      gender: athlete.gender,
      isActive: nextActive
    };
    setRosterOverrides((prev) => ({
      ...prev,
      [athlete.athleteId]: nextOverride
    }));
    try {
      await setDoc(doc(db, ROSTER_COLLECTION, athlete.athleteId), nextOverride, { merge: true });
    } catch (_) {}
  }

  async function handleDeleteRosterAthlete(athlete) {
    if (!athlete?.athleteId) return;
    setRosterOverrides((prev) => {
      const next = { ...prev };
      delete next[athlete.athleteId];
      return next;
    });
    const remaining = performances.filter((p) => p.athleteId !== athlete.athleteId);
    setPerformances(remaining);
    setCloudStatus('syncing');
    try {
      await deleteDoc(doc(db, ROSTER_COLLECTION, athlete.athleteId)).catch(() => {});
      if (!isFallbackMode && remaining.length !== performances.length) {
        await persistMasterChunksToFirebase(remaining, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Delete Error: ${err.message}`);
    }
  }

  async function handleSaveMasterRosterEdit(athlete) {
    const trimmedName = String(editRosterDraft.canonicalName || editRosterDraft.name || '').trim();
    if (!trimmedName) return;
    const aliasList = String(editRosterDraft.aliasesText || '')
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const nextOverride = {
      name: trimmedName,
      gender: editRosterDraft.gender,
      isActive: Boolean(editRosterDraft.isActive),
      aliases: aliasList
    };
    setRosterOverrides((prev) => ({
      ...prev,
      [athlete.athleteId]: nextOverride
    }));

    const nextNameAliases = { ...nameAliases };
    Object.entries(nextNameAliases).forEach(([k, rule]) => {
      if (rule?.targetAthleteId === athlete.athleteId) {
        delete nextNameAliases[k];
      }
    });
    for (const al of aliasList) {
      const k = normalizeNameKey(al);
      if (k && k !== normalizeNameKey(trimmedName)) {
        nextNameAliases[k] = {
          docId: `NAME_${k.replace(/\s+/g, '_')}`,
          sourceName: al,
          targetAthleteId: athlete.athleteId,
          targetName: trimmedName,
          gender: editRosterDraft.gender || 'M'
        };
      }
    }
    setNameAliases(nextNameAliases);

    const nextPerformances = performances.map((p) =>
      p.athleteId === athlete.athleteId
        ? { ...p, name: trimmedName, gender: editRosterDraft.gender, isActive: nextOverride.isActive }
        : p
    );
    setPerformances(nextPerformances);
    setEditingRosterId(null);
    setCloudStatus('syncing');
    try {
      await setDoc(doc(db, ROSTER_COLLECTION, athlete.athleteId), nextOverride, { merge: true });
      for (const rule of Object.values(nextNameAliases)) {
        if (rule.targetAthleteId === athlete.athleteId) {
          await setDoc(
            doc(db, ROSTER_COLLECTION, rule.docId),
            {
              recordType: 'NAME_ALIAS',
              sourceKey: normalizeNameKey(rule.sourceName),
              sourceName: rule.sourceName,
              targetAthleteId: rule.targetAthleteId,
              targetName: rule.targetName,
              gender: rule.gender,
              updatedAt: new Date().toISOString()
            },
            { merge: true }
          );
        }
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Sync Error: ${err.message}`);
    }
  }

  async function handleMergeRosterAthletes(sourceAthlete, targetAthleteId) {
    if (!sourceAthlete?.athleteId || !targetAthleteId) return;
    const targetAthlete = masterRosterList.find((a) => a.athleteId === targetAthleteId);
    if (!targetAthlete) return;

    setMergingInProgress(true);
    setCloudStatus('syncing');

    const sourceId = sourceAthlete.athleteId;
    const targetId = targetAthlete.athleteId;
    const targetName = targetAthlete.name;
    const targetGender = targetAthlete.gender || sourceAthlete.gender || 'M';
    const nextIsActive = Boolean(sourceAthlete.isActive || targetAthlete.isActive);

    const nextPerformances = performances.map((p) =>
      p.athleteId === sourceId
        ? {
            ...p,
            athleteId: targetId,
            name: targetName,
            gender: targetGender,
            isActive: nextIsActive
          }
        : p.athleteId === targetId
        ? { ...p, isActive: nextIsActive }
        : p
    );

    const existingTargetOverride = rosterOverrides[targetId] || {};
    const existingSourceOverride = rosterOverrides[sourceId] || {};
    const combinedAliases = Array.from(
      new Set([
        ...(Array.isArray(existingTargetOverride.aliases) ? existingTargetOverride.aliases : []),
        ...(Array.isArray(existingSourceOverride.aliases) ? existingSourceOverride.aliases : []),
        ...(normalizeNameKey(sourceAthlete.name) !== normalizeNameKey(targetName)
          ? [sourceAthlete.name]
          : [])
      ])
    );

    const nextTargetOverride = {
      name: targetName,
      gender: targetGender,
      isActive: nextIsActive,
      aliases: combinedAliases
    };

    const nextOverrides = { ...rosterOverrides, [targetId]: nextTargetOverride };
    delete nextOverrides[sourceId];

    const nextNameAliases = { ...nameAliases };
    Object.entries(nextNameAliases).forEach(([k, rule]) => {
      if (rule?.targetAthleteId === sourceId) {
        nextNameAliases[k] = {
          ...rule,
          targetAthleteId: targetId,
          targetName,
          gender: targetGender
        };
      }
    });
    const sourceNameKey = normalizeNameKey(sourceAthlete.name);
    if (sourceNameKey && sourceNameKey !== normalizeNameKey(targetName)) {
      nextNameAliases[sourceNameKey] = {
        docId: `NAME_${sourceNameKey.replace(/\s+/g, '_')}`,
        sourceName: sourceAthlete.name,
        targetAthleteId: targetId,
        targetName,
        gender: targetGender
      };
    }

    setPerformances(nextPerformances);
    setRosterOverrides(nextOverrides);
    setNameAliases(nextNameAliases);
    setMergingRosterId(null);
    setMergeTargetAthleteId('');

    try {
      await deleteDoc(doc(db, ROSTER_COLLECTION, sourceId)).catch(() => {});
      await setDoc(doc(db, ROSTER_COLLECTION, targetId), nextTargetOverride, { merge: true });
      for (const rule of Object.values(nextNameAliases)) {
        if (rule.targetAthleteId === targetId && rule.docId) {
          await setDoc(
            doc(db, ROSTER_COLLECTION, rule.docId),
            {
              recordType: 'NAME_ALIAS',
              sourceKey: normalizeNameKey(rule.sourceName),
              sourceName: rule.sourceName,
              targetAthleteId: rule.targetAthleteId,
              targetName: rule.targetName,
              gender: rule.gender,
              updatedAt: new Date().toISOString()
            },
            { merge: true }
          ).catch(() => {});
        }
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Merge Error: ${err.message}`);
    } finally {
      setMergingInProgress(false);
    }
  }

  async function handleQuickAddSingleRoster(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedName = quickAddRosterName.trim();
    if (!trimmedName) return;

    const normKey = normalizeNameKey(trimmedName);
    const existing = rosterByName.get(normKey) || null;
    const rawCustom = quickAddRosterCustomId.trim();
    const athleteId =
      existing?.athleteId ||
      (rawCustom
        ? /^\d+$/.test(rawCustom)
          ? `TFRRS_${rawCustom}`
          : rawCustom
        : `ROSTER_${normKey.toUpperCase().replace(/\s+/g, '_')}`);

    const payload = {
      name: existing?.name || trimmedName,
      gender: quickAddRosterGender,
      isActive: Boolean(quickAddRosterActive)
    };

    setSavingQuickRoster(true);
    setRosterOverrides((prev) => ({
      ...prev,
      [athleteId]: { ...(prev[athleteId] || {}), ...payload }
    }));

    try {
      await setDoc(doc(db, ROSTER_COLLECTION, athleteId), payload, { merge: true });
      setQuickAddRosterName('');
      setQuickAddRosterCustomId('');
      setRosterActionStatus(
        existing
          ? `✓ Updated existing athlete "${payload.name}" (${athleteId}).`
          : `✓ Added "${payload.name}" (${athleteId}) to Master Roster.`
      );
    } catch (err) {
      setRosterActionStatus(`Error saving athlete: ${err.message}`);
    } finally {
      setSavingQuickRoster(false);
    }
  }

  async function handleMassImportRoster() {
    if (parsedMassRosterRows.length === 0) return;
    setSyncingMassRoster(true);
    setRosterActionStatus('');

    const nextOverrides = { ...rosterOverrides };
    parsedMassRosterRows.forEach((row) => {
      nextOverrides[row.athleteId] = {
        ...(nextOverrides[row.athleteId] || {}),
        name: row.name,
        gender: row.gender,
        isActive: Boolean(row.isActive)
      };
    });
    setRosterOverrides(nextOverrides);

    try {
      const BATCH_LIMIT = 400;
      for (let i = 0; i < parsedMassRosterRows.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db);
        const slice = parsedMassRosterRows.slice(i, i + BATCH_LIMIT);
        slice.forEach((row) => {
          batch.set(
            doc(db, ROSTER_COLLECTION, row.athleteId),
            {
              name: row.name,
              gender: row.gender,
              isActive: Boolean(row.isActive)
            },
            { merge: true }
          );
        });
        await batch.commit();
      }
      const newCount = parsedMassRosterRows.filter((r) => !r.isExisting).length;
      const updatedCount = parsedMassRosterRows.length - newCount;
      setRosterActionStatus(
        `✓ Synced ${parsedMassRosterRows.length} athletes (${newCount} new, ${updatedCount} updated) to Master Roster.`
      );
      setMassRosterPasteText('');
      setShowMassRosterImporter(false);
    } catch (err) {
      setRosterActionStatus(`Mass Import Error: ${err.message}`);
    } finally {
      setSyncingMassRoster(false);
    }
  }

  async function handleSaveMasterCompetitionEdit(comp) {
    const trimmedMeet = String(editCompDraft.canonicalName || editCompDraft.meetName || '').trim();
    const trimmedLoc = String(editCompDraft.location || '').trim();
    const trimmedDate = formatFlexibleMeetDate(String(editCompDraft.meetDate || '').trim());
    const nextSeason = editCompDraft.seasonType || comp.seasonType;
    const nextLocationType = trimmedLoc
      ? editCompDraft.locationType || venueTypeByName.get(trimmedLoc) || nextSeason
      : '';
    if (!trimmedMeet) return;

    const aliasList = String(editCompDraft.aliasesText || '')
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const newKey = `${trimmedMeet}|${trimmedDate}|${nextSeason}`;
    const newMeta = {
      meetName: trimmedMeet,
      location: trimmedLoc,
      locationType: nextLocationType,
      meetDate: trimmedDate,
      seasonType: nextSeason,
      aliases: aliasList
    };

    const nextMetaMap = { ...compMetadataMap };
    if (comp.key !== newKey) delete nextMetaMap[comp.key];
    nextMetaMap[newKey] = newMeta;

    if (trimmedLoc && nextLocationType) {
      setVenueMetadataMap((prev) => ({
        ...prev,
        [trimmedLoc]: { name: trimmedLoc, venueType: nextLocationType }
      }));
    }

    const nextPerformances = performances.map((p) => {
      const pKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      if (pKey !== comp.key) return p;
      return {
        ...p,
        meetName: trimmedMeet,
        location: trimmedLoc,
        meetDate: trimmedDate,
        seasonType: nextSeason,
        seasonLabel: normalizeSeasonLabelFromDate(trimmedDate, nextSeason, p.seasonLabel)
      };
    });

    setCompMetadataMap(nextMetaMap);
    setPerformances(nextPerformances);
    setEditingCompKey(null);
    setCloudStatus('syncing');

    try {
      const oldDocId = comp.key.replace(/[\/\\#?[\]]/g, '_');
      const newDocId = newKey.replace(/[\/\\#?[\]]/g, '_');
      if (oldDocId !== newDocId) {
        await deleteDoc(doc(db, COMP_COLLECTION, oldDocId)).catch(() => {});
      }
      await setDoc(doc(db, COMP_COLLECTION, newDocId), newMeta, { merge: true });
      if (trimmedLoc && nextLocationType) {
        const venueDocId = `VENUE_${trimmedLoc.replace(/[\/\\#?[\]]/g, '_')}`;
        await setDoc(
          doc(db, COMP_COLLECTION, venueDocId),
          { recordType: 'VENUE', name: trimmedLoc, venueType: nextLocationType },
          { merge: true }
        );
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Competition Save Error: ${err.message}`);
    }
  }

  async function handleDeleteCompetition(comp) {
    if (!comp?.key) return;
    const nextMetaMap = { ...compMetadataMap };
    delete nextMetaMap[comp.key];
    const remaining = performances.filter((p) => {
      const pKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      return pKey !== comp.key;
    });

    setCompMetadataMap(nextMetaMap);
    setPerformances(remaining);
    setCloudStatus('syncing');
    try {
      const docId = comp.key.replace(/[\/\\#?[\]]/g, '_');
      await deleteDoc(doc(db, COMP_COLLECTION, docId)).catch(() => {});
      if (!isFallbackMode && remaining.length !== performances.length) {
        await persistMasterChunksToFirebase(remaining, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Delete Comp Error: ${err.message}`);
    }
  }

  async function handleMergeCompetitions(sourceComp, targetCompKey) {
    if (!sourceComp?.key || !targetCompKey || sourceComp.key === targetCompKey) return;
    const targetComp = filteredCompetitions.find((c) => c.key === targetCompKey) || null;
    const [rawTargetMeet, rawTargetDate, rawTargetSeason] = targetCompKey.split('|');
    const targetMeta = compMetadataMap[targetCompKey] || {};
    const targetMeet = String(targetComp?.meetName || targetMeta.meetName || rawTargetMeet || '').trim();
    const targetDate = String(targetComp?.meetDate || targetMeta.meetDate || rawTargetDate || '').trim();
    const targetSeason = String(targetComp?.seasonType || targetMeta.seasonType || rawTargetSeason || 'OUTDOOR').trim();
    const targetLoc = String(
      targetComp?.location || targetMeta.location || sourceComp.location || ''
    ).trim();

    if (!targetMeet) return;

    setMergingCompInProgress(true);
    setCloudStatus('syncing');

    const sourceMeta = compMetadataMap[sourceComp.key] || {};
    const combinedAliases = Array.from(
      new Set([
        ...(Array.isArray(targetMeta.aliases) ? targetMeta.aliases : []),
        ...(Array.isArray(sourceMeta.aliases) ? sourceMeta.aliases : []),
        ...(sourceComp.meetName && sourceComp.meetName !== targetMeet ? [sourceComp.meetName] : [])
      ])
    );

    const nextTargetMeta = {
      meetName: targetMeet,
      location: targetLoc,
      meetDate: targetDate,
      seasonType: targetSeason,
      aliases: combinedAliases
    };

    const nextMetaMap = { ...compMetadataMap, [targetCompKey]: nextTargetMeta };
    delete nextMetaMap[sourceComp.key];

    const nextPerformances = performances.map((p) => {
      const pKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      if (pKey === sourceComp.key) {
        return {
          ...p,
          meetName: targetMeet,
          location: targetLoc,
          meetDate: targetDate,
          seasonType: targetSeason,
          seasonLabel: normalizeSeasonLabelFromDate(targetDate, targetSeason, p.seasonLabel)
        };
      }
      if (pKey === targetCompKey && targetLoc && !p.location) {
        return { ...p, location: targetLoc };
      }
      return p;
    });

    setCompMetadataMap(nextMetaMap);
    setPerformances(nextPerformances);
    setMergingCompKey(null);
    setMergeTargetCompKey('');

    try {
      const sourceDocId = sourceComp.key.replace(/[\/\\#?[\]]/g, '_');
      const targetDocId = targetCompKey.replace(/[\/\\#?[\]]/g, '_');
      await deleteDoc(doc(db, COMP_COLLECTION, sourceDocId)).catch(() => {});
      await setDoc(doc(db, COMP_COLLECTION, targetDocId), nextTargetMeta, { merge: true });
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCompActionStatus(
        `✓ Merged "${sourceComp.meetName}" (${sourceComp.meetDate || 'no date'}) into "${targetMeet}" (${targetDate || 'no date'}).`
      );
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Merge Competition Error: ${err.message}`);
    } finally {
      setMergingCompInProgress(false);
    }
  }

  async function handleQuickAddSingleCompetition(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedMeet = quickAddCompMeetName.trim();
    if (!trimmedMeet) return;
    const trimmedLoc = quickAddCompLocation.trim();
    const trimmedDate = formatFlexibleMeetDate(quickAddCompDate.trim());
    const nextSeason = quickAddCompSeason || 'OUTDOOR';
    const nextLocType = trimmedLoc
      ? quickAddCompLocationType || venueTypeByName.get(trimmedLoc) || nextSeason
      : '';

    const key = `${trimmedMeet}|${trimmedDate}|${nextSeason}`;
    const existing = compMetadataMap[key] || {};
    const newMeta = {
      meetName: trimmedMeet,
      location: trimmedLoc || existing.location || '',
      locationType: nextLocType || existing.locationType || '',
      meetDate: trimmedDate,
      seasonType: nextSeason,
      aliases: Array.isArray(existing.aliases) ? existing.aliases : []
    };

    setSavingQuickComp(true);
    setCompMetadataMap((prev) => ({
      ...prev,
      [key]: newMeta
    }));
    if (trimmedLoc && nextLocType) {
      setVenueMetadataMap((prev) => ({
        ...prev,
        [trimmedLoc]: { name: trimmedLoc, venueType: nextLocType }
      }));
    }

    try {
      const docId = key.replace(/[\/\\#?[\]]/g, '_');
      await setDoc(doc(db, COMP_COLLECTION, docId), newMeta, { merge: true });
      if (trimmedLoc && nextLocType) {
        const venueDocId = `VENUE_${trimmedLoc.replace(/[\/\\#?[\]]/g, '_')}`;
        await setDoc(
          doc(db, COMP_COLLECTION, venueDocId),
          { recordType: 'VENUE', name: trimmedLoc, venueType: nextLocType },
          { merge: true }
        );
      }
      setQuickAddCompMeetName('');
      setQuickAddCompLocation('');
      setQuickAddCompDate('');
      setCompActionStatus(
        `✓ Saved competition "${trimmedMeet}"${trimmedDate ? ` (${trimmedDate})` : ''} to Master Competitions.`
      );
    } catch (err) {
      setCompActionStatus(`Error saving competition: ${err.message}`);
    } finally {
      setSavingQuickComp(false);
    }
  }

  async function handleMassImportCompetitions() {
    if (parsedMassCompRows.length === 0) return;
    setSyncingMassComp(true);
    setCompActionStatus('');

    const nextMetaMap = { ...compMetadataMap };
    const nextVenueMap = { ...venueMetadataMap };
    parsedMassCompRows.forEach((row) => {
      const existing = nextMetaMap[row.key] || {};
      const resolvedLoc = row.location || existing.location || '';
      const resolvedLocType = resolvedLoc
        ? existing.locationType || venueTypeByName.get(resolvedLoc) || row.seasonType
        : '';
      nextMetaMap[row.key] = {
        meetName: row.meetName,
        location: resolvedLoc,
        locationType: resolvedLocType,
        meetDate: row.meetDate,
        seasonType: row.seasonType,
        aliases: Array.isArray(existing.aliases) ? existing.aliases : []
      };
      if (resolvedLoc && resolvedLocType && !nextVenueMap[resolvedLoc]) {
        nextVenueMap[resolvedLoc] = { name: resolvedLoc, venueType: resolvedLocType };
      }
    });
    setCompMetadataMap(nextMetaMap);
    setVenueMetadataMap(nextVenueMap);

    try {
      const BATCH_LIMIT = 400;
      for (let i = 0; i < parsedMassCompRows.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db);
        const slice = parsedMassCompRows.slice(i, i + BATCH_LIMIT);
        slice.forEach((row) => {
          const docId = row.key.replace(/[\/\\#?[\]]/g, '_');
          batch.set(doc(db, COMP_COLLECTION, docId), nextMetaMap[row.key], { merge: true });
          const savedLoc = nextMetaMap[row.key]?.location;
          const savedLocType = nextMetaMap[row.key]?.locationType;
          if (savedLoc && savedLocType) {
            const vDocId = `VENUE_${savedLoc.replace(/[\/\\#?[\]]/g, '_')}`;
            batch.set(
              doc(db, COMP_COLLECTION, vDocId),
              { recordType: 'VENUE', name: savedLoc, venueType: savedLocType },
              { merge: true }
            );
          }
        });
        await batch.commit();
      }
      const newCount = parsedMassCompRows.filter((r) => !r.isExisting).length;
      const updatedCount = parsedMassCompRows.length - newCount;
      setCompActionStatus(
        `✓ Synced ${parsedMassCompRows.length} competitions (${newCount} new, ${updatedCount} updated) to Master Competitions.`
      );
      setMassCompPasteText('');
      setShowMassCompImporter(false);
    } catch (err) {
      setCompActionStatus(`Mass Import Error: ${err.message}`);
    } finally {
      setSyncingMassComp(false);
    }
  }

  async function handleQuickAddVenue(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedName = quickAddVenueName.trim();
    if (!trimmedName) return;
    const vType = quickAddVenueType || 'OUTDOOR';

    setSavingQuickVenue(true);
    setVenueMetadataMap((prev) => ({
      ...prev,
      [trimmedName]: { name: trimmedName, venueType: vType }
    }));

    try {
      const vDocId = `VENUE_${trimmedName.replace(/[\/\\#?[\]]/g, '_')}`;
      await setDoc(
        doc(db, COMP_COLLECTION, vDocId),
        { recordType: 'VENUE', name: trimmedName, venueType: vType },
        { merge: true }
      );
      setQuickAddVenueName('');
      setCompActionStatus(`✓ Saved venue "${trimmedName}" (${vType}) to Master Venues.`);
    } catch (err) {
      setCompActionStatus(`Error saving venue: ${err.message}`);
    } finally {
      setSavingQuickVenue(false);
    }
  }

  async function handleSaveVenueEdit(oldVenueName) {
    const newName = String(editVenueDraft.name || '').trim();
    const newType = editVenueDraft.venueType || 'OUTDOOR';
    if (!newName) return;

    setApplyingBulkComp(true);
    setCloudStatus('syncing');

    const updatedVenueMap = { ...venueMetadataMap };
    if (oldVenueName !== newName) delete updatedVenueMap[oldVenueName];
    updatedVenueMap[newName] = { name: newName, venueType: newType };

    const updatedMetaMap = { ...compMetadataMap };
    const changedComps = [];
    Object.entries(updatedMetaMap).forEach(([k, meta]) => {
      if (String(meta?.location || '').trim() === oldVenueName) {
        updatedMetaMap[k] = { ...meta, location: newName, locationType: newType };
        changedComps.push([k, updatedMetaMap[k]]);
      }
    });

    const nextPerformances =
      oldVenueName !== newName
        ? performances.map((p) =>
            String(p.location || '').trim() === oldVenueName ? { ...p, location: newName } : p
          )
        : performances;

    setVenueMetadataMap(updatedVenueMap);
    setCompMetadataMap(updatedMetaMap);
    if (oldVenueName !== newName) setPerformances(nextPerformances);
    setEditingVenueName(null);

    try {
      const oldDocId = `VENUE_${oldVenueName.replace(/[\/\\#?[\]]/g, '_')}`;
      const newDocId = `VENUE_${newName.replace(/[\/\\#?[\]]/g, '_')}`;
      if (oldDocId !== newDocId) {
        await deleteDoc(doc(db, COMP_COLLECTION, oldDocId)).catch(() => {});
      }
      await setDoc(
        doc(db, COMP_COLLECTION, newDocId),
        { recordType: 'VENUE', name: newName, venueType: newType },
        { merge: true }
      );
      for (const [k, meta] of changedComps) {
        const docId = k.replace(/[\/\\#?[\]]/g, '_');
        await setDoc(doc(db, COMP_COLLECTION, docId), meta, { merge: true });
      }
      if (!isFallbackMode && oldVenueName !== newName) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCompActionStatus(
        `✓ Updated venue "${newName}" (${newType})${
          changedComps.length > 0 ? ` across ${changedComps.length} meets` : ''
        }.`
      );
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Venue Save Error: ${err.message}`);
    } finally {
      setApplyingBulkComp(false);
    }
  }

  async function handleDeleteVenue(venueName) {
    if (!venueName) return;
    const updatedVenueMap = { ...venueMetadataMap };
    delete updatedVenueMap[venueName];
    setVenueMetadataMap(updatedVenueMap);
    try {
      const docId = `VENUE_${venueName.replace(/[\/\\#?[\]]/g, '_')}`;
      await deleteDoc(doc(db, COMP_COLLECTION, docId)).catch(() => {});
      setCompActionStatus(`✓ Removed "${venueName}" from Master Venues.`);
    } catch (_) {}
  }

  async function handleRenameCompetitionSeries(seriesItem, rawNewSeriesName) {
    const newSeriesName = String(rawNewSeriesName || '').trim();
    if (!newSeriesName || newSeriesName === seriesItem.seriesName) {
      setEditingSeriesName(null);
      return;
    }

    setApplyingBulkComp(true);
    setCloudStatus('syncing');

    const editionKeySet = new Set(seriesItem.editions.map((ed) => ed.key));
    const updatedMetaMap = { ...compMetadataMap };
    const keyRemaps = [];

    seriesItem.editions.forEach((ed) => {
      const existing = updatedMetaMap[ed.key] || {};
      const leadingYearMatch = ed.meetName.match(/^((?:19|20)\d{2}\s*[-–:]?\s*)/);
      const trailingYearMatch = ed.meetName.match(/(\s+(?:19|20)\d{2})$/);
      const updatedMeetName = leadingYearMatch
        ? `${leadingYearMatch[1]}${newSeriesName}`
        : trailingYearMatch
        ? `${newSeriesName}${trailingYearMatch[1]}`
        : newSeriesName;

      const newKey = `${updatedMeetName}|${ed.meetDate}|${ed.seasonType}`;
      if (ed.key !== newKey) delete updatedMetaMap[ed.key];
      updatedMetaMap[newKey] = {
        meetName: updatedMeetName,
        location: ed.location || existing.location || '',
        locationType: existing.locationType || '',
        meetDate: ed.meetDate,
        seasonType: ed.seasonType,
        aliases: Array.from(
          new Set([
            ...(Array.isArray(existing.aliases) ? existing.aliases : []),
            ...(ed.meetName !== updatedMeetName ? [ed.meetName] : [])
          ])
        )
      };
      keyRemaps.push({
        oldKey: ed.key,
        newKey,
        updatedMeetName,
        meta: updatedMetaMap[newKey]
      });
    });

    const remapByOldKey = new Map(keyRemaps.map((r) => [r.oldKey, r.updatedMeetName]));
    const nextPerformances = performances.map((p) => {
      const pKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      if (!editionKeySet.has(pKey)) return p;
      return {
        ...p,
        meetName: remapByOldKey.get(pKey) || newSeriesName
      };
    });

    setCompMetadataMap(updatedMetaMap);
    setPerformances(nextPerformances);
    setEditingSeriesName(null);

    try {
      for (const item of keyRemaps) {
        const oldDocId = item.oldKey.replace(/[\/\\#?[\]]/g, '_');
        const newDocId = item.newKey.replace(/[\/\\#?[\]]/g, '_');
        if (oldDocId !== newDocId) {
          await deleteDoc(doc(db, COMP_COLLECTION, oldDocId)).catch(() => {});
        }
        await setDoc(doc(db, COMP_COLLECTION, newDocId), item.meta, { merge: true });
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCompActionStatus(
        `✓ Standardized series "${seriesItem.seriesName}" → "${newSeriesName}" across ${keyRemaps.length} edition(s).`
      );
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Series Rename Error: ${err.message}`);
    } finally {
      setApplyingBulkComp(false);
    }
  }

  async function handleSyncImportToFirebase() {
    if (parsedImportRows.length === 0) return;
    setSyncingSheets(true);
    setSheetsSyncProgress('Reconciling imported rows against existing database...');
    setCloudStatus('syncing');

    try {
      const mergedByKey = new Map();
      if (!isFallbackMode) {
        performances.forEach((p) => {
          const naturalKey = `${p.athleteId}|${p.meetDate}|${p.eventId}|${p.round || 'FINAL'}|${
            p.markDisplay
          }|${p.multiParent ? `MULTI_${p.multiParent}` : 'OPEN'}`;
          mergedByKey.set(naturalKey, p);
        });
      }

      parsedImportRows.forEach((row) => {
        const {
          resolvedAthleteId,
          matchedName,
          isReconciled,
          ...cleanRow
        } = row;
        const finalAthleteId = resolvedAthleteId || cleanRow.athleteId;
        const finalName = matchedName || cleanRow.name;
        const naturalKey = `${finalAthleteId}|${cleanRow.meetDate}|${cleanRow.eventId}|${
          cleanRow.round || 'FINAL'
        }|${cleanRow.markDisplay}|${
          cleanRow.multiParent ? `MULTI_${cleanRow.multiParent}` : 'OPEN'
        }`;
        mergedByKey.set(naturalKey, {
          ...cleanRow,
          athleteId: finalAthleteId,
          name: finalName
        });
      });

      const mergedAll = Array.from(mergedByKey.values());
      setSheetsSyncProgress(
        `Writing ${mergedAll.length.toLocaleString()} total records to Firestore chunks...`
      );
      await persistMasterChunksToFirebase(mergedAll, isFallbackMode ? null : performances);

      setSheetsSyncProgress(
        `✓ Synced ${parsedImportRows.length.toLocaleString()} staged rows (${mergedAll.length.toLocaleString()} total in DB).`
      );
      setSheetsPasteText('');
      setPreTfrrsText('');
      setAliasOverrides({});
      await fetchFromFirebase();
    } catch (err) {
      setCloudStatus('error');
      setSheetsSyncProgress(`Sync Error: ${err.message}`);
    } finally {
      setSyncingSheets(false);
    }
  }

  async function handleBulkApplyCompetitionUpdates() {
    const keysToUpdate = Object.keys(selectedCompKeys).filter((k) => selectedCompKeys[k]);
    if (keysToUpdate.length === 0) return;
    const nextLoc = bulkCompLocation.trim();
    const nextLocType = bulkCompLocationType.trim();
    const nextMeet = bulkCompMeetName.trim();
    if (!nextLoc && !nextMeet && !nextLocType) return;

    setApplyingBulkComp(true);
    setCloudStatus('syncing');

    const selectedSet = new Set(keysToUpdate);
    const updatedMetaMap = { ...compMetadataMap };
    const updatedVenueMap = { ...venueMetadataMap };

    keysToUpdate.forEach((oldKey) => {
      const [oldMeet, oldDate, oldSeason] = oldKey.split('|');
      const existing = updatedMetaMap[oldKey] || {};
      const finalMeet = nextMeet || oldMeet;
      const finalLoc = nextLoc || existing.location || '';
      const finalLocType = finalLoc
        ? nextLocType || existing.locationType || venueTypeByName.get(finalLoc) || oldSeason
        : '';
      const newKey = `${finalMeet}|${oldDate}|${oldSeason}`;
      if (oldKey !== newKey) delete updatedMetaMap[oldKey];
      updatedMetaMap[newKey] = {
        meetName: finalMeet,
        location: finalLoc,
        locationType: finalLocType,
        meetDate: oldDate,
        seasonType: oldSeason,
        aliases: existing.aliases || []
      };
      if (finalLoc && finalLocType) {
        updatedVenueMap[finalLoc] = { name: finalLoc, venueType: finalLocType };
      }
    });

    const nextPerformances = performances.map((p) => {
      const pKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      if (!selectedSet.has(pKey)) return p;
      return {
        ...p,
        meetName: nextMeet || p.meetName,
        location: nextLoc || p.location || ''
      };
    });

    setCompMetadataMap(updatedMetaMap);
    setVenueMetadataMap(updatedVenueMap);
    setPerformances(nextPerformances);
    setSelectedCompKeys({});
    setBulkCompLocation('');
    setBulkCompLocationType('');
    setBulkCompMeetName('');

    try {
      for (const oldKey of keysToUpdate) {
        const [oldMeet, oldDate, oldSeason] = oldKey.split('|');
        const finalMeet = nextMeet || oldMeet;
        const newKey = `${finalMeet}|${oldDate}|${oldSeason}`;
        const oldDocId = oldKey.replace(/[\/\\#?[\]]/g, '_');
        const newDocId = newKey.replace(/[\/\\#?[\]]/g, '_');
        if (oldDocId !== newDocId) {
          await deleteDoc(doc(db, COMP_COLLECTION, oldDocId)).catch(() => {});
        }
        await setDoc(doc(db, COMP_COLLECTION, newDocId), updatedMetaMap[newKey], { merge: true });
        const savedLoc = updatedMetaMap[newKey]?.location;
        const savedLocType = updatedMetaMap[newKey]?.locationType;
        if (savedLoc && savedLocType) {
          const vDocId = `VENUE_${savedLoc.replace(/[\/\\#?[\]]/g, '_')}`;
          await setDoc(
            doc(db, COMP_COLLECTION, vDocId),
            { recordType: 'VENUE', name: savedLoc, venueType: savedLocType },
            { merge: true }
          );
        }
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Bulk Comp Error: ${err.message}`);
    } finally {
      setApplyingBulkComp(false);
    }
  }

  async function handleMergeLocations() {
    const src = mergeSourceVenue.trim();
    const dst = mergeTargetVenue.trim();
    if (!src || !dst || src === dst) return;
    const dstType =
      mergeTargetVenueType ||
      venueTypeByName.get(dst) ||
      venueTypeByName.get(src) ||
      'OUTDOOR';

    setApplyingBulkComp(true);
    setCloudStatus('syncing');

    const updatedMetaMap = { ...compMetadataMap };
    const changedMetaEntries = [];
    Object.entries(updatedMetaMap).forEach(([k, meta]) => {
      if (String(meta?.location || '').trim() === src) {
        updatedMetaMap[k] = { ...meta, location: dst, locationType: dstType };
        changedMetaEntries.push([k, updatedMetaMap[k]]);
      }
    });

    const updatedVenueMap = { ...venueMetadataMap, [dst]: { name: dst, venueType: dstType } };
    delete updatedVenueMap[src];

    const nextPerformances = performances.map((p) =>
      String(p.location || '').trim() === src ? { ...p, location: dst } : p
    );

    setCompMetadataMap(updatedMetaMap);
    setVenueMetadataMap(updatedVenueMap);
    setPerformances(nextPerformances);
    setMergeSourceVenue('');
    setMergeTargetVenue('');
    setMergeTargetVenueType('');

    try {
      const srcVenueDocId = `VENUE_${src.replace(/[\/\\#?[\]]/g, '_')}`;
      const dstVenueDocId = `VENUE_${dst.replace(/[\/\\#?[\]]/g, '_')}`;
      await deleteDoc(doc(db, COMP_COLLECTION, srcVenueDocId)).catch(() => {});
      await setDoc(
        doc(db, COMP_COLLECTION, dstVenueDocId),
        { recordType: 'VENUE', name: dst, venueType: dstType },
        { merge: true }
      );
      for (const [k, meta] of changedMetaEntries) {
        const docId = k.replace(/[\/\\#?[\]]/g, '_');
        await setDoc(doc(db, COMP_COLLECTION, docId), meta, { merge: true });
      }
      if (!isFallbackMode) {
        await persistMasterChunksToFirebase(nextPerformances, performances);
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Merge Venue Error: ${err.message}`);
    } finally {
      setApplyingBulkComp(false);
    }
  }

  async function handleSaveEventEdit(ev) {
    const trimmedName = String(editEventDraft.name || ev.name).trim();
    if (!trimmedName) return;
    const rawDisplay = String(editEventDraft.ccDisplay || '').trim();
    const parsedStd = rawDisplay ? parseMarkValue(rawDisplay, ev.type || 'TRACK') : null;
    const updatedEv = {
      ...ev,
      name: trimmedName,
      category: editEventDraft.category || ev.category,
      ccDisplay: rawDisplay || null,
      ccStandard: parsedStd ? parsedStd.sortValue : ev.ccStandard || null
    };
    setEventsCatalog((prev) =>
      prev.map((item) =>
        item.gender === ev.gender && item.eventId === ev.eventId ? updatedEv : item
      )
    );
    setEditingEventKey(null);
    const docId = `${ev.gender}_${ev.eventId}`;
    try {
      await setDoc(doc(db, EVENTS_COLLECTION, docId), updatedEv, { merge: true });
    } catch (_) {}
  }

  async function handleDeleteEvent(ev) {
    setEventsCatalog((prev) =>
      prev.filter((item) => !(item.gender === ev.gender && item.eventId === ev.eventId))
    );
    const docId = `${ev.gender}_${ev.eventId}`;
    try {
      await deleteDoc(doc(db, EVENTS_COLLECTION, docId)).catch(() => {});
      await deleteDoc(doc(db, STANDARDS_COLLECTION, docId)).catch(() => {});
    } catch (_) {}
  }

  async function handleSaveStandardEdit(ev) {
    const rawDisplay = editStandardDraft.ccDisplay.trim();
    const rawNumeric = parseFloat(editStandardDraft.ccStandard);
    let resolvedNumeric = Number.isFinite(rawNumeric) && rawNumeric > 0 ? rawNumeric : null;

    if (resolvedNumeric === null && rawDisplay) {
      const parsed = parseMarkValue(rawDisplay, ev.type || 'TRACK');
      if (parsed && Number.isFinite(parsed.sortValue) && parsed.sortValue > 0) {
        resolvedNumeric = parsed.sortValue;
      }
    }

    const updatedEvent = {
      ...ev,
      ccDisplay: rawDisplay || null,
      ccStandard: resolvedNumeric,
      ncaaNote: editStandardDraft.ncaaNote.trim() || null
    };

    setEventsCatalog((prev) =>
      prev.map((item) =>
        item.gender === ev.gender && item.eventId === ev.eventId ? updatedEvent : item
      )
    );
    setEditingStandardKey(null);

    const docId = `${ev.gender}_${ev.eventId}`;
    setCloudStatus('syncing');
    try {
      await setDoc(
        doc(db, STANDARDS_COLLECTION, docId),
        {
          eventId: ev.eventId,
          gender: ev.gender,
          season: ev.season,
          ccDisplay: updatedEvent.ccDisplay,
          ccStandard: updatedEvent.ccStandard,
          ncaaNote: updatedEvent.ncaaNote
        },
        { merge: true }
      );
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Standard Save Error: ${err.message}`);
    }
  }

  async function handleClearStandard(ev) {
    const updatedEvent = {
      ...ev,
      ccDisplay: null,
      ccStandard: null,
      ncaaNote: null
    };
    setEventsCatalog((prev) =>
      prev.map((item) =>
        item.gender === ev.gender && item.eventId === ev.eventId ? updatedEvent : item
      )
    );
    if (editingStandardKey === `${ev.gender}-${ev.eventId}`) {
      setEditingStandardKey(null);
    }

    const docId = `${ev.gender}_${ev.eventId}`;
    setCloudStatus('syncing');
    try {
      await setDoc(
        doc(db, STANDARDS_COLLECTION, docId),
        {
          eventId: ev.eventId,
          gender: ev.gender,
          season: ev.season,
          ccDisplay: null,
          ccStandard: null,
          ncaaNote: null
        },
        { merge: true }
      );
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudSourceDetail(`Standard Clear Error: ${err.message}`);
    }
  }

  // Import & Reconcile Staged Rows (19-Column & 21-Column Sheets TSV or Pre-TFRRS Archival)
  const parsedImportRows = useMemo(() => {
    const specialtyEventIds = new Set([
      'IN_55M',
      'IN_55H',
      'IN_300M',
      'IN_500M',
      'IN_600M',
      'IN_1000M',
      'IN_1500M',
      'OUT_1500M',
      'OUT_MILE',
      'OUT_3000M',
      'IN_4X200',
      'OUT_4X200',
      'IN_4X800',
      'OUT_4X800',
      'IN_4X1600',
      'IN_SMR',
      'OUT_SMR',
      'OUT_DMR',
      'XC_1.24MI',
      'XC_3K',
      'XC_3.4MI',
      'XC_4MI',
      'XC_5MI',
      'XC_10K'
    ]);

    let rawRows = [];
    if (importMode === 'sheets') {
      rawRows = parseMasterTsv(sheetsPasteText);
      if (nonTradOnlyImport) {
        rawRows = rawRows.filter((r) => specialtyEventIds.has(r.eventId));
      }
    } else if (importMode === 'ai_single_meet') {
      rawRows = aiSingleStagedRows;
    } else {
      const evMeta = eventsCatalog.find(
        (ev) => ev.gender === preTfrrsGender && ev.eventId === preTfrrsEventId
      );
      rawRows = parsePreTfrrsArchivalText(preTfrrsText, {
        gender: preTfrrsGender,
        seasonType: preTfrrsSeason,
        eventMeta: evMeta
      });
    }

    return rawRows.map((row) => {
      const evResolved = resolveEventAlias(row.eventName, row.eventId, row.gender);
      const manualEvId = importEventOverrides[row.id];
      const manualEvMeta = manualEvId
        ? eventsCatalog.find(
            (ev) =>
              ev.gender === row.gender &&
              ev.season === row.seasonType &&
              ev.eventId === manualEvId
          )
        : null;
      const overrideId = aliasOverrides[row.id];
      const byRoster = rosterByName.get(normalizeNameKey(row.name));
      const matchedAth = overrideId
        ? masterRosterList.find((a) => a.athleteId === overrideId)
        : byRoster;

      const finalEvId = manualEvMeta ? manualEvMeta.eventId : evResolved.eventId;
      const baseEvName = manualEvMeta ? manualEvMeta.name : evResolved.eventName;
      const finalEvName =
        row.multiParent && !baseEvName.includes(`(${row.multiParent})`)
          ? `${baseEvName} (${row.multiParent})`
          : baseEvName;

      return {
        ...row,
        eventId: finalEvId,
        eventName: finalEvName,
        resolvedAthleteId: matchedAth?.athleteId || row.athleteId,
        matchedName: matchedAth?.name || row.name,
        isReconciled: Boolean(matchedAth)
      };
    });
  }, [
    importMode,
    sheetsPasteText,
    nonTradOnlyImport,
    aiSingleStagedRows,
    preTfrrsText,
    preTfrrsGender,
    preTfrrsSeason,
    preTfrrsEventId,
    eventsCatalog,
    eventAliases,
    importEventOverrides,
    aliasOverrides,
    rosterByName,
    masterRosterList
  ]);

  // Filtered Committed DB Rows
  const filteredCommittedDb = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    const list = effectivePerformances.filter((p) => {
      if (dbSeasonFilter !== 'ALL' && p.seasonType !== dbSeasonFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.eventName} ${p.markDisplay} ${p.meetName} ${p.meetDate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const mult = dbSort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (dbSort.key === 'name') return mult * String(a.name || '').localeCompare(String(b.name || ''));
      if (dbSort.key === 'gender') return mult * String(a.gender || '').localeCompare(String(b.gender || ''));
      if (dbSort.key === 'seasonType')
        return mult * String(a.seasonType || '').localeCompare(String(b.seasonType || ''));
      if (dbSort.key === 'eventName')
        return mult * String(a.eventName || '').localeCompare(String(b.eventName || ''));
      if (dbSort.key === 'sortValue') return mult * (Number(a.sortValue || 0) - Number(b.sortValue || 0));
      if (dbSort.key === 'meetName')
        return mult * String(a.meetName || '').localeCompare(String(b.meetName || ''));
      if (dbSort.key === 'place') return mult * String(a.place || '').localeCompare(String(b.place || ''));
      const da = Date.parse(String(a.meetDate || '').replace(/(\b[A-Za-z]+\.?\s+\d{1,2})\s*-\s*\d{1,2}/, '$1'));
      const dbDate = Date.parse(
        String(b.meetDate || '').replace(/(\b[A-Za-z]+\.?\s+\d{1,2})\s*-\s*\d{1,2}/, '$1')
      );
      if (Number.isFinite(da) && Number.isFinite(dbDate)) return mult * (da - dbDate);
      return mult * String(a.meetDate || '').localeCompare(String(b.meetDate || ''));
    });
  }, [effectivePerformances, dbSearch, dbSeasonFilter, dbSort]);

  // Duplicate Scanner Clusters
  const duplicateClusters = useMemo(() => {
    const groups = new Map();
    effectivePerformances.forEach((p) => {
      const athKey = p.athleteId || normalizeNameKey(p.name) || p.name;
      const markPart = exactMarkDuplicatesOnly ? `|${p.markDisplay}` : '';
      const key = `${athKey}|${p.eventId}|${p.round || 'Finals'}|${p.meetDate}${markPart}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });
    const clusters = [];
    groups.forEach((rows, key) => {
      if (rows.length > 1 && !dismissedDuplicateKeys[key]) {
        clusters.push({ key, rows });
      }
    });
    return clusters;
  }, [effectivePerformances, exactMarkDuplicatesOnly, dismissedDuplicateKeys]);

  async function handleDismissDuplicateCluster(clusterKey) {
    const docId = `DUP_${clusterKey.replace(/[\/\\#?[\]]/g, '_')}`;
    setDismissedDuplicateKeys((prev) => ({
      ...prev,
      [clusterKey]: { docId, clusterKey }
    }));
    try {
      await setDoc(
        doc(db, COMP_COLLECTION, docId),
        { recordType: 'DISMISSED_DUP', clusterKey, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    } catch (_) {}
  }

  async function handleRestoreDismissedDuplicates() {
    const entries = Object.values(dismissedDuplicateKeys);
    setDismissedDuplicateKeys({});
    for (const item of entries) {
      if (item?.docId) {
        await deleteDoc(doc(db, COMP_COLLECTION, item.docId)).catch(() => {});
      }
    }
  }

  async function handleSaveCommittedRowEdit(row) {
    const nextGender = editDbDraft.gender || row.gender;
    const nextSeasonType = editDbDraft.seasonType || row.seasonType;
    const chosenEvId = String(editDbDraft.eventId || row.eventId || '').trim();
    const chosenCatalogEv =
      eventsCatalog.find(
        (ev) => ev.gender === nextGender && ev.season === nextSeasonType && ev.eventId === chosenEvId
      ) ||
      eventsCatalog.find((ev) => ev.gender === nextGender && ev.eventId === chosenEvId) ||
      null;

    const rawDraftEvName = String(editDbDraft.eventName ?? row.eventName).trim();
    const canonicalEv = chosenCatalogEv
      ? {
          eventId: chosenCatalogEv.eventId,
          eventName: chosenCatalogEv.name,
          seasonType: chosenCatalogEv.season
        }
      : canonicalizeImportedEvent(chosenEvId, rawDraftEvName, nextGender, nextSeasonType);

    const nextMark = String(editDbDraft.markDisplay ?? row.markDisplay).trim();
    const meta =
      chosenCatalogEv ||
      eventsCatalog.find((ev) => ev.gender === nextGender && ev.eventId === canonicalEv.eventId);
    const parsed = parseMarkValue(nextMark, meta?.type || 'TRACK');
    const nextWind = String(editDbDraft.wind ?? row.wind ?? '').trim();
    const nextRound = normalizeRoundLabel(editDbDraft.round ?? row.round);
    const finalEventName =
      row.multiParent && !canonicalEv.eventName.includes(`(${row.multiParent})`)
        ? `${canonicalEv.eventName} (${row.multiParent})`
        : canonicalEv.eventName;

    const nextPerformances = performances.map((p) => {
      if (p.id !== row.id) return p;
      return {
        ...p,
        meetDate: formatFlexibleMeetDate(String(editDbDraft.meetDate ?? p.meetDate).trim()),
        name: String(editDbDraft.name ?? p.name).trim(),
        gender: nextGender,
        seasonType: nextSeasonType,
        seasonLabel: normalizeSeasonLabelFromDate(
          String(editDbDraft.meetDate ?? p.meetDate).trim(),
          nextSeasonType,
          p.seasonLabel
        ),
        eventId: canonicalEv.eventId,
        eventName: finalEventName,
        round: nextRound,
        markDisplay: parsed ? parsed.markDisplay : nextMark,
        secondaryDisplay: parsed ? parsed.secondaryDisplay : p.secondaryDisplay,
        sortValue: parsed ? parsed.sortValue : p.sortValue,
        wind: nextWind,
        isWindAided: nextWind !== '' && parseFloat(nextWind) > 2.0,
        meetName: String(editDbDraft.meetName ?? p.meetName).trim(),
        place: String(editDbDraft.place ?? p.place).trim()
      };
    });
    setPerformances(nextPerformances);
    setEditingDbRowId(null);
    if (!isFallbackMode) {
      setCloudStatus('syncing');
      try {
        await persistMasterChunksToFirebase(nextPerformances, performances);
        setCloudStatus('synced');
      } catch (err) {
        setCloudStatus('error');
        setCloudSourceDetail(`Edit Error: ${err.message}`);
      }
    }
  }

  async function handleDeleteCommittedRow(rowId) {
    const remaining = performances.filter((p) => p.id !== rowId);
    setPerformances(remaining);
    if (!isFallbackMode) {
      setCloudStatus('syncing');
      try {
        await persistMasterChunksToFirebase(remaining, performances);
        setCloudStatus('synced');
      } catch (err) {
        setCloudStatus('error');
        setCloudSourceDetail(`Delete Error: ${err.message}`);
      }
    }
  }

  // Section 2 Record Book Active Event & Leaderboard
  const filteredEvents = useMemo(() => {
    return eventsCatalog.filter((ev) => {
      if (ev.gender !== gender || ev.season !== season) return false;
      if (category !== 'ALL' && ev.category !== category) return false;
      return true;
    });
  }, [eventsCatalog, gender, season, category]);

  const markCountByEventId = useMemo(() => {
    const counts = new Map();
    effectivePerformances.forEach((p) => {
      if (p.gender !== gender || p.seasonType !== season) return;
      counts.set(p.eventId, (counts.get(p.eventId) || 0) + 1);
    });
    return counts;
  }, [effectivePerformances, gender, season]);

  useEffect(() => {
    if (filteredEvents.length > 0 && !filteredEvents.some((ev) => ev.eventId === eventId)) {
      setEventId(filteredEvents[0].eventId);
    }
  }, [filteredEvents, eventId]);

  const activeEventMeta = useMemo(() => {
    return (
      filteredEvents.find((ev) => ev.eventId === eventId) ||
      filteredEvents[0] ||
      eventsCatalog[0]
    );
  }, [filteredEvents, eventId, eventsCatalog]);

  const { rows, schoolRecord, freshmanRecord } = useMemo(
    () =>
      computeRecordBook({
        performances: effectivePerformances,
        eventMeta: activeEventMeta,
        scope,
        windLegalOnly,
        currentSeasonOnly,
        currentYear: CURRENT_SEASON_YEAR,
        limit: topLimit
      }),
    [effectivePerformances, activeEventMeta, scope, windLegalOnly, currentSeasonOnly, topLimit]
  );

  // Available season labels (normalized so "5/2/2026 Outdoor" merges cleanly into "2026 Outdoor")
  const availableSeasonLabels = useMemo(() => {
    const counts = new Map();
    effectivePerformances.forEach((p) => {
      const rawLbl = String(p.seasonLabel || '').trim();
      const normLbl = normalizeSeasonLabelFromDate(p.meetDate, p.seasonType, rawLbl) || rawLbl;
      if (!normLbl) return;
      counts.set(normLbl, (counts.get(normLbl) || 0) + 1);
    });
    const seasonRank = (lbl) => {
      const yrMatch = lbl.match(/\b(19\d{2}|20\d{2})\b/);
      const yr = yrMatch ? parseInt(yrMatch[1], 10) : 0;
      const typeOrder = /outdoor/i.test(lbl) ? 3 : /indoor/i.test(lbl) ? 2 : /cross/i.test(lbl) ? 1 : 0;
      return yr * 10 + typeOrder;
    };
    return Array.from(counts.keys()).sort((a, b) => seasonRank(b) - seasonRank(a));
  }, [effectivePerformances]);

  useEffect(() => {
    if (!selectedExportSeason && availableSeasonLabels.length > 0) {
      setSelectedExportSeason(availableSeasonLabels[0]);
    }
  }, [availableSeasonLabels, selectedExportSeason]);

  const seasonBestsExportData = useMemo(() => {
    const targetSeason = selectedExportSeason || availableSeasonLabels[0] || '';
    if (!targetSeason) return { text: '', athleteCount: 0, eventMarkCount: 0 };

    const eventMetaMap = new Map();
    eventsCatalog.forEach((ev) => eventMetaMap.set(`${ev.gender}|${ev.eventId}`, ev));

    const seasonMarks = effectivePerformances.filter((p) => {
      const normLbl =
        normalizeSeasonLabelFromDate(p.meetDate, p.seasonType, p.seasonLabel) ||
        String(p.seasonLabel || '').trim();
      if (normLbl !== targetSeason) return false;
      if (exportGenderFilter !== 'ALL' && p.gender !== exportGenderFilter) return false;
      if (windLegalOnly && p.isWindAided) return false;
      return Number.isFinite(Number(p.sortValue)) && Number(p.sortValue) > 0;
    });

    const byAthlete = new Map();
    seasonMarks.forEach((m) => {
      const athKey = m.athleteId || normalizeNameKey(m.name) || m.name;
      if (!byAthlete.has(athKey)) {
        byAthlete.set(athKey, {
          athleteId: athKey,
          name: m.name,
          gender: m.gender,
          bestByEvent: new Map()
        });
      }
      const athEntry = byAthlete.get(athKey);
      const evKey = `${m.eventId}|${m.multiParent || 'OPEN'}`;
      const meta = eventMetaMap.get(`${m.gender}|${m.eventId}`);
      const isDesc =
        meta?.type === 'FIELD' ||
        meta?.type === 'MULTI' ||
        /m$/.test(String(m.markDisplay || '')) ||
        /pts/i.test(String(m.secondaryDisplay || ''));

      const prev = athEntry.bestByEvent.get(evKey);
      if (!prev || (isDesc ? m.sortValue > prev.sortValue : m.sortValue < prev.sortValue)) {
        athEntry.bestByEvent.set(evKey, m);
      }
    });

    const getLastNameSortKey = (fullName) => {
      const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
      if (parts.length <= 1) return (parts[0] || '').toLowerCase();
      return `${parts[parts.length - 1].toLowerCase()}, ${parts.slice(0, -1).join(' ').toLowerCase()}`;
    };

    const sortedAthletes = Array.from(byAthlete.values()).sort((a, b) =>
      getLastNameSortKey(a.name).localeCompare(getLastNameSortKey(b.name))
    );

    const blocks = [];
    let totalBestMarks = 0;

    sortedAthletes.forEach((ath) => {
      const eventRows = Array.from(ath.bestByEvent.values()).sort((a, b) =>
        String(a.eventName || '').localeCompare(String(b.eventName || ''))
      );
      if (eventRows.length === 0) return;

      const lines = [`${ath.name.toUpperCase()} (${targetSeason.toUpperCase()})`];
      eventRows.forEach((evRow) => {
        totalBestMarks += 1;
        const windPart = evRow.wind ? `, ${evRow.wind}w` : '';
        const datePart = evRow.meetDate ? ` (${evRow.meetDate}${windPart})` : windPart ? ` (${evRow.wind}w)` : '';
        lines.push(`- ${evRow.eventName}: ${evRow.markDisplay}${datePart}`);
      });
      blocks.push(lines.join('\n'));
    });

    return {
      text: blocks.join('\n\n'),
      athleteCount: sortedAthletes.length,
      eventMarkCount: totalBestMarks
    };
  }, [
    selectedExportSeason,
    availableSeasonLabels,
    effectivePerformances,
    exportGenderFilter,
    windLegalOnly,
    eventsCatalog
  ]);

  function handleDownloadSeasonBestsTxt() {
    if (!seasonBestsExportData.text) return;
    const slug = (selectedExportSeason || 'season')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const genderSlug = exportGenderFilter === 'ALL' ? 'all' : exportGenderFilter.toLowerCase();
    const blob = new Blob([seasonBestsExportData.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gettysburg_${slug}_${genderSlug}_season_bests.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Course / Meet-Series Top-20 Lists (e.g. XC Course Top 20 or Centennial Conference Top 20)
  const availableCoursesAndSeries = useMemo(() => {
    const locationCounts = new Map();
    const seriesCounts = new Map();

    effectivePerformances.forEach((p) => {
      const compKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      const loc = String(p.location || compMetadataMap[compKey]?.location || '').trim();
      if (loc) {
        locationCounts.set(loc, (locationCounts.get(loc) || 0) + 1);
      }
      const series = deriveMeetSeriesName(p.meetName);
      if (series) {
        seriesCounts.set(series, (seriesCounts.get(series) || 0) + 1);
      }
    });

    const locations = Array.from(locationCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));

    const seriesList = Array.from(seriesCounts.entries())
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));

    return { locations, seriesList };
  }, [effectivePerformances, compMetadataMap]);

  useEffect(() => {
    const options =
      courseFilterMode === 'LOCATION'
        ? availableCoursesAndSeries.locations
        : availableCoursesAndSeries.seriesList;
    if (options.length > 0 && !options.some((o) => o.name === selectedCourseOrSeries)) {
      setSelectedCourseOrSeries(options[0].name);
    } else if (options.length === 0 && selectedCourseOrSeries !== '') {
      setSelectedCourseOrSeries('');
    }
  }, [courseFilterMode, availableCoursesAndSeries, selectedCourseOrSeries]);

  const courseSeriesEventOptions = useMemo(() => {
    if (!selectedCourseOrSeries) {
      return eventsCatalog.filter((ev) => ev.gender === courseGenderFilter);
    }
    const matchingPerfEventIds = new Set();
    effectivePerformances.forEach((p) => {
      if (p.gender !== courseGenderFilter) return;
      const compKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      const loc = String(p.location || compMetadataMap[compKey]?.location || '').trim();
      const series = deriveMeetSeriesName(p.meetName);
      const matchesTarget =
        courseFilterMode === 'LOCATION'
          ? loc === selectedCourseOrSeries
          : series === selectedCourseOrSeries;
      if (matchesTarget && p.eventId) {
        matchingPerfEventIds.add(p.eventId);
      }
    });

    const filtered = eventsCatalog.filter(
      (ev) => ev.gender === courseGenderFilter && matchingPerfEventIds.has(ev.eventId)
    );
    return filtered.length > 0
      ? filtered
      : eventsCatalog.filter((ev) => ev.gender === courseGenderFilter);
  }, [
    selectedCourseOrSeries,
    courseFilterMode,
    courseGenderFilter,
    effectivePerformances,
    compMetadataMap,
    eventsCatalog
  ]);

  useEffect(() => {
    if (
      courseSeriesEventOptions.length > 0 &&
      !courseSeriesEventOptions.some((ev) => ev.eventId === courseEventId)
    ) {
      const preferredXc = courseSeriesEventOptions.find((ev) =>
        courseGenderFilter === 'W' ? ev.eventId === 'XC_6K' : ev.eventId === 'XC_8K'
      );
      setCourseEventId(preferredXc ? preferredXc.eventId : courseSeriesEventOptions[0].eventId);
    }
  }, [courseSeriesEventOptions, courseEventId, courseGenderFilter]);

  const courseSeriesTop20 = useMemo(() => {
    if (!selectedCourseOrSeries) return { rows: [], eventMeta: null, totalPoolCount: 0 };
    const eventMeta =
      eventsCatalog.find(
        (ev) => ev.gender === courseGenderFilter && ev.eventId === courseEventId
      ) || courseSeriesEventOptions[0];
    if (!eventMeta) return { rows: [], eventMeta: null, totalPoolCount: 0 };

    const matchingPool = effectivePerformances.filter((p) => {
      const compKey = `${String(p.meetName || '').trim()}|${String(p.meetDate || '').trim()}|${String(
        p.seasonType || 'OUTDOOR'
      ).trim()}`;
      const loc = String(p.location || compMetadataMap[compKey]?.location || '').trim();
      const series = deriveMeetSeriesName(p.meetName);
      const matchesTarget =
        courseFilterMode === 'LOCATION'
          ? loc === selectedCourseOrSeries
          : series === selectedCourseOrSeries;
      return matchesTarget;
    });

    const book = computeRecordBook({
      performances: matchingPool,
      eventMeta,
      scope: courseScope,
      windLegalOnly,
      currentSeasonOnly: false,
      currentYear: CURRENT_SEASON_YEAR,
      limit: 20
    });

    return {
      rows: book.rows,
      eventMeta,
      totalPoolCount: matchingPool.filter(
        (p) => p.gender === courseGenderFilter && p.eventId === eventMeta.eventId
      ).length
    };
  }, [
    selectedCourseOrSeries,
    courseFilterMode,
    courseGenderFilter,
    courseEventId,
    courseSeriesEventOptions,
    courseScope,
    windLegalOnly,
    effectivePerformances,
    compMetadataMap,
    eventsCatalog
  ]);

  function handleCopyCourseSeriesHtml() {
    if (courseSeriesTop20.rows.length === 0) return;
    const title = `${courseGenderFilter === 'M' ? "Men's" : "Women's"} ${
      courseSeriesTop20.eventMeta?.name || ''
    } — ${selectedCourseOrSeries} All-Time Top ${courseSeriesTop20.rows.length}`;
    const htmlRows = courseSeriesTop20.rows
      .map(
        (r) =>
          `<tr><td>${r.rankLabel}</td><td>${r.name}</td><td>${r.markDisplay}${
            r.secondaryDisplay ? ` (${r.secondaryDisplay})` : ''
          }</td><td>${r.meetName}</td><td>${r.meetDate}</td></tr>`
      )
      .join('\n');
    const snippet = `<h3>${title}</h3>\n<table>\n<thead><tr><th>Rank</th><th>Athlete</th><th>Mark</th><th>Meet</th><th>Date</th></tr></thead>\n<tbody>\n${htmlRows}\n</tbody>\n</table>`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(snippet).catch(() => {});
    }
    setCopiedCourseHtml(true);
    setTimeout(() => setCopiedCourseHtml(false), 2000);
  }

  function handleCopySidearmHtml() {
    if (rows.length === 0) return;
    const title = `${gender === 'M' ? "Men's" : "Women's"} ${season} ${
      activeEventMeta?.name || ''
    } — All-Time Top ${rows.length}`;
    const htmlRows = rows
      .map(
        (r) =>
          `<tr><td>${r.rankLabel}</td><td>${r.name}</td><td>${r.markDisplay}${
            r.secondaryDisplay ? ` (${r.secondaryDisplay})` : ''
          }</td><td>${r.meetName}</td><td>${r.meetDate}</td></tr>`
      )
      .join('\n');
    const snippet = `<h3>${title}</h3>\n<table>\n<thead><tr><th>Rank</th><th>Athlete</th><th>Mark</th><th>Meet</th><th>Date</th></tr></thead>\n<tbody>\n${htmlRows}\n</tbody>\n</table>`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(snippet).catch(() => {});
    }
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2000);
  }

  async function handleFetchAthleticLive(e) {
    if (e && e.preventDefault) e.preventDefault();
    const trimmedUrl = athleticLiveUrl.trim();
    if (!trimmedUrl) return;
    setFetchingLive(true);
    setLiveError('');

    try {
      const apiRes = await fetch(
        `/api/athleticlive?url=${encodeURIComponent(trimmedUrl)}&team=Gettysburg`
      );
      const data = await apiRes.json();
      if (!apiRes.ok || data.error) {
        throw new Error(data.error || `Proxy HTTP ${apiRes.status}`);
      }

      const payload = data.rawTeamPayload || {};
      const rawResults = Array.isArray(payload.results) ? payload.results : [];
      const rawUpcoming = Array.isArray(payload.entries)
        ? payload.entries.map((ent) => ({ ...ent, is_entry_only: true }))
        : [];
      const rawScratches = Array.isArray(payload.scratches)
        ? payload.scratches.map((sc) => ({ ...sc, is_scratch: true }))
        : [];
      const rawEntries = [...rawResults, ...rawUpcoming, ...rawScratches];

      const selectedLiveComp = liveSelectedCompKey
        ? scheduledCompetitionsOptions.find((c) => c.key === liveSelectedCompKey) || null
        : null;
      const proxyMeetName = String(data.meetName || '').trim();
      const isGenericProxyName = !proxyMeetName || /^AthleticLIVE Meet #\d+$/i.test(proxyMeetName);
      const hasManualLiveTitle =
        Boolean(liveMeetTitle.trim()) &&
        liveMeetTitle.trim() !== 'AthleticLIVE Meet' &&
        !/^AthleticLIVE Meet #\d+$/i.test(liveMeetTitle.trim());

      const resolvedMeetName =
        selectedLiveComp?.meetName ||
        (hasManualLiveTitle ? liveMeetTitle.trim() : '') ||
        (!isGenericProxyName ? proxyMeetName : '') ||
        proxyMeetName ||
        'AthleticLIVE Meet';

      const proxyMeetDate = String(data.meetDate || '').trim();
      const hasManualLiveDate =
        Boolean(liveMeetDate.trim()) && liveMeetDate.trim() !== CURRENT_SEASON_YEAR;
      const resolvedMeetDate = formatFlexibleMeetDate(
        selectedLiveComp?.meetDate ||
          (hasManualLiveDate ? liveMeetDate.trim() : '') ||
          (proxyMeetDate && proxyMeetDate !== '2026' ? proxyMeetDate : '') ||
          liveMeetDate.trim() ||
          proxyMeetDate ||
          CURRENT_SEASON_YEAR
      );

      const resolvedSeasonType =
        selectedLiveComp?.seasonType ||
        (liveSelectedCompKey ? liveSeasonType : '') ||
        (data.isXC ? 'XC' : '') ||
        (liveSeasonType !== 'OUTDOOR' ? liveSeasonType : '') ||
        data.seasonType ||
        (data.isIndoor ? 'INDOOR' : 'OUTDOOR');

      const existingCompMatch =
        selectedLiveComp ||
        scheduledCompetitionsOptions.find(
          (c) =>
            c.meetName.toLowerCase() === resolvedMeetName.toLowerCase() &&
            Boolean(c.location)
        ) ||
        null;
      const resolvedLocation = String(
        selectedLiveComp?.location ||
          liveLocation.trim() ||
          data.location ||
          existingCompMatch?.location ||
          ''
      ).trim();

      setLiveMeetTitle(resolvedMeetName);
      setLiveMeetDate(resolvedMeetDate);
      setLiveLocation(resolvedLocation);
      setLiveSeasonType(resolvedSeasonType);
      if (selectedLiveComp) setPostSelectedCompKey(selectedLiveComp.key);
      setPostMeetName(resolvedMeetName);
      setPostMeetDate(resolvedMeetDate);
      if (resolvedLocation) setPostMeetLocation(resolvedLocation);
      setPostMeetSeason(resolvedSeasonType);

      if (!data.teamFound && rawEntries.length === 0) {
        setLiveError(
          `Gettysburg was not found on ${resolvedMeetName} (no results or entries returned).`
        );
        setLiveRawMarks([]);
        setLiveUpcomingEntries([]);
        return;
      }

      const prefix =
        resolvedSeasonType === 'XC' ? 'XC' : resolvedSeasonType === 'INDOOR' ? 'IN' : 'OUT';
      const normalized = [];
      const upcomingList = [];
      const scratchedEntryKeys = new Set();
      rawEntries.forEach((entry, idx) => {
        const evObj = entry.event || {};
        const rawEvName = String(evObj.name || entry.event_name || '');
        const genderRaw = String(evObj.gender || entry.gender || rawEvName);
        const g = /\b(?:women|female|w)\b/i.test(genderRaw) ? 'W' : 'M';
        const isMultiSub =
          Boolean(entry.is_multi_sub) ||
          /\b(?:decathlon|heptathlon|pentathlon)\s+\d+|\b(?:decathlon|heptathlon|pentathlon)\s+(?:high|long|pole|shot|discus|javelin)/i.test(
            rawEvName
          );
        const cleanedEvForMatch = isMultiSub
          ? rawEvName.replace(/\b(?:decathlon|heptathlon|pentathlon)\b/gi, '').trim()
          : rawEvName;
        const matchedEv = SMART_EVENT_PATTERNS.find((p) => p.re.test(cleanedEvForMatch));
        if (!matchedEv) return;

        const athleteName = matchedEv.isRelay
          ? String(entry.athlete_name || 'Gettysburg Relay').trim()
          : String(entry.athlete_name || `${entry.first_name || ''} ${entry.last_name || ''}`.trim());
        const relayRunners = matchedEv.isRelay
          ? String(entry.relay_runners || '').trim()
          : '';
        const matchedAth = rosterByName.get(normalizeNameKey(athleteName));
        const evCode =
          resolvedSeasonType === 'XC' && matchedEv.code === '5000M'
            ? '5K'
            : resolvedSeasonType === 'XC' && matchedEv.code === '3000M'
            ? '3K'
            : resolvedSeasonType === 'XC' && matchedEv.code === '10000M'
            ? '10K'
            : matchedEv.code;
        const evId = matchedEv.xcOnly || /^XC_/.test(evCode) ? evCode : `${prefix}_${evCode}`;
        const evDisplayName =
          resolvedSeasonType === 'XC' && evCode === '5K'
            ? '5K'
            : resolvedSeasonType === 'XC' && evCode === '3K'
            ? '3K'
            : resolvedSeasonType === 'XC' && evCode === '10K'
            ? '10K'
            : matchedEv.name;
        const parentMulti =
          entry.parent_multi ||
          (/\bdecathlon\b/i.test(rawEvName)
            ? 'OUT_DEC'
            : /\bheptathlon\b/i.test(rawEvName)
            ? 'OUT_HEP'
            : /\bpentathlon\b/i.test(rawEvName)
            ? 'IN_PENT'
            : '');
        const shortMulti = parentMulti.replace(/^(?:IN|OUT)_/, '');
        const roundStr =
          resolvedSeasonType === 'XC'
            ? ''
            : /semi/i.test(`${rawEvName} ${evObj.round || entry.round || ''}`)
            ? 'Semifinals'
            : /prelim|trial/i.test(`${rawEvName} ${evObj.round || entry.round || ''}`)
            ? 'Prelims'
            : 'Finals';

        const rawCompletedToken = String(entry.mark || entry.time || entry.distance || '').trim();
        const rawFallbackResult = String(entry.result || '').trim();
        const rawStatusCode = (rawCompletedToken || rawFallbackResult || String(entry.status || '')).toUpperCase();
        const isScratchRow =
          entry.is_scratch === true ||
          /^(?:DNS|DNF|DQ|NH|FOUL|ND|FS)$/i.test(rawStatusCode);

        if (isScratchRow) {
          const normAthKey = normalizeNameKey(matchedAth?.name || athleteName);
          scratchedEntryKeys.add(`${normAthKey}|${g}|${evId}`);
          return;
        }

        const isExplicitUpcoming =
          entry.is_entry_only === true ||
          /^(?:entry|seed|scheduled|heat_sheet|start_list)$/i.test(String(entry.status || '')) ||
          (!rawCompletedToken && !entry.place && !rawFallbackResult);

        const parsed = isExplicitUpcoming
          ? null
          : parseMarkValue(rawCompletedToken || rawFallbackResult, matchedEv.type);

        if (!parsed) {
          const seedMark = String(
            entry.seed_mark || entry.seed_time || entry.seed || entry.entry_mark || ''
          ).trim();
          const heatVal = entry.heat || entry.flight || entry.section || '';
          const laneVal = entry.lane || entry.position || entry.order || '';
          const heatLaneParts = [];
          if (heatVal) heatLaneParts.push(`Ht/Fl ${heatVal}`);
          if (laneVal) heatLaneParts.push(`Ln/Pos ${laneVal}`);

          upcomingList.push({
            id: `UPCOMING_${data.meetId}_${evId}_${idx}`,
            athleteId: matchedAth?.athleteId || `UPCOMING_${normalizeNameKey(athleteName)}`,
            name: matchedAth?.name || athleteName,
            relayRunners,
            gender: g,
            eventId: evId,
            eventName: shortMulti ? `${evDisplayName} (${shortMulti})` : evDisplayName,
            roundLabel: roundStr,
            seedMark,
            heatLaneLabel: heatLaneParts.join(' • '),
            scheduledTime: String(evObj.start_time || entry.start_time || '').trim(),
            scratchedKeys: Array.from(scratchedEntryKeys)
          });
          return;
        }

        const windVal = entry.wind !== undefined && entry.wind !== null ? String(entry.wind) : '';

        normalized.push({
          id: `LIVE_${data.meetId}_${evId}_${idx}`,
          athleteId: matchedAth?.athleteId || `LIVE_${normalizeNameKey(athleteName)}`,
          name: matchedAth?.name || athleteName,
          relayRunners,
          classYear: entry.year || '',
          gender: g,
          seasonType: resolvedSeasonType,
          seasonLabel: normalizeSeasonLabelFromDate(
            resolvedMeetDate,
            resolvedSeasonType,
            `${CURRENT_SEASON_YEAR} ${
              resolvedSeasonType === 'INDOOR'
                ? 'Indoor'
                : resolvedSeasonType === 'XC'
                ? 'Cross Country'
                : 'Outdoor'
            }`
          ),
          eventId: evId,
          eventName: shortMulti ? `${evDisplayName} (${shortMulti})` : evDisplayName,
          eventType: matchedEv.type,
          markDisplay: parsed.markDisplay,
          secondaryDisplay: parsed.secondaryDisplay,
          sortValue: parsed.sortValue,
          wind: windVal,
          isWindAided: windVal !== '' && parseFloat(windVal) > 2.0,
          round: roundStr,
          roundLabel: roundStr,
          multiParent: shortMulti,
          isMultiSubEvent: isMultiSub,
          parentMultiEvent: parentMulti,
          multiPoints:
            entry.multi_points !== undefined && entry.multi_points !== null
              ? Number(entry.multi_points)
              : null,
          qualIndicator: String(entry.mark || '').match(/([Qq])$/)?.[1] || '',
          diiiRankLabel: entry.diii_rank_label ? String(entry.diii_rank_label).trim() : '',
          diiiRankNum: Number.isFinite(Number(entry.diii_rank_num))
            ? Number(entry.diii_rank_num)
            : null,
          meetName: resolvedMeetName,
          meetDate: resolvedMeetDate,
          location: resolvedLocation,
          place: entry.place ? String(entry.place) : '',
          isActive: true
        });
      });

      setLiveRawMarks(normalized);
      const allScratched = Array.from(scratchedEntryKeys);
      setLiveUpcomingEntries(
        upcomingList.map((u) => ({
          ...u,
          scratchedKeys: allScratched
        }))
      );
    } catch (err) {
      setLiveError(err.message || 'Failed to fetch AthleticLIVE meet.');
    } finally {
      setFetchingLive(false);
    }
  }

  function handleParseLiveSmartPaste(appendMode = false) {
    const selectedLiveComp = liveSelectedCompKey
      ? scheduledCompetitionsOptions.find((c) => c.key === liveSelectedCompKey) || null
      : null;
    const effectiveInputSeason = selectedLiveComp?.seasonType || liveSeasonType;
    const effectiveInputName = selectedLiveComp?.meetName || liveMeetTitle;
    const effectiveInputDate = selectedLiveComp?.meetDate || liveMeetDate || CURRENT_SEASON_YEAR;

    const parsed = parseSmartMeetText(liveSmartPaste, {
      seasonType: effectiveInputSeason,
      meetName: effectiveInputName,
      meetDate: effectiveInputDate,
      rosterMap: rosterByName
    });
    const detectedSeason = selectedLiveComp?.seasonType || parsed[0]?.seasonType || liveSeasonType;
    const detectedName = selectedLiveComp?.meetName || parsed[0]?.meetName || liveMeetTitle;
    const detectedDate =
      selectedLiveComp?.meetDate || parsed[0]?.meetDate || liveMeetDate || CURRENT_SEASON_YEAR;
    if (!selectedLiveComp && parsed.length > 0 && detectedSeason === 'XC' && liveSeasonType !== 'XC') {
      setLiveSeasonType('XC');
    }
    if (!selectedLiveComp && detectedName && detectedName !== liveMeetTitle) {
      setLiveMeetTitle(detectedName);
    }
    if (!selectedLiveComp && detectedDate && detectedDate !== liveMeetDate) {
      setLiveMeetDate(detectedDate);
    }
    const existingComp =
      selectedLiveComp ||
      scheduledCompetitionsOptions.find(
        (c) => c.meetName.toLowerCase() === detectedName.trim().toLowerCase() && Boolean(c.location)
      );
    const resolvedLoc =
      selectedLiveComp?.location || liveLocation.trim() || existingComp?.location || '';
    if (!liveLocation.trim() && resolvedLoc) {
      setLiveLocation(resolvedLoc);
    }

    const withContext = parsed.map((m) => ({
      ...m,
      meetName: detectedName,
      meetDate: detectedDate,
      seasonType: detectedSeason,
      location: resolvedLoc
    }));

    if (appendMode && liveRawMarks.length > 0) {
      const mergedMap = new Map();
      liveRawMarks.forEach((m) =>
        mergedMap.set(`${m.athleteId}|${m.eventId}|${m.roundLabel}|${m.markDisplay}`, m)
      );
      withContext.forEach((m) =>
        mergedMap.set(`${m.athleteId}|${m.eventId}|${m.roundLabel}|${m.markDisplay}`, m)
      );
      setLiveRawMarks(Array.from(mergedMap.values()));
    } else {
      setLiveRawMarks(withContext);
    }
    setLiveSmartPaste('');
  }

  const evaluatedLiveMarks = useMemo(
    () =>
      evaluateMarksAgainstHistory(
        liveRawMarks.map((m) => ({
          ...m,
          meetName: liveMeetTitle.trim() || m.meetName,
          meetDate: formatFlexibleMeetDate(liveMeetDate.trim()) || m.meetDate,
          location: liveLocation.trim() || m.location || '',
          seasonType: liveSeasonType || m.seasonType
        })),
        effectivePerformances,
        eventsCatalog,
        compMetadataMap
      ),
    [
      liveRawMarks,
      liveMeetTitle,
      liveMeetDate,
      liveLocation,
      liveSeasonType,
      effectivePerformances,
      eventsCatalog,
      compMetadataMap
    ]
  );

  const enrichedUpcomingEntries = useMemo(() => {
    if (liveUpcomingEntries.length === 0) return [];

    // Build sets of completed & scratched (athlete + gender + eventId) pairs so Prelims vs Finals
    // round-label mismatches on AthleticLIVE entries don't leave completed athletes stuck on deck
    const completedEventKeys = new Set();
    const completedFinalsKeys = new Set();
    liveRawMarks.forEach((m) => {
      const athNorm = normalizeNameKey(m.name);
      const baseKey = `${athNorm}|${m.gender}|${m.eventId}`;
      completedEventKeys.add(baseKey);
      if (m.roundLabel === 'Finals') {
        completedFinalsKeys.add(baseKey);
      }
    });

    const scratchedSet = new Set();
    liveUpcomingEntries.forEach((u) => {
      if (Array.isArray(u.scratchedKeys)) {
        u.scratchedKeys.forEach((k) => scratchedSet.add(k));
      }
    });

    const seenUpcoming = new Set();

    return liveUpcomingEntries
      .filter((u) => {
        const athNorm = normalizeNameKey(u.name);
        const baseKey = `${athNorm}|${u.gender}|${u.eventId}`;
        if (scratchedSet.has(baseKey)) return false;

        // If athlete already completed this event:
        // Only keep an entry if they ran Prelims and have a separate explicit Finals entry pending
        if (completedEventKeys.has(baseKey)) {
          const isPendingFinalAfterPrelim =
            u.roundLabel === 'Finals' &&
            !completedFinalsKeys.has(baseKey) &&
            liveRawMarks.some(
              (m) =>
                normalizeNameKey(m.name) === athNorm &&
                m.gender === u.gender &&
                m.eventId === u.eventId &&
                m.roundLabel === 'Prelims'
            );
          if (!isPendingFinalAfterPrelim) return false;
        }

        const dedupUpcomingKey = `${baseKey}|${u.roundLabel || 'Finals'}`;
        if (seenUpcoming.has(dedupUpcomingKey)) return false;
        seenUpcoming.add(dedupUpcomingKey);
        return true;
      })
      .map((u) => {
        const meta = eventsCatalog.find(
          (ev) => ev.gender === u.gender && ev.eventId === u.eventId
        );
        const isDesc = meta?.type === 'FIELD' || meta?.type === 'MULTI';
        const athMarks = effectivePerformances
          .filter(
            (p) =>
              p.gender === u.gender &&
              p.eventId === u.eventId &&
              (p.athleteId === u.athleteId ||
                normalizeNameKey(p.name) === normalizeNameKey(u.name)) &&
              Number.isFinite(Number(p.sortValue)) &&
              Number(p.sortValue) > 0
          )
          .sort((a, b) => (isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue));

        return {
          ...u,
          careerPR: athMarks[0]?.markDisplay || null,
          ccStandardDisplay: meta?.ccDisplay || null
        };
      });
  }, [liveUpcomingEntries, liveRawMarks, eventsCatalog, effectivePerformances]);

  const liveMultiProgressions = useMemo(() => {
    const byMultiAthlete = new Map();
    evaluatedLiveMarks.forEach((m) => {
      if (!m.isMultiSubEvent && !m.multiParent) return;
      const multiCode =
        m.parentMultiEvent ||
        (m.multiParent === 'DEC'
          ? 'OUT_DEC'
          : m.multiParent === 'PENT'
          ? 'IN_PENT'
          : m.seasonType === 'INDOOR'
          ? 'IN_HEP'
          : 'OUT_HEP');
      const key = `${m.athleteId || normalizeNameKey(m.name)}|${multiCode}`;
      if (!byMultiAthlete.has(key)) {
        byMultiAthlete.set(key, {
          key,
          athleteId: m.athleteId,
          name: m.name,
          gender: m.gender,
          multiCode,
          multiLabel:
            multiCode === 'OUT_DEC'
              ? 'Decathlon'
              : multiCode === 'IN_PENT'
              ? 'Pentathlon'
              : 'Heptathlon',
          expectedTotalEvents:
            multiCode === 'OUT_DEC' ? 10 : multiCode === 'IN_PENT' ? 5 : 7,
          subEvents: []
        });
      }
      const grp = byMultiAthlete.get(key);
      if (!grp.subEvents.some((se) => se.eventId === m.eventId)) {
        grp.subEvents.push({
          id: m.id,
          eventId: m.eventId,
          shortName: m.eventName.replace(/\s*\((?:DEC|HEP|PENT|Multi)\)\s*/gi, ''),
          markDisplay: m.markDisplay,
          points: computeMultiSubEventPoints(m)
        });
      }
    });

    return Array.from(byMultiAthlete.values())
      .map((g) => {
        const totalPoints = g.subEvents.reduce((sum, se) => sum + se.points, 0);
        const completedCount = g.subEvents.length;
        const meta = eventsCatalog.find(
          (ev) => ev.gender === g.gender && ev.eventId === g.multiCode
        );
        const book = meta
          ? computeRecordBook({
              performances: effectivePerformances,
              eventMeta: meta,
              scope: 'PERFORMERS',
              limit: 10
            })
          : { rows: [], schoolRecord: null };
        const tenthTarget = book.rows[9]?.sortValue || null;
        return {
          ...g,
          totalPoints,
          completedCount,
          isComplete: completedCount >= g.expectedTotalEvents,
          schoolRecordPts: book.schoolRecord?.sortValue || null,
          tenthTargetPts: tenthTarget
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [evaluatedLiveMarks, eventsCatalog, effectivePerformances]);

  const { groupedLiveDisplayRows, prelimsToFinalsPairs } = useMemo(() => {
    const groups = new Map();
    evaluatedLiveMarks.forEach((m) => {
      const scopeTag = m.isMultiSubEvent ? `MULTI_${m.multiParent || m.parentMultiEvent}` : 'OPEN';
      const key = `${m.athleteId || normalizeNameKey(m.name)}|${m.gender}|${m.eventId}|${scopeTag}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    });

    const pairs = [];
    const displayRows = [];

    groups.forEach((items) => {
      const prelim = items.find((i) => i.roundLabel === 'Prelims') || null;
      const final = items.find((i) => i.roundLabel !== 'Prelims') || null;

      if (prelim && final) {
        const isDesc = final.eventType === 'FIELD' || final.eventType === 'MULTI';
        const diff = Number((final.sortValue - prelim.sortValue).toFixed(2));
        const improved = isDesc ? diff > 0 : diff < 0;
        const deltaStr =
          diff === 0
            ? 'Even'
            : isDesc
            ? `${diff > 0 ? '+' : ''}${diff.toFixed(2)}m`
            : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}s`;

        pairs.push({
          key: `${prelim.id}_${final.id}`,
          athleteName: final.name,
          gender: final.gender,
          eventName: final.eventName,
          prelim,
          final,
          deltaStr,
          improved,
          status: 'COMPLETED_FINAL'
        });

        displayRows.push({
          ...final,
          pairedPrelim: prelim,
          roundDeltaStr: deltaStr,
          roundImproved: improved
        });

        if (!groupLiveRounds) {
          displayRows.push({
            ...prelim,
            hasCompletedFinal: true
          });
        }
      } else if (prelim && !final) {
        const isQualified =
          Boolean(prelim.qualIndicator) ||
          (prelim.place && parseInt(prelim.place, 10) > 0 && parseInt(prelim.place, 10) <= 8);
        if (isQualified) {
          pairs.push({
            key: prelim.id,
            athleteName: prelim.name,
            gender: prelim.gender,
            eventName: prelim.eventName,
            prelim,
            final: null,
            deltaStr: null,
            improved: false,
            status: 'ADVANCED_PENDING_FINAL'
          });
        }
        displayRows.push({
          ...prelim,
          isAdvancingPrelim: isQualified
        });
      } else if (final) {
        displayRows.push(final);
      }
    });

    return {
      groupedLiveDisplayRows: displayRows,
      prelimsToFinalsPairs: pairs
    };
  }, [evaluatedLiveMarks, groupLiveRounds]);

  const deckAthleteCard = useMemo(() => {
    const q = deckSearchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    const matched = effectivePerformances.filter((p) =>
      String(p.name || '').toLowerCase().includes(q)
    );
    if (matched.length === 0) return null;

    const first = matched[0];
    const athMarks = effectivePerformances.filter(
      (p) => p.athleteId === first.athleteId || p.name === first.name
    );

    const bestByEvent = new Map();
    athMarks.forEach((m) => {
      const meta = eventsCatalog.find((ev) => ev.gender === m.gender && ev.eventId === m.eventId);
      const isDesc = meta?.type === 'FIELD' || meta?.type === 'MULTI';
      const prev = bestByEvent.get(m.eventId);
      if (!prev || (isDesc ? m.sortValue > prev.sortValue : m.sortValue < prev.sortValue)) {
        bestByEvent.set(m.eventId, { ...m, meta });
      }
    });

    const eventTargets = Array.from(bestByEvent.values()).map((pr) => {
      const book = computeRecordBook({
        performances: effectivePerformances,
        eventMeta: pr.meta,
        scope: 'PERFORMERS',
        windLegalOnly: true,
        limit: 10
      });
      const tenthMark = book.rows[9] || book.rows[book.rows.length - 1] || null;
      const sbMark = athMarks
        .filter(
          (m) =>
            m.eventId === pr.eventId &&
            String(m.seasonLabel || m.meetDate || '').includes(CURRENT_SEASON_YEAR)
        )
        .sort((a, b) =>
          pr.meta?.type === 'FIELD' || pr.meta?.type === 'MULTI'
            ? b.sortValue - a.sortValue
            : a.sortValue - b.sortValue
        )[0];

      return {
        ...pr,
        seasonBest: sbMark ? sbMark.markDisplay : null,
        schoolRecord: book.schoolRecord,
        tenthMark
      };
    });

    return {
      athleteId: first.athleteId,
      name: first.name,
      gender: first.gender,
      isActive: Boolean(first.isActive),
      eventTargets
    };
  }, [deckSearchQuery, effectivePerformances, eventsCatalog]);

  const availableStandardsYears = useMemo(() => {
    const yrs = new Set();
    effectivePerformances.forEach((p) => {
      if (p.seasonType !== standardsSeason) return;
      const normLbl = normalizeSeasonLabelFromDate(p.meetDate, p.seasonType, p.seasonLabel);
      const m = String(normLbl || '').match(/\b(19\d{2}|20\d{2})\b/);
      if (m) yrs.add(m[1]);
    });
    const sorted = Array.from(yrs).sort((a, b) => Number(b) - Number(a));
    return sorted.length > 0 ? sorted : [CURRENT_SEASON_YEAR];
  }, [effectivePerformances, standardsSeason]);

  useEffect(() => {
    if (
      availableStandardsYears.length > 0 &&
      (!standardsTargetYear || !availableStandardsYears.includes(standardsTargetYear))
    ) {
      setStandardsTargetYear(availableStandardsYears[0]);
    }
  }, [availableStandardsYears, standardsTargetYear]);

  const standardsMatrixRows = useMemo(() => {
    const activeYr = standardsTargetYear || availableStandardsYears[0] || CURRENT_SEASON_YEAR;
    const expectedSeasonLabel = `${activeYr} ${
      standardsSeason === 'INDOOR' ? 'Indoor' : 'Outdoor'
    }`;

    const base = eventsCatalog
      .filter(
        (ev) =>
          ev.gender === standardsGender &&
          ev.season === standardsSeason &&
          (showAllStandardEvents || Number.isFinite(Number(ev.ccStandard)))
      )
      .map((ev) => {
        const hasStandard = Number.isFinite(Number(ev.ccStandard)) && Number(ev.ccStandard) > 0;
        const isDesc = ev.type === 'FIELD' || ev.type === 'MULTI';
        const currentSeasonMarks = effectivePerformances
          .filter((p) => {
            if (p.gender !== ev.gender || p.eventId !== ev.eventId || p.isWindAided) return false;
            if (p.seasonType !== standardsSeason) return false;
            const normSeason =
              normalizeSeasonLabelFromDate(p.meetDate, p.seasonType, p.seasonLabel) ||
              String(p.seasonLabel || '').trim();
            if (normSeason !== expectedSeasonLabel) return false;
            return Number.isFinite(Number(p.sortValue)) && Number(p.sortValue) > 0;
          })
          .sort((a, b) => (isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue));

        const leader = currentSeasonMarks[0] || null;
        const qualifiedAthletes = [];
        const seen = new Set();
        if (hasStandard) {
          currentSeasonMarks.forEach((m) => {
            const meets = isDesc ? m.sortValue >= ev.ccStandard : m.sortValue <= ev.ccStandard;
            if (meets && !seen.has(m.athleteId || m.name)) {
              seen.add(m.athleteId || m.name);
              qualifiedAthletes.push(m);
            }
          });
        }

        let gapLabel = '—';
        let gapNumeric = null;
        let leaderMeets = false;
        if (leader && hasStandard) {
          const diff = Number((leader.sortValue - ev.ccStandard).toFixed(2));
          leaderMeets = isDesc ? leader.sortValue >= ev.ccStandard : leader.sortValue <= ev.ccStandard;
          gapNumeric = isDesc ? -diff : diff;
          gapLabel = isDesc
            ? `${diff >= 0 ? '+' : ''}${diff.toFixed(2)}m`
            : `${diff <= 0 ? '' : '+'}${diff.toFixed(2)}s`;
        }

        return {
          ...ev,
          hasStandard,
          leader,
          leaderMeets,
          gapLabel,
          gapNumeric,
          qualifiedAthletes
        };
      });

    if (standardsSort.key === 'default') return base;
    const mult = standardsSort.dir === 'asc' ? 1 : -1;
    return [...base].sort((a, b) => {
      if (standardsSort.key === 'name') {
        return mult * a.name.localeCompare(b.name);
      }
      if (standardsSort.key === 'ccStandard') {
        return mult * (Number(a.ccStandard || 0) - Number(b.ccStandard || 0));
      }
      if (standardsSort.key === 'leader') {
        const la = a.leader ? a.leader.name : 'zzz';
        const lb = b.leader ? b.leader.name : 'zzz';
        return mult * la.localeCompare(lb);
      }
      if (standardsSort.key === 'gap') {
        const ga = a.gapNumeric !== null ? a.gapNumeric : 999999;
        const gb = b.gapNumeric !== null ? b.gapNumeric : 999999;
        return mult * (ga - gb);
      }
      if (standardsSort.key === 'qualified') {
        return mult * (b.qualifiedAthletes.length - a.qualifiedAthletes.length);
      }
      return 0;
    });
  }, [
    eventsCatalog,
    standardsGender,
    standardsSeason,
    standardsTargetYear,
    availableStandardsYears,
    showAllStandardEvents,
    effectivePerformances,
    standardsSort
  ]);

  // ==========================================================================
  // SECTION 4 COMPUTATIONS (POST-MEET IMPORT, COMMIT & SID RECAP)
  // ==========================================================================
  function handleStagePostMeetPaste() {
    const selectedPostComp = postSelectedCompKey
      ? scheduledCompetitionsOptions.find((c) => c.key === postSelectedCompKey) || null
      : null;
    const effectiveInputSeason = selectedPostComp?.seasonType || postMeetSeason;
    const effectiveInputName = selectedPostComp?.meetName || postMeetName || 'Staged Meet';
    const effectiveInputDate = selectedPostComp?.meetDate || postMeetDate || CURRENT_SEASON_YEAR;

    const parsed = parseSmartMeetText(postMeetPaste, {
      seasonType: effectiveInputSeason,
      meetName: effectiveInputName,
      meetDate: effectiveInputDate,
      rosterMap: rosterByName
    });
    const detectedSeason = selectedPostComp?.seasonType || parsed[0]?.seasonType || postMeetSeason;
    const detectedName =
      selectedPostComp?.meetName ||
      (parsed[0]?.meetName && parsed[0].meetName !== 'Staged Meet'
        ? parsed[0].meetName
        : postMeetName);
    const detectedDate =
      selectedPostComp?.meetDate ||
      (parsed[0]?.meetDate && parsed[0].meetDate !== CURRENT_SEASON_YEAR
        ? parsed[0].meetDate
        : postMeetDate);

    if (!selectedPostComp && parsed.length > 0 && detectedSeason === 'XC' && postMeetSeason !== 'XC') {
      setPostMeetSeason('XC');
    }
    if (!selectedPostComp && detectedName && !postMeetName.trim()) {
      setPostMeetName(detectedName);
    }
    if (!selectedPostComp && detectedDate && postMeetDate === CURRENT_SEASON_YEAR) {
      setPostMeetDate(formatFlexibleMeetDate(detectedDate));
    }

    const existingComp =
      selectedPostComp ||
      scheduledCompetitionsOptions.find(
        (c) =>
          c.meetName.toLowerCase() === String(detectedName || '').trim().toLowerCase() &&
          Boolean(c.location)
      );
    const resolvedLoc =
      selectedPostComp?.location || postMeetLocation.trim() || existingComp?.location || '';
    if (!postMeetLocation.trim() && resolvedLoc) {
      setPostMeetLocation(resolvedLoc);
    }

    const withContext = parsed.map((m) => ({
      ...m,
      meetName: detectedName || m.meetName,
      meetDate: formatFlexibleMeetDate(detectedDate) || m.meetDate,
      location: resolvedLoc,
      seasonType: detectedSeason
    }));

    setStagedPostMarks(
      evaluateMarksAgainstHistory(
        withContext,
        effectivePerformances,
        eventsCatalog,
        compMetadataMap
      )
    );
    setPostGenderFilter('ALL');
    setPostBadgeFilter('ALL');
    setPostCommitMessage('');
  }

  function handlePromoteLiveToPostMeet() {
    if (evaluatedLiveMarks.length === 0) return;
    const resolvedMeetName =
      liveMeetTitle.trim() || postMeetName.trim() || evaluatedLiveMarks[0]?.meetName || 'Staged Meet';
    const resolvedMeetDate =
      formatFlexibleMeetDate(liveMeetDate.trim()) ||
      formatFlexibleMeetDate(postMeetDate.trim()) ||
      formatFlexibleMeetDate(evaluatedLiveMarks[0]?.meetDate) ||
      CURRENT_SEASON_YEAR;
    const resolvedLocation =
      liveLocation.trim() || postMeetLocation.trim() || evaluatedLiveMarks[0]?.location || '';
    const resolvedSeason = liveSeasonType || postMeetSeason;

    setPostMeetName(resolvedMeetName);
    setPostMeetDate(resolvedMeetDate);
    setPostMeetLocation(resolvedLocation);
    setPostMeetSeason(resolvedSeason);

    const updated = evaluatedLiveMarks.map((m) => ({
      ...m,
      meetName: resolvedMeetName,
      meetDate: resolvedMeetDate,
      location: resolvedLocation,
      seasonType: resolvedSeason,
      seasonLabel: normalizeSeasonLabelFromDate(resolvedMeetDate, resolvedSeason, m.seasonLabel)
    }));
    setStagedPostMarks(
      evaluateMarksAgainstHistory(updated, effectivePerformances, eventsCatalog, compMetadataMap)
    );
    setPostGenderFilter('ALL');
    setPostBadgeFilter('ALL');
    setPostCommitMessage('');
    setActiveSection('postmeet');
  }

  function handleRemoveStagedRow(rowId) {
    setStagedPostMarks((prev) => prev.filter((m) => m.id !== rowId));
    if (editingStagedId === rowId) setEditingStagedId(null);
  }

  function handleSaveStagedRowEdit(row) {
    const updated = stagedPostMarks.map((m) => {
      if (m.id !== row.id) return m;
      const nextSeason = editStagedDraft.seasonType || m.seasonType;
      const nextEventId = editStagedDraft.eventId || m.eventId;
      const evMeta =
        eventsCatalog.find(
          (ev) => ev.gender === m.gender && ev.season === nextSeason && ev.eventId === nextEventId
        ) ||
        eventsCatalog.find((ev) => ev.gender === m.gender && ev.eventId === nextEventId);
      const nextMark = String(editStagedDraft.markDisplay ?? m.markDisplay).trim();
      const parsed = parseMarkValue(nextMark, evMeta?.type || m.eventType || 'TRACK');
      const nextWind = String(editStagedDraft.wind ?? m.wind ?? '').trim();
      const nextRound = normalizeRoundLabel(editStagedDraft.round ?? m.round);
      const baseEvName = evMeta?.name || m.eventName;
      const nextEventName =
        m.multiParent && !baseEvName.includes(`(${m.multiParent})`)
          ? `${baseEvName} (${m.multiParent})`
          : baseEvName;
      return {
        ...m,
        name: String(editStagedDraft.name ?? m.name).trim(),
        relayRunners: String(editStagedDraft.relayRunners ?? m.relayRunners ?? '').trim(),
        seasonType: nextSeason,
        eventId: evMeta?.eventId || nextEventId,
        eventName: nextEventName,
        eventType: evMeta?.type || m.eventType,
        markDisplay: parsed ? parsed.markDisplay : nextMark,
        secondaryDisplay: parsed ? parsed.secondaryDisplay : m.secondaryDisplay,
        sortValue: parsed ? parsed.sortValue : m.sortValue,
        wind: nextWind,
        isWindAided: nextWind !== '' && parseFloat(nextWind) > 2.0,
        round: nextRound,
        roundLabel: nextRound || (nextSeason === 'XC' ? '' : 'Finals'),
        place: String(editStagedDraft.place ?? m.place).trim()
      };
    });
    setStagedPostMarks(
      evaluateMarksAgainstHistory(updated, effectivePerformances, eventsCatalog, compMetadataMap)
    );
    setEditingStagedId(null);
  }

  async function handleLinkStagedAthleteToRoster(rawAthleteName, targetAthleteId) {
    if (!rawAthleteName || !targetAthleteId) return;
    const targetAthlete = masterRosterList.find((a) => a.athleteId === targetAthleteId);
    if (!targetAthlete) return;

    const rawNorm = normalizeNameKey(rawAthleteName);
    const updated = stagedPostMarks.map((m) =>
      normalizeNameKey(m.name) === rawNorm
        ? {
            ...m,
            athleteId: targetAthlete.athleteId,
            name: targetAthlete.name,
            gender: targetAthlete.gender || m.gender
          }
        : m
    );
    setStagedPostMarks(evaluateMarksAgainstHistory(updated, effectivePerformances, eventsCatalog));

    const targetNorm = normalizeNameKey(targetAthlete.name);
    if (rawNorm && rawNorm !== targetNorm) {
      const aliasDocId = `NAME_${rawNorm.replace(/\s+/g, '_')}`;
      setNameAliases((prev) => ({
        ...prev,
        [rawNorm]: {
          docId: aliasDocId,
          sourceName: rawAthleteName,
          targetAthleteId: targetAthlete.athleteId,
          targetName: targetAthlete.name,
          gender: targetAthlete.gender || 'M'
        }
      }));
      try {
        await setDoc(
          doc(db, ROSTER_COLLECTION, aliasDocId),
          {
            recordType: 'NAME_ALIAS',
            sourceKey: rawNorm,
            sourceName: rawAthleteName,
            targetAthleteId: targetAthlete.athleteId,
            targetName: targetAthlete.name,
            gender: targetAthlete.gender || 'M',
            updatedAt: new Date().toISOString()
          },
          { merge: true }
        );
      } catch (_) {}
    }
  }

  const filteredStagedPostMarks = useMemo(() => {
    return stagedPostMarks.filter((m) => {
      if (postGenderFilter !== 'ALL' && m.gender !== postGenderFilter) return false;
      if (postBadgeFilter === 'RECORDS') {
        return Boolean(m.isSchoolRecord || m.isFreshmanRecord || (m.allTimeRank && m.allTimeRank <= 10));
      }
      if (postBadgeFilter === 'PR_SB') {
        return Boolean(m.isCareerPR || m.isSeasonBest);
      }
      if (postBadgeFilter === 'CC') {
        return Boolean(m.meetsCC);
      }
      if (postBadgeFilter === 'WINNERS') {
        return /^1(?:st)?$/i.test(String(m.place || '').trim());
      }
      return true;
    });
  }, [stagedPostMarks, postGenderFilter, postBadgeFilter]);

  const stagedSummaryCounts = useMemo(() => {
    return {
      total: stagedPostMarks.length,
      records: stagedPostMarks.filter(
        (m) => m.isSchoolRecord || m.isFreshmanRecord || (m.allTimeRank && m.allTimeRank <= 10)
      ).length,
      prs: stagedPostMarks.filter((m) => m.isCareerPR).length,
      cc: stagedPostMarks.filter((m) => m.meetsCC).length,
      winners: stagedPostMarks.filter((m) => /^1(?:st)?$/i.test(String(m.place || '').trim())).length
    };
  }, [stagedPostMarks]);

  async function handleCommitPostMeetToFirebase() {
    if (stagedPostMarks.length === 0) return;
    setCommittingPost(true);
    setCloudStatus('syncing');
    try {
      const overrideMeetName = postMeetName.trim();
      const overrideMeetDate = formatFlexibleMeetDate(postMeetDate.trim());
      const overrideLocation = postMeetLocation.trim();
      const overrideSeason = postMeetSeason;

      const baseMap = new Map();
      if (!isFallbackMode) {
        performances.forEach((p) => baseMap.set(p.id, p));
      }
      stagedPostMarks.forEach((m) => {
        const {
          isSchoolRecord,
          isFreshmanRecord,
          allTimeRank,
          courseRank,
          courseName,
          isCareerPR,
          isSeasonBest,
          meetsCC,
          previousBest,
          eventType,
          roundLabel,
          qualIndicator,
          diiiRankLabel,
          diiiRankNum,
          pairedPrelim,
          roundDeltaStr,
          roundImproved,
          hasCompletedFinal,
          isAdvancingPrelim,
          relayRunners,
          ...clean
        } = m;

        const finalMeetName = overrideMeetName || clean.meetName;
        const finalMeetDate = overrideMeetDate || formatFlexibleMeetDate(clean.meetDate);
        const finalLocation = overrideLocation || clean.location || '';
        const finalSeasonType = overrideSeason || clean.seasonType;
        const finalSeasonLabel = normalizeSeasonLabelFromDate(
          finalMeetDate,
          finalSeasonType,
          clean.seasonLabel
        );

        baseMap.set(clean.id, {
          ...clean,
          meetName: finalMeetName,
          meetDate: finalMeetDate,
          location: finalLocation,
          seasonType: finalSeasonType,
          seasonLabel: finalSeasonLabel
        });
      });

      const mergedAll = Array.from(baseMap.values());
      await persistMasterChunksToFirebase(mergedAll, isFallbackMode ? null : performances);

      const savedMeetName = overrideMeetName || stagedPostMarks[0]?.meetName || 'Meet';
      const savedMeetDate = overrideMeetDate || stagedPostMarks[0]?.meetDate || CURRENT_SEASON_YEAR;
      const savedSeason = overrideSeason || stagedPostMarks[0]?.seasonType || 'OUTDOOR';
      const savedLocation = overrideLocation || stagedPostMarks[0]?.location || '';
      const compKey = `${savedMeetName}|${savedMeetDate}|${savedSeason}`;
      const compDocId = compKey.replace(/[\/\\#?[\]]/g, '_');
      const existingComp = compMetadataMap[compKey] || {};
      const nextCompMeta = {
        meetName: savedMeetName,
        location: savedLocation || existingComp.location || '',
        locationType:
          savedLocation || existingComp.location
            ? existingComp.locationType ||
              venueTypeByName.get(savedLocation || existingComp.location) ||
              savedSeason
            : '',
        meetDate: savedMeetDate,
        seasonType: savedSeason,
        aliases: Array.isArray(existingComp.aliases) ? existingComp.aliases : []
      };
      await setDoc(doc(db, COMP_COLLECTION, compDocId), nextCompMeta, { merge: true }).catch(
        () => {}
      );
      if (nextCompMeta.location && nextCompMeta.locationType) {
        const vDocId = `VENUE_${nextCompMeta.location.replace(/[\/\\#?[\]]/g, '_')}`;
        await setDoc(
          doc(db, COMP_COLLECTION, vDocId),
          {
            recordType: 'VENUE',
            name: nextCompMeta.location,
            venueType: nextCompMeta.locationType
          },
          { merge: true }
        ).catch(() => {});
      }

      setPostCommitMessage(
        `✓ Committed ${stagedPostMarks.length} verified mark(s) for "${savedMeetName}" to Firestore!`
      );
      setStagedPostMarks([]);
      setPostMeetPaste('');
      await fetchFromFirebase();
    } catch (err) {
      setCloudStatus('error');
      setPostCommitMessage(`Commit Error: ${err.message}`);
    } finally {
      setCommittingPost(false);
    }
  }

  const sidRecapText = useMemo(() => {
    if (stagedPostMarks.length === 0) return '';

    const parsePlaceNum = (placeStr) => {
      const m = String(placeStr || '').trim().match(/^(\d+)/);
      return m ? parseInt(m[1], 10) : null;
    };

    const formatOrdinal = (n) => {
      if (!Number.isFinite(n)) return '';
      const mod100 = n % 100;
      if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
      if (n % 10 === 1) return `${n}st`;
      if (n % 10 === 2) return `${n}nd`;
      if (n % 10 === 3) return `${n}rd`;
      return `${n}th`;
    };

    const formatBadges = (m) => {
      const tags = [];
      if (recapBadgeVisibility.schoolRecord && m.isSchoolRecord) tags.push('SCHOOL RECORD');
      if (recapBadgeVisibility.freshmanRecord && m.isFreshmanRecord) tags.push('FRESHMAN RECORD');
      if (
        recapBadgeVisibility.top10 &&
        m.allTimeRank &&
        m.allTimeRank <= 10 &&
        !m.isSchoolRecord
      ) {
        tags.push(`No. ${m.allTimeRank} All-Time`);
      }
      if (recapBadgeVisibility.pr && m.isCareerPR) {
        tags.push(m.previousBest ? `Career PR (prev. ${m.previousBest})` : 'Career PR');
      } else if (recapBadgeVisibility.sb && m.isSeasonBest) {
        tags.push('Season Best');
      }
      if (recapBadgeVisibility.cc && m.meetsCC) tags.push('CC Qualifier');
      if (m.isWindAided) tags.push('Wind-Aided');
      if (m.round && m.round !== 'Finals') tags.push(m.round);
      return tags;
    };

    const formatMarkLine = (m) => {
      const placeNum = parsePlaceNum(m.place);
      const placeText = placeNum ? formatOrdinal(placeNum) : String(m.place || '').trim();
      const extraDetails = [];
      if (m.relayRunners) extraDetails.push(m.relayRunners);
      if (m.secondaryDisplay) extraDetails.push(m.secondaryDisplay);
      if (m.wind) extraDetails.push(`${m.wind}w`);
      if (placeText) extraDetails.push(placeText);
      const badges = formatBadges(m);
      const detailStr = extraDetails.length > 0 ? ` (${extraDetails.join(', ')})` : '';
      const badgeStr = badges.length > 0 ? ` [${badges.join(' • ')}]` : '';
      return `${m.eventName}: ${m.markDisplay}${detailStr}${badgeStr}`;
    };

    const TIERS = [
      {
        id: 'SR',
        title: 'SCHOOL RECORDS',
        test: (m) => Boolean(recapBadgeVisibility.schoolRecord && m.isSchoolRecord)
      },
      {
        id: 'FR',
        title: 'FRESHMAN RECORDS',
        test: (m) => Boolean(recapBadgeVisibility.freshmanRecord && m.isFreshmanRecord)
      },
      { id: 'WIN', title: 'EVENT WINS', test: (m) => parsePlaceNum(m.place) === 1 },
      {
        id: 'TOP3',
        title: 'EVENT TOP-3 FINISHES',
        test: (m) => {
          const p = parsePlaceNum(m.place);
          return p !== null && p >= 2 && p <= 3;
        }
      },
      {
        id: 'TOP8',
        title: 'EVENT TOP-8 FINISHES',
        test: (m) => {
          const p = parsePlaceNum(m.place);
          return p !== null && p >= 4 && p <= 8;
        }
      },
      {
        id: 'TOP10',
        title: 'ALL-TIME TOP-10 MARKS',
        test: (m) => Boolean(recapBadgeVisibility.top10 && m.allTimeRank && m.allTimeRank <= 10)
      },
      {
        id: 'PR',
        title: 'CAREER PERSONAL BESTS (PRs)',
        test: (m) => Boolean(recapBadgeVisibility.pr && m.isCareerPR)
      },
      {
        id: 'SB',
        title: 'SEASON BESTS (SBs)',
        test: (m) => Boolean(recapBadgeVisibility.sb && m.isSeasonBest && !m.isCareerPR)
      },
      {
        id: 'CC',
        title: 'CONFERENCE QUALIFIERS',
        test: (m) => Boolean(recapBadgeVisibility.cc && m.meetsCC)
      }
    ];

    const getMarkTierIndex = (m) => {
      const idx = TIERS.findIndex((t) => t.test(m));
      return idx === -1 ? 999 : idx;
    };

    const buildGenderRecap = (genderCode, genderHeading) => {
      const gMarks = stagedPostMarks.filter((m) => m.gender === genderCode);
      if (gMarks.length === 0) return [];

      // Group all marks for this gender by individual athlete
      const byAthlete = new Map();
      gMarks.forEach((m) => {
        const athKey = m.athleteId || normalizeNameKey(m.name) || m.name;
        if (!byAthlete.has(athKey)) {
          byAthlete.set(athKey, { name: m.name, marks: [] });
        }
        byAthlete.get(athKey).marks.push(m);
      });

      // Determine each athlete's highest-priority tier and sort their marks by priority
      const tierBuckets = TIERS.map((t) => ({ ...t, athletes: [] }));

      byAthlete.forEach((ath) => {
        // Pair Prelims/Semifinals with Finals in the same event when both exist
        const byEvScope = new Map();
        ath.marks.forEach((m) => {
          const scopeKey = `${m.eventId}|${m.multiParent || 'OPEN'}`;
          if (!byEvScope.has(scopeKey)) byEvScope.set(scopeKey, []);
          byEvScope.get(scopeKey).push(m);
        });

        const consolidatedMarks = [];
        byEvScope.forEach((evMarks) => {
          const prelimMark = evMarks.find(
            (x) => x.round === 'Prelims' || x.round === 'Semifinals'
          );
          const finalMark = evMarks.find((x) => !x.round || x.round === 'Finals');

          if (prelimMark && finalMark && recapBadgeVisibility.prelimDelta) {
            const isDesc =
              finalMark.eventType === 'FIELD' ||
              finalMark.eventType === 'MULTI' ||
              /m$/.test(String(finalMark.markDisplay || ''));
            const markDiff = Number((finalMark.sortValue - prelimMark.sortValue).toFixed(2));
            const markDeltaStr =
              markDiff === 0
                ? 'even'
                : isDesc
                ? `${markDiff > 0 ? '+' : ''}${markDiff.toFixed(2)}m`
                : `${markDiff > 0 ? '+' : ''}${markDiff.toFixed(2)}s`;

            const pPlace = parsePlaceNum(prelimMark.place);
            const fPlace = parsePlaceNum(finalMark.place);
            let placeDeltaStr = '';
            if (pPlace !== null && fPlace !== null && pPlace !== fPlace) {
              const spotGain = pPlace - fPlace; // positive = moved up (e.g. 4th -> 1st = +3 spots)
              placeDeltaStr =
                spotGain > 0
                  ? `+${spotGain} ${spotGain === 1 ? 'spot' : 'spots'}`
                  : `${spotGain} ${Math.abs(spotGain) === 1 ? 'spot' : 'spots'}`;
            }

            const prelimSummaryParts = [`prelim ${prelimMark.markDisplay}`];
            if (pPlace !== null) prelimSummaryParts.push(formatOrdinal(pPlace));
            const deltaParts = [markDeltaStr, placeDeltaStr].filter(Boolean);
            const prelimNote = `${prelimSummaryParts.join(', ')} • ${deltaParts.join(', ')}`;

            consolidatedMarks.push({
              ...finalMark,
              _prelimToFinalNote: prelimNote
            });

            // Keep any extra marks if there were >2 rounds (e.g., Prelims + Semis + Finals)
            evMarks.forEach((extra) => {
              if (extra !== prelimMark && extra !== finalMark) {
                consolidatedMarks.push(extra);
              }
            });
          } else {
            evMarks.forEach((single) => consolidatedMarks.push(single));
          }
        });

        const sortedMarks = [...consolidatedMarks].sort((a, b) => {
          const ta = getMarkTierIndex(a);
          const tb = getMarkTierIndex(b);
          if (ta !== tb) return ta - tb;
          const pa = parsePlaceNum(a.place) ?? 999;
          const pb = parsePlaceNum(b.place) ?? 999;
          return pa - pb;
        });

        const bestTierIdx = getMarkTierIndex(sortedMarks[0]);
        if (bestTierIdx < TIERS.length) {
          tierBuckets[bestTierIdx].athletes.push({
            name: ath.name,
            sortedMarks
          });
        }
      });

      const activeBuckets = tierBuckets.filter((b) => b.athletes.length > 0);
      if (activeBuckets.length === 0) return [];

      const out = [
        `########################################`,
        `${genderHeading} (${gMarks.length} Marks)`,
        `########################################`,
        ``
      ];

      const formatMarkWithPrelimDrop = (m) => {
        const base = formatMarkLine(m);
        if (!m._prelimToFinalNote) return base;
        if (base.includes(') [')) {
          return base.replace(') [', `; ${m._prelimToFinalNote}) [`);
        }
        if (base.endsWith(')')) {
          return `${base.slice(0, -1)}; ${m._prelimToFinalNote})`;
        }
        if (base.includes(' [')) {
          return base.replace(' [', ` (${m._prelimToFinalNote}) [`);
        }
        return `${base} (${m._prelimToFinalNote})`;
      };

      activeBuckets.forEach((bucket) => {
        out.push(`===================`);
        out.push(`${bucket.title}`);
        out.push(`===================`);

        bucket.athletes.forEach((ath) => {
          const [leadMark, ...otherMarks] = ath.sortedMarks;
          out.push(`- ${ath.name} — ${formatMarkWithPrelimDrop(leadMark)}`);
          otherMarks.forEach((om) => {
            out.push(`    • Also: ${formatMarkWithPrelimDrop(om)}`);
          });
        });

        out.push(``);
      });

      return out;
    };

    const headerLines = [
      `GETTYSBURG TRACK & FIELD — POST-MEET SID RECAP`,
      `Meet: ${postMeetName || stagedPostMarks[0]?.meetName || 'Meet Results'} (${
        postMeetDate || stagedPostMarks[0]?.meetDate || CURRENT_SEASON_YEAR
      })`,
      `Total Gettysburg Marks Evaluated: ${stagedPostMarks.length}`,
      ``
    ];

    const womensLines = buildGenderRecap('W', "WOMEN'S HIGHLIGHTS");
    const mensLines = buildGenderRecap('M', "MEN'S HIGHLIGHTS");

    return [...headerLines, ...womensLines, ...mensLines].join('\n').trim();
  }, [stagedPostMarks, postMeetName, postMeetDate, recapBadgeVisibility]);

  const enhancedSidPackage = useMemo(() => {
    if (stagedPostMarks.length === 0) {
      return {
        leadText: '',
        htmlTables: '',
        fullHtml: '',
        womensHtml: '',
        mensHtml: '',
        hasWomen: false,
        hasMen: false
      };
    }

    const escapeHtml = (str) =>
      String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const parsePlaceNum = (placeStr) => {
      const m = String(placeStr || '').trim().match(/^(\d+)/);
      return m ? parseInt(m[1], 10) : null;
    };

    const formatOrdinal = (n) => {
      if (!Number.isFinite(n)) return '';
      const mod100 = n % 100;
      if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
      if (n % 10 === 1) return `${n}st`;
      if (n % 10 === 2) return `${n}nd`;
      if (n % 10 === 3) return `${n}rd`;
      return `${n}th`;
    };

    const getPrevRecordInfo = (m, isFreshman = false) => {
      const meta = eventsCatalog.find(
        (ev) => ev.gender === m.gender && ev.eventId === m.eventId
      );
      const isDesc =
        meta?.type === 'FIELD' ||
        meta?.type === 'MULTI' ||
        m.eventType === 'FIELD' ||
        m.eventType === 'MULTI';
      const pool = effectivePerformances
        .filter((p) => {
          if (p.gender !== m.gender || p.eventId !== m.eventId || p.isWindAided) return false;
          if (isFreshman && !/^FR/i.test(String(p.classYear || ''))) return false;
          return Number.isFinite(Number(p.sortValue)) && Number(p.sortValue) > 0;
        })
        .sort((a, b) => (isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue));
      const prev = pool[0];
      if (!prev) return null;
      const yrMatch = String(prev.meetDate || prev.seasonLabel || '').match(/\b(?:19|20)\d{2}\b/);
      return {
        name: prev.name,
        mark: prev.markDisplay,
        year: yrMatch ? yrMatch[0] : prev.meetDate || ''
      };
    };

    const meetTitle = postMeetName || stagedPostMarks[0]?.meetName || 'Meet Results';
    const meetDateStr = postMeetDate || stagedPostMarks[0]?.meetDate || CURRENT_SEASON_YEAR;

    // Index prelims for prelim-to-final delta lookup in Finals tables
    const prelimByAthEvent = new Map();
    stagedPostMarks.forEach((m) => {
      if (m.round === 'Prelims' || m.round === 'Semifinals') {
        const key = `${m.athleteId || normalizeNameKey(m.name)}|${m.eventId}|${m.multiParent || 'OPEN'}`;
        prelimByAthEvent.set(key, m);
      }
    });

    const buildBadgesList = (m, includePrelimDelta = false) => {
      const badges = [];
      if (recapBadgeVisibility.schoolRecord && m.isSchoolRecord) badges.push('School Record');
      if (recapBadgeVisibility.freshmanRecord && m.isFreshmanRecord) badges.push('Freshman Record');
      if (
        recapBadgeVisibility.top10 &&
        m.allTimeRank &&
        m.allTimeRank <= 10 &&
        !m.isSchoolRecord
      ) {
        badges.push(`No. ${m.allTimeRank} All-Time`);
      }
      if (recapBadgeVisibility.pr && m.isCareerPR) {
        badges.push(m.previousBest ? `PR (prev. ${m.previousBest})` : 'PR');
      } else if (recapBadgeVisibility.sb && m.isSeasonBest) {
        badges.push('SB');
      }
      if (recapBadgeVisibility.cc && m.meetsCC) badges.push('CC Qualifier');
      if (m.isWindAided) badges.push('Wind-Aided');

      if (
        recapBadgeVisibility.prelimDelta &&
        includePrelimDelta &&
        (!m.round || m.round === 'Finals')
      ) {
        const pKey = `${m.athleteId || normalizeNameKey(m.name)}|${m.eventId}|${m.multiParent || 'OPEN'}`;
        const prelim = prelimByAthEvent.get(pKey);
        if (prelim) {
          const isDesc =
            m.eventType === 'FIELD' ||
            m.eventType === 'MULTI' ||
            /m$/.test(String(m.markDisplay || ''));
          const diff = Number((m.sortValue - prelim.sortValue).toFixed(2));
          const deltaMark =
            diff === 0
              ? 'even'
              : isDesc
              ? `${diff > 0 ? '+' : ''}${diff.toFixed(2)}m`
              : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}s`;
          const pPlace = parsePlaceNum(prelim.place);
          const fPlace = parsePlaceNum(m.place);
          const placeDiff =
            pPlace !== null && fPlace !== null && pPlace !== fPlace
              ? `, ${pPlace - fPlace > 0 ? `+${pPlace - fPlace}` : pPlace - fPlace} spots`
              : '';
          badges.push(
            `Prelim: ${prelim.markDisplay}${pPlace ? ` (${formatOrdinal(pPlace)})` : ''} • ${deltaMark}${placeDiff}`
          );
        }
      }
      return badges;
    };

    const buildGenderSection = (genderCode) => {
      const gMarks = stagedPostMarks.filter((m) => m.gender === genderCode);
      if (gMarks.length === 0) return null;

      const gLabel = genderCode === 'W' ? "Women's" : "Men's";
      const gUpper = genderCode === 'W' ? "WOMEN'S" : "MEN'S";
      const teamScore = genderCode === 'W' ? womenTeamScore.trim() : menTeamScore.trim();

      const leadLines = [`${gUpper} RECAP — ${meetTitle} (${meetDateStr})`];
      if (teamScore) {
        leadLines.push(`Team Finish: ${teamScore}`);
      }

      if (recapBadgeVisibility.schoolRecord) {
        const schoolRecords = gMarks.filter((m) => m.isSchoolRecord);
        if (schoolRecords.length > 0) {
          leadLines.push('');
          leadLines.push('SCHOOL RECORDS:');
          schoolRecords.forEach((m) => {
            const pNum = parsePlaceNum(m.place);
            const placePart = pNum ? ` (${formatOrdinal(pNum)})` : '';
            const prev = getPrevRecordInfo(m, false);
            const prevPart = prev
              ? ` — breaks previous record of ${prev.mark} set by ${prev.name}${
                  prev.year ? ` (${prev.year})` : ''
                }`
              : '';
            leadLines.push(`• ${m.name} — ${m.eventName}: ${m.markDisplay}${placePart}${prevPart}`);
          });
        }
      }

      if (recapBadgeVisibility.freshmanRecord) {
        const freshmanRecords = gMarks.filter((m) => m.isFreshmanRecord && !m.isSchoolRecord);
        if (freshmanRecords.length > 0) {
          leadLines.push('');
          leadLines.push('FRESHMAN RECORDS:');
          freshmanRecords.forEach((m) => {
            const prev = getPrevRecordInfo(m, true);
            const prevPart = prev
              ? ` — breaks previous FR record of ${prev.mark} by ${prev.name}${
                  prev.year ? ` (${prev.year})` : ''
                }`
              : '';
            leadLines.push(`• ${m.name} — ${m.eventName}: ${m.markDisplay}${prevPart}`);
          });
        }
      }

      const winners = gMarks.filter((m) => parsePlaceNum(m.place) === 1 && !m.isMultiSubEvent);
      if (winners.length > 0) {
        leadLines.push('');
        leadLines.push('EVENT WINNERS:');
        winners.forEach((m) => {
          const relayNote = m.relayRunners ? ` (${m.relayRunners})` : '';
          const extra = [];
          if (recapBadgeVisibility.top10 && m.allTimeRank && m.allTimeRank <= 10) {
            extra.push(`No. ${m.allTimeRank} All-Time`);
          }
          if (recapBadgeVisibility.pr && m.isCareerPR) extra.push('Career PR');
          else if (recapBadgeVisibility.sb && m.isSeasonBest) extra.push('Season Best');
          if (recapBadgeVisibility.cc && m.meetsCC) extra.push('CC Qualifier');
          const extraStr = extra.length > 0 ? ` [${extra.join(', ')}]` : '';
          leadLines.push(`• ${m.name}${relayNote} — ${m.eventName}: ${m.markDisplay}${extraStr}`);
        });
      }

      if (recapBadgeVisibility.top10) {
        const top10Standouts = gMarks.filter(
          (m) => m.allTimeRank && m.allTimeRank >= 2 && m.allTimeRank <= 10 && parsePlaceNum(m.place) !== 1
        );
        if (top10Standouts.length > 0) {
          leadLines.push('');
          leadLines.push('ALL-TIME TOP-10 MARKS:');
          top10Standouts.forEach((m) => {
            const pNum = parsePlaceNum(m.place);
            const placeStr = pNum ? `, ${formatOrdinal(pNum)}` : '';
            leadLines.push(
              `• ${m.name} — ${m.eventName}: ${m.markDisplay} (No. ${m.allTimeRank} All-Time${placeStr})`
            );
          });
        }
      }

      const gLeadText = leadLines.join('\n').trim();

      // Build Per-Event HTML Tables for this Gender
      const multiSubMarks = gMarks.filter((m) => m.isMultiSubEvent);
      const openMarks = gMarks.filter((m) => !m.isMultiSubEvent);
      const tableBlocks = [];

      const eventGroups = new Map();
      openMarks.forEach((m) => {
        const roundLabel = m.round || 'Finals';
        const gKey = `${m.eventId}|${roundLabel}`;
        if (!eventGroups.has(gKey)) {
          eventGroups.set(gKey, {
            eventId: m.eventId,
            eventName: m.eventName,
            round: roundLabel,
            rows: []
          });
        }
        eventGroups.get(gKey).rows.push(m);
      });

      const sortedEventGroups = Array.from(eventGroups.values()).sort((a, b) => {
        const EVENT_ORDER = [
          '55M', '60M', '100M', '200M', '300M', '400M', '500M', '600M',
          '800M', '1000M', '1500M', 'MILE', '3000M', '3000S', '5000M', '10000M',
          '55H', '60H', '100H', '110H', '400H',
          '4X100', '4X200', '4X400', '4X800', '4X1600', 'SMR', 'DMR',
          'HJ', 'PV', 'LJ', 'TJ', 'SP', 'DT', 'HT', 'JT', 'WT',
          'PENT', 'HEP', 'DEC'
        ];
        const codeA = String(a.eventId || '').replace(/^(?:IN|OUT|XC)_/i, '').toUpperCase();
        const codeB = String(b.eventId || '').replace(/^(?:IN|OUT|XC)_/i, '').toUpperCase();
        const idxA = EVENT_ORDER.indexOf(codeA);
        const idxB = EVENT_ORDER.indexOf(codeB);
        if (idxA !== -1 && idxB !== -1 && idxA !== idxB) return idxA - idxB;
        if (idxA !== -1 && idxB === -1) return -1;
        if (idxA === -1 && idxB !== -1) return 1;
        const evCmp = a.eventName.localeCompare(b.eventName);
        if (evCmp !== 0) return evCmp;
        const rOrder = { Prelims: 1, Semifinals: 2, Finals: 3 };
        return (rOrder[a.round] || 3) - (rOrder[b.round] || 3);
      });

      sortedEventGroups.forEach((grp) => {
        const hasMultipleRounds = sortedEventGroups.some(
          (other) => other !== grp && other.eventId === grp.eventId
        );
        const headerTitle = `${gLabel} ${grp.eventName}${
          hasMultipleRounds || grp.round !== 'Finals' ? ` (${grp.round})` : ''
        }`;

        const sortedRows = [...grp.rows].sort((a, b) => {
          const pa = parsePlaceNum(a.place) ?? 9999;
          const pb = parsePlaceNum(b.place) ?? 9999;
          if (pa !== pb) return pa - pb;
          return a.name.localeCompare(b.name);
        });

        const trHtml = sortedRows
          .map((r, idx) => {
            const pNum = parsePlaceNum(r.place);
            const placeDisp = pNum ? formatOrdinal(pNum) : escapeHtml(r.place || '—');
            const athleteDisp = r.relayRunners
              ? `<strong>${escapeHtml(r.name)}</strong><br><span style="font-size:11px;color:#475569;">${escapeHtml(
                  r.relayRunners
                )}</span>`
              : `<strong>${escapeHtml(r.name)}</strong>`;
            const markDisp = `${escapeHtml(r.markDisplay)}${
              r.secondaryDisplay
                ? ` <span style="color:#64748b;font-size:11px;">(${escapeHtml(r.secondaryDisplay)})</span>`
                : ''
            }${r.wind ? ` <span style="color:#64748b;font-size:11px;">(${escapeHtml(r.wind)}w)</span>` : ''}`;
            const badges = buildBadgesList(r, grp.round === 'Finals');
            const badgesHtml =
              badges.length > 0
                ? badges
                    .map(
                      (b) =>
                        `<span style="display:inline-block;background:#eef2ff;color:#002F6C;border:1px solid #c7d2fe;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;margin:1px 3px 1px 0;">${escapeHtml(
                          b
                        )}</span>`
                    )
                    .join('')
                : '<span style="color:#94a3b8;">—</span>';
            const rowBg = idx % 2 === 1 ? 'background:#f8fafc;' : 'background:#ffffff;';
            return `    <tr style="${rowBg}border-bottom:1px solid #e2e8f0;">
      <td style="padding:7px 10px;font-weight:700;color:#334155;white-space:nowrap;">${placeDisp}</td>
      <td style="padding:7px 10px;color:#0f172a;">${athleteDisp}</td>
      <td style="padding:7px 10px;font-family:monospace;font-weight:700;color:#002F6C;white-space:nowrap;">${markDisp}</td>
      <td style="padding:7px 10px;">${badgesHtml}</td>
    </tr>`;
          })
          .join('\n');

        tableBlocks.push(`<table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-family:Arial,sans-serif;font-size:13px;border:1px solid #cbd5e1;">
  <thead>
    <tr style="background:#002F6C;color:#ffffff;">
      <th colspan="4" style="padding:9px 12px;text-align:left;font-size:14px;font-weight:800;letter-spacing:0.02em;">${escapeHtml(
        headerTitle
      )}</th>
    </tr>
    <tr style="background:#1e293b;color:#f8fafc;font-size:11px;text-transform:uppercase;">
      <th style="padding:6px 10px;text-align:left;width:68px;">Place</th>
      <th style="padding:6px 10px;text-align:left;">Athlete</th>
      <th style="padding:6px 10px;text-align:left;width:120px;">Mark</th>
      <th style="padding:6px 10px;text-align:left;">Notes &amp; Badges</th>
    </tr>
  </thead>
  <tbody>
${trHtml}
  </tbody>
</table>`);
      });

      if (multiSubMarks.length > 0) {
        const multiByAth = new Map();
        multiSubMarks.forEach((m) => {
          const mType = m.multiParent || (genderCode === 'W' ? 'HEP' : 'DEC');
          const key = `${m.athleteId || normalizeNameKey(m.name)}|${mType}`;
          if (!multiByAth.has(key)) {
            multiByAth.set(key, {
              athleteId: m.athleteId,
              name: m.name,
              multiType: mType,
              legs: []
            });
          }
          multiByAth.get(key).legs.push(m);
        });

        multiByAth.forEach((grp) => {
          const multiFullName =
            grp.multiType === 'DEC'
              ? 'Decathlon'
              : grp.multiType === 'HEP'
              ? 'Heptathlon'
              : 'Pentathlon';
          const overallMark = openMarks.find(
            (om) =>
              (om.athleteId || normalizeNameKey(om.name)) ===
                (grp.athleteId || normalizeNameKey(grp.name)) &&
              /decathlon|heptathlon|pentathlon/i.test(om.eventName)
          );
          const totalPts = overallMark
            ? overallMark.markDisplay
            : String(grp.legs.reduce((sum, leg) => sum + computeMultiSubEventPoints(leg), 0));
          const overallPlace = overallMark?.place
            ? formatOrdinal(parsePlaceNum(overallMark.place)) || overallMark.place
            : '';
          const headerTitle = `${gLabel} ${multiFullName} — ${grp.name} (${totalPts} pts${
            overallPlace ? `, ${overallPlace}` : ''
          })`;

          const legRowsHtml = grp.legs
            .map((leg, idx) => {
              const cleanLegName = leg.eventName.replace(/\s*\((?:DEC|HEP|PENT|Multi)\)\s*/gi, '');
              const pNum = parsePlaceNum(leg.place);
              const placeDisp = pNum ? formatOrdinal(pNum) : escapeHtml(leg.place || '—');
              const pts = computeMultiSubEventPoints(leg);
              const badges = buildBadgesList(leg, false);
              if (pts > 0) badges.unshift(`${pts} pts`);
              const badgesHtml =
                badges.length > 0
                  ? badges
                      .map(
                        (b) =>
                          `<span style="display:inline-block;background:#f3e8ff;color:#581c87;border:1px solid #d8b4fe;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:700;margin:1px 3px 1px 0;">${escapeHtml(
                            b
                          )}</span>`
                      )
                      .join('')
                  : '<span style="color:#94a3b8;">—</span>';
              const rowBg = idx % 2 === 1 ? 'background:#f8fafc;' : 'background:#ffffff;';
              return `    <tr style="${rowBg}border-bottom:1px solid #e2e8f0;">
      <td style="padding:7px 10px;font-weight:700;color:#0f172a;">${escapeHtml(cleanLegName)}</td>
      <td style="padding:7px 10px;font-weight:700;color:#334155;">${placeDisp}</td>
      <td style="padding:7px 10px;font-family:monospace;font-weight:700;color:#002F6C;">${escapeHtml(
        leg.markDisplay
      )}${leg.wind ? ` (${escapeHtml(leg.wind)}w)` : ''}</td>
      <td style="padding:7px 10px;">${badgesHtml}</td>
    </tr>`;
            })
            .join('\n');

          tableBlocks.push(`<table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-family:Arial,sans-serif;font-size:13px;border:1px solid #cbd5e1;">
  <thead>
    <tr style="background:#002F6C;color:#ffffff;">
      <th colspan="4" style="padding:9px 12px;text-align:left;font-size:14px;font-weight:800;letter-spacing:0.02em;">${escapeHtml(
        headerTitle
      )}</th>
    </tr>
    <tr style="background:#1e293b;color:#f8fafc;font-size:11px;text-transform:uppercase;">
      <th style="padding:6px 10px;text-align:left;">Sub-Event</th>
      <th style="padding:6px 10px;text-align:left;width:68px;">Place</th>
      <th style="padding:6px 10px;text-align:left;width:120px;">Mark</th>
      <th style="padding:6px 10px;text-align:left;">Points &amp; Badges</th>
    </tr>
  </thead>
  <tbody>
${legRowsHtml}
  </tbody>
</table>`);
        });
      }

      const sectionBannerHtml = `<div style="background:#E87722;color:#ffffff;padding:8px 12px;font-family:Arial,sans-serif;font-size:14px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase;margin:16px 0 10px 0;border-radius:4px;">${escapeHtml(
        `${gUpper} RECAP`
      )}</div>`;

      const leadHtmlParagraphs = gLeadText
        .split('\n\n')
        .map(
          (block) =>
            `<p style="margin:0 0 10px 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.55;color:#0f172a;">${block
              .split('\n')
              .map((l) => escapeHtml(l))
              .join('<br>')}</p>`
        )
        .join('\n');

      const tablesHtml = tableBlocks.join('\n\n');
      const sectionHtml = `${sectionBannerHtml}\n${leadHtmlParagraphs}\n\n${tablesHtml}`.trim();

      return {
        leadText: gLeadText,
        tablesHtml,
        sectionHtml
      };
    };

    const womensSec = buildGenderSection('W');
    const mensSec = buildGenderSection('M');

    const combinedLeadText = [womensSec?.leadText, mensSec?.leadText]
      .filter(Boolean)
      .join('\n\n========================================\n\n');
    const combinedHtml = [womensSec?.sectionHtml, mensSec?.sectionHtml]
      .filter(Boolean)
      .join('\n\n<hr style="border:none;border-top:3px solid #002F6C;margin:24px 0;">\n\n');

    return {
      leadText: combinedLeadText,
      htmlTables: combinedHtml,
      fullHtml: combinedHtml,
      womensHtml: womensSec?.sectionHtml || '',
      mensHtml: mensSec?.sectionHtml || '',
      hasWomen: Boolean(womensSec),
      hasMen: Boolean(mensSec)
    };
  }, [
    stagedPostMarks,
    postMeetName,
    postMeetDate,
    womenTeamScore,
    menTeamScore,
    eventsCatalog,
    effectivePerformances,
    recapBadgeVisibility
  ]);

  const athleteSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return masterRosterList.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 8);
  }, [searchQuery, masterRosterList]);

  const modalDossier = useMemo(() => {
    if (!selectedAthlete) return null;
    const eventMap = new Map();
    eventsCatalog.forEach((ev) => eventMap.set(`${ev.gender}|${ev.eventId}`, ev));

    const marks = effectivePerformances.filter(
      (p) => p.athleteId === selectedAthlete.athleteId || p.name === selectedAthlete.name
    );

    const bestByEvent = new Map();
    marks.forEach((m) => {
      const meta = eventMap.get(`${m.gender}|${m.eventId}`);
      const isDesc = meta?.type === 'FIELD' || meta?.type === 'MULTI';
      const prev = bestByEvent.get(m.eventId);
      if (!prev || (isDesc ? m.sortValue > prev.sortValue : m.sortValue < prev.sortValue)) {
        bestByEvent.set(m.eventId, m);
      }
    });

    return {
      marks,
      careerPRs: Array.from(bestByEvent.values())
    };
  }, [selectedAthlete, effectivePerformances, eventsCatalog]);

  const activeMeetMarksCount =
    stagedPostMarks.length > 0 ? stagedPostMarks.length : evaluatedLiveMarks.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* =================================================================== */}
      {/* TOP GLOBAL HEADER                                                   */}
      {/* =================================================================== */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div
            onClick={() => setActiveSection('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
              <Timer className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight group-hover:text-orange-300 transition">
                Gettysburg Track &amp; Field / XC Command Center
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Program History and Records • Live Meet &amp; SID Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative hidden md:block w-52">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search athlete..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800/90 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-orange-500 focus:bg-slate-800 focus:outline-none"
              />
              {athleteSearchResults.length > 0 && (
                <div className="absolute right-0 z-40 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl">
                  {athleteSearchResults.map((a) => (
                    <button
                      key={a.athleteId}
                      onClick={() => {
                        setSelectedAthlete(a);
                        setSearchQuery('');
                      }}
                      className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-xs last:border-none hover:bg-orange-50"
                    >
                      <span className="font-bold text-[#002F6C]">{a.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {a.gender === 'M' ? "Men's" : "Women's"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={fetchFromFirebase}
              disabled={loading}
              title={cloudSourceDetail}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                cloudStatus === 'synced'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                  : cloudStatus === 'syncing'
                  ? 'bg-slate-800 text-slate-300 border-slate-700'
                  : cloudStatus === 'error'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
              }`}
            >
              {cloudStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Cloud Synced ({effectivePerformances.length.toLocaleString()})
                  </span>
                </>
              ) : cloudStatus === 'syncing' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-orange-400" />
                  <span>Connecting...</span>
                </>
              ) : cloudStatus === 'error' ? (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-rose-400" />
                  <span>Cloud Error</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>Preview Seed (0 DB)</span>
                </>
              )}
            </button>

            {activeSection !== 'home' && (
              <button
                onClick={() => setActiveSection('home')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
              >
                <Home className="w-4 h-4 text-orange-400" />
                <span>Command Hub</span>
              </button>
            )}
          </div>
        </div>

        {activeSection !== 'home' && (
          <div className="bg-slate-950/70 border-t border-slate-800 overflow-x-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 py-1.5 text-xs font-semibold whitespace-nowrap">
              {[
                {
                  id: 'history',
                  label: '1. Master Data',
                  icon: Database,
                  activeClass: 'bg-cyan-600 text-white shadow-sm'
                },
                {
                  id: 'records',
                  label: '2. Record Book',
                  icon: Trophy,
                  activeClass: 'bg-amber-500 text-slate-950 shadow-sm'
                },
                {
                  id: 'inmeet',
                  label: '3. Live Meet Tracking',
                  icon: Sparkles,
                  activeClass: 'bg-indigo-600 text-white shadow-sm'
                },
                {
                  id: 'postmeet',
                  label: '4. Post-Meet & SID',
                  icon: Award,
                  activeClass: 'bg-emerald-600 text-white shadow-sm'
                }
              ].map((nav) => {
                const active = activeSection === nav.id;
                return (
                  <button
                    key={nav.id}
                    onClick={() => setActiveSection(nav.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      active
                        ? nav.activeClass
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {renderLucideIcon(nav.icon, 'w-3.5 h-3.5')}
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {!loading && isFallbackMode && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-[11px] font-semibold text-amber-900">
          <span>
            <strong>Preview Seed Mode:</strong> Displaying 16 built-in Gettysburg sample marks because{' '}
            <code>xctf-records</code> Firestore currently has 0 saved documents. Click{' '}
            <button
              onClick={() => {
                setActiveSection('history');
                setHistoryTab('import');
              }}
              className="font-extrabold underline hover:text-[#E87722]"
            >
              Import &amp; Reconcile
            </button>{' '}
            to sync your Master_Performances rows.
          </span>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* ==================================================================== */}
        {/* SECTION 0: HOME COMMAND HUB                                          */}
        {/* ==================================================================== */}
        {activeSection === 'home' && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-gradient-to-r from-[#002F6C] via-[#003b85] to-[#001f49] p-6 text-white shadow-md sm:p-8">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                    Gettysburg Track &amp; Field / XC Operations Hub
                  </span>
                  <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Program Record Book &amp; Live Meet Analytics
                  </h2>
                  <p className="text-xs leading-relaxed text-blue-100/90 sm:text-sm">
                    Centralized Gettysburg College Track &amp; Field and Cross Country database
                    ({effectivePerformances.length.toLocaleString()}{' '}
                    marks across {masterRosterList.length.toLocaleString()} athletes, including{' '}
                    {activeRosterCount} active student-athletes).
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-xs">
                    <div className="font-mono text-xl font-black text-white sm:text-2xl">
                      {effectivePerformances.length.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                      Total Marks
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-xs">
                    <div className="font-mono text-xl font-black text-emerald-300 sm:text-2xl">
                      {activeRosterCount}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                      Active Roster
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-center backdrop-blur-xs">
                    <div className="font-mono text-xl font-black text-orange-300 sm:text-2xl">
                      {activeMeetMarksCount}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                      Staged Meet
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div
                onClick={() => setActiveSection('history')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-600 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 transition group-hover:bg-cyan-600 group-hover:text-white">
                    <Database className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                    Section 1 • Master Data
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Import, Roster, Venues &amp; Competitions
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Manage your 3-tier Venues, Competition Series, Meet Editions, Master Roster,
                    Events, Pre-TFRRS Single-Meet AI Importer, and Duplicate Scanner.
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-700 group-hover:translate-x-1 transition">
                  <span>Open Master Data</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>

              <div
                onClick={() => setActiveSection('records')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-amber-500 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition group-hover:bg-amber-500 group-hover:text-white">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Section 2 • Record Book
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    All-Time Top 10, XC Course Top 20 &amp; Exports
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Explore School Records, Freshman Records, All-Time Top 10 lists, Cross Country
                    Course Top-20 leaderboards, and Sidearm HTML/Season Best exports.
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 group-hover:translate-x-1 transition">
                  <span>Open Record Book</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>

              <div
                onClick={() => setActiveSection('inmeet')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-600 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    Section 3 • Live Meet Tracking
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    AthleticLIVE Poller, Deck Lookup &amp; CC Standards
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Lock in a scheduled competition, poll live Gettysburg results, track combined
                    events &amp; prelims-to-finals, and check Centennial Conference qualifying marks.
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 group-hover:translate-x-1 transition">
                  <span>Open Live Tracking</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>

              <div
                onClick={() => setActiveSection('postmeet')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-600 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                    <Award className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Section 4 • Post-Meet &amp; SID
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Audit Results, Generate SID Recap &amp; Commit
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Verify final marks against your scheduled meet, auto-generate formatted SID
                    recaps and Sidearm event tables, and commit verified marks to Firestore.
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 group-hover:translate-x-1 transition">
                  <span>Open Post-Meet &amp; SID</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* SECTION 1: MASTER DATA (IMPORT, ROSTER, COMPETITIONS, EVENTS, DB)    */}
        {/* ==================================================================== */}
        {activeSection === 'history' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-700">
                  Section 1 • Master Data &amp; Historical Archive
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Import Results, Master Roster, 3-Tier Competitions, Events &amp; Committed DB
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'import', label: 'Import & Reconcile', icon: Upload },
                  { id: 'roster', label: `Roster (${masterRosterList.length})`, icon: Users },
                  { id: 'competitions', label: `Competitions (${filteredCompetitions.length})`, icon: Flag },
                  { id: 'events', label: 'Events', icon: Layers },
                  { id: 'committed', label: `Committed DB (${effectivePerformances.length})`, icon: Database }
                ].map((tab) => {
                  const active = historyTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setHistoryTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-cyan-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {renderLucideIcon(tab.icon, 'h-3.5 w-3.5')}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SUB-TAB 1: IMPORT & RECONCILE */}
            {historyTab === 'import' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#002F6C]">
                        Import Historical &amp; Pre-TFRRS Performances
                      </h3>
                      <p className="text-xs text-slate-500">
                        Choose bulk Google Sheets TSV, AI-powered Pre-TFRRS Single-Meet extraction,
                        or Record Book Top-10 archival rows.
                      </p>
                    </div>
                    <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 text-xs">
                      <button
                        onClick={() => setImportMode('sheets')}
                        className={`rounded-md px-3 py-1 font-bold ${
                          importMode === 'sheets'
                            ? 'bg-[#002F6C] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Google Sheets TSV (19-Col)
                      </button>
                      <button
                        onClick={() => setImportMode('ai_single_meet')}
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-bold ${
                          importMode === 'ai_single_meet'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        Pre-TFRRS Single Meet (AI)
                      </button>
                      <button
                        onClick={() => setImportMode('pretfrrs')}
                        className={`rounded-md px-3 py-1 font-bold ${
                          importMode === 'pretfrrs'
                            ? 'bg-[#E87722] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Record Book Top-10 (# / ^)
                      </button>
                    </div>
                  </div>

                  {importMode === 'sheets' && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl border border-orange-200/80 bg-orange-50/60 px-3 py-2 text-xs">
                      <span className="font-semibold text-orange-950">
                        Only import Specialty / Non-Traditional events (55m/55H, 300m–1000m, 1500m,
                        SMR/4x200/4x800/4x1600/DMR, non-4K/5K/6K/8K XC)
                      </span>
                      <button
                        type="button"
                        onClick={() => setNonTradOnlyImport((v) => !v)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-extrabold transition ${
                          nonTradOnlyImport
                            ? 'bg-[#E87722] text-white shadow-2xs'
                            : 'border border-orange-300 bg-white text-orange-900 hover:bg-orange-100'
                        }`}
                      >
                        {nonTradOnlyImport ? 'Specialty Only: ON' : 'Specialty Only: OFF'}
                      </button>
                    </div>
                  )}

                  {importMode === 'sheets' ? (
                    <textarea
                      rows={7}
                      value={sheetsPasteText}
                      onChange={(e) => setSheetsPasteText(e.target.value)}
                      disabled={syncingSheets}
                      placeholder="Select rows (Columns A–S) in Google Sheets Master_Performances, copy (Ctrl/Cmd+C), and paste here..."
                      className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                    />
                  ) : importMode === 'ai_single_meet' ? (
                    <div className="mt-3 space-y-3">
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
                            1. Select Scheduled Historical Competition (or Fill Details Below):
                          </label>
                          {aiSingleCompKey && (
                            <button
                              type="button"
                              onClick={() => setAiSingleCompKey('')}
                              className="text-[11px] font-bold text-indigo-700 hover:underline"
                            >
                              Unlock / Manual Edit
                            </button>
                          )}
                        </div>
                        <select
                          value={aiSingleCompKey}
                          onChange={(e) => handleSelectAiSingleScheduledCompetition(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#002F6C] focus:border-indigo-600 focus:outline-none"
                        >
                          <option value="">
                            -- Pick Pre-Entered Competition ({scheduledCompetitionsOptions.length}{' '}
                            available) or Enter Manually --
                          </option>
                          {scheduledCompetitionsOptions.map((c) => (
                            <option key={c.key} value={c.key}>
                              [{c.seasonType}] {c.meetName}
                              {c.meetDate ? ` — ${c.meetDate}` : ''}
                              {c.location ? ` (${c.location})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                        <input
                          type="text"
                          value={aiSingleMeetName}
                          onChange={(e) => {
                            setAiSingleCompKey('');
                            setAiSingleMeetName(e.target.value);
                          }}
                          placeholder="Meet Name (e.g. 1998 Centennial Champs)"
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          list="ai-single-canonical-venues"
                          value={aiSingleLocation}
                          onChange={(e) => {
                            setAiSingleCompKey('');
                            setAiSingleLocation(e.target.value);
                          }}
                          placeholder="Venue / XC Course (optional)"
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
                        />
                        <datalist id="ai-single-canonical-venues">
                          {canonicalLocationsList.map((loc) => (
                            <option key={loc.name} value={loc.name} />
                          ))}
                        </datalist>
                        <input
                          type="text"
                          value={aiSingleMeetDate}
                          onChange={(e) => {
                            setAiSingleCompKey('');
                            setAiSingleMeetDate(e.target.value);
                          }}
                          placeholder="Date (e.g. May 2, 1998)"
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
                        />
                        <select
                          value={aiSingleSeason}
                          onChange={(e) => {
                            setAiSingleCompKey('');
                            setAiSingleSeason(e.target.value);
                          }}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-800"
                        >
                          <option value="INDOOR">INDOOR</option>
                          <option value="OUTDOOR">OUTDOOR</option>
                          <option value="XC">XC</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-600">Gender Hint:</span>
                          <select
                            value={aiSingleDefaultGender}
                            onChange={(e) => setAiSingleDefaultGender(e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                          >
                            <option value="AUTO">Auto-Detect from Headers</option>
                            <option value="M">Men&apos;s Only</option>
                            <option value="W">Women&apos;s Only</option>
                          </select>

                          {aiSingleSeason === 'XC' && (
                            <select
                              value={aiSingleDefaultXcEvent}
                              onChange={(e) => setAiSingleDefaultXcEvent(e.target.value)}
                              className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-extrabold text-emerald-950"
                            >
                              <option value="AUTO">XC Distance: Auto (8K M / 6K W)</option>
                              <option value="XC_4K">XC Distance: 4K</option>
                              <option value="XC_5K">XC Distance: 5K</option>
                              <option value="XC_6K">XC Distance: 6K</option>
                              <option value="XC_8K">XC Distance: 8K</option>
                              <option value="XC_10K">XC Distance: 10K</option>
                              <option value="XC_1.24MI">XC Distance: 1.24 Mile</option>
                              <option value="XC_3K">XC Distance: 3K</option>
                              <option value="XC_3.4MI">XC Distance: 3.4 Mile</option>
                              <option value="XC_4MI">XC Distance: 4 Mile</option>
                              <option value="XC_5MI">XC Distance: 5 Mile</option>
                            </select>
                          )}

                          <input
                            type="password"
                            value={geminiApiKey}
                            onChange={(e) => setGeminiApiKey(e.target.value)}
                            placeholder="Optional Gemini API Key (blank = built-in local parser)"
                            className="w-60 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-indigo-600 focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setAiSingleGettysburgOnly((v) => !v)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                            aiSingleGettysburgOnly
                              ? 'border-indigo-300 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {aiSingleGettysburgOnly
                            ? 'Filter: Gettysburg Rows Only (Multi-Team Paste)'
                            : 'Filter: Extract All Rows (Gettysburg-Only Paste)'}
                        </button>
                      </div>

                      <textarea
                        rows={7}
                        value={aiSingleRawText}
                        onChange={(e) => setAiSingleRawText(e.target.value)}
                        disabled={aiSingleParsing || syncingSheets}
                        placeholder="Paste ANY pre-TFRRS meet results format here (PDF copy-paste, HTML tables, old Hy-Tek flat text, newspaper box scores, yard distances, imperial field marks, hand times #)..."
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-900">
                          {aiSingleStatus ||
                            'Works out-of-the-box with zero API key (or paste a Gemini key for unstructured newspaper/OCR layouts).'}
                        </span>
                        <button
                          type="button"
                          onClick={handleParseAiSingleMeetResults}
                          disabled={aiSingleParsing || syncingSheets || !aiSingleRawText.trim()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40"
                        >
                          <Sparkles
                            className={`h-3.5 w-3.5 ${aiSingleParsing ? 'animate-spin' : ''}`}
                          />
                          {aiSingleParsing ? 'Extracting Marks...' : 'Extract & Stage Meet'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <select
                          value={preTfrrsGender}
                          onChange={(e) => setPreTfrrsGender(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="M">Men&apos;s Record Table</option>
                          <option value="W">Women&apos;s Record Table</option>
                        </select>
                        <select
                          value={preTfrrsSeason}
                          onChange={(e) => {
                            const nextS = e.target.value;
                            setPreTfrrsSeason(nextS);
                            const firstEv = eventsCatalog.find(
                              (ev) => ev.gender === preTfrrsGender && ev.season === nextS
                            );
                            if (firstEv) setPreTfrrsEventId(firstEv.eventId);
                          }}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="INDOOR">Indoor</option>
                          <option value="OUTDOOR">Outdoor</option>
                          <option value="XC">Cross Country</option>
                        </select>
                        <select
                          value={preTfrrsEventId}
                          onChange={(e) => setPreTfrrsEventId(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800"
                        >
                          {eventsCatalog
                            .filter(
                              (ev) => ev.gender === preTfrrsGender && ev.season === preTfrrsSeason
                            )
                            .map((ev) => (
                              <option key={ev.eventId} value={ev.eventId}>
                                {ev.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <textarea
                        rows={6}
                        value={preTfrrsText}
                        onChange={(e) => setPreTfrrsText(e.target.value)}
                        disabled={syncingSheets}
                        placeholder={`Paste Pre-TFRRS All-Time Top 10 rows (handles # hand-timed & ^ yard-converted), e.g.:\n1\tArif Husain\t10.64\tCentennial Championships\t1993\n2\tDon Ardinger\t10.74#\tMAC Championships\t1965`}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#E87722] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-600">
                      {parsedImportRows.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> Staged{' '}
                          <strong>{parsedImportRows.length.toLocaleString()}</strong> valid rows (
                          {parsedImportRows.filter((r) => r.isReconciled).length.toLocaleString()}{' '}
                          matched to existing roster)
                        </span>
                      ) : (
                        'Paste rows above to preview and reconcile before committing...'
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {(sheetsPasteText || preTfrrsText || aiSingleRawText || aiSingleStagedRows.length > 0) && (
                        <button
                          onClick={() => {
                            setSheetsPasteText('');
                            setPreTfrrsText('');
                            setAiSingleRawText('');
                            setAiSingleStagedRows([]);
                            setImportEventOverrides({});
                            setAiSingleStatus('');
                            setAliasOverrides({});
                            setSheetsSyncProgress('');
                          }}
                          disabled={syncingSheets || aiSingleParsing}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        onClick={handleSyncImportToFirebase}
                        disabled={syncingSheets || parsedImportRows.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E87722] px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-orange-600 disabled:opacity-40"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {syncingSheets ? 'Syncing to Firebase...' : 'Sync Reconciled Rows to DB'}
                      </button>
                    </div>
                  </div>

                  {sheetsSyncProgress && (
                    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-[#002F6C]">
                      {sheetsSyncProgress}
                    </div>
                  )}
                </div>

                {parsedImportRows.length > 0 && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700">
                      <span>
                        Staging &amp; Alias Reconciliation Preview (Showing first{' '}
                        {Math.min(50, parsedImportRows.length)} of{' '}
                        {parsedImportRows.length.toLocaleString()})
                      </span>
                      {parsedImportRows.some((r) => r.seasonType === 'XC') && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-500">
                            Batch Set XC Distance:
                          </span>
                          {['XC_4K', 'XC_5K', 'XC_6K', 'XC_8K', 'XC_10K'].map((evCode) => (
                            <button
                              key={evCode}
                              type="button"
                              onClick={() => {
                                setImportEventOverrides((prev) => {
                                  const next = { ...prev };
                                  parsedImportRows.forEach((r) => {
                                    if (r.seasonType === 'XC') next[r.id] = evCode;
                                  });
                                  return next;
                                });
                              }}
                              className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-100"
                            >
                              {evCode.replace('XC_', '')}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Pasted Name</th>
                            <th className="px-3 py-2">Roster Reconciliation</th>
                            <th className="px-3 py-2">Season / Event</th>
                            <th className="px-3 py-2">Round</th>
                            <th className="px-3 py-2">Mark</th>
                            <th className="px-3 py-2">Meet &amp; Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedImportRows.slice(0, 50).map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-bold text-slate-900">{r.name}</td>
                              <td className="px-3 py-2">
                                {r.isReconciled ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                    ✓ Linked: {r.matchedName}
                                  </span>
                                ) : (
                                  <select
                                    value={aliasOverrides[r.id] || ''}
                                    onChange={(e) =>
                                      setAliasOverrides((prev) => ({
                                        ...prev,
                                        [r.id]: e.target.value
                                      }))
                                    }
                                    className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                                  >
                                    <option value="">Create New Roster Entry</option>
                                    {masterRosterList.map((a) => (
                                      <option key={a.athleteId} value={a.athleteId}>
                                        Link to: {a.name}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-700">
                                <div className="inline-flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-slate-500">{r.seasonType}</span>
                                  <select
                                    value={r.eventId}
                                    onChange={(e) =>
                                      setImportEventOverrides((prev) => ({
                                        ...prev,
                                        [r.id]: e.target.value
                                      }))
                                    }
                                    className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#002F6C]"
                                  >
                                    {eventsCatalog
                                      .filter(
                                        (ev) =>
                                          ev.gender === r.gender && ev.season === r.seasonType
                                      )
                                      .map((ev) => (
                                        <option key={ev.eventId} value={ev.eventId}>
                                          {ev.name}
                                        </option>
                                      ))}
                                  </select>
                                  {r.multiParent && (
                                    <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                      {r.multiParent}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                {r.round ? (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                      r.round === 'Prelims'
                                        ? 'bg-amber-100 text-amber-900'
                                        : r.round === 'Semifinals'
                                        ? 'bg-sky-100 text-sky-900'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {r.round}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono font-bold text-[#002F6C]">
                                {r.markDisplay}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                {r.meetName} • {r.meetDate}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 2: MASTER ROSTER */}
            {historyTab === 'roster' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {/* Quick-Add Single Athlete & Mass Roster Importer Controls */}
                <div className="space-y-3 border-b border-slate-200 bg-blue-50/40 p-4">
                  <form
                    onSubmit={handleQuickAddSingleRoster}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#002F6C]">
                        Quick-Add Athlete:
                      </span>
                      <input
                        type="text"
                        value={quickAddRosterName}
                        onChange={(e) => setQuickAddRosterName(e.target.value)}
                        placeholder="Full Name (e.g. Jane Doe)"
                        className="w-48 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-[#002F6C] focus:outline-none"
                      />
                      <select
                        value={quickAddRosterGender}
                        onChange={(e) => setQuickAddRosterGender(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      >
                        <option value="M">Men&apos;s</option>
                        <option value="W">Women&apos;s</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setQuickAddRosterActive((v) => !v)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-extrabold ${
                          quickAddRosterActive
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {quickAddRosterActive ? 'Active' : 'Inactive'}
                      </button>
                      <input
                        type="text"
                        value={quickAddRosterCustomId}
                        onChange={(e) => setQuickAddRosterCustomId(e.target.value)}
                        placeholder="Optional TFRRS / Custom ID"
                        className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 focus:border-[#002F6C] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={savingQuickRoster || !quickAddRosterName.trim()}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#002F6C] px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-blue-900 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {savingQuickRoster ? 'Adding...' : 'Add Athlete'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowMassRosterImporter((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                        showMassRosterImporter
                          ? 'border-[#E87722] bg-[#E87722] text-white'
                          : 'border-slate-300 bg-white text-[#002F6C] hover:bg-slate-50'
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {showMassRosterImporter ? 'Close Mass Importer' : 'Mass Roster Importer'}
                    </button>
                  </form>

                  {rosterActionStatus && (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                      <span>{rosterActionStatus}</span>
                      <button
                        type="button"
                        onClick={() => setRosterActionStatus('')}
                        className="text-emerald-700 hover:text-emerald-950"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {showMassRosterImporter && (
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-[#002F6C]">
                            Mass Roster Importer (Sidearm CSV, Excel/TSV, or Name List)
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Paste one athlete per line (supports <code>Name</code>,{' '}
                            <code>Name, Gender, Active, TFRRS_ID</code>, or <code>Last, First</code>).
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[11px] font-bold text-slate-500">Defaults:</span>
                          <select
                            value={massRosterDefaultGender}
                            onChange={(e) => setMassRosterDefaultGender(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-800"
                          >
                            <option value="M">Men&apos;s</option>
                            <option value="W">Women&apos;s</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setMassRosterDefaultActive((v) => !v)}
                            className={`rounded-lg border px-2 py-1 text-xs font-extrabold ${
                              massRosterDefaultActive
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-300 bg-slate-50 text-slate-600'
                            }`}
                          >
                            {massRosterDefaultActive ? 'Active' : 'Inactive'}
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={5}
                        value={massRosterPasteText}
                        onChange={(e) => setMassRosterPasteText(e.target.value)}
                        placeholder={`Paste athlete lines here, e.g.:\nStefano Orlando\tM\tActive\nLillian Boudreau, W, Active\nCaryn Rippey`}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">
                          {parsedMassRosterRows.length > 0 ? (
                            <>
                              Ready to sync <strong>{parsedMassRosterRows.length}</strong> athletes (
                              <span className="font-bold text-emerald-700">
                                {parsedMassRosterRows.filter((r) => !r.isExisting).length} new
                              </span>
                              ,{' '}
                              <span className="font-bold text-slate-700">
                                {parsedMassRosterRows.filter((r) => r.isExisting).length} existing
                              </span>
                              )
                            </>
                          ) : (
                            'Paste athlete rows above to preview...'
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          {massRosterPasteText && (
                            <button
                              type="button"
                              onClick={() => setMassRosterPasteText('')}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                            >
                              Clear
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleMassImportRoster}
                            disabled={syncingMassRoster || parsedMassRosterRows.length === 0}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E87722] px-4 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-orange-600 disabled:opacity-40"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            {syncingMassRoster
                              ? 'Importing...'
                              : `Sync ${parsedMassRosterRows.length} Athletes`}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Master Roster Filter & Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => {
                        setRosterSearch(e.target.value);
                        setRosterPage(1);
                      }}
                      placeholder="Filter roster by name or ID..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                      {[
                        { id: 'ALL', label: 'All' },
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => {
                            setRosterGenderFilter(g.id);
                            setRosterPage(1);
                          }}
                          className={`rounded-md px-2.5 py-1 font-bold ${
                            rosterGenderFilter === g.id ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        setRosterActiveOnly((v) => !v);
                        setRosterPage(1);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        rosterActiveOnly
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      Active Only ({activeRosterCount})
                    </button>

                    {duplicateNameSet.size > 0 && (
                      <button
                        onClick={() => {
                          setRosterDuplicatesOnly((v) => !v);
                          setRosterPage(1);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                          rosterDuplicatesOnly
                            ? 'border-amber-400 bg-amber-100 text-amber-950'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        Duplicate Names ({duplicateNameSet.size})
                      </button>
                    )}
                  </div>
                </div>

                {/* Master Roster Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <SortableHeader
                          label="Athlete Name"
                          sortKey="name"
                          sortConfig={rosterSort}
                          onToggle={(k) => {
                            setRosterSort((prev) => toggleSortConfig(prev, k));
                            setRosterPage(1);
                          }}
                        />
                        <SortableHeader
                          label="Gender"
                          sortKey="gender"
                          sortConfig={rosterSort}
                          onToggle={(k) => {
                            setRosterSort((prev) => toggleSortConfig(prev, k));
                            setRosterPage(1);
                          }}
                        />
                        <SortableHeader
                          label="Status"
                          sortKey="isActive"
                          sortConfig={rosterSort}
                          onToggle={(k) => {
                            setRosterSort((prev) => toggleSortConfig(prev, k));
                            setRosterPage(1);
                          }}
                        />
                        <SortableHeader
                          label="Marks"
                          sortKey="markCount"
                          sortConfig={rosterSort}
                          onToggle={(k) => {
                            setRosterSort((prev) => toggleSortConfig(prev, k));
                            setRosterPage(1);
                          }}
                        />
                        <th className="px-4 py-2.5">Athlete ID &amp; Aliases</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredMasterRoster.slice((rosterPage - 1) * 50, rosterPage * 50).map((ath) => {
                        const isEditing = editingRosterId === ath.athleteId;
                        const isMerging = mergingRosterId === ath.athleteId;
                        const savedAliases = Array.isArray(rosterOverrides[ath.athleteId]?.aliases)
                          ? rosterOverrides[ath.athleteId].aliases
                          : [];
                        const isDupName = duplicateNameSet.has(normalizeNameKey(ath.name));
                        const mergeCandidates = isMerging
                          ? masterRosterList
                              .filter((cand) => cand.athleteId !== ath.athleteId)
                              .sort((x, y) => {
                                const xSame =
                                  normalizeNameKey(x.name) === normalizeNameKey(ath.name) ? 0 : 1;
                                const ySame =
                                  normalizeNameKey(y.name) === normalizeNameKey(ath.name) ? 0 : 1;
                                if (xSame !== ySame) return xSame - ySame;
                                return x.name.localeCompare(y.name);
                              })
                          : [];

                        return (
                          <tr key={ath.athleteId} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-bold text-slate-900">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editRosterDraft.name}
                                  onChange={(e) =>
                                    setEditRosterDraft((d) => ({ ...d, name: e.target.value }))
                                  }
                                  className="w-48 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                                />
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAthlete(ath)}
                                    className="font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                                  >
                                    {ath.name}
                                  </button>
                                  {isDupName && (
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                                      DUP NAME
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">
                              {isEditing ? (
                                <select
                                  value={editRosterDraft.gender}
                                  onChange={(e) =>
                                    setEditRosterDraft((d) => ({ ...d, gender: e.target.value }))
                                  }
                                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                                >
                                  <option value="M">M</option>
                                  <option value="W">W</option>
                                </select>
                              ) : (
                                ath.gender
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {isEditing ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditRosterDraft((d) => ({ ...d, isActive: !d.isActive }))
                                  }
                                  className={`rounded px-2 py-0.5 text-[11px] font-extrabold ${
                                    editRosterDraft.isActive
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {editRosterDraft.isActive ? 'ACTIVE' : 'ALUMNI / INACTIVE'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleRosterActive(ath)}
                                  className={`rounded px-2 py-0.5 text-[11px] font-extrabold transition ${
                                    ath.isActive
                                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {ath.isActive ? 'ACTIVE' : 'INACTIVE'}
                                </button>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono font-bold text-[#002F6C]">
                              {ath.markCount}
                            </td>
                            <td className="px-4 py-2.5">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editRosterDraft.aliasesText || ''}
                                  onChange={(e) =>
                                    setEditRosterDraft((d) => ({
                                      ...d,
                                      aliasesText: e.target.value
                                    }))
                                  }
                                  placeholder="Semicolon-separated name aliases..."
                                  className="w-56 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                />
                              ) : (
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="font-mono text-[11px] text-slate-500">
                                    {ath.athleteId}
                                  </span>
                                  {savedAliases.map((al) => (
                                    <span
                                      key={al}
                                      className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#002F6C]"
                                    >
                                      aka {al}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveMasterRosterEdit(ath)}
                                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                    >
                                      <Save className="h-3 w-3" /> Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingRosterId(null)}
                                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : isMerging ? (
                                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                                    <select
                                      value={mergeTargetAthleteId}
                                      onChange={(e) => setMergeTargetAthleteId(e.target.value)}
                                      className="max-w-xs rounded border border-amber-400 bg-white px-2 py-1 text-[11px] font-bold text-slate-900"
                                    >
                                      <option value="">Select target athlete...</option>
                                      {mergeCandidates.map((cand) => (
                                        <option key={cand.athleteId} value={cand.athleteId}>
                                          {cand.name} ({cand.athleteId} • {cand.markCount} marks)
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMergeRosterAthletes(ath, mergeTargetAthleteId)
                                      }
                                      disabled={!mergeTargetAthleteId || mergingInProgress}
                                      className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-amber-700 disabled:opacity-40"
                                    >
                                      {mergingInProgress ? 'Merging...' : 'Merge'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMergingRosterId(null);
                                        setMergeTargetAthleteId('');
                                      }}
                                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMergingRosterId(ath.athleteId);
                                        setMergeTargetAthleteId('');
                                      }}
                                      title="Merge duplicate athlete into another roster entry"
                                      className="rounded p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                                    >
                                      <GitMerge className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingRosterId(ath.athleteId);
                                        setEditRosterDraft({
                                          name: ath.name,
                                          gender: ath.gender,
                                          isActive: Boolean(ath.isActive),
                                          aliasesText: savedAliases.join('; ')
                                        });
                                      }}
                                      title="Edit athlete"
                                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingDeleteAction({
                                          title: 'Delete Athlete from Master Roster?',
                                          badgeText: `${ath.name} (${ath.gender}) • ${ath.markCount} mark(s)`,
                                          description:
                                            'This will permanently remove this athlete from the Master Roster and delete all of their recorded performances from Firestore.',
                                          onConfirm: () => handleDeleteRosterAthlete(ath)
                                        })
                                      }
                                      title="Delete athlete"
                                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredMasterRoster.length > 50 && (
                  <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                    <span className="text-slate-500">
                      Showing {(rosterPage - 1) * 50 + 1}–
                      {Math.min(rosterPage * 50, filteredMasterRoster.length)} of{' '}
                      {filteredMasterRoster.length} athletes (Page {rosterPage} of{' '}
                      {Math.ceil(filteredMasterRoster.length / 50)})
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRosterPage((p) => Math.max(1, p - 1))}
                        disabled={rosterPage === 1}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRosterPage((p) =>
                            Math.min(Math.ceil(filteredMasterRoster.length / 50), p + 1)
                          )
                        }
                        disabled={rosterPage >= Math.ceil(filteredMasterRoster.length / 50)}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 3: COMPETITIONS (3-TIER HIERARCHY: VENUES -> SERIES -> MEET EDITIONS) */}
            {historyTab === 'competitions' && (
              <div className="space-y-4">
                <datalist id="canonical-venues-datalist">
                  {canonicalLocationsList.map((loc) => (
                    <option key={loc.name} value={loc.name} />
                  ))}
                </datalist>

                {/* 3-Tier Navigation Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#002F6C]">
                      3-Tier Competition Architecture
                    </div>
                    <p className="text-xs text-slate-500">
                      Manage canonical <strong>Venues &amp; Courses</strong>, recurring{' '}
                      <strong>Competition Series</strong>, and dated <strong>Meet Editions</strong>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
                    {[
                      {
                        id: 'venues',
                        label: `1. Venues & Courses (${canonicalLocationsList.length})`,
                        badgeClass: 'bg-emerald-600 text-white'
                      },
                      {
                        id: 'series',
                        label: `2. Competition Series (${competitionSeriesList.length})`,
                        badgeClass: 'bg-indigo-600 text-white'
                      },
                      {
                        id: 'editions',
                        label: `3. Meet Editions (${filteredCompetitions.length})`,
                        badgeClass: 'bg-[#002F6C] text-white'
                      }
                    ].map((tier) => {
                      const active = compSubView === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setCompSubView(tier.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                            active
                              ? `${tier.badgeClass} shadow-xs`
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tier.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {compActionStatus && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
                    <span>{compActionStatus}</span>
                    <button
                      type="button"
                      onClick={() => setCompActionStatus('')}
                      className="text-emerald-700 hover:text-emerald-950"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* ============================================================ */}
                {/* TIER 1: VENUES & COURSES DIRECTORY                           */}
                {/* ============================================================ */}
                {compSubView === 'venues' && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    {/* Quick-Add Venue & Merge Venues Controls */}
                    <div className="space-y-3 border-b border-slate-200 bg-emerald-50/40 p-4">
                      <form
                        onSubmit={handleQuickAddVenue}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                            Quick-Add Venue / Course:
                          </span>
                          <input
                            type="text"
                            value={quickAddVenueName}
                            onChange={(e) => setQuickAddVenueName(e.target.value)}
                            placeholder="e.g. Goodman Campus (Lehigh) or Gerhard Fieldhouse"
                            className="w-72 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-700 focus:outline-none"
                          />
                          <select
                            value={quickAddVenueType}
                            onChange={(e) => setQuickAddVenueType(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-800"
                          >
                            <option value="INDOOR">INDOOR</option>
                            <option value="OUTDOOR">OUTDOOR</option>
                            <option value="XC">XC</option>
                          </select>
                          <button
                            type="submit"
                            disabled={savingQuickVenue || !quickAddVenueName.trim()}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-emerald-800 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {savingQuickVenue ? 'Saving...' : 'Add Venue'}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowVenueMergeBar((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                            showVenueMergeBar
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          {showVenueMergeBar ? 'Hide Venue Merger' : 'Merge Duplicate Venues'}
                        </button>
                      </form>

                      {showVenueMergeBar && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3 text-xs">
                          <span className="font-extrabold text-indigo-950">Merge Venue:</span>
                          <select
                            value={mergeSourceVenue}
                            onChange={(e) => {
                              const srcVal = e.target.value;
                              setMergeSourceVenue(srcVal);
                              if (!mergeTargetVenueType && srcVal) {
                                setMergeTargetVenueType(venueTypeByName.get(srcVal) || 'OUTDOOR');
                              }
                            }}
                            className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800"
                          >
                            <option value="">Select duplicate venue...</option>
                            {canonicalLocationsList.map((loc) => (
                              <option key={loc.name} value={loc.name}>
                                [{loc.venueType}] {loc.name}
                              </option>
                            ))}
                          </select>
                          <span className="font-bold text-slate-500">&rarr;</span>
                          <input
                            type="text"
                            list="canonical-venues-datalist"
                            value={mergeTargetVenue}
                            onChange={(e) => {
                              const dstVal = e.target.value;
                              setMergeTargetVenue(dstVal);
                              const known = venueTypeByName.get(dstVal.trim());
                              if (known) setMergeTargetVenueType(known);
                            }}
                            placeholder="Target canonical venue..."
                            className="w-56 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                          />
                          <select
                            value={mergeTargetVenueType}
                            onChange={(e) => setMergeTargetVenueType(e.target.value)}
                            className="rounded-lg border border-indigo-300 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                          >
                            <option value="">Type (Keep/Auto)</option>
                            <option value="INDOOR">INDOOR</option>
                            <option value="OUTDOOR">OUTDOOR</option>
                            <option value="XC">XC</option>
                          </select>
                          <button
                            type="button"
                            onClick={handleMergeLocations}
                            disabled={
                              applyingBulkComp ||
                              !mergeSourceVenue.trim() ||
                              !mergeTargetVenue.trim()
                            }
                            className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                          >
                            Confirm Merge
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                      <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={venueSearch}
                          onChange={(e) => setVenueSearch(e.target.value)}
                          placeholder="Filter venues & courses..."
                          className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                        />
                      </div>

                      <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                        {['ALL', 'INDOOR', 'OUTDOOR', 'XC'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setVenueTypeFilter(t)}
                            className={`rounded-md px-2.5 py-1 font-bold ${
                              venueTypeFilter === t ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5">Venue / Course Name</th>
                            <th className="px-4 py-2.5">Surface / Season Type</th>
                            <th className="px-4 py-2.5">Meets Hosted</th>
                            <th className="px-4 py-2.5">Total Marks</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {enrichedVenuesList.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                                No venues found matching your filter. Add a canonical venue above!
                              </td>
                            </tr>
                          ) : (
                            enrichedVenuesList.map((v) => {
                              const isEditing = editingVenueName === v.name;
                              const badge = getVenueTypeBadge(v.venueType);
                              return (
                                <tr key={v.name} className="hover:bg-slate-50">
                                  <td className="px-4 py-2.5 font-bold text-slate-900">
                                    {isEditing ? (
                                      <input
                                        type="text"
                                        value={editVenueDraft.name}
                                        onChange={(e) =>
                                          setEditVenueDraft((d) => ({ ...d, name: e.target.value }))
                                        }
                                        className="w-72 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                                      />
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCompSearch(v.name);
                                          setCompSubView('editions');
                                          setCompPage(1);
                                        }}
                                        className="text-left font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                                      >
                                        {v.name}
                                      </button>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    {isEditing ? (
                                      <select
                                        value={editVenueDraft.venueType}
                                        onChange={(e) =>
                                          setEditVenueDraft((d) => ({
                                            ...d,
                                            venueType: e.target.value
                                          }))
                                        }
                                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-extrabold"
                                      >
                                        <option value="INDOOR">INDOOR</option>
                                        <option value="OUTDOOR">OUTDOOR</option>
                                        <option value="XC">XC</option>
                                      </select>
                                    ) : (
                                      <span
                                        className={`rounded px-2 py-0.5 text-[10px] font-extrabold tracking-wide ${badge.className}`}
                                      >
                                        {badge.label}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 font-mono font-bold text-slate-700">
                                    {v.meetCount}
                                  </td>
                                  <td className="px-4 py-2.5 font-mono font-bold text-[#002F6C]">
                                    {v.markCount.toLocaleString()}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <div className="inline-flex items-center justify-end gap-1">
                                      {isEditing ? (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => handleSaveVenueEdit(v.name)}
                                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                          >
                                            <Save className="h-3 w-3" /> Save
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setEditingVenueName(null)}
                                            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                          >
                                            Cancel
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingVenueName(v.name);
                                              setEditVenueDraft({
                                                name: v.name,
                                                venueType: v.venueType
                                              });
                                            }}
                                            title="Rename or reclassify venue across all meets"
                                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                          >
                                            <Edit3 className="h-3.5 w-3.5" />
                                          </button>
                                          {v.meetCount === 0 && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPendingDeleteAction({
                                                  title: 'Remove Venue from Master Venues?',
                                                  badgeText: `${v.name} [${v.venueType}]`,
                                                  description:
                                                    'This unused venue will be removed from your canonical Venues & Courses list.',
                                                  onConfirm: () => handleDeleteVenue(v.name)
                                                })
                                              }
                                              title="Delete unused venue"
                                              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ============================================================ */}
                {/* TIER 2: COMPETITION SERIES DIRECTORY                         */}
                {/* ============================================================ */}
                {compSubView === 'series' && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                      <div className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={seriesSearch}
                          onChange={(e) => setSeriesSearch(e.target.value)}
                          placeholder="Filter recurring competition series..."
                          className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                        />
                      </div>

                      <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                        {['ALL', 'INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSeriesSeasonFilter(s)}
                            className={`rounded-md px-2.5 py-1 font-bold ${
                              seriesSeasonFilter === s ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5">Competition Series Name</th>
                            <th className="px-4 py-2.5">Seasons</th>
                            <th className="px-4 py-2.5">Venues Used</th>
                            <th className="px-4 py-2.5">Editions</th>
                            <th className="px-4 py-2.5">Marks</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {competitionSeriesList.slice(0, 100).map((s) => {
                            const isEditing = editingSeriesName === s.seriesName;
                            return (
                              <tr key={s.seriesName} className="hover:bg-slate-50">
                                <td className="px-4 py-2.5 font-bold text-slate-900">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editSeriesDraftName}
                                      onChange={(e) => setEditSeriesDraftName(e.target.value)}
                                      className="w-72 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCompSearch(s.seriesName);
                                        setCompSubView('editions');
                                        setCompPage(1);
                                      }}
                                      className="text-left font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                                    >
                                      {s.seriesName}
                                    </button>
                                  )}
                                </td>
                                <td className="px-4 py-2.5">
                                  <div className="flex flex-wrap gap-1">
                                    {s.seasons.map((sn) => (
                                      <span
                                        key={sn}
                                        className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700"
                                      >
                                        {sn}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">
                                  {s.locations.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                      {s.locations.map((loc) => {
                                        const badge = getVenueTypeBadge(
                                          venueTypeByName.get(loc) || s.seasons[0] || 'OUTDOOR'
                                        );
                                        return (
                                          <span
                                            key={loc}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800"
                                          >
                                            <span
                                              className={`rounded px-1.5 py-0.2 text-[9px] font-extrabold ${badge.className}`}
                                            >
                                              {badge.label}
                                            </span>
                                            <span>{loc}</span>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <span className="italic text-slate-400">No venue linked</span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5 font-mono font-bold text-slate-700">
                                  {s.editionCount}
                                </td>
                                <td className="px-4 py-2.5 font-mono font-bold text-[#002F6C]">
                                  {s.totalMarks.toLocaleString()}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {isEditing ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRenameCompetitionSeries(s, editSeriesDraftName)
                                          }
                                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                        >
                                          <Save className="h-3 w-3" /> Standardize All
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSeriesName(null)}
                                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setCompSearch(s.seriesName);
                                            setCompSubView('editions');
                                            setCompPage(1);
                                          }}
                                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                                        >
                                          View Editions ({s.editionCount})
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingSeriesName(s.seriesName);
                                            setEditSeriesDraftName(s.seriesName);
                                          }}
                                          title="Standardize series title across all editions"
                                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ============================================================ */}
                {/* TIER 3: INDIVIDUAL MEET EDITIONS / SCHEDULE                  */}
                {/* ============================================================ */}
                {compSubView === 'editions' && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    {/* Quick-Add Single Competition & Mass Competition Importer Controls */}
                    <div className="space-y-3 border-b border-slate-200 bg-blue-50/40 p-4">
                      <form
                        onSubmit={handleQuickAddSingleCompetition}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#002F6C]">
                            Quick-Add Meet Edition:
                          </span>
                          <input
                            type="text"
                            value={quickAddCompMeetName}
                            onChange={(e) => setQuickAddCompMeetName(e.target.value)}
                            placeholder="Meet Name (e.g. Diplomat Open)"
                            className="w-52 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-[#002F6C] focus:outline-none"
                          />
                          <input
                            type="text"
                            list="canonical-venues-datalist"
                            value={quickAddCompLocation}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuickAddCompLocation(val);
                              const knownType = venueTypeByName.get(val.trim());
                              if (knownType) setQuickAddCompLocationType(knownType);
                            }}
                            placeholder="Location / Course (optional)"
                            className="w-48 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#002F6C] focus:outline-none"
                          />
                          {quickAddCompLocation.trim() && (
                            <select
                              value={quickAddCompLocationType}
                              onChange={(e) => setQuickAddCompLocationType(e.target.value)}
                              title="Venue Surface / Season Type"
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-extrabold text-slate-800"
                            >
                              <option value="INDOOR">Venue: INDOOR</option>
                              <option value="OUTDOOR">Venue: OUTDOOR</option>
                              <option value="XC">Venue: XC</option>
                            </select>
                          )}
                          <input
                            type="text"
                            value={quickAddCompDate}
                            onChange={(e) => setQuickAddCompDate(e.target.value)}
                            placeholder="Date (e.g. Dec 4, 2026)"
                            className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-[#002F6C] focus:outline-none"
                          />
                          <select
                            value={quickAddCompSeason}
                            onChange={(e) => {
                              const nextS = e.target.value;
                              setQuickAddCompSeason(nextS);
                              if (!venueTypeByName.has(quickAddCompLocation.trim())) {
                                setQuickAddCompLocationType(nextS);
                              }
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                          >
                            <option value="INDOOR">INDOOR</option>
                            <option value="OUTDOOR">OUTDOOR</option>
                            <option value="XC">XC</option>
                          </select>
                          <button
                            type="submit"
                            disabled={savingQuickComp || !quickAddCompMeetName.trim()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#002F6C] px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-blue-900 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {savingQuickComp ? 'Adding...' : 'Add Edition'}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowMassCompImporter((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                            showMassCompImporter
                              ? 'border-[#E87722] bg-[#E87722] text-white'
                              : 'border-slate-300 bg-white text-[#002F6C] hover:bg-slate-50'
                          }`}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          {showMassCompImporter
                            ? 'Close Mass Importer'
                            : 'Mass Schedule Importer'}
                        </button>
                      </form>

                      {showMassCompImporter && (
                        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-extrabold text-[#002F6C]">
                                Mass Competition Importer (Excel / TSV, CSV, or Schedule List)
                              </h4>
                              <p className="text-[11px] text-slate-500">
                                Paste one meet per line (supports{' '}
                                <code>Meet Name, Location / Course, Date, Season</code> in any order
                                after Meet Name).
                              </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-[11px] font-bold text-slate-500">
                                Default Season:
                              </span>
                              <select
                                value={massCompDefaultSeason}
                                onChange={(e) => setMassCompDefaultSeason(e.target.value)}
                                className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800"
                              >
                                <option value="INDOOR">INDOOR</option>
                                <option value="OUTDOOR">OUTDOOR</option>
                                <option value="XC">XC</option>
                              </select>
                            </div>
                          </div>

                          <textarea
                            rows={5}
                            value={massCompPasteText}
                            onChange={(e) => setMassCompPasteText(e.target.value)}
                            placeholder={`Paste competition lines here, e.g.:\nDiplomat Open\tAlumni Sports & Fitness Center (F&M)\tDec 4, 2026\tINDOOR\nPaul Short Run\tGoodman Campus (Lehigh)\tOct 3, 2026\tXC\nMason-Dixon Invitational\tGettysburg College\tApr 17, 2027\tOUTDOOR`}
                            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600">
                              {parsedMassCompRows.length > 0 ? (
                                <>
                                  Ready to sync <strong>{parsedMassCompRows.length}</strong>{' '}
                                  competitions (
                                  <span className="font-bold text-emerald-700">
                                    {parsedMassCompRows.filter((r) => !r.isExisting).length} new
                                  </span>
                                  ,{' '}
                                  <span className="font-bold text-slate-700">
                                    {parsedMassCompRows.filter((r) => r.isExisting).length} existing
                                  </span>
                                  )
                                </>
                              ) : (
                                'Paste competition rows above to preview...'
                              )}
                            </span>
                            <div className="flex items-center gap-2">
                              {massCompPasteText && (
                                <button
                                  type="button"
                                  onClick={() => setMassCompPasteText('')}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                                >
                                  Clear
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={handleMassImportCompetitions}
                                disabled={syncingMassComp || parsedMassCompRows.length === 0}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E87722] px-4 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-orange-600 disabled:opacity-40"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                {syncingMassComp
                                  ? 'Importing...'
                                  : `Sync ${parsedMassCompRows.length} Competitions`}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sticky Bulk Action Bar when rows are selected */}
                    {Object.values(selectedCompKeys).some(Boolean) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs">
                        <span className="font-extrabold text-amber-950">
                          {Object.values(selectedCompKeys).filter(Boolean).length} selected
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            list="canonical-venues-datalist"
                            value={bulkCompLocation}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkCompLocation(val);
                              const known = venueTypeByName.get(val.trim());
                              if (known) setBulkCompLocationType(known);
                            }}
                            placeholder="Apply Location / Course..."
                            className="w-48 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                          />
                          <select
                            value={bulkCompLocationType}
                            onChange={(e) => setBulkCompLocationType(e.target.value)}
                            className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                          >
                            <option value="">Venue Type (Auto)</option>
                            <option value="INDOOR">Venue: INDOOR</option>
                            <option value="OUTDOOR">Venue: OUTDOOR</option>
                            <option value="XC">Venue: XC</option>
                          </select>
                          <input
                            type="text"
                            value={bulkCompMeetName}
                            onChange={(e) => setBulkCompMeetName(e.target.value)}
                            placeholder="Optional Canonical Meet Name..."
                            className="w-48 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={handleBulkApplyCompetitionUpdates}
                            disabled={
                              applyingBulkComp ||
                              (!bulkCompLocation.trim() &&
                                !bulkCompMeetName.trim() &&
                                !bulkCompLocationType.trim())
                            }
                            className="rounded-lg bg-[#002F6C] px-3 py-1 text-xs font-extrabold text-white hover:bg-blue-900 disabled:opacity-40"
                          >
                            {applyingBulkComp ? 'Applying...' : 'Apply to Selected'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCompKeys({})}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-600"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-full sm:w-72">
                          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={compSearch}
                            onChange={(e) => {
                              setCompSearch(e.target.value);
                              setCompPage(1);
                            }}
                            placeholder="Filter meet editions, venues, or dates..."
                            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                          />
                        </div>
                        {compSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setCompSearch('');
                              setCompPage(1);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                          >
                            Clear Filter
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                          {['ALL', 'INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                            <button
                              key={s}
                              onClick={() => {
                                setCompSeasonFilter(s);
                                setCompPage(1);
                              }}
                              className={`rounded-md px-2.5 py-1 font-bold ${
                                compSeasonFilter === s ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCompMissingLocationOnly((v) => !v);
                            setCompPage(1);
                          }}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                            compMissingLocationOnly
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-300 bg-white text-slate-600'
                          }`}
                        >
                          Missing Location Only
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="w-8 px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={
                                  filteredCompetitions.slice((compPage - 1) * 50, compPage * 50)
                                    .length > 0 &&
                                  filteredCompetitions
                                    .slice((compPage - 1) * 50, compPage * 50)
                                    .every((c) => selectedCompKeys[c.key])
                                }
                                onChange={(e) => {
                                  const pageRows = filteredCompetitions.slice(
                                    (compPage - 1) * 50,
                                    compPage * 50
                                  );
                                  setSelectedCompKeys((prev) => {
                                    const next = { ...prev };
                                    pageRows.forEach((c) => {
                                      if (e.target.checked) next[c.key] = true;
                                      else delete next[c.key];
                                    });
                                    return next;
                                  });
                                }}
                              />
                            </th>
                            <SortableHeader
                              label="Competition Name"
                              sortKey="meetName"
                              sortConfig={compSort}
                              onToggle={(k) => {
                                setCompSort((prev) => toggleSortConfig(prev, k));
                                setCompPage(1);
                              }}
                            />
                            <SortableHeader
                              label="Location / Course"
                              sortKey="location"
                              sortConfig={compSort}
                              onToggle={(k) => {
                                setCompSort((prev) => toggleSortConfig(prev, k));
                                setCompPage(1);
                              }}
                            />
                            <SortableHeader
                              label="Date"
                              sortKey="meetDate"
                              sortConfig={compSort}
                              onToggle={(k) => {
                                setCompSort((prev) => toggleSortConfig(prev, k));
                                setCompPage(1);
                              }}
                            />
                            <SortableHeader
                              label="Season"
                              sortKey="seasonType"
                              sortConfig={compSort}
                              onToggle={(k) => {
                                setCompSort((prev) => toggleSortConfig(prev, k));
                                setCompPage(1);
                              }}
                            />
                            <SortableHeader
                              label="Marks"
                              sortKey="markCount"
                              sortConfig={compSort}
                              onToggle={(k) => {
                                setCompSort((prev) => toggleSortConfig(prev, k));
                                setCompPage(1);
                              }}
                            />
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredCompetitions.slice((compPage - 1) * 50, compPage * 50).map((comp) => {
                            const isEditing = editingCompKey === comp.key;
                            const isMerging = mergingCompKey === comp.key;
                            const mergeCompCandidates = isMerging
                              ? filteredCompetitions
                                  .filter((cand) => cand.key !== comp.key)
                                  .sort((x, y) => {
                                    const srcSeries = deriveMeetSeriesName(comp.meetName).toLowerCase();
                                    const xSame =
                                      deriveMeetSeriesName(x.meetName).toLowerCase() === srcSeries
                                        ? 0
                                        : 1;
                                    const ySame =
                                      deriveMeetSeriesName(y.meetName).toLowerCase() === srcSeries
                                        ? 0
                                        : 1;
                                    if (xSame !== ySame) return xSame - ySame;
                                    return x.meetName.localeCompare(y.meetName);
                                  })
                              : [];
                            return (
                              <tr key={comp.key} className="hover:bg-slate-50">
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedCompKeys[comp.key])}
                                    onChange={(e) =>
                                      setSelectedCompKeys((prev) => {
                                        const next = { ...prev };
                                        if (e.target.checked) next[comp.key] = true;
                                        else delete next[comp.key];
                                        return next;
                                      })
                                    }
                                  />
                                </td>
                                <td className="px-4 py-2.5 font-bold text-slate-900">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editCompDraft.meetName}
                                      onChange={(e) =>
                                        setEditCompDraft((d) => ({ ...d, meetName: e.target.value }))
                                      }
                                      className="w-56 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                                    />
                                  ) : (
                                    comp.meetName
                                  )}
                                </td>
                                <td className="px-4 py-2.5 text-slate-700">
                                  {isEditing ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <input
                                        type="text"
                                        list="canonical-venues-datalist"
                                        value={editCompDraft.location}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const knownType = venueTypeByName.get(val.trim());
                                          setEditCompDraft((d) => ({
                                            ...d,
                                            location: val,
                                            locationType: knownType || d.locationType || d.seasonType
                                          }));
                                        }}
                                        placeholder="Venue / Course..."
                                        className="w-44 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                      />
                                      <select
                                        value={editCompDraft.locationType || editCompDraft.seasonType}
                                        onChange={(e) =>
                                          setEditCompDraft((d) => ({
                                            ...d,
                                            locationType: e.target.value
                                          }))
                                        }
                                        className="rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-extrabold text-slate-800"
                                      >
                                        <option value="INDOOR">INDOOR</option>
                                        <option value="OUTDOOR">OUTDOOR</option>
                                        <option value="XC">XC</option>
                                      </select>
                                    </div>
                                  ) : comp.location ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {(() => {
                                        const vType =
                                          compMetadataMap[comp.key]?.locationType ||
                                          venueTypeByName.get(comp.location) ||
                                          comp.seasonType;
                                        const badge = getVenueTypeBadge(vType);
                                        return (
                                          <span
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${badge.className}`}
                                          >
                                            {badge.label}
                                          </span>
                                        );
                                      })()}
                                      <span className="font-semibold text-slate-800">
                                        {comp.location}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="italic text-slate-400">Unassigned</span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5 font-mono text-slate-600">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editCompDraft.meetDate}
                                      onChange={(e) =>
                                        setEditCompDraft((d) => ({ ...d, meetDate: e.target.value }))
                                      }
                                      className="w-28 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                    />
                                  ) : (
                                    comp.meetDate || '—'
                                  )}
                                </td>
                                <td className="px-4 py-2.5">
                                  {isEditing ? (
                                    <select
                                      value={editCompDraft.seasonType}
                                      onChange={(e) =>
                                        setEditCompDraft((d) => ({ ...d, seasonType: e.target.value }))
                                      }
                                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                                    >
                                      <option value="INDOOR">INDOOR</option>
                                      <option value="OUTDOOR">OUTDOOR</option>
                                      <option value="XC">XC</option>
                                    </select>
                                  ) : (
                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                      {comp.seasonType}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5 font-mono font-bold text-[#002F6C]">
                                  {comp.markCount}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                    {isEditing ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleSaveMasterCompetitionEdit(comp)}
                                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                        >
                                          <Save className="h-3 w-3" /> Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingCompKey(null)}
                                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : isMerging ? (
                                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                                        <select
                                          value={mergeTargetCompKey}
                                          onChange={(e) => setMergeTargetCompKey(e.target.value)}
                                          className="max-w-xs rounded border border-amber-400 bg-white px-2 py-1 text-[11px] font-bold text-slate-900"
                                        >
                                          <option value="">Select target competition...</option>
                                          {mergeCompCandidates.map((cand) => (
                                            <option key={cand.key} value={cand.key}>
                                              {cand.meetName} ({cand.meetDate || 'No date'} •{' '}
                                              {cand.seasonType} • {cand.markCount} marks)
                                            </option>
                                          ))}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleMergeCompetitions(comp, mergeTargetCompKey)
                                          }
                                          disabled={!mergeTargetCompKey || mergingCompInProgress}
                                          className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-amber-700 disabled:opacity-40"
                                        >
                                          {mergingCompInProgress ? 'Merging...' : 'Merge'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setMergingCompKey(null);
                                            setMergeTargetCompKey('');
                                          }}
                                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setMergingCompKey(comp.key);
                                            setMergeTargetCompKey('');
                                          }}
                                          title="Merge duplicate competition into another meet"
                                          className="rounded p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                                        >
                                          <GitMerge className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingCompKey(comp.key);
                                            setEditCompDraft({
                                              meetName: comp.meetName,
                                              location: comp.location || '',
                                              locationType:
                                                compMetadataMap[comp.key]?.locationType ||
                                                venueTypeByName.get(comp.location) ||
                                                comp.seasonType,
                                              meetDate: comp.meetDate || '',
                                              seasonType: comp.seasonType,
                                              aliasesText: Array.isArray(comp.aliases)
                                                ? comp.aliases.join('; ')
                                                : ''
                                            });
                                          }}
                                          title="Edit competition"
                                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPendingDeleteAction({
                                              title: 'Delete Competition & All Its Marks?',
                                              badgeText: `${comp.meetName} (${
                                                comp.meetDate || 'No date'
                                              }) • ${comp.markCount} mark(s)`,
                                              description:
                                                'This will remove this meet edition from Master Competitions and permanently delete all associated marks from the database.',
                                              onConfirm: () => handleDeleteCompetition(comp)
                                            })
                                          }
                                          title="Delete competition"
                                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredCompetitions.length > 50 && (
                      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                        <span className="text-slate-500">
                          Showing {(compPage - 1) * 50 + 1}–
                          {Math.min(compPage * 50, filteredCompetitions.length)} of{' '}
                          {filteredCompetitions.length} competitions (Page {compPage} of{' '}
                          {Math.ceil(filteredCompetitions.length / 50)})
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCompPage((p) => Math.max(1, p - 1))}
                            disabled={compPage === 1}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                          >
                            Prev
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCompPage((p) =>
                                Math.min(Math.ceil(filteredCompetitions.length / 50), p + 1)
                              )
                            }
                            disabled={compPage >= Math.ceil(filteredCompetitions.length / 50)}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 4: EVENTS */}
            {historyTab === 'events' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                      {[
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setEventsTabGender(g.id)}
                          className={`rounded-md px-2.5 py-1 font-bold ${
                            eventsTabGender === g.id ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                      {['INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                        <button
                          key={s}
                          onClick={() => setEventsTabSeason(s)}
                          className={`rounded-md px-2.5 py-1 font-bold ${
                            eventsTabSeason === s ? 'bg-[#E87722] text-white' : 'text-slate-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <SortableHeader
                          label="Event"
                          sortKey="name"
                          sortConfig={eventsSort}
                          onToggle={(k) => setEventsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="Group"
                          sortKey="category"
                          sortConfig={eventsSort}
                          onToggle={(k) => setEventsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="CC Std"
                          sortKey="ccStandard"
                          sortConfig={eventsSort}
                          onToggle={(k) => setEventsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <th className="px-4 py-2.5">Saved Aliases</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedMasterEvents.map((ev) => {
                        const evKey = `${ev.gender}-${ev.eventId}`;
                        const isEditing = editingEventKey === evKey;
                        const evAliases = Object.values(eventAliases).filter(
                          (r) => r?.gender === ev.gender && r?.targetEventId === ev.eventId
                        );
                        return (
                          <tr key={evKey} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-bold text-slate-900">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editEventDraft.name}
                                  onChange={(e) =>
                                    setEditEventDraft((d) => ({ ...d, name: e.target.value }))
                                  }
                                  className="w-36 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                                />
                              ) : (
                                ev.name
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">
                              {isEditing ? (
                                <select
                                  value={editEventDraft.category}
                                  onChange={(e) =>
                                    setEditEventDraft((d) => ({ ...d, category: e.target.value }))
                                  }
                                  className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                >
                                  {EVENT_CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                ev.category
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono font-bold text-[#002F6C]">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editEventDraft.ccDisplay || ''}
                                  onChange={(e) =>
                                    setEditEventDraft((d) => ({ ...d, ccDisplay: e.target.value }))
                                  }
                                  placeholder="e.g. 11.45"
                                  className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                />
                              ) : (
                                ev.ccDisplay || '—'
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editEventDraft.aliasesText || ''}
                                  onChange={(e) =>
                                    setEditEventDraft((d) => ({ ...d, aliasesText: e.target.value }))
                                  }
                                  placeholder="Semicolon-separated event aliases..."
                                  className="w-full max-w-xs rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                                />
                              ) : evAliases.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {evAliases.map((r) => (
                                    <span
                                      key={r.docId || r.sourceLabel}
                                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                                    >
                                      {r.sourceLabel}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="italic text-slate-400">Auto-normalized</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                {isEditing ? (
                                  <>
                                    <button
                                      onClick={async () => {
                                        const addedAliases = String(editEventDraft.aliasesText || '')
                                          .split(/[;\n]+/)
                                          .map((s) => s.trim())
                                          .filter(Boolean);
                                        for (const al of addedAliases) {
                                          const sourceKey = normalizeEventAliasKey(al, ev.gender);
                                          const docId = `EVENT_${ev.gender}_${al
                                            .toLowerCase()
                                            .replace(/[^a-z0-9]+/g, '_')
                                            .replace(/^_|_$/g, '')}`;
                                          const rule = {
                                            docId,
                                            sourceLabel: al,
                                            gender: ev.gender,
                                            targetEventId: ev.eventId,
                                            targetEventName: editEventDraft.name.trim() || ev.name
                                          };
                                          setEventAliases((prev) => ({ ...prev, [sourceKey]: rule }));
                                          await setDoc(
                                            doc(db, EVENTS_COLLECTION, docId),
                                            {
                                              recordType: 'EVENT_ALIAS',
                                              sourceKey,
                                              sourceLabel: rule.sourceLabel,
                                              gender: rule.gender,
                                              targetEventId: rule.targetEventId,
                                              targetEventName: rule.targetEventName,
                                              updatedAt: new Date().toISOString()
                                            },
                                            { merge: true }
                                          ).catch(() => {});
                                        }
                                        await handleSaveEventEdit(ev);
                                      }}
                                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                                    >
                                      <Save className="h-3 w-3" /> Save
                                    </button>
                                    <button
                                      onClick={() => setEditingEventKey(null)}
                                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingEventKey(evKey);
                                        setEditEventDraft({
                                          name: ev.name,
                                          category: ev.category,
                                          ccDisplay: ev.ccDisplay || '',
                                          ccStandard: ev.ccStandard ? String(ev.ccStandard) : '',
                                          aliasesText: evAliases.map((r) => r.sourceLabel).join('; ')
                                        });
                                      }}
                                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        setPendingDeleteAction({
                                          title: 'Delete Event from Master Catalog?',
                                          badgeText: `${ev.gender === 'M' ? "Men's" : "Women's"} ${
                                            ev.season
                                          } • ${ev.name}`,
                                          description:
                                            'This will remove this event and any saved qualifying standard from your Master Events catalog.',
                                          onConfirm: () => handleDeleteEvent(ev)
                                        })
                                      }
                                      title="Delete event"
                                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 5: COMMITTED DB + FIND DUPLICATES SCANNER + ROUND & MULTI BADGES */}
            {historyTab === 'committed' && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                    <div className="relative w-full sm:w-80">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={dbSearch}
                        onChange={(e) => {
                          setDbSearch(e.target.value);
                          setDbPage(1);
                        }}
                        placeholder="Search athlete, event, mark, or meet..."
                        className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                        {['ALL', 'INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                          <button
                            key={s}
                            onClick={() => {
                              setDbSeasonFilter(s);
                              setDbPage(1);
                            }}
                            className={`rounded-md px-2.5 py-1 font-bold ${
                              dbSeasonFilter === s ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setShowDuplicatesPanel((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                          showDuplicatesPanel || duplicateClusters.length > 0
                            ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ScanSearch className="h-3.5 w-3.5 text-amber-600" />
                        Find Duplicates ({duplicateClusters.length})
                      </button>
                    </div>
                  </div>

                  {showDuplicatesPanel && (
                    <div className="border-b border-amber-200 bg-amber-50/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ScanSearch className="h-4 w-4 text-amber-700" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                            Duplicate Scanner — Same Athlete + Event + Round + Date ({duplicateClusters.length}{' '}
                            Clusters Found)
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => setExactMarkDuplicatesOnly((v) => !v)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              exactMarkDuplicatesOnly
                                ? 'border-amber-400 bg-amber-600 text-white'
                                : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                            }`}
                          >
                            {exactMarkDuplicatesOnly
                              ? 'Exact Same Mark: ON'
                              : 'Exact Same Mark: OFF'}
                          </button>
                          {Object.keys(dismissedDuplicateKeys).length > 0 && (
                            <button
                              onClick={handleRestoreDismissedDuplicates}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                            >
                              Restore Dismissed ({Object.keys(dismissedDuplicateKeys).length})
                            </button>
                          )}
                          <button
                            onClick={() => setShowDuplicatesPanel(false)}
                            className="text-xs font-bold text-amber-800 hover:underline"
                          >
                            Hide Scanner
                          </button>
                        </div>
                      </div>

                      {duplicateClusters.length === 0 ? (
                        <p className="mt-2 text-xs font-semibold text-emerald-800">
                          ✓ Clean database — zero duplicate (Athlete + Event + Round + Date) collisions detected.
                        </p>
                      ) : (
                        <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                          {duplicateClusters.map((cluster) => (
                            <div
                              key={cluster.key}
                              className="rounded-xl border border-amber-200 bg-white p-3 shadow-2xs"
                            >
                              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="text-[11px] font-extrabold text-slate-700">
                                  {cluster.rows[0].name} • {cluster.rows[0].eventName} •{' '}
                                  {cluster.rows[0].round || 'Finals'} • {cluster.rows[0].meetDate} (
                                  {cluster.rows.length} entries)
                                </div>
                                <button
                                  onClick={() => handleDismissDuplicateCluster(cluster.key)}
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                                >
                                  <Check className="h-3 w-3 text-emerald-600" /> Ignore / Dismiss
                                </button>
                              </div>
                              <div className="divide-y divide-slate-100">
                                {cluster.rows.map((dupRow, idx) => (
                                  <div
                                    key={dupRow.id}
                                    className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                          idx === 0
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                        }`}
                                      >
                                        {idx === 0 ? 'PRIMARY' : 'DUPLICATE'}
                                      </span>
                                      <span className="font-mono font-extrabold text-[#002F6C]">
                                        {dupRow.markDisplay}
                                      </span>
                                      <span className="text-slate-600">{dupRow.meetName}</span>
                                      {dupRow.wind && (
                                        <span className="text-[11px] text-slate-400">
                                          ({dupRow.wind}w)
                                        </span>
                                      )}
                                    </div>
                                    <button
                                      onClick={() =>
                                        setPendingDeleteAction({
                                          title: 'Delete Duplicate Performance Entry?',
                                          badgeText: `${dupRow.name} • ${dupRow.eventName}: ${dupRow.markDisplay} (${dupRow.meetName}, ${dupRow.meetDate})`,
                                          description:
                                            'This specific performance record will be permanently removed from Firestore.',
                                          onConfirm: () => handleDeleteCommittedRow(dupRow.id)
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                                    >
                                      <Trash2 className="h-3 w-3" /> Delete Entry
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                        <tr>
                          <SortableHeader
                            label="Date"
                            sortKey="meetDate"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <SortableHeader
                            label="Athlete"
                            sortKey="name"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <SortableHeader
                            label="Gender"
                            sortKey="gender"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <SortableHeader
                            label="Season"
                            sortKey="seasonType"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <SortableHeader
                            label="Event"
                            sortKey="eventName"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <th className="px-3 py-2.5">Round</th>
                          <SortableHeader
                            label="Mark"
                            sortKey="sortValue"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <th className="px-3 py-2.5">Wind</th>
                          <SortableHeader
                            label="Meet"
                            sortKey="meetName"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <SortableHeader
                            label="Place"
                            sortKey="place"
                            sortConfig={dbSort}
                            onToggle={(k) => {
                              setDbSort((prev) => toggleSortConfig(prev, k));
                              setDbPage(1);
                            }}
                            className="px-3"
                          />
                          <th className="px-3 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredCommittedDb.slice((dbPage - 1) * 50, dbPage * 50).map((row) => {
                          const isEditing = editingDbRowId === row.id;
                          return (
                            <tr key={row.id} className="hover:bg-slate-50">
                              <td className="px-3 py-2 text-slate-600">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.meetDate}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, meetDate: e.target.value }))
                                    }
                                    className="w-24 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                                  />
                                ) : (
                                  row.meetDate
                                )}
                              </td>
                              <td className="px-3 py-2">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.name}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, name: e.target.value }))
                                    }
                                    className="w-36 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold"
                                  />
                                ) : (
                                  <button
                                    onClick={() => setSelectedAthlete(row)}
                                    className="font-bold text-[#002F6C] hover:underline"
                                  >
                                    {row.name}
                                  </button>
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {isEditing ? (
                                  <select
                                    value={editDbDraft.gender}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, gender: e.target.value }))
                                    }
                                    className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs"
                                  >
                                    <option value="M">M</option>
                                    <option value="W">W</option>
                                  </select>
                                ) : (
                                  row.gender
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {isEditing ? (
                                  <select
                                    value={editDbDraft.seasonType}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, seasonType: e.target.value }))
                                    }
                                    className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs"
                                  >
                                    <option value="INDOOR">INDOOR</option>
                                    <option value="OUTDOOR">OUTDOOR</option>
                                    <option value="XC">XC</option>
                                  </select>
                                ) : (
                                  row.seasonType
                                )}
                              </td>
                              <td className="px-3 py-2 font-bold text-slate-900">
                                {isEditing ? (
                                  <select
                                    value={editDbDraft.eventId || row.eventId}
                                    onChange={(e) => {
                                      const nextId = e.target.value;
                                      const found = eventsCatalog.find(
                                        (ev) =>
                                          ev.gender === (editDbDraft.gender || row.gender) &&
                                          ev.season === (editDbDraft.seasonType || row.seasonType) &&
                                          ev.eventId === nextId
                                      );
                                      setEditDbDraft((d) => ({
                                        ...d,
                                        eventId: nextId,
                                        eventName: found ? found.name : d.eventName
                                      }));
                                    }}
                                    className="w-32 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold text-[#002F6C]"
                                  >
                                    {eventsCatalog
                                      .filter(
                                        (ev) =>
                                          ev.gender === (editDbDraft.gender || row.gender) &&
                                          ev.season === (editDbDraft.seasonType || row.seasonType)
                                      )
                                      .map((ev) => (
                                        <option key={ev.eventId} value={ev.eventId}>
                                          {ev.name}
                                        </option>
                                      ))}
                                  </select>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span>{row.eventName}</span>
                                    {row.multiParent && (
                                      <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                        {row.multiParent}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2">
                                {isEditing ? (
                                  <select
                                    value={editDbDraft.round || ''}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, round: e.target.value }))
                                    }
                                    className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                                  >
                                    <option value="">—</option>
                                    <option value="Prelims">Prelims</option>
                                    <option value="Semifinals">Semifinals</option>
                                    <option value="Finals">Finals</option>
                                  </select>
                                ) : row.round ? (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                      row.round === 'Prelims'
                                        ? 'bg-amber-100 text-amber-900'
                                        : row.round === 'Semifinals'
                                        ? 'bg-sky-100 text-sky-900'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {row.round === 'Prelims'
                                      ? 'P'
                                      : row.round === 'Semifinals'
                                      ? 'SF'
                                      : 'F'}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono font-extrabold text-slate-900">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.markDisplay}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({
                                        ...d,
                                        markDisplay: e.target.value
                                      }))
                                    }
                                    className="w-20 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold"
                                  />
                                ) : (
                                  row.markDisplay
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.wind}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, wind: e.target.value }))
                                    }
                                    className="w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                                  />
                                ) : row.wind ? (
                                  <span
                                    className={`rounded px-1.5 py-0.5 font-bold ${
                                      row.isWindAided
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {row.wind}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.meetName}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, meetName: e.target.value }))
                                    }
                                    className="w-40 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                                  />
                                ) : (
                                  row.meetName
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editDbDraft.place}
                                    onChange={(e) =>
                                      setEditDbDraft((d) => ({ ...d, place: e.target.value }))
                                    }
                                    className="w-12 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                                  />
                                ) : (
                                  row.place || '—'
                                )}
                              </td>
                              <td className="px-3 py-2 text-right">
                                <div className="inline-flex items-center gap-1">
                                  {isEditing ? (
                                    <>
                                      <button
                                        onClick={() => handleSaveCommittedRowEdit(row)}
                                        className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white"
                                      >
                                        <Save className="h-3 w-3" /> Save
                                      </button>
                                      <button
                                        onClick={() => setEditingDbRowId(null)}
                                        className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() => {
                                          setEditingDbRowId(row.id);
                                          setEditDbDraft({
                                            meetDate: row.meetDate,
                                            name: row.name,
                                            gender: row.gender,
                                            seasonType: row.seasonType,
                                            eventId: row.eventId,
                                            eventName: row.eventName,
                                            round: row.round || '',
                                            markDisplay: row.markDisplay,
                                            wind: row.wind || '',
                                            meetName: row.meetName,
                                            place: row.place || ''
                                          });
                                        }}
                                        title="Edit row"
                                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        onClick={() =>
                                          setPendingDeleteAction({
                                            title: 'Delete Committed Performance?',
                                            badgeText: `${row.name} • ${row.eventName}: ${row.markDisplay} (${row.meetName}, ${row.meetDate})`,
                                            description:
                                              'This performance record will be permanently deleted from your Firestore database.',
                                            onConfirm: () => handleDeleteCommittedRow(row.id)
                                          })
                                        }
                                        title="Delete row"
                                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {filteredCommittedDb.length > 50 && (
                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                      <span className="text-slate-500">
                        Page {dbPage} of {Math.ceil(filteredCommittedDb.length / 50)}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => setDbPage((p) => Math.max(1, p - 1))}
                          disabled={dbPage === 1}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <button
                          onClick={() =>
                            setDbPage((p) =>
                              Math.min(Math.ceil(filteredCommittedDb.length / 50), p + 1)
                            )
                          }
                          disabled={dbPage >= Math.ceil(filteredCommittedDb.length / 50)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* SECTION 2: RECORD BOOK & ALL-TIME TOP 10                             */}
        {/* ==================================================================== */}
        {activeSection === 'records' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-1">
                  <button
                    onClick={() => setRecordsViewMode('leaderboard')}
                    className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition ${
                      recordsViewMode === 'leaderboard'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All-Time Top 10
                  </button>
                  <button
                    onClick={() => setRecordsViewMode('courseSeries')}
                    className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition ${
                      recordsViewMode === 'courseSeries'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Course / Series Top 20
                  </button>
                  <button
                    onClick={() => setRecordsViewMode('seasonExport')}
                    className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition ${
                      recordsViewMode === 'seasonExport'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Season Bests Export
                  </button>
                </div>

                {recordsViewMode === 'leaderboard' ? (
                  <>
                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setGender(g.id)}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                            gender === g.id
                              ? 'bg-[#002F6C] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[
                        { id: 'INDOOR', label: 'Indoor' },
                        { id: 'OUTDOOR', label: 'Outdoor' },
                        { id: 'XC', label: 'Cross Country' }
                      ].map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            setSeason(s.id);
                            setCategory('ALL');
                          }}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                            season === s.id
                              ? 'bg-[#E87722] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : recordsViewMode === 'courseSeries' ? (
                  <>
                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[
                        { id: 'LOCATION', label: 'By Course / Venue' },
                        { id: 'SERIES', label: 'By Meet Series' }
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          onClick={() => setCourseFilterMode(mode.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                            courseFilterMode === mode.id
                              ? 'bg-[#E87722] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={selectedCourseOrSeries}
                      onChange={(e) => setSelectedCourseOrSeries(e.target.value)}
                      className="max-w-xs rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-[#002F6C] focus:border-[#002F6C] focus:bg-white focus:outline-none"
                    >
                      {(courseFilterMode === 'LOCATION'
                        ? availableCoursesAndSeries.locations
                        : availableCoursesAndSeries.seriesList
                      ).length === 0 ? (
                        <option value="">
                          {courseFilterMode === 'LOCATION'
                            ? 'No locations saved yet (add in Master Data → Competitions)'
                            : 'No meet series available'}
                        </option>
                      ) : (
                        (courseFilterMode === 'LOCATION'
                          ? availableCoursesAndSeries.locations
                          : availableCoursesAndSeries.seriesList
                        ).map((item) => (
                          <option key={item.name} value={item.name}>
                            {item.name} ({item.count})
                          </option>
                        ))
                      )}
                    </select>

                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setCourseGenderFilter(g.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                            courseGenderFilter === g.id
                              ? 'bg-[#002F6C] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={courseEventId}
                      onChange={(e) => setCourseEventId(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                    >
                      {courseSeriesEventOptions.map((ev) => (
                        <option key={`${ev.season}-${ev.eventId}`} value={ev.eventId}>
                          {ev.season} • {ev.name}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <select
                      value={selectedExportSeason}
                      onChange={(e) => setSelectedExportSeason(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-[#002F6C] focus:border-[#002F6C] focus:bg-white focus:outline-none"
                    >
                      {availableSeasonLabels.map((lbl) => (
                        <option key={lbl} value={lbl}>
                          {lbl}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex rounded-lg bg-slate-100 p-1">
                      {[
                        { id: 'ALL', label: 'All Athletes' },
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setExportGenderFilter(g.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                            exportGenderFilter === g.id
                              ? 'bg-[#002F6C] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(recordsViewMode === 'leaderboard' || recordsViewMode === 'courseSeries') && (
                  <div className="inline-flex rounded-lg bg-slate-100 p-1">
                    {[
                      { id: 'PERFORMERS', label: 'Top Performers' },
                      { id: 'PERFORMANCES', label: 'Top Performances' }
                    ].map((sc) => {
                      const activeSc =
                        recordsViewMode === 'leaderboard' ? scope === sc.id : courseScope === sc.id;
                      return (
                        <button
                          key={sc.id}
                          onClick={() =>
                            recordsViewMode === 'leaderboard'
                              ? setScope(sc.id)
                              : setCourseScope(sc.id)
                          }
                          className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                            activeSc
                              ? 'bg-white text-[#002F6C] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  onClick={() => setWindLegalOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    windLegalOnly
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Wind className="h-3.5 w-3.5" />
                  Wind-Legal (&le; +2.0)
                </button>

                {recordsViewMode === 'leaderboard' && (
                  <button
                    onClick={() => setCurrentSeasonOnly((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      currentSeasonOnly
                        ? 'border-blue-300 bg-blue-50 text-[#002F6C]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Current Season Only
                  </button>
                )}
              </div>
            </div>

            {recordsViewMode === 'courseSeries' ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#002F6C]">
                      {selectedCourseOrSeries
                        ? `${courseGenderFilter === 'M' ? "Men's" : "Women's"} ${
                            courseSeriesTop20.eventMeta?.name || ''
                          } — ${selectedCourseOrSeries} Top 20`
                        : 'Course / Meet Series Top 20'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {selectedCourseOrSeries
                        ? `${courseSeriesTop20.totalPoolCount} total Gettysburg marks on file for this ${
                            courseFilterMode === 'LOCATION' ? 'course / venue' : 'meet series'
                          }`
                        : 'Assign locations to competitions in Section 1 → Competitions to build XC course leaderboards'}
                    </p>
                  </div>

                  {courseSeriesTop20.rows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyCourseSeriesHtml}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
                    >
                      {copiedCourseHtml ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-[#002F6C]" />
                      )}
                      {copiedCourseHtml ? 'Copied HTML!' : 'Copy Sidearm Top 20 HTML'}
                    </button>
                  )}
                </div>

                {courseSeriesTop20.rows.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    {courseFilterMode === 'LOCATION' && availableCoursesAndSeries.locations.length === 0 ? (
                      <span>
                        No course or venue locations have been assigned yet. Go to{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSection('history');
                            setHistoryTab('competitions');
                          }}
                          className="font-extrabold text-[#002F6C] underline hover:text-[#E87722]"
                        >
                          Section 1 → Competitions
                        </button>{' '}
                        to tag meets with a Location / Course (e.g., <em>Big Spring HS</em>,{' '}
                        <em>Goodman Campus</em>).
                      </span>
                    ) : (
                      'No marks found for this event at the selected course or meet series.'
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Rank</th>
                          <th className="px-4 py-2.5">Athlete</th>
                          <th className="px-4 py-2.5">Mark</th>
                          <th className="px-4 py-2.5">Competition</th>
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5">Place</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {courseSeriesTop20.rows.map((row, idx) => (
                          <tr
                            key={`${row.id || idx}`}
                            className="transition hover:bg-orange-50/50"
                          >
                            <td className="px-4 py-2.5 font-mono font-extrabold text-slate-700">
                              {row.rankNum === 1 ? (
                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E87722] text-[11px] font-black text-white">
                                  {row.rankLabel}
                                </span>
                              ) : (
                                row.rankLabel
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              <button
                                onClick={() => setSelectedAthlete(row)}
                                className="font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                              >
                                {row.name}
                              </button>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-sm font-extrabold text-slate-900">
                              {row.markDisplay}
                              {row.secondaryDisplay && (
                                <span className="ml-1.5 font-sans text-xs font-normal text-slate-500">
                                  ({row.secondaryDisplay})
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-700">
                              {row.meetName}
                            </td>
                            <td className="px-4 py-2.5 text-slate-500">{row.meetDate}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-600">
                              {row.place || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : recordsViewMode === 'seasonExport' ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#002F6C]">
                      {selectedExportSeason || 'Season'} — Athlete-by-Athlete Season Bests
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {seasonBestsExportData.athleteCount} athletes •{' '}
                      {seasonBestsExportData.eventMarkCount} event season bests
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!seasonBestsExportData.text) return;
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                          navigator.clipboard.writeText(seasonBestsExportData.text).catch(() => {});
                        }
                        setCopiedSeasonExport(true);
                        setTimeout(() => setCopiedSeasonExport(false), 2000);
                      }}
                      disabled={!seasonBestsExportData.text}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
                    >
                      {copiedSeasonExport ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-[#002F6C]" />
                      )}
                      {copiedSeasonExport ? 'Copied Text!' : 'Copy All Text'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSeasonBestsTxt}
                      disabled={!seasonBestsExportData.text}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#002F6C] px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-blue-900 disabled:opacity-40"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Download .TXT
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  {seasonBestsExportData.text ? (
                    <pre className="max-h-[540px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                      {seasonBestsExportData.text}
                    </pre>
                  ) : (
                    <div className="py-10 text-center text-xs text-slate-500">
                      No season bests found for the selected season and gender filter.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Event Group
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      >
                        {EVENT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Event
                      </label>
                      <select
                        value={activeEventMeta?.eventId || ''}
                        onChange={(e) => setEventId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-[#002F6C]"
                      >
                        {filteredEvents.map((ev) => {
                          const cnt = markCountByEventId.get(ev.eventId) || 0;
                          return (
                            <option key={ev.eventId} value={ev.eventId}>
                              {ev.name} ({cnt})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                    {filteredEvents.map((ev) => {
                      const active = ev.eventId === activeEventMeta?.eventId;
                      const cnt = markCountByEventId.get(ev.eventId) || 0;
                      return (
                        <button
                          key={ev.eventId}
                          onClick={() => setEventId(ev.eventId)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                            active
                              ? 'bg-[#002F6C] text-white shadow-2xs'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>{ev.name}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-200/70 text-slate-500'
                            }`}
                          >
                            {cnt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <section className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 p-4 shadow-2xs">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                        School Record
                      </div>
                      {schoolRecord ? (
                        <>
                          <div className="mt-1 font-mono text-xl font-black text-[#002F6C]">
                            {schoolRecord.markDisplay}
                          </div>
                          <div className="text-xs font-bold text-slate-800">
                            {schoolRecord.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {schoolRecord.meetName} • {schoolRecord.meetDate}
                          </div>
                        </>
                      ) : (
                        <div className="mt-2 text-xs text-slate-400">No mark on file</div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-2xs">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-800">
                        Freshman Record
                      </div>
                      {freshmanRecord ? (
                        <>
                          <div className="mt-1 font-mono text-xl font-black text-[#002F6C]">
                            {freshmanRecord.markDisplay}
                          </div>
                          <div className="text-xs font-bold text-slate-800">
                            {freshmanRecord.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {freshmanRecord.meetName} • {freshmanRecord.meetDate}
                          </div>
                        </>
                      ) : (
                        <div className="mt-2 text-xs text-slate-400">No FR mark on file</div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-2xs">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                        CC Qualifying Standard
                      </div>
                      <div className="mt-1 font-mono text-xl font-black text-emerald-900">
                        {activeEventMeta?.ccDisplay || '—'}
                      </div>
                      {!activeEventMeta?.ccStandard && (
                        <div className="text-xs font-bold text-slate-700">
                          No standard for this event
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
                      <div>
                        <h2 className="text-sm font-extrabold text-[#002F6C]">
                          {gender === 'M' ? "Men's" : "Women's"} {season} {activeEventMeta?.name} —{' '}
                          {scope === 'PERFORMERS' ? 'All-Time Top Performers' : 'All-Time Top Performances'}
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Click any athlete to inspect career personal bests and complete competition log
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                          {[10, 25].map((n) => (
                            <button
                              key={n}
                              onClick={() => setTopLimit(n)}
                              className={`rounded-md px-2 py-1 font-bold ${
                                topLimit === n
                                  ? 'bg-[#002F6C] text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Top {n}
                            </button>
                          ))}
                        </div>

                        {rows.length > 0 && (
                          <button
                            onClick={handleCopySidearmHtml}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
                          >
                            {copiedHtml ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#002F6C]" />
                            )}
                            {copiedHtml ? 'Copied HTML!' : 'Copy Sidearm Top 10 HTML'}
                          </button>
                        )}
                      </div>
                    </div>

                    {rows.length === 0 ? (
                      <div className="p-10 text-center text-xs text-slate-500">
                        No marks found for this filter combination.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Rank</th>
                              <th className="px-4 py-2.5">Athlete</th>
                              <th className="px-4 py-2.5">Mark</th>
                              <th className="px-4 py-2.5">Delta</th>
                              <th className="px-4 py-2.5">Competition &amp; Context</th>
                              <th className="px-4 py-2.5">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rows.map((row, idx) => {
                              const compKey = `${String(row.meetName || '').trim()}|${String(
                                row.meetDate || ''
                              ).trim()}|${String(row.seasonType || 'OUTDOOR').trim()}`;
                              const resolvedLoc = String(
                                row.location || compMetadataMap[compKey]?.location || ''
                              ).trim();
                              const compDisplay = resolvedLoc
                                ? `${resolvedLoc} (${row.meetName})`
                                : row.meetName;
                              const multiTag =
                                row.multiParent ||
                                row.parentMultiEvent?.replace(/^(?:IN|OUT)_/, '') ||
                                (row.isMultiSubEvent ? 'MULTI' : '');

                              return (
                                <tr
                                  key={`${row.id || idx}`}
                                  className={`transition hover:bg-orange-50/50 ${
                                    row.isCurrentSeason ? 'bg-blue-50/40' : ''
                                  }`}
                                >
                                  <td className="px-4 py-2.5 font-mono font-extrabold text-slate-700">
                                    <div className="inline-flex items-center gap-1.5">
                                      {row.rankNum === 1 ? (
                                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E87722] text-[11px] font-black text-white">
                                          {row.rankNum}
                                        </span>
                                      ) : (
                                        <span>{row.rankNum}</span>
                                      )}
                                      {row.isTie && (
                                        <span className="rounded bg-rose-100 px-1.5 py-0.5 font-sans text-[10px] font-extrabold text-rose-800">
                                          TIE
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="inline-flex flex-wrap items-center gap-1.5">
                                      <button
                                        onClick={() => setSelectedAthlete(row)}
                                        className="font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                                      >
                                        {row.name}
                                      </button>
                                      {row.isActive && (
                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                          ACTIVE
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 font-mono text-sm font-extrabold text-slate-900">
                                    {row.markDisplay}
                                    {row.secondaryDisplay && (
                                      <span className="ml-1.5 font-sans text-xs font-normal text-slate-500">
                                        ({row.secondaryDisplay})
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 font-mono text-[11px]">
                                    {row.srDeltaLabel ? (
                                      <span
                                        className={`rounded-md px-2 py-0.5 font-bold ${
                                          row.srDeltaLabel === 'SR'
                                            ? 'bg-sky-100 text-sky-900 ring-1 ring-sky-300'
                                            : 'bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200'
                                        }`}
                                      >
                                        {row.srDeltaLabel}
                                      </span>
                                    ) : (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-700">
                                    <span className="font-medium">{compDisplay}</span>
                                    <span className="ml-2 inline-flex flex-wrap items-center gap-1">
                                      {multiTag && (
                                        <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                          {multiTag}
                                        </span>
                                      )}
                                      {row.round === 'Prelims' && (
                                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                                          P
                                        </span>
                                      )}
                                      {row.round === 'Semifinals' && (
                                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-900">
                                          SF
                                        </span>
                                      )}
                                      {row.wind && (
                                        <span
                                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                            row.isWindAided
                                              ? 'bg-orange-100 text-orange-800 ring-1 ring-orange-300'
                                              : 'bg-slate-100 text-slate-600'
                                          }`}
                                        >
                                          {row.wind}w
                                        </span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-500">{row.meetDate}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* SECTION 3: LIVE MEET TRACKING, ATHLETE LOOKUP & STANDARDS            */}
        {/* ==================================================================== */}
        {activeSection === 'inmeet' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                  Section 3 • Live Meet Tracking
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  AthleticLIVE Poller, Live Scoreboard, Athlete Lookup &amp; CC Standards
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'live', label: 'Live Scoreboard', icon: Radio },
                  { id: 'lookup', label: 'Athlete Deck Lookup', icon: UserCheck },
                  { id: 'standards', label: 'CC Standards Matrix', icon: BookOpen }
                ].map((t) => {
                  const active = inMeetTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setInMeetTab(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {renderLucideIcon(t.icon, 'h-3.5 w-3.5')}
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {inMeetTab === 'live' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                        1. AthleticLIVE Meet URL Poller
                      </h3>
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">
                        Auto-Filters Gettysburg
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Paste an AthleticLIVE meet URL (e.g.,{' '}
                      <code>https://live.athletic.net/meets/45120</code>) to pull live Gettysburg
                      marks, splits, and DIII list rankings.
                    </p>
                    <form onSubmit={handleFetchAthleticLive} className="mt-3 flex gap-2">
                      <input
                        type="url"
                        value={athleticLiveUrl}
                        onChange={(e) => setAthleticLiveUrl(e.target.value)}
                        placeholder="https://live.athletic.net/meets/..."
                        className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={fetchingLive || !athleticLiveUrl.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${fetchingLive ? 'animate-spin' : ''}`} />
                        {fetchingLive ? 'Polling...' : 'Pull Live'}
                      </button>
                    </form>
                    {liveError && (
                      <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <span>{liveError}</span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                        2. Live Smart-Paste (TFRRS / Flash Results / Hy-Tek / PT Timing)
                      </h3>
                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
                        {['INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setLiveSelectedCompKey('');
                              setLiveSeasonType(s);
                            }}
                            className={`rounded-md px-2.5 py-0.5 font-bold ${
                              liveSeasonType === s ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
                          Scheduled Competition (Locks Meet, Course, Date &amp; Season):
                        </label>
                        {liveSelectedCompKey && (
                          <button
                            type="button"
                            onClick={() => setLiveSelectedCompKey('')}
                            className="text-[11px] font-bold text-indigo-700 hover:underline"
                          >
                            Unlock / Manual Edit
                          </button>
                        )}
                      </div>
                      <select
                        value={liveSelectedCompKey}
                        onChange={(e) => handleSelectLiveScheduledCompetition(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#002F6C] focus:border-indigo-600 focus:outline-none"
                      >
                        <option value="">
                          -- Select Pre-Entered Competition ({scheduledCompetitionsOptions.length}{' '}
                          available) or Enter Manually Below --
                        </option>
                        {scheduledCompetitionsOptions.map((c) => (
                          <option key={c.key} value={c.key}>
                            [{c.seasonType}] {c.meetName}
                            {c.meetDate ? ` — ${c.meetDate}` : ''}
                            {c.location ? ` (${c.location})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={liveMeetTitle}
                        onChange={(e) => {
                          setLiveSelectedCompKey('');
                          setLiveMeetTitle(e.target.value);
                        }}
                        placeholder="Meet Name (auto-fills from URL)"
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        list="live-canonical-venues"
                        value={liveLocation}
                        onChange={(e) => {
                          setLiveSelectedCompKey('');
                          setLiveLocation(e.target.value);
                        }}
                        placeholder="Venue / XC Course (e.g. Goodman Campus)"
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={liveMeetDate}
                        onChange={(e) => {
                          setLiveSelectedCompKey('');
                          setLiveMeetDate(e.target.value);
                        }}
                        placeholder="Meet Date (e.g. Oct 3, 2026)"
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none"
                      />
                      <datalist id="live-canonical-venues">
                        {canonicalLocationsList.map((loc) => (
                          <option key={loc.name} value={loc.name} />
                        ))}
                      </datalist>
                    </div>

                    <textarea
                      rows={3}
                      value={liveSmartPaste}
                      onChange={(e) => setLiveSmartPaste(e.target.value)}
                      placeholder="Paste live event results text here as events finish..."
                      className="mt-2.5 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
                    />

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {evaluatedLiveMarks.length} completed
                        {enrichedUpcomingEntries.length > 0
                          ? ` • ${enrichedUpcomingEntries.length} still to compete (${
                              evaluatedLiveMarks.length + enrichedUpcomingEntries.length
                            } total entries)`
                          : ' live Gettysburg marks active'}
                      </span>
                      <div className="flex items-center gap-2">
                        {(evaluatedLiveMarks.length > 0 || enrichedUpcomingEntries.length > 0) && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setLiveRawMarks([]);
                                setLiveUpcomingEntries([]);
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                            >
                              Clear
                            </button>
                            <button
                              type="button"
                              onClick={handlePromoteLiveToPostMeet}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white hover:bg-emerald-700"
                            >
                              Send to Section 4 SID &amp; Commit
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleParseLiveSmartPaste(true)}
                          disabled={!liveSmartPaste.trim()}
                          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                        >
                          + Append Marks
                        </button>
                        <button
                          type="button"
                          onClick={() => handleParseLiveSmartPaste(false)}
                          disabled={!liveSmartPaste.trim()}
                          className="rounded-lg bg-[#002F6C] px-3 py-1 text-xs font-extrabold text-white hover:bg-blue-900 disabled:opacity-40"
                        >
                          Replace Board
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {liveMultiProgressions.length > 0 && (
                  <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 shadow-xs">
                    <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-purple-900">
                      Live Combined-Events Score Tracker ({liveMultiProgressions.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {liveMultiProgressions.map((mp) => (
                        <div
                          key={mp.key}
                          className="rounded-xl border border-purple-200 bg-white p-3.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-sm font-extrabold text-[#002F6C]">
                                {mp.name}
                              </span>
                              <span className="ml-2 rounded bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
                                {mp.multiLabel} ({mp.completedCount}/{mp.expectedTotalEvents} events)
                              </span>
                            </div>
                            <div className="font-mono text-lg font-black text-purple-900">
                              {mp.totalPoints} pts
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                            {mp.schoolRecordPts && (
                              <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-900 ring-1 ring-amber-200">
                                SR: {mp.schoolRecordPts} pts
                              </span>
                            )}
                            {mp.tenthTargetPts && (
                              <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-[#002F6C] ring-1 ring-blue-200">
                                #10 All-Time: {mp.tenthTargetPts} pts
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                            {mp.subEvents.map((se) => (
                              <span
                                key={se.id}
                                className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700"
                              >
                                {se.shortName}: <strong>{se.markDisplay}</strong> ({se.points})
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {prelimsToFinalsPairs.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs">
                    <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-amber-900">
                      Prelims &rarr; Finals Tracker ({prelimsToFinalsPairs.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {prelimsToFinalsPairs.map((pair) => (
                        <div
                          key={pair.key}
                          className="rounded-xl border border-amber-200 bg-white p-3 text-xs shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#002F6C]">{pair.athleteName}</span>
                            <span className="font-bold text-slate-500">
                              {pair.gender} {pair.eventName}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px]">
                            <span>
                              Prelim: <strong>{pair.prelim.markDisplay}</strong>{' '}
                              {pair.prelim.place ? `(${pair.prelim.place})` : ''}
                            </span>
                            {pair.final ? (
                              <span>
                                Final: <strong>{pair.final.markDisplay}</strong>{' '}
                                <span
                                  className={`ml-1 rounded px-1.5 py-0.5 font-extrabold ${
                                    pair.improved
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {pair.deltaStr}
                                </span>
                              </span>
                            ) : (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans font-extrabold text-amber-900">
                                Advanced to Final
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {enrichedUpcomingEntries.length > 0 && (
                  <div className="overflow-hidden rounded-2xl border border-sky-200 bg-sky-50/40 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/80 bg-sky-100/60 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-950">
                          Still to Compete / Heat Sheets ({enrichedUpcomingEntries.length} Left)
                        </h3>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#002F6C] ring-1 ring-sky-300">
                          {evaluatedLiveMarks.length} /{' '}
                          {evaluatedLiveMarks.length + enrichedUpcomingEntries.length} Completed
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowStillToCompete((v) => !v)}
                        className="rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-[11px] font-bold text-sky-900 hover:bg-sky-50"
                      >
                        {showStillToCompete ? 'Collapse List' : 'Expand List'}
                      </button>
                    </div>

                    {showStillToCompete && (
                      <div className="overflow-x-auto bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                            <tr>
                              <th className="px-3 py-2">Event</th>
                              <th className="px-3 py-2">Athlete</th>
                              <th className="px-3 py-2">Round / Heat</th>
                              <th className="px-3 py-2">Seed Mark</th>
                              <th className="px-3 py-2">Career PR</th>
                              <th className="px-3 py-2">CC Std</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {enrichedUpcomingEntries.map((u) => (
                              <tr key={u.id} className="hover:bg-sky-50/40">
                                <td className="px-3 py-2 font-bold text-slate-900">
                                  {u.gender === 'M' ? 'M' : 'W'} {u.eventName}
                                </td>
                                <td className="px-3 py-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAthlete(u)}
                                    className="font-bold text-[#002F6C] hover:underline"
                                  >
                                    {u.name}
                                  </button>
                                  {u.relayRunners && (
                                    <div className="text-[11px] text-slate-500">{u.relayRunners}</div>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-[11px] text-slate-600">
                                  <span className="font-semibold">{u.roundLabel || 'Finals'}</span>
                                  {u.heatLaneLabel && (
                                    <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                                      {u.heatLaneLabel}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono font-bold text-slate-700">
                                  {u.seedMark || 'NT / NM'}
                                </td>
                                <td className="px-3 py-2 font-mono font-extrabold text-[#002F6C]">
                                  {u.careerPR || '—'}
                                </td>
                                <td className="px-3 py-2 font-mono text-slate-600">
                                  {u.ccStandardDisplay || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Live Gettysburg Marks ({groupedLiveDisplayRows.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setGroupLiveRounds((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        groupLiveRounds
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {groupLiveRounds ? 'Group Prelims + Finals: ON' : 'Group Prelims + Finals: OFF'}
                    </button>
                  </div>

                  {groupedLiveDisplayRows.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-500">
                      No live marks loaded yet. Poll an AthleticLIVE URL or paste meet results above.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2.5">Event</th>
                            <th className="px-3 py-2.5">Athlete</th>
                            <th className="px-3 py-2.5">Round</th>
                            <th className="px-3 py-2.5">Mark</th>
                            <th className="px-3 py-2.5">Place</th>
                            <th className="px-3 py-2.5">Historical &amp; Standard Badges</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {groupedLiveDisplayRows.map((m) => (
                            <tr key={m.id} className="hover:bg-indigo-50/30">
                              <td className="px-3 py-2.5 font-bold text-slate-900">
                                {m.gender === 'M' ? 'M' : 'W'} {m.eventName}
                              </td>
                              <td className="px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedAthlete(m)}
                                  className="font-bold text-[#002F6C] hover:underline"
                                >
                                  {m.name}
                                </button>
                                {m.relayRunners && (
                                  <div className="text-[11px] text-slate-500">{m.relayRunners}</div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-[11px] font-semibold text-slate-600">
                                {m.roundLabel || 'Finals'}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-extrabold text-slate-900">
                                {m.markDisplay}
                                {m.wind && (
                                  <span className="ml-1 text-[10px] font-normal text-slate-500">
                                    ({m.wind}w)
                                  </span>
                                )}
                                {m.pairedPrelim && (
                                  <div className="font-sans text-[10px] font-semibold text-slate-500">
                                    Prelim: {m.pairedPrelim.markDisplay} ({m.roundDeltaStr})
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-slate-700">
                                {m.place || '—'}
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex flex-wrap gap-1">
                                  {m.isSchoolRecord && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                                      SR
                                    </span>
                                  )}
                                  {m.isFreshmanRecord && (
                                    <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                                      FR
                                    </span>
                                  )}
                                  {m.courseRank && (
                                    <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                      #{m.courseRank} on Course
                                    </span>
                                  )}
                                  {m.allTimeRank && (
                                    <span className="rounded bg-[#002F6C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      #{m.allTimeRank} All-Time
                                    </span>
                                  )}
                                  {m.isCareerPR && (
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                      PR
                                    </span>
                                  )}
                                  {m.isSeasonBest && !m.isCareerPR && (
                                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-800">
                                      SB
                                    </span>
                                  )}
                                  {m.meetsCC && (
                                    <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                      CC Std
                                    </span>
                                  )}
                                  {m.diiiRankLabel && (
                                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                      {m.diiiRankLabel}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {inMeetTab === 'lookup' && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div>
                  <h3 className="text-sm font-extrabold text-[#002F6C]">
                    Track-Side Athlete Career PR &amp; Top-10 Target Lookup
                  </h3>
                  <p className="text-xs text-slate-500">
                    Search any Gettysburg athlete to instantly see their Career PRs, Season Bests,
                    #10 All-Time threshold, and School Record targets.
                  </p>
                </div>

                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={deckSearchQuery}
                    onChange={(e) => setDeckSearchQuery(e.target.value)}
                    placeholder="Type athlete name (e.g., Stefano Orlando, Lillian Boudreau)..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs font-bold text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                  />
                </div>

                {deckAthleteCard ? (
                  <div className="space-y-4 pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-extrabold text-[#002F6C]">
                          {deckAthleteCard.name}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200">
                          {deckAthleteCard.gender === 'M' ? "Men's" : "Women's"}
                        </span>
                        {deckAthleteCard.isActive && (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedAthlete(deckAthleteCard)}
                        className="text-xs font-extrabold text-indigo-700 hover:underline"
                      >
                        Open Full Career Dossier &rarr;
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5">Event</th>
                            <th className="px-4 py-2.5">Career PR</th>
                            <th className="px-4 py-2.5">{CURRENT_SEASON_YEAR} SB</th>
                            <th className="px-4 py-2.5">#10 All-Time Target</th>
                            <th className="px-4 py-2.5">School Record</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {deckAthleteCard.eventTargets.map((et) => (
                            <tr key={et.eventId} className="hover:bg-slate-50">
                              <td className="px-4 py-2.5 font-bold text-slate-900">
                                {et.seasonType === 'INDOOR' ? 'IN' : et.seasonType === 'XC' ? 'XC' : 'OUT'} •{' '}
                                {et.eventName}
                              </td>
                              <td className="px-4 py-2.5 font-mono font-extrabold text-[#002F6C]">
                                {et.markDisplay}
                              </td>
                              <td className="px-4 py-2.5 font-mono font-bold text-emerald-700">
                                {et.seasonBest || '—'}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-700">
                                {et.tenthMark ? `${et.tenthMark.markDisplay} (${et.tenthMark.name})` : '—'}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-amber-900">
                                {et.schoolRecord
                                  ? `${et.schoolRecord.markDisplay} (${et.schoolRecord.name})`
                                  : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  deckSearchQuery.trim().length >= 2 && (
                    <div className="py-6 text-center text-xs text-slate-500">
                      No matching Gettysburg athlete found for &ldquo;{deckSearchQuery}&rdquo;.
                    </div>
                  )
                )}
              </div>
            )}

            {inMeetTab === 'standards' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                      {[
                        { id: 'M', label: "Men's" },
                        { id: 'W', label: "Women's" }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setStandardsGender(g.id)}
                          className={`rounded-md px-3 py-1 font-bold ${
                            standardsGender === g.id ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                      {['INDOOR', 'OUTDOOR'].map((s) => (
                        <button
                          key={s}
                          onClick={() => setStandardsSeason(s)}
                          className={`rounded-md px-3 py-1 font-bold ${
                            standardsSeason === s ? 'bg-[#E87722] text-white' : 'text-slate-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <select
                      value={standardsTargetYear || availableStandardsYears[0] || CURRENT_SEASON_YEAR}
                      onChange={(e) => setStandardsTargetYear(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-extrabold text-[#002F6C] focus:border-[#002F6C] focus:outline-none"
                    >
                      {availableStandardsYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr} {standardsSeason === 'INDOOR' ? 'Indoor' : 'Outdoor'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAllStandardEvents((v) => !v)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      showAllStandardEvents
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    {showAllStandardEvents ? 'Showing All Events' : 'CC Standard Events Only'}
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <SortableHeader
                          label="Event"
                          sortKey="name"
                          sortConfig={standardsSort}
                          onToggle={(k) => setStandardsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="CC Standard"
                          sortKey="ccStandard"
                          sortConfig={standardsSort}
                          onToggle={(k) => setStandardsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="Season Leader"
                          sortKey="leader"
                          sortConfig={standardsSort}
                          onToggle={(k) => setStandardsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="Gap to Std"
                          sortKey="gap"
                          sortConfig={standardsSort}
                          onToggle={(k) => setStandardsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <SortableHeader
                          label="Qualified Bullets"
                          sortKey="qualified"
                          sortConfig={standardsSort}
                          onToggle={(k) => setStandardsSort((prev) => toggleSortConfig(prev, k))}
                        />
                        <th className="px-4 py-2.5 text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {standardsMatrixRows.map((ev) => {
                        const rowKey = `${ev.gender}-${ev.eventId}`;
                        const isEditing = editingStandardKey === rowKey;
                        return (
                          <tr key={rowKey} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-bold text-slate-900">{ev.name}</td>
                            <td className="px-4 py-2.5 font-mono font-extrabold text-[#002F6C]">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editStandardDraft.ccDisplay}
                                  onChange={(e) =>
                                    setEditStandardDraft((d) => ({
                                      ...d,
                                      ccDisplay: e.target.value
                                    }))
                                  }
                                  placeholder="e.g. 11.45"
                                  className="w-28 rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                              ) : (
                                ev.ccDisplay || '—'
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {ev.leader ? (
                                <span>
                                  <strong className="text-slate-900">{ev.leader.name}</strong>{' '}
                                  <span className="font-mono font-bold text-[#002F6C]">
                                    ({ev.leader.markDisplay})
                                  </span>
                                </span>
                              ) : (
                                <span className="italic text-slate-400">
                                  No {standardsTargetYear || CURRENT_SEASON_YEAR} mark
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono">
                              {ev.leader && ev.hasStandard ? (
                                <span
                                  className={`rounded px-2 py-0.5 text-[11px] font-extrabold ${
                                    ev.leaderMeets
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-50 text-amber-900'
                                  }`}
                                >
                                  {ev.gapLabel}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {ev.qualifiedAthletes.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {ev.qualifiedAthletes.map((qa) => (
                                    <span
                                      key={qa.id}
                                      className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200"
                                    >
                                      {qa.name} ({qa.markDisplay})
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-slate-400">0 qualified</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {isEditing ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveStandardEdit(ev)}
                                    className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleClearStandard(ev)}
                                    className="rounded bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700"
                                  >
                                    Clear
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingStandardKey(null)}
                                    className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-600"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStandardKey(rowKey);
                                    setEditStandardDraft({
                                      ccDisplay: ev.ccDisplay || '',
                                      ccStandard: ev.ccStandard ? String(ev.ccStandard) : '',
                                      ncaaNote: ev.ncaaNote || ''
                                    });
                                  }}
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* SECTION 4: POST-MEET IMPORT, AUDIT & SID RECAP                       */}
        {/* ==================================================================== */}
        {activeSection === 'postmeet' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                    Section 4 • Post-Meet Audit &amp; SID Recap
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Verify Final Marks, Generate Gettysburg SID Recap &amp; Commit to DB
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs">
                    {['INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setPostSelectedCompKey('');
                          setPostMeetSeason(s);
                        }}
                        className={`rounded-md px-3 py-1 font-bold ${
                          postMeetSeason === s ? 'bg-[#002F6C] text-white' : 'text-slate-600'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-950">
                    Select Pre-Entered Competition from Schedule (Locks Meet, Course, Date &amp; Season):
                  </label>
                  {postSelectedCompKey && (
                    <button
                      type="button"
                      onClick={() => setPostSelectedCompKey('')}
                      className="text-[11px] font-bold text-emerald-800 hover:underline"
                    >
                      Unlock / Manual Edit
                    </button>
                  )}
                </div>
                <select
                  value={postSelectedCompKey}
                  onChange={(e) => handleSelectPostScheduledCompetition(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-extrabold text-[#002F6C] focus:border-[#002F6C] focus:outline-none"
                >
                  <option value="">
                    -- Select Pre-Entered Competition ({scheduledCompetitionsOptions.length}{' '}
                    available) or Enter Manually Below --
                  </option>
                  {scheduledCompetitionsOptions.map((c) => (
                    <option key={c.key} value={c.key}>
                      [{c.seasonType}] {c.meetName}
                      {c.meetDate ? ` — ${c.meetDate}` : ''}
                      {c.location ? ` (${c.location})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Official Meet Name
                  </label>
                  <input
                    type="text"
                    value={postMeetName}
                    onChange={(e) => {
                      setPostSelectedCompKey('');
                      setPostMeetName(e.target.value);
                    }}
                    placeholder="e.g., Paul Short Run or Centennial Championships"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Venue / XC Course
                  </label>
                  <input
                    type="text"
                    list="postmeet-canonical-venues"
                    value={postMeetLocation}
                    onChange={(e) => {
                      setPostSelectedCompKey('');
                      setPostMeetLocation(e.target.value);
                    }}
                    placeholder="e.g., Goodman Campus (Lehigh) or Big Spring HS"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                  />
                  <datalist id="postmeet-canonical-venues">
                    {canonicalLocationsList.map((loc) => (
                      <option key={loc.name} value={loc.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Meet Date
                  </label>
                  <input
                    type="text"
                    value={postMeetDate}
                    onChange={(e) => {
                      setPostSelectedCompKey('');
                      setPostMeetDate(e.target.value);
                    }}
                    placeholder="e.g., Oct 3, 2026"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <textarea
                rows={5}
                value={postMeetPaste}
                onChange={(e) => setPostMeetPaste(e.target.value)}
                placeholder="Paste final Hy-Tek / DirectAthletics / Flash Results / PT Timing text here to stage..."
                className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  {stagedPostMarks.length > 0
                    ? `${stagedPostMarks.length} marks staged for verification`
                    : 'Stage meet results above or promote live results from Section 3'}
                </span>
                <div className="flex items-center gap-2">
                  {stagedPostMarks.length > 0 && (
                    <button
                      onClick={() => {
                        setStagedPostMarks([]);
                        setPostGenderFilter('ALL');
                        setPostBadgeFilter('ALL');
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Clear Staged
                    </button>
                  )}
                  <button
                    onClick={handleStagePostMeetPaste}
                    disabled={!postMeetPaste.trim()}
                    className="rounded-lg bg-[#002F6C] px-4 py-1.5 text-xs font-extrabold text-white hover:bg-blue-900 disabled:opacity-40"
                  >
                    Stage &amp; Audit Marks
                  </button>
                </div>
              </div>

              {postCommitMessage && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                  {postCommitMessage}
                </div>
              )}
            </div>

            {stagedPostMarks.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Staged Marks
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-slate-900">
                      {stagedSummaryCounts.total}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 shadow-2xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                      SR / FR / Top-10
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-amber-900">
                      {stagedSummaryCounts.records}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 shadow-2xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Career PRs
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-emerald-900">
                      {stagedSummaryCounts.prs}
                    </div>
                  </div>
                  <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3 shadow-2xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-800">
                      CC Qualifiers
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-purple-900">
                      {stagedSummaryCounts.cc}
                    </div>
                  </div>
                  <div className="col-span-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3 shadow-2xs sm:col-span-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#002F6C]">
                      1st Place Wins
                    </div>
                    <div className="mt-0.5 font-mono text-lg font-black text-[#002F6C]">
                      {stagedSummaryCounts.winners}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                          Staged Verification Table ({filteredStagedPostMarks.length}
                          {filteredStagedPostMarks.length !== stagedPostMarks.length
                            ? ` of ${stagedPostMarks.length}`
                            : ''}
                          )
                        </h3>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                          {[
                            { id: 'ALL', label: 'All' },
                            { id: 'M', label: 'Men' },
                            { id: 'W', label: 'Women' }
                          ].map((gf) => (
                            <button
                              key={gf.id}
                              onClick={() => setPostGenderFilter(gf.id)}
                              className={`rounded-md px-2 py-0.5 font-bold ${
                                postGenderFilter === gf.id
                                  ? 'bg-[#002F6C] text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {gf.label}
                            </button>
                          ))}
                        </div>
                        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                          {[
                            { id: 'ALL', label: 'All Badges' },
                            { id: 'RECORDS', label: 'Records/Top 10' },
                            { id: 'PR_SB', label: 'PR/SB' },
                            { id: 'CC', label: 'CC Std' },
                            { id: 'WINNERS', label: 'Wins' }
                          ].map((bf) => (
                            <button
                              key={bf.id}
                              onClick={() => setPostBadgeFilter(bf.id)}
                              className={`rounded-md px-2 py-0.5 font-bold ${
                                postBadgeFilter === bf.id
                                  ? 'bg-[#E87722] text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {bf.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={handleCommitPostMeetToFirebase}
                        disabled={committingPost}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-40"
                      >
                        <FolderUp className="h-3.5 w-3.5" />
                        {committingPost ? 'Committing...' : 'Commit Verified Marks to DB'}
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Event</th>
                            <th className="px-3 py-2">Athlete</th>
                            <th className="px-3 py-2">Round</th>
                            <th className="px-3 py-2">Mark</th>
                            <th className="px-3 py-2">Place</th>
                            <th className="px-3 py-2">Badges</th>
                            <th className="px-3 py-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStagedPostMarks.map((m) => {
                            const isEditing = editingStagedId === m.id;
                            const isRelayRow = /relay/i.test(m.eventName) || /^Gettysburg/i.test(m.name);
                            const isRosterLinked =
                              !isRelayRow &&
                              !/^(?:LIVE|STAGE|UPCOMING)_/.test(String(m.athleteId || '')) &&
                              masterRosterList.some((a) => a.athleteId === m.athleteId);
                            const sameGenderRoster = masterRosterList
                              .filter((a) => a.gender === m.gender)
                              .sort((a, b) => a.name.localeCompare(b.name));
                            return (
                              <tr key={m.id} className="hover:bg-slate-50">
                                <td className="px-3 py-2 font-bold text-slate-900">
                                  {isEditing ? (
                                    <select
                                      value={editStagedDraft.eventId || m.eventId}
                                      onChange={(e) =>
                                        setEditStagedDraft((d) => ({
                                          ...d,
                                          eventId: e.target.value
                                        }))
                                      }
                                      className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-bold text-[#002F6C]"
                                    >
                                      {eventsCatalog
                                        .filter(
                                          (ev) =>
                                            ev.gender === m.gender &&
                                            ev.season === (editStagedDraft.seasonType || m.seasonType)
                                        )
                                        .map((ev) => (
                                          <option key={ev.eventId} value={ev.eventId}>
                                            {ev.name}
                                          </option>
                                        ))}
                                    </select>
                                  ) : (
                                    <>
                                      {m.gender === 'M' ? 'M' : 'W'} {m.eventName}
                                      {m.multiParent && (
                                        <span className="ml-1 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                          {m.multiParent}
                                        </span>
                                      )}
                                    </>
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  {isEditing ? (
                                    <div className="space-y-1">
                                      <input
                                        type="text"
                                        value={editStagedDraft.name}
                                        onChange={(e) =>
                                          setEditStagedDraft((d) => ({ ...d, name: e.target.value }))
                                        }
                                        className="w-36 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-bold"
                                      />
                                      {(m.relayRunners || /relay/i.test(m.eventName)) && (
                                        <input
                                          type="text"
                                          placeholder="Relay legs (e.g. J. Doe, S. Orlando...)"
                                          value={editStagedDraft.relayRunners || ''}
                                          onChange={(e) =>
                                            setEditStagedDraft((d) => ({
                                              ...d,
                                              relayRunners: e.target.value
                                            }))
                                          }
                                          className="block w-44 rounded border border-slate-300 px-1.5 py-0.5 text-[11px]"
                                        />
                                      )}
                                    </div>
                                  ) : (
                                    <div>
                                      <span className="font-bold text-[#002F6C]">{m.name}</span>
                                      {m.relayRunners && (
                                        <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                                          {m.relayRunners}
                                        </div>
                                      )}
                                      {!isRelayRow && (
                                        <div className="mt-1">
                                          {isRosterLinked ? (
                                            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                              ✓ {m.athleteId}
                                            </span>
                                          ) : (
                                            <select
                                              value=""
                                              onChange={(e) =>
                                                handleLinkStagedAthleteToRoster(m.name, e.target.value)
                                              }
                                              className="max-w-[185px] rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 focus:border-[#002F6C] focus:outline-none"
                                            >
                                              <option value="">Unlinked • Link to Roster...</option>
                                              {sameGenderRoster.map((cand) => (
                                                <option key={cand.athleteId} value={cand.athleteId}>
                                                  {cand.name} ({cand.athleteId})
                                                </option>
                                              ))}
                                            </select>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  {isEditing ? (
                                    <select
                                      value={editStagedDraft.round || 'Finals'}
                                      onChange={(e) =>
                                        setEditStagedDraft((d) => ({ ...d, round: e.target.value }))
                                      }
                                      className="rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                                    >
                                      <option value="Prelims">Prelims</option>
                                      <option value="Semifinals">Semifinals</option>
                                      <option value="Finals">Finals</option>
                                    </select>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-slate-600">
                                      {m.round || 'Finals'}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono font-extrabold text-slate-900">
                                  {isEditing ? (
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="text"
                                        value={editStagedDraft.markDisplay}
                                        onChange={(e) =>
                                          setEditStagedDraft((d) => ({
                                            ...d,
                                            markDisplay: e.target.value
                                          }))
                                        }
                                        className="w-20 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-bold"
                                      />
                                      <input
                                        type="text"
                                        placeholder="Wind"
                                        value={editStagedDraft.wind || ''}
                                        onChange={(e) =>
                                          setEditStagedDraft((d) => ({ ...d, wind: e.target.value }))
                                        }
                                        className="w-12 rounded border border-slate-300 px-1 py-0.5 text-[11px] font-normal"
                                      />
                                    </div>
                                  ) : (
                                    <span>
                                      {m.markDisplay}
                                      {m.wind && (
                                        <span className="ml-1 text-[10px] font-normal text-slate-500">
                                          ({m.wind}w)
                                        </span>
                                      )}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono text-slate-600">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editStagedDraft.place}
                                      onChange={(e) =>
                                        setEditStagedDraft((d) => ({ ...d, place: e.target.value }))
                                      }
                                      className="w-12 rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                                    />
                                  ) : (
                                    m.place || '—'
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  <div className="flex flex-wrap gap-1">
                                    {m.isSchoolRecord && (
                                      <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                                        SR
                                      </span>
                                    )}
                                    {m.isFreshmanRecord && (
                                      <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                                        FR
                                      </span>
                                    )}
                                    {m.courseRank && (
                                      <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                        #{m.courseRank} Course
                                      </span>
                                    )}
                                    {m.allTimeRank && (
                                      <span className="rounded bg-[#002F6C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        #{m.allTimeRank}
                                      </span>
                                    )}
                                    {m.isCareerPR && (
                                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                        PR
                                      </span>
                                    )}
                                    {m.isSeasonBest && !m.isCareerPR && (
                                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-800">
                                        SB
                                      </span>
                                    )}
                                    {m.meetsCC && (
                                      <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                        CC
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    {isEditing ? (
                                      <>
                                        <button
                                          onClick={() => handleSaveStagedRowEdit(m)}
                                          className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white"
                                        >
                                          Save
                                        </button>
                                        <button
                                          onClick={() => setEditingStagedId(null)}
                                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => {
                                            setEditingStagedId(m.id);
                                            setEditStagedDraft({
                                              name: m.name,
                                              relayRunners: m.relayRunners || '',
                                              seasonType: m.seasonType,
                                              eventId: m.eventId,
                                              round: m.round || 'Finals',
                                              markDisplay: m.markDisplay,
                                              wind: m.wind || '',
                                              place: m.place || ''
                                            });
                                          }}
                                          title="Edit row"
                                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-[#002F6C]"
                                        >
                                          <Edit3 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          onClick={() => handleRemoveStagedRow(m.id)}
                                          title="Remove row from staging"
                                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="relative lg:col-span-4">
                    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:absolute lg:inset-0">
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-[#E87722]" />
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                            SID Recap
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setSidRecapMode('basic')}
                              className={`rounded-md px-2 py-0.5 font-bold transition ${
                                sidRecapMode === 'basic'
                                  ? 'bg-[#002F6C] text-white shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Basic
                            </button>
                            <button
                              type="button"
                              onClick={() => setSidRecapMode('enhanced')}
                              className={`rounded-md px-2 py-0.5 font-bold transition ${
                                sidRecapMode === 'enhanced'
                                  ? 'bg-[#E87722] text-white shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Enhanced
                            </button>
                          </div>

                          <button
                            onClick={() => {
                              const payloadToCopy =
                                sidRecapMode === 'basic'
                                  ? sidRecapText
                                  : enhancedSidPackage.fullHtml;
                              if (navigator.clipboard && navigator.clipboard.writeText) {
                                navigator.clipboard.writeText(payloadToCopy).catch(() => {});
                              }
                              setCopiedSidRecap(true);
                              setTimeout(() => setCopiedSidRecap(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#002F6C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E87722]"
                          >
                            {copiedSidRecap ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedSidRecap
                              ? 'Copied!'
                              : sidRecapMode === 'basic'
                              ? 'Copy Recap'
                              : 'Copy HTML'}
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1 border-b border-slate-100 pb-2">
                        <span className="mr-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          Badges:
                        </span>
                        {[
                          { key: 'schoolRecord', label: 'SR' },
                          { key: 'freshmanRecord', label: 'FR' },
                          { key: 'top10', label: 'Top 10' },
                          { key: 'pr', label: 'PR' },
                          { key: 'sb', label: 'SB' },
                          { key: 'cc', label: 'CC' },
                          { key: 'prelimDelta', label: 'Prelim Δ' }
                        ].map((bItem) => {
                          const isOn = recapBadgeVisibility[bItem.key];
                          return (
                            <button
                              key={bItem.key}
                              type="button"
                              onClick={() =>
                                setRecapBadgeVisibility((prev) => ({
                                  ...prev,
                                  [bItem.key]: !prev[bItem.key]
                                }))
                              }
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold transition ${
                                isOn
                                  ? 'border-blue-300 bg-blue-50 text-[#002F6C]'
                                  : 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                              }`}
                            >
                              {bItem.label}
                            </button>
                          );
                        })}
                      </div>

                      {sidRecapMode === 'basic' ? (
                        <pre className="mt-2.5 min-h-[280px] flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                          {sidRecapText}
                        </pre>
                      ) : (
                        <div className="mt-2.5 flex min-h-[280px] flex-1 flex-col overflow-hidden">
                          <div className="mb-2 grid shrink-0 grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={womenTeamScore}
                              onChange={(e) => setWomenTeamScore(e.target.value)}
                              placeholder="Women's Score (opt: 2nd, 118 pts)"
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-800 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                            />
                            <input
                              type="text"
                              value={menTeamScore}
                              onChange={(e) => setMenTeamScore(e.target.value)}
                              placeholder="Men's Score (opt: 3rd, 96 pts)"
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-800 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                            />
                          </div>

                          <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-1">
                            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-bold">
                              <button
                                type="button"
                                onClick={() => setSidEnhancedView('preview')}
                                className={`rounded px-2 py-0.5 ${
                                  sidEnhancedView === 'preview'
                                    ? 'bg-white text-[#002F6C] shadow-2xs'
                                    : 'text-slate-500'
                                }`}
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => setSidEnhancedView('html')}
                                className={`rounded px-2 py-0.5 ${
                                  sidEnhancedView === 'html'
                                    ? 'bg-white text-[#002F6C] shadow-2xs'
                                    : 'text-slate-500'
                                }`}
                              >
                                Raw HTML
                              </button>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-extrabold">
                              {enhancedSidPackage.hasWomen && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (navigator.clipboard && navigator.clipboard.writeText) {
                                      navigator.clipboard
                                        .writeText(enhancedSidPackage.womensHtml)
                                        .catch(() => {});
                                    }
                                    setCopiedSidRecap(true);
                                    setTimeout(() => setCopiedSidRecap(false), 2000);
                                  }}
                                  className="text-[#002F6C] hover:text-[#E87722] hover:underline"
                                >
                                  Copy Women&apos;s HTML
                                </button>
                              )}
                              {enhancedSidPackage.hasMen && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (navigator.clipboard && navigator.clipboard.writeText) {
                                      navigator.clipboard
                                        .writeText(enhancedSidPackage.mensHtml)
                                        .catch(() => {});
                                    }
                                    setCopiedSidRecap(true);
                                    setTimeout(() => setCopiedSidRecap(false), 2000);
                                  }}
                                  className="text-[#002F6C] hover:text-[#E87722] hover:underline"
                                >
                                  Copy Men&apos;s HTML
                                </button>
                              )}
                            </div>
                          </div>

                          {sidEnhancedView === 'preview' ? (
                            <div className="flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
                              <div
                                dangerouslySetInnerHTML={{
                                  __html: enhancedSidPackage.fullHtml
                                }}
                              />
                            </div>
                          ) : (
                            <pre className="flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                              {enhancedSidPackage.fullHtml}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* ATHLETE CAREER DOSSIER MODAL                                        */}
      {/* =================================================================== */}
      {selectedAthlete && modalDossier && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedAthlete(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-4 border-[#E87722] bg-[#002F6C] px-6 py-4 text-white">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-extrabold tracking-tight text-white">
                    {selectedAthlete.name}
                  </h2>
                  {selectedAthlete.isActive && (
                    <span className="rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-blue-100">
                  Gettysburg Bullets • {selectedAthlete.gender === 'M' ? "Men's" : "Women's"} Track &amp;
                  Field / XC • {modalDossier.marks.length} Recorded Marks
                </p>
              </div>
              <button
                onClick={() => setSelectedAthlete(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" /> Close
              </button>
            </div>

            <div className="max-h-[calc(90vh-80px)] space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#002F6C]">
                  Career Personal Bests ({modalDossier.careerPRs.length} Events)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {modalDossier.careerPRs.map((pr) => (
                    <div
                      key={`${pr.eventId}-${pr.markDisplay}`}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-600">
                          {pr.seasonType === 'INDOOR' ? 'IN' : pr.seasonType === 'XC' ? 'XC' : 'OUT'} •{' '}
                          {pr.eventName}
                        </span>
                        {pr.isWindAided && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            +{pr.wind}w
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-lg font-black text-[#002F6C]">
                          {pr.markDisplay}
                        </span>
                        {pr.secondaryDisplay && (
                          <span className="text-xs text-slate-500">({pr.secondaryDisplay})</span>
                        )}
                      </div>
                      <div className="mt-1 truncate text-[11px] text-slate-500">
                        {pr.meetName} • {pr.meetDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Complete Competition Log
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Season</th>
                        <th className="px-3 py-2">Event</th>
                        <th className="px-3 py-2">Round</th>
                        <th className="px-3 py-2">Mark</th>
                        <th className="px-3 py-2">Meet</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Place</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modalDossier.marks.map((m, idx) => (
                        <tr key={`${m.id || idx}`} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-semibold text-slate-600">{m.seasonType}</td>
                          <td className="px-3 py-2 font-bold text-slate-900">
                            {m.eventName}
                            {(m.multiParent || m.isMultiSubEvent) && (
                              <span className="ml-1.5 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                                {m.multiParent ||
                                  m.parentMultiEvent?.replace(/^(?:IN|OUT)_/, '') ||
                                  'MULTI'}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {m.round ? (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  m.round === 'Prelims'
                                    ? 'bg-amber-100 text-amber-900'
                                    : m.round === 'Semifinals'
                                    ? 'bg-sky-100 text-sky-900'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {m.round}
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono font-extrabold text-[#002F6C]">
                            {m.markDisplay}{' '}
                            {m.secondaryDisplay && (
                              <span className="font-sans font-normal text-slate-500">
                                ({m.secondaryDisplay})
                              </span>
                            )}
                            {m.wind && (
                              <span className="ml-1 text-[10px] text-slate-400">({m.wind})</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-700">{m.meetName}</td>
                          <td className="px-3 py-2 text-slate-500">{m.meetDate}</td>
                          <td className="px-3 py-2 font-medium text-slate-700">{m.place || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* DELETE CONFIRMATION MODAL                                           */}
      {/* =================================================================== */}
      {pendingDeleteAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setPendingDeleteAction(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rose-200 bg-rose-50 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-600" />
                <h3 className="text-sm font-extrabold text-rose-950">
                  {pendingDeleteAction.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteAction(null)}
                className="rounded-lg p-1 text-rose-700 hover:bg-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              {pendingDeleteAction.badgeText && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-slate-800">
                  {pendingDeleteAction.badgeText}
                </div>
              )}
              <p className="text-xs leading-relaxed text-slate-600">
                {pendingDeleteAction.description}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteAction(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const action = pendingDeleteAction;
                    setPendingDeleteAction(null);
                    if (action?.onConfirm) {
                      await action.onConfirm();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Yes, Delete Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
