package com.donddok.reports.service;

import org.junit.jupiter.api.Test;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class S3AudioStorageServiceTest {

    @Test
    void disabledWhenRegionOrBucketMissing() {
        S3AudioStorageService service = new S3AudioStorageService("", "", 60);

        assertThat(service.isEnabled()).isFalse();
        assertThat(service.generatePresignedUrl("/audio/market-2026-12-20.mp3"))
                .isEqualTo("/audio/market-2026-12-20.mp3");
        assertThatThrownBy(() -> service.uploadMp3("audio/report-1.mp3", new byte[]{1, 2, 3}))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void enabledAndGeneratesPresignedUrlForS3Key() {
        S3AudioStorageService service = new S3AudioStorageService(
                "ap-northeast-2",
                "donddok-test-audio",
                15,
                StaticCredentialsProvider.create(AwsBasicCredentials.create("test-access-key", "test-secret-key"))
        );
        try {
            assertThat(service.isEnabled()).isTrue();
            assertThat(service.generatePresignedUrl("/audio/local.mp3"))
                    .isEqualTo("/audio/local.mp3");

            String presigned = service.generatePresignedUrl("audio/report-42.mp3");
            assertThat(presigned).startsWith("https://donddok-test-audio.s3.ap-northeast-2.amazonaws.com/audio/report-42.mp3");
            assertThat(presigned).contains("X-Amz-Signature=");
        } finally {
            service.close();
        }
    }
}
