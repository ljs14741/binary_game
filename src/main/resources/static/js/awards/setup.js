/*
 * 준비 화면: 모임 이름·참석자·상(또는 경품)·옵션. 설정은 localStorage 에 저장해 다음에 그대로.
 * 사용자 입력은 전부 textContent·value 로만 넣음 (innerHTML 금지)
 */

const STORE_KEY = 'bw_awards_v1';
const MAX_PEOPLE = 30;
const MAX_NAME = 10;
const MAX_AWARD = 20;
const MAX_SUB = 30;
const MAX_PRIZE = 25;
const SAMPLE = ['민수', '지영', '현우', '서연', '준호', '하은', '도윤', '수빈'];
const DEFAULT_PRIZES = ['백화점 상품권', '치킨 기프티콘', '커피 기프티콘'];

export const customText = (name) => `2026년 한 해 동안 '${name}'에 걸맞은 활약을 펼쳤기에`;

export class Setup {
    constructor(root, packs, onError) {
        this.root = root;
        this.packs = packs;
        this.onError = onError;
        this.$ = (id) => document.getElementById(id);
        this.state = this.load();
        this.bind();
        this.render();
    }

    // ── 저장
    load() {
        const base = { mode: 'award', team: '', people: [], pack: 'company', lists: {}, auto: {}, prizes: DEFAULT_PRIZES.slice(), multi: false, tension: 'normal', rigs: {} };
        try {
            const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (saved && typeof saved === 'object') Object.assign(base, saved);
        } catch (e) { }
        base.people = (Array.isArray(base.people) ? base.people : []).map((p) => String(p).slice(0, MAX_NAME)).slice(0, MAX_PEOPLE);
        for (const p of this.packs) {
            if (!Array.isArray(base.lists[p.key])) {
                base.lists[p.key] = p.awards.map((a, i) => ({ id: p.key + i, name: a.name, sub: a.sub, text: a.text, grand: a.grand, on: false }));
                base.auto[p.key] = true;
            }
        }
        if (!this.packs.some((p) => p.key === base.pack)) base.pack = this.packs[0].key;
        return base;
    }

    save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(this.state)); } catch (e) { }
    }

    // ── 입력 연결
    bind() {
        const $ = this.$;
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => this.set({ mode: b.dataset.mode })));
        $('aw-team').addEventListener('input', (e) => { this.state.team = e.target.value.trim().slice(0, 12); this.save(); });
        const nameInput = $('aw-name-input');
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.addNames(nameInput.value); nameInput.value = ''; }
        });
        nameInput.addEventListener('input', () => {
            if (/[,\n、]/.test(nameInput.value)) {
                const parts = nameInput.value.split(/[,\n、]/);
                nameInput.value = parts.pop();
                this.addNames(parts.join(','));
            }
        });
        $('aw-name-add').addEventListener('click', () => { this.addNames(nameInput.value); nameInput.value = ''; nameInput.focus(); });
        $('aw-sample').addEventListener('click', () => this.addNames(SAMPLE.join(',')));
        $('aw-packs').querySelectorAll('[data-pack]').forEach((b) => b.addEventListener('click', () => this.set({ pack: b.dataset.pack })));
        $('aw-award-add').addEventListener('click', () => this.addCustomAward());
        $('aw-prize-add').addEventListener('click', () => {
            if (this.state.prizes.length < MAX_PEOPLE) { this.state.prizes.push(''); this.render(); }
        });
        $('aw-multi').addEventListener('change', (e) => this.set({ multi: e.target.checked }));
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.addEventListener('click', () => this.set({ tension: b.dataset.tension })));
    }

    set(patch) {
        Object.assign(this.state, patch);
        this.save();
        this.render();
    }

    addNames(raw) {
        const names = String(raw).split(/[,\n、]/).map((s) => s.trim().slice(0, MAX_NAME)).filter(Boolean);
        let dup = false;
        for (const n of names) {
            if (this.state.people.includes(n)) { dup = true; continue; }
            if (this.state.people.length >= MAX_PEOPLE) { this.onError(`참석자는 ${MAX_PEOPLE}명까지예요`); break; }
            this.state.people.push(n);
        }
        if (dup) this.onError('같은 이름은 한 번만 넣을 수 있어요 (민수A·민수B 처럼 구분해 주세요)');
        this.set({});
    }

    removeName(name) {
        this.state.people = this.state.people.filter((p) => p !== name);
        this.set({});
    }

    list() {
        return this.state.lists[this.state.pack];
    }

    // 인원 수만큼 위에서부터 자동 체크. 대상은 항상 체크 (사용자가 직접 고치기 전까지만)
    autoCheck() {
        if (!this.state.auto[this.state.pack]) return;
        const n = this.state.people.length >= 2 ? this.state.people.length : 5;
        let left = n - 1;
        for (const a of this.list()) {
            if (a.grand) a.on = true;
            else a.on = left-- > 0;
        }
    }

    addCustomAward() {
        const list = this.list();
        const at = list.findIndex((a) => a.grand);
        const item = { id: 'c' + Date.now(), name: '', sub: '', text: '', grand: false, on: true, custom: true };
        list.splice(at < 0 ? list.length : at, 0, item);
        this.state.auto[this.state.pack] = false;
        this.render();
        const inputs = this.$('aw-award-list').querySelectorAll('.aw-row-name');
        const el = inputs[at < 0 ? inputs.length - 1 : at];
        if (el) el.focus();
    }

    // ── 그리기
    render() {
        const s = this.state;
        const $ = this.$;
        this.autoCheck();
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
        $('aw-team').value = s.team;
        $('aw-award-block').hidden = s.mode !== 'award';
        $('aw-prize-block').hidden = s.mode !== 'prize';
        $('aw-rig-wrap').hidden = s.mode !== 'award';
        $('aw-start').textContent = s.mode === 'award' ? '🎤 시상식 시작' : '🎁 추첨 시작';
        $('aw-multi-label').textContent = s.mode === 'award' ? '한 사람이 상 여러 개 받기' : '당첨된 사람도 다음 추첨에 또 나오기';
        this.renderChips();
        this.renderAwards();
        this.renderPrizes();
        const forced = this.count() > s.people.length && s.people.length >= 2;
        $('aw-multi').checked = s.multi || forced;
        $('aw-multi').disabled = forced;
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tension === s.tension)));
        this.renderRigs();
        this.save();
    }

    count() {
        return this.state.mode === 'award' ? this.list().filter((a) => a.on).length : this.state.prizes.length;
    }

    renderChips() {
        const box = this.$('aw-chips');
        box.replaceChildren();
        for (const name of this.state.people) {
            const chip = el('span', 'aw-chip', name);
            const x = el('button', '', '✕');
            x.type = 'button';
            x.setAttribute('aria-label', `${name} 빼기`);
            x.addEventListener('click', () => this.removeName(name));
            chip.append(x);
            box.append(chip);
        }
        this.$('aw-people-count').textContent = `${this.state.people.length}명 · 2~30명`;
        this.$('aw-sample').hidden = this.state.people.length > 0;
    }

    renderAwards() {
        const s = this.state;
        this.$('aw-packs').querySelectorAll('[data-pack]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pack === s.pack)));
        const box = this.$('aw-award-list');
        box.replaceChildren();
        for (const a of this.list()) {
            const row = el('div', 'aw-row' + (a.on ? '' : ' is-off'));
            const cb = el('input');
            cb.type = 'checkbox';
            cb.checked = a.on;
            cb.disabled = a.grand;
            cb.setAttribute('aria-label', `${a.name || '새 상'} 고르기`);
            cb.addEventListener('change', () => { a.on = cb.checked; s.auto[s.pack] = false; this.render(); });
            const text = el('div', 'aw-row-text');
            const name = el('input', 'aw-row-name');
            name.value = a.name;
            name.maxLength = MAX_AWARD;
            name.placeholder = '상 이름 (20자)';
            name.setAttribute('aria-label', '상 이름');
            name.addEventListener('input', () => { a.name = name.value; this.save(); });
            name.addEventListener('change', () => { a.name = name.value.trim(); this.renderRigs(); this.save(); });
            text.append(name);
            if (a.custom) {
                const sub = el('input', 'aw-row-sub');
                sub.value = a.sub;
                sub.maxLength = MAX_SUB;
                sub.placeholder = '한 줄 설명 (30자, 비워도 됨)';
                sub.addEventListener('input', () => { a.sub = sub.value; this.save(); });
                text.append(sub);
            } else {
                text.append(el('span', 'aw-row-sub', a.sub));
            }
            row.append(cb, text);
            if (a.grand) row.append(el('span', 'aw-badge', '마지막'));
            if (a.custom) {
                const del = el('button', 'aw-row-del', '✕');
                del.type = 'button';
                del.setAttribute('aria-label', '이 상 지우기');
                del.addEventListener('click', () => { s.lists[s.pack] = this.list().filter((x) => x !== a); this.render(); });
                row.append(del);
            }
            box.append(row);
        }
        const n = this.list().filter((a) => a.on).length;
        this.$('aw-award-count').textContent = `${n}개 · 대상은 맨 마지막`;
    }

    renderPrizes() {
        const box = this.$('aw-prize-list');
        box.replaceChildren();
        this.state.prizes.forEach((p, i) => {
            const row = el('div', 'aw-row');
            row.append(el('span', 'aw-rank', `${i + 1}등`));
            const input = el('input', 'aw-row-name');
            input.value = p;
            input.maxLength = MAX_PRIZE;
            input.placeholder = '경품 이름';
            input.setAttribute('aria-label', `${i + 1}등 경품`);
            input.addEventListener('input', () => { this.state.prizes[i] = input.value; this.save(); });
            const del = el('button', 'aw-row-del', '✕');
            del.type = 'button';
            del.setAttribute('aria-label', `${i + 1}등 지우기`);
            del.addEventListener('click', () => { this.state.prizes.splice(i, 1); this.render(); });
            row.append(input, del);
            box.append(row);
        });
    }

    renderRigs() {
        const box = this.$('aw-rig-list');
        box.replaceChildren();
        const people = this.state.people;
        for (const a of this.list().filter((x) => x.on)) {
            const row = el('label', 'aw-rig-row');
            row.append(el('span', '', a.name || '새 상'));
            const sel = el('select');
            sel.append(new Option('랜덤', ''));
            people.forEach((p) => sel.append(new Option(p, p)));
            sel.value = people.includes(this.state.rigs[a.id]) ? this.state.rigs[a.id] : '';
            sel.addEventListener('change', () => { this.state.rigs[a.id] = sel.value; this.save(); });
            row.append(sel);
            box.append(row);
        }
    }

    // 시작할 설정. 문제가 있으면 문구를 돌려줌
    config() {
        const s = this.state;
        if (s.people.length < 2) return { error: '참석자를 2명 이상 넣어 주세요' };
        let items;
        if (s.mode === 'award') {
            const on = this.list().filter((a) => a.on);
            if (on.some((a) => !a.name.trim())) return { error: '이름이 빈 상이 있어요' };
            items = on.filter((a) => !a.grand).concat(on.filter((a) => a.grand)).map((a) => ({
                name: a.name.trim(),
                sub: (a.sub || '').trim(),
                text: a.custom || !a.text ? customText(a.name.trim()) : a.text,
                grand: a.grand,
                rig: s.rigs[a.id] || ''
            }));
        } else {
            const prizes = s.prizes.map((p, i) => ({ rank: i + 1, name: p.trim() }));
            if (prizes.some((p) => !p.name)) return { error: '이름이 빈 경품이 있어요' };
            items = prizes.reverse().map((p) => ({ name: `${p.rank}등 ${p.name}`, sub: p.name, rank: p.rank, grand: p.rank === 1 }));
        }
        if (!items.length) return { error: s.mode === 'award' ? '상을 하나 이상 골라 주세요' : '경품을 하나 이상 넣어 주세요' };
        return {
            mode: s.mode,
            team: s.team || '우리 팀',
            people: s.people.slice(),
            items,
            multi: s.multi,
            tension: s.tension,
            pack: s.pack
        };
    }
}

function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}
