/*
 * 시상 계획: 시작할 때 수상자·후보·연출 시간표를 전부 정함. 무대는 이 계획대로 연출만 함.
 * 중복 없이 줄 때 대상(마지막 상) 수상자를 먼저 따로 빼 둠 → 앞 상들에서 후보가 줄어도 마지막까지 2명이 남고,
 * 대상은 모두가 후보로 나와 끝까지 긴장이 유지됨
 */

// elim: 탈락 간격(처음·중간·4명→3명, 초)과 전체 상한·하한
const ELIM_NORMAL = { first: 0.5, mid: 0.25, last: 0.9, budget: 5.6, min: 0 };
const ELIM_SHORT = { first: 0.25, mid: 0.13, last: 0.45, budget: 2.8, min: 0 };
const ELIM_SOLO = { first: 0.7, mid: 0.3, last: 1.1, budget: 8, min: 7 };
const TENSION = {
    short: { elim: ELIM_SHORT, final: 2.0, trio: 0.7, twist: 0 },
    normal: { elim: ELIM_NORMAL, final: 4.0, trio: 1.2, twist: 0.3 },
    grand: { elim: ELIM_NORMAL, final: 6.0, trio: 1.5, twist: 0.5 },
    solo: { elim: ELIM_SOLO, final: 6.0, trio: 1.5, twist: 0.5 }   // 상 하나만 할 때 풀코스 (약 20초)
};
const SHORT_GRAND_FINAL = 3.0;
const MAX_STRETCH = 2.2;   // 사람이 적어도 탈락 간격을 이 배 넘게 늘이진 않음
const HOP_FIRST = 0.12;
const HOP_LAST = 0.78;

// cfg: { mode: 'award'|'prize', people: [이름], items: [{name, sub, text, grand, rig(정해진 수상자, 시상식은 늘 있음)}], multi, tension }
export function buildPlan(cfg, rand = Math.random) {
    const people = cfg.people.slice();
    const items = cfg.items;
    const multi = cfg.multi || items.length > people.length;
    const winners = multi ? pickWithRepeat(people, items, rand) : pickUnique(people, items, rand);
    const taken = new Set();
    const rounds = items.map((item, i) => {
        const last = i === items.length - 1;
        const isGrand = cfg.mode === 'award' ? !!item.grand : last;
        let candidates = people;
        if (!multi && !(cfg.mode === 'award' && isGrand)) {
            candidates = people.filter((p) => !taken.has(p) || p === winners[i]);
        }
        taken.add(winners[i]);
        const level = levelOf(cfg.tension, isGrand, items.length === 1);
        const finalists = pickFinalists(candidates, winners[i], rand);
        const twist = finalists.length === 2 && rand() < level.twist;
        return {
            index: i,
            item,
            grand: isGrand,
            winner: winners[i],
            candidates,
            finalists,
            twist,
            elimination: eliminationSchedule(candidates, finalists, level.elim, rand),
            trioPause: level.trio,
            hops: hopSchedule(level.final),
            finalSeconds: level.final
        };
    });
    return { mode: cfg.mode, team: cfg.team, multi, rounds };
}

function levelOf(tension, isGrand, solo) {
    if (solo && tension !== 'short') return TENSION.solo;
    if (tension === 'short') return isGrand ? { ...TENSION.short, final: SHORT_GRAND_FINAL } : TENSION.short;
    if (tension === 'long' || isGrand) return TENSION.grand;
    return TENSION.normal;
}

// 중복 없이: 1. 몰래 정한 사람 먼저 2. 대상 수상자 3. 나머지 상은 남은 사람에서
function pickUnique(people, items, rand) {
    const winners = new Array(items.length);
    const used = new Set();
    items.forEach((it, i) => {
        if (it.rig && people.includes(it.rig)) {
            winners[i] = it.rig;
            used.add(it.rig);
        }
    });
    const order = items.map((_, i) => i);
    const grandAt = items.length - 1;
    order.sort((a, b) => (b === grandAt) - (a === grandAt));
    for (const i of order) {
        if (winners[i]) continue;
        const pool = people.filter((p) => !used.has(p));
        winners[i] = pool.length ? pool[Math.floor(rand() * pool.length)] : people[Math.floor(rand() * people.length)];
        used.add(winners[i]);
    }
    return winners;
}

// 여러 개 받기: 상이 사람보다 많으면 적게 받은 사람부터 고르게, 아니면 완전 랜덤
function pickWithRepeat(people, items, rand) {
    const count = new Map(people.map((p) => [p, 0]));
    const balance = items.length > people.length;
    return items.map((it) => {
        let w = it.rig && people.includes(it.rig) ? it.rig : null;
        if (!w) {
            let pool = people;
            if (balance) {
                const min = Math.min(...count.values());
                pool = people.filter((p) => count.get(p) === min);
            }
            w = pool[Math.floor(rand() * pool.length)];
        }
        count.set(w, count.get(w) + 1);
        return w;
    });
}

// 최후 3인: 수상자 + 랜덤 2명. 결승 2인: 수상자 + 그중 1명
function pickFinalists(candidates, winner, rand) {
    const others = shuffle(candidates.filter((p) => p !== winner), rand);
    if (!others.length) return [winner];
    return [winner, others[0]];
}

/*
 * 탈락 시간표 [{at: 초, names: [...]}]. 3명 남을 때까지.
 * 처음 두 번은 느리게, 중간은 빠르게(많으면 한 번에 여러 명), 4명→3명은 다시 늦춤. 하한이 있으면 전체를 늘임
 */
function eliminationSchedule(candidates, finalists, el, rand) {
    const trioOthers = shuffle(candidates.filter((p) => !finalists.includes(p)), rand);
    const third = trioOthers.length ? trioOthers.pop() : null;
    const out = trioOthers;   // A 장면에서 떨어질 사람 (최후 3인 빼고)
    const ticks = [];
    if (!out.length) return { ticks, third };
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
    if (t < el.min) {
        const k = Math.min(MAX_STRETCH, el.min / t);
        ticks.forEach((tk) => { tk.at *= k; });
    }
    return { ticks, third };
}

// 결승 스포트라이트 왕복 간격(초). 처음 0.12초에서 룰렛처럼 점점 느려져 합이 total 이 되게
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
