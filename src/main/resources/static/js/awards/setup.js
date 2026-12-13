/*
 * 준비 화면. 첫 화면은 "대상 하나 발표" 만: 대상 카드 + 참석자 글상자 하나 + 큰 버튼.
 * 다른 상·모임 이름·긴장감·몰래 정하기는 접힌 칸. 설정은 localStorage 에 저장해 다음에 그대로.
 * 사용자 입력은 전부 textContent·value 로만 넣음 (innerHTML 금지)
 */

const STORE_KEY = 'bw_awards_v2';
const MAX_PEOPLE = 30;
const MAX_NAME = 10;
const MAX_AWARD = 20;
const MAX_SUB = 30;
const MAX_PRIZE = 25;
const SAMPLE = '민수 지영 현우 서연 준호 하은 도윤 수빈';
const DEFAULT_PRIZES = ['백화점 상품권', '치킨 기프티콘', '커피 기프티콘'];
const SPLIT = /[\s,、]+/;

export const customText = (name) => `2026년 한 해 동안 '${name}'에 걸맞은 활약을 펼쳤기에`;

export class Setup {
    constructor(root, grand, packs, onError) {
        this.root = root;
        this.grand = grand;
        this.packs = packs;
        this.onError = onError;
        this.part2 = false;   // 2부: 대상은 1부에서 발표했으니 빼고 시작
        this.$ = (id) => document.getElementById(id);
        this.state = this.load();
        this.bind();
        this.render();
    }

    // ── 저장
    load() {
        const base = { mode: 'award', team: '', text: '', grandName: this.grand.name, grandSub: this.grand.sub, pack: 'company', lists: {}, prizes: DEFAULT_PRIZES.slice(), multi: false, tension: 'normal', rigs: {} };
        try {
            const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (saved && typeof saved === 'object') Object.assign(base, saved);
        } catch (e) { }
        base.text = String(base.text || '').slice(0, 600);
        for (const p of this.packs) {
            if (!Array.isArray(base.lists[p.key])) {
                base.lists[p.key] = p.awards.map((a, i) => ({ id: p.key + i, name: a.name, sub: a.sub, text: a.text, on: false }));
            }
        }
        if (!this.packs.some((p) => p.key === base.pack)) base.pack = this.packs[0].key;
        return base;
    }

    save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(this.state)); } catch (e) { }
    }

    // 글상자 → 이름 목록 (같은 이름은 한 번, 10자, 30명까지)
    people() {
        const out = [];
        for (const raw of this.state.text.split(SPLIT)) {
            const n = raw.trim().slice(0, MAX_NAME);
            if (n && !out.includes(n)) out.push(n);
        }
        return out.slice(0, MAX_PEOPLE);
    }

    // ── 입력 연결
    bind() {
        const $ = this.$;
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => this.set({ mode: b.dataset.mode })));
        const ta = $('aw-people');
        ta.addEventListener('input', () => { this.state.text = ta.value; this.save(); this.renderPeople(); });
        $('aw-sample').addEventListener('click', () => { this.state.text = SAMPLE; this.set({}); });
        $('aw-team').addEventListener('input', (e) => { this.state.team = e.target.value.trim().slice(0, 12); this.save(); });
        $('aw-hero-edit').addEventListener('click', () => this.editHero(true));
        $('aw-hero-done').addEventListener('click', () => this.editHero(false));
        $('aw-hero-include').addEventListener('click', () => { this.part2 = false; this.render(); });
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

    editHero(open) {
        const $ = this.$;
        if (open) {
            $('aw-hero-name-input').value = this.state.grandName;
            $('aw-hero-sub-input').value = this.state.grandSub;
        } else {
            this.state.grandName = $('aw-hero-name-input').value.trim().slice(0, MAX_AWARD) || this.grand.name;
            this.state.grandSub = $('aw-hero-sub-input').value.trim().slice(0, MAX_SUB);
        }
        $('aw-hero-view').hidden = open;
        $('aw-hero-form').hidden = !open;
        if (open) $('aw-hero-name-input').focus();
        else this.set({});
    }

    // 2부: 같은 참석자로, 다른 상 칸을 펼쳐서
    startPart2() {
        this.part2 = true;
        this.state.mode = 'award';
        this.render();
        this.$('aw-more-awards').open = true;
    }

    removeName(name) {
        this.state.text = this.people().filter((p) => p !== name).join(' ');
        this.set({});
    }

    list() {
        return this.state.lists[this.state.pack];
    }

    picked() {
        return this.list().filter((a) => a.on);
    }

    addCustomAward() {
        this.list().push({ id: 'c' + Date.now(), name: '', sub: '', text: '', on: true, custom: true });
        this.render();
        const inputs = this.$('aw-award-list').querySelectorAll('.aw-row-name');
        if (inputs.length) inputs[inputs.length - 1].focus();
    }

    // ── 그리기
    render() {
        const s = this.state;
        const $ = this.$;
        const award = s.mode === 'award';
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
        $('aw-hero').hidden = !award;
        $('aw-steps').hidden = !award;
        $('aw-hero').classList.toggle('is-part2', this.part2);
        $('aw-hero-part2').hidden = !this.part2;
        $('aw-hero-name').textContent = s.grandName;
        $('aw-hero-sub').textContent = s.grandSub;
        $('aw-more-awards').hidden = !award;
        $('aw-prize-block').hidden = award;
        $('aw-rig-wrap').hidden = !award;
        $('aw-team').value = s.team;
        $('aw-multi-label').textContent = award ? '한 사람이 상 여러 개 받기' : '당첨된 사람도 다음 추첨에 또 나오기';
        if ($('aw-people').value !== s.text) $('aw-people').value = s.text;
        this.renderPeople();
        this.renderAwards();
        this.renderPrizes();
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tension === s.tension)));
        this.save();
    }

    // 이름 칩·인원·큰 버튼·몰래 정하기는 글자를 칠 때마다 바뀜
    renderPeople() {
        const $ = this.$;
        const people = this.people();
        const ta = $('aw-people');
        ta.style.height = 'auto';
        ta.style.height = Math.max(74, ta.scrollHeight + 2) + 'px';
        const box = $('aw-chips');
        box.replaceChildren();
        for (const name of people) {
            const chip = el('span', 'aw-chip', name);
            const x = el('button', '', '✕');
            x.type = 'button';
            x.setAttribute('aria-label', `${name} 빼기`);
            x.addEventListener('click', () => this.removeName(name));
            chip.append(x);
            box.append(chip);
        }
        $('aw-people-count').textContent = `${people.length}명`;
        const words = this.state.text.split(SPLIT).filter(Boolean);
        const notes = [];
        if (words.length > new Set(words).size) notes.push('같은 이름은 한 번만 들어가요');
        if (new Set(words).size > MAX_PEOPLE) notes.push(`${MAX_PEOPLE}명까지만 들어가요`);
        if (words.some((w) => w.length > MAX_NAME)) notes.push(`이름은 ${MAX_NAME}자까지예요`);
        $('aw-people-note').textContent = notes.join(' · ');
        $('aw-sample').hidden = people.length > 0;
        const count = this.count();
        const forced = count > people.length && people.length >= 2;
        $('aw-multi').checked = this.state.multi || forced;
        $('aw-multi').disabled = forced;
        this.renderStart(people.length, count);
        this.renderRigs(people);
    }

    count() {
        if (this.state.mode === 'prize') return this.state.prizes.length;
        return this.picked().length + (this.part2 ? 0 : 1);
    }

    renderStart(n, count) {
        const btn = this.$('aw-start');
        const award = this.state.mode === 'award';
        btn.disabled = n < 2 || count < 1;
        if (n < 2) btn.textContent = '이름을 2명 이상 적어 주세요';
        else if (!award) btn.textContent = `🎁 추첨 시작 (경품 ${count}개)`;
        else if (count < 1) btn.textContent = '아래에서 발표할 상을 골라 주세요';
        else if (this.part2) btn.textContent = `🎤 2부 시상식 시작 (상 ${count}개)`;
        else if (count === 1) btn.textContent = `🏆 ${this.state.grandName} 발표하기`;
        else btn.textContent = `🎤 시상식 시작 (상 ${count}개)`;
        const picked = this.picked().length;
        this.$('aw-award-count').textContent = picked ? `· ${picked}개 고름` : '';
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
            cb.setAttribute('aria-label', `${a.name || '새 상'} 고르기`);
            cb.addEventListener('change', () => { a.on = cb.checked; this.render(); });
            const text = el('div', 'aw-row-text');
            const name = el('input', 'aw-row-name');
            name.value = a.name;
            name.maxLength = MAX_AWARD;
            name.placeholder = '상 이름 (20자)';
            name.setAttribute('aria-label', '상 이름');
            name.addEventListener('input', () => { a.name = name.value; this.save(); });
            name.addEventListener('change', () => { a.name = name.value.trim(); this.renderPeople(); this.save(); });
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
            if (a.custom) {
                const del = el('button', 'aw-row-del', '✕');
                del.type = 'button';
                del.setAttribute('aria-label', '이 상 지우기');
                del.addEventListener('click', () => { s.lists[s.pack] = this.list().filter((x) => x !== a); this.render(); });
                row.append(del);
            }
            box.append(row);
        }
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

    renderRigs(people) {
        const box = this.$('aw-rig-list');
        box.replaceChildren();
        const items = this.picked().map((a) => ({ id: a.id, name: a.name || '새 상' }));
        if (!this.part2) items.push({ id: 'grand', name: this.state.grandName });
        for (const it of items) {
            const row = el('label', 'aw-rig-row');
            row.append(el('span', '', it.name));
            const sel = el('select');
            sel.append(new Option('랜덤', ''));
            people.forEach((p) => sel.append(new Option(p, p)));
            sel.value = people.includes(this.state.rigs[it.id]) ? this.state.rigs[it.id] : '';
            sel.addEventListener('change', () => { this.state.rigs[it.id] = sel.value; this.save(); });
            row.append(sel);
            box.append(row);
        }
    }

    // 시작할 설정. 문제가 있으면 문구를 돌려줌
    config() {
        const s = this.state;
        const people = this.people();
        if (people.length < 2) return { error: '참석자를 2명 이상 적어 주세요' };
        let items;
        if (s.mode === 'award') {
            const on = this.picked();
            if (on.some((a) => !a.name.trim())) return { error: '이름이 빈 상이 있어요' };
            items = on.map((a) => ({
                name: a.name.trim(),
                sub: (a.sub || '').trim(),
                text: a.custom || !a.text ? customText(a.name.trim()) : a.text,
                grand: false,
                rig: s.rigs[a.id] || ''
            }));
            if (!this.part2) items.push({ name: s.grandName, sub: s.grandSub, text: this.grand.text, grand: true, rig: s.rigs.grand || '' });
        } else {
            const prizes = s.prizes.map((p, i) => ({ rank: i + 1, name: p.trim() }));
            if (prizes.some((p) => !p.name)) return { error: '이름이 빈 경품이 있어요' };
            items = prizes.reverse().map((p) => ({ name: `${p.rank}등 ${p.name}`, sub: p.name, rank: p.rank, grand: p.rank === 1 }));
        }
        if (!items.length) return { error: s.mode === 'award' ? '상을 하나 이상 골라 주세요' : '경품을 하나 이상 넣어 주세요' };
        return { mode: s.mode, team: s.team || '우리 팀', people, items, multi: s.multi, tension: s.tension, pack: s.pack, part2: this.part2 };
    }
}

function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}
