package com.donddok.reports.service;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;

/**
 * 리포트 오디오 MP3 파일의 비공개 S3 업로드 및 Presigned GET URL 발급을 담당합니다.
 * AWS_REGION / S3_AUDIO_BUCKET이 미설정된 로컬 환경에서는 비활성화됩니다.
 */
@Service
public class S3AudioStorageService {

    private static final Logger log = LoggerFactory.getLogger(S3AudioStorageService.class);

    private final String bucket;
    private final Duration presignExpiration;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Autowired
    public S3AudioStorageService(
            @Value("${donddok.tts.s3.region:}") String region,
            @Value("${donddok.tts.s3.bucket:}") String bucket,
            @Value("${donddok.tts.s3.presign-expiration-minutes:60}") long presignExpirationMinutes
    ) {
        this(region, bucket, presignExpirationMinutes, DefaultCredentialsProvider.create());
    }

    S3AudioStorageService(
            String region,
            String bucket,
            long presignExpirationMinutes,
            AwsCredentialsProvider credentialsProvider
    ) {
        this.bucket = bucket != null ? bucket.trim() : "";
        String trimmedRegion = region != null ? region.trim() : "";
        long minutes = presignExpirationMinutes > 0 ? presignExpirationMinutes : 60L;
        this.presignExpiration = Duration.ofMinutes(minutes);

        if (!this.bucket.isEmpty() && !trimmedRegion.isEmpty()) {
            Region awsRegion = Region.of(trimmedRegion);
            this.s3Client = S3Client.builder()
                    .region(awsRegion)
                    .credentialsProvider(credentialsProvider)
                    .build();
            this.s3Presigner = S3Presigner.builder()
                    .region(awsRegion)
                    .credentialsProvider(credentialsProvider)
                    .build();
            log.info("S3 오디오 스토리지 활성화: region={}, bucket={}", trimmedRegion, this.bucket);
        } else {
            this.s3Client = null;
            this.s3Presigner = null;
            log.info("S3 오디오 스토리지 비활성화(AWS_REGION 또는 S3_AUDIO_BUCKET 미설정) -> 로컬 저장 fallback 사용");
        }
    }

    public boolean isEnabled() {
        return s3Client != null && s3Presigner != null;
    }

    public String uploadMp3(String key, byte[] audioBytes) {
        if (!isEnabled()) {
            throw new IllegalStateException("S3 오디오 스토리지가 활성화되어 있지 않습니다.");
        }
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType("audio/mpeg")
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(audioBytes));
        return key;
    }

    public String generatePresignedUrl(String storedKeyOrUrl) {
        if (!isEnabled() || storedKeyOrUrl == null || storedKeyOrUrl.isBlank()) {
            return storedKeyOrUrl;
        }
        String key = normalizeKey(storedKeyOrUrl);
        if (key == null) {
            return storedKeyOrUrl;
        }
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(presignExpiration)
                .getObjectRequest(getObjectRequest)
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    /**
     * S3 key("audio/report-1.mp3" 또는 "s3://bucket/audio/report-1.mp3")이면 key를 추출하고,
     * 로컬 경로("/audio/...")나 외부 HTTP URL이면 null을 반환합니다.
     */
    private String normalizeKey(String storedValue) {
        String trimmed = storedValue.trim();
        if (trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return null;
        }
        if (trimmed.startsWith("s3://")) {
            int firstSlash = trimmed.indexOf('/', 5);
            if (firstSlash < 0 || firstSlash + 1 >= trimmed.length()) {
                return null;
            }
            return trimmed.substring(firstSlash + 1);
        }
        return trimmed;
    }

    @PreDestroy
    public void close() {
        if (s3Presigner != null) {
            s3Presigner.close();
        }
        if (s3Client != null) {
            s3Client.close();
        }
    }
}
