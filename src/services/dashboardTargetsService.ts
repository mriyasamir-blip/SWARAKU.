import {
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface PaslonComparisonEntry {
  label: string;
  votes: number;
  color: string;
}

export interface DashboardTargetsConfig {
  id: 'dashboard_targets';
  candidateName: string;
  targetVotes: number;
  totalDpt: number;
  totalTps: number;
  useRealCount: boolean;
  realCountVotes: number;
  tpsReported: number;
  paslonComparison: PaslonComparisonEntry[];
  updatedByUid?: string;
  updatedByName?: string;
  updatedAtMs: number;
}

export const DEFAULT_DASHBOARD_TARGETS: DashboardTargetsConfig = {
  id: 'dashboard_targets',
  candidateName: 'Kandidat SWARAKU',
  targetVotes: 0,
  totalDpt: 0,
  totalTps: 0,
  useRealCount: false,
  realCountVotes: 0,
  tpsReported: 0,
  paslonComparison: [
    { label: 'Kandidat SWARAKU', votes: 0, color: '#0D9488' },
    { label: 'Paslon 2', votes: 0, color: '#3B82F6' },
    { label: 'Paslon 3', votes: 0, color: '#94A3B8' },
  ],
  updatedAtMs: 0,
};

const SETTINGS_DOC_REF = () => doc(db, 'settings', 'dashboard_targets');

export function subscribeDashboardTargets(
  onUpdate: (config: DashboardTargetsConfig) => void
): Unsubscribe {
  return onSnapshot(
    SETTINGS_DOC_REF(),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(DEFAULT_DASHBOARD_TARGETS);
        return;
      }
      const raw = snap.data() as Partial<DashboardTargetsConfig>;
      const paslon = Array.isArray(raw.paslonComparison)
        ? raw.paslonComparison
            .filter((p) => p && typeof p.label === 'string')
            .slice(0, 6)
            .map((p, idx) => ({
              label: String(p.label).slice(0, 80),
              votes: Math.max(0, Number(p.votes) || 0),
              color:
                typeof p.color === 'string' && p.color.trim()
                  ? p.color.trim()
                  : ['#0D9488', '#3B82F6', '#94A3B8'][idx % 3],
            }))
        : DEFAULT_DASHBOARD_TARGETS.paslonComparison;

      onUpdate({
        id: 'dashboard_targets',
        candidateName:
          typeof raw.candidateName === 'string' && raw.candidateName.trim()
            ? raw.candidateName.trim()
            : 'Kandidat SWARAKU',
        targetVotes: Math.max(0, Number(raw.targetVotes) || 0),
        totalDpt: Math.max(0, Number(raw.totalDpt) || 0),
        totalTps: Math.max(0, Number(raw.totalTps) || 0),
        useRealCount: Boolean(raw.useRealCount),
        realCountVotes: Math.max(0, Number(raw.realCountVotes) || 0),
        tpsReported: Math.max(0, Number(raw.tpsReported) || 0),
        paslonComparison: paslon,
        updatedByUid: raw.updatedByUid ? String(raw.updatedByUid) : undefined,
        updatedByName: raw.updatedByName ? String(raw.updatedByName) : undefined,
        updatedAtMs: Number(raw.updatedAtMs) || 0,
      });
    },
    () => {
      onUpdate(DEFAULT_DASHBOARD_TARGETS);
    }
  );
}

export async function saveDashboardTargets(
  payload: Omit<DashboardTargetsConfig, 'id' | 'updatedAtMs'>
): Promise<void> {
  const cleanPaslon = (payload.paslonComparison || [])
    .slice(0, 6)
    .map((p, idx) => ({
      label: String(p.label || `Paslon ${idx + 1}`).trim().slice(0, 80),
      votes: Math.max(0, Math.round(Number(p.votes) || 0)),
      color: p.color || ['#0D9488', '#3B82F6', '#94A3B8'][idx % 3],
    }))
    .filter((p) => p.label.length > 0);

  const docData: Record<string, unknown> = {
    id: 'dashboard_targets',
    candidateName: String(payload.candidateName || 'Kandidat SWARAKU').trim().slice(0, 120),
    targetVotes: Math.max(0, Math.round(Number(payload.targetVotes) || 0)),
    totalDpt: Math.max(0, Math.round(Number(payload.totalDpt) || 0)),
    totalTps: Math.max(0, Math.round(Number(payload.totalTps) || 0)),
    useRealCount: Boolean(payload.useRealCount),
    realCountVotes: Math.max(0, Math.round(Number(payload.realCountVotes) || 0)),
    tpsReported: Math.max(0, Math.round(Number(payload.tpsReported) || 0)),
    paslonComparison: cleanPaslon,
    updatedAtMs: Date.now(),
  };

  if (payload.updatedByUid) {
    docData.updatedByUid = String(payload.updatedByUid).slice(0, 128);
  }
  if (payload.updatedByName) {
    docData.updatedByName = String(payload.updatedByName).slice(0, 120);
  }

  await setDoc(SETTINGS_DOC_REF(), docData);
}
