"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioSpeed, ReportAudioTrack } from "../types";

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface UseReportAudioPlayerOptions {
  marketAudio: ReportAudioTrack;
  portfolioAudio: ReportAudioTrack | null;
  reportDate: string;
}

export function useReportAudioPlayer({
  marketAudio,
  portfolioAudio,
  reportDate,
}: UseReportAudioPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrackType, setActiveTrackType] = useState<"MARKET" | "PORTFOLIO">(
    "MARKET"
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(marketAudio.durationSec);
  const [speed, setSpeed] = useState<AudioSpeed>(1.0);
  const [autoPlayNext, setAutoPlayNext] = useState(true);

  const activeTrack =
    activeTrackType === "PORTFOLIO" && portfolioAudio
      ? portfolioAudio
      : marketAudio;

  // Reset playback when report date changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setActiveTrackType("MARKET");
    setDuration(marketAudio.durationSec);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [reportDate, marketAudio.durationSec]);

  // If portfolio becomes unavailable while portfolio track was active, revert to market
  useEffect(() => {
    if (activeTrackType === "PORTFOLIO" && !portfolioAudio) {
      setActiveTrackType("MARKET");
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [activeTrackType, portfolioAudio]);

  // Keep playbackRate synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, activeTrack.audioUrl]);

  const playCurrent = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    try {
      el.playbackRate = speed;
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [speed]);

  const togglePlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      await playCurrent();
    }
  }, [isPlaying, playCurrent]);

  const seek = useCallback(
    (nextTime: number) => {
      const clamped = Math.max(0, Math.min(nextTime, duration || activeTrack.durationSec));
      setCurrentTime(clamped);
      if (audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
    },
    [duration, activeTrack.durationSec]
  );

  const skip = useCallback(
    (deltaSec: number) => {
      const base = audioRef.current ? audioRef.current.currentTime : currentTime;
      seek(base + deltaSec);
    },
    [currentTime, seek]
  );

  const changeSpeed = useCallback((nextSpeed: AudioSpeed) => {
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  }, []);

  const selectTrack = useCallback(
    (trackType: "MARKET" | "PORTFOLIO", autoStart = true) => {
      if (trackType === "PORTFOLIO" && !portfolioAudio) return;
      const target = trackType === "PORTFOLIO" && portfolioAudio ? portfolioAudio : marketAudio;
      setActiveTrackType(trackType);
      setCurrentTime(0);
      setDuration(target.durationSec);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        if (autoStart) {
          setTimeout(() => {
            void playCurrent();
          }, 50);
        } else {
          setIsPlaying(false);
        }
      }
    },
    [marketAudio, portfolioAudio, playCurrent]
  );

  const handleEnded = useCallback(() => {
    if (activeTrackType === "MARKET" && autoPlayNext && portfolioAudio) {
      selectTrack("PORTFOLIO", true);
    } else {
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [activeTrackType, autoPlayNext, portfolioAudio, selectTrack]);

  return {
    audioRef,
    activeTrackType,
    activeTrack,
    isPlaying,
    currentTime,
    duration: duration || activeTrack.durationSec,
    speed,
    autoPlayNext,
    setAutoPlayNext,
    togglePlay,
    seek,
    skip,
    changeSpeed,
    selectTrack,
    setCurrentTime,
    setDuration,
    handleEnded,
  };
}
