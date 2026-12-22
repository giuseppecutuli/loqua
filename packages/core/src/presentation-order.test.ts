import { describe, expect, it } from 'vitest';

import { presentOptions, presentWordBank } from './presentation-order.js';

const options = ['a', 'b', 'c', 'd'].map((id) => ({ id, text: `option ${id}` }));

describe('presentOptions', () => {
  it('keeps every option and is stable for an item', () => {
    const first = presentOptions(options, 'item-1');
    expect([...first].sort((l, r) => l.id.localeCompare(r.id))).toEqual(options);
    expect(presentOptions(options, 'item-1')).toEqual(first);
  });

  it('spreads the authored first option evenly over the four positions', () => {
    const counts = [0, 0, 0, 0];
    for (let index = 0; index < 2000; index += 1) {
      const position = presentOptions(options, `bank.grammar.item.${index}`).findIndex(
        (option) => option.id === 'a',
      );
      counts[position] = (counts[position] ?? 0) + 1;
    }
    for (const count of counts) {
      expect(count / 2000).toBeGreaterThan(0.2);
      expect(count / 2000).toBeLessThan(0.3);
    }
  });

  it('keeps the "no mistake" choice last in error-spotting items', () => {
    const spotting = [
      { id: 'a', text: 'No mistake' },
      { id: 'b', text: 'know → knew' },
      { id: 'c', text: 'would → will' },
    ];
    for (let index = 0; index < 20; index += 1) {
      expect(presentOptions(spotting, `s${index}`).at(-1)?.id).toBe('a');
    }
  });
});

describe('presentWordBank', () => {
  it('keeps duplicated tokens and never shows the solution', () => {
    const tokens = ['The', 'café', 'is', 'on', 'the', 'corner', 'of', 'the', 'street'];
    for (let index = 0; index < 50; index += 1) {
      const bank = presentWordBank(tokens, 'The café is on the corner of the street.', `w${index}`);
      expect([...bank].sort()).toEqual([...tokens].sort());
      expect(bank).not.toEqual(tokens);
    }
    for (let index = 0; index < 50; index += 1) {
      expect(presentWordBank(['I', 'agree'], 'I agree.', `t${index}`)).toEqual(['agree', 'I']);
    }
  });
});
