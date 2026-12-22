import { describe, expect, it } from 'vitest';

import { createPackBuilder } from '../src/bank/builder.js';
import { listeningItems, parseGap, readingItems, wordGaps } from '../src/bank/compact.js';
import { CONCEPTS } from '../src/knowledge-graph.js';

const builder = createPackBuilder({
  idPrefix: 't',
  tag: 't',
  register: 'neutral',
  concepts: CONCEPTS,
});

describe('compact authoring', () => {
  it('reads a gap line and rejects a malformed one', () => {
    expect(parseGap('+fog/mist | snow ; ice | The ___ hid the road. | thick cloud')).toEqual({
      typed: true,
      answers: ['fog', 'mist'],
      wrong: ['snow', 'ice'],
      prompt: 'The ___ hid the road.',
      note: 'thick cloud',
      clue: null,
    });
    expect(() => parseGap('fog | snow ; ice | No gap here. | cloud')).toThrow('malformed');
  });

  it('builds typed and multiple choice gaps with a clue', () => {
    const [typed, choice] = wordGaps(
      builder,
      builder.concept('en.vocab.travel', 'travel'),
      'travel',
      `+fog | snow ; ice | The ___ hid the road. | thick cloud
       storm | sun ; heat | The ___ broke a window. | very bad weather`,
    );
    expect(typed).toMatchObject({
      answerMode: 'text',
      options: [{ id: 'a', text: 'fog' }],
      choices: ['fog', 'snow', 'ice'],
      clue: 'It means: thick cloud.',
    });
    expect(choice?.answerMode).toBeUndefined();
    expect(choice?.options.find((option) => option.id === choice.correctOptionId)?.text).toBe(
      'storm',
    );
  });

  it('keeps a text or a recording with each of its questions', () => {
    const entry = {
      topic: 'x',
      text: 'Tom left.',
      questions: 'Who left? | Tom ; Ann ; Sam | It says so.',
    };
    const reading = readingItems(builder, builder.concept('en.read.short_messages', 'r'), [entry]);
    expect(reading[0]?.prompt).toBe('Passage: Tom left.\n\nQuestion: Who left?');
    const listening = listeningItems(
      builder,
      builder.concept('en.list.routine_conversation', 'l'),
      [entry],
    );
    expect(listening[0]).toMatchObject({ audioText: 'Tom left.', prompt: 'Who left?' });
  });
});
