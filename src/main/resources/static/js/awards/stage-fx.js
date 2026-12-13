/*
 * 무대 화면 도우미: 이름표 배치, 큰 카드로 날아오기(FLIP), 스포트라이트, 화면 흔들기.
 * Stage 에 섞어 씀 (Object.assign(Stage.prototype, stageFx))
 */

const CARD_RATIO = 1.45;

export const stageFx = {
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
    },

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
    },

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
    },

    shake(px, sec) {
        const s = this.el.shake;
        s.style.setProperty('--sa', px + 'px');
        s.style.setProperty('--sd', sec + 's');
        s.classList.remove('is-shake');
        void s.offsetWidth;
        s.classList.add('is-shake');
    }
};

// 반전 문구: 받침 있으면 "서연이 아니라!", 없으면 "민수가 아니라!"
export function notThis(name) {
    const code = name.charCodeAt(name.length - 1) - 0xac00;
    if (code < 0 || code > 11171) return `${name}… 가 아니라!`;
    return `${name}${code % 28 ? '이' : '가'} 아니라!`;
}

export function card(name) {
    const c = document.createElement('div');
    c.className = 'aw-card';
    c.textContent = name;
    return c;
}
