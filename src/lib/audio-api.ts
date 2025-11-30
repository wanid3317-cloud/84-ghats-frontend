interface GenerateAudioRequest {
  transcript: string;
  language?: string;
  ghatId?: number;
}

interface GenerateAudioResponse {
  audioUrl: string;
  filePath: string;
  cloudUrl:string; 
  audioId: string;
  duration: number;
  fileSize?: number;
  format?: string;
  language?: string;
  transcript?: string;
}

class AudioAPIService {
  private detectLanguage(transcript: string): string {
    const devanagariRegex = /[\u0900-\u097F]/;
    if (devanagariRegex.test(transcript)) {
      return "en"; // ✅ Hindi if Devanagari script
    }
    return "en"; // ✅ Default to Marathi
  }

  private baseURL = "http://localhost:5000/api/audio";

  /** Generate TTS audio (generic or for a ghat) */
  async generateTTS(request: GenerateAudioRequest): Promise<GenerateAudioResponse> {
    try {
      const endpoint = request.ghatId
        ? `${this.baseURL}/ghat/${request.ghatId}`
        : `${this.baseURL}/tts`;

      const language =  this.detectLanguage(request.transcript);

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: request.transcript,
          language,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Audio generation failed (${response.status}): ${errText}`);
      }

      const data = await response.json();
 const audioId = data.audioId ?? data.filePath.split("\\").pop().replace(".mp3", "");
    const browserUrl = `http://localhost:5000/audio-cache/${audioId}.mp3`;
      return {
        audioUrl: browserUrl,   // ✅ Use backend-provided relative URL
        filePath: data.filePath,
        cloudUrl: data.cloudUrl,
        audioId: data.audioId,
        duration: data.duration,
        fileSize: data.fileSize,
        format: data.format,
        language: data.language,
        transcript: data.transcript,
      };
    } catch (error) {
      console.error("Error generating audio:", error);
      throw error;
    }
  }

  /** Get direct audio URL by ID */
  async getAudio(audioId: string): Promise<string> {
    // ✅ Always map to audio-cache, no /by-id call
    return `http://localhost:3000/audio-cache/${audioId}.mp3`;
  }
}

export const audioAPIService = new AudioAPIService();
