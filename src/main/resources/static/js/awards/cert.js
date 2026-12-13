/*
 * 상장(1080×1350, 인스타 4:5)과 시상 결과 한 장을 캔버스로 그림.
 * 좌표는 늘 1080 기준으로 쓰고 scale 로 작게도 그림 (썸네일). 글꼴이 다 받아진 뒤 그려야 함(ensureFonts)
 */

export const CERT_W = 1080;
export const CERT_H = 1350;
const SERIF = '"Nanum Myeongjo", "AppleMyungjo", "Batang", serif';
const SANS = '"Pretendard Variable", Pretendard, sans-serif';
const INK = '#2b2116';
const BROWN = '#6b5436';
const SITE = 'game.binaryworld.kr/awards';

// 그릴 글자의 글꼴 조각을 미리 받음 (한글 웹폰트는 글자 범위별로 나뉘어 있어서 글자를 넘겨야 함)
export async function ensureFonts(text) {
    if (!document.fonts || !document.fonts.load) return;
    const t = text + '상장성명제호년월일위원회송년위사람은이를수여합니다0123456789-.★';
    try {
        await Promise.all([
            document.fonts.load(`800 60px "Nanum Myeongjo"`, t),
            document.fonts.load(`700 40px "Nanum Myeongjo"`, t),
            document.fonts.load(`400 40px "Nanum Myeongjo"`, t)
        ]);
    } catch (e) { }
}

// data: { no, award, sub, text, name, team, date, grand }
export function makeCert(data, scale = 1) {
    const c = document.createElement('canvas');
    c.width = Math.round(CERT_W * scale);
    c.height = Math.round(CERT_H * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    drawCert(ctx, data);
    return c;
}

export function drawCert(ctx, d) {
    const rand = seeded(d.name + d.award + d.no);
    drawPaper(ctx, rand);
    drawBorders(ctx);
    if (d.grand) drawMedal(ctx, 912, 196);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = BROWN;
    ctx.font = `400 30px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText(`제 ${d.no} 호`, 136, 172);

    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `800 156px ${SERIF}`;
    ctx.shadowColor = 'rgba(184, 134, 43, 0.35)';
    ctx.shadowOffsetY = 3;
    ctx.fillText('상', 420, 338);
    ctx.fillText('장', 660, 338);
    ctx.shadowColor = 'transparent';
    drawDivider(ctx, 540, 384);

    const awardSize = fitFont(ctx, d.award, 800, 72, 600);
    ctx.font = `800 ${awardSize}px ${SERIF}`;
    const aw = Math.min(600, ctx.measureText(d.award).width);
    ctx.fillStyle = goldText(ctx, 540 - aw / 2, 540 + aw / 2);
    ctx.fillText(d.award, 540, 488);
    drawLaurel(ctx, 540 - aw / 2 - 52, 470, -1);
    drawLaurel(ctx, 540 + aw / 2 + 52, 470, 1);
    if (d.sub) {
        ctx.fillStyle = '#8a6d45';
        ctx.font = `400 30px ${SERIF}`;
        ctx.fillText(`— ${d.sub} —`, 540, 540, 760);
    }

    drawNameLine(ctx, d.name, 640);

    ctx.fillStyle = INK;
    ctx.font = `400 40px ${SERIF}`;
    ctx.textAlign = 'left';
    const lines = wrap(ctx, `위 사람은 ${d.text} 이 상장을 수여합니다.`, 790);
    const top = Math.max(720, 860 - (lines.length - 1) * 36);   // 줄 수에 맞춰 이름과 날짜 사이 가운데로
    lines.forEach((ln, i) => ctx.fillText(ln, 145, top + i * 72));

    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `700 38px ${SERIF}`;
    ctx.fillText(d.date, 540, 1088);

    const committee = `2026 ${d.team} 송년회 위원회`;
    const cSize = fitFont(ctx, committee, 800, 46, 640);
    ctx.font = `800 ${cSize}px ${SERIF}`;
    const cw = ctx.measureText(committee).width;
    ctx.fillText(committee, 515, 1172);
    drawSeal(ctx, 515 + cw / 2 + 58, 1150, 72, d.team, rand);

    ctx.fillStyle = '#9a8360';
    ctx.font = `600 22px ${SANS}`;
    ctx.fillText(SITE, 540, 1240);
}

function drawPaper(ctx, rand) {
    ctx.fillStyle = '#f6eed7';
    ctx.fillRect(0, 0, CERT_W, CERT_H);
    const g = ctx.createRadialGradient(540, 640, 120, 540, 675, 900);
    g.addColorStop(0, 'rgba(255, 252, 240, 0.9)');
    g.addColorStop(1, 'rgba(214, 190, 140, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CERT_W, CERT_H);
    ctx.lineWidth = 1;
    for (let i = 0; i < 1400; i++) {
        const x = rand() * CERT_W;
        const y = rand() * CERT_H;
        const a = rand() * Math.PI;
        const l = 4 + rand() * 14;
        ctx.strokeStyle = `rgba(120, 90, 40, ${0.02 + rand() * 0.04})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        ctx.stroke();
    }
}

function goldStroke(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#a8741f');
    g.addColorStop(0.25, '#f3d27a');
    g.addColorStop(0.5, '#b8862b');
    g.addColorStop(0.75, '#f7dc8c');
    g.addColorStop(1, '#9c6a18');
    return g;
}

function goldText(ctx, x0, x1) {
    const g = ctx.createLinearGradient(x0, 430, x1, 500);
    g.addColorStop(0, '#7a4f0c');
    g.addColorStop(0.45, '#b98420');
    g.addColorStop(0.55, '#a06c12');
    g.addColorStop(1, '#6e460a');
    return g;
}

function drawBorders(ctx) {
    ctx.strokeStyle = goldStroke(ctx, 0, 0, CERT_W, CERT_H);
    ctx.lineWidth = 12;
    ctx.strokeRect(36, 36, CERT_W - 72, CERT_H - 72);
    ctx.lineWidth = 3;
    ctx.strokeRect(80, 80, CERT_W - 160, CERT_H - 160);
    ctx.lineWidth = 1;
    ctx.strokeRect(89, 89, CERT_W - 178, CERT_H - 178);
    // 테두리 사이 띠: 작은 마름모 줄
    ctx.fillStyle = 'rgba(176, 128, 40, 0.75)';
    const band = (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x - 5, y);
        ctx.fill();
    };
    for (let x = 96; x <= CERT_W - 96; x += 22) {
        band(x, 59);
        band(x, CERT_H - 59);
    }
    for (let y = 96; y <= CERT_H - 96; y += 22) {
        band(59, y);
        band(CERT_W - 59, y);
    }
    [[89, 89, 1, 1], [CERT_W - 89, 89, -1, 1], [89, CERT_H - 89, 1, -1], [CERT_W - 89, CERT_H - 89, -1, -1]]
        .forEach(([x, y, sx, sy]) => drawCorner(ctx, x, y, sx, sy));
}

function drawCorner(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = goldStroke(ctx, 0, 0, 120, 120);
    ctx.fillStyle = goldStroke(ctx, 0, 0, 120, 120);
    ctx.lineWidth = 2.5;
    [40, 56].forEach((r) => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI / 2);
        ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(20, 6); ctx.lineTo(32, 20); ctx.lineTo(20, 34); ctx.lineTo(6, 20);
    ctx.closePath();
    ctx.fill();
    // 양쪽 변을 따라 덩굴 곡선과 잎
    for (const flip of [false, true]) {
        ctx.save();
        if (flip) { ctx.rotate(Math.PI / 2); ctx.scale(1, -1); }
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(60, 12);
        ctx.bezierCurveTo(90, 2, 110, 30, 140, 14);
        ctx.bezierCurveTo(160, 4, 175, 18, 190, 12);
        ctx.stroke();
        [[96, 14, -0.6], [128, 20, 0.5], [165, 10, -0.4]].forEach(([lx, ly, a]) => {
            ctx.beginPath();
            ctx.ellipse(lx, ly, 10, 4, a, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }
    ctx.restore();
}

function drawDivider(ctx, cx, y) {
    ctx.strokeStyle = goldStroke(ctx, cx - 200, y, cx + 200, y);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 190, y); ctx.lineTo(cx - 16, y);
    ctx.moveTo(cx + 16, y); ctx.lineTo(cx + 190, y);
    ctx.stroke();
    ctx.fillStyle = '#b8862b';
    ctx.beginPath();
    ctx.moveTo(cx, y - 9); ctx.lineTo(cx + 9, y); ctx.lineTo(cx, y + 9); ctx.lineTo(cx - 9, y);
    ctx.fill();
}

// 월계수 가지. dir -1 = 왼쪽(바깥으로 휨), 1 = 오른쪽
function drawLaurel(ctx, x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = goldStroke(ctx, -30, -60, 30, 60);
    ctx.strokeStyle = '#a8741f';
    ctx.lineWidth = 2.5;
    const pt = (t) => [Math.sin(t * 2.2) * 26, 46 - t * 100];
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
        const [px, py] = pt(i / 20);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const [px, py] = pt(t);
        const [qx, qy] = pt(t + 0.01);
        const ang = Math.atan2(qy - py, qx - px);
        const size = 15 - i * 0.9;
        [-0.75, 0.75].forEach((off) => {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(ang + off);
            ctx.beginPath();
            ctx.ellipse(size, 0, size, size * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
    ctx.restore();
}

function drawNameLine(ctx, name, y) {
    ctx.font = `700 34px ${SERIF}`;
    const label = '성 명';
    const lw = ctx.measureText(label).width;
    const size = fitFont(ctx, name, 800, 66, 520);
    ctx.font = `800 ${size}px ${SERIF}`;
    const spaced = name.length <= 4 ? name.split('').join(' ') : name;
    const nw = ctx.measureText(spaced).width;
    const total = lw + 40 + nw;
    const x0 = 540 - total / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = BROWN;
    ctx.font = `700 34px ${SERIF}`;
    ctx.fillText(label, x0, y);
    ctx.fillStyle = '#1d140a';
    ctx.font = `800 ${size}px ${SERIF}`;
    ctx.fillText(spaced, x0 + lw + 40, y);
    ctx.strokeStyle = 'rgba(176, 128, 40, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + lw + 30, y + 16);
    ctx.lineTo(x0 + total + 10, y + 16);
    ctx.stroke();
    ctx.textAlign = 'center';
}

// 대상 전용 금메달
function drawMedal(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#b3122a';
    [[-1, -0.25], [1, 0.25]].forEach(([s, a]) => {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-14 * s - 12, 20); ctx.lineTo(-14 * s + 12, 20); ctx.lineTo(-14 * s + 12, 108);
        ctx.lineTo(-14 * s, 94); ctx.lineTo(-14 * s - 12, 108);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    });
    ctx.fillStyle = goldStroke(ctx, -52, -52, 52, 52);
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
        const r = i % 2 ? 50 : 56;
        const a = (i / 24) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a0a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8a5a0a';
    ctx.font = `800 22px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, -6);
    ctx.font = `900 22px ${SANS}`;
    ctx.fillText('MVP', 0, 20);
    ctx.restore();
}

// 빨간 원형 직인. 가운데 "송년회", 테두리에 모임 이름. 찍힌 느낌으로 군데군데 비움
function drawSeal(ctx, cx, cy, r, team, rand) {
    const size = r * 2 + 20;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const s = c.getContext('2d');
    s.translate(size / 2, size / 2);
    s.strokeStyle = '#c8102e';
    s.fillStyle = '#c8102e';
    s.lineWidth = 6;
    s.beginPath(); s.arc(0, 0, r - 4, 0, Math.PI * 2); s.stroke();
    s.lineWidth = 2;
    s.beginPath(); s.arc(0, 0, r - 30, 0, Math.PI * 2); s.stroke();
    const ring = `${team} · 송년회 위원회 · `;
    const chars = Array.from(ring);
    s.font = `800 ${Math.max(11, Math.min(17, 260 / chars.length))}px ${SERIF}`;
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    chars.forEach((ch, i) => {
        s.save();
        s.rotate((i / chars.length) * Math.PI * 2);
        s.fillText(ch, 0, -(r - 17));
        s.restore();
    });
    s.font = `800 ${r * 0.33}px ${SERIF}`;
    s.fillText('송년회', 0, 1);
    s.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) {
        s.globalAlpha = 0.3 + rand() * 0.7;
        s.beginPath();
        s.arc((rand() - 0.5) * size, (rand() - 0.5) * size, rand() * 2.2, 0, Math.PI * 2);
        s.fill();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.globalAlpha = 0.86;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(c, -size / 2, -size / 2);
    ctx.restore();
}

// 시상 결과 한 장. rows: [{label, name, grand}]
export function makeBoard(title, rows) {
    const rowH = 84;
    const h = 360 + rows.length * rowH + 150;
    const c = document.createElement('canvas');
    c.width = CERT_W;
    c.height = h;
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(540, 0, 50, 540, 200, h);
    bg.addColorStop(0, '#3d2810');
    bg.addColorStop(0.6, '#150e07');
    bg.addColorStop(1, '#0a0704');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CERT_W, h);
    ctx.strokeStyle = goldStroke(ctx, 0, 0, CERT_W, h);
    ctx.lineWidth = 8;
    ctx.strokeRect(30, 30, CERT_W - 60, h - 60);
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, CERT_W - 96, h - 96);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5c451';
    ctx.font = `800 40px ${SERIF}`;
    ctx.fillText('🏆', 540, 140);
    ctx.font = `800 ${fitFont(ctx, title, 800, 58, 900)}px ${SERIF}`;
    ctx.fillText(title, 540, 230);
    drawDivider(ctx, 540, 280);
    rows.forEach((r, i) => {
        const y = 360 + i * rowH;
        if (r.grand) {
            ctx.fillStyle = 'rgba(245, 196, 81, 0.14)';
            ctx.fillRect(80, y - 56, CERT_W - 160, rowH - 8);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = r.grand ? '#ffe08a' : '#e9cf8f';
        ctx.font = `700 ${fitFont(ctx, r.label, 700, 38, 560)}px ${SERIF}`;
        ctx.fillText(r.label, 110, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = r.grand ? '#ffe08a' : '#fdf3d8';
        ctx.font = `900 ${fitFont(ctx, r.name, 900, 42, 300, SANS)}px ${SANS}`;
        ctx.fillText(r.name, CERT_W - 110, y);
        ctx.strokeStyle = 'rgba(245, 196, 81, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(110, y + 24);
        ctx.lineTo(CERT_W - 110, y + 24);
        ctx.stroke();
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a08a5c';
    ctx.font = `600 26px ${SANS}`;
    ctx.fillText(SITE, 540, h - 80);
    return c;
}

function fitFont(ctx, text, weight, max, width, family = SERIF) {
    let size = max;
    while (size > 18) {
        ctx.font = `${weight} ${size}px ${family}`;
        if (ctx.measureText(text).width <= width) break;
        size -= 2;
    }
    return size;
}

// 띄어쓰기 단위로 줄바꿈, 한 단어가 너무 길면 글자 단위
function wrap(ctx, text, maxW) {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
        const tryLine = line ? line + ' ' + word : word;
        if (ctx.measureText(tryLine).width <= maxW) {
            line = tryLine;
            continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const ch of word) {
            if (ctx.measureText(line + ch).width > maxW) {
                lines.push(line);
                line = '';
            }
            line += ch;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return () => {
        h += 0x6d2b79f5;
        let t = h;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
