import type { AiGateway } from '@loqua/ai';

import type { AccountRepository } from '../../repos/account.js';
import type { AssessmentStore } from '../../repos/assessment.js';
import type { Transcriber } from '../stt.js';

export interface PlacementRoutesDeps {
  readonly ai: AiGateway;
  readonly account: AccountRepository;
  readonly assessments: AssessmentStore;
  readonly transcribe?: Transcriber;
  readonly now: () => Date;
}
