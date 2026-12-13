/*
 * 준비 화면. 시상식은 랜덤이 아님: 사회자가 상마다 받을 사람을 고르고, 무대는 그 사람을 두근두근 발표만 함.
 * 참석자 글상자 → 상 목록(발표 순서대로, '+ 상 추가'·▲▼) → 맨 아래 대상 카드에서 받을 사람. 랜덤은 경품 추첨 탭만.
 * 설정은 localStorage 에 저장해 다음에 그대로. 사용자 입력은 전부 textContent·value 로만 넣음 (innerHTML 금지)
 */

const STORE_KEY = 'bw_awards_v3';
const MAX_PEOPLE = 30;
const MAX_NAME = 10;
const MAX_AWARD = 20;
const MAX_EXTRAS = 29;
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
        const base = { mode: 'award', text: '', grandName: this.grand.name, grandSub: this.grand.sub, grandWinner: '', extras: [], pack: 'company', prizes: DEFAULT_PRIZES.slice(), multi: false, tension: 'normal' };
        try {
            const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (saved && typeof saved === 'object') Object.assign(base, saved);
        } catch (e) { }
        base.text = String(base.text || '').slice(0, 600);
        if (!Array.isArray(base.extras)) base.extras = [];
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
        $('aw-hero-edit').addEventListener('click', () => this.editHero(true));
        $('aw-hero-done').addEventListener('click', () => this.editHero(false));
        $('aw-hero-include').addEventListener('click', () => { this.part2 = false; this.render(); });
        $('aw-award-add').addEventListener('click', () => this.addExtra());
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
            this.state.grandSub = $('aw-hero-sub-input').value.trim().slice(0, 30);
        }
        $('aw-hero-view').hidden = open;
        $('aw-hero-form').hidden = !open;
        if (open) $('aw-hero-name-input').focus();
        else this.set({});
    }

    // 2부: 같은 참석자로, 대상은 빼고 '+ 상 추가' 한 줄이 열린 채로
    startPart2() {
        this.part2 = true;
        this.state.mode = 'award';
        this.state.extras = [];
        this.addExtra();
    }

    addExtra() {
        if (this.state.extras.length >= MAX_EXTRAS) return;
        this.state.extras.push({ id: 'x' + Date.now(), name: '', sub: '', text: '', suggested: '', winner: '' });
        this.render();
    }

    removeName(name) {
        this.state.text = this.people().filter((p) => p !== name).join(' ');
        this.set({});
    }

    // ── 그리기
    render() {
        const s = this.state;
        const $ = this.$;
        const award = s.mode === 'award';
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
        $('aw-steps').hidden = !award;
        $('aw-hero').hidden = !award || this.part2;
        $('aw-hero-part2').hidden = !award || !this.part2;
        $('aw-hero-name').textContent = s.grandName;
        $('aw-hero-sub').textContent = s.grandSub;
        $('aw-extras').hidden = !award;
        $('aw-award-add').hidden = !award;
        $('aw-secret').hidden = !award;
        $('aw-prize-block').hidden = award;
        $('aw-multi-wrap').hidden = award;
        $('aw-multi').checked = s.multi || s.prizes.length > this.people().length;
        if ($('aw-people').value !== s.text) $('aw-people').value = s.text;
        this.renderPeople();
        this.renderPrizes();
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tension === s.tension)));
        this.save();
    }

    // 이름 칩·받을 사람 칩·큰 버튼은 글자를 칠 때마다 바뀜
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
        this.renderPicks($('aw-hero-picks'), $('aw-hero-pick-label'), people, this.state.grandWinner, (n) => { this.state.grandWinner = n; this.save(); this.renderPeople(); });
        this.renderExtras(people);
        this.renderStart(people);
    }

    // 받을 사람 칩: 하나만 고름, 고른 칩만 금색. 다시 누르면 해제. 안 고른 동안은 칩이 깜빡이고 위에 안내
    renderPicks(box, label, people, current, onPick) {
        box.replaceChildren();
        box.classList.toggle('is-waiting', people.length > 0 && !current);
        label.replaceChildren();
        if (!people.length) {
            label.textContent = '받을 사람';
            box.append(el('span', 'aw-pick-empty', '참석자를 먼저 적어 주세요'));
            return;
        }
        if (current) {
            label.textContent = `✓ ${current} 님이 받아요`;
        } else {
            label.append(el('span', 'aw-bounce', '👇'), ' 상 받을 사람을 눌러 주세요');
        }
        label.classList.toggle('is-done', !!current);
        for (const name of people) {
            const b = el('button', 'aw-pick' + (name === current ? ' is-on' : ''), name === current ? `✓ ${name}` : name);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(name === current));
            b.addEventListener('click', () => onPick(name === current ? '' : name));
            box.append(b);
        }
    }

    renderExtras(people) {
        const box = this.$('aw-extras');
        box.replaceChildren();
        const list = this.state.extras;
        this.$('aw-hero-badge').hidden = !list.length;
        list.forEach((x, i) => {
            const row = el('div', 'aw-extra');
            const top = el('div', 'aw-extra-top');
            top.append(el('span', 'aw-order-badge', `${i + 1}번째 발표`));
            [['▲', -1, '위로'], ['▼', 1, '아래로']].forEach(([label, d, word]) => {
                const mv = el('button', 'aw-move', label);
                mv.type = 'button';
                mv.disabled = !list[i + d];
                mv.setAttribute('aria-label', `${i + 1}번째 상 ${word}`);
                mv.addEventListener('click', () => { [list[i], list[i + d]] = [list[i + d], list[i]]; this.save(); this.renderPeople(); });
                top.append(mv);
            });
            const del = el('button', 'aw-move', '🗑');
            del.type = 'button';
            del.setAttribute('aria-label', `${i + 1}번째 상 지우기`);
            del.addEventListener('click', () => { this.state.extras = list.filter((y) => y !== x); this.render(); });
            top.append(del);
            const nameId = `aw-extra-name-${x.id}`;
            const label = el('label', 'aw-extra-label', '상 이름');
            label.htmlFor = nameId;
            const name = el('input', 'aw-input aw-row-name');
            name.id = nameId;
            name.value = x.name;
            name.maxLength = MAX_AWARD;
            name.placeholder = '예: 올해의 해결사';
            name.addEventListener('input', () => { x.name = name.value; this.save(); this.renderStart(this.people()); });
            name.addEventListener('change', () => { x.name = name.value.trim(); this.save(); });
            row.append(top, label, name, el('p', 'aw-extra-or', '또는 추천에서 고르기'), this.suggestBox(x));
            const pickLabel = el('p', 'aw-pick-label');
            const picks = el('div', 'aw-picks');
            this.renderPicks(picks, pickLabel, people, x.winner, (n) => { x.winner = n; this.save(); this.renderPeople(); });
            row.append(pickLabel, picks);
            box.append(row);
        });
    }

    // 추천 칩: 누르면 이름·부제·상장 문구가 채워짐
    suggestBox(x) {
        const wrap = el('div', 'aw-suggest');
        const tabs = el('div', 'aw-tabs is-small');
        for (const p of this.packs) {
            const t = el('button', '', p.label);
            t.type = 'button';
            t.setAttribute('aria-pressed', String(p.key === this.state.pack));
            t.addEventListener('click', () => { this.state.pack = p.key; this.save(); this.renderPeople(); });
            tabs.append(t);
        }
        const chips = el('div', 'aw-suggest-chips');
        const pack = this.packs.find((p) => p.key === this.state.pack);
        for (const a of pack.awards) {
            const c = el('button', 'aw-suggest-chip' + (x.name === a.name ? ' is-on' : ''), a.name);
            c.type = 'button';
            c.title = a.sub;
            c.addEventListener('click', () => {
                Object.assign(x, { name: a.name, sub: a.sub, text: a.text, suggested: a.name });
                this.save();
                this.renderPeople();
            });
            chips.append(c);
        }
        wrap.append(tabs, chips);
        return wrap;
    }

    renderStart(people) {
        const btn = this.$('aw-start');
        const s = this.state;
        const n = people.length;
        if (s.mode === 'prize') {
            setOff(btn, n < 2 || !s.prizes.length);
            btn.textContent = n < 2 ? '이름을 2명 이상 적어 주세요' : `🎁 추첨 시작 (경품 ${s.prizes.length}개)`;
            return;
        }
        const items = this.awardItems(people);
        const unpicked = items.some((it) => !it.winner);
        const unnamed = items.some((it) => !it.name);
        setOff(btn, n < 2 || !items.length || unpicked || unnamed);
        if (n < 2) btn.textContent = '이름을 2명 이상 적어 주세요';
        else if (!items.length) btn.textContent = "'+ 상 추가'로 발표할 상을 넣어 주세요";
        else if (unnamed) btn.textContent = '상 이름을 적어 주세요';
        else if (unpicked) btn.textContent = '받을 사람을 골라 주세요';
        else btn.textContent = items.length > 1 ? `🎤 시상식 시작 (상 ${items.length}개)` : '🎤 시상식 시작';
    }

    // 회색 버튼을 누르면: 아직 안 된 곳으로 스크롤하고 흔들어 보여 줌
    showMissing() {
        const $ = this.$;
        let target = null;
        if (this.people().length < 2) target = $('aw-people');
        else if (this.state.mode === 'award') {
            const rows = [...$('aw-extras').querySelectorAll('.aw-extra')];
            const items = this.awardItems(this.people());
            const idx = items.findIndex((it) => !it.name || !it.winner);
            if (idx >= 0) {
                const it = items[idx];
                const row = it.grand ? $('aw-hero') : rows[idx];
                target = !it.name ? row.querySelector('.aw-row-name') : row.querySelector('.aw-picks');
            }
        }
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('is-shake');
        void target.offsetWidth;
        target.classList.add('is-shake');
    }

    // 발표 순서: 추가한 상 → 대상(늘 마지막)
    awardItems(people) {
        const s = this.state;
        const ok = (w) => (people.includes(w) ? w : '');
        const items = s.extras.map((x) => {
            const name = (x.name || '').trim();
            const fromSuggest = name && name === x.suggested;
            return { name, sub: fromSuggest ? x.sub : '', text: fromSuggest ? x.text : customText(name), grand: false, winner: ok(x.winner) };
        });
        if (!this.part2) items.push({ name: s.grandName, sub: s.grandSub, text: this.grand.text, grand: true, winner: ok(s.grandWinner) });
        return items;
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

    // 시작할 설정. 문제가 있으면 문구를 돌려줌
    config() {
        const s = this.state;
        const people = this.people();
        if (people.length < 2) return { error: '참석자를 2명 이상 적어 주세요' };
        const base = { mode: s.mode, people, tension: s.tension, pack: s.pack, part2: this.part2 };
        if (s.mode === 'award') {
            const items = this.awardItems(people);
            if (!items.length) return { error: '발표할 상을 넣어 주세요' };
            if (items.some((it) => !it.name)) return { error: '상 이름을 적어 주세요' };
            if (items.some((it) => !it.winner)) return { error: '받을 사람을 골라 주세요' };
            // 수상자는 사회자가 정함 → 후보는 늘 참석자 전원(multi), rig 로 수상자 고정
            return { ...base, multi: true, items: items.map((it) => ({ ...it, rig: it.winner })) };
        }
        const prizes = s.prizes.map((p, i) => ({ rank: i + 1, name: p.trim() }));
        if (!prizes.length) return { error: '경품을 하나 이상 넣어 주세요' };
        if (prizes.some((p) => !p.name)) return { error: '이름이 빈 경품이 있어요' };
        const items = prizes.reverse().map((p) => ({ name: `${p.rank}등 ${p.name}`, sub: p.name, rank: p.rank, grand: p.rank === 1 }));
        return { ...base, multi: s.multi, items };
    }
}

// 회색이어도 눌리게 둠(눌리면 빈 곳을 알려 줌). 보조기기엔 비활성으로 알림
function setOff(btn, off) {
    btn.classList.toggle('is-off', off);
    btn.setAttribute('aria-disabled', String(off));
}

function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}
