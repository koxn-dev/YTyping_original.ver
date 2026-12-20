# FORGE TYPE on Cloudflare Workers

## 方針

- Next.js App RouterをOpenNextアダプター経由でCloudflare Workersに載せる。
- PostgreSQLは既存のSupabase/PostgreSQLを維持する。認証・ユーザー・譜面・ランキングのDBをD1へ一括移行しない。
- 専用D1の `forge-type-db` と `forge-type-data-api` は統計・ベストスコアのミラー用途として維持する。
- R2は既存のS3互換API経由で利用し、初回移行ではストレージ実装を大きく変更しない。

## バージョンと構成

- Next.js 16.4.3
- `@opennextjs/cloudflare` 1.21.2
- Wrangler 4.174.0
- pnpmの `allowBuilds` でWorkers runtimeの `workerd` スクリプトのみ明示的に許可
- Worker name: `forge-type`
- `keep_vars: true` を有効化し、Dashboard側で設定した非機密runtime variablesをWrangler deployで上書きしない。

Cloudflareは新しいNext.jsアプリではvinextを推奨している。一方、FORGE TYPEはBetter Auth、RSC、oRPC、next-intl、Postgres.jsなどを利用する既存のNext.js 16アプリなので、初回移行ではNext.js本体を維持するOpenNextを選択した。Workers上で機能互換性を確認した後、vinextの互換性チェックを行う。

## Cloudflare Workers Builds

Cloudflare DashboardでWorkers BuildsにGitHubリポジトリ `koxn-dev/YTyping_original.ver` を接続する。

| 項目 | 値 |
|---|---|
| Root directory | `/` |
| Production branch | `main` |
| Build command | `pnpm workers:build` |
| Deploy command | `pnpm exec wrangler deploy` |

手元からは `pnpm workers:preview` でWorkers互換プレビュー、`pnpm exec wrangler deploy --dry-run` で公開せずにWranglerのデプロイ設定を検証できる。`pnpm workers:deploy` は実際にデプロイするコマンドなので、本番環境のSecrets・DB接続・OAuth設定が完了してから実行する。

## 環境変数とSecrets

**Build variables and secrets** と **Worker settings → Variables and Secrets** の両方に、ビルド時・実行時に必要な値を設定する。値はGitへコミットしない。

主な必須値:

- `DATABASE_URL`: 既存PostgreSQLの接続URL。Supabaseを利用している場合はWorkersから到達できる接続先を設定する。
- `AUTH_SECRET`: Better Auth用の十分にランダムなシークレット。
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`
- `AUTH_DISCORD_ID` / `AUTH_DISCORD_SECRET`
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME`

任意の機能で使う値:

- `GCP_AUTH_KEY`: YouTube情報取得・Geminiによる譜面情報生成。
- `SUDACHI_API_KEY` / `SUDACHI_API_URL`: 読み変換。
- `YAHOO_APP_ID`: Yahoo!読み変換。
- `DISCORD_WEBHOOK_URL`: 運営通知。
- `FORGE_TYPE_D1_API_URL` / `FORGE_TYPE_D1_API_SECRET`: D1統計ミラー。D1 API側のSecretを設定した後にのみ有効化する。

Wrangler設定の `VERCEL_ENV=production` と `VERCEL_PROJECT_PRODUCTION_URL` は、既存の環境判定とBetter Authの公開URLを維持するための互換変数であり、Vercelを使うという意味ではない。公開ホストをカスタムドメインに変える場合は `VERCEL_PROJECT_PRODUCTION_URL` を更新し、OAuth Redirect URIも更新する。

OAuth Redirect URI:

- Google: `https://forge-type.study-eval-demo.workers.dev/api/auth/callback/google`
- Discord: `https://forge-type.study-eval-demo.workers.dev/api/auth/callback/discord`

## 既知の互換性注意点

- 現在の `src/proxy.ts` はセッション確認のためNode.js runtimeを使う。OpenNextのビルドではNode.js middleware supportがexperimentalである旨の警告が出る。ビルド成功だけでは実リクエストの互換性を保証しないため、Preview環境で未ログイン・ログイン済み・BAN・メンテナンス各分岐の動作確認が必要。
- CIでは実際の外部サービスへ接続せず、ビルド・バンドル生成とWranglerのdry-runを検査する。DB、OAuth callback、R2アップロードなどの統合試験はPreview環境で行う。

## PostgreSQL接続

初回のWorkers実行では既存の `DATABASE_URL` を使用する。WorkersはNode.js互換環境でTCPソケットを利用できるが、PostgreSQLを本番運用する場合はHyperdriveによる接続プールを推奨する。Hyperdriveの作成には既存DBのホスト・DB名・ユーザー・接続情報が必要で、現時点ではリポジトリから機密値を取得できないため、勝手に作成・設定していない。

Hyperdriveを有効にする段階では、Postgres.jsの接続先をHyperdrive bindingの `connectionString` に切り替え、Cloudflareの推奨に従って `prepare: false` を外す必要がある。接続設定を確認してから別途行う。

## デプロイ前のローカル検証

以下の順に実行する。`wrangler deploy --dry-run` はCloudflareへ公開せずに、生成済みWorkerとWrangler設定を検証する。

```bash
pnpm check
pnpm typecheck
pnpm workers:build
pnpm exec wrangler deploy --dry-run
```

GitHub Actionsでも同じ4工程のうち、Biome・型チェック・Workers build・Wrangler dry-runを実行する。CIに設定する値はテスト専用のプレースホルダーであり、本番Secretsは使わない。

## 初回移行チェックリスト

- [ ] Workers BuildsのBuild variables / Secretsを設定
- [ ] Worker runtime Secretsを設定
- [ ] Google / Discord OAuth Redirect URIを更新
- [ ] Workers build・previewを実行
- [ ] ログイン・セッション維持・譜面取得・ランキング登録・ファイルアップロードを確認
- [ ] PostgreSQL接続をHyperdriveへ移行して負荷と接続数を確認
- [ ] 問題がなければ本番ブランチをWorkers Buildsに接続して公開


## CI

GitHub ActionsのCloudflare Workers CIでは、Biome検査、TypeScript型チェック、OpenNext Workerビルド、Wranglerのdry-runを実行する。CIには本番資格情報を渡さず、専用のプレースホルダー環境変数を使用する。
