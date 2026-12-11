# ポモドーロタイマーWebアプリケーションアーキテクチャ案

## 1. 概要

本アプリケーションは、Goの標準ライブラリである`net/http`を中心に構築するポモドーロタイマーである。

ブラウザ上ではHTML、CSS、JavaScriptを使用してタイマー画面を表示する。タイマーのカウントはブラウザ側で管理し、ポモドーロの完了履歴と日別集計はGoサーバーを経由して永続化する。

初期段階では認証を実装せず、個人利用を想定する。将来的に複数端末同期やユーザー認証を追加できるよう、画面・ドメインロジック・永続化の境界を明確に分離する。

## 2. 技術スタック

- Go
- `net/http`
- `html/template`
- HTML
- CSS
- JavaScript
- SQLite

フレームワークは初期段階では導入しない。

SQLiteは標準ライブラリ単体では直接利用できないため、必要に応じてSQLiteドライバーを導入する。また、個人利用でサーバー側保存が不要な場合は、ブラウザの`localStorage`を初期データストアとして利用できる。

## 3. 推奨ディレクトリ構成

```text
pomodoro/
├── main.go
├── go.mod
├── architecture.md
├── domain/
│   ├── session.go
│   ├── session_test.go
│   ├── summary.go
│   └── timer.go
├── handlers/
│   ├── pages.go
│   ├── sessions.go
│   └── sessions_test.go
├── store/
│   ├── repository.go
│   ├── sqlite.go
│   └── sqlite_test.go
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── app.js
│       ├── timer.js
│       └── timer.test.js
├── templates/
│   └── index.html
├── migrations/
│   └── 001_create_sessions.sql
└── testutil/
    └── mock_store.go
```

各ディレクトリの責務は次のとおりである。

- `domain`: タイマー状態、セッション、集計などのドメインロジック
- `handlers`: HTTPルーティング、リクエスト検証、レスポンス生成
- `store`: 永続化のインターフェースとSQLite実装
- `templates`: サーバーから配信するHTMLテンプレート
- `static`: CSS、ブラウザJavaScript、画像などの静的ファイル
- `migrations`: データベーススキーマ
- `testutil`: ユニットテスト用のモックや補助処理

## 4. 全体アーキテクチャ

```text
ブラウザ
├── HTML/CSS
├── JavaScriptタイマー
├── 進捗表示
└── APIクライアント
         │
         ▼
Go net/httpサーバー
├── 静的ファイル配信
├── HTMLテンプレート配信
├── セッション記録API
└── 今日の集計API
         │
         ▼
リポジトリ層
└── SQLite
```

画面表示、タイマー制御、HTTP処理、ドメインロジック、永続化を分離する。

ブラウザが直接SQLiteを操作しないようにし、サーバー側でセッションの保存と集計を行う。

## 5. 画面構成

画面は添付モックに合わせ、次の要素で構成する。

1. アプリケーションヘッダー
2. 現在のモード表示
3. 円形タイマー
4. 残り時間表示
5. 開始・リセットボタン
6. 今日の進捗カード
7. 完了ポモドーロ数
8. 集中時間

タイマーの円はCSSまたはSVGで表現する。残り時間に応じてリングの進捗部分を更新する。

レスポンシブ対応を行い、モバイルでもカードが画面幅をはみ出さないようにする。

また、次のアクセシビリティ要件を満たす。

- 操作には`button`要素を使用する
- キーボード操作に対応する
- タイマー状態を`aria-live`で通知する
- 十分な文字コントラストを確保する
- モーション抑制設定を尊重する

## 6. タイマー設計

タイマーのカウントはブラウザ側で行う。

バックグラウンドへ移行した場合やブラウザタブを復帰した場合でも時間がずれないよう、終了時刻を保持する。

```javascript
const endTime = Date.now() + remainingSeconds * 1000;
```

表示更新時には、終了時刻と現在時刻の差から残り時間を計算する。

フロントエンドでは次の状態を管理する。

- `status`
- `remainingSeconds`
- `startedAt`
- `endsAt`
- `mode`
- `completedPomodoros`
- `focusSecondsToday`

タイマーは次の状態遷移を持つ。

```text
idle
  ↓ 開始
running
  ↓ 一時停止
paused
  ↓ 再開
running
  ↓ 完了
completed
  ↓ 次セッション
running または idle
```

作業モードは25分、休憩モードは5分をデフォルトとする。モード切り替え、作業時間、休憩時間の設定も将来追加できるよう、定数へ集約する。

## 7. ドメインロジック

タイマーの状態遷移はブラウザの`setInterval`や現在時刻の取得とは分離する。

```javascript
class PomodoroTimer {
  constructor(clock, durationSeconds) {
    this.clock = clock;
    this.durationSeconds = durationSeconds;
  }

  start() {}
  pause() {}
  reset() {}
  remainingSeconds() {}
  status() {}
}
```

現在時刻の取得を注入可能なクロックとして定義する。

```javascript
function getRemainingSeconds(endTime, now = Date.now) {
  return Math.max(0, Math.ceil((endTime - now()) / 1000));
}
```

本番環境ではブラウザの`Date.now()`を使用し、テストでは固定時刻を注入する。

## 8. サーバーAPI

初期段階で必要なエンドポイントは次のとおりである。

```text
GET    /                  アプリケーション画面
GET    /api/sessions/today 今日の完了セッションと集中時間
POST   /api/sessions      ポモドーロ完了記録
DELETE /api/sessions/today 今日の履歴をリセット
```

セッション記録のリクエスト例は次のとおりである。

```json
{
  "mode": "work",
  "durationSeconds": 1500,
  "completedAt": "2026-12-11T04:00:00Z"
}
```

サーバーが完了時刻を受け取る場合でも、クライアント時刻だけを信用せず、サーバー側の時刻検証を行う。

将来的に複数ユーザーへ対応する場合は、セッションまたはユーザー単位の識別子をリクエストまたは認証情報から使用する。

## 9. データモデル

初期のセッションテーブルは次のカラムを持つ。

```text
sessions
- id
- mode
- duration_seconds
- completed_at
- created_at
```

モードには`work`または`break`を設定する。

初期段階では次の集計値をサーバーから返す。

- 完了ポモドーロ数
- 集中時間
- 当日の完了セッション一覧

集中時間は作業モードの完了セッションの合計時間から算出する。

## 10. 集計処理

今日の集計範囲は、タイムゾーンを考慮した専用関数で計算する。

```go
func DayRange(now time.Time, location *time.Location) (time.Time, time.Time)
```

集計処理は次のような純粋関数として実装する。

```go
func SummarizeSessions(sessions []Session, from, to time.Time) Summary
```

集計時には次の条件を明確にする。

- 今日のセッションのみ集計する
- 休憩時間を集中時間に含めない
- 開始時刻に等しいセッションを含める
- 終了時刻に等しいセッションを含めない
- タイムゾーンを考慮する
- セッションがない場合はゼロを返す

## 11. 永続化層

永続化操作はインターフェースを介して行う。

```go
type SessionRepository interface {
    Save(context.Context, Session) error
    FindByDateRange(context.Context, time.Time, time.Time) ([]Session, error)
    DeleteByDateRange(context.Context, time.Time, time.Time) error
}
```

集計処理はSQLへ埋め込まず、ドメイン層の関数から行う構成を推奨する。

個人利用で実装を軽量に保つ場合は、ブラウザの`localStorage`を初期ストアとして使用できる。サーバー側で履歴を保存する場合はSQLiteを実装する。

## 12. HTTPハンドラー

ハンドラーはストアの実体を直接生成せず、インターフェースを注入する。

```go
type SessionStore interface {
    Create(context.Context, Session) error
    TodaySummary(context.Context, time.Time) (Summary, error)
    ResetToday(context.Context, time.Time) error
}

type SessionHandler struct {
    store SessionStore
    now   func() time.Time
}
```

ルーティーはファクトリー関数から生成する。

```go
func NewRouter(store SessionStore) http.Handler
```

テストでは実際のポートを開かず、`httptest`を使用する。

```go
recorder := httptest.NewRecorder()
request := httptest.NewRequest(http.MethodGet, "/api/sessions/today", nil)
handler.ServeHTTP(recorder, request)
```

## 13. 入力検証

リクエスト構造体とバリデーションを分離する。

```go
func ValidateSession(session Session) error
```

検証項目は次のとおりである。

- モードが`work`または`break`
- 集中時間が正の値
- 完了時刻が未来でない
- 完了時刻が妥当な範囲内
- 不明なフィールドの扱い

不正なリクエストには、HTTPステータスとエラー内容を明確なJSONで返す。

## 14. 外部副作用

通知、サーバー通信、ブラウザストレージなどの副作用はインターフェースとしてラップする。

```javascript
const sessionGateway = {
  save(session) {},
  loadToday() {},
  resetToday() {},
};
```

これにより、保存処理や通信失敗をブラウザのタイマー状態遷移から分離できる。

副作用処理では次の点を考慮する。

- 完了時にセッションを重複登録しない
- 保存失敗時にエラーを表示する
- ネットワーク再試行時の二重登録を防ぐ
- リセット時に進捗を初期化する
- 保存中は二重送信を防ぐ

## 15. イベント設計

タイマー完了を画面操作へ直接結びつけず、イベントとして表現する。

```text
TimerStarted
TimerPaused
TimerResumed
PomodoroCompleted
BreakCompleted
TimerReset
```

状態遷移、通知、履歴保存を個別にテストできる構成にする。

## 16. ユニットテスト方針

テスト容易性を優先し、時間、ストレージ、HTTP、画面操作をテスト対象ごとに分離する。

### ドメインロジック

- 開始・ポーズ・再開・リセット
- 作業モードと休憩モードの切り替え
- 時間経過による残り時間計算
- ページ復帰時の補正
- タイマー完了判定
- タイムゾーンを考慮した今日の範囲
- 日付境界とセッションの集計

### HTTP層

- 今日の進捗取得
- セッション登録
- 今日の履歴リセット
- 不正JSON
- 必須項目不足
- ストアエラー
- 存在しないルート

### 永続化層

- 日付範囲による絞り込み
- 完了セッションの保存
- 本日以外のセッションが集計されないこと
- リセット対象の範囲
- 重複登録防止

### フロントエンド連携

- モックストアに対する保存処理
- 完了時に進捗表示を更新すること
- API失敗時のエラー表示
- リセット時のUI初期化
- 秒数変更時の円形プログレス計算

テストでは実時間、実ポート、実SQLiteに依存しすぎないようにする。時間はクロック注入、ストアはモック、HTTPは`httptest`を使用する。

## 17. 開発フェーズ

### 第1段階

- モックに沿った静的画面を作成
- 25分タイマーの開始・ポーズ・リセットを実装
- 円形プログレスを更新
- レスポンシブレイアウトを実装

### 第2段階

- ポモドーロ完了時に履歴を記録
- 今日の完了数と集中時間を表示
- SQLiteへ保存
- ユニットテストを追加

### 第3段階

- 作業25分・休憩5分の自動切り替え
- タブ復帰時のタイマー補正
- 完了通知と通知音
- 作業時間と休憩時間の設定

### 第4段階

- 履歴グラフ
- 日別・週別集計
- 複数端末同期
- ユーザー認証

## 18. 最優先の設計原則

実装開始時に特に重要な原則は次のとおりである。

- 現在時刻を注入可能にする
- タイマー状態遷移をブラウザAPIから分離する
- ストアをインターフェースとして分離する
- 集計ロジックを純粋関数として実装する
- HTTPハンドラーをファクトリー関数から生成する
- 外部副作用をラップする
- 不正入力と通信エラーを明示的に処理する

これらを守ることで、フレームワークやテスト環境へ依存せず、高速かつ安定したユニットテストを維持できる。
