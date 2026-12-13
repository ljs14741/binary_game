/*
 * 무대 소리. 파일 없이 WebAudio 로 합성함 (드럼롤·심장·뚝·딱·두둥·심벌·팡파르·박수).
 * 브라우저 정책상 첫 탭(unlock) 뒤에만 소리가 남. 끄기 상태는 localStorage 에 기억
 */

const MUTE_KEY = 'bw_awards_mute';

export class StageAudio {
    constructor() {
        this.ctx = null;
        this.muted = false;
        try { this.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { }
        this.drumTimer = 0;
        this.heartTimer = 0;
    }

    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            this.ctx = new AC();
            const comp = this.ctx.createDynamicsCompressor();
            comp.threshold.value = -14;
            comp.ratio.value = 4;
            comp.connect(this.ctx.destination);
            this.master = this.ctx.createGain();
            this.master.gain.value = this.muted ? 0 : 0.9;
            this.master.connect(comp);
            this.noise = this.makeNoise(2);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    setMuted(m) {
        this.muted = m;
        try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch (e) { }
        if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }

    get ready() {
        return !!this.ctx;
    }

    makeNoise(sec) {
        const len = Math.floor(this.ctx.sampleRate * sec);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        return buf;
    }

    // 소리 하나: 노이즈 → 필터 → 엔벨로프
    noiseHit(t, { type = 'bandpass', freq = 3000, q = 0.8, gain = 0.4, attack = 0.002, decay = 0.08, dest } = {}) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        const f = this.ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        src.connect(f).connect(g).connect(dest || this.master);
        src.start(t, Math.random() * 1.5, attack + decay + 0.05);
    }

    tone(t, { type = 'sine', from = 440, to = from, gain = 0.4, attack = 0.005, decay = 0.2, dest } = {}) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(from, t);
        if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        o.connect(g).connect(dest || this.master);
        o.start(t);
        o.stop(t + attack + decay + 0.05);
    }

    // ── 드럼롤: 스네어를 아주 빠르게 연타. level 0~1 로 세기·속도가 같이 오름
    drumStart(level = 0.3) {
        if (!this.ctx) return;
        this.drumStop();
        this.drumBus = this.ctx.createGain();
        this.drumBus.gain.value = 0.0001;
        this.drumBus.connect(this.master);
        this.drumLevel(level, 0.4);
        let next = this.ctx.currentTime + 0.05;
        let alt = 0;
        this.drumTimer = setInterval(() => {
            const now = this.ctx.currentTime;
            while (next < now + 0.12) {
                const accent = (alt++ % 2 ? 0.8 : 1) * (0.85 + Math.random() * 0.3);
                this.noiseHit(next, { freq: 2600 + Math.random() * 600, q: 0.7, gain: 0.5 * accent, decay: 0.06, dest: this.drumBus });
                this.tone(next, { type: 'triangle', from: 210, to: 160, gain: 0.12 * accent, decay: 0.04, dest: this.drumBus });
                next += 1 / (17 + this.drumRate * 12);
            }
        }, 25);
    }

    drumLevel(level, ramp = 0.6) {
        if (!this.drumBus) return;
        this.drumRate = level;
        const t = this.ctx.currentTime;
        this.drumBus.gain.cancelScheduledValues(t);
        this.drumBus.gain.setValueAtTime(Math.max(0.0001, this.drumBus.gain.value), t);
        this.drumBus.gain.exponentialRampToValueAtTime(0.08 + level * 0.75, t + ramp);
    }

    // hard: 바로 끊음 (정적 연출)
    drumStop(hard = true) {
        clearInterval(this.drumTimer);
        this.drumTimer = 0;
        if (!this.drumBus) return;
        const t = this.ctx.currentTime;
        this.drumBus.gain.cancelScheduledValues(t);
        if (hard) this.drumBus.gain.setValueAtTime(0, t);
        else this.drumBus.gain.setTargetAtTime(0, t, 0.15);
        this.drumBus = null;
    }

    // ── 심장 박동: 간격이 from 초 → to 초로 빨라짐. 박동마다 onBeat (폰 진동용)
    heartStart(durSec, from = 0.85, to = 0.42, onBeat) {
        if (!this.ctx && !onBeat) return;
        this.heartStop();
        const started = performance.now();
        const beat = () => {
            const k = Math.min(1, (performance.now() - started) / (durSec * 1000));
            if (this.ctx) {
                const t = this.ctx.currentTime + 0.01;
                const g = 0.9 + k * 0.4;
                this.tone(t, { from: 62, to: 38, gain: g, attack: 0.006, decay: 0.16 });
                this.tone(t + 0.17, { from: 55, to: 36, gain: g * 0.65, attack: 0.006, decay: 0.14 });
            }
            if (onBeat) onBeat(k);
            this.heartTimer = setTimeout(beat, (from + (to - from) * k) * 1000);
        };
        beat();
    }

    heartStop() {
        clearTimeout(this.heartTimer);
        this.heartTimer = 0;
    }

    // ── 효과음
    thud() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.tone(t, { from: 150 + Math.random() * 30, to: 55, gain: 0.55, decay: 0.16 });
        this.noiseHit(t, { type: 'lowpass', freq: 900, q: 0.5, gain: 0.25, decay: 0.05 });
    }

    tick(strong = false) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.tone(t, { type: 'triangle', from: strong ? 1250 : 1600, to: strong ? 900 : 1300, gain: strong ? 0.3 : 0.16, attack: 0.001, decay: 0.035 });
    }

    stopHit() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.tone(t, { type: 'square', from: 1150, to: 760, gain: 0.32, attack: 0.001, decay: 0.07 });
        this.noiseHit(t, { type: 'highpass', freq: 2500, q: 0.5, gain: 0.6, attack: 0.001, decay: 0.04 });
        this.tone(t, { from: 90, to: 45, gain: 0.7, decay: 0.12 });
    }

    whoosh() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noise;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 1.2;
        f.frequency.setValueAtTime(300, t);
        f.frequency.exponentialRampToValueAtTime(2400, t + 0.25);
        f.frequency.exponentialRampToValueAtTime(500, t + 0.55);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.35, t + 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        src.connect(f).connect(g).connect(this.master);
        src.start(t, 0, 0.7);
    }

    // 두둥: 낮은 금관 두 번 (둘째가 더 낮고 길게)
    dudung() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        [[0, 73.4, 0.5], [0.3, 55, 1.1]].forEach(([dt, f, len]) => {
            this.brass(t + dt, [f, f * 1.5, f * 2], len, 0.32);
            this.tone(t + dt, { from: f, to: f * 0.7, gain: 0.8, decay: len });
            this.noiseHit(t + dt, { type: 'lowpass', freq: 400, q: 0.4, gain: 0.5, decay: 0.25 });
        });
    }

    cymbal() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.noiseHit(t, { type: 'highpass', freq: 5500, q: 0.4, gain: 0.55, attack: 0.003, decay: 2.4 });
        this.noiseHit(t, { type: 'bandpass', freq: 9000, q: 0.6, gain: 0.3, attack: 0.002, decay: 1.2 });
        [3150, 4320, 5870, 7210].forEach((f) => this.tone(t, { type: 'square', from: f, gain: 0.015, decay: 0.9 }));
        this.tone(t, { from: 98, to: 60, gain: 0.9, decay: 0.5 });
    }

    // 팡파르: 따따따 따— 따 따아— (C 장조)
    fanfare() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + 0.05;
        const G4 = 392, C5 = 523.3, E5 = 659.3, G5 = 784, C6 = 1046.5;
        const notes = [[0, [G4], 0.1], [0.13, [G4], 0.1], [0.26, [G4], 0.1], [0.4, [C5], 0.42], [0.88, [G4, C5], 0.14], [1.06, [C5, E5, G5], 1.5], [1.06, [C6], 1.5]];
        notes.forEach(([dt, freqs, len]) => this.brass(t + dt, freqs, len, 0.16));
        [0.4, 1.06].forEach((dt) => this.tone(t + dt, { from: 98, to: 70, gain: 0.8, decay: 0.45 }));
    }

    brass(t, freqs, len, gain) {
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.Q.value = 2;
        f.frequency.setValueAtTime(600, t);
        f.frequency.exponentialRampToValueAtTime(3200, t + 0.05);
        f.frequency.exponentialRampToValueAtTime(1600, t + len);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.03);
        g.gain.setValueAtTime(gain, t + len * 0.8);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
        f.connect(g).connect(this.master);
        freqs.forEach((fr) => {
            [-7, 0, 7].forEach((cents) => {
                const o = this.ctx.createOscillator();
                o.type = 'sawtooth';
                o.frequency.value = fr;
                o.detune.value = cents;
                o.connect(f);
                o.start(t);
                o.stop(t + len + 0.3);
            });
        });
    }

    applause(sec = 3) {
        if (!this.ctx) return;
        const t0 = this.ctx.currentTime + 0.1;
        const n = Math.floor(sec * 70);
        for (let i = 0; i < n; i++) {
            const x = Math.random();
            const t = t0 + x * sec;
            const fade = 1 - Math.pow(x, 3);
            this.noiseHit(t, { freq: 1200 + Math.random() * 1600, q: 1.2, gain: (0.06 + Math.random() * 0.1) * fade, attack: 0.001, decay: 0.03 });
        }
    }

    stopAll() {
        this.drumStop(true);
        this.heartStop();
    }
}
