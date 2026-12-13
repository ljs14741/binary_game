package com.example.game.controller;

import com.example.game.dto.GameScoreDTO;
import com.example.game.service.GameService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.servlet.view.RedirectView;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Map;

@Controller
@Slf4j
@RequiredArgsConstructor
public class GameController {

    private final GameService gameService;

    @GetMapping("/rhythm")
    public String rhythm(Model model, HttpSession session) {
        return "game/rhythm";
    }

    @GetMapping("/penguin")
    public String penguin(Model model, HttpSession session) {
        return "game/penguin";
    }

    @GetMapping("/smash")
    public String smash() {
        return "game/smash";
    }

    @GetMapping("/dodge")
    public String dodge(Model model, HttpSession session) {
        ZoneId seoul = ZoneId.of("Asia/Seoul");
        YearMonth thisMonth = YearMonth.now(seoul);

        model.addAttribute("hallOfFame", gameService.hallOfFameTop10());
        model.addAttribute("monthly", gameService.monthlyTop30(thisMonth, seoul));
        model.addAttribute("currentMonth", thisMonth);

        return "game/dodge";
    }

    @GetMapping("/kimchi")
    public String kimchi(Model model, HttpSession session) {
        return "game/kimchi";
    }

    @GetMapping("/roulette")
    public String roulette(Model model, HttpSession session) {
        return "game/roulette";
    }

    @GetMapping("/press")
    public String press(Model model, HttpSession session) {
        return "game/press";
    }

    @GetMapping("/wheel")
    public String wheel(Model model, HttpSession session) {
        return "game/wheel";
    }

    @GetMapping("/ladder")
    public String ladder(Model model, HttpSession session) {
        return "game/ladder";
    }

    @GetMapping("/pinball")
    public String pinball(Model model, HttpSession session) {
        return "game/pinball";
    }

    @GetMapping("/horserace")
    public String horserace(Model model, HttpSession session) {
        return "game/horserace";
    }

    @GetMapping("/mugunghwa")
    public String mugunghwa(Model model, HttpSession session) {
        return "game/mugunghwa";
    }

    @GetMapping("/wasabi")
    public String wasabi(Model model, HttpSession session) {
        return "game/wasabi";
    }

    // 지운 게임(낙하산·오목) 옛 주소는 메인으로 영구 이동 (검색에 남은 링크 대비)
    @GetMapping({"/parachute", "/omokGame"})
    public RedirectView removedGame() {
        RedirectView view = new RedirectView("/");
        view.setStatusCode(HttpStatus.MOVED_PERMANENTLY);
        return view;
    }

    /** 점수 저장 API (게임오버 시 자동 호출) */
    @PostMapping("/api/scores")
    @ResponseBody
    public ResponseEntity<GameScoreDTO> submitScore(@RequestBody GameScoreDTO req) {
        return ResponseEntity.ok(gameService.save(req));
    }

    /** 랭킹 페이지: 명예의 전당 Top10 + 이번 달 Top30 */
    @GetMapping("/dodge/ranking")
    public String dodgeRanking(Model model) {
        ZoneId seoul = ZoneId.of("Asia/Seoul");
        YearMonth thisMonth = YearMonth.now(seoul);

        model.addAttribute("hallOfFame", gameService.hallOfFameTop10());
        model.addAttribute("monthly", gameService.monthlyTop30(thisMonth, seoul));
        model.addAttribute("currentMonth", thisMonth);

        return "game/dodge";
    }

    @GetMapping("/api/scores/leaderboards")
    @ResponseBody
    public Map<String, Object> leaderboards() {
        ZoneId seoul = ZoneId.of("Asia/Seoul");
        YearMonth thisMonth = YearMonth.now(seoul);
        return Map.of(
                "hallOfFame", gameService.hallOfFameTop10(),
                "monthly",    gameService.monthlyTop30(thisMonth, seoul),
                "currentMonth", thisMonth.toString()
        );
    }
}