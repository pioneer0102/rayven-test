# RAYVEN On-Call Copilot (Theme A)

実務で使える「オンコール一次対応エージェント」です。  
PagerDuty / Datadog / StatusPage / Runbook を横断取得し、15分以内の初動アクションとSlack共有文面まで自動で提案します。

## 1. 課題との対応

- Theme A: AI APIを使ったAIエージェント開発
- TypeScript実装: ✅
- 任意LLM APIを直接利用: ✅ OpenAI API (`chat.completions`) を直接呼び出し
- Function Calling / Tool Use ループを自前実装: ✅
- UI: ✅ CLI / Web
- E2E動作: ✅
- AI API・アーキテクチャと選定理由: ✅ 本READMEに記載

歓迎要件:
- MCPサーバー実装: ✅ `src/mcp/server.ts`
- RAG活用: ✅ Runbookベクトル検索 (`src/rag/*`)
- 思考ログ可視化: ✅ `AGENT_DEBUG=true`
- エラーハンドリング/リトライ: ✅ `withRetry`, timeout, max-step制限
- CI: ✅ `.github/workflows/ci.yml`

## 2. 想定ユーザー・業務シナリオ

### 想定ユーザー
- SRE / Platform Engineer
- オンコール当番
- Incident Commander (IC)

### 想定シーン
- 深夜のアラート発生時に「状況把握 + 初動文面作成」を15分以内で完了する必要がある
- 監視情報が複数SaaSに分散し、情報収集に時間を浪費している

### このアプリが解決する課題
- 手作業の横断調査を削減
- 初動の抜け漏れを削減
- 共有文面の品質を平準化

## 3. なぜこの技術選定か

### LLM/API選定: OpenAI API
- ツール呼び出し仕様が安定しており、Function Calling ループを素直に実装しやすい
- Embeddings API でRAGを同一プロバイダで完結できる
- モデル切替が容易 (`OPENAI_MODEL`)

### ランタイム選定: Node.js
- 課題提出時の再現性重視 (CI/CD環境との相性)
- 標準Fetch + TypeScriptで外部API呼び出しをシンプルに実装可能

### 設計選定: 4層構成
- CLI層 (`src/index.ts`): 入出力責務
- Agent層 (`src/agent/*`): LLM対話・Tool Use制御
- Tool層 (`src/tools/*`): 外部システムI/O
- RAG層 (`src/rag/*`): Runbook索引・検索

目的は「ツール追加時に既存ロジックを壊しにくい拡張性」です。

## 4. アーキテクチャ図

```mermaid
flowchart TD
    U[On-call Engineer] --> C[CLI]
    U --> W[Web UI]
    C --> A[Agent Loop\nOpenAI Chat Completions]
    W --> A
    A --> T1[check_statuspage]
    A --> T2[list_pagerduty_incidents]
    A --> T3[search_datadog_events]
    A --> T4[search_runbook (RAG)]
    A --> T5[post_slack_draft]
    T1 --> X1[StatusPage API]
    T2 --> X2[PagerDuty API]
    T3 --> X3[Datadog API]
    T5 --> X4[Slack API]
    T4 --> V[(runbook vector index)]
```

## 5. セットアップ

### 前提
- Node.js 20+
- OpenAI API Key

### 手順
1. 依存インストール

```bash
npm install
```

2. 環境変数設定

```bash
copy .env.example .env
```

`.env` に最低限以下を設定:
- `OPENAI_API_KEY`

実運用で連携する場合:
- `PAGERDUTY_API_KEY`
- `DATADOG_API_KEY`
- `DATADOG_APP_KEY`
- `SLACK_BOT_TOKEN`
- `SLACK_CHANNEL_ID`

3. Runbookインデックス生成（RAG）

```bash
npm run index:runbooks
```

4. 実行

```bash
npm run dev -- "Datadogでapi latency異常が出ている。状況整理と初動文を作って"
```

5. Web UI起動（任意）

```bash
npm run web
```

ブラウザで `http://localhost:8787` を開き、プロンプトを入力して実行します。

## 6. 使い方

### 例1: 障害トリアージ

```bash
npm run dev -- "GitHub statusとPagerDutyを確認して影響範囲をまとめて"
```

### 例2: Slack初動文面の作成

```bash
npm run dev -- "api timeout障害の初動報告を作成してSlackに下書き投稿して"
```

### Web UIで使う

```bash
npm run web
```

起動後、画面の入力欄に指示を入れて `Run Agent` を押すと、CLIと同じエージェント結果が表示されます。

## 7. MCP対応

同じツール群をMCPサーバーとして公開できます。

```bash
npm run mcp
```

`src/mcp/server.ts` は Agentで使うツールレジストリをそのまま再利用しているため、実装の二重管理を回避しています。

## 8. 品質担保

```bash
npm run typecheck
npm run test
```

CIでは `typecheck + test` を実行。

## 9. 設計意図

- 実務で重要な「初動速度」を重視
- 単機能デモではなく、複数ツール協調を実装
- 失敗しやすい外部API呼び出しに対して timeout + retry + 最大ステップ制限を導入
- RAGにより組織固有手順（runbook）を参照可能にし、一般論回答を減らす

## 10. 実務投入を見据えた拡張計画

優先度順:
1. PagerDuty service単位フィルタと緊急度別分岐
2. Datadog monitor APIを追加し、イベントだけでなくモニター状態を併読
3. Slack thread更新・再通知の自動化
4. Incidentタイムラインの永続化 (SQLite/Neon)
5. アラートパターンごとの評価済みプロンプトテンプレート導入

## 11. 注意事項

- APIキーは `.env` で管理し、リポジトリにコミットしない
- 本提出物は機密情報を含まないサンプルrunbookで構成
