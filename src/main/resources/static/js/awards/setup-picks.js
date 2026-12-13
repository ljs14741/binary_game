/*
 * 준비 화면 부품: 받을 사람 칩(여러 명 = 공동 수상), 후보 줄(자동 N명 · 직접 고르기), 경품 줄(이름·인원 수).
 * 그리기만 하고 상태는 넘겨받은 객체를 고친 뒤 onChange 로 알림
 */

import { candidateCount } from './plan.js';

const MAX_PRIZE = 25;
const MAX_PRIZE_COUNT = 30;

export function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}

// 받을 사람 칩: 여러 명 고르면 공동 수상. 다시 누르면 해제. 안 고른 동안은 칩이 깜빡이고 위에 안내
export function renderWinnerPicks(box, label, people, item, onChange) {
    box.replaceChildren();
    label.replaceChildren();
    const winners = item.winners.filter((w) => people.includes(w));
    box.classList.toggle('is-waiting', people.length > 0 && !winners.length);
    label.classList.toggle('is-done', winners.length > 0);
    if (!people.length) {
        label.textContent = '받을 사람';
        box.append(el('span', 'aw-pick-empty', '참석자를 먼저 적어 주세요'));
        return;
    }
    if (!winners.length) {
        label.append(el('span', 'aw-bounce', '👇'), ' 상 받을 사람을 눌러 주세요');
        label.append(el('small', 'aw-pick-hint', '여러 명 누르면 공동 수상'));
    } else {
        label.textContent = `✓ ${winners.join('·')} 님이 받아요${winners.length > 1 ? ' (공동 수상)' : ''}`;
    }
    for (const name of people) {
        const on = winners.includes(name);
        const b = el('button', 'aw-pick' + (on ? ' is-on' : ''), on ? `✓ ${name}` : name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(on));
        b.addEventListener('click', () => {
            item.winners = on ? winners.filter((w) => w !== name) : winners.concat(name);
            // 받을 사람을 바꾸면 직접 고른 후보에도 자동 포함
            if (!on && Array.isArray(item.cands) && !item.cands.includes(name)) item.cands.push(name);
            onChange();
        });
        box.append(b);
    }
}

// 후보 줄: 기본은 "후보: 자동 4명 · 직접 고르기". 직접 고르면 후보 칩(받을 사람은 고정)
export function renderCandidates(wrap, people, item, setting, onChange) {
    wrap.replaceChildren();
    const winners = item.winners.filter((w) => people.includes(w));
    if (people.length < 2 || !winners.length) return;
    const line = el('p', 'aw-cand-line');
    const custom = Array.isArray(item.cands);
    if (!custom) {
        line.append(`후보: 자동 ${candidateCount(people.length, winners.length, setting)}명 · `);
        const pick = el('button', 'aw-link-btn', '직접 고르기');
        pick.type = 'button';
        pick.addEventListener('click', () => { item.cands = winners.slice(); onChange(); });
        line.append(pick);
        wrap.append(line);
        return;
    }
    const cands = new Set(item.cands.filter((p) => people.includes(p)).concat(winners));
    line.append(`후보: 직접 고름 ${cands.size}명 · `);
    const auto = el('button', 'aw-link-btn', '자동으로');
    auto.type = 'button';
    auto.addEventListener('click', () => { item.cands = null; onChange(); });
    line.append(auto);
    const chips = el('div', 'aw-cand-chips');
    for (const name of people) {
        const locked = winners.includes(name);
        const on = cands.has(name);
        const b = el('button', 'aw-cand' + (on ? ' is-on' : '') + (locked ? ' is-locked' : ''), name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(on));
        if (locked) b.title = '받을 사람은 늘 후보예요';
        b.addEventListener('click', () => {
            if (locked) return;
            item.cands = on ? [...cands].filter((p) => p !== name) : [...cands, name];
            onChange();
        });
        chips.append(b);
    }
    wrap.append(line, chips);
}

// 경품 줄: 등수 · 이름 · 인원(− n명 +) · 지우기
export function renderPrizeRows(box, prizes, onChange, onCountChange) {
    box.replaceChildren();
    prizes.forEach((p, i) => {
        const row = el('div', 'aw-row aw-prize-row');
        row.append(el('span', 'aw-rank', `${i + 1}등`));
        const input = el('input', 'aw-row-name');
        input.value = p.name;
        input.maxLength = MAX_PRIZE;
        input.placeholder = '경품 이름';
        input.setAttribute('aria-label', `${i + 1}등 경품`);
        input.addEventListener('input', () => { p.name = input.value; onCountChange(); });
        const step = el('div', 'aw-step');
        const minus = el('button', 'aw-move', '−');
        const plus = el('button', 'aw-move', '+');
        const num = el('span', 'aw-step-num', `${p.count}명`);
        minus.type = plus.type = 'button';
        minus.setAttribute('aria-label', `${i + 1}등 인원 줄이기`);
        plus.setAttribute('aria-label', `${i + 1}등 인원 늘리기`);
        minus.disabled = p.count <= 1;
        plus.disabled = p.count >= MAX_PRIZE_COUNT;
        minus.addEventListener('click', () => { p.count = Math.max(1, p.count - 1); onChange(); });
        plus.addEventListener('click', () => { p.count = Math.min(MAX_PRIZE_COUNT, p.count + 1); onChange(); });
        step.append(minus, num, plus);
        const del = el('button', 'aw-row-del', '✕');
        del.type = 'button';
        del.setAttribute('aria-label', `${i + 1}등 지우기`);
        del.addEventListener('click', () => { prizes.splice(i, 1); onChange(); });
        row.append(input, step, del);
        box.append(row);
    });
}
