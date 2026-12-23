// Zero-dependency Chinese Pentatonic Web Audio Soundscape for 中国博物舆图志
// Implements:
//   - Procedural ConvolverNode IR reverbs ('study' 0.85s / 'hall' 2.3s / 'cavern' 3.4s)
//   - 三分损益法 & 纯律 pentatonic pitch tables (宫商角徵羽)
//   - 古琴十三徽泛音 (Guqin harmonics)
//   - 曾侯乙编钟「一钟双音」(Bianzhong modal + FM dual-tone: 'sui' 正鼓隧音 vs 'gu' 侧鼓鼓音)
//   - 青铜磬 / 玉石磬 (Bronze / Jade Qing chimes)
//   - 宣纸翻页与实时毛笔摩擦 (Paper rustle & brush stroke noise)
//   - 朱砂落印三段 Foley (Seal thump + ink separation hiss + fifth jade chime)

export const PENTATONIC_HZ = [261.63, 294.33, 331.12, 392.44, 441.49, 523.25, 588.66, 662.24, 784.88];

type ReverbMode = 'study' | 'hall' | 'cavern';

class AtlasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private ambientNode: AudioBufferSourceNode | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private enabled = false;
  private activeVoices = 0;
  private lastStrokeAt = 0;
  private currentMode: ReverbMode = 'hall';

  public isEnabled() {
    return this.enabled;
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(comp);

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.78;
      this.dryGain.connect(this.masterGain);

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = 0.34;
      this.wetGain.connect(this.masterGain);

      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this.buildImpulse(this.currentMode);
      this.convolver.connect(this.wetGain);

      this.pinkBuffer = this.buildPinkNoise(3.5);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private buildPinkNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.008) * 0.36;
    }
    return buf;
  }

  private buildImpulse(mode: ReverbMode): AudioBuffer {
    const ctx = this.ctx!;
    const dur = mode === 'study' ? 0.85 : mode === 'hall' ? 2.3 : 3.4;
    const decay = mode === 'study' ? 3.2 : mode === 'hall' ? 2.4 : 1.75;
    const length = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * 0.45;
      }
    }
    return buf;
  }

  public setRoomSpace(mode: ReverbMode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    if (this.ctx && this.convolver) {
      this.convolver.buffer = this.buildImpulse(mode);
    }
  }

  private connectOutput(node: AudioNode, pan = 0) {
    if (!this.ctx || !this.dryGain || !this.convolver) return;
    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(panner);
      panner.connect(this.dryGain);
      panner.connect(this.convolver);
    } else {
      node.connect(this.dryGain);
      node.connect(this.convolver);
    }
  }

  public toggle(): boolean {
    this.ensureContext();
    this.enabled = !this.enabled;
    if (!this.ctx || !this.masterGain) return this.enabled;

    const now = this.ctx.currentTime;
    if (this.enabled) {
      if (!this.ambientNode) this.startAmbient();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.45, now, 0.4);
      this.playBianzhong(392.44, 'sui', 0.14);
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0, now, 0.25);
    }
    return this.enabled;
  }

  private startAmbient() {
    if (!this.ctx || !this.pinkBuffer || !this.dryGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    lp.Q.value = 0.65;

    const g = this.ctx.createGain();
    g.gain.value = 0.14;

    src.connect(lp);
    lp.connect(g);
    g.connect(this.dryGain);
    src.start();
    this.ambientNode = src;
  }

  /** 古琴十三徽泛音 (Guqin harmonic) */
  public playGuqinHarmonic(freq = 392.44, vol = 0.1, pan = 0) {
    if (!this.enabled || !this.ctx || this.activeVoices > 12) return;
    const now = this.ctx.currentTime;
    this.activeVoices++;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const harmonic = this.ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2.0, now);

    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.24, now);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    const peak = this.ctx.createBiquadFilter();
    peak.type = 'peaking';
    peak.frequency.value = 180;
    peak.Q.value = 3.0;
    peak.gain.value = 5;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(peak);
    harmonic.connect(hGain);
    hGain.connect(peak);
    peak.connect(env);
    this.connectOutput(env, pan);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.45);
    harmonic.stop(now + 2.45);
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
  }

  /** 曾侯乙编钟「一钟双音」: 'sui' = 正鼓隧音 (engraving), 'gu' = 侧鼓鼓音 (material) */
  public playBianzhong(baseFreq = 261.63, strike: 'sui' | 'gu' = 'sui', vol = 0.09) {
    if (!this.enabled || !this.ctx || this.activeVoices > 12) return;
    const now = this.ctx.currentTime;
    const f = strike === 'sui' ? baseFreq : baseFreq * 1.189;
    const ratios = [0.56, 1.0, 1.19, 1.37, 2.75];
    const amps = [0.42, 1.0, 0.58, 0.34, 0.16];
    const decs = [2.6, 2.2, 1.8, 1.1, 0.65];

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(vol * 0.45, now);
    this.connectOutput(bus, strike === 'sui' ? -0.15 : 0.15);

    ratios.forEach((r, idx) => {
      const o = this.ctx!.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * r, now);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amps[idx], now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decs[idx]);
      o.connect(g);
      g.connect(bus);
      o.start(now);
      o.stop(now + decs[idx] + 0.05);
    });

    // Brief bronze FM transient strike
    const mod = this.ctx.createOscillator();
    mod.type = 'triangle';
    mod.frequency.setValueAtTime(f * 1.414, now);
    const modG = this.ctx.createGain();
    modG.gain.setValueAtTime(f * 2.4, now);
    modG.gain.exponentialRampToValueAtTime(0.1, now + 0.35);

    const car = this.ctx.createOscillator();
    car.type = 'sine';
    car.frequency.setValueAtTime(f * 2.0, now);
    const carG = this.ctx.createGain();
    carG.gain.setValueAtTime(0.32, now);
    carG.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(carG);
    carG.connect(bus);
    mod.start(now);
    car.start(now);
    mod.stop(now + 0.65);
    car.stop(now + 0.65);
  }

  /** 青铜磬 / 玉石磬 (L-shaped plate modal chime) */
  public playChime(freq = 523.25, vol = 0.08, kind: 'bronze' | 'jade' = 'jade') {
    if (!this.enabled || !this.ctx || this.activeVoices > 12) return;
    const now = this.ctx.currentTime;
    const ratios = kind === 'bronze' ? [1.0, 2.76, 5.4] : [1.0, 2.72, 5.18];
    const amps = kind === 'bronze' ? [1.0, 0.42, 0.18] : [1.0, 0.25, 0.07];
    const decs = kind === 'bronze' ? [2.8, 1.0, 0.36] : [1.4, 0.42, 0.16];

    const bus = this.ctx.createGain();
    bus.gain.value = vol * 0.65;
    this.connectOutput(bus, (Math.random() - 0.5) * 0.4);

    ratios.forEach((r, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * r, now);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amps[i], now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decs[i]);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + decs[i] + 0.04);
    });
  }

  /** 宣纸展开 / 合拢双峰摩擦 */
  public playPaperBrush(dir: 'open' | 'close' = 'open') {
    if (!this.enabled || !this.ctx || !this.pinkBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(dir === 'open' ? 1100 : 2200, now);
    bp.frequency.exponentialRampToValueAtTime(dir === 'open' ? 2400 : 900, now + 0.34);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.045);
    g.gain.linearRampToValueAtTime(0.045, now + 0.14);
    g.gain.linearRampToValueAtTime(0.09, now + 0.21);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    src.connect(bp);
    bp.connect(g);
    this.connectOutput(g, 0);
    src.start(now, Math.random() * 1.5, 0.42);
  }

  /** 实时毛笔宣纸摩擦 + Y轴量化五声古琴泛音 */
  public playBrushStroke(yNorm: number, speed = 1) {
    if (!this.enabled || !this.ctx || !this.pinkBuffer) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStrokeAt < 180) return;
    this.lastStrokeAt = nowMs;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 600 + Math.min(2100, speed * 900);
    bp.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.09, 0.02 + speed * 0.02), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(bp);
    bp.connect(g);
    this.connectOutput(g, 0);
    src.start(now, Math.random() * 2, 0.16);

    const idx = Math.max(
      0,
      Math.min(PENTATONIC_HZ.length - 1, Math.floor((1 - yNorm) * PENTATONIC_HZ.length))
    );
    this.playGuqinHarmonic(PENTATONIC_HZ[idx], 0.065, (Math.random() - 0.5) * 0.4);
  }

  /** 朱砂落印三段 Foley: 案桌闷响 + 吸墨微噪 + 纯五度玉石磬 */
  public playSealStamp() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Wooden table thump
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.24, now + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thump.connect(tg);
    this.connectOutput(tg, 0);
    thump.start(now);
    thump.stop(now + 0.2);

    // 2. Ink lift micro hiss
    if (this.pinkBuffer) {
      const hiss = this.ctx.createBufferSource();
      hiss.buffer = this.pinkBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600;
      bp.Q.value = 2.2;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.0001, now + 0.09);
      hg.gain.linearRampToValueAtTime(0.06, now + 0.11);
      hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      hiss.connect(bp);
      bp.connect(hg);
      this.connectOutput(hg, 0);
      hiss.start(now + 0.08, Math.random(), 0.12);
    }

    // 3. Fifth interval jade chime echo
    window.setTimeout(() => this.playChime(392.44, 0.075, 'jade'), 110);
    window.setTimeout(() => this.playChime(588.66, 0.065, 'jade'), 210);
  }
}

export const atlasAudio = new AtlasAudioEngine();
