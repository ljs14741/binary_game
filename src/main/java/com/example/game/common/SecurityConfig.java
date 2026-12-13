package com.example.game.common;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf
                        .ignoringRequestMatchers("/api/guestbook/**", "/api/smash/**")  // JS 가 부르는 API 라 CSRF 검사 뺌
                )
                .authorizeRequests(authorizeRequests -> authorizeRequests
                        .anyRequest().permitAll()  // 모든 요청을 인증 없이 허용
                );

        return http.build();
    }
}