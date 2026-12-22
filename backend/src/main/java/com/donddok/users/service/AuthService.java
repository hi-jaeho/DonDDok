package com.donddok.users.service;

import com.donddok.users.domain.User;
import com.donddok.users.dto.LoginRequest;
import com.donddok.users.dto.SignupRequest;
import com.donddok.users.dto.UserResponse;
import com.donddok.users.repository.UserRepository;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AuthService {

    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z\\d]).{8,}$");

    private static final Pattern EMAIL_STRUCTURE_PATTERN =
            Pattern.compile("^[a-z0-9._%+-]+@([a-z0-9-]+(?:\\.[a-z0-9-]+)*)\\.([a-z]{2,}(?:\\.[a-z]{2,})?)$");

    private static final List<String> ALLOWED_EMAIL_TLDS = List.of(
            "com", "net", "org", "io", "dev", "me", "kr", "jp",
            "co.kr", "ne.kr", "or.kr", "ac.kr", "go.kr",
            "co.jp", "ne.jp", "or.jp"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder =
            PasswordEncoderFactories.createDelegatingPasswordEncoder();

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean isEmailDuplicate(String email) {
        String normalizedEmail = normalizeAndValidateEmail(email);
        return userRepository.existsByEmail(normalizedEmail);
    }

    @Transactional
    public UserResponse signup(SignupRequest request) {
        String email = normalizeAndValidateEmail(request.email());
        String nickname = request.nickname() == null ? "" : request.nickname().trim();
        String password = request.password() == null ? "" : request.password();

        if (nickname.length() < 2 || nickname.length() > 12) {
            throw new IllegalArgumentException("닉네임은 2~12자로 입력해 주세요.");
        }
        if (!PASSWORD_PATTERN.matcher(password).matches()) {
            throw new IllegalArgumentException("비밀번호는 8자 이상 영문, 숫자, 특수문자를 조합해 주세요.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new IllegalStateException("이미 사용 중인 이메일입니다.");
        }
        if (userRepository.existsByNickname(nickname)) {
            throw new IllegalStateException("이미 사용 중인 닉네임입니다.");
        }

        User saved = userRepository.save(
                new User(email, passwordEncoder.encode(password), nickname)
        );
        return UserResponse.from(saved);
    }

    public UserResponse login(LoginRequest request) {
        String email = request.email() == null ? "" : request.email().trim().toLowerCase();
        String password = request.password() == null ? "" : request.password();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("이메일 또는 비밀번호가 일치하지 않습니다."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("이메일 또는 비밀번호가 일치하지 않습니다.");
        }

        return UserResponse.from(user);
    }

    public UserResponse getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));
        return UserResponse.from(user);
    }

    private String normalizeAndValidateEmail(String rawEmail) {
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new IllegalArgumentException("이메일을 입력해 주세요.");
        }
        String email = rawEmail.trim().toLowerCase();
        if (email.contains("..")
                || email.startsWith(".")
                || email.endsWith(".")
                || email.contains("@.")
                || email.contains(".@")) {
            throw new IllegalArgumentException("올바른 이메일 형식을 입력해 주세요.");
        }

        Matcher matcher = EMAIL_STRUCTURE_PATTERN.matcher(email);
        if (!matcher.matches()) {
            throw new IllegalArgumentException("올바른 이메일 형식을 입력해 주세요.");
        }

        String host = matcher.group(1);
        String tld = matcher.group(2);
        boolean allowed = ALLOWED_EMAIL_TLDS.stream()
                .anyMatch(item -> tld.equals(item) || host.endsWith("." + item));

        if (!allowed) {
            throw new IllegalArgumentException("지원하지 않는 이메일 도메인 형식입니다.");
        }
        return email;
    }
}