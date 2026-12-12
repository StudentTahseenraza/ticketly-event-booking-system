import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('joins cells with commas and rows with CRLF', () => {
    expect(toCsv([['a', 'b'], [1, 2]])).toBe('a,b\r\n1,2');
  });
  it('quotes cells with commas, quotes and newlines, doubling quotes', () => {
    expect(toCsv([['a,b', 'say "hi"', 'two\nlines']])).toBe('"a,b","say ""hi""","two\nlines"');
  });
  it('renders null and undefined as empty cells', () => {
    expect(toCsv([[null, undefined, 'x']])).toBe(',,x');
  });
  it('neutralises spreadsheet formulas in text cells', () => {
    expect(toCsv([['=SUM(A1)', '+1', '-1', '@cmd']])).toBe("'=SUM(A1),'+1,'-1,'@cmd");
  });
  it('leaves real negative numbers alone', () => {
    expect(toCsv([[-5]])).toBe('-5');
  });
});
