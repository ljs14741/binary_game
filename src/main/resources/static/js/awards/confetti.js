/*
 * 발표 순간 꽃가루. 양옆 아래에서 쏘아 올리고 위에서 흩날림. 3초 뿌리고 다 떨어지면 멈춤
 */

const COLORS = ['#ffe08a', '#f5c451', '#e0a12e', '#fff6d8', '#ff4d6d', '#ffffff', '#7dd3fc'];

export class Confetti {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.parts = [];
        this.raf = 0;
    }

    burst(sec = 3, gold = false) {
        this.resize();
        this.until = performance.now() + sec * 1000;
        this.gold = gold;
        const { w, h } = this;
        for (let i = 0; i < 90; i++) this.spawnCannon(i % 2 === 0, w, h);
        for (let i = 0; i < 60; i++) this.spawnRain(w, h, Math.random() * -h * 0.6);
        if (!this.raf) this.loop();
    }

    stop() {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.parts = [];
        if (this.ctx) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.w = this.canvas.clientWidth;
        this.h = this.canvas.clientHeight;
        this.canvas.width = this.w * dpr;
        this.canvas.height = this.h * dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    color() {
        const list = this.gold ? COLORS.slice(0, 4).concat('#ffffff') : COLORS;
        return list[Math.floor(Math.random() * list.length)];
    }

    spawnCannon(left, w, h) {
        const s = Math.max(w, h) / 900;
        const ang = (left ? -60 : -120) + (Math.random() * 30 - 15);
        const sp = (14 + Math.random() * 10) * s;
        this.parts.push(this.part(left ? 0 : w, h * 0.95, Math.cos(ang * Math.PI / 180) * sp, Math.sin(ang * Math.PI / 180) * sp, s));
    }

    spawnRain(w, h, y) {
        const s = Math.max(w, h) / 900;
        this.parts.push(this.part(Math.random() * w, y, (Math.random() - 0.5) * 2 * s, (1 + Math.random() * 2) * s, s));
    }

    part(x, y, vx, vy, s) {
        return {
            x, y, vx, vy,
            size: (7 + Math.random() * 8) * Math.max(0.8, s),
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            flip: Math.random() * Math.PI,
            vf: 0.08 + Math.random() * 0.12,
            round: Math.random() < 0.25,
            color: this.color()
        };
    }

    loop() {
        const { ctx, w, h } = this;
        const now = performance.now();
        if (now < this.until && Math.random() < 0.6) this.spawnRain(w, h, -20);
        ctx.clearRect(0, 0, w, h);
        this.parts = this.parts.filter((p) => p.y < h + 40);
        for (const p of this.parts) {
            p.vy += 0.22 * Math.max(0.8, w / 1200);
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.x += p.vx + Math.sin(p.flip) * 0.6;
            p.y += p.vy;
            p.rot += p.vr;
            p.flip += p.vf;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(1, Math.cos(p.flip));
            ctx.fillStyle = p.color;
            if (p.round) {
                ctx.beginPath();
                ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillRect(-p.size / 2, -p.size * 0.22, p.size, p.size * 0.44);
            }
            ctx.restore();
        }
        if (this.parts.length || now < this.until) {
            this.raf = requestAnimationFrame(() => this.loop());
        } else {
            this.raf = 0;
        }
    }
}
