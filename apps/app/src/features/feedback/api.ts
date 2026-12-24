import type { FeedbackKind, FeedbackTargetType } from '@loqua/core';

import { request } from '../../lib/http';

export interface ProblemReport {
  readonly targetType: FeedbackTargetType;
  readonly targetId: string;
  readonly kind: FeedbackKind;
  readonly comment: string;
}

export async function sendReport({ comment, ...report }: ProblemReport): Promise<void> {
  await request('/v1/feedback', {
    method: 'POST',
    body: JSON.stringify({ ...report, comment: comment.trim() || null }),
  });
}
