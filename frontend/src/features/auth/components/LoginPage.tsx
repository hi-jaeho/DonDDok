"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { useRouter } from "next/navigation";
import { loginRequest } from "../api";

function toKoreanLoginError(err: unknown): string {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  const msg = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase();

  if (
    msg.includes("delegatingpasswordencoder") ||
    msg.includes("password encoding prefix")
  ) {
    return "계정 비밀번호 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
  }

  if (
    msg.includes("bad credentials") ||
    msg.includes("invalid password")
  ) {
    return "비밀번호가 일치하지 않습니다.";
  }

  if (status === 404 || msg.includes("user not found") || msg.includes("not found")) {
    return "가입되지 않은 이메일입니다.";
  }

  if (status === 401 || status === 400) {
    return "이메일 또는 비밀번호가 일치하지 않습니다.";
  }

  return "로그인 중 오류가 발생했습니다.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateForm(): string | null {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return "이메일을 입력해 주세요.";
    }
    if (!trimmedEmail.includes("@")) {
      return "올바른 이메일 형식을 입력해 주세요.";
    }
    if (!password) {
      return "비밀번호를 입력해 주세요.";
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
      await loginRequest(email.trim(), password);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setErrorMessage(toKoreanLoginError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-label="로그인">
      <nav className="auth-tabs" aria-label="인증 화면 전환">
        <Link href="/login" aria-current="page">
          로그인
        </Link>
        <Link href="/signup">
          회원가입
        </Link>
      </nav>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="email">이메일</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            placeholder="name@example.com"
          />
        </div>

        <div className="auth-field">
          <label htmlFor="password">비밀번호</label>
          <div className="auth-password">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="비밀번호를 입력하세요"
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
          {isSubmitting ? "로그인 중..." : "로그인하기"}
        </button>
      </form>

      <p className="auth-footer">
        아직 계정이 없으신가요?
        <Link href="/signup">회원가입하기</Link>
      </p>
    </section>
  );
}