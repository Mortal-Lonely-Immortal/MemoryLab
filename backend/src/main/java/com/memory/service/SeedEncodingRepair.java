package com.memory.service;

import com.memory.entity.Deck;
import com.memory.entity.LearningMethod;
import com.memory.entity.SysUser;
import com.memory.mapper.DeckMapper;
import com.memory.mapper.LearningMethodMapper;
import com.memory.mapper.SysUserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;

/**
 * Repairs UTF-8 seed text that older SQLite installs decoded with the Windows
 * platform charset (GBK/CP936 and similar).
 *
 * <p>Spring's SQL init read {@code db/sqlite/schema.sql} without an explicit
 * charset, so on a Chinese Windows machine a fresh database stored mojibake for
 * the built-in learning methods and the default deck/nickname. Fresh installs
 * are now read with {@code spring.sql.init.encoding: UTF-8}; this runner fixes
 * databases created before that fix without dropping user data.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SeedEncodingRepair implements ApplicationRunner {

    private final LearningMethodMapper methodMapper;
    private final DeckMapper deckMapper;
    private final SysUserMapper userMapper;

    private static final Object[][] BUILTIN_METHODS = {
            {1L, "主动回忆（检索练习）", "retrieval", "合上资料先回想，再核对答案", "HIGH", "Roediger & Karpicke 2006; Dunlosky 2013"},
            {2L, "间隔重复", "spacing", "把复习分散到多天，按遗忘概率排期", "HIGH", "Cepeda 2006; FSRS"},
            {3L, "交错练习", "interleaving", "不同题型/章节混合练，强迫先判断类型", "MEDIUM", "Rohrer & Taylor 2007"},
            {4L, "精细化复述（问为什么）", "elaboration", "对结论追问为什么/什么情况下不成立", "MEDIUM", "Dunlosky 2013"},
            {5L, "自我解释", "elaboration", "用自己的话解释每一步推导，而不是背结论", "MEDIUM", "Dunlosky 2013"},
            {6L, "费曼技巧", "elaboration", "假装讲给外行听，卡住的地方就是没懂", "MEDIUM", "自我解释的变体"},
            {7L, "闪卡自测", "retrieval", "问题→先答→翻面核对，适合碎片时间", "HIGH", "测试效应"},
            {8L, "思维导图", "note-taking", "画结构图梳理关系", "LOW", "Dunlosky 2013 评估为低效用"},
            {9L, "划线/重读", "note-taking", "熟悉感强但提取弱，容易产生“会了”的错觉", "LOW", "Dunlosky 2013 评估为低效用"}
    };

    @Override
    public void run(ApplicationArguments args) {
        try {
            int methods = repairBuiltinMethods();
            boolean nickname = repairDefaultNickname();
            boolean deck = repairDefaultDeck();
            if (methods > 0 || nickname || deck) {
                log.info("seed encoding repair: methods={}, nickname={}, deck={}", methods, nickname, deck);
            }
        } catch (Exception e) {
            log.warn("seed encoding repair skipped: {}", e.getMessage());
        }
    }

    private int repairBuiltinMethods() {
        int changed = 0;
        for (Object[] row : BUILTIN_METHODS) {
            LearningMethod m = methodMapper.selectById((Long) row[0]);
            if (m == null || m.getBuiltin() == null || m.getBuiltin() != 1) {
                continue;
            }
            if (row[1].equals(m.getName()) && row[2].equals(m.getCategory())
                    && row[3].equals(m.getDescription()) && row[4].equals(m.getEvidenceLevel())
                    && row[5].equals(m.getSource())) {
                continue;
            }
            m.setName((String) row[1]);
            m.setCategory((String) row[2]);
            m.setDescription((String) row[3]);
            m.setEvidenceLevel((String) row[4]);
            m.setSource((String) row[5]);
            methodMapper.updateById(m);
            changed++;
        }
        return changed;
    }

    private boolean repairDefaultNickname() {
        SysUser user = userMapper.selectById(1L);
        if (user == null || !isCorruptSeed(user.getNickname(), "我")) {
            return false;
        }
        user.setNickname("我");
        userMapper.updateById(user);
        return true;
    }

    private boolean repairDefaultDeck() {
        Deck deck = deckMapper.selectById(1L);
        if (deck == null) {
            return false;
        }
        boolean changed = false;
        if (isCorruptSeed(deck.getName(), "操作系统原理")) {
            deck.setName("操作系统原理");
            changed = true;
        }
        if (isCorruptSeed(deck.getDescription(), "导入课件与记忆卡")) {
            deck.setDescription("导入课件与记忆卡");
            changed = true;
        }
        if (changed) {
            deckMapper.updateById(deck);
        }
        return changed;
    }

    /** GBK-decoded UTF-8 usually leaves replacement characters (U+FFFD) or private-use code points. */
    private static boolean looksMojibake(String value) {
        if (value == null || value.isEmpty()) {
            return false;
        }
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c == '\uFFFD' || (c >= '\uE000' && c <= '\uF8FF')) {
                return true;
            }
        }
        return false;
    }

    /**
     * True when a default string looks like UTF-8 bytes that were decoded with
     * the legacy Windows code page (GBK on Chinese Windows, CP1252 on English
     * Windows). Boot-time JVM encoding is already UTF-8, so compare against
     * explicitly generated mojibake instead of relying on the current default.
     */
    private static boolean isCorruptSeed(String value, String canonical) {
        if (looksMojibake(value)) {
            return true;
        }
        for (String charsetName : new String[]{"GBK", "windows-1252"}) {
            try {
                if (!Charset.isSupported(charsetName)) {
                    continue;
                }
                String mangled = new String(canonical.getBytes(StandardCharsets.UTF_8), Charset.forName(charsetName));
                if (mangled.equals(value)) {
                    return true;
                }
            } catch (Exception ignored) {
                // Try the next code page.
            }
        }
        return false;
    }
}
