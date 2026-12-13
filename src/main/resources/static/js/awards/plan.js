/*
 * 시상 계획: 시작할 때 후보·연출 시간표를 전부 정함. 무대는 이 계획대로 연출만 함.
 * 시상식: 받을 사람(1명 또는 공동 수상 여러 명)은 사회자가 정함. 후보 = 받을 사람 + 랜덤(또는 직접 고른) 다른 참석자.
 * 경품 추첨: 등수마다 인원 수만큼 남은 사람 중 랜덤
 */

// elim: 탈락 간격(처음·중간·마지막, 초)과 전체 상한·하한
const ELIM_NORMAL = { first: 0.5, mid: 0.25, last: 0.9, budget: 5.6, min: 0 };
const ELIM_SHORT = { first: 0.25, mid: 0.13, last: 0.45, budget: 2.8, min: 0 };
const ELIM_SOLO = { first: 0.7, mid: 0.3, last: 1.1, budget: 8, min: 7 };
const TENSION = {
    short: { elim: ELIM_SHORT, final: 2.0, trio: 0.7, twist: 0 },
    normal: { elim: ELIM_NORMAL, final: 4.0, trio: 1.2, twist: 0.3 },
    grand: { elim: ELIM_NORMAL, final: 6.0, trio: 1.5, twist: 0.5 },
    solo: { elim: ELIM_SOLO, final: 6.0, trio: 1.5, twist: 0.5 }   // 상 하나만 할 때 풀코스
};
const SHORT_GRAND_FINAL = 3.0;
const MAX_STRETCH = 2.2;   // 탈락 간격을 이 배 넘게 늘이진 않음
const MIN_STRETCH_OUT = 4;   // 떨어질 사람이 이보다 적으면 늘이지 않음 (한두 명을 질질 끌면 지루함)
const HOP_FIRST = 0.12;
const HOP_LAST = 0.78;

// 자동 후보 수: 기본 4명, 공동 수상이면 받을 사람 + 2, 참석자가 적으면 전원
export function candidateCount(people, winners, setting) {
    if (setting === 'all') return people;
    const need = winners + (winners > 1 ? 2 : 1);
    return Math.min(people, Math.max(Number(setting) || 4, need));
}

// cfg: { mode, people, tension, candCount, multi, items }
//   시상식 item: { name, sub, text, grand, winners: [이름], cands: [이름] | null }
//   경품 item:   { name, sub, rank, count, grand }
export function buildPlan(cfg, rand = Math.random) {
    const people = cfg.people.slice();
    const solo = cfg.items.length === 1;
    const rounds = cfg.mode === 'award'
        ? cfg.items.map((item, i) => {
            const winners = item.winners.filter((w) => people.includes(w));
            const candidates = pickCandidates(people, winners, item.cands, cfg.candCount, rand);
            return makeRound(i, item, !!item.grand, winners, candidates, cfg.tension, solo, true, rand);
        })
        : prizeRounds(cfg, people, solo, rand);
    return { mode: cfg.mode, rounds };
}

// 후보: 직접 고른 게 있으면 그것(+받을 사람), 없으면 받을 사람 + 랜덤. 소개 순서는 섞음
function pickCandidates(people, winners, custom, setting, rand) {
    if (Array.isArray(custom) && custom.length) {
        const set = new Set(winners.concat(custom.filter((p) => people.includes(p))));
        return shuffle([...set], rand);
    }
    const k = candidateCount(people.length, winners.length, setting);
    const others = shuffle(people.filter((p) => !winners.includes(p)), rand).slice(0, Math.max(0, k - winners.length));
    return shuffle(winners.concat(others), rand);
}

// 낮은 등수부터. 뽑힌 사람은 다음 등수에서 빠짐(옵션으로 끌 수 있음)
function prizeRounds(cfg, people, solo, rand) {
    const taken = new Set();
    return cfg.items.map((item, i) => {
        let pool = cfg.multi ? people : people.filter((p) => !taken.has(p));
        if (pool.length < item.count) pool = people;
        const winners = shuffle(pool, rand).slice(0, item.count);
        winners.forEach((w) => taken.add(w));
        return makeRound(i, item, i === cfg.items.length - 1, winners, pool, cfg.tension, solo, false, rand);
    });
}

/*
 * 한 상의 연출 계획.
 * 1명 수상: 3명 남을 때까지 탈락 → 최후 3인 → 결승 2인(반전 있음)
 * 공동 수상: 받을 사람 수 + 1 명 남을 때까지 탈락 → 마지막 1명이 빠지는 결승(반전 없음)
 */
function makeRound(index, item, grand, winners, candidates, tension, solo, intro, rand) {
    const level = levelOf(tension, grand, solo);
    const single = winners.length === 1;
    const losers = shuffle(candidates.filter((p) => !winners.includes(p)), rand);
    const finalists = losers.length ? winners.concat(losers[0]) : winners.slice();
    const third = single && losers.length > 1 ? losers[1] : null;
    const keepers = third ? finalists.concat(third) : finalists;
    return {
        index,
        item,
        grand,
        winners,
        winner: winners[0],
        candidates,
        finalists,
        third,
        intro,
        twist: single && finalists.length === 2 && rand() < level.twist,
        elimination: eliminationSchedule(candidates, keepers, level.elim, rand),
        trioPause: level.trio,
        hops: hopSchedule(level.final),
        finalSeconds: level.final
    };
}

function levelOf(tension, isGrand, solo) {
    if (solo && tension !== 'short') return TENSION.solo;
    if (tension === 'short') return isGrand ? { ...TENSION.short, final: SHORT_GRAND_FINAL } : TENSION.short;
    if (tension === 'long' || isGrand) return TENSION.grand;
    return TENSION.normal;
}

/*
 * 탈락 시간표 [{at: 초, names: [...]}]. keepers 만 남을 때까지.
 * 처음 두 번은 느리게, 중간은 빠르게(많으면 한 번에 여러 명), 마지막 한 명은 다시 늦춤. 하한이 있으면 전체를 늘임
 */
function eliminationSchedule(candidates, keepers, el, rand) {
    const out = shuffle(candidates.filter((p) => !keepers.includes(p)), rand);
    const ticks = [];
    if (!out.length) return { ticks };
    const total = out.length;
    const last = out.pop();
    let t = 0;
    let i = 0;
    const slow = Math.min(2, out.length);
    for (; i < slow; i++) {
        t += el.first;
        ticks.push({ at: t, names: [out[i]] });
    }
    const rest = out.length - slow;
    if (rest > 0) {
        const room = Math.max(1, Math.floor((el.budget - t - el.last - el.first) / el.mid));
        const per = Math.ceil(rest / room);
        while (i < out.length) {
            t += el.mid;
            ticks.push({ at: t, names: out.slice(i, i + per) });
            i += per;
        }
    }
    t += el.last;
    ticks.push({ at: t, names: [last], slow: true });
    if (t < el.min && total >= MIN_STRETCH_OUT) {
        const k = Math.min(MAX_STRETCH, el.min / t);
        ticks.forEach((tk) => { tk.at *= k; });
    }
    return { ticks };
}

// 결승 스포트라이트 이동 간격(초). 처음 0.12초에서 룰렛처럼 점점 느려져 합이 total 이 되게
function hopSchedule(total) {
    let best = null;
    for (let k = 6; k <= 60; k++) {
        const gaps = [];
        for (let i = 0; i < k; i++) {
            const x = i / (k - 1);
            gaps.push(HOP_FIRST + (HOP_LAST - HOP_FIRST) * Math.pow(x, 2.4));
        }
        const sum = gaps.reduce((a, b) => a + b, 0);
        if (!best || Math.abs(sum - total) < Math.abs(best.sum - total)) best = { gaps, sum };
    }
    return best.gaps;
}

export function shuffle(arr, rand = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
