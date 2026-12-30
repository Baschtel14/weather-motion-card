import type { PerformanceConfig } from '../types-fx';

export type QualityLevel = 'high' | 'medium' | 'low';

export interface Quality {
    level: QualityLevel;
    /** Anteil der Teilchen gegenüber voller Qualität */
    factor: number;
    fps: number;
}

export const QUALITY: Record<QualityLevel, Quality> = {
    high: { level: 'high', factor: 1, fps: 60 },
    medium: { level: 'medium', factor: 0.65, fps: 30 },
    low: { level: 'low', factor: 0.4, fps: 24 },
};

/** Schätzt die Leistungsklasse des Geräts: Touch, kleine Fenster und wenige Kerne laufen gedrosselt. */
export function detectQuality(): QualityLevel {
    if (typeof window === 'undefined') return 'high';
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const cores = nav.hardwareConcurrency || 8;
    const memory = nav.deviceMemory ?? 8;
    if (cores <= 2 || memory <= 2 || nav.connection?.saveData) return 'low';
    const coarse = !!window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse || window.innerWidth < 600 || cores <= 4 || memory <= 4) return 'medium';
    return 'high';
}

export function resolveQuality(config: PerformanceConfig | undefined, downgrade = 0): Quality {
    const wanted = config?.quality ?? 'auto';
    let level: QualityLevel = wanted === 'auto' ? detectQuality() : wanted;
    if (wanted === 'auto') {
        const order: QualityLevel[] = ['high', 'medium', 'low'];
        level = order[Math.min(order.length - 1, order.indexOf(level) + downgrade)];
    }
    const base = QUALITY[level] ?? QUALITY.medium;
    const max = Number(config?.max_fps);
    return max >= 10 && max <= 60 ? { ...base, fps: Math.min(max, wanted === 'auto' ? base.fps : 60) } : base;
}
