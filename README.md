# Power Calculator

React + TypeScript + Vite による累乗計算アプリケーションです。

BigInt を活用し、標準の Number 型では扱えない巨大な整数の累乗計算を高精度に実行します。

公開 URL: https://power-calculator-beige.vercel.app

---

## 技術スタック

* React
* TypeScript
* Vite
* Tailwind CSS
* BigInt
* ESLint
* Vitest

Node.js は 22.13 以上の 22 系、24 系、または 26 以上が必要です。

---

## ディレクトリ構成

```text
power-calculator/
├── public/            # favicon など
├── src/
│   ├── components/    # UIコンポーネント
│   ├── utils/         # 計算ロジックとテスト
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── package.json
├── vite.config.ts
└── README.md
```

---

## セットアップ

### 1. 依存関係インストール

```bash
npm install
```

### 2. 開発サーバ起動

```bash
npm run dev
```

デフォルト

```text
http://localhost:5173
```

---

## ビルド

```bash
npm run build
```

ビルド成果物は

```text
dist/
```

へ出力されます。

---

## テストと lint

```bash
npm test
npm run lint
```

---

## 動作フロー

1. 入力値を検証
2. 計算結果の推定桁数を確認
3. 安全な範囲内で累乗計算を実行
4. 結果を整形
5. 概算値・桁数・計算結果を表示

---

## 計算仕様

### 整数同士の計算

整数同士の累乗計算は BigInt を使用し、高精度な計算を行います。

### 小数・負の指数

小数や負の指数を含む場合は Number による計算へフォールバックします。

### 大規模計算の制限

ブラウザのフリーズを防ぐため、結果が極端に大きくなる計算は制限されます。

---

## 仕様・制限事項

* 指数の範囲は絶対値 1,000,000 以内
* 計算結果が約10万桁を超える場合は実行を制限
* 正確な値の表示は先頭10,000文字まで
* 整数および小数の計算に対応
* 虚数計算には非対応

---

## デプロイ

Vercel を想定しています。

GitHub リポジトリと連携することで、Push 時に自動ビルド・自動デプロイが実行されます。

---

## 開発メモ

* 累乗計算ロジックは `src/utils` に集約する
* UI コンポーネントは `src/components` に配置する
* 状態管理は `src/App.tsx` を起点に行う
* 巨大数計算に関する制約変更時は桁数判定ロジックも合わせて確認する
