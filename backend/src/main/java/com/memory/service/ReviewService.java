package com.memory.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.memory.common.BizException;
import com.memory.dto.Dtos;
import com.memory.dto.Views;
import com.memory.entity.Card;
import com.memory.entity.DailyStat;
import com.memory.entity.Deck;
import com.memory.entity.ReviewLog;
import com.memory.entity.SysUser;
import com.memory.fsrs.FsrsScheduler;
import com.memory.mapper.CardMapper;
import com.memory.mapper.DailyStatMapper;
import com.memory.mapper.DeckMapper;
import com.memory.mapper.ReviewLogMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private static final Pattern NON_WORD = Pattern.compile("[\\s\\p{P}\\p{S}]+");
    private static final Pattern COMMANDISH = Pattern.compile("^(readelf|objdump|gcc|gdb|nm|file|make|sed|grep|cat|ls|cd|echo)\\b.*");
    private static final Pattern NUMBERED = Pattern.compile("^[0-9一二三四五六七八九十]+[.、].*");
    private static final Pattern NUMBERED_PAREN = Pattern.compile("^[（(][0-9一二三四五六七八九十]+[）).、].*");

    private final CardMapper cardMapper;
    private final ReviewLogMapper reviewLogMapper;
    private final DailyStatMapper dailyStatMapper;
    private final DeckMapper deckMapper;
    private final FsrsService fsrsService;
    private final SettingsService settingsService;

    public List<Views.QueueItem> queue(int limit, String mode, Long deckId, Long excludeBookId,
                                       LocalDateTime createdAfter, LocalDateTime createdBefore,
                                       boolean createdOnly) {
        SysUser user = settingsService.user();
        LocalDateTime now = LocalDateTime.now();
        int want = Math.max(1, Math.min(limit, 200));
        List<Long> deckIds = resolveDeckIds(deckId);
        if (deckIds != null && deckIds.isEmpty()) {
            return List.of();
        }
        // "Skip this course": exclude a whole book (root + chapters) from the queue.
        List<Long> excludeIds = resolveDeckIds(excludeBookId);
        if (excludeIds != null && excludeIds.isEmpty()) {
            excludeIds = null;
        }

        if (createdOnly) {
            return toItems(createdCards(deckIds, excludeIds, createdAfter, createdBefore, want));
        }

        LambdaQueryWrapper<Card> dueQuery = new LambdaQueryWrapper<Card>()
                .eq(Card::getUserId, 1L)
                .ne(Card::getState, 0)
                .eq(Card::getSuspended, 0)
                .le(Card::getDueDate, now);
        if (deckIds != null) {
            dueQuery.in(Card::getDeckId, deckIds);
        }
        if (excludeIds != null) {
            dueQuery.notIn(Card::getDeckId, excludeIds);
        }
        if (createdAfter != null) {
            dueQuery.ge(Card::getCreatedAt, createdAfter);
        }
        if (createdBefore != null) {
            dueQuery.lt(Card::getCreatedAt, createdBefore);
        }
        dueQuery.orderByAsc(Card::getDueDate)
                .last("limit " + Math.min(want, user.getDailyReviewLimit()));

        List<Card> due = "new".equalsIgnoreCase(mode)
                ? List.of()
                : cardMapper.selectList(dueQuery);

        List<Card> fresh = "due".equalsIgnoreCase(mode)
                ? List.of()
                : newCards(user, want, deckIds, excludeIds, createdAfter, createdBefore);

        Map<Long, Deque<Card>> byDeck = new LinkedHashMap<>();
        for (Card c : due) {
            byDeck.computeIfAbsent(c.getDeckId(), k -> new ArrayDeque<>()).addLast(c);
        }
        for (Card c : fresh) {
            byDeck.computeIfAbsent(c.getDeckId(), k -> new ArrayDeque<>()).addLast(c);
        }

        List<Card> mixed = new ArrayList<>();
        boolean added = true;
        while (mixed.size() < want && added) {
            added = false;
            for (Deque<Card> dq : byDeck.values()) {
                if (!dq.isEmpty() && mixed.size() < want) {
                    mixed.add(dq.pollFirst());
                    added = true;
                }
            }
        }
        return toItems(mixed);
    }

    /**
     * Reviews cards newly created in a date range, regardless of their FSRS due date.
     * This is what the REVIEW "昨日新增 / 近 7 天新增" presets use.
     */
    public Views.ReviewChoices choices(Long cardId) {
        Card card = cardMapper.selectById(cardId);
        if (card == null) {
            throw new BizException(404, "卡片不存在");
        }
        String correct = card.getBack() == null ? "" : card.getBack().trim();
        if (correct.isEmpty()) {
            throw new BizException(400, "这张卡没有答案，不能生成选择题");
        }
        List<Card> pool = cardMapper.selectList(new LambdaQueryWrapper<Card>()
                .eq(Card::getUserId, 1L)
                .eq(Card::getSuspended, 0)
                .ne(Card::getId, cardId)
                .isNotNull(Card::getBack)
                .ne(Card::getBack, ""));
        LinkedHashSet<String> sameNote = new LinkedHashSet<>();
        LinkedHashSet<String> sameDeck = new LinkedHashSet<>();
        LinkedHashSet<String> otherDecks = new LinkedHashSet<>();
        String correctKey = normalizeChoice(correct);
        for (Card c : pool) {
            String text = c.getBack() == null ? "" : c.getBack().trim();
            String key = normalizeChoice(text);
            if (text.isEmpty() || key.equals(correctKey)) continue;
            if (!usableChoiceText(text)) continue;
            if (card.getNoteId() != null && card.getNoteId().equals(c.getNoteId())) {
                sameNote.add(text);
            } else if (c.getDeckId() != null && c.getDeckId().equals(card.getDeckId())) {
                sameDeck.add(text);
            } else {
                otherDecks.add(text);
            }
        }
        List<String> distractors = new ArrayList<>(sameNote);
        Collections.shuffle(distractors);
        List<String> sameDeckPool = new ArrayList<>(sameDeck);
        Collections.shuffle(sameDeckPool);
        distractors.addAll(sameDeckPool);
        List<String> fallbackPool = new ArrayList<>(otherDecks);
        Collections.shuffle(fallbackPool);
        distractors.addAll(fallbackPool);
        List<String> options = new ArrayList<>();
        options.add(correct);
        for (String text : distractors) {
            if (options.size() >= 4) break;
            options.add(text);
        }
        String[] fallback = {"以上说法都不完整", "该知识点与本节无关", "无法确定"};
        for (String text : fallback) {
            if (options.size() >= 4) break;
            if (!options.contains(text)) options.add(text);
        }
        Collections.shuffle(options);
        return new Views.ReviewChoices(cardId, options, options.indexOf(correct));
    }

    private List<Card> createdCards(List<Long> deckIds, List<Long> excludeIds,
                                    LocalDateTime after, LocalDateTime before, int want) {
        if (deckIds != null && deckIds.isEmpty()) {
            return List.of();
        }
        LocalDateTime start = after == null ? LocalDateTime.now().minusDays(7) : after;
        LambdaQueryWrapper<Card> q = new LambdaQueryWrapper<Card>()
                .eq(Card::getUserId, 1L)
                .eq(Card::getSuspended, 0)
                .ge(Card::getCreatedAt, start);
        if (before != null) {
            q.lt(Card::getCreatedAt, before);
        }
        if (deckIds != null) {
            q.in(Card::getDeckId, deckIds);
        }
        if (excludeIds != null) {
            q.notIn(Card::getDeckId, excludeIds);
        }
        q.orderByDesc(Card::getCreatedAt).last("limit " + want);
        return cardMapper.selectList(q);
    }

    /**
     * Resolves a book deck to itself plus its chapters. A chapter deck resolves to itself.
     * Unknown/deleted deck ids resolve to an empty list, not the whole library.
     */
    private List<Long> resolveDeckIds(Long deckId) {
        if (deckId == null) {
            return null;
        }
        List<Deck> all = deckMapper.selectList(new LambdaQueryWrapper<Deck>()
                .eq(Deck::getUserId, 1L));
        Map<Long, List<Long>> children = new LinkedHashMap<>();
        boolean found = false;
        for (Deck d : all) {
            if (d.getId().equals(deckId)) {
                found = true;
            }
            children.computeIfAbsent(d.getParentId(), k -> new ArrayList<>()).add(d.getId());
        }
        if (!found) {
            return List.of();
        }
        List<Long> out = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        Deque<Long> queue = new ArrayDeque<>();
        queue.add(deckId);
        while (!queue.isEmpty()) {
            Long id = queue.pollFirst();
            if (!seen.add(id)) {
                continue;
            }
            out.add(id);
            for (Long child : children.getOrDefault(id, List.of())) {
                queue.addLast(child);
            }
        }
        return out;
    }

    private static String normalizeChoice(String text) {
        return NON_WORD.matcher(text.toLowerCase()).replaceAll("");
    }

    private static boolean usableChoiceText(String text) {
        String t = text == null ? "" : text.trim();
        if (t.length() < 30 || t.length() > 260) return false;
        if (COMMANDISH.matcher(t).matches()) return false;
        if (NUMBERED.matcher(t).matches()) return false;
        if (NUMBERED_PAREN.matcher(t).matches()) return false;
        if (t.startsWith("第") && t.contains("章")) return false;
        return true;
    }

    private List<Views.QueueItem> toItems(List<Card> cards) {
        List<Views.QueueItem> out = new ArrayList<>(cards.size());
        for (Card c : cards) {
            out.add(new Views.QueueItem(CardService.toView(c), fsrsService.preview(c)));
        }
        return out;
    }

    private List<Card> newCards(SysUser user, int want, List<Long> deckIds, List<Long> excludeIds,
                                LocalDateTime createdAfter, LocalDateTime createdBefore) {
        LocalDateTime todayStart = LocalDate.now().atStartOfDay();
        long learnedToday = reviewLogMapper.selectCount(new LambdaQueryWrapper<ReviewLog>()
                .eq(ReviewLog::getUserId, 1L)
                .eq(ReviewLog::getStateBefore, 0)
                .ge(ReviewLog::getReviewedAt, todayStart));
        long quota = Math.max(0, user.getDailyNewLimit() - learnedToday);
        if (quota == 0) {
            return List.of();
        }
        int n = (int) Math.min(quota, (long) want);
        if (deckIds != null && deckIds.isEmpty()) {
            return List.of();
        }
        List<Deck> decks = deckMapper.selectList(new LambdaQueryWrapper<Deck>()
                .eq(Deck::getUserId, 1L)
                .orderByDesc(Deck::getParentId)
                .orderByAsc(Deck::getSortOrder)
                .orderByAsc(Deck::getId));
        Map<Long, Deque<Card>> byDeck = new LinkedHashMap<>();
        for (Deck d : decks) {
            if (deckIds != null && !deckIds.contains(d.getId())) {
                continue;
            }
            if (excludeIds != null && excludeIds.contains(d.getId())) {
                continue;
            }
            byDeck.put(d.getId(), new ArrayDeque<>());
        }

        // One window-function query replaces the old one-query-per-deck loop.
        List<Card> cards = cardMapper.selectNewCardsByDeck(
                createdAfter, createdBefore, deckIds, excludeIds, n);
        for (Card c : cards) {
            Deque<Card> dq = byDeck.get(c.getDeckId());
            if (dq != null) {
                dq.addLast(c);
            }
        }

        List<Card> out = new ArrayList<>(n);
        boolean added = true;
        while (out.size() < n && added) {
            added = false;
            for (Deque<Card> dq : byDeck.values()) {
                if (!dq.isEmpty() && out.size() < n) {
                    out.add(dq.pollFirst());
                    added = true;
                }
            }
        }
        return out;
    }

    @Transactional
    public Views.ReviewResult review(Long cardId, Dtos.ReviewRequest req) {
        Card card = cardMapper.selectById(cardId);
        if (card == null) {
            throw new BizException(404, "卡片不存在");
        }
        LocalDateTime now = LocalDateTime.now();

        if (req.clientReqId() != null && !req.clientReqId().isBlank()) {
            ReviewLog exists = reviewLogMapper.selectOne(new LambdaQueryWrapper<ReviewLog>()
                    .eq(ReviewLog::getUserId, 1L)
                    .eq(ReviewLog::getClientReqId, req.clientReqId())
                    .last("limit 1"));
            if (exists != null) {
                return new Views.ReviewResult(card.getId(), card.getState(), card.getDueDate(),
                        card.getScheduledDays(), fsrsService.preview(card));
            }
        }

        int prevState = card.getState() == null ? 0 : card.getState();
        double prevS = card.getStability() == null ? 0 : card.getStability();
        double prevD = card.getDifficulty() == null ? 0 : card.getDifficulty();

        FsrsScheduler.Outcome o = fsrsService.apply(card, req.rating());

        card.setState(o.state());
        card.setStability(o.stability());
        card.setDifficulty(o.difficulty());
        card.setDueDate(o.dueDate());
        card.setLastReview(now);
        card.setReps(o.reps());
        card.setLapses(o.lapses());
        card.setScheduledDays(o.scheduledDays());
        card.setElapsedDays(o.elapsedDays());
        card.setVersion((card.getVersion() == null ? 0 : card.getVersion()) + 1);
        if (req.rating() <= 2) {
            card.setWrong(1);
            card.setWrongCount((card.getWrongCount() == null ? 0 : card.getWrongCount()) + 1);
            card.setLastWrongAt(now);
        } else {
            card.setWrong(0);
        }
        if (o.lapses() >= 4) {
            card.setLeech(1);
        }
        cardMapper.updateById(card);

        ReviewLog log = new ReviewLog();
        log.setUserId(1L);
        log.setCardId(card.getId());
        log.setRating(req.rating());
        log.setStateBefore(prevState);
        log.setStateAfter(o.state());
        log.setStabilityBefore(prevS);
        log.setStabilityAfter(o.stability());
        log.setDifficultyBefore(prevD);
        log.setDifficultyAfter(o.difficulty());
        log.setElapsedDays(o.elapsedDays());
        log.setScheduledDays(o.scheduledDays());
        log.setReviewDurationMs(req.durationMs() == null ? 0 : Math.max(0, req.durationMs()));
        log.setReviewedAt(now);
        log.setClientReqId(req.clientReqId());
        reviewLogMapper.insert(log);

        updateDailyStat(prevState, req.rating(), log.getReviewDurationMs(), now.toLocalDate());

        return new Views.ReviewResult(card.getId(), card.getState(), card.getDueDate(),
                card.getScheduledDays(), fsrsService.preview(card));
    }

    private void updateDailyStat(int prevState, int rating, int durationMs, LocalDate date) {
        DailyStat stat = dailyStatMapper.selectOne(new LambdaQueryWrapper<DailyStat>()
                .eq(DailyStat::getUserId, 1L)
                .eq(DailyStat::getStatDate, date)
                .last("limit 1"));
        if (stat == null) {
            stat = new DailyStat();
            stat.setUserId(1L);
            stat.setStatDate(date);
            stat.setNewCount(0);
            stat.setReviewCount(0);
            stat.setAgainCount(0);
            stat.setHardCount(0);
            stat.setGoodCount(0);
            stat.setEasyCount(0);
            stat.setRetention(0.0);
            stat.setStudyMs(0L);
            stat.setDueCount(0);
        }
        if (prevState == 0) {
            stat.setNewCount(stat.getNewCount() + 1);
        }
        stat.setReviewCount(stat.getReviewCount() + 1);
        switch (rating) {
            case 1 -> stat.setAgainCount(stat.getAgainCount() + 1);
            case 2 -> stat.setHardCount(stat.getHardCount() + 1);
            case 3 -> stat.setGoodCount(stat.getGoodCount() + 1);
            case 4 -> stat.setEasyCount(stat.getEasyCount() + 1);
            default -> {
            }
        }
        int total = stat.getAgainCount() + stat.getHardCount() + stat.getGoodCount() + stat.getEasyCount();
        int passed = stat.getHardCount() + stat.getGoodCount() + stat.getEasyCount();
        stat.setRetention(total == 0 ? 0.0 : (double) passed / total);
        stat.setStudyMs(stat.getStudyMs() + durationMs);
        if (stat.getId() == null) {
            dailyStatMapper.insert(stat);
        } else {
            dailyStatMapper.updateById(stat);
        }
    }
}
