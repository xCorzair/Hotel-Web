export interface SpeechCapability {
  supported: boolean;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export interface SpeakResult {
  ok: boolean;
  mode: 'audio' | 'tts' | 'unavailable';
  message?: string;
}

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglishTerm(
  text: string,
  audioSource?: string,
  onEnd?: () => void
): SpeakResult {
  stopSpeaking();

  // Prefer recorded audio file if provided
  if (audioSource && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(audioSource);
      activeAudio = audio;
      audio.onended = () => {
        activeAudio = null;
        onEnd?.();
      };
      audio.onerror = () => {
        activeAudio = null;
        // Fallback to browser TTS if recorded file fails
        speakWithTts(text, onEnd);
      };
      void audio.play();
      return { ok: true, mode: 'audio' };
    } catch {
      // Fall through to TTS
    }
  }

  return speakWithTts(text, onEnd);
}

function speakWithTts(text: string, onEnd?: () => void): SpeakResult {
  if (!isSpeechSupported()) {
    onEnd?.();
    return {
      ok: false,
      mode: 'unavailable',
      message:
        'Audio pronunciation is not supported in this browser. Use the phonetic guide shown next to the word.',
    };
  }

  try {
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.88; // Slightly slower for beginner A1-A2 clarity
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang === 'en-US' && v.localService) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en-GB')) ||
      voices.find((v) => v.lang.startsWith('en'));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    window.speechSynthesis.speak(utterance);
    return { ok: true, mode: 'tts' };
  } catch {
    onEnd?.();
    return {
      ok: false,
      mode: 'unavailable',
      message: 'Speech playback could not start. Please follow the phonetic spelling.',
    };
  }
}
