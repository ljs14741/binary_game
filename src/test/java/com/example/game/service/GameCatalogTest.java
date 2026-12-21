package com.example.game.service;

import org.junit.jupiter.api.Test;

import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GameCatalogTest {

    private Properties messages(String file) throws Exception {
        Properties p = new Properties();
        try (var in = new InputStreamReader(getClass().getResourceAsStream("/i18n/" + file), StandardCharsets.UTF_8)) {
            p.load(in);
        }
        return p;
    }

    // 결과 카드 추천 짝: 양쪽 다 목록에 있는 게임이고, 자기 자신이나 회사 부수기·모루디펜스·냥사태는 아님
    @Test
    void nextAfterResultPointsToRealBetGame() {
        for (Map.Entry<String, String> e : GameCatalog.NEXT_AFTER_RESULT.entrySet()) {
            assertNotNull(GameCatalog.byPath(e.getKey()), e.getKey());
            GameCatalog.Game next = GameCatalog.nextAfterResult(e.getKey());
            assertNotNull(next, e.getKey());
            assertNotEquals(e.getKey(), next.path());
            assertTrue(!next.solo(), "혼자 하는 게임은 추천 안 함: " + next.path());
        }
        assertNull(GameCatalog.nextAfterResult("/smash"));
        assertNull(GameCatalog.nextAfterResult("/forgewall"));
        assertNull(GameCatalog.nextAfterResult("/purrlanche"));
        assertNull(GameCatalog.nextAfterResult(null));
        assertEquals("/mugunghwa", GameCatalog.nextAfterResult("/horserace").path());
    }

    // 결과 카드 우리 게임 끼워 넣기: 반은 고정 짝, 반은 모루디펜스·냥사태. 고정 짝 없는 게임은 계속 null
    @Test
    void pickAfterResultMixesSoloPromo() {
        assertEquals("/mugunghwa", GameCatalog.pickAfterResult("/horserace", 0.9, 0.1).path());
        assertEquals("/purrlanche", GameCatalog.pickAfterResult("/horserace", 0.1, 0.1).path());
        assertEquals("/forgewall", GameCatalog.pickAfterResult("/horserace", 0.1, 0.9).path());
        assertEquals("/forgewall", GameCatalog.pickAfterResult("/pinball", 0.0, 0.999999).path());
        assertNull(GameCatalog.pickAfterResult("/forgewall", 0.1, 0.1));
        assertNull(GameCatalog.pickAfterResult("/smash", 0.1, 0.1));
        assertNull(GameCatalog.pickAfterResult(null, 0.1, 0.1));
        for (String p : GameCatalog.SOLO_PROMO) assertNotNull(GameCatalog.byPath(p), p);
    }

    // 추천 게임 이름이 세 언어 파일에 다 있어야 결과 카드에 ??키?? 가 안 뜸
    @Test
    void nextGameNamesExistInEveryLanguage() throws Exception {
        for (String file : new String[]{"messages.properties", "messages_en.properties", "messages_ja.properties"}) {
            Properties p = messages(file);
            java.util.List<String> targets = new java.util.ArrayList<>(GameCatalog.NEXT_AFTER_RESULT.values());
            targets.addAll(GameCatalog.SOLO_PROMO);
            for (String target : targets) {
                String key = "common.result.name." + target.substring(1);
                assertNotNull(p.getProperty(key), file + " " + key);
            }
            for (String key : new String[]{"common.result.send", "common.result.rec", "common.result.kakaoDesc",
                    "common.result.kakaoButton", "common.result.copied"}) {
                assertNotNull(p.getProperty(key), file + " " + key);
            }
        }
    }

    // "다른 게임" 맨 앞: 냥사태 → 모루디펜스 고정, 자기 페이지에선 자기만 빠지고 나머지가 앞으로
    @Test
    void othersPinNewAndForgewallFirst() {
        var list = GameCatalog.others("/horserace", 8);
        assertEquals("/purrlanche", list.get(0).path());
        assertEquals("/forgewall", list.get(1).path());
        var onForge = GameCatalog.others("/forgewall", 8);
        assertEquals("/purrlanche", onForge.get(0).path());
        assertTrue(onForge.stream().noneMatch(g -> g.path().equals("/forgewall")));
        var onPurr = GameCatalog.others("/purrlanche", 8);
        assertEquals("/forgewall", onPurr.get(0).path());
        assertEquals(8, list.size());
    }
}
