import { useState, useEffect, useRef, useCallback } from 'react';

interface UseAudioOptions {
  src?: string;
  autoPlay?: boolean;
  onEnded?: () => void;
  onError?: (error: Error) => void;
}

export function useAudio(src?: string, options: UseAudioOptions = {}) {
  const { autoPlay = false, onEnded, onError } = options;
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeInternal] = useState(1);
  const [playbackRate, setPlaybackRateInternal] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const initializeAudio = useCallback(() => {
    if (!src) return null;
    
    const audio = new Audio(src);
    audio.volume = volume;
    audio.playbackRate = playbackRate;
    
    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
      setIsLoading(false);
    });
    
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });
    
    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      onEnded?.();
    });
    
    audio.addEventListener('error', (e) => {
      const error = new Error('Audio playback error');
      setError(error);
      onError?.(error);
      setIsLoading(false);
    });
    
    audio.addEventListener('loadstart', () => {
      setIsLoading(true);
    });
    
    audio.addEventListener('canplay', () => {
      setIsLoading(false);
    });
    
    return audio;
  }, [src, volume, playbackRate, onEnded, onError]);

  useEffect(() => {
    if (src) {
      const audio = initializeAudio();
      audioRef.current = audio;
      
      if (autoPlay && audio) {
        audio.play().catch(console.error);
      }
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [src, autoPlay, initializeAudio]);

  const play = useCallback(async () => {
    if (!audioRef.current) return;
    
    try {
      await audioRef.current.play();
      setIsPlaying(true);
    } catch (err) {
      setError(err as Error);
      onError?.(err as Error);
    }
  }, [onError]);

  const pause = useCallback(() => {
    if (!audioRef.current) return;
    
    audioRef.current.pause();
    setIsPlaying(false);
  }, []);

  const seek = useCallback((time: number) => {
    if (!audioRef.current) return;
    
    const clampedTime = Math.max(0, Math.min(time, duration));
    audioRef.current.currentTime = clampedTime;
    setCurrentTime(clampedTime);
  }, [duration]);

  const setVolume = useCallback((newVolume: number) => {
    if (!audioRef.current) return;
    
    const clampedVolume = Math.max(0, Math.min(newVolume, 1));
    audioRef.current.volume = clampedVolume;
    setVolumeInternal(clampedVolume);
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    if (!audioRef.current) return;
    
    audioRef.current.playbackRate = rate;
    setPlaybackRateInternal(rate);
  }, []);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return {
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    progress,
    isLoading,
    error,
    play,
    pause,
    seek,
    setVolume,
    setPlaybackRate,
  };
}
