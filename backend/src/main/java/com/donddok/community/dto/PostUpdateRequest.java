package com.donddok.community.dto;

import com.donddok.community.domain.PostCategory;
import java.util.List;

public record PostUpdateRequest(
        String title,
        String content,
        PostCategory category,
        PortfolioSnapshot.Scope portfolioScope,
        List<Long> stockTagIds
) {
}
