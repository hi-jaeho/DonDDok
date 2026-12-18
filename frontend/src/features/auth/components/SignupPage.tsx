"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { useRouter } from "next/navigation";
import { checkEmailDuplicateRequest, signupRequest } from "../api";

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailCheckMessage, setEmailCheckMessage] = useState<string | null>(null);
  const [isEmailAvailable, setIsEmailAvailable] = useState<boolean | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleEmailChange(value: string) {
    setEmail(value);
    setIsEmailAvailable(null);
    setEmailCheckMessage(null);
    setErrorMessage(null);
  }

  async function handleCheckEmail() {
    const trimmedEmail = email.trim();
    setErrorMessage(null);
    setEmailCheckMessage(null);
    setIsEmailAvailable(null);

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setIsEmailAvailable(false);
      setEmailCheckMessage("올바른 이메일 형식을 입력해 주세요.");
      return;
    }

    setIsCheckingEmail(true);
    try {
      const isDuplicate = await checkEmailDuplicateRequest(trimmedEmail);
      if (isDuplicate) {
        setIsEmailAvailable(false);
        setEmailCheckMessage("이미 사용 중인 이메일입니다.");
      } else {
        setIsEmailAvailable(true);
        setEmailCheckMessage("사용 가능한 이메일입니다.");
      }
    } catch (err) {
      setIsEmailAvailable(false);
      setEmailCheckMessage(
        err instanceof Error ? err.message : "이메일 중복 확인에 실패했습니다."
      );
    } finally {
      setIsCheckingEmail(false);
    }
  }

  function validateForm(): string | null {
    const trimmedEmail = email.trim();
    const trimmedNickname = nickname.trim();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      return "올바른 이메일 형식을 입력해 주세요.";
    }
    if (isEmailAvailable !== true) {
      return "이메일 중복 확인을 완료해 주세요.";
    }
    if (!PASSWORD_PATTERN.test(password)) {
      return "비밀번호는 8자 이상 영문, 숫자, 특수문자를 조합해 주세요.";
    }
    if (trimmedNickname.length < 2 || trimmedNickname.length > 12) {
      return "닉네임은 2~12자로 입력해 주세요.";
    }
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await signupRequest({
        email: email.trim(),
        password,
        nickname: nickname.trim(),
      });
      router.push("/login");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "회원가입 중 오류가 발생했습니다."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-label="회원가입">
      <nav className="auth-tabs" aria-label="인증 화면 전환">
        <Link href="/login">
          로그인
        </Link>
        <Link href="/signup" aria-current="page">
          회원가입
        </Link>
      </nav>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="email">이메일</label>
          <div className="auth-email-row">
            <input
              id="email"
              type="email"
              value={email}
              disabled={isCheckingEmail}
              onChange={(e) => handleEmailChange(e.target.value)}
              autoComplete="email"
              placeholder="name@example.com"
            />
            <button
              type="button"
              className="auth-secondary"
              onClick={handleCheckEmail}
              disabled={isCheckingEmail}
            >
              {isCheckingEmail ? "확인 중..." : "중복 확인"}
            </button>
          </div>
          {emailCheckMessage && (
            <p role={isEmailAvailable ? "status" : "alert"}>
              {emailCheckMessage}
            </p>
          )}
        </div>

        <div className="auth-field">
          <label htmlFor="nickname">닉네임</label>
          <input
            id="nickname"
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            autoComplete="nickname"
            placeholder="커뮤니티에서 사용할 닉네임 (2~12자)"
          />
        </div>

        <div className="auth-field">
          <label htmlFor="password">비밀번호</label>
          <div className="auth-password">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="8자 이상 영문, 숫자, 특수문자 조합"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              <LayoutIcon name={showPassword ? "visibility_off" : "visibility"} />
            </button>
          </div>
        </div>

        {errorMessage && <p role="alert">{errorMessage}</p>}

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "가입 중..." : "회원가입 완료하기"}
        </button>
      </form>

      <p className="auth-footer">
        이미 계정이 있으신가요?
        <Link href="/login">로그인하기</Link>
      </p>
    </section>
  );
}
