package com.donddok.common;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
        boolean success,
        T data,
        ApiError error,
        String timestamp
) {
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final DateTimeFormatter ISO_KST = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ssXXX");

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null, nowKst());
    }

    public static <T> ApiResponse<T> fail(String code, String message, List<ApiError.FieldErrorDetail> details) {
        return new ApiResponse<>(false, null, new ApiError(code, message, details), nowKst());
    }

    private static String nowKst() {
        return OffsetDateTime.now(KST).format(ISO_KST);
    }
}
