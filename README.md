# 바이너리 게임 (binary_game)
복불복·내기 웹게임 포털. 경마·핀볼·물풍선 룰렛·돌림판·사다리·와사비·턱압프레스·무궁화·김치디펜스·총알피하기·리듬·펭귄·스매시·모루디펜스 등. · https://game.binaryworld.kr

## 실행
- 필요: Java 17, 로컬 MySQL 의 `bitcoin` DB
- 설정: `SPRING_DATASOURCE_URL`·`SPRING_DATASOURCE_USERNAME`·`SPRING_DATASOURCE_PASSWORD` 등 환경변수 (값은 여기 안 적음)
- `./gradlew bootRun` → http://localhost:8080
- 테스트: `./gradlew test` (스매시 서비스 테스트)

## 배포
master 에 push → Jenkins `binaryworld-game` 잡이 `./gradlew clean build -x test` 후 Dockerfile 로 이미지 빌드 → `/home/binary/binaryworld/infra/docker-compose.yml` 의 `game` 서비스(컨테이너 `game-app`, 호스트 8081) 재시작. **push = 바로 실서비스 반영.**
운영 비밀값은 서버 `/home/binary/binaryworld/infra/.env` → compose → 환경변수. 이 저장소의 `docker-compose.yml` 은 예전 서버용이라 운영에 안 씀.

## 폴더 지도
| 기능 | 주소 | 코드 |
|---|---|---|
| 게임 목록 (첫 화면) | `/` | `controller/MainController` · `templates/main.html` · `css/portal.css` · 목록 데이터 `service/GameCatalog` |
| 게임 화면 하나 | `/{게임}` (예: `/roulette`) | `controller/GameController` · `templates/game/{게임}.html` · `css/{게임}.css` · `js/{게임}.js` |
| 큰 게임 (여러 파일) | `/rhythm` `/penguin` `/smash` | `js/{게임}/` (core·scenes·art·meta), Phaser 를 ES 모듈로 쓰려고 `phaser-shim.js` |
| 스매시 (실제 지도 부수기) | `/smash`, `/api/smash/...` | `controller/SmashController` · `service/smash/` (집계 SQL 이라 JPA 대신 JdbcTemplate) · SQL `resources/db/*.sql` · `js/smash/` |
| 송년회 시상식 (올해의 상·경품 추첨, 서버 저장 없음) | `/awards` | `controller/AwardsController` · 상 목록 `service/AwardPack` · `templates/game/awards.html`(+`awards-guide.html`) · `css/awards*.css` · `js/awards/` (setup 준비 화면, plan 후보·시간표, stage 무대 연출, audio 합성 소리, cert 상장 캔버스) |
| 모루디펜스 | `/forgewall` | `controller/ForgewallController` (게임 본체는 이 저장소에 없음, 아래 '알아 둘 것') |
| 냥사태 | `/purrlanche` | `controller/PurrlancheController` (게임 본체는 이 저장소에 없음, 아래 '알아 둘 것') |
| 점수·랭킹 | `POST /api/scores`, `/api/scores/leaderboards` | `GameController` · `service/GameService` · `entity/GameScore` |
| 영어·일본어 주소 | `/en/{게임}` `/ja/{게임}` | `config/LocalePrefixFilter`·`PathLocaleResolver` · 문구 `resources/i18n/messages*.properties` |
| 공용 조각 (공유 버튼·다른 게임·언어) | - | `templates/fragments/share.html`·`other-games.html`·`i18n.html` |
| sitemap | `/sitemap.xml` | `controller/SitemapController` |
| 방명록 API | `/api/guestbook` | `GuestbookController` · `GuestbookService`·`GuestbookPassword` (공용 복사본) |
| 방문자 수 | `/api/visit/...` | `VisitorController` · `VisitorService` (공용 복사본) |
| 소개·문의·개인정보 | `/about` 등 | binaryworld.kr 로 301 |

## 알아 둘 것
- DB 설정은 `ddl-auto: validate`: 엔티티와 테이블이 다르면 **앱이 안 켜짐**. 테이블·칸을 바꾸려면 `src/main/resources/db/{날짜}_{내용}.sql` 을 만들어 **배포 전에 DB 에 먼저 실행** (코딩 표준 2.4)
- 새 게임을 목록에 올리려면 `service/GameCatalog` 에 한 줄, `GameController` 에 주소 한 줄, 템플릿·CSS·JS 를 추가함
- Phaser 가 두 버전 있음: `js/phaser.min.js`(3.80, 예전 게임 dodge·kimchi·mugunghwa·pinball·horserace) 와 `js/phaser-3.90.min.js`(rhythm·penguin). 올리려면 예전 게임 동작을 다시 확인해야 함
- 모루디펜스 게임 빌드는 그림 라이선스 때문에 공개 저장소에 안 올림. 서버 `/srv/forgewall` 에 두고 Caddy 가 `/forgewall-play/` 로 서빙, 이 사이트는 iframe 으로 부름
- 냥사태도 같은 이유로 게임 빌드가 저장소 밖. 지금은 임시로 Caddy 가 `/forgewall-play/purrlanche/` 로 서빙. 옮기면 `application.yml` 의 `purrlanche.play-url` 과 `GameCatalog` 카드 주소·템플릿 og 그림 주소를 바꿈
- 방명록·방문자 클래스는 binaryworld·game·vote·food·quiz·face 6곳에 같은 내용으로 복사돼 있음. **고칠 때 6곳을 같이 고침** (같은 `Guestbook` 테이블을 씀)
- header·footer·방명록 화면·서비스 디자인은 `binaryworld.kr/common/` 의 공용 파일을 불러 씀 (binaryworld 저장소)

## 규칙
binary 코딩 표준: https://github.com/ljs14741/binaryworld/blob/master/CODING-STANDARD.md
