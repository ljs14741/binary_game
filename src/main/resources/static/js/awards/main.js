/*
 * 송년회 시상식 시작점: 준비 → 무대(상마다) → 결과 를 잇고 GA 이벤트를 보냄.
 * GA: awards_start{pack, people, awards, mode(award·prize·part2)} · awards_reveal{i} · awards_complete · awards_cert_save{method} · awards_send{method} · awards_part2
 */

import { Setup } from './setup.js';
import { buildPlan } from './plan.js';
import { StageAudio } from './audio.js';
import { Stage } from './stage.js';
import { Result, saveCanvases } from './result.js';
import { ensureFonts, makeCert } from './cert.js';

const FONT_WAIT_MS = 2500;
const $ = (id) => document.getElementById(id);

const track = (name, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
};

const audio = new StageAudio();
const setup = new Setup($('aw-setup'), window.AW_GRAND || { name: '올해의 대상', sub: '', text: '' }, window.AW_PACKS || [], showMsg);
const stage = new Stage(audio, {
    onClose: backToSetup,
    onCert: (r) => openCert(firstCert[r.index]),
    onReveal: (r) => track('awards_reveal', { i: r.index + 1 })
});
const result = new Result(track, (i) => openCert(i));
let lastConfig = null;
let certs = null;
let firstCert = [];
let msgTimer = 0;

function showMsg(text) {
    const el = $('aw-setup-msg');
    el.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { el.textContent = ''; }, 3500);
}

$('aw-start').addEventListener('click', () => {
    const cfg = setup.config();
    if (cfg.error) {
        showMsg(cfg.error);
        setup.showMissing();
        return;
    }
    audio.unlock();
    lastConfig = cfg;
    run(cfg);
});

$('aw-again').addEventListener('click', () => {
    if (!lastConfig) return;
    audio.unlock();
    run(lastConfig);
});

$('aw-reset').addEventListener('click', backToSetup);

$('aw-part2').addEventListener('click', () => {
    setup.startPart2();
    backToSetup();
    track('awards_part2');
});

async function run(cfg) {
    const plan = buildPlan(cfg);
    track('awards_start', { pack: cfg.mode === 'award' ? cfg.pack : 'prize', people: cfg.people.length, awards: cfg.items.length, mode: cfg.part2 ? 'part2' : cfg.mode });
    // 상장은 받은 사람마다 한 장 (공동 수상이면 여러 장). firstCert[상 번호] = 그 상의 첫 상장
    certs = cfg.mode === 'award' ? plan.rounds.flatMap((r) => r.winners.map((w) => certOf(r, w))) : null;
    firstCert = [];
    if (certs) plan.rounds.reduce((at, r) => { firstCert[r.index] = at; return at + r.winners.length; }, 0);
    stage.open();
    const allText = cfg.items.map((i) => i.name + i.sub + (i.text || '')).join('') + cfg.people.join('');
    await Promise.race([ensureFonts(allText), new Promise((r) => setTimeout(r, FONT_WAIT_MS))]);
    stage.plan = plan;
    await stage.curtain();
    if (stage.aborted) return;
    await stage.showOrder(plan);
    if (stage.aborted) return;
    for (const r of plan.rounds) {
        const mini = certs ? makeCert(certs[firstCert[r.index]], 0.4) : null;
        const res = await stage.playRound(r, plan.rounds.length, mini);
        if (res === 'abort') return;
    }
    stage.close();
    track('awards_complete', { mode: cfg.mode, awards: plan.rounds.length });
    $('aw-setup').hidden = true;
    $('aw-result').hidden = false;
    result.show(plan, certs);
    $('aw-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function certOf(r, name) {
    const d = new Date();
    return {
        no: `2026-${String(r.index + 1).padStart(2, '0')}`,
        award: r.item.name,
        sub: r.item.sub,
        text: r.item.text,
        name,
        date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`,
        grand: r.grand
    };
}

function backToSetup() {
    $('aw-result').hidden = true;
    $('aw-setup').hidden = false;
    $('aw-setup').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// 상장 크게 보기. 전체화면 중이면 무대 안에 띄워야 보임
function openCert(i) {
    if (!certs || !certs[i]) return;
    const modal = $('aw-modal');
    const host = $('aw-stage').hidden ? document.body : $('aw-stage');
    if (modal.parentElement !== host) host.append(modal);
    const box = $('aw-modal-canvas');
    box.replaceChildren(makeCert(certs[i], 1));
    modal.hidden = false;
    $('aw-modal-save').onclick = async () => {
        const c = certs[i];
        const method = await saveCanvases([{ canvas: box.firstChild, name: `상장_${c.award}_${c.name}.png`.replace(/[\\/:*?"<>|\s]+/g, '_') }], `${c.name} ${c.award} 상장`);
        track('awards_cert_save', { method });
    };
}

$('aw-modal-close').addEventListener('click', () => { $('aw-modal').hidden = true; });
$('aw-modal').addEventListener('click', (e) => { if (e.target.id === 'aw-modal') $('aw-modal').hidden = true; });
