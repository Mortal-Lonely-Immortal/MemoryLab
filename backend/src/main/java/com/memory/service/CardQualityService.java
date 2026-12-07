package com.memory.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.memory.dto.Views;
import com.memory.entity.Card;
import com.memory.mapper.CardMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CardQualityService {

    private final CardMapper cardMapper;

    public Views.CardQualityReport audit() {
        List<Card> cards = cardMapper.selectList(new LambdaQueryWrapper<Card>()
                .eq(Card::getUserId, 1L)
                .eq(Card::getSuspended, 0));
        int echo = 0, shortCount = 0, thin = 0, cleanable = 0, reviewed = 0;
        List<Views.QualitySample> samples = new ArrayList<>();
        for (Card card : cards) {
            String reason = CardQuality.reason(card);
            if (reason == null) continue;
            switch (reason) {
                case "echo" -> echo++;
                case "short" -> shortCount++;
                default -> thin++;
            }
            if (card.getReps() != null && card.getReps() > 0) {
                reviewed++;
            } else {
                cleanable++;
            }
            if (samples.size() < 12) {
                samples.add(new Views.QualitySample(card.getId(), card.getFront(), card.getBack(), reason));
            }
        }
        int suspicious = echo + shortCount + thin;
        return new Views.CardQualityReport(cards.size(), suspicious, echo, shortCount,
                thin, cleanable, reviewed, samples);
    }

    /**
     * Deletes only never-reviewed bad cards. Cards with review history are kept
     * by default so the user does not lose FSRS history without an explicit
     * per-card decision.
     */
    @Transactional
    public int cleanup(boolean dryRun) {
        List<Card> cards = cardMapper.selectList(new LambdaQueryWrapper<Card>()
                .eq(Card::getUserId, 1L)
                .eq(Card::getSuspended, 0));
        int deleted = 0;
        for (Card card : cards) {
            if (CardQuality.reason(card) == null) continue;
            if (card.getReps() != null && card.getReps() > 0) continue;
            deleted++;
            if (!dryRun) {
                cardMapper.deleteById(card.getId());
            }
        }
        return deleted;
    }
}
