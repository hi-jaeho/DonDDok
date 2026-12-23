package com.donddok.reports.batch.external;

import com.donddok.reports.batch.ReportBatchContracts.AudioSynthesisResult;
import com.donddok.reports.batch.ReportBatchContracts.GeneratedMarketReport;
import com.donddok.reports.batch.ReportBatchContracts.GeneratedPortfolioReport;
import com.donddok.reports.batch.ReportBatchContracts.ReportAudioGenerator;
import com.donddok.reports.service.S3AudioStorageService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Base64;
import java.util.Map;

/**
 * Google Cloud Text-to-Speech REST API를 사용해 시황 브리핑 MP3 오디오를 생성합니다.
 */
@Component
public class GoogleTtsAudioGenerator implements ReportAudioGenerator {

    private static final Logger log = LoggerFactory.getLogger(GoogleTtsAudioGenerator.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String voiceName;
    private final Path outputDir;
    private final S3AudioStorageService s3AudioStorageService;

    public GoogleTtsAudioGenerator(
            ObjectMapper objectMapper,
            @Value("${donddok.tts.google.api-key:}") String apiKey,
            @Value("${donddok.tts.google.voice-name:ko-KR-Neural2-C}") String voiceName,
            @Value("${donddok.tts.output-dir:audio}") String outputDir
    ) {
        this(objectMapper, apiKey, voiceName, outputDir, null);
    }

    @Autowired
    public GoogleTtsAudioGenerator(
            ObjectMapper objectMapper,
            @Value("${donddok.tts.google.api-key:}") String apiKey,
            @Value("${donddok.tts.google.voice-name:ko-KR-Neural2-C}") String voiceName,
            @Value("${donddok.tts.output-dir:audio}") String outputDir,
            S3AudioStorageService s3AudioStorageService
    ) {
        this.restClient = RestClient.create();
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.voiceName = voiceName;
        this.outputDir = Path.of(outputDir);
        this.s3AudioStorageService = s3AudioStorageService;
    }

    @Override
    public AudioSynthesisResult synthesizeMarketBriefing(LocalDate reportDate, GeneratedMarketReport marketReport) {
        return synthesizeMarketBriefing(reportDate, null, marketReport);
    }

    @Override
    public AudioSynthesisResult synthesizeMarketBriefing(
            LocalDate reportDate,
            Long marketReportId,
            GeneratedMarketReport marketReport
    ) {
        String script = buildSpeechScript(reportDate, marketReport);
        String fileName = "market-" + reportDate + ".mp3";
        String s3Key = (marketReportId != null && marketReportId > 0)
                ? "audio/report-" + marketReportId + ".mp3"
                : "audio/" + fileName;
        String audioTitle = String.format("%d년 %d월 %d일 시황 오디오 브리핑",
                reportDate.getYear(), reportDate.getMonthValue(), reportDate.getDayOfMonth());
        return synthesizeAndStore(reportDate, script, fileName, s3Key, audioTitle);
    }

    @Override
    public AudioSynthesisResult synthesizePortfolioBriefing(
            LocalDate reportDate,
            Long portfolioId,
            GeneratedPortfolioReport portfolioReport
    ) {
        return synthesizePortfolioBriefing(reportDate, null, portfolioId, portfolioReport);
    }

    @Override
    public AudioSynthesisResult synthesizePortfolioBriefing(
            LocalDate reportDate,
            Long portfolioReportId,
            Long portfolioId,
            GeneratedPortfolioReport portfolioReport
    ) {
        String script = buildPortfolioSpeechScript(reportDate, portfolioReport);
        String fileName = "portfolio-" + portfolioId + "-" + reportDate + ".mp3";
        String s3Key = (portfolioReportId != null && portfolioReportId > 0)
                ? "audio/report-portfolio-" + portfolioReportId + ".mp3"
                : "audio/" + fileName;
        String audioTitle = String.format("%d년 %d월 %d일 내 포트폴리오 맞춤 브리핑",
                reportDate.getYear(), reportDate.getMonthValue(), reportDate.getDayOfMonth());
        return synthesizeAndStore(reportDate, script, fileName, s3Key, audioTitle);
    }

    /* TTS가 영문 약어를 자연스럽게 읽도록 발음을 치환한다. */
    static String normalizeSpeechText(String text) {
        if (text == null) {
            return "";
        }
        return text.replaceAll("(?i)s[ ]*&[ ]*p[ ]*500", "에스앤피오백")
                .replaceAll("(?i)s[ ]*&[ ]*p", "에스앤피");
    }

    private AudioSynthesisResult synthesizeAndStore(
            LocalDate reportDate,
            String script,
            String localFileName,
            String s3Key,
            String audioTitle
    ) {
        if (apiKey.isBlank()) {
            log.info("donddok.tts.google.api-key가 미설정되어 오디오 합성을 건너뜁니다.");
            return null;
        }
        String normalizedScript = normalizeSpeechText(script);
        try {
            Map<String, Object> body = Map.of(
                    "input", Map.of("text", normalizedScript),
                    "voice", Map.of("languageCode", "ko-KR", "name", voiceName),
                    "audioConfig", Map.of("audioEncoding", "MP3", "speakingRate", 1.0)
            );

            String response = restClient.post()
                    .uri("https://texttospeech.googleapis.com/v1/text:synthesize?key=" + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            String base64Audio = root.path("audioContent").asText("");
            if (base64Audio.isBlank()) {
                return null;
            }

            byte[] audioBytes = Base64.getDecoder().decode(base64Audio);
            String storedAudioLocation;
            if (s3AudioStorageService != null && s3AudioStorageService.isEnabled()) {
                storedAudioLocation = s3AudioStorageService.uploadMp3(s3Key, audioBytes);
            } else {
                Files.createDirectories(outputDir);
                Files.write(outputDir.resolve(localFileName), audioBytes);
                storedAudioLocation = "/audio/" + localFileName;
            }

            int fallbackSec = Math.max(15, script.length() / 5);
            int actualDurationSec = computeMp3DurationSec(audioBytes, fallbackSec);
            return new AudioSynthesisResult(audioTitle, storedAudioLocation, actualDurationSec);
        } catch (Exception ex) {
            log.warn("Google TTS 오디오 생성 실패(date={}, file={}): {}", reportDate, localFileName, ex.getMessage());
            return null;
        }
    }

    private String buildSpeechScript(LocalDate reportDate, GeneratedMarketReport report) {
        return reportDate.getMonthValue() + "월 " + reportDate.getDayOfMonth() + "일 돈똑 데일리 시황 브리핑입니다. "
                + report.title() + ". "
                + report.marketSummary().replace("\n", " ") + " "
                + report.marketTrendReport();
    }

    private String buildPortfolioSpeechScript(LocalDate reportDate, GeneratedPortfolioReport report) {
        StringBuilder sb = new StringBuilder();
        sb.append(reportDate.getMonthValue()).append("월 ").append(reportDate.getDayOfMonth())
                .append("일 내 포트폴리오 맞춤 브리핑입니다. ");
        if (report.title() != null && !report.title().isBlank()) {
            sb.append(report.title()).append(". ");
        }
        if (report.personalizedSummary() != null && !report.personalizedSummary().isBlank()) {
            sb.append(report.personalizedSummary()).append(" ");
        }
        if (report.impactAnalysis() != null && !report.impactAnalysis().isBlank()) {
            sb.append(report.impactAnalysis()).append(" ");
        }
        if (report.cautions() != null && !report.cautions().isBlank()) {
            sb.append("유의 사항입니다. ").append(report.cautions());
        }
        return sb.toString();
    }

    /**
     * MPEG Audio 프레임 헤더를 순회해 실제 MP3 재생 시간(초)을 계산합니다.
     */
    private int computeMp3DurationSec(byte[] data, int fallbackSec) {
        if (data == null || data.length < 4) {
            return fallbackSec;
        }
        int pos = 0;
        // Skip ID3v2 tag if present
        if (data.length >= 10 && data[0] == 'I' && data[1] == 'D' && data[2] == '3') {
            int tagSize = ((data[6] & 0x7F) << 21)
                    | ((data[7] & 0x7F) << 14)
                    | ((data[8] & 0x7F) << 7)
                    | (data[9] & 0x7F);
            pos = 10 + tagSize;
        }

        int[][] bitrates = {
                // MPEG 2 / 2.5 Layer III
                {0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0},
                // MPEG 1 Layer III
                {0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0}
        };
        int[][] sampleRates = {
                {11025, 12000, 8000, 0},  // MPEG 2.5 (ver=0)
                {0, 0, 0, 0},             // reserved (ver=1)
                {22050, 24000, 16000, 0}, // MPEG 2 (ver=2)
                {44100, 48000, 32000, 0}  // MPEG 1 (ver=3)
        };

        double totalSec = 0.0;
        int frames = 0;
        while (pos + 4 <= data.length) {
            int b0 = data[pos] & 0xFF;
            int b1 = data[pos + 1] & 0xFF;
            if (b0 != 0xFF || (b1 & 0xE0) != 0xE0) {
                pos++;
                continue;
            }
            int version = (b1 >> 3) & 0x03;
            int layer = (b1 >> 1) & 0x03;
            int b2 = data[pos + 2] & 0xFF;
            int bitrateIdx = (b2 >> 4) & 0x0F;
            int srIdx = (b2 >> 2) & 0x03;
            int padding = (b2 >> 1) & 0x01;

            if (version == 1 || layer != 1 || bitrateIdx == 0 || bitrateIdx == 15 || srIdx == 3) {
                pos++;
                continue;
            }
            int bitrate = bitrates[version == 3 ? 1 : 0][bitrateIdx] * 1000;
            int sampleRate = sampleRates[version][srIdx];
            if (bitrate <= 0 || sampleRate <= 0) {
                pos++;
                continue;
            }
            int samplesPerFrame = (version == 3) ? 1152 : 576;
            int frameSize = ((version == 3 ? 144 : 72) * bitrate) / sampleRate + padding;
            if (frameSize < 4 || pos + frameSize > data.length) {
                break;
            }
            totalSec += (double) samplesPerFrame / sampleRate;
            frames++;
            pos += frameSize;
        }
        return frames > 0 ? Math.max(1, (int) Math.round(totalSec)) : fallbackSec;
    }
}
