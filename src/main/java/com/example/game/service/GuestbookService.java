package com.example.game.service;

import com.example.game.dto.GuestbookDTO;
import com.example.game.entity.Guestbook;
import com.example.game.repository.GuestbookRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

// 공용 복사본: binaryworld·game·vote·food·quiz·face 6곳 같이 고침 (같은 Guestbook·방문자 테이블을 씀)
@Service
@RequiredArgsConstructor
public class GuestbookService {

    private final GuestbookRepository guestbookRepository;

    public void create(GuestbookDTO dto) {
        Guestbook guestbook = Guestbook.builder()
                .nickname(dto.getNickname())
                .password(GuestbookPassword.hash(dto.getPassword()))
                .content(dto.getContent())
                .build();
        guestbookRepository.save(guestbook);
    }

    // 전체 조회 (password는 응답에 포함 안 됨)
    public List<GuestbookDTO> getAll() {
        return guestbookRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(g -> GuestbookDTO.builder()
                        .id(g.getId())
                        .nickname(g.getNickname())
                        .content(g.getContent())
                        .createdAt(g.getCreatedAt())
                        .reply(g.getReply())
                        .repliedAt(g.getRepliedAt())
                        .build())
                .collect(Collectors.toList());
    }

    public boolean delete(Long id, String password) {
        return guestbookRepository.findById(id)
                .filter(g -> GuestbookPassword.matches(password, g.getPassword()))
                .map(g -> {
                    guestbookRepository.delete(g);
                    return true;
                })
                .orElse(false);
    }

    public Page<GuestbookDTO> getPaged(int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));
        return guestbookRepository.findAll(pageRequest)
                .map(g -> GuestbookDTO.builder()
                        .id(g.getId())
                        .nickname(g.getNickname())
                        .content(g.getContent())
                        .createdAt(g.getCreatedAt())
                        .reply(g.getReply())
                        .repliedAt(g.getRepliedAt())
                        .build());
    }
}