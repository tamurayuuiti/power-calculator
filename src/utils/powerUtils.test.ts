import { describe, expect, it } from 'vitest';
import { performCalculation } from './powerUtils';

describe('整数どうしの累乗', () => {
  it('20桁以下は、概算値にも正確な値をそのまま入れる', () => {
    expect(performCalculation('2', '10')).toEqual({ exact: '1024', exponential: '1024', digits: 4 });
  });

  it('Number で表せない大きさでも、正確な値と桁数を返す', () => {
    const result = performCalculation('2', '100');
    expect(result.exact).toBe('1267650600228229401496703205376');
    expect(result.digits).toBe(31);
    expect(result.exponential).toMatch(/^1\.26765060022822\d+e\+30$/);
  });

  it.each([
    ['-3', '3', '-27', 2],
    ['-3', '4', '81', 2],
    ['0', '5', '0', 1],
    ['0', '0', '1', 1],
    ['7', '0', '1', 1],
  ])('%s の %s 乗は %s', (base, exponent, exact, digits) => {
    expect(performCalculation(base, exponent)).toMatchObject({ exact, digits });
  });

  it('負の数を奇数乗すると、概算値にも符号が付き、桁数には数えない', () => {
    const result = performCalculation('-10', '21');
    expect(result.exponential).toMatch(/^-1\.0+e\+21$/);
    expect(result.digits).toBe(22);
  });

  it('前後の空白を無視する', () => {
    expect(performCalculation(' 2 ', ' 3 ').exact).toBe('8');
  });

  it('10,000文字を超える分は省略し、桁数は全体を数える', () => {
    const result = performCalculation('10', '10000');
    const [shown, note] = result.exact!.split('\n\n');
    expect(shown).toHaveLength(10000);
    expect(note).toContain('省略');
    expect(result.digits).toBe(10001);
  });

  it('ちょうど10,000文字なら省略しない', () => {
    expect(performCalculation('10', '9999').exact).toBe(`1${'0'.repeat(9999)}`);
  });
});

describe('小数や負の指数を含む累乗', () => {
  it.each([
    ['2', '-2', 0.25, 0],
    ['1.5', '2', 2.25, 1],
    ['2', '0.5', Math.SQRT2, 1],
    ['-2.5', '3', -15.625, 2],
  ])('%s の %s 乗は概算値だけを返す', (base, exponent, value, digits) => {
    const result = performCalculation(base, exponent);
    expect(result.exact).toBeNull();
    expect(Number(result.exponential)).toBeCloseTo(value, 12);
    expect(result.digits).toBe(digits);
  });
});

describe('計算できない入力', () => {
  it.each([
    ['底が空', '', '2', '値を入力してください'],
    ['指数が空白だけ', '2', ' ', '値を入力してください'],
    ['数字でない', 'abc', '2', '有効な数字を入力してください'],
    ['指数が上限を超える', '1', '1000001', '±1,000,000以内'],
    ['指数が下限を下回る', '1', '-1000001', '±1,000,000以内'],
    ['結果が約10万桁を超える', '10', '100001', '約10万桁を超える'],
    ['虚数になる', '-2', '0.5', '虚数'],
    ['Number の範囲を超える', '1.5', '5000', '計算結果が大きすぎます'],
  ])('%s', (_name, base, exponent, message) => {
    expect(() => performCalculation(base, exponent)).toThrow(message);
  });

  it('上限ちょうどは計算できる', () => {
    expect(performCalculation('1', '1000000').exact).toBe('1');
    expect(performCalculation('10', '100000').digits).toBe(100001);
  });
});
