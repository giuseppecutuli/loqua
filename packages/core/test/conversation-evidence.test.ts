import { describe, expect, it } from 'vitest';

import { createConceptState } from '../src/attempts.js';
import {
  applyConversationToConcept,
  applyConversationToSkill,
  isCleanTurn,
} from '../src/conversation-evidence.js';

const now = new Date('2026-11-02T10:00:00.000Z');
const start = { theta: 0, se: 0.5, nObs: 3 };

describe('conversation evidence', () => {
  it('raises or lowers the skill once per conversation', () => {
    const good = applyConversationToSkill(start, [true, true, false], 0.1);
    const poor = applyConversationToSkill(start, [true, false, false], 0.1);
    expect(good?.theta).toBeGreaterThan(0);
    expect(poor?.theta).toBeLessThan(0);
    expect(good?.nObs).toBe(4);
  });

  it('says nothing about a conversation that is too short', () => {
    expect(applyConversationToSkill(start, [true], 0.1)).toBeNull();
  });

  it('forgives slips', () => {
    expect(isCleanTurn(['low'])).toBe(true);
    expect(isCleanTurn(['low', 'medium'])).toBe(false);
  });

  it('weighs a correction more than a right use', () => {
    const state = { ...createConceptState('c'), mastery: 0.5, evidenceCount: 2 };
    const wrong = applyConversationToConcept(state, 'corrected', now);
    const right = applyConversationToConcept(state, 'demonstrated', now);
    expect(wrong.mastery).toBeCloseTo(0.35);
    expect(right.mastery).toBeCloseTo(0.575);
    expect(wrong.lastErrorAt).toBe(now.toISOString());
    expect(right.lastErrorAt).toBeNull();
  });
});
