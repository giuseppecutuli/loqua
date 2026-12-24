import {
  playbackSchema,
  type AssessmentItem,
  type SessionBlockKind,
  type SessionItemView,
  type SessionView,
} from '@loqua/core';

import { toPracticeItem } from '../../items.js';
import type { SessionItemRecord, SessionRecord } from '../../repos/session.js';

function narrowBlock(value: SessionItemRecord['block']): SessionBlockKind | null {
  switch (value) {
    case 'review':
    case 'input':
    case 'production':
      return value;
    default:
      return null;
  }
}

export function currentView(
  session: SessionRecord,
  items: readonly SessionItemRecord[],
  itemsById: ReadonlyMap<string, AssessmentItem>,
): SessionView {
  const answered = items.filter((item) => item.status === 'answered').length;
  const pending = items.find((item) => item.status === 'pending');
  const item = pending ? itemsById.get(pending.itemId) : undefined;
  const block = pending ? narrowBlock(pending.block) : null;
  const playback = playbackSchema.safeParse(pending?.rationale.playback);
  const exam = session.kind === 'assessment';
  const current: SessionItemView | null =
    pending && item && block
      ? {
          id: pending.id,
          itemId: pending.itemId,
          block,
          rationale: pending.rationaleCode,
          status: pending.status,
          item: exam ? { ...toPracticeItem(item), hints: undefined } : toPracticeItem(item),
          ...(playback.success ? { playback: playback.data } : {}),
        }
      : null;
  return {
    id: session.id,
    mode: exam ? 'exam' : 'lesson',
    status: session.status,
    total: items.length,
    answered,
    current,
  };
}
