// Bộ tổng hợp âm thanh Web Audio API siêu nhẹ cho toàn bộ hệ sinh thái D10 Games
// Không cần tải file âm thanh ngoài, chạy mượt offline trên PWA điện thoại yếu.

class GameSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean) {
    this.muted = next;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.12,
    endFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFreq),
        now + duration
      );
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPop(combo = 1) {
    const base = 420 + Math.min(combo, 8) * 75;
    this.tone(base, 0.12, "triangle", 0.14, base * 1.25);
  }

  playBoom() {
    this.tone(160, 0.24, "sawtooth", 0.16, 45);
  }

  playShoot(heavy = false) {
    this.tone(heavy ? 190 : 340, heavy ? 0.14 : 0.08, "square", 0.09, 65);
  }

  playJump() {
    this.tone(280, 0.13, "sine", 0.11, 560);
  }

  playHit() {
    this.tone(140, 0.1, "sawtooth", 0.1, 70);
  }

  playCoin() {
    this.tone(760, 0.08, "sine", 0.11, 1080);
    setTimeout(() => this.tone(1080, 0.12, "sine", 0.1, 1320), 65);
  }

  playSkill() {
    this.tone(520, 0.18, "triangle", 0.12, 880);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, 0.16, "triangle", 0.13), idx * 95);
    });
  }
}

export const gameSfx = new GameSoundEngine();
