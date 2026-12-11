function initializePomodoroApp() {
  const timerValue = document.querySelector(".timer-value");
  const timerRing = document.querySelector(".timer-ring");
  const timerMode = document.querySelector(".timer-mode");
  const startButton = document.querySelector("#start-button");
  const resetButton = document.querySelector("#reset-button");

  if (!timerValue || !timerRing || !timerMode || !startButton || !resetButton) {
    return;
  }

  const timer = new PomodoroTimer();

  function render() {
    const remaining = timer.remainingSeconds();
    const status = timer.status();
    timerValue.textContent = formatTime(remaining);
    timerRing.style.setProperty(
      "--ring-progress",
      `${calculateProgressDegrees(timer.durationSeconds, remaining)}deg`,
    );
    timerRing.setAttribute("aria-label", `残り${formatTime(remaining)}`);
    timerRing.classList.toggle("timer-ring--completed", status === "completed");
    timerValue.setAttribute("datetime", `PT${remaining}S`);

    if (status === "running") {
      timerMode.textContent = "作業中";
      startButton.textContent = "ポーズ";
    } else if (status === "paused") {
      timerMode.textContent = "一時停止";
      startButton.textContent = "再開";
    } else if (status === "completed") {
      timerMode.textContent = "完了";
      startButton.textContent = "開始";
    } else {
      timerMode.textContent = "作業中";
      startButton.textContent = "開始";
    }
  }

  startButton.addEventListener("click", () => {
    const status = timer.status();
    if (status === "running") {
      timer.pause();
    } else if (status === "paused") {
      timer.resume();
    } else {
      timer.start();
    }
    render();
  });

  resetButton.addEventListener("click", () => {
    timer.reset();
    render();
  });

  window.setInterval(render, 250);
  render();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initializePomodoroApp);
}
