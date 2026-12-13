/*
 * 준비 화면. 시상식은 랜덤이 아님: 사회자가 상마다 받을 사람(여러 명이면 공동 수상)을 고르고, 무대는 두근두근 발표만 함.
 * 참석자 글상자 → 상 목록(발표 순서대로, '+ 상 추가'·▲▼) → 맨 아래 대상 카드. 랜덤은 경품 추첨 탭만.
 * 준비 내용은 이 기기 localStorage 에 저장(전날 준비 → 당일 진행). 사용자 입력은 textContent·value 로만 넣음
 */

import { el, renderWinnerPicks, renderCandidates, renderPrizeRows } from './setup-picks.js';

const STORE_KEY = 'bw_awards_v4';
const MAX_PEOPLE = 30;
const MAX_NAME = 10;
const MAX_AWARD = 20;
const MAX_EXTRAS = 29;
const UNDO_MS = 2000;
const SAMPLE = '민수 지영 현우 서연 준호 하은 도윤 수빈';
const DEFAULT_PRIZES = [{ name: '백화점 상품권', count: 1 }, { name: '치킨 기프티콘', count: 1 }, { name: '커피 기프티콘', count: 1 }];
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
        const base = { mode: 'award', text: '', grandName: this.grand.name, grandSub: this.grand.sub, grand: { winners: [], cands: null }, extras: [], pack: 'company', prizes: DEFAULT_PRIZES.map((p) => ({ ...p })), multi: false, tension: 'normal', candCount: 4 };
        try {
            const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
            if (saved && typeof saved === 'object') Object.assign(base, saved);
        } catch (e) { }
        base.text = String(base.text || '').slice(0, 600);
        if (!Array.isArray(base.extras)) base.extras = [];
        if (!base.grand || !Array.isArray(base.grand.winners)) base.grand = { winners: [], cands: null };
        base.extras.forEach((x) => { if (!Array.isArray(x.winners)) x.winners = []; });
        base.prizes = (Array.isArray(base.prizes) ? base.prizes : []).map((p) => ({ name: String(p.name || ''), count: Math.max(1, Math.min(30, p.count | 0 || 1)) }));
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
        $('aw-clear').addEventListener('click', () => this.clearPeople());
        $('aw-toast-undo').addEventListener('click', () => this.undoClear());
        $('aw-hero-edit').addEventListener('click', () => this.editHero(true));
        $('aw-hero-done').addEventListener('click', () => this.editHero(false));
        $('aw-hero-include').addEventListener('click', () => { this.part2 = false; this.render(); });
        $('aw-award-add').addEventListener('click', () => this.addExtra());
        $('aw-prize-add').addEventListener('click', () => {
            if (this.state.prizes.length < MAX_PEOPLE) { this.state.prizes.push({ name: '', count: 1 }); this.render(); }
        });
        $('aw-multi').addEventListener('change', (e) => this.set({ multi: e.target.checked }));
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.addEventListener('click', () => this.set({ tension: b.dataset.tension })));
        $('aw-cand-count').querySelectorAll('[data-cands]').forEach((b) => b.addEventListener('click', () => {
            this.set({ candCount: b.dataset.cands === 'all' ? 'all' : Number(b.dataset.cands) });
        }));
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
        this.state.extras.push({ id: 'x' + Date.now(), name: '', sub: '', text: '', suggested: '', winners: [], cands: null });
        this.render();
    }

    removeName(name) {
        this.state.text = this.people().filter((p) => p !== name).join(' ');
        this.set({});
    }

    // 모두 지우기: 확인 창 대신 잠깐 '되돌리기'
    clearPeople() {
        const s = this.state;
        this.undo = JSON.stringify({ text: s.text, grand: s.grand, extras: s.extras });
        s.text = '';
        s.grand = { winners: [], cands: null };
        s.extras.forEach((x) => { x.winners = []; x.cands = null; });
        this.set({});
        const toast = this.$('aw-toast');
        this.$('aw-toast-text').textContent = '참석자를 모두 지웠어요';
        toast.hidden = false;
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { toast.hidden = true; this.undo = null; }, UNDO_MS);
    }

    undoClear() {
        if (!this.undo) return;
        Object.assign(this.state, JSON.parse(this.undo));
        this.undo = null;
        this.$('aw-toast').hidden = true;
        this.set({});
    }

    // ── 그리기
    render() {
        const s = this.state;
        const $ = this.$;
        const award = s.mode === 'award';
        this.root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === s.mode)));
        ['aw-steps', 'aw-extras', 'aw-award-add', 'aw-cand-wrap'].forEach((id) => { $(id).hidden = !award; });
        $('aw-hero').hidden = !award || this.part2;
        $('aw-hero-part2').hidden = !award || !this.part2;
        $('aw-hero-name').textContent = s.grandName;
        $('aw-hero-sub').textContent = s.grandSub;
        $('aw-secret').hidden = !award;
        $('aw-prize-block').hidden = award;
        $('aw-multi-wrap').hidden = award;
        $('aw-multi').checked = s.multi;
        if ($('aw-people').value !== s.text) $('aw-people').value = s.text;
        this.renderPeople();
        renderPrizeRows($('aw-prize-list'), s.prizes, () => { this.save(); this.render(); }, () => { this.save(); this.renderStart(this.people()); });
        $('aw-tension').querySelectorAll('[data-tension]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tension === s.tension)));
        $('aw-cand-count').querySelectorAll('[data-cands]').forEach((b) => b.setAttribute('aria-pressed', String(String(s.candCount) === b.dataset.cands)));
        this.save();
    }

    // 이름 칩·받을 사람·후보·큰 버튼은 글자를 칠 때마다 바뀜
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
        $('aw-clear').hidden = !this.state.text.trim();
        const words = this.state.text.split(SPLIT).filter(Boolean);
        const notes = [];
        if (words.length > new Set(words).size) notes.push('같은 이름은 한 번만 들어가요');
        if (new Set(words).size > MAX_PEOPLE) notes.push(`${MAX_PEOPLE}명까지만 들어가요`);
        if (words.some((w) => w.length > MAX_NAME)) notes.push(`이름은 ${MAX_NAME}자까지예요`);
        $('aw-people-note').textContent = notes.join(' · ');
        $('aw-sample').hidden = people.length > 0;
        const redraw = () => { this.save(); this.renderPeople(); };
        renderWinnerPicks($('aw-hero-picks'), $('aw-hero-pick-label'), people, this.state.grand, redraw);
        renderCandidates($('aw-hero-cands'), people, this.state.grand, this.state.candCount, redraw);
        this.renderExtras(people);
        this.renderStart(people);
    }

    renderExtras(people) {
        const box = this.$('aw-extras');
        box.replaceChildren();
        const list = this.state.extras;
        this.$('aw-hero-badge').hidden = !list.length;
        const redraw = () => { this.save(); this.renderPeople(); };
        list.forEach((x, i) => {
            const row = el('div', 'aw-extra');
            const top = el('div', 'aw-extra-top');
            top.append(el('span', 'aw-order-badge', `${i + 1}번째 발표`));
            [['▲', -1, '위로'], ['▼', 1, '아래로']].forEach(([label, d, word]) => {
                const mv = el('button', 'aw-move', label);
                mv.type = 'button';
                mv.disabled = !list[i + d];
                mv.setAttribute('aria-label', `${i + 1}번째 상 ${word}`);
                mv.addEventListener('click', () => { [list[i], list[i + d]] = [list[i + d], list[i]]; redraw(); });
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
            const cands = el('div', 'aw-cands');
            renderWinnerPicks(picks, pickLabel, people, x, redraw);
            renderCandidates(cands, people, x, this.state.candCount, redraw);
            row.append(pickLabel, picks, cands);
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
        const problem = this.problem(people);
        setOff(btn, !!problem);
        if (problem) btn.textContent = problem.text;
        else if (this.state.mode === 'prize') btn.textContent = `🎁 추첨 시작 (경품 ${this.state.prizes.length}개)`;
        else {
            const n = this.awardItems(people).length;
            btn.textContent = n > 1 ? `🎤 시상식 시작 (상 ${n}개)` : '🎤 시상식 시작';
        }
    }

    // 시작 못 하는 이유와 그 자리. 없으면 null
    problem(people) {
        const $ = this.$;
        const s = this.state;
        if (people.length < 2) return { text: '이름을 2명 이상 적어 주세요', at: $('aw-people') };
        if (s.mode === 'prize') {
            if (!s.prizes.length) return { text: '경품을 넣어 주세요', at: $('aw-prize-add') };
            const empty = s.prizes.findIndex((p) => !p.name.trim());
            if (empty >= 0) return { text: '경품 이름을 적어 주세요', at: $('aw-prize-list').children[empty] };
            const total = s.prizes.reduce((a, p) => a + p.count, 0);
            if (!s.multi && total > people.length) return { text: '경품 인원이 참석자보다 많아요', at: $('aw-prize-list') };
            return null;
        }
        const items = this.awardItems(people);
        if (!items.length) return { text: "'+ 상 추가'로 발표할 상을 넣어 주세요", at: $('aw-award-add') };
        const rows = [...$('aw-extras').querySelectorAll('.aw-extra')];
        const rowOf = (i) => (items[i].grand ? $('aw-hero') : rows[i]);
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it.name) return { text: '상 이름을 적어 주세요', at: rowOf(i).querySelector('.aw-row-name') };
            if (!it.winners.length) return { text: '받을 사람을 골라 주세요', at: rowOf(i).querySelector('.aw-picks') };
            if (it.cands && new Set(it.cands.concat(it.winners)).size <= it.winners.length && people.length > it.winners.length) {
                return { text: '후보를 받을 사람보다 1명 이상 더 골라 주세요', at: rowOf(i).querySelector('.aw-cand-chips') };
            }
        }
        return null;
    }

    // 회색 버튼을 누르면: 아직 안 된 곳으로 스크롤하고 흔들어 보여 줌
    showMissing() {
        const p = this.problem(this.people());
        const target = p && p.at;
        if (!target) return;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('is-shake');
        void target.offsetWidth;
        target.classList.add('is-shake');
    }

    // 발표 순서: 추가한 상 → 대상(늘 마지막)
    awardItems(people) {
        const s = this.state;
        const keep = (list) => list.filter((w) => people.includes(w));
        const items = s.extras.map((x) => {
            const name = (x.name || '').trim();
            const fromSuggest = name && name === x.suggested;
            return { name, sub: fromSuggest ? x.sub : '', text: fromSuggest ? x.text : customText(name), grand: false, winners: keep(x.winners), cands: x.cands ? keep(x.cands) : null };
        });
        if (!this.part2) items.push({ name: s.grandName, sub: s.grandSub, text: this.grand.text, grand: true, winners: keep(s.grand.winners), cands: s.grand.cands ? keep(s.grand.cands) : null });
        return items;
    }

    // 시작할 설정. 문제가 있으면 문구를 돌려줌
    config() {
        const s = this.state;
        const people = this.people();
        const problem = this.problem(people);
        if (problem) return { error: problem.text };
        const base = { mode: s.mode, people, tension: s.tension, candCount: s.candCount, pack: s.pack, part2: this.part2 };
        if (s.mode === 'award') return { ...base, items: this.awardItems(people) };
        const items = s.prizes.map((p, i) => ({ rank: i + 1, name: `${i + 1}등 ${p.name.trim()}`, sub: p.name.trim(), count: p.count, grand: i === 0 })).reverse();
        return { ...base, multi: s.multi, items };
    }
}

// 회색이어도 눌리게 둠(눌리면 빈 곳을 알려 줌). 보조기기엔 비활성으로 알림
function setOff(btn, off) {
    btn.classList.toggle('is-off', off);
    btn.setAttribute('aria-disabled', String(off));
}
