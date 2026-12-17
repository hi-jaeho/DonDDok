package com.donddok.users.service;

import com.donddok.users.domain.User;
import com.donddok.users.domain.UserSetting;
import com.donddok.users.dto.PasswordChangeRequest;
import com.donddok.users.dto.UserResponse;
import com.donddok.users.dto.UserSettingResponse;
import com.donddok.users.dto.UserSettingUpdateRequest;
import com.donddok.users.repository.UserRepository;
import com.donddok.users.repository.UserSettingRepository;
import java.util.regex.Pattern;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserService {

    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z\\d]).{8,}$");

    private final UserRepository userRepository;
    private final UserSettingRepository userSettingRepository;
    private final PasswordEncoder passwordEncoder =
            PasswordEncoderFactories.createDelegatingPasswordEncoder();

    public UserService(
            UserRepository userRepository,
            UserSettingRepository userSettingRepository
    ) {
        this.userRepository = userRepository;
        this.userSettingRepository = userSettingRepository;
    }

    public UserResponse getBasicInfo(Long userId) {
        return userRepository.findById(userId)
                .map(UserResponse::from)
                .orElseThrow(() -> new IllegalArgumentException("회원 정보를 찾을 수 없습니다."));
    }

    @Transactional
    public void changePassword(Long userId, PasswordChangeRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원 정보를 찾을 수 없습니다."));

        String currentPassword = request.currentPassword() == null ? "" : request.currentPassword();
        String newPassword = request.newPassword() == null ? "" : request.newPassword();
        String newPasswordConfirm = request.newPasswordConfirm() == null ? "" : request.newPasswordConfirm();

        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("현재 비밀번호가 일치하지 않습니다.");
        }

        if (!PASSWORD_PATTERN.matcher(newPassword).matches()) {
            throw new IllegalArgumentException("새 비밀번호는 8자 이상이며 영문, 숫자, 특수문자를 모두 포함해야 합니다.");
        }

        if (!newPassword.equals(newPasswordConfirm)) {
            throw new IllegalArgumentException("새 비밀번호와 새 비밀번호 확인이 일치하지 않습니다.");
        }

        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("새 비밀번호는 현재 비밀번호와 달라야 합니다.");
        }

        user.updatePasswordHash(passwordEncoder.encode(newPassword));
    }

    @Transactional
    public UserSettingResponse getUserSettings(Long userId) {
        UserSetting setting = getOrCreateSetting(userId);
        return UserSettingResponse.from(setting);
    }

    @Transactional
    public UserSettingResponse updateUserSettings(Long userId, UserSettingUpdateRequest request) {
        UserSetting setting = getOrCreateSetting(userId);
        setting.updateSettings(
                request.pushEnabled(),
                request.communityAlertEnabled(),
                request.portfolioAlertEnabled(),
                request.soundEnabled()
        );
        return UserSettingResponse.from(setting);
    }

    private UserSetting getOrCreateSetting(Long userId) {
        return userSettingRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new IllegalArgumentException("회원 정보를 찾을 수 없습니다."));
                    return userSettingRepository.save(new UserSetting(user));
                });
    }
}