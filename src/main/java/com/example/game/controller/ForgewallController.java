package com.example.game.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * 모루디펜스(Forgewall) 페이지.
 *
 * <p>게임 빌드(JS·그림·소리)는 이 저장소에 없다. 그림 키트 라이선스상 공개 저장소에 올리면 재배포라서,
 * 서버 /srv/forgewall 에 두고 Caddy 가 /forgewall-play/ 로 서빙한다. 이 페이지는 그걸 iframe 으로 부른다.
 */
@Controller
public class ForgewallController {

    // 광고 스크립트 켜고 끄기 (연락이 오면 바로 끔). 도커 환경변수 FORGEWALL_ADS_ENABLED=false 로도 끌 수 있음
    @Value("${forgewall.ads-enabled:true}")
    private boolean adsEnabled;

    // 게임 빌드 주소 (Caddy 정적 서빙)
    @Value("${forgewall.play-url:/forgewall-play/}")
    private String playUrl;

    @GetMapping("/forgewall")
    public String forgewall(Model model, @RequestParam(value = "daily", required = false) String daily,
                            @RequestParam(value = "night", required = false) String night) {
        model.addAttribute("adsEnabled", adsEnabled);
        model.addAttribute("playUrl", playUrl);
        // 오늘의 대장간 공유 링크(/forgewall/?daily=1)로 오면 게임에도 넘겨 바로 그 창을 엶
        // 끝없는 밤 공유 링크(/forgewall?night=1)도 같은 방식
        model.addAttribute("dailyParam", ("1".equals(daily) ? "&daily=1" : "") + ("1".equals(night) ? "&night=1" : ""));
        return "game/forgewall";
    }
}
