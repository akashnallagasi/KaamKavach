import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

const LANGUAGES = [
  { code: 'te-IN', label: 'తెలుగు', short: 'TE' },
  { code: 'hi-IN', label: 'हिन्दी', short: 'हिन्दी' },
  { code: 'en-IN', label: 'English', short: 'EN' },
];

export default function VoiceAssistant({ user, onLogout }) {
  const [language, setLanguage] = useState(user?.languagePreference || 'en-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('How much money do I still owe Ravi?');
  const [spokenResponse, setSpokenResponse] = useState('');
  const [wageSummary, setWageSummary] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [speechError, setSpeechError] = useState('');
  const [processing, setProcessing] = useState(false);

  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // ignore
        }
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text, langCode) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langCode || language;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    setSpeechError('');
    if (listening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError(
        'Speech recognition is not supported in this browser. You can type or edit your command below and press Confirm.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setListening(true);
        setSpeechError('');
      };

      recognition.onresult = (event) => {
        let finalText = '';
        for (let i = 0; i < event.results.length; i++) {
          finalText += event.results[i][0].transcript;
        }
        setTranscript(finalText);
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          setSpeechError('Microphone permission denied. Please allow mic access or type your command below.');
        } else if (event.error === 'no-speech') {
          setSpeechError('No speech detected. Please try speaking again or type your command.');
        } else {
          setSpeechError(`Voice recognition error (${event.error}). You can type your command below.`);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setListening(false);
      setSpeechError('Could not start microphone. Please type your command below.');
    }
  };

  const handleConfirm = async (overrideText) => {
    const queryText = typeof overrideText === 'string' ? overrideText : transcript;
    if (!queryText.trim()) return;

    setProcessing(true);
    setSpeechError('');
    setPendingAction(null);

    try {
      const res = await api.post('/voice/parse', {
        text: queryText,
        language,
      });

      if (res.data.executed) {
        setSpokenResponse(res.data.spokenResponse);
        if (res.data.wageSummary) {
          setWageSummary(res.data.wageSummary);
        }
        speakText(res.data.spokenResponse, language);
      } else if (res.data.requiresConfirmation) {
        setPendingAction(res.data.parsed);
      } else {
        setSpokenResponse(res.data.parsed?.summary || 'Could not understand the command.');
      }
    } catch (err) {
      setSpeechError(err.response?.data?.error || 'Failed to process voice command.');
    } finally {
      setProcessing(false);
    }
  };

  const handleExecutePending = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    try {
      const res = await api.post('/voice/execute', {
        parsed: pendingAction,
        language,
      });
      setPendingAction(null);
      setSpokenResponse(res.data.spokenResponse);
      if (res.data.wageSummary) {
        setWageSummary(res.data.wageSummary);
      }
      speakText(res.data.spokenResponse, language);
    } catch (err) {
      setSpeechError(err.response?.data?.error || 'Failed to execute command.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    setTranscript('');
    setPendingAction(null);
    setSpeechError('');
  };

  const runSampleCommand = (cmd, langCode) => {
    setLanguage(langCode);
    setTranscript(cmd);
    handleConfirm(cmd);
  };

  const formatINR = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  return (
    <Layout title="Voice Assistant" user={user} onLogout={onLogout}>
      {/* Language Selector Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface">Ask KaamKavach</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Speak naturally in Telugu, Hindi, or English to check wages, mark attendance, or log payments.
          </p>
        </div>

        <div
          role="group"
          aria-label="Select voice language"
          className="inline-flex items-center p-1 rounded-full bg-light-surface-container-lowest border border-light-outline-variant shadow-sm self-start"
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLanguage(l.code)}
              className={`px-4 py-2 rounded-full font-label text-label-lg transition-colors ${
                language === l.code
                  ? 'bg-light-primary-container text-light-on-primary-container'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Voice Studio Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Mic, Waveform & Editable Transcript */}
        <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 lg:p-8 shadow-sm flex flex-col items-center gap-6">
          {/* Central Mic + Waveform */}
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="relative flex items-center justify-center">
              <span
                className={`absolute w-32 h-32 rounded-full transition-transform duration-300 ${
                  listening ? 'bg-success-container scale-110 animate-pulse' : 'bg-success-container/60'
                }`}
              />
              <button
                type="button"
                onClick={toggleListening}
                aria-label={listening ? 'Stop listening' : 'Tap to speak'}
                className={`relative z-10 w-24 h-24 rounded-full text-on-success shadow-md flex items-center justify-center transition-colors duration-state-change ${
                  listening ? 'bg-light-error hover:bg-light-error/90' : 'bg-success hover:bg-light-secondary'
                }`}
              >
                <span
                  className="material-symbols-outlined text-display-lg"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {listening ? 'stop' : 'mic'}
                </span>
              </button>
            </div>

            {/* Waveform */}
            <div className="flex items-center gap-1.5 h-8" aria-hidden="true">
              {[4, 7, 5, 8, 6, 4].map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full bg-success transition-all ${
                    listening ? 'wave-bar-active' : ''
                  }`}
                  style={{
                    height: `${h * 4}px`,
                    animationDelay: `${i * 120}ms`,
                  }}
                />
              ))}
            </div>

            <p className={`font-headline text-headline-md ${listening ? 'text-success' : 'text-light-on-surface-variant'}`}>
              {listening ? "I'm listening..." : 'Tap the microphone to speak'}
            </p>
          </div>

          {speechError && (
            <div className="w-full p-3.5 rounded-md bg-warning-container text-on-warning-container font-body text-body-md">
              {speechError}
            </div>
          )}

          {/* Recognised & Editable Speech Transcript */}
          <div className="w-full flex flex-col gap-3 pt-4 border-t border-light-surface-container-high">
            <div className="flex items-center justify-between">
              <label htmlFor="voice-transcript" className="font-label text-label-lg text-light-on-surface">
                Recognised speech transcript (editable)
              </label>
              <span className="font-label text-label-sm text-light-on-surface-variant">Edit if needed</span>
            </div>
            <textarea
              id="voice-transcript"
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Speak or type your command here..."
              className="w-full p-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-lg focus:outline-none focus:border-light-primary-container"
            />

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
              >
                <span>Cancel</span>
              </button>
              <button
                type="button"
                disabled={processing || !transcript.trim()}
                onClick={() => handleConfirm()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-title-md">check</span>
                <span>{processing ? 'Processing...' : 'Confirm'}</span>
              </button>
            </div>
          </div>

          {/* Pending Action Confirmation Dialog */}
          {pendingAction && (
            <div className="w-full rounded-lg bg-warning-container/60 border border-warning/40 p-4 flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-warning">verified</span>
                <div>
                  <p className="font-label text-label-lg text-on-warning-container">Confirm Action</p>
                  <p className="font-body text-body-md text-light-on-surface mt-0.5">{pendingAction.summary}</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="px-4 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleExecutePending}
                  className="px-5 py-2 rounded-md bg-success text-on-success font-label text-label-md shadow-sm hover:bg-light-secondary"
                >
                  Confirm & Save
                </button>
              </div>
            </div>
          )}

          {/* Spoken Response Preview */}
          {spokenResponse && (
            <div className="w-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex items-start gap-3">
              <button
                type="button"
                onClick={() => speakText(spokenResponse, language)}
                title="Replay spoken response"
                className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 hover:bg-light-primary"
              >
                <span className="material-symbols-outlined text-title-md">volume_up</span>
              </button>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Spoken Response
                </span>
                <p className="font-body text-body-lg text-light-on-surface">"{spokenResponse}"</p>
              </div>
            </div>
          )}
        </div>

        {/* Right 5 cols: Financial Summary Card + Recent Commands */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Signature Result Card */}
          {wageSummary ? (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5">
              <header className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-label text-label-sm text-warning">Wage Summary</span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    {wageSummary.workerName}'s Outstanding Wages
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm ${
                    wageSummary.outstandingBalance > 0
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-label-sm">
                    {wageSummary.outstandingBalance > 0 ? 'schedule' : 'check_circle'}
                  </span>
                  <span>{wageSummary.outstandingBalance > 0 ? 'Pending' : 'Settled'}</span>
                </span>
              </header>

              <p className="font-headline text-display-lg text-light-on-surface tabular-nums">
                {formatINR(wageSummary.outstandingBalance)}
              </p>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-light-surface-container-high">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    Total earnings ({wageSummary.confirmedDays} days × ₹{wageSummary.dailyWage})
                  </span>
                  <span className="font-title text-title-md text-light-on-surface tabular-nums">
                    {formatINR(wageSummary.totalEarnings)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">Payments made</span>
                  <span className="font-title text-title-md text-success tabular-nums">
                    {formatINR(wageSummary.totalPayments)}
                  </span>
                </div>
                {(wageSummary.totalAdvances > 0 || wageSummary.totalDeductions > 0) && (
                  <div className="flex items-center justify-between">
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      Advances & Deductions
                    </span>
                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                      {formatINR(wageSummary.totalAdvances + wageSummary.totalDeductions)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-light-surface-container-high">
                  <span className="font-label text-label-lg text-light-on-surface">Remaining balance</span>
                  <span className="font-title text-title-lg text-warning tabular-nums">
                    {formatINR(wageSummary.outstandingBalance)}
                  </span>
                </div>
              </div>

              {wageSummary.outstandingBalance > 0 && (
                <footer className="flex items-center gap-3 pt-1">
                  <Link
                    to={`/payments?workerId=${wageSummary.workerId}&amount=${wageSummary.outstandingBalance}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg hover:bg-light-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md">payments</span>
                    <span>Pay {formatINR(wageSummary.outstandingBalance)} Now</span>
                  </Link>
                </footer>
              )}
            </article>
          ) : (
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-3">
              <span className="font-label text-label-sm text-success">Live Database Lookup</span>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Instant Wage Breakdown
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Ask about any worker or tap a sample command below to view their live earnings, payments, and remaining balance from MongoDB.
              </p>
            </article>
          )}

          {/* Try Sample Voice Commands */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-3">
            <h3 className="font-headline text-headline-md text-light-on-surface">Try Voice Commands</h3>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => runSampleCommand('How much money do I still owe Ravi?', 'en-IN')}
                className="text-left p-3 rounded-md bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-md text-light-on-surface">
                  "How much money do I still owe Ravi?"
                </span>
                <span className="font-label text-label-sm text-light-outline shrink-0">EN</span>
              </button>
              <button
                type="button"
                onClick={() => runSampleCommand('Mark Ravi present today', 'en-IN')}
                className="text-left p-3 rounded-md bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-md text-light-on-surface">
                  "Mark Ravi present today"
                </span>
                <span className="font-label text-label-sm text-light-outline shrink-0">EN</span>
              </button>
              <button
                type="button"
                onClick={() => runSampleCommand('मुझे रवि को कितने पैसे देने हैं?', 'hi-IN')}
                className="text-left p-3 rounded-md bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-md text-light-on-surface">
                  "मुझे रवि को कितने पैसे देने हैं?"
                </span>
                <span className="font-label text-label-sm text-light-outline shrink-0">हिन्दी</span>
              </button>
              <button
                type="button"
                onClick={() => runSampleCommand('రవి కి ఎంత డబ్బులు ఇవ్వాలి?', 'te-IN')}
                className="text-left p-3 rounded-md bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-2"
              >
                <span className="font-body text-body-md text-light-on-surface">
                  "రవి కి ఎంత డబ్బులు ఇవ్వాలి?"
                </span>
                <span className="font-label text-label-sm text-light-outline shrink-0">తెలుగు</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
