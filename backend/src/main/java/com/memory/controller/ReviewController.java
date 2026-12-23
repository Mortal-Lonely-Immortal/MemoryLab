package com.memory.controller;

import com.memory.common.Result;
import com.memory.dto.Dtos;
import com.memory.dto.Views;
import com.memory.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/review")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/queue")
    public Result<List<Views.QueueItem>> queue(
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(defaultValue = "mixed") String mode,
            @RequestParam(required = false) Long deckId,
            @RequestParam(required = false) Long excludeBookId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdAfter,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdBefore,
            @RequestParam(defaultValue = "false") boolean createdOnly) {
        return Result.ok(reviewService.queue(limit, mode, deckId, excludeBookId, createdAfter, createdBefore, createdOnly));
    }

    @GetMapping("/{cardId}/choices")
    public Result<Views.ReviewChoices> choices(@PathVariable Long cardId) {
        return Result.ok(reviewService.choices(cardId));
    }

    @PostMapping("/{cardId}")
    public Result<Views.ReviewResult> review(@PathVariable Long cardId,
                                             @Valid @RequestBody Dtos.ReviewRequest req) {
        return Result.ok(reviewService.review(cardId, req));
    }
}
