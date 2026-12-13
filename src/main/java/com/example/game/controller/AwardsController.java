package com.example.game.controller;

import com.example.game.service.AwardPack;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 송년회 시상식(/awards) 페이지. 서버 저장 없음, 시상·상장은 전부 브라우저에서 함.
 * 한국어만 (GameCatalog 에 langs 가 없어서 /en/awards 는 404)
 */
@Controller
public class AwardsController {

    @GetMapping("/awards")
    public String awards(Model model) {
        model.addAttribute("grand", AwardPack.GRAND);
        model.addAttribute("packs", AwardPack.PACKS);
        model.addAttribute("recommended", AwardPack.recommended());
        return "game/awards";
    }
}
