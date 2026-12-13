package com.example.game.controller;

import com.example.game.dto.GuestbookDTO;
import com.example.game.service.GuestbookService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 공용 복사본: binaryworld·game·vote·food·quiz·face 6곳 같이 고침 (같은 Guestbook·방문자 테이블을 씀)
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/guestbook")
public class GuestbookController {

    private final GuestbookService guestbookService;

    @PostMapping
    public ResponseEntity<Void> create(@RequestBody GuestbookDTO dto) {
        guestbookService.create(dto);
        return ResponseEntity.ok().build();
    }

    @GetMapping
    public ResponseEntity<List<GuestbookDTO>> getAll() {
        return ResponseEntity.ok(guestbookService.getAll());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, @RequestParam String password) {
        boolean deleted = guestbookService.delete(id, password);
        if (deleted) {
            return ResponseEntity.ok().build();
        } else {
            return ResponseEntity.status(403).body("비밀번호가 틀렸습니다.");
        }
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<GuestbookDTO>> getPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size
    ) {
        return ResponseEntity.ok(guestbookService.getPaged(page, size));
    }
}