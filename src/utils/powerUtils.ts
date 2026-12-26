// src/utils/powerUtils.ts
// 累乗計算のロジックを担当するユーティリティ関数

export interface CalculationResult {
  /** 正確な値。整数どうしで指数が0以上のときだけ入り、10,000文字を超える分は省略する */
  exact: string | null;
  /** 概算値。正確な値が20桁以下なら、その値をそのまま入れる */
  exponential: string;
  /** 整数部分の桁数。絶対値が1未満なら0 */
  digits: number;
}

// これより絶対値が小さい数は、Number では有効桁数が減るか0になる
const MIN_NORMAL = 2 ** -1022;

const INFINITY_PATTERN = /^[+-]?Infinity$/;

// 0 でない10進数の文字列から、絶対値の常用対数を求める。
// Number で正しく表せない大きさのときは、先頭の数字と桁の位置から計算する
const log10Abs = (str: string, num: number): number => {
  const abs = Math.abs(num);
  const match = /^[+-]?(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(str);
  if (!match || (abs >= MIN_NORMAL && abs !== Infinity)) return Math.log10(abs);

  const [, integerPart, fractionPart, exponentPart = "0"] = match;
  const mantissa = integerPart + fractionPart;
  const first = mantissa.search(/[1-9]/);
  const leading = Number(`${mantissa[first]}.${mantissa.slice(first + 1, first + 18)}`);
  return Math.log10(leading) + integerPart.length - 1 - first + Number(exponentPart);
};

// 整数を16桁に四捨五入した指数表記にする（Number の toExponential(15) と同じ形）
const formatInteger = (value: string): string => {
  const sign = value.startsWith("-") ? "-" : "";
  const abs = value.replace("-", "");
  let exponent = abs.length - 1;
  let head = (BigInt(abs.slice(0, 16)) + (abs[16] >= "5" ? 1n : 0n)).toString();
  if (head.length > 16) {
    head = head.slice(0, 16);
    exponent += 1;
  }
  return `${sign}${head[0]}.${head.slice(1)}e+${exponent}`;
};

// 常用対数から指数表記を作る。対数の誤差を考え、9桁に留める
const formatFromLog10 = (log: number, sign: string): string => {
  let exponent = Math.floor(log);
  let mantissa = (10 ** (log - exponent)).toFixed(8);
  if (mantissa.startsWith("10")) {
    mantissa = "1.00000000";
    exponent += 1;
  }
  return `${sign}${mantissa}e${exponent < 0 ? "-" : "+"}${Math.abs(exponent)}`;
};

export const performCalculation = (baseStr: string, expStr: string): CalculationResult => {
  const bStr = baseStr.trim();
  const eStr = expStr.trim();

  // 空欄チェック
  if (!bStr || !eStr) {
    throw new Error("⚠️ 値を入力してください");
  }

  const bNum = Number(bStr);
  const eNum = Number(eStr);

  // 数値以外への対応
  if (isNaN(bNum) || isNaN(eNum) || INFINITY_PATTERN.test(bStr) || INFINITY_PATTERN.test(eStr)) {
    throw new Error("⚠️ 有効な数字を入力してください");
  }

  // 制限値のチェック1: 指数自体の絶対的な上限
  if (Math.abs(eNum) > 1000000) {
    throw new Error("⚠️ 許容範囲を超えています (指数は±1,000,000以内にしてください)");
  }

  // 小さすぎて Number では0になる数と、本当の0を区別する
  const isZeroBase = bNum === 0 && !/^[^e]*[1-9]/i.test(bStr);
  if (isZeroBase && eNum < 0) {
    throw new Error("⚠️ 0 の負の累乗は計算できません (0で割る計算になります)");
  }

  // 結果の絶対値の常用対数。底が0のときは使わない
  const resultLog = isZeroBase || eNum === 0 ? 0 : eNum * log10Abs(bStr, bNum);

  // 制限値のチェック2: 桁数によるフリーズ防止
  if (Math.abs(resultLog) > 100000) {
    throw new Error("⚠️ 許容範囲を超えています (計算結果が約10万桁を超えるため処理を制限しました)");
  }

  const isIntegerBase = /^-?\d+$/.test(bStr);
  const isIntegerExp = /^-?\d+$/.test(eStr);

  let exact: string | null = null;
  let exponential: string;
  let digits: number;

  // 底も指数も整数の場合のみ、BigIntで高精度計算を実施
  if (isIntegerBase && isIntegerExp && eNum >= 0) {
    const baseBig = BigInt(bStr);
    const expBig = BigInt(eStr);
    const resultBig = baseBig ** expBig;
    
    const fullExactStr = resultBig.toString();
    digits = fullExactStr.replace("-", "").length;

    // 指数表記の生成
    if (digits > 20) {
      exponential = formatInteger(fullExactStr);
    } else {
      exponential = fullExactStr;
    }

    // UIのフリーズを防ぐため、10,000文字で表示を打ち切る
    const MAX_DISPLAY_CHARS = 10000;
    exact = fullExactStr.length > MAX_DISPLAY_CHARS
      ? fullExactStr.slice(0, MAX_DISPLAY_CHARS) + "\n\n... (表示上限を超えるため以降省略)"
      : fullExactStr;

  } else {
    // 少数や負の指数の場合は標準のべき乗計算にフォールバック
    const isNegativeBase = bStr.startsWith("-") && !isZeroBase;
    if (isNegativeBase && !Number.isInteger(eNum)) {
      throw new Error("⚠️ 虚数となる計算は現在のバージョンではサポートされていません");
    }

    const res = bNum ** eNum;
    const isBaseRepresentable =
      isZeroBase || (Math.abs(bNum) >= MIN_NORMAL && Number.isFinite(bNum));

    const isTooLarge = isBaseRepresentable
      ? !Number.isFinite(res)
      : resultLog >= Math.log10(Number.MAX_VALUE);

    if (isTooLarge) {
      throw new Error("⚠️ 計算エラー: INFINITY (計算結果が大きすぎます)");
    }

    if (isZeroBase || eNum === 0 || (isBaseRepresentable && Math.abs(res) >= MIN_NORMAL)) {
      exponential = res.toExponential(15);
    } else {
      // 底か結果が Number で正しく表せないときは、対数から概算する
      const sign = isNegativeBase && eNum % 2 !== 0 ? "-" : "";
      exponential = formatFromLog10(resultLog, sign);
    }

    // 概算桁数の計算 (0の境界値問題に対応)
    if (isZeroBase) {
      digits = 1;
    } else {
      digits = resultLog >= 0 ? Math.floor(resultLog) + 1 : 0;
    }
  }

  return { exact, exponential, digits };
};