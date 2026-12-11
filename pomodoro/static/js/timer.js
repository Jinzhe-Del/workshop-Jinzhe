class PomodoroTimer {
  constructor({ durationSeconds = 25 * 60, clock = () => Date.now() } = {}) {
    this.durationSeconds = durationSeconds;
    this.clock = clock;
    this.remainingSecondsValue = durationSeconds;
    this.currentStatus = "idle";
    this.endsAt = null;
  }

  status() {
    return this.currentStatus;
  }

  start() {
    if (this.currentStatus === "running") {
      return this.currentStatus;
    }

    if (this.currentStatus === "completed") {
      this.remainingSecondsValue = this.durationSeconds;
    }

    this.endsAt = this.clock() + this.remainingSecondsValue * 1000;
    this.currentStatus = "running";
    return this.currentStatus;
  }

  pause() {
    if (this.currentStatus !== "running") {
      return this.currentStatus;
    }

    this.remainingSecondsValue = this.remainingSeconds();
    this.endsAt = null;
    this.currentStatus = "paused";
    return this.currentStatus;
  }

  resume() {
    if (this.currentStatus !== "paused") {
      return this.currentStatus;
    }

    this.endsAt = this.clock() + this.remainingSecondsValue * 1000;
    this.currentStatus = "running";
    return this.currentStatus;
  }

  reset() {
    this.remainingSecondsValue = this.durationSeconds;
    this.endsAt = null;
    this.currentStatus = "idle";
    return this.currentStatus;
  }

  remainingSeconds() {
    if (this.currentStatus === "running") {
      const remaining = Math.max(
        0,
        Math.ceil((this.endsAt - this.clock()) / 1000),
      );
      this.remainingSecondsValue = remaining;

      if (remaining === 0) {
        this.endsAt = null;
        this.currentStatus = "completed";
      }

      return remaining;
    }

    return this.remainingSecondsValue;
  }
}

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function calculateProgressDegrees(totalSeconds, remainingSeconds) {
  if (totalSeconds <= 0) {
    return 360;
  }

  const elapsed = Math.max(0, Math.min(totalSeconds, totalSeconds - remainingSeconds));
  return elapsed / totalSeconds * 360;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    PomodoroTimer,
    formatTime,
    calculateProgressDegrees,
  };
}
