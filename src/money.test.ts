import { describe, expect, it } from 'vitest';
import { applyKey, displayAmount, formatUAH, parseAmount, parseLoose } from './money';

const NB = ' ';

describe('formatUAH', () => {
  it('groups thousands and keeps two decimals', () => {
    expect(formatUAH(1245.6)).toBe(`1${NB}245,60${NB}₴`);
    expect(formatUAH(96)).toBe(`96,00${NB}₴`);
    expect(formatUAH(18420.5)).toBe(`18${NB}420,50${NB}₴`);
  });
  it('rounds floating point noise', () => {
    expect(formatUAH(0.1 + 0.2)).toBe(`0,30${NB}₴`);
  });
});

describe('applyKey', () => {
  it('appends digits and drops a leading zero', () => {
    expect(applyKey('', '3')).toBe('3');
    expect(applyKey('0', '5')).toBe('5');
    expect(applyKey('35', '0')).toBe('350');
  });
  it('accepts one comma only, starting with 0 when empty', () => {
    expect(applyKey('', ',')).toBe('0,');
    expect(applyKey('3,5', ',')).toBe('3,5');
  });
  it('limits decimals to two and integer part to 7 digits', () => {
    expect(applyKey('3,55', '1')).toBe('3,55');
    expect(applyKey('1234567', '8')).toBe('1234567');
  });
  it('erases the last character and survives an empty value', () => {
    expect(applyKey('350', '⌫')).toBe('35');
    expect(applyKey('', '⌫')).toBe('');
  });
  it('ignores unknown keys', () => {
    expect(applyKey('12', 'x')).toBe('12');
  });
});

describe('parseAmount / displayAmount', () => {
  it('parses comma decimals', () => {
    expect(parseAmount('350,5')).toBe(350.5);
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('0,')).toBe(0);
  });
  it('shows what was typed with grouped thousands', () => {
    expect(displayAmount('')).toBe('0');
    expect(displayAmount('1245,6')).toBe(`1${NB}245,6`);
    expect(displayAmount('350,00')).toBe('350,00');
  });
});

describe('parseLoose', () => {
  it.each([['₴1,245.60', 1245.6], ['1 245,60 ₴', 1245.6], ['96', 96], ['UAH 1.850,00', 1850], ['249,5', 249.5], ['abc', 0]])('%s → %d', (input, out) => {
    expect(parseLoose(input)).toBe(out);
  });
});
