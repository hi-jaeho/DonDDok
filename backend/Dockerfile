# syntax=docker/dockerfile:1

FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app

COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle

RUN sed -i 's/\r$//' ./gradlew && chmod +x ./gradlew && ./gradlew --no-daemon dependencies

COPY src ./src
RUN ./gradlew --no-daemon bootJar

# *-plain.jar를 제외한 실행 JAR 1개만 선택해 와일드카드 다중 매칭을 방지합니다.
RUN set -eux; \
    matched=""; \
    count=0; \
    for f in build/libs/*.jar; do \
      [ -f "$f" ] || continue; \
      case "$f" in *-plain.jar) continue ;; esac; \
      matched="$f"; \
      count=$((count + 1)); \
    done; \
    if [ "$count" -ne 1 ]; then \
      echo "Expected exactly 1 executable JAR in build/libs, found $count" >&2; \
      ls -la build/libs >&2; \
      exit 1; \
    fi; \
    cp "$matched" /app/app.jar

FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

RUN addgroup -S app && adduser -S app -G app

COPY --from=builder --chown=app:app /app/app.jar ./app.jar

USER app

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
