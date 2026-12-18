package com.donddok.users.service;

import com.donddok.users.domain.User;
import com.donddok.users.dto.LoginRequest;
import com.donddok.users.dto.SignupRequest;
import com.donddok.users.dto.UserResponse;
import com.donddok.users.repository.UserRepository;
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

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder =
            PasswordEncoderFactories.createDelegatingPasswordEncoder();

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean isEmailDuplicate(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("이메일을 입력해 주세요.");
        }
        return userRepository.existsByEmail(email.trim());
    }

    @Transactional
    public UserResponse signup(SignupRequest request) {
        String email = request.email() == null ? "" : request.email().trim();
        String nickname = request.nickname() == null ? "" : request.nickname().trim();
        String password = request.password() == null ? "" : request.password();

        if (email.isBlank() || !email.contains("@")) {
            throw new IllegalArgumentException("올바른 이메일 형식을 입력해 주세요.");
        }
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
        String email = request.email() == null ? "" : request.email().trim();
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
}