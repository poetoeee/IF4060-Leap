import type { RepeatSpec, Side } from '@/recognizer/types';
import { sameAction } from './format';
import { GESTURE, GESTURES } from './gestures';
import { TEMPLATE_ID } from './seed';
import { getTemplate, type MappingTemplate } from './templates';
import type { Action, GestureId, Hand, Mapping, Profile } from './types';

export const HANDS: Hand[] = ['right', 'left', 'any'];
export const MAX_COMBO_KEYS = 3;
export const MAX_SCROLL_LINES = 20;
/** Left Open Palm held this long toggles the controller (Universal Controller rule). */
export const PAUSE_HOLD_MS = 2000;
export const DEFAULT_HOLD_MS = 600;

/** `any` overlaps both hands. */
export const handsOverlap = (a: Hand, b: Hand) => a === b || a === 'any' || b === 'any';

/** Left Open Palm is reserved for pause; `any` would include the left hand. */
export const isReserved = (g: GestureId, hand: Hand) => g === 'open_palm' && hand !== 'right';

export function findConflict(p: Profile, gesture: GestureId, hand: Hand, ignoreId?: string): Mapping | undefined {
  return p.mappings.find((m) => m.id !== ignoreId && m.gesture === gesture && handsOverlap(m.hand, hand));
}

export type HandBlock = 'taken' | 'reserved' | null;

/** Why each hand can't be used for `gesture` in this profile (null = free). */
export function handBlocks(p: Profile, gesture: GestureId, ignoreId?: string): Record<Hand, HandBlock> {
  const out = {} as Record<Hand, HandBlock>;
  for (const h of HANDS) out[h] = isReserved(gesture, h) ? 'reserved' : findConflict(p, gesture, h, ignoreId) ? 'taken' : null;
  return out;
}

/** Gestures that can still get a new mapping (detectable, with a free hand). */
export function freeGestures(p: Profile): GestureId[] {
  return GESTURES.filter((g) => g.available && Object.values(handBlocks(p, g.id)).includes(null)).map((g) => g.id);
}

export const mappedGestures = (p: Profile) => new Set(p.mappings.map((m) => m.gesture));

export function validateAction(a: Action): string | null {
  switch (a.type) {
    case 'key':
      return a.key ? null : 'Press a key to record it.';
    case 'combo':
      if (a.keys.length < 2) return 'A combination needs at least 2 keys.';
      return a.keys.length > MAX_COMBO_KEYS ? `Up to ${MAX_COMBO_KEYS} keys.` : null;
    case 'click':
      return null;
    case 'scroll':
      return a.amount >= 1 && a.amount <= MAX_SCROLL_LINES ? null : `Scroll 1–${MAX_SCROLL_LINES} lines.`;
  }
}

/** Returns an error message, or null if `m` may be saved into `p`. */
export function validateMapping(p: Profile, m: Pick<Mapping, 'id' | 'gesture' | 'hand' | 'action'>): string | null {
  if (p.kind === 'template') return 'The Mapping Template is read-only.';
  if (!GESTURE[m.gesture].available) return `${GESTURE[m.gesture].name} needs the Leap Motion sensor.`;
  if (isReserved(m.gesture, m.hand)) return 'Left-hand Open Palm is reserved for pausing gestures.';
  const clash = findConflict(p, m.gesture, m.hand, m.id);
  if (clash) return `${GESTURE[m.gesture].name} is already mapped for the ${clash.hand} hand${clash.hand === 'any' ? 's' : ''}.`;
  return validateAction(m.action);
}

/** Any set of reference mappings: the base Mapping Template or an activity template. */
export interface TemplateLike {
  mappings: Mapping[];
}

/** Keeps "Revert to template" meaningful for every profile. */
export function referenceTemplate(profile: Profile): MappingTemplate {
  return getTemplate(profile.templateId) ?? getTemplate(TEMPLATE_ID)!;
}

/** The template mapping a profile mapping can revert to (same gesture, overlapping hand). */
export function templateCounterpart(template: TemplateLike, m: Pick<Mapping, 'gesture' | 'hand'>): Mapping | undefined {
  return template.mappings.find((t) => t.gesture === m.gesture && handsOverlap(t.hand, m.hand));
}

/** Source after an edit: template-sourced rows become `edited` once they differ from the template. */
export function tagSource(prev: Mapping, next: Mapping, template: TemplateLike): Mapping['source'] {
  if (prev.source === 'custom') return 'custom';
  const t = templateCounterpart(template, next);
  if (!t) return prev.source;
  return sameAction(t.action, next.action) && (next.holdMs ?? DEFAULT_HOLD_MS) === (t.holdMs ?? DEFAULT_HOLD_MS) ? 'template' : 'edited';
}

export function canRevert(template: TemplateLike, m: Mapping): boolean {
  return m.source === 'edited' && !!templateCounterpart(template, m);
}

export function reverted(template: TemplateLike, m: Mapping): Mapping {
  const t = templateCounterpart(template, m);
  if (!t) return m;
  return { ...m, action: t.action, holdMs: t.holdMs, source: 'template' };
}

/** Hold thresholds the recognizer must emit for a profile (mappings + the pause rule). */
export function holdThresholds(p: Profile | undefined): number[] {
  const own = p?.mappings.filter((m) => m.gesture === 'open_palm').map((m) => m.holdMs ?? DEFAULT_HOLD_MS) ?? [];
  return [...new Set([DEFAULT_HOLD_MS, PAUSE_HOLD_MS, ...own])].sort((a, b) => a - b);
}

/** The two height gestures; each centimetre of hand height fires one input. */
export const HEIGHT_GESTURES: GestureId[] = ['height_up', 'height_down'];

/** Does this gesture fire once per centimetre of hand height? */
export const isHeightGesture = (g: GestureId) => HEIGHT_GESTURES.includes(g);

const sidesOf = (hand: Hand): Side[] => (hand === 'any' ? ['left', 'right'] : [hand]);

/** Height gestures per hand, as the recognizer sees them (`any` covers both). */
export function heightGestures(p: Profile | undefined): Record<Side, GestureId[]> {
  const out: Record<Side, GestureId[]> = { left: [], right: [] };
  for (const m of p?.mappings ?? []) {
    if (!m.enabled || !isHeightGesture(m.gesture)) continue;
    for (const side of sidesOf(m.hand)) if (!out[side].includes(m.gesture)) out[side].push(m.gesture);
  }
  return out;
}

/** Height gestures already send one input per centimetre, so only the others can repeat. */
export const canRepeat = (g: GestureId) => !isHeightGesture(g);

/** Gestures per hand the recognizer keeps repeating while held: enabled scroll mappings with repeat on. */
export function repeatGestures(p: Profile | undefined): Record<Side, RepeatSpec[]> {
  const out: Record<Side, RepeatSpec[]> = { left: [], right: [] };
  for (const m of p?.mappings ?? []) {
    if (!m.enabled || m.action.type !== 'scroll' || !m.action.repeat || !canRepeat(m.gesture)) continue;
    const spec: RepeatSpec = m.gesture === 'open_palm' ? { gesture: m.gesture, holdMs: m.holdMs ?? DEFAULT_HOLD_MS } : { gesture: m.gesture };
    for (const side of sidesOf(m.hand)) if (!isReserved(m.gesture, side)) out[side].push(spec);
  }
  return out;
}
