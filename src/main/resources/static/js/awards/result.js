/*
 * 결과 화면: 시상 결과 한 장 + 개인 상장 목록(저장) + 단톡방에 보내기.
 * 폰은 Web Share(파일)로 바로 카톡·인스타에, 안 되면 PNG 다운로드
 */

import { makeBoard, makeCert } from './cert.js';

const KAKAO_KEY = '8b68c737be6b8e9a8007c61ee6f9b8da';
const KAKAO_SDK = 'https://developers.kakao.com/sdk/js/kakao.min.js';
const PAGE_URL = 'https://game.binaryworld.kr/awards';

export class Result {
    constructor(track, onCert) {
        this.track = track;
        this.onCert = onCert;
        this.$ = (id) => document.getElementById(id);
        this.$('aw-send').addEventListener('click', () => this.send());
        this.$('aw-board-save').addEventListener('click', () => this.saveBoard());
        this.$('aw-cert-all').addEventListener('click', () => this.saveAll());
    }

    show(plan, certs) {
        this.plan = plan;
        this.certs = certs;
        const $ = this.$;
        const prize = plan.mode === 'prize';
        this.title = `2026 송년회 ${prize ? '경품 추첨' : '시상'} 결과`;
        $('aw-result-title').textContent = prize ? '추첨 결과' : '시상 결과';
        $('aw-board-title').textContent = this.title;
        const list = $('aw-board-list');
        list.replaceChildren();
        for (const row of this.rows()) {
            const li = document.createElement('li');
            if (row.grand) li.className = 'is-grand';
            const a = document.createElement('span');
            a.textContent = row.label;
            const b = document.createElement('b');
            b.textContent = row.name;
            li.append(a, b);
            list.append(li);
        }
        $('aw-cert-block').hidden = !certs;
        // 상 하나면 결과표 대신 상장을 크게 (공동 수상이면 상장 여러 장)
        const oneAward = !!certs && plan.rounds.length === 1;
        const single = oneAward && certs.length === 1;
        $('aw-cert-all').hidden = single;
        $('aw-part2').hidden = !(oneAward && plan.rounds[0].grand);
        $('aw-board').hidden = oneAward;
        $('aw-board-save').hidden = oneAward;
        $('aw-cert-title').hidden = oneAward;
        if (oneAward) $('aw-result-title').textContent = `🏆 ${plan.rounds[0].item.name} — ${plan.rounds[0].winners.join('·')}`;
        const box = $('aw-certs');
        box.classList.toggle('is-single', single);
        box.replaceChildren();
        (certs || []).forEach((c, i) => {
            const item = document.createElement('div');
            item.className = 'aw-cert-item';
            const thumb = makeCert(c, single ? 0.5 : 0.3);
            thumb.setAttribute('role', 'img');
            thumb.setAttribute('aria-label', `${c.name} ${c.award} 상장`);
            thumb.addEventListener('click', () => this.onCert(i));
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'aw-btn';
            btn.textContent = `${c.name} 상장 저장`;
            btn.addEventListener('click', () => this.saveCert(i));
            item.append(thumb, btn);
            box.append(item);
        });
        if (window.Kakao === undefined) loadKakao().catch(() => { });
    }

    // 대상(1등)을 맨 위에
    rows() {
        const rounds = this.plan.rounds.map((r) => ({
            label: r.item.name,
            name: r.winners.join('·'),
            grand: r.grand,
            rank: r.item.rank || 0
        }));
        if (this.plan.mode === 'prize') return rounds.sort((a, b) => a.rank - b.rank);
        return rounds.filter((r) => r.grand).concat(rounds.filter((r) => !r.grand));
    }

    fileName(c) {
        return `상장_${c.award}_${c.name}.png`.replace(/[\\/:*?"<>|\s]+/g, '_');
    }

    async saveCert(i) {
        const c = this.certs[i];
        const method = await saveCanvases([{ canvas: makeCert(c, 1), name: this.fileName(c) }], `${c.name} ${c.award} 상장`);
        this.track('awards_cert_save', { method });
    }

    async saveAll() {
        const files = this.certs.map((c) => ({ canvas: makeCert(c, 1), name: this.fileName(c) }));
        const method = await saveCanvases(files, this.title);
        this.track('awards_cert_save', { method: method + '_all' });
    }

    async saveBoard() {
        const method = await saveCanvases([{ canvas: makeBoard(this.title, this.rows()), name: '송년회_결과.png' }], this.title);
        this.track('awards_cert_save', { method: method + '_board' });
    }

    // 단톡방: 카카오 공유(공유 조각과 같은 키) → 안 되면 결과 글+링크 복사
    send() {
        const top = this.rows()[0];
        const title = this.plan.mode === 'prize'
            ? `🎁 송년회 경품 추첨 1등은 ${top.name}!`
            : `🏆 ${top.label}${topic(top.label)} ${top.name}!`;
        const desc = '너희 팀 송년회도 이걸로 해 봐 — 이름만 넣으면 두근두근 시상식';
        const url = `${PAGE_URL}?utm_source=kakao&utm_medium=share&utm_campaign=awards`;
        const og = document.querySelector('meta[property="og:image"]');
        loadKakao().then(() => {
            if (!Kakao.isInitialized()) Kakao.init(KAKAO_KEY);
            Kakao.Share.sendDefault({
                objectType: 'feed',
                content: { title, description: desc, imageUrl: og ? og.content : '', link: { mobileWebUrl: url, webUrl: url } },
                buttons: [{ title: '우리도 시상식 하기', link: { mobileWebUrl: url, webUrl: url } }]
            });
            this.track('awards_send', { method: 'kakao' });
        }).catch(() => {
            const text = [title, ...this.rows().map((r) => `${r.label} — ${r.name}`), `${desc}: ${PAGE_URL}`].join('\n');
            copyText(text).then(() => alert('결과와 링크를 복사했어요. 단톡방에 붙여 넣어 주세요'), () => { });
            this.track('awards_send', { method: 'copy' });
        });
    }
}

// 은/는: 받침이 있으면 "은"
function topic(word) {
    const code = word.charCodeAt(word.length - 1) - 0xac00;
    return code >= 0 && code <= 11171 && code % 28 ? '은' : '는';
}

let kakaoLoading = null;
function loadKakao() {
    if (window.Kakao) return Promise.resolve();
    if (kakaoLoading) return kakaoLoading;
    kakaoLoading = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = KAKAO_SDK;
        s.async = true;
        s.onload = res;
        s.onerror = () => { kakaoLoading = null; rej(); };
        document.head.appendChild(s);
    });
    return kakaoLoading;
}

function toBlob(canvas) {
    return new Promise((res) => canvas.toBlob(res, 'image/png'));
}

// 폰은 공유 창(파일), 아니면 차례로 다운로드. 쓴 방법을 돌려줌
export async function saveCanvases(list, title) {
    const files = [];
    for (const it of list) files.push(new File([await toBlob(it.canvas)], it.name, { type: 'image/png' }));
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare && navigator.canShare({ files })) {
        try {
            await navigator.share({ files, title });
            return 'share';
        } catch (e) {
            if (e && e.name === 'AbortError') return 'share_cancel';
        }
    }
    for (let i = 0; i < files.length; i++) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(files[i]);
        a.download = files[i].name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        if (i < files.length - 1) await new Promise((r) => setTimeout(r, 450));
    }
    return 'download';
}

function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((res, rej) => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.append(ta);
        ta.select();
        try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
        ta.remove();
    });
}
