"use client";

import type { AudioSpeed, ReportAudioTrack } from "../types";
import { formatAudioTime } from "../hooks/useReportAudioPlayer";

const SPEED_OPTIONS: AudioSpeed[] = [1.0, 1.2, 1.5];

export interface AudioPlayerControls {
  activeTrackType: "MARKET" | "PORTFOLIO";
  activeTrack: ReportAudioTrack;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: AudioSpeed;
  autoPlayNext: boolean;
  setAutoPlayNext: (next: boolean) => void;
  togglePlay: () => void;
  seek: (timeSec: number) => void;
  skip: (deltaSec: number) => void;
  changeSpeed: (speed: AudioSpeed) => void;
  selectTrack: (trackType: "MARKET" | "PORTFOLIO", autoStart?: boolean) => void;
}

interface ReportAudioPlayerProps {
  player: AudioPlayerControls;
  marketAudio: ReportAudioTrack;
  portfolioAudio: ReportAudioTrack | null;
  hasPortfolio: boolean;
}

function PlayIcon() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.14v14l11-7-11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
    </svg>
  );
}

export function ReportAudioPlayer({
  player,
  marketAudio,
  portfolioAudio,
  hasPortfolio,
}: ReportAudioPlayerProps) {
  const {
    activeTrackType,
    activeTrack,
    isPlaying,
    currentTime,
    duration,
    speed,
    autoPlayNext,
    setAutoPlayNext,
    togglePlay,
    seek,
    skip,
    changeSpeed,
    selectTrack,
  } = player;

  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <section
      aria-label="오디오 리포트 플레이어"
      className="bg-surface border border-border rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
    >
      {/* Top Row: Play/Pause, Track Info, Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "오디오 일시정지" : "오디오 재생"}
            className="w-12 h-12 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shrink-0 transition-colors shadow-sm"
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary-tint text-primary">
                {isPlaying ? "재생 중" : "대기 중"} ·{" "}
                {activeTrackType === "MARKET"
                  ? "1/2 시황 오디오 (전체 공통)"
                  : "2/2 맞춤 오디오 (개인화)"}
              </span>
              <span className="text-xs text-ink-secondary tabular-nums">
                {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
              </span>
            </div>
            <h2 className="text-base font-semibold text-ink truncate">
              {activeTrack.title}
            </h2>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              hasPortfolio
                ? "bg-primary-tint border-primary/40 text-primary cursor-pointer"
                : "bg-surface-subtle border-border text-ink-muted cursor-not-allowed"
            }`}
          >
            <input
              type="checkbox"
              checked={hasPortfolio ? autoPlayNext : false}
              disabled={!hasPortfolio}
              onChange={(e) => setAutoPlayNext(e.target.checked)}
              className="rounded border-border text-primary focus:ring-primary"
            />
            <span>
              {hasPortfolio
                ? "종료 후 맞춤 오디오 자동 재생"
                : "종료 후 맞춤 오디오 자동 재생 (미등록)"}
            </span>
          </label>

          <button
            type="button"
            onClick={() => skip(-10)}
            aria-label="10초 뒤로"
            title="10초 뒤로"
            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg bg-surface-subtle hover:bg-primary-tint border border-border text-ink-secondary hover:text-primary text-xs font-medium transition-colors"
          >
            <span>↺ 10초</span>
          </button>
          <button
            type="button"
            onClick={() => skip(10)}
            aria-label="10초 앞으로"
            title="10초 앞으로"
            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg bg-surface-subtle hover:bg-primary-tint border border-border text-ink-secondary hover:text-primary text-xs font-medium transition-colors"
          >
            <span>10초 ↻</span>
          </button>

          <div
            role="group"
            aria-label="재생 속도 선택"
            className="inline-flex items-center gap-1 bg-surface-subtle p-1 rounded-lg border border-border"
          >
            {SPEED_OPTIONS.map((opt) => {
              const active = speed === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => changeSpeed(opt)}
                  className={`px-2 py-1 rounded text-xs tabular-nums transition-colors ${
                    active
                      ? "bg-surface text-primary border border-border font-semibold shadow-sm"
                      : "text-ink-secondary hover:text-ink font-medium"
                  }`}
                >
                  {opt.toFixed(1)}x
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrubber Bar */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-ink-secondary tabular-nums w-10">
          {formatAudioTime(currentTime)}
        </span>
        <div className="relative flex-1 flex items-center">
          <input
            type="range"
            aria-label="오디오 재생 위치"
            min={0}
            max={duration || 1}
            step={0.5}
            value={currentTime}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-surface-subtle border border-border accent-primary"
            style={{
              background: `linear-gradient(to right, #3157D5 ${progressPercent}%, #F8FAFD ${progressPercent}%)`,
            }}
          />
        </div>
        <span className="text-xs text-ink-secondary tabular-nums w-10 text-right">
          {formatAudioTime(duration)}
        </span>
      </div>

      {/* 2-Track Queue */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border">
        <button
          type="button"
          onClick={() => selectTrack("MARKET", true)}
          className={`p-3 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
            activeTrackType === "MARKET"
              ? "bg-primary-tint border-primary"
              : "bg-surface-subtle border-border hover:border-primary/50"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                activeTrackType === "MARKET" ? "bg-primary" : "bg-ink-muted"
              }`}
            />
            <div className="flex flex-col min-w-0">
              <span
                className={`text-sm font-semibold truncate ${
                  activeTrackType === "MARKET" ? "text-primary" : "text-ink"
                }`}
              >
                {marketAudio.subtitle}
              </span>
              <span className="text-xs text-ink-secondary">
                {activeTrackType === "MARKET"
                  ? isPlaying
                    ? "현재 재생 중"
                    : "선택된 트랙"
                  : "클릭하여 재생"}
              </span>
            </div>
          </div>
          <span
            className={`text-xs tabular-nums shrink-0 ${
              activeTrackType === "MARKET"
                ? "text-primary font-semibold"
                : "text-ink-secondary"
            }`}
          >
            {formatAudioTime(marketAudio.durationSec)}
          </span>
        </button>

        {hasPortfolio && portfolioAudio ? (
          <button
            type="button"
            onClick={() => selectTrack("PORTFOLIO", true)}
            className={`p-3 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
              activeTrackType === "PORTFOLIO"
                ? "bg-primary-tint border-primary"
                : "bg-surface-subtle border-border hover:border-primary/50"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  activeTrackType === "PORTFOLIO" ? "bg-primary" : "bg-ink-muted"
                }`}
              />
              <div className="flex flex-col min-w-0">
                <span
                  className={`text-sm font-semibold truncate ${
                    activeTrackType === "PORTFOLIO" ? "text-primary" : "text-ink"
                  }`}
                >
                  {portfolioAudio.subtitle}
                </span>
                <span className="text-xs text-ink-secondary">
                  {activeTrackType === "PORTFOLIO"
                    ? isPlaying
                      ? "현재 재생 중"
                      : "선택된 트랙"
                    : autoPlayNext
                      ? "시황 종료 후 자동 재생 대기"
                      : "클릭하여 재생"}
                </span>
              </div>
            </div>
            <span
              className={`text-xs tabular-nums shrink-0 ${
                activeTrackType === "PORTFOLIO"
                  ? "text-primary font-semibold"
                  : "text-ink-secondary"
              }`}
            >
              {formatAudioTime(portfolioAudio.durationSec)}
            </span>
          </button>
        ) : (
          <div className="p-3 rounded-lg bg-surface-subtle border border-dashed border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <svg
                className="w-4 h-4 text-ink-muted shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-ink-secondary truncate">
                  2. 내 포트폴리오 맞춤 오디오 (개인화)
                </span>
                <span className="text-xs text-ink-muted">
                  {hasPortfolio ? "생성된 오디오가 없습니다" : "포트폴리오 등록 시 자동 생성됩니다"}
                </span>
              </div>
            </div>
            <span className="text-xs text-ink-muted tabular-nums shrink-0">--:--</span>
          </div>
        )}
      </div>
    </section>
  );
}

interface CompactAudioBarProps {
  player: AudioPlayerControls;
  expectedTrack: "MARKET" | "PORTFOLIO";
  badgeText?: string;
}

export function CompactAudioBar({
  player,
  expectedTrack,
  badgeText,
}: CompactAudioBarProps) {
  const {
    activeTrackType,
    activeTrack,
    isPlaying,
    currentTime,
    duration,
    speed,
    togglePlay,
    seek,
    skip,
    changeSpeed,
    selectTrack,
  } = player;

  const isTargetActive = activeTrackType === expectedTrack;
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <section
      aria-label="연동 오디오 플레이어"
      className="bg-surface border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm"
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (!isTargetActive) {
              selectTrack(expectedTrack, true);
            } else {
              togglePlay();
            }
          }}
          aria-label={isTargetActive && isPlaying ? "오디오 일시정지" : "오디오 재생"}
          className="w-10 h-10 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shrink-0 transition-colors"
        >
          {isTargetActive && isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-ink truncate">
            {expectedTrack === "MARKET"
              ? "1. 시황 오디오 리포트 (전체 공통)"
              : "2. 내 포트폴리오 맞춤 오디오 (개인화)"}
          </span>
          <span className="text-xs text-ink-secondary tabular-nums">
            {isTargetActive
              ? `${formatAudioTime(currentTime)} / ${formatAudioTime(duration)} · ${speed.toFixed(1)}x ${isPlaying ? "재생 중" : "대기"}`
              : `${activeTrack.title} · 클릭하여 이 트랙 재생`}
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-44 max-w-md flex items-center gap-2">
        <input
          type="range"
          aria-label="오디오 진행 바"
          min={0}
          max={duration || 1}
          step={0.5}
          value={isTargetActive ? currentTime : 0}
          onChange={(e) => {
            if (!isTargetActive) selectTrack(expectedTrack, true);
            seek(Number(e.target.value));
          }}
          className="w-full h-2 rounded-full appearance-none cursor-pointer bg-surface-subtle border border-border accent-primary"
          style={{
            background: `linear-gradient(to right, #3157D5 ${isTargetActive ? progressPercent : 0}%, #F8FAFD ${isTargetActive ? progressPercent : 0}%)`,
          }}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => skip(-10)}
          className="px-2 py-1 rounded bg-surface-subtle border border-border text-xs text-ink-secondary hover:text-primary"
        >
          -10s
        </button>
        <button
          type="button"
          onClick={() => skip(10)}
          className="px-2 py-1 rounded bg-surface-subtle border border-border text-xs text-ink-secondary hover:text-primary"
        >
          +10s
        </button>
        <select
          aria-label="재생 배속"
          value={speed}
          onChange={(e) => changeSpeed(Number(e.target.value) as AudioSpeed)}
          className="h-7 px-1.5 rounded bg-surface-subtle border border-border text-xs text-ink font-medium"
        >
          {SPEED_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt.toFixed(1)}x
            </option>
          ))}
        </select>
        {badgeText ? (
          <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-primary-tint text-primary">
            {badgeText}
          </span>
        ) : null}
      </div>
    </section>
  );
}
