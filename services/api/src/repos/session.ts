import { dayKey } from '@loqua/core';
import type {
  ActivityHistory,
  ConceptStateRecord,
  ConversationOutcomeRecord,
  PracticeRecord,
  RecordConversationReportInput,
  SessionHistoryQuery,
  SessionHistoryRecord,
  SkillStateRecord,
} from '@loqua/db-postgres';
import type {
  RecordAttemptInput,
  SessionItemRecord,
  SessionRecord,
  SessionStore,
  SessionTurnRecord,
  SrsCardRecord,
  SrsCardType,
  SrsReviewRecord,
  SrsSourceType,
  ErrorEventRecord,
  XpEventRecord,
  AttemptRecord,
} from '@loqua/db-postgres';

export type {
  ActivityHistory,
  RecordConversationReportInput,
  SessionHistoryRecord,
  ErrorEventRecord,
  RecordAttemptInput,
  SessionItemRecord,
  SessionRecord,
  SessionStore,
  SrsCardRecord,
  SrsReviewRecord,
  SrsSourceType,
  SessionTurnRecord,
  XpEventRecord,
  AttemptRecord,
} from '@loqua/db-postgres';

export class InMemorySessionRepository implements SessionStore {
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly items: SessionItemRecord[] = [];
  private readonly turns: SessionTurnRecord[] = [];
  private readonly attempts: RecordAttemptInput['attempt'][] = [];
  private readonly skillStates = new Map<string, SkillStateRecord>();
  private readonly conceptStates = new Map<string, ConceptStateRecord>();
  private readonly cards = new Map<string, SrsCardRecord>();
  private readonly practice: (PracticeRecord & { readonly userId: string })[] = [];
  private readonly outcomes = new Map<string, ConversationOutcomeRecord>();
  readonly errorEvents: RecordAttemptInput['errorEvent'][] = [];
  readonly reviews: SrsReviewRecord[] = [];
  readonly xpEvents: XpEventRecord[] = [];

  async createSession(record: SessionRecord): Promise<void> {
    this.sessions.set(record.id, record);
  }

  async findActiveSession(
    userId: string,
    profileId: string,
    practice = false,
  ): Promise<SessionRecord | null> {
    const matches = [...this.sessions.values()]
      .filter(
        (session) =>
          session.userId === userId &&
          session.profileId === profileId &&
          session.kind !== 'conversation' &&
          session.kind !== 'assessment' &&
          (session.kind === 'micro') === practice &&
          (session.status === 'planned' || session.status === 'in_progress') &&
          session.deletedAt === null,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ?? null;
  }

  async getSession(userId: string, id: string): Promise<SessionRecord | null> {
    const session = this.sessions.get(id);
    return session && session.userId === userId ? session : null;
  }

  async updateSession(record: SessionRecord): Promise<void> {
    this.sessions.set(record.id, record);
  }

  async getConversationSession(userId: string, id: string): Promise<SessionRecord | null> {
    const session = await this.getSession(userId, id);
    return session?.kind === 'conversation' ? session : null;
  }

  async listSessionTurns(
    userId: string,
    sessionId: string,
    limit = 50,
  ): Promise<readonly SessionTurnRecord[]> {
    const session = await this.getSession(userId, sessionId);
    if (!session) return [];
    return this.turns
      .filter((turn) => turn.sessionId === sessionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
      .slice(-limit);
  }

  async addSessionTurn(userId: string, turn: SessionTurnRecord): Promise<SessionTurnRecord> {
    const session = await this.getSession(userId, turn.sessionId);
    if (!session) throw new Error('session_not_found');
    this.turns.push(turn);
    return turn;
  }

  async listSessionItems(userId: string, sessionId: string): Promise<readonly SessionItemRecord[]> {
    const session = this.sessions.get(sessionId);
    if (!session || session.userId !== userId) return [];
    return this.items
      .filter((item) => item.sessionId === sessionId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  }

  async addSessionItems(
    userId: string,
    sessionId: string,
    items: readonly SessionItemRecord[],
  ): Promise<readonly SessionItemRecord[]> {
    const session = this.sessions.get(sessionId);
    if (!session || session.userId !== userId) throw new Error('session_not_found');
    const inserted: SessionItemRecord[] = [];
    for (const item of items) {
      if (
        this.items.some((entry) => entry.sessionId === sessionId && entry.itemId === item.itemId)
      ) {
        continue;
      }
      this.items.push(item);
      inserted.push(item);
    }
    return inserted;
  }

  async addXpEvent(event: XpEventRecord): Promise<void> {
    const exists = this.xpEvents.some(
      (entry) =>
        entry.userId === event.userId &&
        entry.profileId === event.profileId &&
        entry.sourceType === event.sourceType &&
        entry.sourceId === event.sourceId &&
        entry.reason === event.reason,
    );
    if (!exists) this.xpEvents.push(event);
  }

  async listXpEvents(userId: string, since: string): Promise<readonly XpEventRecord[]> {
    return this.xpEvents.filter((event) => event.userId === userId && event.createdAt >= since);
  }

  async getActivityHistory(userId: string, timeZone: string): Promise<ActivityHistory> {
    const day = (at: string): string => dayKey(new Date(at), timeZone);
    const events = this.xpEvents.filter((event) => event.userId === userId);
    const conversations = [...this.sessions.values()].filter(
      (session) => session.userId === userId && session.kind === 'conversation',
    );
    const ids = new Set(conversations.map((session) => session.id));
    const unique = (days: readonly string[]): string[] => [...new Set(days)].sort();
    const conversationDays = unique([
      ...conversations.flatMap((session) =>
        session.turns > 0 && session.startedAt ? [day(session.startedAt)] : [],
      ),
      ...this.turns
        .filter((turn) => turn.role === 'user' && ids.has(turn.sessionId))
        .map((turn) => day(turn.createdAt)),
    ]);
    return {
      totalXp: events.reduce((sum, event) => sum + event.amount, 0),
      activeDays: unique([
        ...this.attempts
          .filter((attempt) => attempt.userId === userId)
          .map((attempt) => day(attempt.createdAt)),
        ...events
          .filter((event) => event.sourceType === 'word' || event.sourceType === 'saved_phrase')
          .map((event) => day(event.createdAt)),
        ...conversationDays,
      ]),
      conversationDays,
      repairDays: events
        .filter((event) => event.reason === 'streak_repair')
        .map((event) => event.sourceId),
    };
  }

  async listErrorEventsSince(userId: string, since: string): Promise<readonly ErrorEventRecord[]> {
    return this.errorEvents.filter(
      (event): event is ErrorEventRecord =>
        event !== null &&
        event !== undefined &&
        event.userId === userId &&
        event.createdAt >= since,
    );
  }

  async listAttemptsSince(userId: string, since: string): Promise<readonly AttemptRecord[]> {
    return this.attempts.filter(
      (attempt) => attempt.userId === userId && attempt.createdAt >= since,
    );
  }

  async listSessionAttempts(userId: string, sessionId: string): Promise<readonly AttemptRecord[]> {
    return this.attempts.filter(
      (attempt) => attempt.userId === userId && attempt.sessionId === sessionId,
    );
  }

  async listPracticeSince(userId: string, since: string): Promise<readonly PracticeRecord[]> {
    return this.practice.filter((entry) => entry.userId === userId && entry.createdAt >= since);
  }

  async listSessionHistory(
    userId: string,
    query: SessionHistoryQuery,
  ): Promise<readonly SessionHistoryRecord[]> {
    return [...this.sessions.values()]
      .flatMap((session) => {
        const { startedAt } = session;
        const listed =
          session.userId === userId &&
          session.profileId === query.profileId &&
          session.deletedAt === null &&
          session.turns > 0;
        if (!listed || !startedAt || (query.before && startedAt >= query.before)) return [];
        const attempts = this.attempts.filter((attempt) => attempt.sessionId === session.id);
        return [
          {
            id: session.id,
            kind: session.kind,
            status: session.status,
            scenarioId: session.scenarioId ?? null,
            startedAt,
            endedAt: session.endedAt,
            turns: session.turns,
            answered: attempts.length,
            correct: attempts.filter((attempt) => attempt.correct).length,
            confidence: this.outcomes.get(session.id)?.confidence ?? null,
          },
        ];
      })
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id.localeCompare(a.id))
      .slice(0, query.limit);
  }

  async getConversationOutcome(
    userId: string,
    sessionId: string,
  ): Promise<ConversationOutcomeRecord | null> {
    const outcome = this.outcomes.get(sessionId);
    return outcome?.userId === userId ? outcome : null;
  }

  async listConversationOutcomesSince(
    userId: string,
    since: string,
  ): Promise<readonly ConversationOutcomeRecord[]> {
    return [...this.outcomes.values()].filter(
      (outcome) => outcome.userId === userId && outcome.createdAt >= since,
    );
  }

  async recordConversationReport(input: RecordConversationReportInput): Promise<boolean> {
    const existing = this.outcomes.get(input.sessionId);
    if (existing?.report) return false;
    this.outcomes.set(input.sessionId, {
      sessionId: input.sessionId,
      userId: input.userId,
      report: input.report,
      confidence: existing?.confidence ?? null,
      createdAt: existing?.createdAt ?? input.at,
      updatedAt: input.at,
    });
    if (input.skillState) {
      this.skillStates.set(`${input.userId}:${input.skillState.skillId}`, input.skillState);
    }
    for (const { lastErrorAt: _lastErrorAt, ...concept } of input.conceptStates) {
      this.conceptStates.set(`${input.userId}:${concept.conceptId}`, concept);
    }
    this.errorEvents.push(...input.errorEvents);
    return true;
  }

  async setConversationConfidence(
    userId: string,
    sessionId: string,
    confidence: number,
    at: string,
  ): Promise<void> {
    const existing = this.outcomes.get(sessionId);
    this.outcomes.set(sessionId, {
      sessionId,
      userId,
      report: existing?.report ?? null,
      confidence,
      createdAt: existing?.createdAt ?? at,
      updatedAt: at,
    });
  }

  async listAttemptedItemIds(userId: string): Promise<readonly string[]> {
    const own = this.attempts.filter((attempt) => attempt.userId === userId);
    return [...new Set(own.map((attempt) => attempt.itemId))];
  }

  async addErrorEvent(event: ErrorEventRecord): Promise<void> {
    this.errorEvents.push(event);
  }

  async skipSessionItem(userId: string, sessionItemId: string, at: string): Promise<void> {
    const index = this.items.findIndex((item) => item.id === sessionItemId);
    const current = this.items[index];
    const session = current ? this.sessions.get(current.sessionId) : undefined;
    if (!current || current.status !== 'pending' || session?.userId !== userId) return;
    this.items[index] = { ...current, status: 'skipped', answeredAt: at };
  }

  async recordAttempt(input: RecordAttemptInput): Promise<void> {
    this.attempts.push(input.attempt);
    if (input.errorEvent) this.errorEvents.push(input.errorEvent);
    if (input.xpEvent) void this.addXpEvent(input.xpEvent);
    if (input.sessionItemId && input.sessionItemStatus) {
      const index = this.items.findIndex((item) => item.id === input.sessionItemId);
      const current = this.items[index];
      if (current) {
        this.items[index] = {
          ...current,
          status: input.sessionItemStatus,
          answeredAt: input.sessionItemAnsweredAt ?? input.attempt.createdAt,
        };
      }
    }
    if (input.skillState) {
      this.skillStates.set(
        `${input.skillState.userId}:${input.skillState.skillId}`,
        input.skillState,
      );
    }
    if (input.conceptState) {
      const { lastErrorAt: _lastErrorAt, ...concept } = input.conceptState;
      this.conceptStates.set(`${concept.userId}:${concept.conceptId}`, concept);
      this.practice.push({
        userId: input.attempt.userId,
        conceptId: concept.conceptId,
        correct: input.attempt.correct,
        createdAt: input.attempt.createdAt,
      });
    }
    if (input.srsCard) {
      this.setSrsCard(input.srsCard);
    }
    if (input.srsReview) {
      this.reviews.push(input.srsReview);
    }
  }

  async getSkillState(userId: string, skillId: string): Promise<SkillStateRecord | null> {
    return this.skillStates.get(`${userId}:${skillId}`) ?? null;
  }

  async getConceptState(userId: string, conceptId: string): Promise<ConceptStateRecord | null> {
    return this.conceptStates.get(`${userId}:${conceptId}`) ?? null;
  }

  async listConceptStates(userId: string): Promise<readonly ConceptStateRecord[]> {
    return [...this.conceptStates.values()].filter((state) => state.userId === userId);
  }

  async listRecentScenarioIds(userId: string, since: string): Promise<readonly string[]> {
    const ids = [...this.sessions.values()]
      .filter(
        (session) =>
          session.userId === userId &&
          session.kind === 'conversation' &&
          session.createdAt >= since,
      )
      .flatMap((session) => (session.scenarioId ? [session.scenarioId] : []));
    return [...new Set(ids)];
  }

  async countConversationTurnsSince(userId: string, since: string): Promise<number> {
    const sessionIds = new Set(
      [...this.sessions.values()]
        .filter((session) => session.userId === userId && session.kind === 'conversation')
        .map((session) => session.id),
    );
    return this.turns.filter(
      (turn) => turn.role === 'user' && sessionIds.has(turn.sessionId) && turn.createdAt >= since,
    ).length;
  }

  async findSrsCard(
    userId: string,
    profileId: string,
    sourceType: SrsSourceType,
    sourceId: string,
    cardType: SrsCardType,
  ): Promise<SrsCardRecord | null> {
    return (
      [...this.cards.values()].find(
        (card) =>
          card.userId === userId &&
          card.profileId === profileId &&
          card.sourceType === sourceType &&
          card.sourceId === sourceId &&
          card.cardType === cardType,
      ) ?? null
    );
  }

  async listDueSrsCards(
    userId: string,
    profileId: string,
    now: string | Date,
    limit: number,
  ): Promise<readonly SrsCardRecord[]> {
    const timestamp = now instanceof Date ? now.toISOString() : now;
    return [...this.cards.values()]
      .filter(
        (card) =>
          card.userId === userId &&
          card.profileId === profileId &&
          !card.suspended &&
          card.deletedAt === null &&
          card.sourceType !== 'word' &&
          card.sourceType !== 'saved_phrase' &&
          card.dueAt <= timestamp,
      )
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .slice(0, limit);
  }

  async listCards(
    userId: string,
    profileId: string,
    sourceType: SrsSourceType,
  ): Promise<readonly SrsCardRecord[]> {
    return [...this.cards.values()].filter(
      (card) =>
        card.userId === userId &&
        card.profileId === profileId &&
        card.sourceType === sourceType &&
        card.deletedAt === null,
    );
  }

  async upsertSrsCard(record: SrsCardRecord): Promise<SrsCardRecord> {
    return this.setSrsCard(record);
  }

  private setSrsCard(record: SrsCardRecord): SrsCardRecord {
    const existing = [...this.cards.values()].find(
      (card) =>
        card.userId === record.userId &&
        card.profileId === record.profileId &&
        card.sourceType === record.sourceType &&
        card.sourceId === record.sourceId &&
        card.cardType === record.cardType,
    );
    const saved = existing ? { ...record, id: existing.id, createdAt: existing.createdAt } : record;
    this.cards.set(saved.id, saved);
    return saved;
  }

  async recordSrsReview(record: SrsReviewRecord): Promise<void> {
    this.reviews.push(record);
  }
}
