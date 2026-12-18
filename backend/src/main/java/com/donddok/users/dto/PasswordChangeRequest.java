package com.donddok.users.dto;

public record PasswordChangeRequest(
        String currentPassword,
        String newPassword,
        String newPasswordConfirm
) {
}