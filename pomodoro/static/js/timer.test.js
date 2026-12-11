const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PomodoroTimer,
  formatTime,
  calculateProgressDegrees,
} = require("./timer.js");

test("タイマーは25分のidle状態で初期化される", () => {
  const timer = new PomodoroTimer();

  assert.equal(timer.status(), "idle");
  assert.equal(timer.remainingSeconds(), 25 * 60);
});

test("開始後は終了時刻から残り時間を計算する", () => {
  let now = 1_000;
  const timer = new PomodoroTimer({
    durationSeconds: 10,
    clock: () => now,
  });

  timer.start();
  now += 2_500;

  assert.equal(timer.status(), "running");
  assert.equal(timer.remainingSeconds(), 8);
});

test("ポーズから再開すると残り時間を維持する", () => {
  let now = 0;
  const timer = new PomodoroTimer({
    durationSeconds: 10,
    clock: () => now,
  });

  timer.start();
  now += 3_000;
  timer.pause();

  assert.equal(timer.status(), "paused");
  assert.equal(timer.remainingSeconds(), 7);

  now += 10_000;
  timer.resume();

  assert.equal(timer.status(), "running");
  assert.equal(timer.remainingSeconds(), 7);
});

test("リセットで25分とidle状態へ戻る", () => {
  let now = 0;
  const timer = new PomodoroTimer({
    durationSeconds: 25 * 60,
    clock: () => now,
  });

  timer.start();
  now += 60_000;
  timer.reset();

  assert.equal(timer.status(), "idle");
  assert.equal(timer.remainingSeconds(), 25 * 60);
});

test("終了時刻を過ぎるとcompletedになる", () => {
  let now = 0;
  const timer = new PomodoroTimer({
    durationSeconds: 5,
    clock: () => now,
  });

  timer.start();
  now = 5_000;

  assert.equal(timer.remainingSeconds(), 0);
  assert.equal(timer.status(), "completed");
});

test("完了後に開始すると最初から再開する", () => {
  let now = 0;
  const timer = new PomodoroTimer({
    durationSeconds: 5,
    clock: () => now,
  });

  timer.start();
  now = 5_000;
  timer.remainingSeconds();
  timer.start();

  assert.equal(timer.status(), "running");
  assert.equal(timer.remainingSeconds(), 5);
});

test("時間表示を分秒へフォーマットする", () => {
  assert.equal(formatTime(1500), "25:00");
  assert.equal(formatTime(61), "01:01");
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(-1), "00:00");
});

test("円形プログレスの角度を計算する", () => {
  assert.equal(calculateProgressDegrees(1500, 1500), 0);
  assert.equal(calculateProgressDegrees(1500, 750), 180);
  assert.equal(calculateProgressDegrees(1500, 0), 360);
  assert.equal(calculateProgressDegrees(0, 0), 360);
});
