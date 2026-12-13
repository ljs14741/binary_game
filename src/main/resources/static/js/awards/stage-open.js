/*
 * 무대 앞부분: 막(가림 화면) → 오늘의 시상 순서 → 상마다 후보 소개.
 * Stage 에 섞어 씀 (Object.assign(Stage.prototype, stageOpen))
 */

const CURTAIN_OPEN_MS = 1400;
const ORDINALS = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const INTRO_LEAD_MS = 800;
const INTRO_GAP_MS = 900;
const INTRO_TOTAL_MS = 7000;   // 후보가 많아도 소개는 이 안에
const INTRO_ONE_BY_ONE = 8;   // 이하면 한 장씩 0.9초, 넘으면 간격을 줄이고 이름은 부르지 않음

export const stageOpen = {
    // 막: 사회자가 준비하던 화면을 가리고, 모두에게 보여 줄 준비가 되면 막을 올림
    curtain() {
        const e = this.el;
        this.reset();
        e.progress.textContent = '';
        e.curtain.hidden = false;
        e.curtain.classList.remove('is-open');
        e.curtainFull.hidden = e.full.hidden;
        this.host('');
        return new Promise((res) => {
            e.curtainFull.onclick = () => this.toggleFullscreen();
            e.curtainGo.onclick = () => {
                e.curtainGo.onclick = null;
                this.audio.unlock();
                e.curtain.classList.add('is-open');
                this.audio.fanfare();
                setTimeout(() => { e.curtain.hidden = true; res(); }, CURTAIN_OPEN_MS);
            };
            this.waiters.add(res);
        });
    },

    // 상이 둘 이상이면 "오늘의 시상 순서" (상 이름만, 받을 사람은 안 나옴)
    showOrder(plan) {
        const e = this.el;
        const rounds = plan.rounds;
        if (rounds.length < 2 || this.aborted) return Promise.resolve();
        this.reset();
        const prize = plan.mode === 'prize';
        e.progress.textContent = '';
        e.orderTitle.textContent = prize ? '오늘의 추첨 순서' : '오늘의 시상 순서';
        e.orderList.replaceChildren(...rounds.map((r) => {
            const li = document.createElement('li');
            li.textContent = r.item.name + (r.item.count > 1 ? ` (${r.item.count}명)` : '');
            if (r.grand) li.className = 'is-grand';
            return li;
        }));
        e.orderGo.textContent = prize ? '첫 번째 추첨 ▶' : '첫 번째 상 발표 ▶';
        this.host(prize ? `오늘 경품은 모두 ${rounds.length}개입니다!` : `오늘 시상은 모두 ${rounds.length}개입니다!`);
        e.order.hidden = false;
        return new Promise((res) => {
            e.orderGo.onclick = () => { e.orderGo.onclick = null; this.audio.unlock(); e.order.hidden = true; res(); };
            this.waiters.add(res);
        });
    },

    // 후보 소개: 카드가 한 장씩 뒤집히며 등장(쿵) → 두구두구 탭 기다림
    async introduce(r) {
        const e = this.el;
        this.showStrip(r);
        this.layoutGrid(r.candidates);
        const cards = r.candidates.map((n) => this.cards.get(n));
        cards.forEach((c) => c.classList.add('is-intro'));
        this.host('후보를 소개합니다!');
        await this.wait(INTRO_LEAD_MS);
        const n = cards.length;
        const gap = n <= INTRO_ONE_BY_ONE ? INTRO_GAP_MS : (INTRO_TOTAL_MS - INTRO_LEAD_MS) / n;
        for (let i = 0; i < n; i++) {
            if (this.aborted) return;
            cards[i].classList.add('is-shown');
            this.audio.thud();
            if (n <= INTRO_ONE_BY_ONE) this.host(`${ORDINALS[i]} 번째 후보, ${r.candidates[i]}!`);
            else if (i === 0) this.host(`후보 ${n}명을 소개합니다!`);
            if (i < n - 1 || n <= INTRO_ONE_BY_ONE) await this.wait(gap);
        }
        this.host(`후보는 이렇게 ${n}명! 두구두구 눌러 주세요`);
        e.introGo.hidden = false;
        await new Promise((res) => {
            e.introGo.onclick = () => { e.introGo.onclick = null; e.introGo.hidden = true; res(); };
            this.waiters.add(res);
        });
        cards.forEach((c) => { c.classList.remove('is-intro', 'is-shown'); c.classList.add('is-settled'); });
    }
};
