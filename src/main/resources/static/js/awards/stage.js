/*
 * 무대 연출. 상 하나마다: 0 봉투 → A 탈락 → B 최후 3인 → C 결승 2인(스포트라이트 왕복 감속) → 정지·1초 정적 → (반전) → D 발표.
 * 수상자는 plan.js 가 이미 정함. 여기선 시간·소리·빛·떨림만 다룸. 화면 두 번 탭 = 바로 발표
 */

import { Confetti } from './confetti.js';

const CARD_RATIO = 1.45;

export class Stage {
    constructor(audio, hooks) {
        this.audio = audio;
        this.hooks = hooks;   // { onClose, onCert }
        const $ = (id) => document.getElementById(id);
        this.el = {
            stage: $('aw-stage'), zoom: $('aw-zoom'), shake: $('aw-shake'), grid: $('aw-grid'), final: $('aw-final'),
            env: $('aw-envelope'), envKicker: $('aw-env-kicker'), envName: $('aw-env-name'), envSub: $('aw-env-sub'), drum: $('aw-drum'),
            strip: $('aw-strip'), stripName: $('aw-strip-name'), stripSub: $('aw-strip-sub'), beam: $('aw-beam'), pool: $('aw-pool'),
            twist: $('aw-twist'), tear: $('aw-tear'), reveal: $('aw-reveal'), rvKicker: $('aw-reveal-kicker'), rvName: $('aw-reveal-name'),
            rvSub: $('aw-reveal-sub'), mini: $('aw-mini'), envStep: $('aw-env-step'),
            order: $('aw-order'), orderTitle: $('aw-order-title'), orderList: $('aw-order-list'), orderGo: $('aw-order-go'), next: $('aw-next'), certBtn: $('aw-cert-view'),
            flash: $('aw-flash'), host: $('aw-host'), progress: $('aw-progress'), sound: $('aw-sound'), full: $('aw-full'), close: $('aw-close')
        };
        this.confetti = new Confetti($('aw-confetti'));
        this.waiters = new Set();
        this.bind();
    }

    bind() {
        const e = this.el;
        this.syncSound();
        e.sound.addEventListener('click', () => { this.audio.unlock(); this.audio.setMuted(!this.audio.muted); this.syncSound(); });
        const canFull = document.fullscreenEnabled || document.webkitFullscreenEnabled;
        e.full.hidden = !canFull;
        e.full.addEventListener('click', () => this.toggleFullscreen());
        e.close.addEventListener('click', () => {
            if (!window.confirm('시상식을 그만할까요?')) return;
            this.close();
            this.hooks.onClose();
        });
        e.certBtn.addEventListener('click', () => this.hooks.onCert(this.round));
        e.mini.addEventListener('click', () => this.hooks.onCert(this.round));
        let lastTap = 0;
        e.stage.addEventListener('pointerdown', (ev) => {
            if (ev.target.closest('button')) return;
            const now = performance.now();
            if (now - lastTap < 350 && this.running) this.skip();
            lastTap = now;
        });
    }

    syncSound() {
        this.el.sound.textContent = this.audio.muted ? '🔇' : '🔊';
        this.el.sound.setAttribute('aria-label', this.audio.muted ? '소리 켜기' : '소리 끄기');
    }

    toggleFullscreen() {
        const st = this.el.stage;
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        try {
            if (fsEl) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            else (st.requestFullscreen || st.webkitRequestFullscreen).call(st);
        } catch (err) { }
    }

    open() {
        this.aborted = false;
        this.el.stage.hidden = false;
        document.documentElement.style.overflow = 'hidden';
        if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { this.lock = l; }).catch(() => { });
    }

    close() {
        this.aborted = true;
        this.running = false;
        this.audio.stopAll();
        this.confetti.stop();
        this.wakeAll();
        this.el.stage.hidden = true;
        document.documentElement.style.overflow = '';
        if (this.lock) { this.lock.release().catch(() => { }); this.lock = null; }
        if (document.fullscreenElement || document.webkitFullscreenElement) this.toggleFullscreen();
    }

    // ── 기다리기: 시간이 되거나, 빨리 감기·닫기면 바로 풀림
    wait(ms) {
        return new Promise((res) => {
            if (this.skipping || this.aborted) return res();
            const done = () => { clearTimeout(t); this.waiters.delete(done); res(); };
            const t = setTimeout(done, ms);
            this.waiters.add(done);
        });
    }

    wakeAll() {
        [...this.waiters].forEach((f) => f());
    }

    skip() {
        this.skipping = true;
        this.audio.stopAll();
        this.wakeAll();
    }

    get stopped() {
        return this.skipping || this.aborted;
    }

    // ── 상 하나. 'next' 를 돌려주면 다음 상으로
    async playRound(r, total, certCanvas) {
        this.round = r;
        this.reset();
        const e = this.el;
        e.stage.classList.toggle('is-gold', r.grand);
        e.progress.textContent = `${r.index + 1} / ${total}`;
        await this.envelope(r, total);
        if (this.aborted) return 'abort';
        this.running = true;
        this.skipping = false;
        await this.sequence(r);
        if (this.aborted) return 'abort';
        this.running = false;
        this.skipping = false;
        await this.reveal(r, total, certCanvas);
        return new Promise((res) => {
            e.next.onclick = () => { e.next.onclick = null; res('next'); };
            this.waiters.add(() => res('abort'));
        });
    }

    // 상이 둘 이상이면 무대 시작에 "오늘의 시상 순서" (상 이름만, 받을 사람은 안 나옴)
    showOrder(plan) {
        const e = this.el;
        const rounds = plan.rounds;
        if (rounds.length < 2) return Promise.resolve();
        this.reset();
        const prize = plan.mode === 'prize';
        e.progress.textContent = '';
        e.orderTitle.textContent = prize ? '오늘의 추첨 순서' : '오늘의 시상 순서';
        e.orderList.replaceChildren(...rounds.map((r) => {
            const li = document.createElement('li');
            li.textContent = r.item.name;
            if (r.grand) li.className = 'is-grand';
            return li;
        }));
        e.orderGo.textContent = prize ? '첫 번째 추첨 ▶' : '첫 번째 상 발표 ▶';
        this.host(prize ? `오늘 경품은 모두 ${rounds.length}개입니다!` : `오늘 시상은 모두 ${rounds.length}개입니다!`);
        e.order.hidden = false;
        return new Promise((res) => {
            e.orderGo.onclick = () => { e.orderGo.onclick = null; this.audio.unlock(); e.order.hidden = true; res(); };
            this.waiters.add(res);
        });
    }

    reset() {
        const e = this.el;
        this.audio.stopAll();
        this.confetti.stop();
        e.grid.replaceChildren();
        e.final.replaceChildren();
        e.final.className = 'aw-final';
        e.stage.classList.remove('is-duel');
        e.zoom.style.transition = '';
        e.zoom.style.transform = '';
        e.beam.classList.remove('is-on');
        e.pool.classList.remove('is-on');
        e.strip.classList.remove('is-on');
        e.twist.hidden = true;
        e.tear.hidden = true;
        e.reveal.hidden = true;
        e.order.hidden = true;
        e.mini.replaceChildren();
        this.waiters.clear();
        this.cards = new Map();
    }

    host(text) {
        this.el.host.textContent = text ? '🎤 ' + text : '';
    }

    // 0. 봉투: 사회자가 두구두구를 누를 때까지 기다림
    envelope(r, total) {
        const e = this.el;
        const prize = !!r.item.rank;
        const solo = total === 1;
        e.envKicker.textContent = prize ? `${r.item.rank}등 경품` : solo ? '2026 송년회 시상식' : r.grand ? '대망의 마지막 상' : r.index === 0 ? '첫 번째 상' : '다음 상은';
        e.envName.textContent = prize ? r.item.sub : r.item.name;
        e.envSub.textContent = prize ? `${r.item.rank}등` : r.item.sub ? (r.item.sub.startsWith('"') ? r.item.sub : `"${r.item.sub}"`) : '';
        const next = this.plan && this.plan.rounds[r.index + 1];
        e.envStep.textContent = solo ? '' : `${r.index + 1} / ${total} · ${next ? `다음은 ${next.item.rank ? next.item.rank + '등' : next.item.name}` : '마지막 순서'}`;
        if (prize) this.host(r.grand ? `대망의 1등, ${r.item.sub}! 숨 한번 고르시고…` : `${r.item.rank}등 ${r.item.sub} 추첨! 과연 누구에게?`);
        else if (r.grand && solo) this.host(`지금부터 ${r.item.name}을 발표하겠습니다. 모두 숨 한번 고르시고…`);
        else if (r.grand) this.host(`드디어 마지막, ${r.item.name}입니다. 숨 한번 고르시고…`);
        else this.host(`${r.index === 0 ? '첫 번째 상' : '다음은'} ${r.item.name}! 과연 누구일까요?`);
        e.env.hidden = false;
        e.env.style.animation = 'none';
        void e.env.offsetWidth;
        e.env.style.animation = '';
        this.audio.whoosh();
        return new Promise((res) => {
            e.drum.onclick = () => {
                e.drum.onclick = null;
                this.audio.unlock();
                e.env.hidden = true;
                this.hooks.onDrum && this.hooks.onDrum(r);
                res();
            };
            this.waiters.add(res);
        });
    }

    async sequence(r) {
        const e = this.el;
        const prize = !!r.item.rank;
        e.stripName.textContent = prize ? `${r.item.rank}등 · ${r.item.sub}` : r.item.name;
        e.stripSub.textContent = prize ? '' : r.item.sub;
        e.strip.classList.add('is-on');
        const n = r.candidates.length;
        if (n === 1) {
            this.host('남은 한 분! 바로 발표합니다');
            this.audio.drumStart(0.6);
            this.flipTo([r.winner], 'is-trio');
            await this.wait(1600);
            this.audio.drumStop(true);
            return;
        }
        this.audio.drumStart(0.25);
        if (n > 3) await this.phaseEliminate(r);
        if (this.stopped) return;
        const third = r.elimination.third;
        if (third) await this.phaseTrio(r, third);
        if (this.stopped) return;
        await this.phaseDuel(r);
    }

    // A. 탈락: 이름표 전부 → 하나씩 회색으로 떨어짐
    async phaseEliminate(r) {
        this.layoutGrid(r.candidates);
        this.host('후보가 좁혀지고 있습니다…');
        await this.wait(800);
        const t0 = performance.now();
        const ticks = r.elimination.ticks;
        for (let i = 0; i < ticks.length; i++) {
            const tick = ticks[i];
            await this.wait(Math.max(0, t0 + tick.at * 1000 - performance.now()));
            if (this.stopped) return;
            tick.names.forEach((name) => {
                const c = this.cards.get(name);
                if (c) {
                    c.style.setProperty('--tilt', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
                    c.classList.add('is-out');
                }
            });
            this.audio.thud();
            this.audio.drumLevel(0.25 + 0.4 * ((i + 1) / ticks.length), 0.3);
            if (i === ticks.length - 2) this.host('네 명 남았습니다…');
        }
        await this.wait(650);
    }

    // B. 최후 3인: 가운데로 크게 → 멈춤 → 1명 탈락
    async phaseTrio(r, third) {
        const names = r.candidates.filter((p) => r.finalists.includes(p) || p === third);
        this.flipTo(names, 'is-trio');
        this.host('세 명 남았습니다!');
        this.audio.drumLevel(0.7, 0.5);
        this.shake(4, 0.35);
        await this.wait(r.trioPause * 1000);
        if (this.stopped) return;
        const c = this.cards.get(third);
        c.style.setProperty('--tilt', '-7deg');
        c.classList.add('is-out');
        this.audio.thud();
        this.shake(6, 0.35);
        await this.wait(750);
    }

    // C. 결승 2인: 빛이 둘 사이를 왕복하며 느려짐 + 심장 박동 + 떨림 + 줌인 → 딱 멈춤 → 1초 정적 → (반전)
    async phaseDuel(r) {
        const e = this.el;
        const pair = r.candidates.filter((p) => r.finalists.includes(p));
        this.flipTo(pair, 'is-duel');
        await this.wait(450);
        if (this.stopped) return;
        const total = r.finalSeconds;
        e.stage.classList.add('is-duel');
        e.final.classList.add('is-tense');
        e.zoom.style.transition = `transform ${total}s cubic-bezier(0.4, 0, 0.6, 1)`;
        e.zoom.style.transform = 'scale(1.08)';
        this.host(r.grand ? (r.item.rank ? '대망의 1등은…' : '올해의 대상은…') : '두 분 중 한 분입니다…!');
        this.audio.drumLevel(1, total * 0.9);
        this.audio.heartStart(total, 0.8, 0.36, (k) => {
            e.final.style.setProperty('--j', `${(0.4 + k * 2.6).toFixed(2)}px`);
            if (navigator.vibrate) navigator.vibrate(22 + Math.round(k * 25));
        });
        const loser = pair.find((p) => p !== r.winner);
        const target = pair.indexOf(r.twist ? loser : r.winner);
        const hops = r.hops;
        let lit = target ^ (hops.length % 2);
        this.light(pair, lit, 0.08);
        for (const gap of hops) {
            await this.wait(gap * 1000);
            if (this.stopped) return;
            lit ^= 1;
            this.light(pair, lit, Math.min(0.32, gap * 0.55));
            this.audio.tick(gap > 0.5);
        }
        // 정지: 딱 → 모든 소리 끊고 1초 정적
        this.audio.stopAll();
        this.audio.stopHit();
        e.final.classList.add('is-frozen');
        this.shake(3, 0.2);
        this.host('');
        if (navigator.vibrate) navigator.vibrate(0);
        await this.wait(1000);
        if (this.stopped || !r.twist) return;
        e.twist.textContent = notThis(loser);
        e.twist.hidden = false;
        this.audio.dudung();
        this.shake(10, 0.55);
        this.host('반전입니다!!');
        await this.wait(600);
        if (this.stopped) return;
        const winIdx = pair.indexOf(r.winner);
        this.light(pair, winIdx, 0.25);
        this.audio.whoosh();
        const lc = this.cards.get(loser);
        lc.style.setProperty('--tilt', winIdx ? '-9deg' : '9deg');
        lc.classList.add('is-out');
        await this.wait(900);
        e.twist.hidden = true;
    }

    // D. 발표: 봉투 찢기 + 이름 + 꽃가루 + 심벌·팡파르·박수 + 크게 흔들림
    async reveal(r, total, certCanvas) {
        const e = this.el;
        const prize = !!r.item.rank;
        this.audio.stopAll();
        e.final.replaceChildren();
        e.grid.replaceChildren();
        e.beam.classList.remove('is-on');
        e.pool.classList.remove('is-on');
        e.strip.classList.remove('is-on');
        e.stage.classList.remove('is-duel');
        e.zoom.style.transition = 'transform 0.5s ease-out';
        e.zoom.style.transform = '';
        e.twist.hidden = true;
        e.tear.hidden = false;
        e.tear.querySelectorAll('i').forEach((i) => { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; });
        e.flash.classList.remove('is-on');
        void e.flash.offsetWidth;
        e.flash.classList.add('is-on');
        this.shake(14, 0.6);
        this.audio.cymbal();
        this.audio.fanfare();
        setTimeout(() => this.audio.applause(3.2), 900);
        this.confetti.burst(3, r.grand);
        if (navigator.vibrate) navigator.vibrate([70, 40, 150]);
        e.rvKicker.textContent = prize ? `🎁 ${r.item.rank}등 ${r.item.sub}` : `🏆 ${r.item.name}`;
        e.rvName.textContent = r.winner;
        e.rvSub.textContent = prize ? '당첨을 축하합니다! 🎉' : '축하합니다! 🎉';
        if (certCanvas) e.mini.append(certCanvas);
        e.mini.hidden = !certCanvas;
        e.certBtn.hidden = !certCanvas;
        const last = r.index === total - 1;
        e.next.textContent = last ? (prize ? '추첨 결과 보기 ▶' : '시상 결과 보기 ▶') : (prize ? '다음 추첨 ▶' : '다음 상 ▶');
        e.reveal.hidden = false;
        [e.rvKicker, e.rvName, e.rvSub].forEach((x) => { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; });
        this.host(prize ? '축하합니다! 🎉 큰 박수 부탁드립니다!' : '축하합니다! 🎉 수상 소감 한마디 부탁드립니다!');
        this.hooks.onReveal && this.hooks.onReveal(r);
        setTimeout(() => { e.tear.hidden = true; }, 800);
    }

    // ── 화면 도우미
    layoutGrid(names) {
        const g = this.el.grid;
        g.replaceChildren();
        g.classList.add('is-on');
        const n = names.length;
        const gap = n > 16 ? 8 : 12;
        const W = (g.clientWidth || window.innerWidth * 0.8) - 2;   // 소수점 폭 때문에 한 줄 덜 들어가는 것 방지
        const H = g.clientHeight || window.innerHeight * 0.6;
        let best = 0;
        for (let cols = 1; cols <= n; cols++) {
            const rows = Math.ceil(n / cols);
            const w = Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * CARD_RATIO);
            best = Math.max(best, w);
        }
        const w = Math.floor(Math.min(best, 230));
        g.style.setProperty('--gap', gap + 'px');
        g.style.setProperty('--cw', w + 'px');
        g.style.setProperty('--ch', Math.floor(w / CARD_RATIO) + 'px');
        names.forEach((name, i) => {
            const c = card(name);
            c.style.setProperty('--fs', Math.min(w * 0.22, (w - 14) / (Array.from(name).length * 0.98)).toFixed(1) + 'px');
            c.style.setProperty('--d', (i * Math.min(0.04, 0.6 / n)).toFixed(3) + 's');
            g.append(c);
            this.cards.set(name, c);
        });
    }

    // 지금 보이는 이름표 위치에서 큰 카드로 날아오게 (FLIP)
    flipTo(names, layout) {
        const f = this.el.final;
        const from = new Map();
        names.forEach((n) => { const c = this.cards.get(n); if (c && c.isConnected) from.set(n, c.getBoundingClientRect()); });
        f.replaceChildren();
        f.className = 'aw-final ' + layout;
        const next = new Map();
        names.forEach((name, i) => {
            if (layout === 'is-duel' && i === 1) f.append(Object.assign(document.createElement('div'), { className: 'aw-vs', textContent: 'VS' }));
            const c = card(name);
            f.append(c);
            next.set(name, c);
        });
        this.el.grid.replaceChildren();
        this.cards = next;
        next.forEach((c, name) => {
            const a = from.get(name);
            if (!a) return;
            const b = c.getBoundingClientRect();
            c.style.transition = 'none';
            c.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
            void c.offsetWidth;
            c.style.transition = '';
            c.style.transform = '';
        });
        // 긴 이름은 카드 안에 들어가게 글자를 줄임
        const longest = Math.max(...names.map((n) => Array.from(n).length));
        if (longest > 4) {
            const vmin = (layout === 'is-duel' ? 40 : 30) / longest;
            next.forEach((c) => c.style.setProperty('--fs', `${vmin.toFixed(1)}vmin`));
        }
    }

    light(pair, idx, dur) {
        const e = this.el;
        pair.forEach((name, i) => {
            const c = this.cards.get(name);
            c.classList.toggle('is-lit', i === idx);
            c.classList.toggle('is-dim', i !== idx);
        });
        // 줌(확대) 중이라 화면 좌표를 줌 안쪽 좌표로 바꿔서 씀
        const c = this.cards.get(pair[idx]).getBoundingClientRect();
        const z = e.zoom.getBoundingClientRect();
        const k = z.width / e.stage.clientWidth;
        const cx = (c.left + c.width / 2 - z.left) / k;
        const dx = cx - e.stage.clientWidth / 2;
        const dy = (c.top + c.height * 0.6 - z.top) / k;
        const bottom = (c.bottom - z.top) / k;
        const len = Math.hypot(dx, dy);
        e.beam.style.transition = `transform ${dur}s ease-out, height ${dur}s ease-out, opacity 0.4s`;
        e.beam.style.height = `${len}px`;
        e.beam.style.transform = `rotate(${(-Math.atan2(dx, dy) * 180 / Math.PI).toFixed(2)}deg)`;
        e.beam.classList.add('is-on');
        e.pool.style.transition = `left ${dur}s ease-out, top ${dur}s ease-out`;
        e.pool.style.left = `${cx}px`;
        e.pool.style.top = `${bottom}px`;
        e.pool.classList.add('is-on');
    }

    shake(px, sec) {
        const s = this.el.shake;
        s.style.setProperty('--sa', px + 'px');
        s.style.setProperty('--sd', sec + 's');
        s.classList.remove('is-shake');
        void s.offsetWidth;
        s.classList.add('is-shake');
    }
}

// 반전 문구: 받침 있으면 "서연이 아니라!", 없으면 "민수가 아니라!"
function notThis(name) {
    const code = name.charCodeAt(name.length - 1) - 0xac00;
    if (code < 0 || code > 11171) return `${name}… 가 아니라!`;
    return `${name}${code % 28 ? '이' : '가'} 아니라!`;
}

function card(name) {
    const c = document.createElement('div');
    c.className = 'aw-card';
    c.textContent = name;
    return c;
}
