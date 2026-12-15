// Measures raw foreground RAF intervals; never pass the simulation's clamped dt.
// Short reporting windows are diagnostics, not a substitute for a device benchmark.
export class FrameMetrics {
  constructor(windowSeconds = 0.7) {
    if (!Number.isFinite(windowSeconds) || windowSeconds <= 0) throw new RangeError('Invalid metrics window');
    this.windowSeconds = windowSeconds;
    this.reset();
  }

  reset() {
    this.intervals = [];
    this.seconds = 0;
    this.lastReport = null;
  }

  sample(rawSeconds) {
    if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) return null;
    this.intervals.push(rawSeconds * 1000);
    this.seconds += rawSeconds;
    if (this.seconds + 1e-9 < this.windowSeconds) return null;
    const sorted = [...this.intervals].sort((a, b) => a - b);
    const report = {
      fps: this.intervals.length / this.seconds,
      meanMs: this.seconds * 1000 / this.intervals.length,
      p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
      maxMs: sorted[sorted.length - 1],
      longFrames: this.intervals.filter(ms => ms > 50).length,
      frames: this.intervals.length,
      seconds: this.seconds,
    };
    this.lastReport = Object.freeze(report);
    this.intervals = [];
    this.seconds = 0;
    return report;
  }
}
