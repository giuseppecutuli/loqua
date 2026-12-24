import { useCallback, useState } from 'react';

import { startConversation, type ScenarioFilter } from './api';
import {
  useConversationScenarios,
  type ConversationScenariosController,
} from './useConversationScenarios';

export interface TalkController extends ConversationScenariosController {
  readonly starting: string | null;
  readonly startError: boolean;
  start(scenarioId: string): Promise<string | null>;
}

export function useTalk(initialFilter?: ScenarioFilter): TalkController {
  const scenarios = useConversationScenarios(initialFilter);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState(false);

  const start = useCallback(async (scenarioId: string): Promise<string | null> => {
    setStarting(scenarioId);
    setStartError(false);
    try {
      const conversation = await startConversation(scenarioId);
      return conversation.id;
    } catch {
      setStartError(true);
      return null;
    } finally {
      setStarting(null);
    }
  }, []);

  return { ...scenarios, starting, startError, start };
}
