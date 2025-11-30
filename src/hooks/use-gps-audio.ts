import { useState, useEffect, useCallback, useRef } from "react";
import { useGPS } from "./use-gps";
import { useAudio } from "./use-audio";
import { calculateDistance } from "@/lib/ghat-data";

export interface GPSAudioConfig {
  proximityRange: number;          // meters
  autoPlay: boolean;               // auto-play when entering proximity
  language: string;                // audio language
  audioQuality: "low" | "medium" | "high";
  batteryOptimization: boolean;    // reduce GPS frequency when stationary
}

export interface ProximityGhat {
  ghat: any;
  distance: number;
  isInProximity: boolean;
}

export function useGPSAudio(ghats: any[], config: GPSAudioConfig) {
  const { location, isActive } = useGPS();
  const { play, pause, isPlaying, setVolume } = useAudio();

  const [proximityGhats, setProximityGhats] = useState<ProximityGhat[]>([]);
  const [lastPlayedGhat, setLastPlayedGhat] = useState<number | null>(null);
  const [isBackgroundMode, setIsBackgroundMode] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<string | null>(null);

  const proximityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioPreloadRef = useRef<Map<number, number>>(new Map());

  // Calculate proximity
  const calculateProximity = useCallback(() => {
    if (!location || !ghats.length) return null;

    const updated: ProximityGhat[] = ghats.map(ghat => {
      const distance = calculateDistance(
        location.latitude,
        location.longitude,
        ghat.coordinates[0],
        ghat.coordinates[1]
      );
      return {
        ghat,
        distance,
        isInProximity: distance <= config.proximityRange,
      };
    });

    setProximityGhats(updated);

    // Closest ghat in proximity
    const closest = updated.filter(pg => pg.isInProximity).sort((a, b) => a.distance - b.distance)[0];
    return closest || null;
  }, [location, ghats, config.proximityRange]);

  // Trigger audio when entering proximity
  const handleProximityTrigger = useCallback(() => {
    if (!config.autoPlay || !location) return;

    const closest = calculateProximity();
    if (!closest || closest.ghat.id === lastPlayedGhat) return;

    // Prevent rapid re-trigger
    const lastTime = audioPreloadRef.current.get(closest.ghat.id) || 0;
    if (Date.now() - lastTime < 30000) return;

    const audioUrl = getAudioUrlForGhat(closest.ghat, config.language, config.audioQuality);
    if (audioUrl) {
      play(audioUrl);
      setLastPlayedGhat(closest.ghat.id);
      audioPreloadRef.current.set(closest.ghat.id, Date.now());
      setCurrentTrack(audioUrl);

      logGhatVisit(closest.ghat.id);
    }
  }, [location, config, lastPlayedGhat, play, calculateProximity]);

  // Smart preloading of nearby audio
  const preloadNearbyAudio = useCallback(() => {
    if (!location || !ghats.length) return;

    const nearby = ghats
      .map(ghat => ({
        ...ghat,
        distance: calculateDistance(
          location.latitude,
          location.longitude,
          ghat.coordinates[0],
          ghat.coordinates[1]
        ),
      }))
      .filter(g => g.distance <= config.proximityRange * 3)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);

    nearby.forEach(ghat => {
      if (!audioPreloadRef.current.has(ghat.id)) {
        const url = getAudioUrlForGhat(ghat, config.language, config.audioQuality);
        if (url) {
          const audio = new Audio(url);
          audio.preload = "auto";
          audioPreloadRef.current.set(ghat.id, Date.now());
        }
      }
    });
  }, [location, ghats, config]);

  // Battery optimization: reduce GPS frequency and volume when stationary
  const optimizeBatteryUsage = useCallback(() => {
    if (!config.batteryOptimization || !location) return;

    let lastLoc = location;
    const interval = setInterval(() => {
      if (!lastLoc || !location) return;
      const dist = calculateDistance(lastLoc.latitude, lastLoc.longitude, location.latitude, location.longitude);
      setVolume(dist < 10 ? 0.7 : 1.0);
      lastLoc = location;
    }, 5000);

    return () => clearInterval(interval);
  }, [location, config.batteryOptimization, setVolume]);

  // Background mode handling
  const handleBackgroundMode = useCallback(() => {
    const handler = () => {
      setIsBackgroundMode(document.hidden);
      setVolume(document.hidden && config.batteryOptimization ? 0.5 : 1.0);
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, [config.batteryOptimization, setVolume]);

  // Proximity monitoring loop
  useEffect(() => {
    if (!isActive || !location) return;

    if (proximityTimerRef.current) clearInterval(proximityTimerRef.current);

    proximityTimerRef.current = setInterval(() => {
      handleProximityTrigger();
      preloadNearbyAudio();
    }, config.batteryOptimization ? 3000 : 1000);

    return () => {
      if (proximityTimerRef.current) clearInterval(proximityTimerRef.current);
    };
  }, [isActive, location, handleProximityTrigger, preloadNearbyAudio, config.batteryOptimization]);

  useEffect(() => {
    const cleanupBattery = optimizeBatteryUsage();
    const cleanupBackground = handleBackgroundMode();

    return () => {
      cleanupBattery?.();
      cleanupBackground?.();
    };
  }, [optimizeBatteryUsage, handleBackgroundMode]);

  const getAudioUrlForGhat = (ghat: any, language: string, quality: string) => {
    // Replace with actual audio URL logic
    return `/api/audio/${ghat.id}/${language}/${quality}`;
  };

  const logGhatVisit = (ghatId: number) => {
    const visits = JSON.parse(localStorage.getItem("ghat-visits") || "[]");
    if (!visits.some((v: any) => v.ghatId === ghatId)) {
      visits.push({ ghatId, timestamp: Date.now() });
      localStorage.setItem("ghat-visits", JSON.stringify(visits));
    }
  };

  return {
    proximityGhats,
    closestGhat: proximityGhats.find(pg => pg.isInProximity) || null,
    isInProximity: proximityGhats.some(pg => pg.isInProximity),
    triggerManualPlay: (ghatId: number) => {
      const ghat = ghats.find(g => g.id === ghatId);
      if (!ghat) return;
      const url = getAudioUrlForGhat(ghat, config.language, config.audioQuality);
      if (url) play(url);
      setCurrentTrack(url);
    },
    pauseCurrent: pause,
    isPlaying,
    currentTrack,
    settings: config,
    updateSettings: (newSettings: Partial<GPSAudioConfig>) => {
      const updated = { ...config, ...newSettings };
      localStorage.setItem("gps-audio-settings", JSON.stringify(updated));
    },
  };
}
