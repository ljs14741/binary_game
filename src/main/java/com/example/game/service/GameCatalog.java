package com.example.game.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 게임 목록의 단일 진실 공급원.
 *
 * 예전에는 같은 목록이 세 군데에 흩어져 있었다.
 * 메인 화면 카드(main.html), 게임 하단 "다른 게임" 섹션(fragments/other-games.html),
 * 그리고 sitemap.xml. 게임을 하나 추가하려면 세 곳을 다 고쳐야 했고,
 * 실제로 어긋나 있었다.
 *
 * <p>새 게임을 추가할 때는 아래 {@link #GAMES} 에 한 줄을 넣는다.
 * 그러면 메인 카드, 다른 게임 섹션, 사이트맵에 동시에 반영된다.
 * (게임 페이지 템플릿과 컨트롤러 라우트는 별도로 만들어야 한다)
 */
public final class GameCatalog {

    private GameCatalog() {
    }

    /**
     * @param path     라우트 (예: {@code /wasabi})
     * @param name     화면에 보이는 게임 이름
     * @param kicker   카드 상단의 짧은 영문 라벨
     * @param tagline  카드 아래 한 줄 설명
     * @param lastmod  사이트맵의 lastmod. 페이지를 크게 고쳤을 때 갱신한다
     * @param langs    한국어 외에 번역이 있는 언어 (예: {@code Set.of("en")}). 여기 든 언어만 {@code /en/경로} 가 열린다.
     *                 번역은 {@code i18n/messages_xx.properties} 에 {@code 게임명.xxx} 키로 넣는다
     */
    public record Game(
            String path,
            String name,
            String kicker,
            String tagline,
            String lastmod,
            Set<String> langs
    ) {
        /** 번역이 없는 게임 (대부분). */
        public Game(String path, String name, String kicker, String tagline, String lastmod) {
            this(path, name, kicker, tagline, lastmod, Set.of());
        }

        public boolean hasLang(String lang) {
            return langs.contains(lang);
        }

        /** 혼자 즐기는 게임인지. 아니면 내기·복불복 */
        public boolean solo() {
            return SOLO.contains(path);
        }

        /** 메인 "새로 나온 게임" 칸의 게임인지. 카드에 NEW 표시 */
        public boolean isNew() {
            return FEATURED.equals(path);
        }

        /**
         * 카드 썸네일. 600x400(3:2) 로 통일돼 있다.
         * 기본은 WebP 이고, PNG_CARDS 에 든 것만 PNG 다.
         */
        public String card() {
            String ext = EXTERNAL_CARDS.get(path);
            if (ext != null) {
                return ext;
            }
            return "/img/cards" + path + (PNG_CARDS.contains(path) ? ".png" : ".webp");
        }
    }

    /*
     * 카드가 PNG 인 게임.
     *
     * 작업 PC 에 WebP 로 굽는 도구가 없다 (ImageMagick·cwebp 둘 다 없고,
     * 윈도우 convert.exe 는 디스크 유틸이라 쓰면 안 된다).
     * 그림은 docs/art/card.js 가 순수 Node 로 굽는다 — 그래서 PNG 다.
     * 나중에 도구가 생기면 WebP 로 다시 구워 여기서 지우면 된다.
     */
    /** 혼자 즐기는 게임 (키우기·리듬·아케이드). 메인에서 "내기·복불복"과 나눠 보여줌. 여기 없는 건 전부 내기·복불복 */
    static final Set<String> SOLO = Set.of("/penguin", "/rhythm", "/kimchi", "/dodge", "/smash", "/forgewall", "/purrlanche");

    /**
     * 카드 그림이 이 저장소 밖에 있는 게임. 모루디펜스·냥사태는 그림 키트 라이선스상 게임 그림을 공개 저장소에 못 올려서 게임 빌드에 같이 둠.
     * 냥사태는 임시로 /forgewall-play/purrlanche/ 에 있음 — /purrlanche-play/ 로 옮기면 여기도 바꿈
     */
    static final Map<String, String> EXTERNAL_CARDS = Map.of(
            "/forgewall", "/forgewall-play/promo/card.png?v=2",
            "/purrlanche", "/forgewall-play/purrlanche/promo/card.png?v=1");

    /** 메인 맨 위 "새로 나온 게임" 칸. 새 게임이 나오면 여기만 바꿈. 아래 묶음에도 그대로 나옴 */
    public static final String FEATURED = "/purrlanche";

    /**
     * "다른 게임" 섹션 맨 앞에 이 순서로 고정. FEATURED 다음에 모루디펜스 — 냥사태를 새 게임으로 올리며 모루디펜스가 밀려나
     * 다시 앞에 둠(2026-12-16, 사장 확정: 들어온 사람의 판 수가 많아 노출을 늘림)
     */
    static final List<String> PINNED_OTHERS = List.of(FEATURED, "/forgewall");

    static final Set<String> PNG_CARDS = Set.of("/roulette", "/wheel", "/rhythm", "/press", "/pinball", "/penguin", "/smash");

    /**
     * 표시 순서 = 이 목록의 순서. 맨 앞은 키우는 게임(펭귄), 그다음 수익이 좋은 경마·핀볼·무궁화.
     * 나머지는 주력인 복불복·내기 장르를 먼저, 액션은 뒤로. 앞 {@link #FIXED_OTHERS}개는 "다른 게임"에서도 늘 먼저 나온다.
     */
    public static final List<Game> GAMES = List.of(
            new Game("/penguin", "펭귄 키우기", "Aquarium",
                    "추억의 물고기 키우기를 펭귄으로 · 먹이 주고 코인 줍고 천적 막기", "2026-09-24"),
            new Game("/horserace", "말달리자 경마내기게임", "Race",
                    "말 하나 골라놓고 끝까지 조마조마 · 경마내기", "2026-09-21", Set.of("en", "ja")),
            new Game("/pinball", "핀볼룰렛 랜덤공뽑기", "Roulette",
                    "핀볼뽑기·랜덤볼뽑기 · 커피내기·점심내기·벌칙뽑기", "2026-09-21", Set.of("en", "ja")),
            new Game("/mugunghwa", "무궁화 꽃이 피었습니다", "Pick",
                    "커피내기·점심내기·벌칙뽑기 · 사다리·룰렛 대체", "2026-09-21", Set.of("en", "ja")),
            new Game("/awards", "송년회 시상식·경품 추첨", "Awards",
                    "경품 추첨 프로그램 · 대상 발표도 TV 시상식처럼 두근두근", "2026-12-13"),
            new Game("/smash", "가족같은 회사 부수기 3D", "Smash",
                    "우리 회사를 실제 지도에서 3D로 부수기 · 스트레스 해소", "2026-10-24"),
            new Game("/purrlanche", "냥사태", "Action",
                    "고양이 영웅으로 잿빛 길을 뚫고 보스방까지 · 레벨업마다 무기 카드 조합 · 무료 5스테이지·엔딩", "2026-12-14", Set.of("en")),
            new Game("/forgewall", "모루디펜스", "Defense",
                    "성벽 위 무기를 망치로 강화 · +10 부터 실패하면 0강 · 강화 디펜스", "2026-12-12", Set.of("en")),
            new Game("/rhythm", "뿌셔뿌셔 리듬게임", "Rhythm",
                    "리듬 듣고 똑같이 따라 쳐서 벽·창문·굴뚝 부수기 · 버튼 하나 리듬게임", "2026-09-21", Set.of("en", "ja")),
            new Game("/ladder", "사다리타기 워터슬라이드", "Ladder",
                    "물이 미끄럼틀을 타고 내려가는 사다리타기 · 커피내기·벌칙뽑기", "2026-09-21", Set.of("en", "ja")),
            new Game("/wheel", "해머 원판돌리기", "Wheel",
                    "이름 넣고 돌리는 온라인 돌림판 · 점심메뉴·커피내기·랜덤뽑기", "2026-09-21", Set.of("en", "ja")),
            new Game("/roulette", "물풍선 룰렛", "Roulette",
                    "러시안룰렛 · 돌아가며 펌프질 · 터뜨리면 물벼락", "2026-09-21", Set.of("en", "ja")),
            new Game("/wasabi", "와사비 룰렛", "Roulette",
                    "초밥 접시 중 와사비를 피하세요 · 커피내기·점심내기", "2026-09-20", Set.of("en", "ja")),
            new Game("/press", "턱압프레스", "Press",
                    "조진세가 생각나는 턱압프레스 · 수박 터뜨리기 복불복 룰렛", "2026-09-21", Set.of("en", "ja")),
            new Game("/kimchi", "김치 랜덤 디펜스", "Defense",
                    "뽑기 운으로 막는 랜덤 타워 디펜스", "2026-09-21", Set.of("en", "ja")),
            new Game("/dodge", "총알 피하기", "Arcade",
                    "랭킹 도전 · 오래 버틸수록 빨라지는 생존 아케이드", "2026-09-21", Set.of("en", "ja"))
    );

    /** 메인 "내기·복불복" 묶음. {@link #GAMES} 순서 */
    public static List<Game> betGames() {
        return GAMES.stream().filter(g -> !g.solo()).toList();
    }

    /** 메인 "혼자 즐기기" 묶음. {@link #GAMES} 순서 */
    public static List<Game> soloGames() {
        return GAMES.stream().filter(Game::solo).toList();
    }

    /** 경로로 하나 찾는다. 없으면 null. */
    public static Game byPath(String path) {
        if (path == null) {
            return null;
        }
        for (Game g : GAMES) {
            if (g.path().equals(path)) {
                return g;
            }
        }
        return null;
    }

    /**
     * 내기 게임 결과 카드 맨 아래 "이것도 해볼래?" 한 줄에 띄울 다음 게임 (게임별 고정 짝).
     * 고른 기준: 같은 내기·복불복 무리가 바로 한 판 더 할 만한 것 중 체류가 긴 게임으로 보냄
     * (경마 133초·무궁화 148초·와사비 137초, 2026-10 진단 기준). 경마↔무궁화는 참가자 이름 그대로 쓰는 1등·꼴찌 뽑기라 서로 묶음.
     * 회사 부수기는 결과 화면 추천을 안 넣기로 함(2026-11-11). 모루디펜스는 혼자 하는 게임이라 여기선 빼고 아래 "다른 게임" 줄 맨 앞에 둠.
     * 여기 없는 게임은 결과 카드에 추천 줄이 안 나옴
     */
    static final Map<String, String> NEXT_AFTER_RESULT = Map.of(
            "/horserace", "/mugunghwa",
            "/mugunghwa", "/horserace",
            "/pinball", "/horserace",
            "/wheel", "/horserace",
            "/ladder", "/horserace",
            "/roulette", "/wasabi",
            "/wasabi", "/horserace",
            "/press", "/wasabi"
    );

    /** 결과 카드에 추천할 다음 게임 (고정 짝). 없으면 null */
    public static Game nextAfterResult(String currentPath) {
        return currentPath == null ? null : byPath(NEXT_AFTER_RESULT.get(currentPath));
    }

    /**
     * 결과 카드 추천 줄에 가끔 끼워 넣는 우리 게임 (2026-12-21 사장 결정: 모루디펜스·냥사태는 들어오는 길이 없음 → 사이트 안 트래픽으로 보냄).
     * 고정 짝이 있는 내기 게임에서만, 요청마다 SOLO_PROMO_SHARE 확률로 이 중 하나를 고름. E30 의 rec on/off 비교는 그대로 됨(추천 줄 유무만 다름)
     */
    static final List<String> SOLO_PROMO = List.of("/purrlanche", "/forgewall");
    static final double SOLO_PROMO_SHARE = 0.5;

    /** 이번 요청에 띄울 다음 게임. r1 < SOLO_PROMO_SHARE 면 우리 게임(r2 로 하나), 아니면 고정 짝. 고정 짝이 없는 게임은 null */
    public static Game pickAfterResult(String currentPath, double r1, double r2) {
        Game fixed = nextAfterResult(currentPath);
        if (fixed == null || r1 >= SOLO_PROMO_SHARE) {
            return fixed;
        }
        Game g = byPath(SOLO_PROMO.get(Math.min(SOLO_PROMO.size() - 1, (int) (r2 * SOLO_PROMO.size()))));
        return g != null ? g : fixed;
    }

    /** "다른 게임" 섹션에서 늘 맨 앞에 두는 개수. 현재 게임을 뺀 목록의 앞에서부터 센다 */
    static final int FIXED_OTHERS = 3;

    /**
     * 게임 페이지 하단 "다른 게임" 섹션에 뿌릴 목록.
     *
     * <p>현재 게임은 빼고, {@code limit} 개까지만 돌려준다.
     * 게임이 20개가 되면 19장을 전부 내리는 셈이라 개수 제한이 필요하다.
     * 맨 앞은 {@link #FEATURED}(새로 나온 게임), 그다음 앞 {@link #FIXED_OTHERS}개(키우는 게임·수익 게임)가
     * {@link #GAMES} 순서대로 늘 먼저 보이고, 나머지는 매번 섞어서 재방문자에게 다른 게임이 눈에 띄도록 한다.
     */
    public static List<Game> others(String currentPath, int limit) {
        List<Game> rest = new ArrayList<>(GAMES.size());
        List<Game> pinned = new ArrayList<>(PINNED_OTHERS.size());
        for (String p : PINNED_OTHERS) {
            Game g = byPath(p);
            if (g != null && !p.equals(currentPath)) {
                pinned.add(g);
            }
        }
        for (Game g : GAMES) {
            if (g.path().equals(currentPath) || PINNED_OTHERS.contains(g.path())) {
                continue;
            }
            rest.add(g);
        }
        // 새로 나온 게임·반응 좋은 게임은 맨 앞에 고정
        rest.addAll(0, pinned);
        int fixed = Math.min(FIXED_OTHERS + pinned.size(), rest.size());
        Collections.shuffle(rest.subList(fixed, rest.size()));
        return rest.size() > limit ? rest.subList(0, limit) : rest;
    }
}
