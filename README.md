# RAG vs Agentic Search デモ

同じ質問を **RAG** と **Agentic Search** の 2 方式に投げて、検索戦略と回答の違いを並べて確認するデモアプリ。

社内ナレッジ（架空の製品仕様・FAQ・障害履歴）に対して、両方式の挙動・強み・弱みをひと目で比較できます。

## このデモで分かること

3 つのプリセット質問で、典型的な違いを観察できます。

| プリセット | RAG | Agentic |
| --- | --- | --- |
| **単発ヒット** (Pro プランの料金は？) | ◎ 1 回の検索で十分 | ○ 同じ答えに辿り着くが過剰 |
| **多段ホップ** (3月の障害で影響範囲が広かった件と関連仕様) | ✗ 長文クエリで検索が破綻、「該当なし」 | ◎ クエリを分解・複数文書を横断 |
| **語彙ギャップ** (「サインイン」できない時) | ✗ 文書側は「ログイン」表記、ヒット 0 | ◎ LLM が同義語に書き換え再検索 |

要するに、**RAG は検索パイプラインが固定で失敗するとそこで終わる**のに対し、**Agentic はクエリ書き換え・複数ソース横断・反復検索**を LLM 自身が行います。

## 構成

- **Next.js 16** (App Router) + React 19
- **AI SDK v6** (`ai`, `@ai-sdk/react`, `@ai-sdk/openai-compatible`)
- LLM は **ローカル llama.cpp** に向ける構成（OpenAI 互換 API）。デフォルトは Gemma 4 e4b。AI Gateway や Anthropic 直叩きへの差し替えも `lib/model.ts` 1 ヶ所で可能。
- 検索バックエンドは埋め込みを使わない**シンプルなキーワード検索**（`lib/search.ts`）。RAG の弱点が分かりやすく出るよう敢えて素朴に作ってあります。

```
app/
  api/
    rag/route.ts        # 1回検索 → コンテキスト注入 → streamText
    agentic/route.ts    # streamText + searchDocs/readDoc tools + stepCountIs(8)
  page.tsx              # 同じ質問を両方に投げて結果を並べるUI
  types.ts
lib/
  corpus.ts             # 架空の社内文書 9 件 (仕様3 / FAQ3 / 障害履歴3)
  search.ts             # キーワード検索ユーティリティ
  model.ts              # LLM プロバイダー設定（環境変数で差し替え可能）
```

## セットアップ

### 1. 依存関係

```bash
npm install
```

### 2. LLM の準備

ローカルで llama.cpp を OpenAI 互換 API モードで起動しておきます（デフォルト `http://localhost:8080`）。tool calling を使うため、サーバ側で chat template が有効である必要があります。

任意のモデルで OK ですが、tool calling 品質が回答精度に直結します。手元では Gemma 4 e4b で動作確認済み。

### 3. 環境変数

`.env.local.example` をコピーして `.env.local` を作成:

```bash
cp .env.local.example .env.local
```

```dotenv
LLAMA_BASE_URL=http://localhost:8080/v1
LLAMA_MODEL=gemma-4-e4b-it-Q4_K_M.gguf  # llama.cpp 上のモデル ID
LLAMA_API_KEY=not-needed                 # llama.cpp が要求しないなら任意の文字列
```

### 4. 開発サーバ起動

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開くと、左に RAG・右に Agentic のパネルが並んだ比較画面が出ます。

## 使い方

1. 上部のプリセットボタン（「単発ヒット」「多段ホップ」「語彙ギャップ」）でテスト用質問を入力欄に流し込む
2. 「両方に投げる」を押すと、同じ質問が同時に両 API ルートへ送信される
3. 左ペイン（RAG）には**取得したチャンク**と回答が、右ペイン（Agentic）には**ツール呼び出しのステップ履歴**と回答が、ストリーミングで表示される

## 別の LLM プロバイダーを使いたい

`lib/model.ts` で `localModel` のエクスポートを差し替えるだけです。

```ts
// AI Gateway 経由の場合
import { gateway } from "ai";
export const localModel = gateway("anthropic/claude-haiku-4.5");

// Anthropic 直接の場合
import { anthropic } from "@ai-sdk/anthropic";
export const localModel = anthropic("claude-haiku-4-5");
```

クラウド LLM のほうが多段ホップでの推論精度は高くなります。Agentic 側の挙動を見比べたい場合に有効です。

## カスタマイズの入口

- **コーパスを増やす**: `lib/corpus.ts` に `Doc` を追記。
- **検索ロジックを差し替える**: `lib/search.ts` の `searchCorpus` を埋め込みベースに置き換えれば、RAG 側の品質が劇的に変わります（語彙ギャップに強くなる）。Agentic との差分の出方も変わるので、比較材料として面白い実験になります。
- **ツールを増やす**: `app/api/agentic/route.ts` の `tools` に `searchByCategory`, `listAllDocs`, 外部 Web 検索ツール などを追加すると、Agentic の表現力がさらに広がります。

## License

[MIT License](./LICENSE) © 2026 Takashi Matsumura
