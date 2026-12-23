package com.memory.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.memory.entity.Card;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.time.LocalDateTime;
import java.util.List;

public interface CardMapper extends BaseMapper<Card> {

    /**
     * Returns at most {@code perDeck} new cards per deck in one query.
     * The previous implementation issued one query per deck and then
     * interleaved the result in Java.
     */
    @Select({
            "<script>",
            "SELECT * FROM (",
            "  SELECT c.*, ROW_NUMBER() OVER (PARTITION BY c.deck_id ORDER BY c.id) AS rn",
            "  FROM card c",
            "  WHERE c.user_id = 1 AND c.state = 0 AND c.suspended = 0",
            "  <if test='createdAfter != null'> AND c.created_at &gt;= #{createdAfter}</if>",
            "  <if test='createdBefore != null'> AND c.created_at &lt; #{createdBefore}</if>",
            "  <if test='deckIds != null'> AND c.deck_id IN",
            "    <foreach collection='deckIds' item='deckId' open='(' separator=',' close=')'>#{deckId}</foreach>",
            "  </if>",
            "  <if test='excludeDeckIds != null'> AND c.deck_id NOT IN",
            "    <foreach collection='excludeDeckIds' item='excludeDeckId' open='(' separator=',' close=')'>#{excludeDeckId}</foreach>",
            "  </if>",
            ") t WHERE t.rn &lt;= #{perDeck}",
            "ORDER BY t.deck_id, t.id",
            "</script>"
    })
    List<Card> selectNewCardsByDeck(@Param("createdAfter") LocalDateTime createdAfter,
                                    @Param("createdBefore") LocalDateTime createdBefore,
                                    @Param("deckIds") List<Long> deckIds,
                                    @Param("excludeDeckIds") List<Long> excludeDeckIds,
                                    @Param("perDeck") int perDeck);
}
