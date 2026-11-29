import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  writeBatch,
  doc
} from 'firebase/firestore';
import {
  Trophy,
  Medal,
  Wind,
  Calendar,
  Search,
  Copy,
  Check,
  SlidersHorizontal,
  UserCheck,
  X,
  Database,
  Layers,
  Upload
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

// Fallback preview seed when Firestore is empty or sandboxed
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
  { id: 'S11', athleteId: 'TFRRS_8682755', name: 'Stefano Orlando', gender: 'M', classYear: 'JR-3', isActive: true, seasonType: 'INDOOR', seasonLabel: '2026 Indoor', eventId: 'IN_1000M', eventName: '1000m', markDisplay: '3:33.13', sortValue: 213.13, wind: '', isWindAided: false, isMultiSubEvent: true, parentMultiEvent: 'IN_HEP', meetName: 'Centennial Conference Indoor Championships', meetDate: 'Feb 28, 2026', place: '7th' },
  { id: 'S12', athleteId: 'TFRRS_8291044', name: 'Lillian Boudreau', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'OUTDOOR', seasonLabel: '2026 Outdoor', eventId: 'OUT_100M', eventName: '100m', markDisplay: '12.48', sortValue: 12.48, wind: '+1.1', isWindAided: false, isMultiSubEvent: false, meetName: 'Centennial Conference Championships', meetDate: 'May 2, 2026', place: '2nd' },
  { id: 'S13', athleteId: 'TFRRS_8301922', name: 'Caryn Rippey', gender: 'W', classYear: 'SR-4', isActive: true, seasonType: 'XC', seasonLabel: '2025 Cross Country', eventId: 'XC_6K', eventName: '6K', markDisplay: '22:14.20', sortValue: 1334.2, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'NCAA Mid-Atlantic Regional', meetDate: 'Nov 15, 2025', place: '18th' },
  { id: 'S14', athleteId: 'TFRRS_7912088', name: 'Michael Miller', gender: 'M', classYear: 'SR-4', isActive: false, seasonType: 'XC', seasonLabel: '2024 Cross Country', eventId: 'XC_8K', eventName: '8K', markDisplay: '25:48.10', sortValue: 1548.1, wind: '', isWindAided: false, isMultiSubEvent: false, meetName: 'Paul Short Run', meetDate: 'Oct 5, 2024', place: '42nd' }
];

// ============================================================================
// 2. TSV PARSER (GOOGLE SHEETS COPY-PASTE) & RECORD BOOK ENGINE
// ============================================================================
function parseMasterTsv(rawTsv) {
  const lines = String(rawTsv || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);

  const parsed = [];
  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 12) continue;

    // Skip header row if copied from Master_Performances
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

    // Sanitize Firestore document ID (no forward slashes or invalid path characters)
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

function computeRecordBook({
  performances,
  eventMeta,
  scope = 'PERFORMERS',
  windLegalOnly = false,
  currentSeasonOnly = false,
  currentYear = '2026',
  limit = 25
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
// 3. MAIN COMMAND CENTER COMPONENT
// ============================================================================
export default function App() {
  const [performances, setPerformances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFallbackMode, setIsFallbackMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Connecting to Firebase (xctf-records)...');

  // Paste-Import Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');

  // Filters
  const [gender, setGender] = useState('M');
  const [season, setSeason] = useState('OUTDOOR');
  const [category, setCategory] = useState('ALL');
  const [eventId, setEventId] = useState('OUT_100M');
  const [scope, setScope] = useState('PERFORMERS');
  const [windLegalOnly, setWindLegalOnly] = useState(false);
  const [currentSeasonOnly, setCurrentSeasonOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAthlete, setSelectedAthlete] = useState(null);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Load performances from Firestore (with preview fallback if empty/sandboxed)
  async function fetchFromFirebase() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, COLLECTION_NAME));
      const loaded = [];
      snap.forEach((d) => loaded.push({ id: d.id, ...d.data() }));

      if (loaded.length > 0) {
        setPerformances(loaded);
        setIsFallbackMode(false);
        setStatusMessage(`Firebase Connected (xctf-records) • ${loaded.length.toLocaleString()} Gettysburg Marks`);
      } else {
        setPerformances(FALLBACK_SAMPLE);
        setIsFallbackMode(true);
        setStatusMessage('Preview Seed Active (Firestore Empty) • Click "Import from Sheets" to load Master_Performances');
      }
    } catch (err) {
      setPerformances(FALLBACK_SAMPLE);
      setIsFallbackMode(true);
      setStatusMessage(`Preview Seed Active (${err.message})`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFromFirebase();
  }, []);

  // Batch upload pasted 21-column TSV rows to Firestore (450 docs per batch)
  async function handleImportPaste() {
    const records = parseMasterTsv(pasteText);
    if (records.length === 0) {
      setImportProgress('No valid 21-column rows detected. Copy directly from Master_Performances (Columns A–U).');
      return;
    }

    setImporting(true);
    const BATCH_SIZE = 450;
    const totalBatches = Math.ceil(records.length / BATCH_SIZE);

    try {
      for (let b = 0; b < totalBatches; b++) {
        const chunk = records.slice(b * BATCH_SIZE, (b + 1) * BATCH_SIZE);
        setImportProgress(
          `Uploading batch ${b + 1} of ${totalBatches} (${Math.min(
            (b + 1) * BATCH_SIZE,
            records.length
          ).toLocaleString()} / ${records.length.toLocaleString()} rows)...`
        );
        const batch = writeBatch(db);
        chunk.forEach((rec) => {
          const { id, ...fields } = rec;
          batch.set(doc(db, COLLECTION_NAME, id), fields, { merge: true });
        });
        await batch.commit();
      }
      setImportProgress(`✓ Synced ${records.length.toLocaleString()} marks to Firebase (xctf-records)!`);
      setPasteText('');
      await fetchFromFirebase();
      setTimeout(() => {
        setShowImportModal(false);
        setImportProgress('');
      }, 1100);
    } catch (err) {
      setImportProgress(`Upload Error: ${err.message}`);
    } finally {
      setImporting(false);
    }
  }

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

  const { rows, schoolRecord, freshmanRecord, ccQualifiersCount } = useMemo(
    () =>
      computeRecordBook({
        performances,
        eventMeta: activeEventMeta,
        scope,
        windLegalOnly,
        currentSeasonOnly,
        currentYear: '2026',
        limit: 25
      }),
    [performances, activeEventMeta, scope, windLegalOnly, currentSeasonOnly]
  );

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-[#E87722] selection:text-white">
      {/* Gettysburg Athletics Header */}
      <header className="border-b border-slate-800 bg-gradient-to-r from-[#002F6C] via-[#002250] to-slate-950 px-6 py-4 shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded bg-[#E87722] px-2.5 py-0.5 text-xs font-black tracking-wider text-white shadow-sm">
                GETTYSBURG
              </span>
              <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Track &amp; Field / XC Command Center
              </h1>
              <span className="rounded-full border border-blue-400/30 bg-blue-950/60 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                xctf-records
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-orange-400" />
                <span
                  className={`h-2 w-2 rounded-full ${
                    isFallbackMode ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                <span>{statusMessage}</span>
              </span>
              <button
                onClick={() => setShowImportModal(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#E87722] px-3 py-1 text-[11px] font-bold text-white shadow transition hover:bg-orange-500"
              >
                <Upload className="h-3.5 w-3.5" /> Import from Sheets
              </button>
            </div>
          </div>

          {/* Athlete Dossier Search */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search athlete dossier..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-[#E87722] focus:outline-none"
            />
            {athleteSearchResults.length > 0 && (
              <div className="absolute right-0 z-30 mt-1 w-full overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-2xl">
                {athleteSearchResults.map((a) => (
                  <button
                    key={a.athleteId || a.name}
                    onClick={() => {
                      setSelectedAthlete(a);
                      setSearchQuery('');
                    }}
                    className="flex w-full items-center justify-between border-b border-slate-800/70 px-3 py-2 text-left text-xs last:border-none hover:bg-slate-800"
                  >
                    <span className="font-semibold text-white">{a.name}</span>
                    <span className="text-[11px] text-slate-400">
                      {a.gender === 'M' ? 'Men' : 'Women'} {a.classYear ? `• ${a.classYear}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Primary Gender / Season / Rule Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow-md">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
              {[
                { id: 'M', label: "Men's" },
                { id: 'W', label: "Women's" }
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGender(g.id)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                    gender === g.id ? 'bg-[#002F6C] text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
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
                    season === s.id ? 'bg-[#E87722] text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
              {[
                { id: 'PERFORMERS', label: 'Top Performers' },
                { id: 'PERFORMANCES', label: 'Top Performances' }
              ].map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setScope(sc.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    scope === sc.id ? 'bg-slate-800 text-orange-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setWindLegalOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                windLegalOnly
                  ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40'
                  : 'bg-slate-950 text-slate-400 ring-slate-800 hover:text-white'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              Wind-Legal Only (&le; +2.0)
            </button>

            <button
              onClick={() => setCurrentSeasonOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                currentSeasonOnly
                  ? 'bg-sky-500/20 text-sky-300 ring-sky-500/40'
                  : 'bg-slate-950 text-slate-400 ring-slate-800 hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              2026 Season Only
            </button>
          </div>
        </div>

        {/* Event Category & Event Dropdowns */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Layers className="h-3 w-3 text-[#E87722]" /> Event Group
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white focus:border-[#E87722] focus:outline-none"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-7">
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="h-3 w-3 text-[#E87722]" /> Event ({filteredEvents.length} available)
            </label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white focus:border-[#E87722] focus:outline-none"
            >
              {filteredEvents.map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.name} {ev.category === 'Specialty / Non-Standard' ? '• [Specialty]' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* School Record, Freshman Record & CC Standards Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-slate-900 p-4 shadow-md">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <Trophy className="h-3.5 w-3.5" /> Gettysburg School Record
            </div>
            {schoolRecord ? (
              <>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-black text-white">{schoolRecord.markDisplay}</span>
                  {schoolRecord.secondaryDisplay && (
                    <span className="text-xs text-slate-300">({schoolRecord.secondaryDisplay})</span>
                  )}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  <button
                    onClick={() => setSelectedAthlete(schoolRecord)}
                    className="font-semibold text-white underline decoration-amber-500/50 hover:text-amber-300"
                  >
                    {schoolRecord.name}
                  </button>{' '}
                  • {schoolRecord.meetDate}
                </div>
              </>
            ) : (
              <div className="mt-2 text-xs text-slate-400">No wind-legal mark recorded yet</div>
            )}
          </div>

          <div className="rounded-xl border border-sky-500/30 bg-gradient-to-br from-sky-500/10 to-slate-900 p-4 shadow-md">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400">
              <UserCheck className="h-3.5 w-3.5" /> Freshman Record (FR-1)
            </div>
            {freshmanRecord ? (
              <>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-black text-white">{freshmanRecord.markDisplay}</span>
                  {freshmanRecord.secondaryDisplay && (
                    <span className="text-xs text-slate-300">({freshmanRecord.secondaryDisplay})</span>
                  )}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  <button
                    onClick={() => setSelectedAthlete(freshmanRecord)}
                    className="font-semibold text-white underline decoration-sky-500/50 hover:text-sky-300"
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

          <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-slate-900 p-4 shadow-md">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Medal className="h-3.5 w-3.5" /> 2026–27 Centennial Standard
            </div>
            {activeEventMeta?.ccDisplay ? (
              <>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-black text-white">{activeEventMeta.ccDisplay}</span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    {ccQualifiersCount} {scope === 'PERFORMERS' ? 'Athletes' : 'Marks'} Under
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  NCAA DIII Selection: {activeEventMeta.ncaaNote || 'Top 22 Declared List'}
                </div>
              </>
            ) : (
              <div className="mt-2 text-xs text-slate-400">
                No automatic CC qualifying standard (Relay / Specialty / XC)
              </div>
            )}
          </div>
        </div>

        {/* Top Performers / Top Performances Table */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-bold text-white">
              {gender === 'M' ? "Men's" : "Women's"} {season} {activeEventMeta?.name} —{' '}
              {scope === 'PERFORMERS' ? 'All-Time Top Performers' : 'All-Time Top Performances'}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">Showing top {rows.length}</span>
              {rows.length > 0 && (
                <button
                  onClick={handleCopySidearmHtml}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  {copiedHtml ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedHtml ? 'Copied HTML' : 'Copy Sidearm Top 10 HTML'}
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading Firebase (xctf-records)...</div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No marks found for this filter combination.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/90 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Rank</th>
                    <th className="px-4 py-2.5">Athlete</th>
                    <th className="px-4 py-2.5">Mark</th>
                    <th className="px-4 py-2.5">CC Std &Delta;</th>
                    <th className="px-4 py-2.5">Competition &amp; Context</th>
                    <th className="px-4 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {rows.map((row, idx) => (
                    <tr
                      key={`${row.id || idx}`}
                      className={`transition hover:bg-slate-800/50 ${
                        row.isCurrentSeason ? 'bg-sky-500/5' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-200">
                        {row.rankLabel}
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          onClick={() => setSelectedAthlete(row)}
                          className="font-bold text-white hover:text-orange-400"
                        >
                          {row.name}
                        </button>
                        {row.classYear && (
                          <span className="ml-1.5 text-[11px] text-slate-400">({row.classYear})</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-sm font-bold text-orange-300">
                        {row.markDisplay}
                        {row.secondaryDisplay && (
                          <span className="ml-1.5 font-sans text-xs font-normal text-slate-400">
                            ({row.secondaryDisplay})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        {row.ccDeltaLabel ? (
                          <span
                            className={`rounded px-1.5 py-0.5 font-semibold ${
                              row.meetsCC
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {row.meetsCC ? `✓ ${row.ccDeltaLabel}` : row.ccDeltaLabel}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        <span>{row.meetName}</span>
                        <span className="ml-2 inline-flex flex-wrap items-center gap-1">
                          {row.isActive && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              ACTIVE
                            </span>
                          )}
                          {row.isTie && (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                              TIE
                            </span>
                          )}
                          {row.isMultiSubEvent && (
                            <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                              {row.parentMultiEvent?.replace(/^(?:IN|OUT)_/, '') || 'MULTI'}
                            </span>
                          )}
                          {row.wind && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                row.isWindAided
                                  ? 'bg-amber-500/25 text-amber-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {row.wind}w
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">{row.meetDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Google Sheets Copy-Paste -> Firebase Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => !importing && setShowImportModal(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-[#002F6C] to-slate-900 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-orange-400" />
                <h2 className="text-sm font-bold text-white">
                  Paste from Master_Performances &rarr; Firebase (xctf-records)
                </h2>
              </div>
              <button
                onClick={() => !importing && setShowImportModal(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-xs text-slate-300">
                Open <strong>Master_Performances</strong> in Google Sheets, select your rows (columns A–U), press{' '}
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">Ctrl/Cmd + C</kbd>, and paste below.
                Existing rows deduplicate automatically by composite key.
              </p>

              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                disabled={importing}
                placeholder="Paste copied 21-column Google Sheets rows here..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-[11px] text-slate-200 placeholder-slate-500 focus:border-[#E87722] focus:outline-none"
              />

              {importProgress && (
                <div className="rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-orange-300">
                  {importProgress}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setShowImportModal(false)}
                  disabled={importing}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportPaste}
                  disabled={importing || !pasteText.trim()}
                  className="rounded-lg bg-[#E87722] px-4 py-1.5 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50"
                >
                  {importing ? 'Syncing to Firebase...' : 'Sync to Firebase'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Athlete Career Dossier Modal */}
      {selectedAthlete && modalDossier && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setSelectedAthlete(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-[#002F6C] to-slate-900 px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-tight text-white">
                    {selectedAthlete.name}
                  </h2>
                  {selectedAthlete.classYear && (
                    <span className="rounded bg-orange-500/20 px-2 py-0.5 text-xs font-semibold text-orange-300 ring-1 ring-orange-500/40">
                      {selectedAthlete.classYear}
                    </span>
                  )}
                  {selectedAthlete.isActive && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-300">
                  Gettysburg Bullets • {selectedAthlete.gender === 'M' ? "Men's" : "Women's"} Track &amp; Field / XC • {modalDossier.marks.length} Recorded Marks
                </p>
              </div>
              <button
                onClick={() => setSelectedAthlete(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <X className="h-3.5 w-3.5" /> Close
              </button>
            </div>

            <div className="max-h-[calc(90vh-76px)] space-y-6 overflow-y-auto p-6">
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-orange-400">
                  Career Personal Bests ({modalDossier.careerPRs.length} Events)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {modalDossier.careerPRs.map((pr) => (
                    <div
                      key={`${pr.eventId}-${pr.markDisplay}`}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-300">
                          {pr.seasonType === 'INDOOR' ? 'IN' : pr.seasonType === 'XC' ? 'XC' : 'OUT'} • {pr.eventName}
                        </span>
                        {pr.isWindAided && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            +{pr.wind}w
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-lg font-bold text-white">{pr.markDisplay}</span>
                        {pr.secondaryDisplay && (
                          <span className="text-xs text-slate-400">({pr.secondaryDisplay})</span>
                        )}
                      </div>
                      <div className="mt-1 truncate text-[11px] text-slate-400">
                        {pr.meetName} • {pr.meetDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Complete Competition Log
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Season</th>
                        <th className="px-3 py-2">Event</th>
                        <th className="px-3 py-2">Mark</th>
                        <th className="px-3 py-2">Meet</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Place</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {modalDossier.marks.map((m, idx) => (
                        <tr key={`${m.id || idx}`} className="hover:bg-slate-800/40">
                          <td className="px-3 py-2 font-medium text-slate-300">{m.seasonType}</td>
                          <td className="px-3 py-2 font-semibold text-white">
                            {m.eventName}
                            {m.isMultiSubEvent && (
                              <span className="ml-1.5 rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                                {m.parentMultiEvent?.replace(/^(?:IN|OUT)_/, '') || 'MULTI'}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono font-bold text-orange-300">
                            {m.markDisplay}{' '}
                            {m.secondaryDisplay && (
                              <span className="font-sans font-normal text-slate-400">
                                ({m.secondaryDisplay})
                              </span>
                            )}
                            {m.wind && (
                              <span className="ml-1 text-[10px] text-slate-400">({m.wind})</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-300">{m.meetName}</td>
                          <td className="px-3 py-2 text-slate-400">{m.meetDate}</td>
                          <td className="px-3 py-2 text-slate-300">{m.place || '—'}</td>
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
