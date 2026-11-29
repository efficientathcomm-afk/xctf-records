import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  writeBatch,
  doc,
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
  GitMerge
} from 'lucide-react';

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
const db = getFirestore(app);
const COLLECTION_NAME = 'performances';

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

const EVENTS_CATALOG = [
  // ================= MEN'S INDOOR =================
  { eventId: 'IN_60M', name: '60m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 7.21, ccDisplay: '7.21', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_200M', name: '200m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 23.38, ccDisplay: '23.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_300M', name: '300m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_400M', name: '400m', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 52.38, ccDisplay: '52.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_500M', name: '500m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_600M', name: '600m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_800M', name: '800m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 125.38, ccDisplay: '2:05.38', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_1000M', name: '1000m', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_MILE', name: 'Mile', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 275.22, ccDisplay: '4:35.22', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_3000M', name: '3000m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 543.50, ccDisplay: '9:03.50', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_5000M', name: '5000m', gender: 'M', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 963.00, ccDisplay: '16:03.00', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_60H', name: '60m Hurdles', gender: 'M', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 9.35, ccDisplay: '9.35', ncaaNote: 'Top 20 DIII List' },
  { eventId: 'IN_4X200', name: '4x200m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X400', name: '4x400m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X800', name: '4x800m Relay', gender: 'M', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X1600', name: '4x1600m Relay', gender: 'M', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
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
  { eventId: 'IN_60M', name: '60m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 8.25, ccDisplay: '8.25' },
  { eventId: 'IN_200M', name: '200m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 27.45, ccDisplay: '27.45' },
  { eventId: 'IN_300M', name: '300m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_400M', name: '400m', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 62.80, ccDisplay: '1:02.80' },
  { eventId: 'IN_500M', name: '500m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_600M', name: '600m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_800M', name: '800m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 153.42, ccDisplay: '2:33.42' },
  { eventId: 'IN_1000M', name: '1000m', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'IN_MILE', name: 'Mile', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 340.06, ccDisplay: '5:40.06' },
  { eventId: 'IN_3000M', name: '3000m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 675.06, ccDisplay: '11:15.06' },
  { eventId: 'IN_5000M', name: '5000m', gender: 'W', season: 'INDOOR', category: 'Mid-Distance & Distance', type: 'TRACK', ccStandard: 1185.00, ccDisplay: '19:45.00' },
  { eventId: 'IN_60H', name: '60m Hurdles', gender: 'W', season: 'INDOOR', category: 'Sprints & Hurdles', type: 'TRACK', ccStandard: 10.45, ccDisplay: '10.45' },
  { eventId: 'IN_4X200', name: '4x200m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X400', name: '4x400m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X800', name: '4x800m Relay', gender: 'W', season: 'INDOOR', category: 'Relays', type: 'TRACK', isRelay: true },
  { eventId: 'IN_4X1600', name: '4x1600m Relay', gender: 'W', season: 'INDOOR', category: 'Specialty / Non-Standard', type: 'TRACK', isRelay: true },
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
  { eventId: 'XC_3K', name: '3K', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3.4MI', name: '3.4 Mile', gender: 'M', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_4K', name: '4K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_5K', name: '5K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_6K', name: '6K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_8K', name: '8K', gender: 'M', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_3K', name: '3K', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_3.4MI', name: '3.4 Mile', gender: 'W', season: 'XC', category: 'Specialty / Non-Standard', type: 'TRACK' },
  { eventId: 'XC_4K', name: '4K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_5K', name: '5K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' },
  { eventId: 'XC_6K', name: '6K', gender: 'W', season: 'XC', category: 'Mid-Distance & Distance', type: 'TRACK' }
];

// Built-in preview seed when Firestore is empty or sandboxed
const FALLBACK_SAMPLE = [
  { id: 'S1', athleteId: 'HIST_ARIF_HUSAIN', name: 'Arif Husain', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '1993 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.64', sortValue: 10.64, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 1, 1993', place: '1st' },
  { id: 'S2', athleteId: 'HIST_DON_ARDINGER', name: 'Don Ardinger', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '1965 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.74', sortValue: 10.74, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'MAC Championships', meetDate: 'May 15, 1965', place: '1st' },
  { id: 'S3', athleteId: 'TFRRS_6951201', name: 'Ryan Dwyer', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '2019 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.98', sortValue: 10.98, wind: '+1.4', isWindAided: false, isMultiSubEvent: false, meetName: 'Paul Kaiser Classic', meetDate: 'Apr 27, 2019', place: '2nd' },
  { id: 'S4', athleteId: 'TFRRS_7482190', name: 'Kyle Northrup', gender: 'M', classYear: 'JR-3', isActive: false, seasonType: 'OUTDOOR', seasonLabel: '2022 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.98', sortValue: 10.98, wind: '+0.9', isWindAided: false, isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 7, 2022', place: '3rd' },
  { id: 'S5', athleteId: 'TFRRS_8110422', name: 'Andres Nunez-Castaneda', gender: 'M', classYear: 'FR-1', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '11.02', sortValue: 11.02, wind: '+1.8', isWindAided: false, isMultiSubEvent: false, meetName: 'Mason-Dixon Invitational', meetDate: 'Apr 18, 2026', place: '1st' },
  { id: 'S6', athleteId: 'TFRRS_8110422', name: 'Andres Nunez-Castaneda', gender: 'M', classYear: 'FR-1', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '10.95', sortValue: 10.95, wind: '+2.6', isWindAided: true, isMultiSubEvent: false, meetName: 'Coach P Invite', meetDate: 'Apr 17, 2026', place: '2nd' },
  { id: 'S7', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '11.58', sortValue: 11.58, wind: '+0.1', isWindAided: false, isMultiSubEvent: false, meetName: 'Paul Kaiser Classic', meetDate: 'Apr 25, 2026', place: '4th' },
  { id: 'S8', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m (Multi)', markDisplay: '11.74', sortValue: 11.74, wind: '+1.0', isWindAided: false, isMultiSubEvent: true, parentMultiEvent: 'OUT_DEC', meetName: 'SU Outdoor River Hawk Multi', meetDate: 'Apr 10-11, 2026', place: '6th' },
  { id: 'S9', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_DEC', eventName: 'Decathlon', markDisplay: '4440', secondaryDisplay: '4440 pts', sortValue: 4440, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'SU Outdoor River Hawk Multi', meetDate: 'Apr 10-11, 2026', place: '3rd' },
  { id: 'S10', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_300M', eventName: '300m', markDisplay: '37.42', sortValue: 37.42, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Diplomat Open', meetDate: 'Dec 6, 2025', place: '5th' },
  { id: 'S11', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_600M', eventName: '600m', markDisplay: '1:26.15', sortValue: 86.15, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Bison Opener', meetDate: 'Dec 5, 2025', place: '4th' },
  { id: 'S12', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_1000M', eventName: '1000m (Multi)', markDisplay: '3:33.13', sortValue: 213.13, wind: '', isWindAided: false, isMultiSubEvent: true, parentMultiEvent: 'IN_HEP', meetName: 'Centennial Conference Indoor Championships', meetDate: 'Feb 28, 2026', place: '7th' },
  { id: 'S13', athleteId: 'TFRRS_RELAY_1', name: 'Gettysburg Distance Relay', gender: 'M', classYear: '', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_4X1600', eventName: '4x1600m Relay', markDisplay: '18:12.40', sortValue: 1092.4, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Penn State National Open', meetDate: 'Jan 31, 2026', place: '3rd' },
  { id: 'S14', athleteId: 'TFRRS_8291044', name: 'Lillian Boudreau', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '12.48', sortValue: 12.48, wind: '+1.1', isWindAided: false, isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 2, 2026', place: '2nd' },
  { id: 'S15', athleteId: 'TFRRS_8301922', name: 'Caryn Rippey', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'XC', seasonLabel: '2025 Cross Country', eventId: 'XC_6K', eventName: '6K', markDisplay: '22:14.20', sortValue: 1334.2, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'NCAA Mid-Atlantic Regional', meetDate: 'Nov 15, 2025', place: '18th' },
  { id: 'S16', athleteId: 'TFRRS_7912088', name: 'Michael Miller', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'XC', seasonLabel: '2024 Cross Country', eventId: 'XC_8K', eventName: '8K', markDisplay: '25:48.10', sortValue: 1548.1, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Paul Short Run', meetDate: 'Oct 5, 2024', place: '42nd' }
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
  const str = String(rawMark || '').trim();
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

// Parse 21-column TSV copied directly from Google Sheets Master_Performances
function parseMasterTsv(rawTsv) {
  const lines = String(rawTsv || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);

  const parsed = [];
  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 12) continue;
    if (i === 0 && /^(?:dedupkey|id)$/i.test(cols[0].trim())) continue;

    const dedupKey = cols[0].trim();
    const athleteId = cols[1].trim();
    const name = cols[2].trim();
    const classYear = cols[3].trim();
    const gender = cols[4].trim().toUpperCase() === 'W' ? 'W' : 'M';
    const seasonType = cols[5].trim().toUpperCase();
    const seasonLabel = cols[6].trim();
    const eventId = cols[7].trim();
    const eventName = cols[8].trim();
    const markDisplay = cols[9].trim();
    const secondaryDisplay = cols[10].trim();
    const sortValue = Number(cols[11]);
    const wind = (cols[12] || '').trim();
    const isWindAided =
      String(cols[13] || '').toUpperCase() === 'TRUE' ||
      (wind !== '' && parseFloat(wind) > 2.0);
    const isMultiSubEvent = String(cols[14] || '').toUpperCase() === 'TRUE';
    const parentMultiEvent = (cols[15] || '').trim();
    const multiPoints = (cols[16] || '').trim();
    const meetName = (cols[17] || '').trim();
    const meetDate = (cols[18] || '').trim();
    const place = (cols[19] || '').trim();
    const sourceUrl = (cols[20] || '').trim();

    if (!markDisplay || !Number.isFinite(sortValue) || sortValue <= 0) continue;
    const safeDocId = dedupKey.replace(/[\/\\#?[\]]/g, '_');

    parsed.push({
      id: safeDocId,
      athleteId,
      name,
      classYear,
      gender,
      seasonType,
      seasonLabel,
      eventId,
      eventName,
      markDisplay,
      secondaryDisplay,
      sortValue,
      wind,
      isWindAided,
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

// Universal Smart-Paste parser for raw scoreboard / TFRRS / Flash Results / DirectAthletics text
const SMART_EVENT_PATTERNS = [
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
  { re: /\b5000\s*m(?:eter)?s?\b|\b5k\b/i, code: '5000M', name: '5000m', type: 'TRACK' },
  { re: /\b6000\s*m(?:eter)?s?\b|\b6k\b/i, code: '6K', name: '6K', type: 'TRACK' },
  { re: /\b8000\s*m(?:eter)?s?\b|\b8k\b/i, code: '8K', name: '8K', type: 'TRACK' },
  { re: /\b10000\s*m(?:eter)?s?\b|\b10k\b/i, code: '10000M', name: '10000m', type: 'TRACK' },
  { re: /4\s*x\s*100/i, code: '4X100', name: '4x100m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*200/i, code: '4X200', name: '4x200m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*400/i, code: '4X400', name: '4x400m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*800/i, code: '4X800', name: '4x800m Relay', type: 'TRACK', isRelay: true },
  { re: /4\s*x\s*1600/i, code: '4X1600', name: '4x1600m Relay', type: 'TRACK', isRelay: true },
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
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let currentGender = 'M';
  let currentEvent = null;
  let currentRound = 'Finals';
  const results = [];

  lines.forEach((line, idx) => {
    // Detect event header lines (e.g., "Men's 100m Finals", "Women High Jump", "100 Meters")
    const evMatch = SMART_EVENT_PATTERNS.find((p) => p.re.test(line));
    const looksLikeHeader =
      evMatch &&
      !/\bgettysburg\b/i.test(line) &&
      (line.length < 55 || /\b(?:men|women|prelim|final|event)\b/i.test(line));

    if (looksLikeHeader) {
      currentEvent = evMatch;
      if (/\b(?:women|female)\b/i.test(line)) currentGender = 'W';
      else if (/\b(?:men|male)\b/i.test(line)) currentGender = 'M';
      currentRound = /prelim|trial/i.test(line) && !/final/i.test(line) ? 'Prelims' : 'Finals';
      return;
    }

    if (!currentEvent) return;

    // Parse result rows (either tab-delimited or space-delimited scoreboard lines)
    // Examples:
    // "1  Orlando, Stefano   JR   Gettysburg   11.58   +0.1"
    // "4  Stefano Orlando   Gettysburg   11.58"
    const cols = line.includes('\t') ? line.split('\t').map((c) => c.trim()) : null;
    let place = '';
    let athleteName = '';
    let classYear = '';
    let rawMark = '';
    let wind = '';

    if (cols && cols.length >= 3) {
      const hasTeamCol = cols.some((c) => /gettysburg/i.test(c));
      if (!hasTeamCol && cols.length >= 4) return; // Skip non-Gettysburg rows if team column exists
      place = /^\d+/.test(cols[0]) ? cols[0] : '';
      const nameCandidate = cols.find(
        (c, ci) =>
          ci <= 2 &&
          /[a-zA-Z]{2,}/.test(c) &&
          !/gettysburg/i.test(c) &&
          !/^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(c)
      );
      athleteName = nameCandidate || '';
      const yrCol = cols.find((c) => /^(?:FR|SO|JR|SR)(?:-\d)?$/i.test(c));
      classYear = yrCol || '';
      const markCol = cols.find(
        (c) =>
          c !== place &&
          c !== athleteName &&
          !/gettysburg/i.test(c) &&
          parseMarkValue(c, currentEvent.type) !== null
      );
      rawMark = markCol || '';
      const windCol = cols.find((c) => /^[+-]?\d\.\d$/.test(c) && c !== rawMark);
      wind = windCol || '';
    } else {
      // Space-separated scoreboard line
      if (/team/i.test(line) && !/gettysburg/i.test(line) && /\b(?:dickinson|f&m|johns hopkins|ursinus|muhlenberg|swarthmore|haverford|mcdaniel|bryn mawr)\b/i.test(line)) {
        return;
      }
      const placeMatch = line.match(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i);
      if (placeMatch) place = placeMatch[1];

      const windMatch = line.match(/\(([+-]?\d\.\d)\)|\s([+-]\d\.\d)\s*$/);
      if (windMatch) wind = windMatch[1] || windMatch[2] || '';

      const cleaned = line
        .replace(/^(\d{1,3})(?:st|nd|rd|th|\.)?\s+/i, '')
        .replace(/\bGettysburg(?:\s+College)?\b/i, ' ')
        .replace(/\([+-]?\d\.\d\)/g, ' ')
        .replace(/\s[+-]\d\.\d\s*$/g, ' ')
        .trim();

      const yrMatch = cleaned.match(/\b((?:FR|SO|JR|SR)(?:-\d)?)\b/i);
      if (yrMatch) classYear = yrMatch[1].toUpperCase();

      const markTokenMatch = cleaned.match(/(\d{1,2}:\d{2}\.\d{1,2}|\d{1,3}\.\d{2}m?|\d{1,2}['\-]\d{1,2}(?:\.\d+)?"?|\b\d{4,5}\b)/);
      if (!markTokenMatch) return;
      rawMark = markTokenMatch[1];

      athleteName = cleaned
        .replace(rawMark, ' ')
        .replace(/\b(?:FR|SO|JR|SR)(?:-\d)?\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    // Convert "Last, First" -> "First Last"
    if (athleteName.includes(',')) {
      const [last, first] = athleteName.split(',').map((s) => s.trim());
      if (first && last) athleteName = `${first} ${last}`;
    }

    const parsedMark = parseMarkValue(rawMark, currentEvent.type);
    if (!parsedMark) return;

    const finalName = currentEvent.isRelay
      ? athleteName || 'Gettysburg Relay'
      : athleteName;
    if (!finalName) return;

    const matchedRoster = rosterMap?.get(normalizeNameKey(finalName));
    const prefix = seasonType === 'XC' ? 'XC' : seasonType === 'INDOOR' ? 'IN' : 'OUT';
    const eventId = seasonType === 'XC' && /^XC_/.test(currentEvent.code)
      ? currentEvent.code
      : `${prefix}_${currentEvent.code}`;

    const isWindAided = wind !== '' && parseFloat(wind) > 2.0;
    const athleteId = matchedRoster?.athleteId || `STAGE_${normalizeNameKey(finalName).replace(/\s+/g, '_')}`;

    results.push({
      id: `${athleteId}|${meetDate}|${eventId}|${parsedMark.markDisplay}|${idx}`.replace(/[\/\\#?[\]]/g, '_'),
      athleteId,
      name: matchedRoster?.name || finalName,
      classYear: classYear || matchedRoster?.classYear || '',
      gender: currentGender,
      seasonType,
      seasonLabel: `2026 ${seasonType === 'INDOOR' ? 'Indoor' : seasonType === 'XC' ? 'Cross Country' : 'Outdoor'}`,
      eventId,
      eventName: currentEvent.name,
      eventType: currentEvent.type,
      markDisplay: parsedMark.markDisplay,
      secondaryDisplay: parsedMark.secondaryDisplay,
      sortValue: parsedMark.sortValue,
      wind,
      isWindAided,
      roundLabel: currentRound,
      isMultiSubEvent: false,
      parentMultiEvent: '',
      meetName,
      meetDate,
      place,
      isActive: true
    });
  });

  return results;
}

// Evaluate live or staged marks against historical database for SR / FR / Top-10 / PR / SB / CC badges
function evaluateMarksAgainstHistory(incomingMarks, historicalPerformances) {
  return incomingMarks.map((m) => {
    const meta = EVENTS_CATALOG.find((ev) => ev.gender === m.gender && ev.eventId === m.eventId);
    const isDesc = meta?.type === 'FIELD' || meta?.type === 'MULTI' || m.eventType === 'FIELD' || m.eventType === 'MULTI';
    const isBetter = (a, b) => (isDesc ? a > b : a < b);

    const officialEventMarks = historicalPerformances.filter(
      (p) =>
        p.gender === m.gender &&
        p.eventId === m.eventId &&
        !p.isWindAided &&
        Number.isFinite(Number(p.sortValue)) &&
        Number(p.sortValue) > 0
    );

    const bestByAthlete = new Map();
    officialEventMarks.forEach((p) => {
      const key = p.athleteId || p.name;
      const prev = bestByAthlete.get(key);
      if (!prev || isBetter(p.sortValue, prev.sortValue)) {
        bestByAthlete.set(key, p);
      }
    });

    const topPerformers = Array.from(bestByAthlete.values()).sort((a, b) =>
      isDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue
    );

    let allTimeRank = null;
    let isSchoolRecord = false;
    let isFreshmanRecord = false;

    if (!m.isWindAided) {
      const betterCount = topPerformers.filter(
        (p) => (p.athleteId || p.name) !== (m.athleteId || m.name) && isBetter(p.sortValue, m.sortValue)
      ).length;
      if (betterCount < 10) allTimeRank = betterCount + 1;
      if (allTimeRank === 1) isSchoolRecord = true;

      if (/^FR/i.test(String(m.classYear || ''))) {
        const bestFr = officialEventMarks
          .filter((p) => /^FR/i.test(String(p.classYear || '')))
          .reduce((best, p) => (!best || isBetter(p.sortValue, best.sortValue) ? p : best), null);
        if (!bestFr || isBetter(m.sortValue, bestFr.sortValue)) {
          isFreshmanRecord = true;
        }
      }
    }

    const athleteMarks = historicalPerformances.filter(
      (p) =>
        (p.athleteId === m.athleteId || normalizeNameKey(p.name) === normalizeNameKey(m.name)) &&
        p.eventId === m.eventId
    );
    const careerBest = athleteMarks.reduce(
      (best, p) => (!best || isBetter(p.sortValue, best.sortValue) ? p : best),
      null
    );
    const seasonBest = athleteMarks
      .filter((p) => String(p.seasonLabel || p.meetDate || '').includes('2026'))
      .reduce((best, p) => (!best || isBetter(p.sortValue, best.sortValue) ? p : best), null);

    const isCareerPR = Boolean(careerBest && isBetter(m.sortValue, careerBest.sortValue));
    const isSeasonBest = !isCareerPR && Boolean(seasonBest && isBetter(m.sortValue, seasonBest.sortValue));

    let meetsCC = false;
    if (meta?.ccStandard && !m.isWindAided) {
      meetsCC = isDesc ? m.sortValue >= meta.ccStandard : m.sortValue <= meta.ccStandard;
    }

    return {
      ...m,
      isSchoolRecord,
      isFreshmanRecord,
      allTimeRank,
      isCareerPR,
      isSeasonBest,
      meetsCC,
      previousBest: careerBest ? careerBest.markDisplay : null
    };
  });
}

function computeRecordBook({
  performances,
  eventMeta,
  scope = 'PERFORMERS',
  windLegalOnly = false,
  currentSeasonOnly = false,
  currentYear = '2026',
  limit = 10
}) {
  if (!eventMeta) return { rows: [], schoolRecord: null, freshmanRecord: null, ccQualifiersCount: 0 };

  const isDesc = eventMeta.type === 'FIELD' || eventMeta.type === 'MULTI';

  const pool = performances
    .filter((p) => {
      if (p.gender !== eventMeta.gender || p.eventId !== eventMeta.eventId) return false;
      if (windLegalOnly && p.isWindAided) return false;
      if (currentSeasonOnly && !String(p.seasonLabel || p.meetDate || '').includes(currentYear)) return false;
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
  if (scope === 'PERFORMERS' && !eventMeta.isRelay) {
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

  const sliced = rankedSource.slice(0, limit);
  const rows = sliced.map((row) => {
    const firstSameIdx = sliced.findIndex((r) => r.sortValue === row.sortValue);
    const hasTie = sliced.filter((r) => r.sortValue === row.sortValue).length > 1;
    const rankNum = firstSameIdx + 1;

    let meetsCC = false;
    let ccDeltaLabel = null;
    if (eventMeta.ccStandard) {
      const diff = Number((row.sortValue - eventMeta.ccStandard).toFixed(2));
      meetsCC = isDesc ? row.sortValue >= eventMeta.ccStandard : row.sortValue <= eventMeta.ccStandard;
      ccDeltaLabel = isDesc
        ? `${diff >= 0 ? '+' : ''}${diff.toFixed(2)}m`
        : `${diff <= 0 ? '' : '+'}${diff.toFixed(2)}s`;
    }

    return {
      ...row,
      rankNum,
      rankLabel: hasTie ? `${rankNum}T` : String(rankNum),
      isTie: hasTie,
      isCurrentSeason: String(row.seasonLabel || row.meetDate || '').includes(currentYear),
      meetsCC,
      ccDeltaLabel
    };
  });

  const ccQualifiersCount = eventMeta.ccStandard
    ? rankedSource.filter((r) => (isDesc ? r.sortValue >= eventMeta.ccStandard : r.sortValue <= eventMeta.ccStandard))
        .length
    : 0;

  return { rows, schoolRecord, freshmanRecord, ccQualifiersCount };
}

// ============================================================================
// 3. MAIN COMMAND CENTER COMPONENT (3-PILLAR SWIMMING UX)
// ============================================================================
export default function App() {
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFallbackMode, setIsFallbackMode] = useState(false);

  // Navigation Section ('home' | 'history' | 'records' | 'inmeet' | 'postmeet')
  const [activeSection, setActiveSection] = useState('home');

  // Section 1 • Master Data Sub-Tab & Filters
  const [historyTab, setHistoryTab] = useState('import'); // 'import' | 'roster' | 'competitions' | 'events' | 'db'
  const [sheetsPasteText, setSheetsPasteText] = useState('');
  const [syncingSheets, setSyncingSheets] = useState(false);
  const [sheetsSyncProgress, setSheetsSyncProgress] = useState('');
  const [aliasOverrides, setAliasOverrides] = useState({}); // { rowId: targetAthleteId }
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterGenderFilter, setRosterGenderFilter] = useState('ALL');
  const [rosterActiveOnly, setRosterActiveOnly] = useState(false);
  const [compSearch, setCompSearch] = useState('');
  const [compSeasonFilter, setCompSeasonFilter] = useState('ALL');
  const [eventsTabSeason, setEventsTabSeason] = useState('INDOOR');
  const [eventsTabGender, setEventsTabGender] = useState('M');
  const [dbSearch, setDbSearch] = useState('');
  const [dbSeasonFilter, setDbSeasonFilter] = useState('ALL');
  const [dbPage, setDbPage] = useState(1);

  // Pillar 2: Record Book Filters
  const [gender, setGender] = useState('M');
  const [season, setSeason] = useState('OUTDOOR');
  const [category, setCategory] = useState('ALL');
  const [eventId, setEventId] = useState('OUT_100M');
  const [scope, setScope] = useState('PERFORMERS');
  const [windLegalOnly, setWindLegalOnly] = useState(false);
  const [currentSeasonOnly, setCurrentSeasonOnly] = useState(false);
  const [topLimit, setTopLimit] = useState(10);

  // Pillar 2: In-Meet Tools & AthleticLIVE State
  const [athleticLiveUrl, setAthleticLiveUrl] = useState('https://lexicontiming.com/meets/67372');
  const [fetchingLive, setFetchingLive] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveSmartPaste, setLiveSmartPaste] = useState('');
  const [liveSeasonType, setLiveSeasonType] = useState('OUTDOOR');
  const [liveMeetTitle, setLiveMeetTitle] = useState('Live Meet Overlay');
  const [liveRawMarks, setLiveRawMarks] = useState([]);
  const [deckSearchQuery, setDeckSearchQuery] = useState('');

  // Pillar 3: Post-Meet Import, Commit & SID Recap State
  const [postMeetName, setPostMeetName] = useState('Centennial Conference Outdoor Championships');
  const [postMeetDate, setPostMeetDate] = useState('May 2, 2026');
  const [postMeetSeason, setPostMeetSeason] = useState('OUTDOOR');
  const [postMeetPaste, setPostMeetPaste] = useState('');
  const [stagedPostMarks, setStagedPostMarks] = useState([]);
  const [committingPost, setCommittingPost] = useState(false);
  const [postCommitMessage, setPostCommitMessage] = useState('');
  const [copiedRecap, setCopiedRecap] = useState(false);

  // Global Athlete Search & Dossier Modal
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAthlete, setSelectedAthlete] = useState(null);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Load performances from Firestore (xctf-records)
  async function fetchFromFirebase() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, COLLECTION_NAME));
      const loaded = [];
      snap.forEach((d) => loaded.push({ id: d.id, ...d.data() }));

      if (loaded.length > 0) {
        setPerformances(loaded);
        setIsFallbackMode(false);
      } else {
        setPerformances(FALLBACK_SAMPLE);
        setIsFallbackMode(true);
      }
    } catch (_) {
      setPerformances(FALLBACK_SAMPLE);
      setIsFallbackMode(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFromFirebase();
  }, []);

  // Roster Lookup Map (by normalized name)
  const rosterByName = useMemo(() => {
    const map = new Map();
    performances.forEach((p) => {
      if (!p.name || p.isRelay) return;
      const key = normalizeNameKey(p.name);
      const prev = map.get(key);
      if (!prev || p.isActive) {
        map.set(key, {
          athleteId: p.athleteId,
          name: p.name,
          gender: p.gender,
          classYear: p.classYear,
          isActive: Boolean(p.isActive)
        });
      }
    });
    return map;
  }, [performances]);

  const activeRosterCount = useMemo(() => {
    let count = 0;
    rosterByName.forEach((a) => {
      if (a.isActive) count += 1;
    });
    return count;
  }, [rosterByName]);

  // ============================================================================
  // SECTION 1 COMPUTATIONS: MASTER ROSTER, COMPETITIONS, EVENTS, COMMITTED DB
  // ============================================================================
  const masterRosterList = useMemo(() => {
    const byId = new Map();
    performances.forEach((p) => {
      if (!p.name) return;
      const key = p.athleteId || normalizeNameKey(p.name);
      const existing = byId.get(key);
      if (!existing) {
        byId.set(key, {
          athleteId: p.athleteId || key,
          name: p.name,
          gender: p.gender || 'M',
          classYear: p.classYear || '',
          isActive: Boolean(p.isActive),
          events: new Set([p.eventId]),
          seasons: new Set([p.seasonType]),
          markCount: 1
        });
      } else {
        existing.markCount += 1;
        existing.events.add(p.eventId);
        existing.seasons.add(p.seasonType);
        if (p.isActive) existing.isActive = true;
        if (p.classYear && (!existing.classYear || p.isActive)) {
          existing.classYear = p.classYear;
        }
      }
    });
    return Array.from(byId.values())
      .map((a) => ({
        ...a,
        eventCount: a.events.size,
        seasonList: Array.from(a.seasons).join(' / ')
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [performances]);

  const filteredMasterRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return masterRosterList.filter((a) => {
      if (rosterGenderFilter !== 'ALL' && a.gender !== rosterGenderFilter) return false;
      if (rosterActiveOnly && !a.isActive) return false;
      if (q && !a.name.toLowerCase().includes(q) && !String(a.athleteId).toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [masterRosterList, rosterSearch, rosterGenderFilter, rosterActiveOnly]);

  const masterCompetitionsList = useMemo(() => {
    const byMeet = new Map();
    performances.forEach((p) => {
      const mName = String(p.meetName || 'Unknown Meet').trim();
      const mDate = String(p.meetDate || '').trim();
      const sType = String(p.seasonType || 'OUTDOOR').trim();
      const key = `${mName}|${mDate}|${sType}`;
      const existing = byMeet.get(key);
      if (!existing) {
        byMeet.set(key, {
          key,
          meetName: mName,
          meetDate: mDate,
          seasonType: sType,
          athletes: new Set([p.athleteId || p.name]),
          events: new Set([p.eventId]),
          markCount: 1
        });
      } else {
        existing.markCount += 1;
        existing.athletes.add(p.athleteId || p.name);
        existing.events.add(p.eventId);
      }
    });
    return Array.from(byMeet.values())
      .map((m) => ({
        ...m,
        athleteCount: m.athletes.size,
        eventCount: m.events.size
      }))
      .sort((a, b) => b.markCount - a.markCount);
  }, [performances]);

  const filteredCompetitions = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    return masterCompetitionsList.filter((m) => {
      if (compSeasonFilter !== 'ALL' && m.seasonType !== compSeasonFilter) return false;
      if (q && !m.meetName.toLowerCase().includes(q) && !m.meetDate.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [masterCompetitionsList, compSearch, compSeasonFilter]);

  const filteredCommittedDb = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    return performances.filter((p) => {
      if (dbSeasonFilter !== 'ALL' && p.seasonType !== dbSeasonFilter) return false;
      if (
        q &&
        !String(p.name || '').toLowerCase().includes(q) &&
        !String(p.eventName || '').toLowerCase().includes(q) &&
        !String(p.meetName || '').toLowerCase().includes(q) &&
        !String(p.markDisplay || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [performances, dbSearch, dbSeasonFilter]);

  // Parsed & Reconciled preview rows for Import & Reconcile tab
  const parsedSheetsRows = useMemo(() => {
    const raw = parseMasterTsv(sheetsPasteText);
    return raw.map((row) => {
      const overrideId = aliasOverrides[row.id];
      const matchedRoster = rosterByName.get(normalizeNameKey(row.name));
      const resolvedAthleteId = overrideId || row.athleteId || matchedRoster?.athleteId || '';
      const isReconciled = Boolean(overrideId || matchedRoster);
      return {
        ...row,
        resolvedAthleteId,
        matchedName: matchedRoster?.name || row.name,
        isReconciled
      };
    });
  }, [sheetsPasteText, aliasOverrides, rosterByName]);

  async function handleSyncSheetsToFirebase() {
    if (parsedSheetsRows.length === 0) {
      setSheetsSyncProgress('No valid 21-column rows detected. Copy directly from Master_Performances.');
      return;
    }
    setSyncingSheets(true);
    const BATCH_SIZE = 450;
    const totalBatches = Math.ceil(parsedSheetsRows.length / BATCH_SIZE);
    try {
      for (let b = 0; b < totalBatches; b++) {
        const chunk = parsedSheetsRows.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
        setSheetsSyncProgress(
          `Uploading batch ${b + 1} of ${totalBatches} (${Math.min(
            (b + 1) * BATCH_SIZE,
            parsedSheetsRows.length
          ).toLocaleString()} / ${parsedSheetsRows.length.toLocaleString()} rows)...`
        );
        const batch = writeBatch(db);
        chunk.forEach((rec) => {
          const { id, resolvedAthleteId, matchedName, isReconciled, ...fields } = rec;
          batch.set(
            doc(db, COLLECTION_NAME, id),
            {
              ...fields,
              athleteId: resolvedAthleteId || fields.athleteId,
              name: matchedName || fields.name
            },
            { merge: true }
          );
        });
        await batch.commit();
      }
      setSheetsSyncProgress(`✓ Synced ${parsedSheetsRows.length.toLocaleString()} reconciled marks to Firestore!`);
      setSheetsPasteText('');
      setAliasOverrides({});
      await fetchFromFirebase();
    } catch (err) {
      setSheetsSyncProgress(`Upload Error: ${err.message}`);
    } finally {
      setSyncingSheets(false);
    }
  }

  async function handleDeleteCommittedRow(rowId) {
    if (!rowId || isFallbackMode) return;
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, rowId));
      setPerformances((prev) => prev.filter((p) => p.id !== rowId));
    } catch (_) {}
  }

  // ============================================================================
  // PILLAR 2 COMPUTATIONS (RECORD BOOK)
  // ============================================================================
  // PILLAR 1 COMPUTATIONS (RECORD BOOK)
  // ============================================================================
  const filteredEvents = useMemo(() => {
    return EVENTS_CATALOG.filter((ev) => {
      if (ev.gender !== gender || ev.season !== season) return false;
      if (category !== 'ALL' && ev.category !== category) return false;
      return true;
    });
  }, [gender, season, category]);

  useEffect(() => {
    if (!filteredEvents.some((ev) => ev.eventId === eventId) && filteredEvents.length > 0) {
      setEventId(filteredEvents[0].eventId);
    }
  }, [filteredEvents, eventId]);

  const activeEventMeta = useMemo(
    () => EVENTS_CATALOG.find((ev) => ev.gender === gender && ev.eventId === eventId) || filteredEvents[0],
    [gender, eventId, filteredEvents]
  );

  const markCountByEventId = useMemo(() => {
    const counts = new Map();
    performances.forEach((p) => {
      if (p.gender === gender) {
        counts.set(p.eventId, (counts.get(p.eventId) || 0) + 1);
      }
    });
    return counts;
  }, [performances, gender]);

  const { rows, schoolRecord, freshmanRecord, ccQualifiersCount } = useMemo(
    () =>
      computeRecordBook({
        performances,
        eventMeta: activeEventMeta,
        scope,
        windLegalOnly,
        currentSeasonOnly,
        currentYear: '2026',
        limit: topLimit
      }),
    [performances, activeEventMeta, scope, windLegalOnly, currentSeasonOnly, topLimit]
  );

  function handleCopySidearmHtml() {
    const top10 = rows.slice(0, 10);
    const title = `${gender === 'M' ? "Men's" : "Women's"} ${season} ${activeEventMeta?.name || ''} — All-Time Top 10`;
    const htmlRows = top10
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

  // ============================================================================
  // PILLAR 2 COMPUTATIONS (IN-MEET TOOLS & ATHLETICLIVE)
  // ============================================================================
  async function handleFetchAthleticLive() {
    if (!athleticLiveUrl.trim()) return;
    setFetchingLive(true);
    setLiveError('');
    try {
      const res = await fetch(
        `/api/athleticlive?url=${encodeURIComponent(athleticLiveUrl.trim())}&team=Gettysburg`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Proxy error');
      if (!data.teamFound) {
        setLiveError(`Gettysburg was not found on ${data.meetName || 'this meet'}.`);
        setLiveRawMarks([]);
        return;
      }
      setLiveMeetTitle(data.meetName || 'AthleticLIVE Meet');
      setLiveSeasonType(data.isIndoor ? 'INDOOR' : 'OUTDOOR');

      // Normalize entries from AthleticLIVE payload
      const rawEntries = [];
      const payload = data.rawTeamPayload || {};
      if (Array.isArray(payload.results)) {
        payload.results.forEach((r) => rawEntries.push(r));
      } else if (Array.isArray(payload.events)) {
        payload.events.forEach((ev) => {
          (ev.results || ev.entries || []).forEach((r) => rawEntries.push({ ...r, event: ev }));
        });
      }

      const prefix = data.isIndoor ? 'IN' : 'OUT';
      const normalized = [];
      rawEntries.forEach((entry, idx) => {
        const evObj = entry.event || {};
        const rawEvName = String(evObj.name || entry.event_name || '');
        const genderRaw = String(evObj.gender || entry.gender || rawEvName);
        const g = /\b(?:women|female|w)\b/i.test(genderRaw) ? 'W' : 'M';
        const matchedEv = SMART_EVENT_PATTERNS.find((p) => p.re.test(rawEvName));
        if (!matchedEv) return;
        const parsed = parseMarkValue(entry.mark || entry.time || entry.distance || entry.result, matchedEv.type);
        if (!parsed) return;
        const athleteName = matchedEv.isRelay
          ? 'Gettysburg Relay'
          : String(entry.athlete_name || `${entry.first_name || ''} ${entry.last_name || ''}`.trim());
        const matchedAth = rosterByName.get(normalizeNameKey(athleteName));
        const windVal = entry.wind !== undefined && entry.wind !== null ? String(entry.wind) : '';
        const eventId = `${prefix}_${matchedEv.code}`;
        normalized.push({
          id: `LIVE_${data.meetId}_${eventId}_${idx}`,
          athleteId: matchedAth?.athleteId || `LIVE_${normalizeNameKey(athleteName)}`,
          name: matchedAth?.name || athleteName,
          classYear: entry.year || matchedAth?.classYear || '',
          gender: g,
          seasonType: data.isIndoor ? 'INDOOR' : 'OUTDOOR',
          seasonLabel: `2026 ${data.isIndoor ? 'Indoor' : 'Outdoor'}`,
          eventId,
          eventName: matchedEv.name,
          eventType: matchedEv.type,
          markDisplay: parsed.markDisplay,
          secondaryDisplay: parsed.secondaryDisplay,
          sortValue: parsed.sortValue,
          wind: windVal,
          isWindAided: windVal !== '' && parseFloat(windVal) > 2.0,
          roundLabel: /prelim|trial/i.test(String(evObj.round || entry.round || '')) ? 'Prelims' : 'Finals',
          meetName: data.meetName || 'AthleticLIVE Meet',
          meetDate: data.meetDate || '2026',
          place: entry.place ? String(entry.place) : '',
          isActive: true
        });
      });

      setLiveRawMarks(normalized);
      if (normalized.length === 0) {
        setLiveError('Connected to meet, but no completed Gettysburg marks have posted yet.');
      }
    } catch (err) {
      setLiveError(
        `AthleticLIVE proxy unreachable (${err.message}). Use Smart-Paste below for instant live comparison.`
      );
    } finally {
      setFetchingLive(false);
    }
  }

  function handleParseLiveSmartPaste() {
    const parsed = parseSmartMeetText(liveSmartPaste, {
      seasonType: liveSeasonType,
      meetName: liveMeetTitle,
      meetDate: '2026',
      rosterMap: rosterByName
    });
    setLiveRawMarks(parsed);
  }

  const evaluatedLiveMarks = useMemo(
    () => evaluateMarksAgainstHistory(liveRawMarks, performances),
    [liveRawMarks, performances]
  );

  // Deck Broadcaster Lookup (Active Athlete PRs & Top-10 Targets)
  const deckAthleteCard = useMemo(() => {
    const q = deckSearchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    const matched = performances.filter((p) => String(p.name || '').toLowerCase().includes(q));
    if (matched.length === 0) return null;

    const first = matched[0];
    const athMarks = performances.filter(
      (p) => p.athleteId === first.athleteId || p.name === first.name
    );

    const bestByEvent = new Map();
    athMarks.forEach((m) => {
      const meta = EVENTS_CATALOG.find((ev) => ev.gender === m.gender && ev.eventId === m.eventId);
      const isDesc = meta?.type === 'FIELD' || meta?.type === 'MULTI';
      const prev = bestByEvent.get(m.eventId);
      if (!prev || (isDesc ? m.sortValue > prev.sortValue : m.sortValue < prev.sortValue)) {
        bestByEvent.set(m.eventId, { ...m, meta });
      }
    });

    // Compute #10 All-Time target mark for each of the athlete's events
    const eventTargets = Array.from(bestByEvent.values()).map((pr) => {
      const book = computeRecordBook({
        performances,
        eventMeta: pr.meta,
        scope: 'PERFORMERS',
        windLegalOnly: true,
        limit: 10
      });
      const tenthMark = book.rows[9] || book.rows[book.rows.length - 1] || null;
      return {
        ...pr,
        schoolRecord: book.schoolRecord,
        tenthMark
      };
    });

    return {
      name: first.name,
      gender: first.gender,
      classYear: first.classYear,
      isActive: Boolean(first.isActive),
      eventTargets
    };
  }, [deckSearchQuery, performances]);

  // ============================================================================
  // PILLAR 3 COMPUTATIONS (POST-MEET IMPORT, COMMIT & SID RECAP)
  // ============================================================================
  function handleStagePostMeetPaste() {
    const parsed = parseSmartMeetText(postMeetPaste, {
      seasonType: postMeetSeason,
      meetName: postMeetName,
      meetDate: postMeetDate,
      rosterMap: rosterByName
    });
    setStagedPostMarks(evaluateMarksAgainstHistory(parsed, performances));
    setPostCommitMessage('');
  }

  function handlePromoteLiveToPostMeet() {
    if (evaluatedLiveMarks.length === 0) return;
    const updated = evaluatedLiveMarks.map((m) => ({
      ...m,
      meetName: postMeetName || m.meetName,
      meetDate: postMeetDate || m.meetDate
    }));
    setStagedPostMarks(updated);
    setActiveSection('postmeet');
  }

  async function handleCommitPostMeetToFirebase() {
    if (stagedPostMarks.length === 0) return;
    setCommittingPost(true);
    try {
      const batch = writeBatch(db);
      stagedPostMarks.forEach((m) => {
        const {
          id,
          isSchoolRecord,
          isFreshmanRecord,
          allTimeRank,
          isCareerPR,
          isSeasonBest,
          meetsCC,
          previousBest,
          eventType,
          roundLabel,
          ...dbFields
        } = m;
        batch.set(doc(db, COLLECTION_NAME, id), dbFields, { merge: true });
      });
      await batch.commit();
      setPostCommitMessage(
        `✓ Committed ${stagedPostMarks.length} verified performances from "${postMeetName}" to Firestore!`
      );
      await fetchFromFirebase();
    } catch (err) {
      setPostCommitMessage(`Commit Error: ${err.message}`);
    } finally {
      setCommittingPost(false);
    }
  }

  // Auto-generated Gettysburg Athletics SID Recap Notes
  const sidRecapText = useMemo(() => {
    if (stagedPostMarks.length === 0) return '';
    const schoolRecs = stagedPostMarks.filter((m) => m.isSchoolRecord);
    const freshRecs = stagedPostMarks.filter((m) => m.isFreshmanRecord && !m.isSchoolRecord);
    const top10s = stagedPostMarks.filter((m) => m.allTimeRank && m.allTimeRank <= 10);
    const prs = stagedPostMarks.filter((m) => m.isCareerPR);
    const ccQuals = stagedPostMarks.filter((m) => m.meetsCC);
    const winners = stagedPostMarks.filter((m) => /^1(?:st)?$/i.test(String(m.place || '').trim()));

    const lines = [
      `GETTYSBURG TRACK & FIELD — POST-MEET SID RECAP`,
      `Meet: ${postMeetName} (${postMeetDate})`,
      `Total Gettysburg Marks Evaluated: ${stagedPostMarks.length}`,
      ``
    ];

    if (schoolRecs.length > 0) {
      lines.push(`SCHOOL RECORDS (${schoolRecs.length}):`);
      schoolRecs.forEach((m) =>
        lines.push(`• ${m.name} (${m.gender === 'M' ? "Men's" : "Women's"} ${m.eventName}): ${m.markDisplay}`)
      );
      lines.push(``);
    }

    if (freshRecs.length > 0) {
      lines.push(`FRESHMAN RECORDS (${freshRecs.length}):`);
      freshRecs.forEach((m) =>
        lines.push(`• ${m.name} (${m.gender === 'M' ? "Men's" : "Women's"} ${m.eventName}): ${m.markDisplay}`)
      );
      lines.push(``);
    }

    if (top10s.length > 0) {
      lines.push(`ALL-TIME TOP-10 PROGRAM MARKS (${top10s.length}):`);
      top10s.forEach((m) =>
        lines.push(
          `• #${m.allTimeRank} All-Time — ${m.name} (${m.gender === 'M' ? "Men's" : "Women's"} ${m.eventName}): ${m.markDisplay}`
        )
      );
      lines.push(``);
    }

    if (winners.length > 0) {
      lines.push(`EVENT WINNERS (${winners.length}):`);
      winners.forEach((m) =>
        lines.push(`• ${m.name} — ${m.gender === 'M' ? "Men's" : "Women's"} ${m.eventName} (${m.markDisplay})`)
      );
      lines.push(``);
    }

    if (prs.length > 0) {
      lines.push(`CAREER PERSONAL BESTS (${prs.length}):`);
      prs.forEach((m) =>
        lines.push(
          `• ${m.name} — ${m.eventName}: ${m.markDisplay}${m.previousBest ? ` (prev. ${m.previousBest})` : ''}`
        )
      );
      lines.push(``);
    }

    if (ccQuals.length > 0) {
      lines.push(`CENTENNIAL CONFERENCE CHAMPIONSHIP QUALIFIERS (${ccQuals.length}):`);
      ccQuals.forEach((m) =>
        lines.push(`• ${m.name} — ${m.gender === 'M' ? "Men's" : "Women's"} ${m.eventName} (${m.markDisplay})`)
      );
    }

    return lines.join('\n').trim();
  }, [stagedPostMarks, postMeetName, postMeetDate]);

  // Global Athlete Autocomplete
  const athleteSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const byId = new Map();
    performances.forEach((p) => {
      if (String(p.name || '').toLowerCase().includes(q)) {
        const key = p.athleteId || p.name;
        if (!byId.has(key)) {
          byId.set(key, {
            athleteId: p.athleteId,
            name: p.name,
            gender: p.gender,
            classYear: p.classYear,
            isActive: Boolean(p.isActive)
          });
        }
      }
    });
    return Array.from(byId.values()).slice(0, 8);
  }, [searchQuery, performances]);

  // Modal Dossier Data
  const modalDossier = useMemo(() => {
    if (!selectedAthlete) return null;
    const eventMap = new Map();
    EVENTS_CATALOG.forEach((ev) => eventMap.set(`${ev.gender}|${ev.eventId}`, ev));

    const marks = performances.filter(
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
  }, [selectedAthlete, performances]);

  const activeMeetMarksCount = stagedPostMarks.length > 0 ? stagedPostMarks.length : evaluatedLiveMarks.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* =================================================================== */}
      {/* TOP NAVIGATION BAR (SWIMMING COMMAND CENTER ARCHITECTURE)           */}
      {/* =================================================================== */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveSection('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#002F6C] text-xs font-black tracking-tighter text-white shadow-xs">
                GC
              </span>
              <div>
                <div className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                  Gettysburg Track &amp; Field / XC
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  Athletic Communications Command Center
                </div>
              </div>
            </button>

            {/* Compact Pillar Pill Nav */}
            <nav className="ml-2 hidden items-center gap-1 rounded-xl bg-slate-100 p-1 lg:flex">
              {[
                { id: 'home', label: 'Operations Hub', icon: Home },
                { id: 'history', label: 'Master Data', icon: Database },
                { id: 'records', label: 'Record Book', icon: Trophy },
                { id: 'inmeet', label: 'In-Meet & AthleticLIVE', icon: Sparkles },
                { id: 'postmeet', label: 'Post-Meet & SID', icon: Award }
              ].map((nav) => {
                const Icon = nav.icon;
                const active = activeSection === nav.id;
                return (
                  <button
                    key={nav.id}
                    onClick={() => setActiveSection(nav.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-white text-[#002F6C] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#E87722]' : 'text-slate-400'}`} />
                    {nav.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Quick Dossier Search + Master Data Shortcut */}
          <div className="flex items-center gap-2">
            <div className="relative hidden w-56 sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search athlete..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
              />
              {athleteSearchResults.length > 0 && (
                <div className="absolute right-0 z-40 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  {athleteSearchResults.map((a) => (
                    <button
                      key={a.athleteId || a.name}
                      onClick={() => {
                        setSelectedAthlete(a);
                        setSearchQuery('');
                      }}
                      className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-xs last:border-none hover:bg-orange-50"
                    >
                      <span className="font-bold text-[#002F6C]">{a.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {a.gender === 'M' ? 'Men' : 'Women'} {a.classYear ? `• ${a.classYear}` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setActiveSection('history');
                setHistoryTab('import');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-[#E87722] hover:text-[#002F6C]"
            >
              <Upload className="h-3.5 w-3.5 text-[#E87722]" />
              <span>Import / Reconcile</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* ==================================================================== */}
        {/* HOME: 4-PILLAR COMMAND CENTER HUB (MATCHING SWIMMING COMMAND CENTER) */}
        {/* ==================================================================== */}
        {activeSection === 'home' && (
          <div className="space-y-8">
            {/* Dark Gradient Operations Hero Banner */}
            <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-[#002250] to-slate-900 p-6 text-white shadow-xl sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                    Gettysburg Track &amp; Field / XC Operations Hub
                  </span>
                  <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Master Warehouse, Program Record Book &amp; Live Meet Analytics
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Manage your master roster, competitions, and committed marks, explore Men&apos;s and
                    Women&apos;s Indoor, Outdoor, and XC All-Time Top-10 lists, or track live
                    AthleticLIVE meets into instant SID recaps.
                  </p>
                </div>

                {/* 3 Live KPI Stat Tiles */}
                <div className="grid shrink-0 grid-cols-3 gap-3 sm:gap-4">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
                    <div className="text-xl font-extrabold text-[#E87722] sm:text-2xl">
                      {loading ? '...' : performances.length.toLocaleString()}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                      {isFallbackMode ? 'Seed Marks' : 'DB Marks'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
                    <div className="text-xl font-extrabold text-emerald-400 sm:text-2xl">
                      {loading ? '...' : activeRosterCount}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                      Active Roster
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
                    <div className="text-xl font-extrabold text-sky-400 sm:text-2xl">
                      {activeMeetMarksCount}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                      Meet Marks
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Pillar Grid */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Pillar 1: Master Data Warehouse */}
              <div
                onClick={() => setActiveSection('history')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-600 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 transition group-hover:bg-cyan-600 group-hover:text-white">
                    <Database className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                    Section 1 • Master Data Warehouse
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Import / Review Historical Data
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Import &amp; reconcile Google Sheets or pre-TFRRS rows, inspect the Master
                    Roster, Competitions registry, canonical Events catalog, and Committed Firestore
                    database.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-cyan-700">
                  <span>
                    {masterRosterList.length} Athletes • {masterCompetitionsList.length} Meets
                  </span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>

              {/* Pillar 2: Record Book / All-Time Top 10 */}
              <div
                onClick={() => setActiveSection('records')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-amber-500 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition group-hover:bg-amber-500 group-hover:text-white">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    Section 2 • Program History
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Record Book &amp; All-Time Top 10
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Browse Men&apos;s and Women&apos;s Indoor, Outdoor, and XC All-Time Top-10
                    leaderboards (including 300m–1000m, 4x1600m, and variable XC distances),
                    Freshman records, and Centennial standards.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-amber-700">
                  <span>Open Record Book</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>

              {/* Pillar 3: In-Meet Tools & AthleticLIVE */}
              <div
                onClick={() => setActiveSection('inmeet')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-500 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    Section 3 • Live Meet-Day &amp; Deck
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    In-Meet Tools &amp; AthleticLIVE
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Fetch live Gettysburg results from AthleticLIVE URLs (e.g., Lexicon Timing) or
                    paste scoreboard text to spot live PRs, Top-10 movements, and broadcaster
                    career-best targets on deck.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-indigo-700">
                  <span>Launch Live Meet Console</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>

              {/* Pillar 4: Post-Meet Import, Commit & SID Recap */}
              <div
                onClick={() => setActiveSection('postmeet')}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-500 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                    <Award className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Section 4 • SID Recap &amp; Commit
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Post-Meet Import &amp; Recap
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Import and review final meet results, inspect automatic SR / FR / Top-10 / PR
                    badges, generate formatted Gettysburg SID recap notes, and commit verified marks
                    to Firestore.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-bold text-emerald-700">
                  <span>Open Post-Meet Suite</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* SECTION 1: MASTER DATA WAREHOUSE (5 SUB-TABS)                        */}
        {/* ==================================================================== */}
        {activeSection === 'history' && (
          <div className="space-y-5">
            {/* Sub-Tab Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-700">
                  Section 1 • Master Data Warehouse
                </div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Historical Ingestion, Roster Reconciliation &amp; Committed Database
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'import', label: 'Import and Reconcile', icon: GitMerge },
                  { id: 'roster', label: `Master Roster (${masterRosterList.length})`, icon: Users },
                  { id: 'competitions', label: `Competitions (${masterCompetitionsList.length})`, icon: Flag },
                  { id: 'events', label: `Events (${EVENTS_CATALOG.length})`, icon: Layers },
                  { id: 'db', label: `Committed DB (${performances.length.toLocaleString()})`, icon: Database }
                ].map((t) => {
                  const Icon = t.icon;
                  const active = historyTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setHistoryTab(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-[#002F6C] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SUB-TAB 1: IMPORT AND RECONCILE */}
            {historyTab === 'import' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#002F6C]">
                        Paste Master_Performances from Google Sheets &rarr; Reconcile &amp; Sync to Firebase
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Select rows (Columns A–U) in <strong>Master_Performances</strong>, press{' '}
                        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                          Ctrl/Cmd + C
                        </kbd>
                        , and paste below. Existing roster matches link automatically; unmatched names
                        can be linked to an existing athlete ID before syncing.
                      </p>
                    </div>
                  </div>

                  <textarea
                    rows={7}
                    value={sheetsPasteText}
                    onChange={(e) => setSheetsPasteText(e.target.value)}
                    disabled={syncingSheets}
                    placeholder="Paste copied Google Sheets rows here..."
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-600">
                      {parsedSheetsRows.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> Staged{' '}
                          <strong>{parsedSheetsRows.length.toLocaleString()}</strong> valid rows (
                          {parsedSheetsRows.filter((r) => r.isReconciled).length.toLocaleString()}{' '}
                          matched to existing roster)
                        </span>
                      ) : (
                        'Paste TSV rows above to preview and reconcile before committing...'
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {sheetsPasteText && (
                        <button
                          onClick={() => {
                            setSheetsPasteText('');
                            setAliasOverrides({});
                            setSheetsSyncProgress('');
                          }}
                          disabled={syncingSheets}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        onClick={handleSyncSheetsToFirebase}
                        disabled={syncingSheets || parsedSheetsRows.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E87722] px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-orange-600 disabled:opacity-40"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {syncingSheets ? 'Syncing to Firebase...' : 'Sync Reconciled Rows to Firebase'}
                      </button>
                    </div>
                  </div>

                  {sheetsSyncProgress && (
                    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-[#002F6C]">
                      {sheetsSyncProgress}
                    </div>
                  )}
                </div>

                {/* Staged Reconciliation Preview Table */}
                {parsedSheetsRows.length > 0 && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700">
                      Staging &amp; Alias Reconciliation Preview (Showing first{' '}
                      {Math.min(50, parsedSheetsRows.length)} of {parsedSheetsRows.length.toLocaleString()})
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">Pasted Name</th>
                            <th className="px-3 py-2">Roster Reconciliation</th>
                            <th className="px-3 py-2">Season / Event</th>
                            <th className="px-3 py-2">Mark</th>
                            <th className="px-3 py-2">Meet &amp; Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedSheetsRows.slice(0, 50).map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-bold text-slate-900">{r.name}</td>
                              <td className="px-3 py-2">
                                {r.isReconciled ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                    ✓ {r.matchedName} ({r.resolvedAthleteId})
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
                                    <option value="">New Athlete ({r.athleteId || 'Auto-ID'})</option>
                                    {masterRosterList.map((a) => (
                                      <option key={a.athleteId} value={a.athleteId}>
                                        Link to: {a.name} ({a.athleteId})
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </td>
                              <td className="px-3 py-2 text-slate-700">
                                {r.seasonType} • {r.eventName}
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => setRosterSearch(e.target.value)}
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
                          onClick={() => setRosterGenderFilter(g.id)}
                          className={`rounded-md px-2.5 py-1 font-bold ${
                            rosterGenderFilter === g.id
                              ? 'bg-[#002F6C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setRosterActiveOnly((v) => !v)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                        rosterActiveOnly
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      Active 2026 Only
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Athlete Name</th>
                        <th className="px-4 py-2.5">Athlete ID</th>
                        <th className="px-4 py-2.5">Program</th>
                        <th className="px-4 py-2.5">Class</th>
                        <th className="px-4 py-2.5">Disciplines</th>
                        <th className="px-4 py-2.5">Events</th>
                        <th className="px-4 py-2.5">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredMasterRoster.slice(0, 150).map((a) => (
                        <tr key={a.athleteId} className="hover:bg-orange-50/40">
                          <td className="px-4 py-2.5">
                            <button
                              onClick={() => setSelectedAthlete(a)}
                              className="font-bold text-[#002F6C] hover:text-[#E87722] hover:underline"
                            >
                              {a.name}
                            </button>
                            {a.isActive && (
                              <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                            {a.athleteId}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">
                            {a.gender === 'M' ? "Men's" : "Women's"}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{a.classYear || '—'}</td>
                          <td className="px-4 py-2.5 text-slate-600">{a.seasonList}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-700">
                            {a.eventCount}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-extrabold text-[#002F6C]">
                            {a.markCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: COMPETITIONS */}
            {historyTab === 'competitions' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
                  <div className="relative w-full sm:w-80">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={compSearch}
                      onChange={(e) => setCompSearch(e.target.value)}
                      placeholder="Search meet name or date..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:outline-none"
                    />
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                    {['ALL', 'INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                      <button
                        key={s}
                        onClick={() => setCompSeasonFilter(s)}
                        className={`rounded-md px-2.5 py-1 font-bold ${
                          compSeasonFilter === s
                            ? 'bg-[#E87722] text-white'
                            : 'text-slate-600 hover:text-slate-900'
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
                        <th className="px-4 py-2.5">Competition / Meet Name</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Season</th>
                        <th className="px-4 py-2.5">Gettysburg Athletes</th>
                        <th className="px-4 py-2.5">Events</th>
                        <th className="px-4 py-2.5">Total Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCompetitions.slice(0, 150).map((m) => (
                        <tr key={m.key} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{m.meetName}</td>
                          <td className="px-4 py-2.5 text-slate-600">{m.meetDate}</td>
                          <td className="px-4 py-2.5">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                              {m.seasonType}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-700">
                            {m.athleteCount}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{m.eventCount}</td>
                          <td className="px-4 py-2.5 font-mono font-extrabold text-[#002F6C]">
                            {m.markCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 4: EVENTS CATALOG & STANDARDS */}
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
                          className={`rounded-md px-3 py-1 font-bold ${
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
                          className={`rounded-md px-3 py-1 font-bold ${
                            eventsTabSeason === s ? 'bg-[#E87722] text-white' : 'text-slate-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">
                    Includes Specialty Indoor (300m–1000m, 4x1600m) &amp; Variable XC Distances
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Event ID</th>
                        <th className="px-4 py-2.5">Event Name</th>
                        <th className="px-4 py-2.5">Group</th>
                        <th className="px-4 py-2.5">2026–27 CC Standard</th>
                        <th className="px-4 py-2.5">DB Marks</th>
                        <th className="px-4 py-2.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {EVENTS_CATALOG.filter(
                        (ev) => ev.gender === eventsTabGender && ev.season === eventsTabSeason
                      ).map((ev) => {
                        const count = performances.filter(
                          (p) => p.gender === ev.gender && p.eventId === ev.eventId
                        ).length;
                        return (
                          <tr key={`${ev.gender}-${ev.eventId}`} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                              {ev.eventId}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-900">{ev.name}</td>
                            <td className="px-4 py-2.5 text-slate-600">{ev.category}</td>
                            <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700">
                              {ev.ccDisplay || '—'}
                            </td>
                            <td className="px-4 py-2.5 font-mono font-extrabold text-[#002F6C]">
                              {count.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5">
                              <button
                                onClick={() => {
                                  setGender(ev.gender);
                                  setSeason(ev.season);
                                  setCategory('ALL');
                                  setEventId(ev.eventId);
                                  setActiveSection('records');
                                }}
                                className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#002F6C] hover:bg-[#002F6C] hover:text-white"
                              >
                                View Top 10
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-TAB 5: COMMITTED DB */}
            {historyTab === 'db' && (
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
                  <div className="flex items-center gap-2">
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
                    <span className="text-xs font-semibold text-slate-500">
                      {filteredCommittedDb.length.toLocaleString()} rows
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Athlete</th>
                        <th className="px-4 py-2.5">Season / Event</th>
                        <th className="px-4 py-2.5">Mark</th>
                        <th className="px-4 py-2.5">Meet &amp; Date</th>
                        <th className="px-4 py-2.5">Flags</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCommittedDb.slice((dbPage - 1) * 50, dbPage * 50).map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2">
                            <button
                              onClick={() => setSelectedAthlete(row)}
                              className="font-bold text-[#002F6C] hover:underline"
                            >
                              {row.name}
                            </button>{' '}
                            <span className="text-[11px] text-slate-400">
                              ({row.gender} {row.classYear ? `• ${row.classYear}` : ''})
                            </span>
                          </td>
                          <td className="px-4 py-2 text-slate-700">
                            {row.seasonType} • <strong>{row.eventName}</strong>
                          </td>
                          <td className="px-4 py-2 font-mono font-extrabold text-slate-900">
                            {row.markDisplay}
                          </td>
                          <td className="px-4 py-2 text-slate-600">
                            {row.meetName} • {row.meetDate}
                          </td>
                          <td className="px-4 py-2">
                            <div className="flex flex-wrap gap-1">
                              {row.isWindAided && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  {row.wind}w
                                </span>
                              )}
                              {row.isMultiSubEvent && (
                                <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                                  MULTI SUB
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2 text-right">
                            {!isFallbackMode && (
                              <button
                                onClick={() => handleDeleteCommittedRow(row.id)}
                                title="Delete row from Firestore"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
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
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* PILLAR 2: RECORD BOOK & ALL-TIME TOP 10                              */}
        {/* ==================================================================== */}
        {activeSection === 'records' && (
          <div className="space-y-5">
            {/* Top Filter Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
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
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-1">
                  {[
                    { id: 'PERFORMERS', label: 'Top Performers' },
                    { id: 'PERFORMANCES', label: 'Top Performances' }
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => setScope(sc.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                        scope === sc.id
                          ? 'bg-white text-[#002F6C] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>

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

                <button
                  onClick={() => setCurrentSeasonOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    currentSeasonOnly
                      ? 'border-blue-300 bg-blue-50 text-[#002F6C]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  2026 Season Only
                </button>
              </div>
            </div>

            {/* Two-Column Split: Left Event Navigator + Right Top-10 Leaderboard */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <aside className="lg:col-span-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Event Group
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 focus:border-[#002F6C] focus:outline-none"
                  >
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <div className="mt-3 max-h-[540px] space-y-1 overflow-y-auto pr-1">
                    {filteredEvents.map((ev) => {
                      const isSelected = ev.eventId === eventId;
                      const count = markCountByEventId.get(ev.eventId) || 0;
                      return (
                        <button
                          key={ev.eventId}
                          onClick={() => setEventId(ev.eventId)}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'bg-[#002F6C] font-bold text-white shadow-xs'
                              : 'font-medium text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="truncate">
                            {ev.name}
                            {ev.category === 'Specialty / Non-Standard' && (
                              <span
                                className={`ml-1.5 rounded px-1 py-0.5 text-[9px] font-bold uppercase ${
                                  isSelected
                                    ? 'bg-white/20 text-orange-200'
                                    : 'bg-orange-100 text-orange-800'
                                }`}
                              >
                                Spec
                              </span>
                            )}
                          </span>
                          <span
                            className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                              isSelected
                                ? 'bg-[#E87722] text-white'
                                : count > 0
                                ? 'bg-slate-100 text-slate-600'
                                : 'text-slate-300'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </aside>

              <section className="space-y-4 lg:col-span-9">
                {/* School Record, Freshman Record & CC Qualifying Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 border-t-4 border-t-[#002F6C] bg-white p-4 shadow-xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#002F6C]">
                      <Trophy className="h-3.5 w-3.5 text-[#E87722]" /> School Record
                    </div>
                    {schoolRecord ? (
                      <>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-black text-slate-900">
                            {schoolRecord.markDisplay}
                          </span>
                          {schoolRecord.secondaryDisplay && (
                            <span className="text-xs font-medium text-slate-500">
                              ({schoolRecord.secondaryDisplay})
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          <button
                            onClick={() => setSelectedAthlete(schoolRecord)}
                            className="font-bold text-[#002F6C] underline decoration-orange-400 hover:text-[#E87722]"
                          >
                            {schoolRecord.name}
                          </button>{' '}
                          • {schoolRecord.meetDate}
                        </div>
                      </>
                    ) : (
                      <div className="mt-2 text-xs text-slate-400">No wind-legal record on file</div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 border-t-4 border-t-[#E87722] bg-white p-4 shadow-xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#E87722]">
                      <UserCheck className="h-3.5 w-3.5" /> Freshman Record (FR-1)
                    </div>
                    {freshmanRecord ? (
                      <>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-black text-slate-900">
                            {freshmanRecord.markDisplay}
                          </span>
                          {freshmanRecord.secondaryDisplay && (
                            <span className="text-xs font-medium text-slate-500">
                              ({freshmanRecord.secondaryDisplay})
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          <button
                            onClick={() => setSelectedAthlete(freshmanRecord)}
                            className="font-bold text-[#002F6C] underline decoration-orange-400 hover:text-[#E87722]"
                          >
                            {freshmanRecord.name}
                          </button>{' '}
                          • {freshmanRecord.meetDate}
                        </div>
                      </>
                    ) : (
                      <div className="mt-2 text-xs text-slate-400">No FR-1 mark recorded yet</div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 border-t-4 border-t-emerald-600 bg-white p-4 shadow-xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                      <Medal className="h-3.5 w-3.5" /> 2026–27 Centennial Std
                    </div>
                    {activeEventMeta?.ccDisplay ? (
                      <>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-black text-slate-900">
                            {activeEventMeta.ccDisplay}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                            {ccQualifiersCount} {scope === 'PERFORMERS' ? 'Athletes' : 'Marks'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {activeEventMeta.ncaaNote || 'Centennial Championship Auto Standard'}
                        </div>
                      </>
                    ) : (
                      <div className="mt-2 text-xs text-slate-400">
                        No automatic CC qualifying mark (Relay / Specialty / XC)
                      </div>
                    )}
                  </div>
                </div>

                {/* All-Time Top 10 / 25 Table */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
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
                            <th className="px-4 py-2.5">CC Std &Delta;</th>
                            <th className="px-4 py-2.5">Competition &amp; Context</th>
                            <th className="px-4 py-2.5">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rows.map((row, idx) => (
                            <tr
                              key={`${row.id || idx}`}
                              className={`transition hover:bg-orange-50/50 ${
                                row.isCurrentSeason ? 'bg-blue-50/40' : ''
                              }`}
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
                                {row.classYear && (
                                  <span className="ml-1.5 text-[11px] font-medium text-slate-400">
                                    ({row.classYear})
                                  </span>
                                )}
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
                                {row.ccDeltaLabel ? (
                                  <span
                                    className={`rounded-md px-2 py-0.5 font-bold ${
                                      row.meetsCC
                                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {row.meetsCC ? `✓ ${row.ccDeltaLabel}` : row.ccDeltaLabel}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700">
                                <span className="font-medium">{row.meetName}</span>
                                <span className="ml-2 inline-flex flex-wrap items-center gap-1">
                                  {row.isActive && (
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                      ACTIVE
                                    </span>
                                  )}
                                  {row.isTie && (
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-800">
                                      TIE
                                    </span>
                                  )}
                                  {row.isMultiSubEvent && (
                                    <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-extrabold text-purple-800">
                                      {row.parentMultiEvent?.replace(/^(?:IN|OUT)_/, '') || 'MULTI'}
                                    </span>
                                  )}
                                  {row.wind && (
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                        row.isWindAided
                                          ? 'bg-amber-100 text-amber-800'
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
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* PILLAR 2: IN-MEET TOOLS & ATHLETICLIVE PARSING                       */}
        {/* ==================================================================== */}
        {activeSection === 'inmeet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left 7 Cols: AthleticLIVE URL Fetcher + Smart-Paste Overlay */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Radio className="h-5 w-5 text-indigo-600" />
                      <h2 className="text-base font-extrabold text-slate-900">
                        Live AthleticLIVE Meet Fetcher
                      </h2>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      Read-Only Overlay
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Paste any AthleticLIVE URL (e.g.,{' '}
                    <code className="rounded bg-slate-100 px-1 py-0.5">
                      https://lexicontiming.com/meets/67372
                    </code>
                    ) to pull live Gettysburg results and compare against career PRs &amp; Top-10
                    records without writing unofficial marks to Firestore.
                  </p>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={athleticLiveUrl}
                      onChange={(e) => setAthleticLiveUrl(e.target.value)}
                      placeholder="https://lexicontiming.com/meets/67372"
                      className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      onClick={handleFetchAthleticLive}
                      disabled={fetchingLive}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${fetchingLive ? 'animate-spin' : ''}`} />
                      {fetchingLive ? 'Polling...' : 'Fetch / Refresh Live'}
                    </button>
                  </div>

                  {liveError && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{liveError}</span>
                    </div>
                  )}

                  {/* Universal Smart-Paste Box for Flash Results / DirectAthletics / Hy-Tek Scoreboards */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-slate-800">
                        Universal Smart-Paste (Flash Results, DirectAthletics, Hy-Tek Live)
                      </label>
                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
                        {['INDOOR', 'OUTDOOR', 'XC'].map((s) => (
                          <button
                            key={s}
                            onClick={() => setLiveSeasonType(s)}
                            className={`rounded-md px-2 py-0.5 font-bold ${
                              liveSeasonType === s ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={5}
                      value={liveSmartPaste}
                      onChange={(e) => setLiveSmartPaste(e.target.value)}
                      placeholder={`Paste raw event header + result lines, e.g.:\nMen's 100m Finals\n1  Stefano Orlando   JR   Gettysburg   11.42   +1.2`}
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">
                        Auto-detects event headers, wind readings, and Gettysburg athletes
                      </span>
                      <button
                        onClick={handleParseLiveSmartPaste}
                        disabled={!liveSmartPaste.trim()}
                        className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                      >
                        Evaluate Live Marks
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Broadcaster / Deck Athlete Lookup */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-[#E87722]" />
                    <h2 className="text-base font-extrabold text-slate-900">
                      Deck &amp; Broadcaster Lookup
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Search any Gettysburg athlete on deck to see career PRs, School Records, and the
                    #10 All-Time mark required to enter the Record Book.
                  </p>

                  <div className="relative mt-3">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={deckSearchQuery}
                      onChange={(e) => setDeckSearchQuery(e.target.value)}
                      placeholder="Type athlete name (e.g., Stefano Orlando)..."
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002F6C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {deckAthleteCard ? (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between rounded-xl bg-[#002F6C] px-4 py-3 text-white">
                        <div>
                          <div className="text-sm font-extrabold">{deckAthleteCard.name}</div>
                          <div className="text-[11px] text-blue-200">
                            {deckAthleteCard.gender === 'M' ? "Men's" : "Women's"} Program{' '}
                            {deckAthleteCard.classYear ? `• ${deckAthleteCard.classYear}` : ''}
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedAthlete(deckAthleteCard)}
                          className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                        >
                          Full Dossier
                        </button>
                      </div>

                      <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                        {deckAthleteCard.eventTargets.map((t) => (
                          <div
                            key={`${t.eventId}-${t.markDisplay}`}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-extrabold text-[#002F6C]">
                                {t.seasonType === 'INDOOR' ? 'IN' : t.seasonType === 'XC' ? 'XC' : 'OUT'} •{' '}
                                {t.eventName}
                              </span>
                              <span className="font-mono text-sm font-black text-slate-900">
                                PR: {t.markDisplay}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                              <span>
                                School Rec:{' '}
                                <strong className="text-slate-700">
                                  {t.schoolRecord ? t.schoolRecord.markDisplay : '—'}
                                </strong>
                              </span>
                              <span>
                                #10 Target:{' '}
                                <strong className="text-amber-700">
                                  {t.tenthMark ? t.tenthMark.markDisplay : 'Open'}
                                </strong>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                      Enter at least 2 characters above to pull instant deck PRs &amp; Top-10 targets.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Live Meet Overlay Results Table */}
            {evaluatedLiveMarks.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/70 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-indigo-950">
                      Live Overlay Results ({evaluatedLiveMarks.length} Gettysburg Marks)
                    </h3>
                    <p className="text-[11px] text-indigo-700">
                      Compared live against historical database — unofficial until committed in Pillar 3
                    </p>
                  </div>
                  <button
                    onClick={handlePromoteLiveToPostMeet}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                  >
                    Send to Post-Meet &amp; SID Recap <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Event</th>
                        <th className="px-4 py-2.5">Athlete</th>
                        <th className="px-4 py-2.5">Live Mark</th>
                        <th className="px-4 py-2.5">Place / Round</th>
                        <th className="px-4 py-2.5">Live Record &amp; PR Alerts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {evaluatedLiveMarks.map((m) => (
                        <tr key={m.id} className="hover:bg-indigo-50/30">
                          <td className="px-4 py-2.5 font-bold text-slate-900">
                            {m.gender === 'M' ? 'Men' : 'Women'} {m.eventName}
                          </td>
                          <td className="px-4 py-2.5 font-bold text-[#002F6C]">{m.name}</td>
                          <td className="px-4 py-2.5 font-mono text-sm font-extrabold text-slate-900">
                            {m.markDisplay}{' '}
                            {m.wind && <span className="text-xs font-normal text-slate-500">({m.wind}w)</span>}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {m.place ? `#${m.place}` : '—'} • {m.roundLabel}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {m.isSchoolRecord && (
                                <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                                  SCHOOL RECORD
                                </span>
                              )}
                              {m.isFreshmanRecord && (
                                <span className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-black text-white">
                                  FRESHMAN REC
                                </span>
                              )}
                              {m.allTimeRank && (
                                <span className="rounded bg-[#002F6C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  #{m.allTimeRank} ALL-TIME
                                </span>
                              )}
                              {m.isCareerPR && (
                                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                  CAREER PR
                                </span>
                              )}
                              {m.isSeasonBest && (
                                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold text-blue-800">
                                  SEASON BEST
                                </span>
                              )}
                              {m.meetsCC && (
                                <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
                                  CC QUALIFIER
                                </span>
                              )}
                              {m.isWindAided && (
                                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                  WIND-AIDED
                                </span>
                              )}
                            </div>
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

        {/* ==================================================================== */}
        {/* PILLAR 3: POST-MEET IMPORT, COMMIT & SID RECAP                       */}
        {/* ==================================================================== */}
        {activeSection === 'postmeet' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left 7 Cols: Stage & Commit Official Results */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <FolderUp className="h-5 w-5 text-emerald-600" />
                    <h2 className="text-base font-extrabold text-slate-900">
                      Stage Final Meet Results &amp; Commit to Firestore
                    </h2>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                        Official Meet Name
                      </label>
                      <input
                        type="text"
                        value={postMeetName}
                        onChange={(e) => setPostMeetName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                        Meet Date &amp; Season
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={postMeetDate}
                          onChange={(e) => setPostMeetDate(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                        />
                        <select
                          value={postMeetSeason}
                          onChange={(e) => setPostMeetSeason(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-800"
                        >
                          <option value="INDOOR">IN</option>
                          <option value="OUTDOOR">OUT</option>
                          <option value="XC">XC</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <textarea
                    rows={5}
                    value={postMeetPaste}
                    onChange={(e) => setPostMeetPaste(e.target.value)}
                    placeholder="Paste final TFRRS or official meet results here (or send marks over from Pillar 2 In-Meet Tools)..."
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={handleStagePostMeetPaste}
                      disabled={!postMeetPaste.trim()}
                      className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                    >
                      Stage &amp; Audit Results
                    </button>

                    {stagedPostMarks.length > 0 && (
                      <button
                        onClick={handleCommitPostMeetToFirebase}
                        disabled={committingPost}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {committingPost
                          ? 'Committing...'
                          : `Commit ${stagedPostMarks.length} Marks to Firestore`}
                      </button>
                    )}
                  </div>

                  {postCommitMessage && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
                      {postCommitMessage}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 Cols: Automated Gettysburg SID Recap Generator */}
              <div className="lg:col-span-5">
                <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-[#E87722]" />
                        <h2 className="text-base font-extrabold text-slate-900">
                          SID Game-Day Recap Notes
                        </h2>
                      </div>
                      {sidRecapText && (
                        <button
                          onClick={() => {
                            if (navigator.clipboard && navigator.clipboard.writeText) {
                              navigator.clipboard.writeText(sidRecapText).catch(() => {});
                            }
                            setCopiedRecap(true);
                            setTimeout(() => setCopiedRecap(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          {copiedRecap ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-[#002F6C]" />
                          )}
                          {copiedRecap ? 'Copied!' : 'Copy Recap'}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Automatically groups staged marks into School Records, Freshman Records,
                      All-Time Top-10s, Event Winners, Career PRs, and Centennial qualifiers.
                    </p>

                    <pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-[11px] leading-relaxed text-slate-800">
                      {sidRecapText ||
                        'Stage official meet results on the left (or from In-Meet Tools) to auto-generate Gettysburg SID recap bullets.'}
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            {/* Staged Post-Meet Preview Table */}
            {stagedPostMarks.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-extrabold text-[#002F6C]">
                  Staged Official Marks Ready for Commit ({stagedPostMarks.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Event</th>
                        <th className="px-4 py-2.5">Athlete</th>
                        <th className="px-4 py-2.5">Mark</th>
                        <th className="px-4 py-2.5">Place</th>
                        <th className="px-4 py-2.5">Detected Achievements</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stagedPostMarks.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-bold text-slate-900">
                            {m.gender === 'M' ? 'Men' : 'Women'} {m.eventName}
                          </td>
                          <td className="px-4 py-2.5 font-bold text-[#002F6C]">{m.name}</td>
                          <td className="px-4 py-2.5 font-mono font-extrabold text-slate-900">
                            {m.markDisplay}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{m.place || '—'}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {m.isSchoolRecord && (
                                <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                                  SCHOOL RECORD
                                </span>
                              )}
                              {m.isFreshmanRecord && (
                                <span className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-black text-white">
                                  FRESHMAN REC
                                </span>
                              )}
                              {m.allTimeRank && (
                                <span className="rounded bg-[#002F6C] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  #{m.allTimeRank} ALL-TIME
                                </span>
                              )}
                              {m.isCareerPR && (
                                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                  CAREER PR
                                </span>
                              )}
                              {m.meetsCC && (
                                <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
                                  CC QUALIFIER
                                </span>
                              )}
                              {!m.isSchoolRecord &&
                                !m.isFreshmanRecord &&
                                !m.allTimeRank &&
                                !m.isCareerPR &&
                                !m.meetsCC && (
                                  <span className="text-[11px] text-slate-400">Standard Mark</span>
                                )}
                            </div>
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
                  {selectedAthlete.classYear && (
                    <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-bold text-orange-200">
                      {selectedAthlete.classYear}
                    </span>
                  )}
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
                            {m.isMultiSubEvent && (
                              <span className="ml-1.5 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                                {m.parentMultiEvent || 'MULTI'}
                              </span>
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
    </div>
  );
}
