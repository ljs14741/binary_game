package com.example.game.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * 냥사태(Purrlanche) 페이지.
 *
 * <p>게임 빌드는 이 저장소에 없음 (모루디펜스와 같은 이유: 그림 키트 라이선스상 공개 저장소에 올리면 재배포).
 * 서버에 두고 Caddy 가 정적 서빙하며, 이 페이지는 그걸 iframe 으로 부름.
 */
@Controller
public class PurrlancheController {

    // 광고 스크립트 켜고 끄기 (연락이 오면 바로 끔). 도커 환경변수 PURRLANCHE_ADS_ENABLED=false 로도 끌 수 있음
    @Value("${purrlanche.ads-enabled:true}")
    private boolean adsEnabled;

    // 게임 빌드 주소. 지금은 모루디펜스 자리를 빌린 임시 위치 — /purrlanche-play/ 로 옮기면 application.yml 한 줄만 바꿈
    @Value("${purrlanche.play-url:/forgewall-play/purrlanche/}")
    private String playUrl;

    @GetMapping("/purrlanche")
    public String purrlanche(Model model, @RequestParam(value = "daily", required = false) String daily) {
        model.addAttribute("adsEnabled", adsEnabled);
        model.addAttribute("playUrl", playUrl);
        // 오늘의 산책 공유 링크(/purrlanche?daily=1)로 오면 게임에도 넘겨 바로 그 창을 엶
        model.addAttribute("dailyParam", "1".equals(daily) ? "&daily=1" : "");
        return "game/purrlanche";
    }
}
