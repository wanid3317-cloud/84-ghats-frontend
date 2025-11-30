export class TTSService {
  private static instance: TTSService;
  private voices: SpeechSynthesisVoice[] = [];
  private isInitialized = false;

  static getInstance(): TTSService {
    if (!TTSService.instance) {
      TTSService.instance = new TTSService();
    }
    return TTSService.instance;
  }

  async initialize(): Promise<void> {
    if (typeof window === 'undefined' || this.isInitialized) return;

    return new Promise((resolve) => {
      if (window.speechSynthesis.getVoices().length > 0) {
        this.voices = window.speechSynthesis.getVoices();
        this.isInitialized = true;
        resolve();
      } else {
        window.speechSynthesis.onvoiceschanged = () => {
          this.voices = window.speechSynthesis.getVoices();
          this.isInitialized = true;
          resolve();
        };
      }
    });
  }

  async generateAudio(text: string, language: string = 'en'): Promise<Blob> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Find appropriate voice
      const voice = this.voices.find(v => 
        v.lang.startsWith(language) || 
        (language === 'hi' && v.lang.includes('hi')) ||
        (language === 'en' && v.lang.includes('en'))
      ) || this.voices[0];
      
      utterance.voice = voice;
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;

      // Create audio context for recording
      const audioContext = new AudioContext();
      const destination = audioContext.createMediaStreamDestination();
      const mediaRecorder = new MediaRecorder(destination.stream);
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/mp3' });
        audioContext.close();
        resolve(blob);
      };

      // Start recording
      mediaRecorder.start();
      
      // Speak the text
      speechSynthesis.speak(utterance);

      // Stop recording when speech ends
      utterance.onend = () => {
        setTimeout(() => mediaRecorder.stop(), 500);
      };

      utterance.onerror = (error) => {
        audioContext.close();
        reject(error);
      };
    });
  }

  async generateAndUploadAudio(text: string, ghatId: number, language: string = 'en'): Promise<string> {
    try {
      const audioBlob = await this.generateAudio(text, language);
      
      // Upload to server
      const formData = new FormData();
      formData.append('audio', audioBlob, `ghat-${ghatId}-${language}.mp3`);
      formData.append('ghatId', ghatId.toString());
      formData.append('language', language);

      const response = await fetch('/api/tts-audio', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload audio');
      }

      const result = await response.json();
      return result.filename;
    } catch (error) {
      console.error('TTS generation failed:', error);
      throw error;
    }
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && 
           'speechSynthesis' in window && 
           'MediaRecorder' in window;
  }

  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }
}

// Fallback TTS using free services
export class FallbackTTSService {
  private static readonly API_ENDPOINTS = {
    responsiveVoice: 'https://code.responsivevoice.org/responsivevoice.js',
    ttsApi: 'https://tts-api.com/tts'
  };

  async generateAudio(text: string, language: string = 'en'): Promise<Blob> {
    // Try ResponsiveVoice as fallback
    if (typeof window !== 'undefined' && (window as any).responsiveVoice) {
      return this.generateWithResponsiveVoice(text, language);
    }

    // Try server-side generation
    return this.generateWithServer(text, language);
  }

  private async generateWithResponsiveVoice(text: string, language: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const voice = language === 'hi' ? 'Hindi Female' : 'UK English Female';
      
      // Create audio element for recording
      const audio = new Audio();
      audio.src = `data:audio/wav;base64,${(window as any).responsiveVoice.tts(text, voice)}`;
      
      audio.onloadeddata = () => {
        // Convert to blob
        fetch(audio.src)
          .then(res => res.blob())
          .then(resolve)
          .catch(reject);
      };
      
      audio.onerror = reject;
    });
  }

  private async generateWithServer(text: string, language: string): Promise<Blob> {
    const response = await fetch('/api/tts-generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, language }),
    });

    if (!response.ok) {
      throw new Error('Server TTS generation failed');
    }

    return response.blob();
  }
}
