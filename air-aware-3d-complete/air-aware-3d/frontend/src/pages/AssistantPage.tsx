import React, { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { AssistantReply } from '../types/airAware';
import { CitySearchBar } from '../components/CitySearchBar';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: AssistantReply;
}

const EXAMPLE_QUESTIONS = [
  'What is the current AQI in Pune?',
  "Is Mumbai's air quality better than Delhi's?",
  'What is PM2.5?',
  'What could be causing pollution in Nagpur?',
  'How may air quality change tomorrow?',
  'What precautions are recommended for poor AQI?',
  'Which nearby monitoring station has the latest data?',
];

export const AssistantPage: React.FC = () => {
  const { selectedCityId, activeCityData } = useApp();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I am **AERO AI**, your grounded environmental assistant. Ask me about live CPCB AQI, pollutants, forecasts, or nearby stations for ${
        activeCityData?.city.name || 'Pune'
      } or any supported Indian city.`,
    },
  ]);

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await api.askAssistant(trimmed, selectedCityId);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          meta: reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Unable to reach AERO AI backend (${err instanceof Error ? err.message : 'network error'}).`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 uppercase">
            <Bot className="w-4 h-4" aria-hidden="true" />
            Grounded Environmental Intelligence Assistant
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
            AERO AI — Your Environmental Assistant
          </h1>
        </div>
        <CitySearchBar className="w-full md:w-72" />
      </div>

      {/* Example Questions */}
      <div className="glass-card rounded-2xl p-4 space-y-2">
        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          Try an example question:
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendQuestion(q)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400/60 text-xs text-slate-200 text-left transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Transcript */}
      <div
        className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4 min-h-[380px] max-h-[540px] overflow-y-auto"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col max-w-3xl ${
              m.role === 'user' ? 'self-end items-end' : 'self-start items-start'
            }`}
          >
            <div
              className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                m.role === 'user'
                  ? 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-50'
                  : 'bg-slate-900/90 border border-slate-800 text-slate-100'
              }`}
            >
              {m.text}
            </div>
            {m.meta && (
              <div className="mt-1.5 text-[11px] text-slate-400 space-y-0.5 px-1">
                <div>
                  Location: <strong className="text-slate-200">{m.meta.selectedCityName}</strong> •
                  Observed: {m.meta.observedAt} • Engine: {m.meta.modelUsed}
                </div>
                <div>Sources: {m.meta.sources.join(' | ')}</div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-cyan-300 font-mono">
            AERO AI is checking live AirAware telemetry...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2"
      >
        <label htmlFor="aero-question-input" className="sr-only">
          Ask AERO AI an environmental question
        </label>
        <input
          id="aero-question-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about AQI, PM2.5, forecasts, stations, or precautions..."
          className="flex-1 px-4 py-3 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          Ask
        </button>
      </form>
    </div>
  );
};
