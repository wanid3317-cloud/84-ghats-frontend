/**
 * Free TTS Service for Varanasi Ghats Audio Guide
 * Uses Web Speech API and other completely free, open-source solutions
 * No API keys or paid services required
 */

export interface TTSVoice {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
  default: boolean;
}

export interface TTSServiceConfig {
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: string;
  lang?: string;
}

export class FreeTTSService {
  private static instance: FreeTTSService;
  private voices: SpeechSynthesisVoice[] = [];
  private isInitialized = false;
  private audioContext: AudioContext | null = null;

  static getInstance(): FreeTTSService {
    if (!FreeTTSService.instance) {
      FreeTTSService.instance = new FreeTTSService();
    }
    return FreeTTSService.instance;
  }

  async initialize(): Promise<void> {
    if (typeof window === 'undefined' || this.isInitialized) return;

    return new Promise((resolve) => {
      const loadVoices = () => {
        this.voices = window.speechSynthesis.getVoices();
        this.isInitialized = true;
        resolve();
      };

      if (window.speechSynthesis.getVoices().length > 0) {
        loadVoices();
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    });
  }

  /**
   * Generate audio using Web Speech API (completely free)
   */
  async generateAudio(text: string, language: string = 'en'): Promise<Blob> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Find appropriate voice
        const voice = this.findBestVoice(language);
        if (voice) {
          utterance.voice = voice;
        }
        
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 1;

        // Create a temporary audio element to capture the speech
        const audioElement = new Audio();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const destination = audioContext.createMediaStreamDestination();
        const mediaRecorder = new MediaRecorder(destination.stream);
        const chunks: BlobPart[] = [];

        mediaRecorder.ondataavailable = (event) => {
          chunks.push(event.data);
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          audioContext.close();
          resolve(blob);
        };

        // Connect audio element to destination
        const source = audioContext.createMediaElementSource(audioElement);
        source.connect(destination);

        mediaRecorder.start();
        
        // Speak the text
        window.speechSynthesis.speak(utterance);

        // Stop recording after speech ends
        utterance.onend = () => {
          setTimeout(() => mediaRecorder.stop(), 100);
        };

        utterance.onerror = (error) => {
          audioContext.close();
          reject(error);
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Find the best voice for a given language
   */
  private findBestVoice(language: string): SpeechSynthesisVoice | null {
    const langMap: { [key: string]: string[] } = {
      'hi': ['hi-IN', 'hi', 'Hindi'],
      'en': ['en-US', 'en-GB', 'en'],
      'bn': ['bn-IN', 'bn'],
      'ta': ['ta-IN', 'ta'],
      'te': ['te-IN', 'te']
    };

    const preferredLangs = langMap[language] || [language];
    
    // First, try to find exact match
    for (const lang of preferredLangs) {
      const voice = this.voices.find(v => 
        v.lang.toLowerCase().includes(lang.toLowerCase()) && 
        v.localService === true
      );
      if (voice) return voice;
    }

    // Then try any voice for the language
    for (const lang of preferredLangs) {
      const voice = this.voices.find(v => 
        v.lang.toLowerCase().includes(lang.toLowerCase())
      );
      if (voice) return voice;
    }

    // Return first available voice
    return this.voices[0] || null;
  }

  /**
   * Generate audio and cache it locally
   */
  async generateAndCacheAudio(text: string, ghatId: number, language: string = 'en'): Promise<string> {
    const cacheKey = `ghat-${ghatId}-${language}-${this.hashText(text)}`;
    
    // Check if already cached
    const cached = await this.getCachedAudio(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const audioBlob = await this.generateAudio(text, language);
      
      // Store in IndexedDB
      await this.cacheAudio(cacheKey, audioBlob);
      
      return cacheKey;
    } catch (error) {
      console.error('TTS generation failed:', error);
      
      // Fallback to server-side generation if available
      return this.generateWithServerFallback(text, language);
    }
  }

  /**
   * Server-side fallback for TTS generation
   */
  private async generateWithServerFallback(text: string, language: string): Promise<string> {
    try {
      const response = await fetch('/api/tts-fallback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, language }),
      });

      if (!response.ok) {
        throw new Error('Server TTS fallback failed');
      }

      const result = await response.json();
      return result.audioUrl;
    } catch (error) {
      console.error('All TTS methods failed:', error);
      throw new Error('Unable to generate audio');
    }
  }

  /**
   * Check if TTS is supported
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' && 
           'speechSynthesis' in window && 
           'SpeechSynthesisUtterance' in window;
  }

  /**
   * Get available voices
   */
  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }

  /**
   * Get voices by language
   */
  getVoicesByLanguage(language: string): SpeechSynthesisVoice[] {
    return this.voices.filter(voice => 
      voice.lang.toLowerCase().includes(language.toLowerCase())
    );
  }

  /**
   * Simple text hash for caching
   */
  private hashText(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Cache audio in IndexedDB
   */
  private async cacheAudio(key: string, blob: Blob): Promise<void> {
    try {
      const db = await this.openDB();
      const transaction = db.transaction(['audio-cache'], 'readwrite');
      const store = transaction.objectStore('audio-cache');
      await store.put({ key, blob, timestamp: Date.now() });
    } catch (error) {
      console.error('Failed to cache audio:', error);
    }
  }

  /**
   * Get cached audio from IndexedDB
   */
  private async getCachedAudio(key: string): Promise<string | null> {
    try {
      const db = await this.openDB();
      const transaction = db.transaction(['audio-cache'], 'readonly');
      const store = transaction.objectStore('audio-cache');
      const result = await new Promise<any>((resolve, reject) => {
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      
      if (result && Date.now() - result.timestamp < 7 * 24 * 60 * 60 * 1000) {
        return URL.createObjectURL(result.blob);
      }
      
      return null;
    } catch (error) {
      console.error('Failed to get cached audio:', error);
      return null;
    }
  }

  /**
   * Open IndexedDB for caching
   */
  private async openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('varanasi-tts-cache', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('audio-cache')) {
          db.createObjectStore('audio-cache', { keyPath: 'key' });
        }
      };
    });
  }

  /**
   * Stop any ongoing speech
   */
  stop(): void {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): string[] {
    const langs = new Set<string>();
    this.voices.forEach(voice => {
      const lang = voice.lang.split('-')[0];
      langs.add(lang);
    });
    return Array.from(langs);
  }
}

/**
 * Lightweight Web Speech API service for immediate use
 */
export class WebSpeechTTSService {
  private synth: SpeechSynthesis;

  constructor() {
    this.synth = window.speechSynthesis;
  }

  /**
   * Speak text immediately without saving
   */
  speak(text: string, language: string = 'en'): void {
    if (!this.synth) return;

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = this.synth.getVoices();
    
    // Find appropriate voice
    const voice = voices.find(v => 
      v.lang.toLowerCase().includes(language.toLowerCase())
    ) || voices[0];
    
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    this.synth.speak(utterance);
  }

  /**
   * Stop speaking
   */
  stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  /**
   * Check if supported
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }
}

// Export singleton instances
export const freeTTSService = FreeTTSService.getInstance();
export const webSpeechTTS = new WebSpeechTTSService();
