import { useCallback, useRef, useState } from 'react';

/**
 * useMicRecorder
 * Wraps the browser MediaRecorder API to capture short voice questions
 * and hand back a base64-encoded audio string ready to POST to /api/ask.
 *
 * Usage:
 *   const { isRecording, isProcessing, error, startRecording, stopRecording } = useMicRecorder();
 *   const base64 = await stopRecording(); // resolves when recording finishes encoding
 */
export function useMicRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  const startRecording = useCallback(async () => {
    setError(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setError('Microphone access was denied or unavailable.');
      setIsRecording(false);
    }
  }, []);

  /**
   * Stops recording and resolves with a base64 string (no data: prefix).
   * Returns null if there was no active recording.
   */
  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }

      setIsProcessing(true);

      recorder.onstop = async () => {
        try {
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          const base64 = await blobToBase64(blob);

          // Stop mic tracks so the browser mic indicator turns off
          streamRef.current?.getTracks().forEach((track) => track.stop());

          setIsRecording(false);
          setIsProcessing(false);
          resolve(base64);
        } catch (err) {
          setError('Could not process the recording.');
          setIsRecording(false);
          setIsProcessing(false);
          resolve(null);
        }
      };

      recorder.stop();
    });
  }, []);

  return { isRecording, isProcessing, error, startRecording, stopRecording };
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // result is a data URL like "data:audio/webm;base64,AAAA..."
      const base64String = reader.result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default useMicRecorder;
