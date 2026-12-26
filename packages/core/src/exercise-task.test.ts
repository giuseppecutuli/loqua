import { describe, expect, it } from 'vitest';

import { describeExercise, taskBrief } from './exercise-task.js';

const typed = { type: 'transformation', answerMode: 'text' } as const;
const spotting = { type: 'error_spotting' } as const;

describe('describeExercise', () => {
  it('tells a gap to choose from a gap to type, and takes the word to use out of the sentence', () => {
    expect(describeExercise({ type: 'cloze', prompt: 'She ___ late.' })).toEqual({
      kind: 'choose_word',
      passage: null,
      sentence: 'She ___ late.',
      question: null,
      cue: null,
    });
    expect(
      describeExercise({
        type: 'cloze',
        answerMode: 'text',
        prompt: 'It was a difficult ___, but I think I chose well. (DECIDE)',
      }),
    ).toMatchObject({
      kind: 'type_word',
      sentence: 'It was a difficult ___, but I think I chose well.',
      cue: 'DECIDE',
    });
  });

  it('separates the request from the sentence to rewrite', () => {
    expect(
      describeExercise({ ...typed, prompt: 'Say the same with "have to": "I must work."' }),
    ).toMatchObject({
      kind: 'rewrite',
      question: 'Say the same with "have to":',
      sentence: 'I must work.',
    });
    expect(
      describeExercise({ ...typed, prompt: 'Imagine the opposite: "I failed." (If...)' }),
    ).toMatchObject({ sentence: 'I failed.', cue: 'If...' });
  });

  it('finds the sentence to rewrite without quotation marks too', () => {
    const task = describeExercise({
      ...typed,
      prompt: 'Start with "Never": I have never seen it.',
    });
    expect(task).toMatchObject({
      question: 'Start with "Never":',
      sentence: 'I have never seen it.',
    });
    expect(taskBrief(task, 'Comincia con "Never": Non l\'ho mai visto.')).toBe(
      'Comincia con "Never"',
    );
  });

  it('shows a notice or a conversation apart from its question, whichever comes first', () => {
    const read = (prompt: string) => describeExercise({ type: 'reading_mcq', prompt });
    expect(read("Read the notice: 'Closed on Monday.' When is it closed?")).toMatchObject({
      kind: 'read',
      passage: 'Closed on Monday.',
      question: 'When is it closed?',
    });
    expect(
      read('Read the conversation. What does Ben want?\n\nAnn: Tea?\nBen: Coffee, please.'),
    ).toMatchObject({
      passage: 'Ann: Tea?\nBen: Coffee, please.',
      question: 'What does Ben want?',
    });
  });

  it('keeps apostrophes inside a quoted sentence', () => {
    expect(
      describeExercise({
        ...spotting,
        prompt: "Find the mistake: 'She go to bed at ten o'clock every night.'",
      }),
    ).toMatchObject({
      kind: 'find_mistake',
      sentence: "She go to bed at ten o'clock every night.",
    });
  });

  it('knows a mistake to find however it is called', () => {
    const prompt = 'Find the sentence with a past simple error.';
    expect(describeExercise({ ...spotting, prompt }).kind).toBe('find_mistake');
  });

  it('leaves a prompt with two quotations whole', () => {
    const prompt = "Find the mistake: 'Actually I live here.' The speaker means 'now'.";
    expect(describeExercise({ ...spotting, prompt })).toMatchObject({
      question: prompt,
      sentence: null,
    });
  });

  it('shows the text to read apart from its question', () => {
    expect(
      describeExercise({
        type: 'reading_mcq',
        prompt: 'Scenario: You are late.\n\nQuestion: What do you say?',
      }),
    ).toMatchObject({ kind: 'read', passage: 'You are late.', question: 'What do you say?' });
  });

  it('puts a remark before the question about it', () => {
    expect(
      describeExercise({
        type: 'listening_mcq',
        audioText: 'audio',
        prompt: '"I\'ve got a lot on…" What does the speaker mean?',
      }),
    ).toMatchObject({
      kind: 'listen',
      sentence: "I've got a lot on…",
      question: 'What does the speaker mean?',
    });
  });

  it('keeps only the topic of a word order, dictation or speaking task', () => {
    expect(
      describeExercise({
        type: 'word_order',
        answerMode: 'order',
        prompt: 'Put the words in order: inviting a friend.',
      }),
    ).toMatchObject({ kind: 'order_words', question: 'Inviting a friend' });
    expect(
      describeExercise({
        type: 'word_order',
        answerMode: 'order',
        prompt: 'Put the words in the correct order.',
      }).question,
    ).toBeNull();
    expect(
      describeExercise({
        type: 'roleplay',
        answerMode: 'speak',
        prompt: 'Say it out loud: introduce yourself: your name and your job.',
      }),
    ).toMatchObject({ kind: 'speak', question: 'Introduce yourself: your name and your job.' });
  });
});

describe('taskBrief', () => {
  it('translates the request but not the sentence to work on', () => {
    const task = describeExercise({ ...typed, prompt: 'Correct the sentence: "I have 30 years."' });
    expect(taskBrief(task, 'Correggi la frase: "I have 30 years." (Ho 30 anni.)')).toBe(
      'Correggi la frase',
    );
  });

  it('translates what to say and what to write', () => {
    const speak = describeExercise({
      type: 'roleplay',
      answerMode: 'speak',
      prompt: 'Say it out loud: thank a friend.',
    });
    expect(taskBrief(speak, 'Dillo ad alta voce: ringrazia un amico.')).toBe('Ringrazia un amico.');
  });

  it('leaves a question on a text to the learner', () => {
    const read = describeExercise({ type: 'reading_mcq', prompt: 'Text: Hi. Question: Who?' });
    expect(taskBrief(read, 'Testo: Ciao. Domanda: Chi?')).toBeNull();
  });
});
