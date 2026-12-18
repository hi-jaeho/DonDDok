package com.donddok.reports.controller;

import org.springframework.stereotype.Component;

@Component
public class ReportUserResolver {

    private static final Long DEFAULT_USER_ID = 1L;

    public Long resolveUserId(Long headerUserId) {
        return headerUserId != null ? headerUserId : DEFAULT_USER_ID;
    }
}
