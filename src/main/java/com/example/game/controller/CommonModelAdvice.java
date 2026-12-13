package com.example.game.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

// 공용 디자인(service.css·js) 주소를 모든 화면에 넣어줌
// Thymeleaf 3.1.3 부터 템플릿 안 @environment 호출이 막혀서 여기서 넘김
@ControllerAdvice
public class CommonModelAdvice {

    @Value("${bw.common:https://binaryworld.kr}")
    private String bwCommon;

    @ModelAttribute("bwCommon")
    public String bwCommon() {
        return bwCommon;
    }
}
