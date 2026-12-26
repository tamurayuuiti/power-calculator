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

  it('概算値は16桁に四捨五入する', () => {
    expect(performCalculation('2', '100').exponential).toBe('1.267650600228229e+30');
    expect(performCalculation('3', '50').exponential).toBe('7.178979876918526e+23');
    expect(performCalculation('12345678901234567', '2').exponential).toBe('1.524157875323883e+32');
    expect(performCalculation('123456789012345678901', '1').exponential).toBe('1.234567890123457e+20');
  });

  it('四捨五入で桁が上がるときは、概算値の指数も上げる', () => {
    const result = performCalculation('99999999999999999999', '2');
    expect(result.exponential).toBe('1.000000000000000e+40');
    expect(result.digits).toBe(40);
  });

  it('Number の範囲を超える底も計算できる', () => {
    const base = '9'.repeat(400);
    expect(performCalculation(base, '1')).toEqual({
      exact: base,
      exponential: '1.000000000000000e+400',
      digits: 400,
    });
    expect(performCalculation(`-${base}`, '2').digits).toBe(800);
    expect(performCalculation(base, '0').exact).toBe('1');
  });

  it('底が長くても、結果が約10万桁を超えるなら計算しない', () => {
    expect(() => performCalculation('9'.repeat(400), '251')).toThrow('約10万桁を超える');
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

describe('Number で表せない小ささや大きさを含む概算値', () => {
  it.each([
    ['2', '-2000', '8.70980982e-603'],
    ['-2', '-2001', '-4.35490491e-603'],
    ['10', '-400', '1.00000000e-400'],
    ['0.1', '400', '1.00000000e-400'],
    ['2', '-1074', '4.94065646e-324'],
    [`1${'0'.repeat(400)}`, '-1', '1.00000000e-400'],
    [`0.${'0'.repeat(399)}1`, '2', '1.00000000e-800'],
  ])('%s の %s 乗は0にせず、9桁の概算値を返す', (base, exponent, exponential) => {
    expect(performCalculation(base, exponent)).toEqual({ exact: null, exponential, digits: 0 });
  });

  it('底が Number の範囲を超えても、結果が範囲内なら概算値を返す', () => {
    expect(performCalculation(`1${'0'.repeat(400)}`, '0.5')).toEqual({
      exact: null,
      exponential: '1.00000000e+200',
      digits: 201,
    });
  });
});

describe('概算値の表記', () => {
  it.each([
    ['1.5', '100', /^4\.0656\d+e\+17$/],
    ['1.5', '2', /^2\.250+e\+0$/],
    ['2', '-2', /^2\.50+e-1$/],
  ])('%s の %s 乗の指数に、整数の結果と同じく符号を付ける', (base, exponent, pattern) => {
    expect(performCalculation(base, exponent).exponential).toMatch(pattern);
  });
});

describe('計算できない入力', () => {
  it.each([
    ['底が空', '', '2', '値を入力してください'],
    ['指数が空白だけ', '2', ' ', '値を入力してください'],
    ['数字でない', 'abc', '2', '有効な数字を入力してください'],
    ['底が Infinity', 'Infinity', '0', '有効な数字を入力してください'],
    ['指数が -Infinity', '2', '-Infinity', '有効な数字を入力してください'],
    ['0 の負の累乗', '0', '-1', '0 の負の累乗は計算できません'],
    ['小数で書いた 0 の負の累乗', '-0.0', '-0.5', '0 の負の累乗は計算できません'],
    ['指数が上限を超える', '1', '1000001', '±1,000,000以内'],
    ['指数が下限を下回る', '1', '-1000001', '±1,000,000以内'],
    ['結果が約10万桁を超える', '10', '100001', '約10万桁を超える'],
    ['虚数になる', '-2', '0.5', '虚数'],
    ['Number で0になるほど小さい負の底で、虚数になる', '-1e-400', '0.5', '虚数'],
    ['Number の範囲を超える', '1.5', '5000', '計算結果が大きすぎます'],
  ])('%s', (_name, base, exponent, message) => {
    expect(() => performCalculation(base, exponent)).toThrow(message);
  });

  it('上限ちょうどは計算できる', () => {
    expect(performCalculation('1', '1000000').exact).toBe('1');
    expect(performCalculation('10', '100000').digits).toBe(100001);
  });
});
