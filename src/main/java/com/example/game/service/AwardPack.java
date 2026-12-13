package com.example.game.service;

import java.util.List;
import java.util.stream.Stream;

/**
 * 송년회 시상식(/awards) 상 목록. 화면 아래 "상 이름 아이디어" 글과 시상식 JS 가 같이 씀.
 * 대상은 묶음 밖 하나(첫 화면은 대상 발표만). 묶음 상은 "다른 상도 같이" 에서 고름.
 * 원칙: 회사 묶음은 팀장 앞에서 읽어도 괜찮게(칭찬 + 귀여운 놀림), 외모·몸무게·나이·월급·성별 소재 금지.
 * 문구는 상장에서 "위 사람은 {문구} 이 상장을 수여합니다." 로 이어짐
 */
public final class AwardPack {

    private AwardPack() {
    }

    public record Award(String name, String sub, String text) {
    }

    public record Pack(String key, String label, List<Award> awards) {
    }

    public static final Award GRAND = new Award("올해의 대상", "2026 우리의 MVP",
            "2026년 한 해 동안 누구보다 빛나는 활약으로 모두를 웃게 하고 이끌었기에 만장일치의 뜻을 모아");

    public static final List<Pack> PACKS = List.of(
            new Pack("company", "회사", List.of(
                    new Award("올해의 분위기 메이커", "사무실 웃음 담당", "지친 사무실에 웃음을 불어넣어 팀의 사기를 책임졌기에"),
                    new Award("올해의 해결사", "\"그거 제가 할게요\"", "아무도 손대지 않던 일을 조용히 끝내 팀을 여러 번 구했기에"),
                    new Award("올해의 멘토상", "물어보면 다 알려 주는 사람", "바쁜 와중에도 동료들의 질문에 친절히 답하며 함께 성장하게 했기에"),
                    new Award("칭찬 요정상", "말 한마디로 힘이 나는 사람", "따뜻한 칭찬 한마디로 동료들의 하루에 힘을 불어넣었기에"),
                    new Award("묵묵한 버팀목상", "조용히 다 해내는 사람", "티 내지 않고 맡은 일을 끝까지 해내며 팀을 든든하게 받쳤기에"),
                    new Award("아이디어 뱅크상", "회의 때 빛나는 사람", "기발한 아이디어로 회의실에 새바람을 불어넣었기에"),
                    new Award("올해의 열정상", "눈빛부터 다른 사람", "식지 않는 열정으로 팀에 활력을 불어넣었기에"),
                    new Award("2027 승진 예감상", "내년이 기대되는 사람", "2026년 보여 준 눈부신 활약으로 볼 때 2027년 큰일을 낼 것이 확실하기에"),
                    new Award("올해의 리액션상", "\"와 진짜요?\"", "어떤 이야기에도 영혼을 담은 리액션으로 말하는 사람을 신나게 했기에"),
                    new Award("맛집 레이더상", "점심 맛집 개척자", "매일 새로운 점심 맛집을 찾아내 팀의 점심시간을 행복하게 만들었기에")
            )),
            new Pack("friend", "친구", List.of(
                    new Award("올해의 의리상", "부르면 온다", "언제 불러도 달려와 준 변함없는 의리를 보여 주었기에"),
                    new Award("인생샷 제조기상", "사진 장인", "친구들의 인생샷을 남겨 프로필 사진의 품질을 크게 높였기에"),
                    new Award("연애 상담소장상", "남의 연애 박사", "자기 일처럼 친구들의 연애 고민을 들어 주었기에"),
                    new Award("총무상", "돈 계산은 나에게", "모임 회비와 정산을 꼼꼼히 챙겨 모두의 지갑과 우정을 지켰기에"),
                    new Award("먹방 대상", "위장이 우주", "모든 메뉴를 남김없이 해치우는 위대한 식욕으로 음식에 대한 예의를 지켰기에"),
                    new Award("약속 늦기 대상", "\"거의 다 왔어\"(집)", "'거의 다 왔어'라는 한마디로 친구들의 기다림을 수행의 경지로 끌어올렸기에"),
                    new Award("올해의 TMI상", "안 물어봤는데 다 말해 줌", "묻지 않은 이야기까지 아낌없이 나누어 친구들의 정보력을 높였기에"),
                    new Award("노래방 마이크 독점상", "예약 목록 절반이 내 노래", "노래방에서 마이크를 놓지 않는 열정으로 모두의 귀를 즐겁게 했기에")
            )),
            new Pack("family", "가족", List.of(
                    new Award("올해의 효도상", "효자·효녀 인증", "따뜻한 말과 행동으로 부모님 얼굴에 웃음꽃을 피웠기에"),
                    new Award("올해의 요리왕", "우리 집 셰프", "맛있는 밥상으로 가족의 배와 마음을 든든하게 채웠기에"),
                    new Award("사랑의 잔소리 대상", "다 너 잘되라고", "끊임없는 잔소리로 가족의 건강과 방 청소를 지켜 주었기에"),
                    new Award("리모컨 독점상", "채널 결정권자", "한 해 동안 리모컨을 굳게 지켜 우리 집 시청 질서를 책임졌기에"),
                    new Award("늦잠 대상", "알람 다섯 개도 거뜬", "어떤 알람에도 흔들리지 않는 깊은 잠으로 숙면의 중요성을 알렸기에"),
                    new Award("가족 단톡방 이모티콘상", "답장은 이모티콘으로", "정성 가득한 이모티콘으로 가족 단톡방을 늘 화사하게 만들었기에")
            ))
    );

    /** 설명글 "추천 상 이름" 에 보여 줄 상 (대상 다음에) */
    public static final List<String> RECOMMENDED = List.of("올해의 분위기 메이커", "올해의 해결사", "올해의 멘토상", "칭찬 요정상", "2027 승진 예감상");

    /** 설명글 추천 상: 대상 + RECOMMENDED */
    public static List<Award> recommended() {
        List<Award> company = PACKS.get(0).awards();
        return Stream.concat(Stream.of(GRAND),
                RECOMMENDED.stream().map(n -> company.stream().filter(a -> a.name().equals(n)).findFirst().orElseThrow())).toList();
    }
}
