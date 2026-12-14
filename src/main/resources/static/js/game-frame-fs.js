/*
  iframe 게임 페이지(모루디펜스·냥사태) 전체화면 버튼. 게임 박스(iframe 감싼 div)만 전체화면으로 함.
  - 버튼: [data-fs-toggle][data-fs-target=박스 id] (박스 밖, 아래), 전체화면 안 나가기: 박스 안 [data-fs-exit] (게임 위가 아니라 위쪽 띠에 있어 게임을 안 가림)
  - Fullscreen API 없는 브라우저(아이폰 사파리 등)는 버튼을 hidden 그대로 둠
  - 게임은 Phaser Scale.FIT 라 iframe 크기가 바뀌면 스스로 맞춤 (잘림 없이 남는 곳은 여백)
  - 들어가고 나온 뒤 iframe 에 포커스를 돌려 방향키·WASD 가 바로 게임으로 감
*/
(function () {
    var btn = document.querySelector('[data-fs-toggle]');
    if (!btn) return;
    var stage = document.getElementById(btn.getAttribute('data-fs-target'));
    if (!stage) return;
    var enabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    var canRequest = !!(stage.requestFullscreen || stage.webkitRequestFullscreen);
    if (!enabled || !canRequest) return; // 버튼은 hidden 그대로

    var exitBtn = stage.querySelector('[data-fs-exit]');
    var frame = stage.querySelector('iframe');
    var labelOn = btn.getAttribute('data-label-enter') || btn.textContent;
    var labelOff = btn.getAttribute('data-label-exit') || labelOn;

    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
    function isOn() { return fsEl() === stage; }
    function quiet(p) { if (p && typeof p.catch === 'function') p.catch(function () {}); }
    function enter() {
        try { quiet((stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage)); } catch (e) { /* 막히면 그냥 일반 화면 */ }
    }
    function exit() {
        if (!fsEl()) return;
        try { quiet((document.exitFullscreen || document.webkitExitFullscreen).call(document)); } catch (e) { /* 무시 */ }
    }
    function focusGame() {
        try { if (frame && frame.contentWindow) frame.contentWindow.focus(); } catch (e) { /* 무시 */ }
    }
    function sync() {
        var on = isOn();
        stage.classList.toggle('is-fs', on);
        btn.textContent = on ? labelOff : labelOn;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        setTimeout(focusGame, 50);
    }

    btn.hidden = false;
    btn.addEventListener('click', function () { if (isOn()) exit(); else enter(); });
    if (exitBtn) exitBtn.addEventListener('click', exit);
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
})();
