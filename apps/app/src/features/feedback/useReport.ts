import type { FeedbackKind } from '@loqua/core';
import { useCallback, useState } from 'react';

import { sendReport, type ProblemReport } from './api';

export type ReportStatus = 'closed' | 'open' | 'sending' | 'sent' | 'failed';

export interface ReportController {
  readonly status: ReportStatus;
  open(): void;
  cancel(): void;
  send(kind: FeedbackKind, comment: string): Promise<void>;
}

export function useReport(
  targetType: ProblemReport['targetType'],
  targetId: string,
): ReportController {
  const [status, setStatus] = useState<ReportStatus>('closed');

  const send = useCallback(
    async (kind: FeedbackKind, comment: string) => {
      setStatus('sending');
      try {
        await sendReport({ targetType, targetId, kind, comment });
        setStatus('sent');
      } catch {
        setStatus('failed');
      }
    },
    [targetType, targetId],
  );

  return {
    status,
    open: useCallback(() => setStatus('open'), []),
    cancel: useCallback(() => setStatus('closed'), []),
    send,
  };
}
