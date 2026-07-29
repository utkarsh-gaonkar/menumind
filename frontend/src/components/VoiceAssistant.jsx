import { useRef, useState } from 'react';
import { useMicRecorder } from '../hooks/useMicRecorder.js';
import { askAssistant } from '../api/menumindApi.js';

/**
 * VoiceAssistant
 * Floating mic button. Tap to start recording, tap again to stop.
 * On stop: sends base64 audio to /api/ask, then autoplays the
 * base64 synthesized audio response.
 *
 * All state management, the useMicRecorder hook, the askAssistant call,
 * and the audio playback handling are unchanged from the original —
 * only the markup/styling below is new. The animated bars are decorative
 * (there's no live waveform data coming back from the recorder/hook),
 * meant to reinforce "listening" / "speaking" states visually.
 *
 * @param {object} profile - current diet/allergen/language profile, sent as context
 * @param {Array} dishes - current scanned dishes, sent as context
 */
function VoiceAssistant({ profile, dishes }) {
  const { isRecording, isProcessing, error, startRecording, stopRecording } = useMicRecorder();
  const [isThinking, setIsThinking] = useState(false);
  const [lastAnswer, setLastAnswer] = useState(null);
  const [askError, setAskError] = useState(null);
  const audioRef = useRef(null);

  const handleTap = async () => {
    if (isRecording) {
      const base64Audio = await stopRecording();
      if (!base64Audio) return;

      setIsThinking(true);
      setAskError(null);
      try {
        const { answer_text, answer_audio_base64 } = await askAssistant(base64Audio, {
          profile,
          dishes,
        });

        setLastAnswer(answer_text ?? null);

        if (answer_audio_base64) {
          // AskResponse doesn't include a mime type field; default to audio/mpeg.
          const audioSrc = `data:audio/mpeg;base64,${answer_audio_base64}`;
          if (audioRef.current) {
            audioRef.current.src = audioSrc;
            await audioRef.current.play();
          }
        }
      } catch (err) {
        setAskError("Couldn't reach the assistant. Try again.");
      } finally {
        setIsThinking(false);
      }
    } else {
      setLastAnswer(null);
      setAskError(null);
      startRecording();
    }
  };

  const busy = isProcessing || isThinking;
  const statusLabel = isRecording
    ? 'Listening — tap to stop'
    : isThinking
      ? 'Thinking…'
      : 'Ask about a dish';
  const isActive = isRecording || isThinking;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 w-[min(92vw,480px)] flex flex-col items-center gap-2">
      {(lastAnswer || askError) && (
        <div className="w-full glass-strong rounded-2xl px-4 py-3 text-[14px] leading-relaxed animate-fade-up">
          {askError ? (
            <p className="text-avoid">{askError}</p>
          ) : (
            <p className="text-ink dark:text-surface-100/90">{lastAnswer}</p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleTap}
        disabled={busy && !isRecording}
        aria-label={statusLabel}
        className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl
          transition-all duration-200 shadow-glow
          ${isRecording
            ? 'bg-gradient-to-br from-avoid to-rose-400 animate-pulse-ring'
            : 'bg-gradient-to-br from-brand-from to-brand-to hover:scale-105'}
          text-white`}
      >
        {busy ? (
          <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
        ) : isActive ? (
          <div className="flex items-end gap-[3px] h-5">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="wave-bar h-full"
                style={{ animationDelay: `${i * 0.12}s` }}
              />
            ))}
          </div>
        ) : (
          <span>🎙️</span>
        )}
      </button>

      <span className="font-mono text-[11px] text-white bg-black/70 dark:bg-white/10 px-3 py-1 rounded-full backdrop-blur">
        {statusLabel}
      </span>

      {error && (
        <p className="text-avoid text-[13px] bg-white/80 dark:bg-surface-900/80 px-3 py-1 rounded-full">
          {error}
        </p>
      )}

      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} hidden />
    </div>
  );
}

export default VoiceAssistant;
