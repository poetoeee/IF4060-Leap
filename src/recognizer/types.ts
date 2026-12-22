import type { GestureId, Sensitivity } from '@/mapping/types';

export type Side = 'left' | 'right';

export interface GestureEvent {
  /**
   * `gesture` fired · `candidate` almost (HUD "Hold steady…") · `hold` Open Palm hold progress ·
   * `repeat` pose still held after a gesture listed in `repeatGestures`.
   */
  kind: 'gesture' | 'candidate' | 'hold' | 'repeat';
  gesture: GestureId;
  hand: Side;
  confidence: number;
  /** Frame timestamp that produced the event (ms). */
  t: number;
  /** Open Palm: threshold reached (`gesture`) or time held so far (`hold`). */
  holdMs?: number;
  /** Height gestures: how many centimetres were crossed — one input each. */
  steps?: number;
}

export interface RecognizerConfig {
  /** Thresholds multiplier: higher = stricter. */
  k: number;
  /** Minimum confidence to fire. */
  confirm: number;
  /** Open Palm hold thresholds (ms) that emit a `gesture` event. */
  holdThresholds: number[];
  /** Gestures per hand that keep emitting `repeat` while their pose is held after firing. */
  repeatGestures: Record<Side, RepeatSpec[]>;
  /** Height gestures per hand; empty for a hand switches its height tracking off. */
  heightGestures: Record<Side, GestureId[]>;
}

/** A gesture that repeats while held. Open Palm names the hold threshold that starts it. */
export interface RepeatSpec {
  gesture: GestureId;
  holdMs?: number;
}

export const SENSITIVITY: Record<Sensitivity, Pick<RecognizerConfig, 'k' | 'confirm'>> = {
  relaxed: { k: 0.8, confirm: 0.5 },
  balanced: { k: 1, confirm: 0.6 },
  strict: { k: 1.25, confirm: 0.75 },
};

export const CANDIDATE_MIN = 0.4;
export const DEFAULT_HOLDS = [600, 2000];
