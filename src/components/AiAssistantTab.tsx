import { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Cpu,
  ExternalLink,
  Globe,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import {
  validateAiActions,
  type AiBuilderAction,
  type AiRoutingMode,
  type SceneSummaryPayload,
} from '../mc/aiTools';
import { routeOfflineCommand } from '../mc/offlineRouter';
import { apiUrl } from '../config/api';

interface GroundedSource {
  url: string;
  title?: string;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  engine?: 'offline' | 'cloud';
  confidence?: number;
  appliedLabels?: string[];
  sources?: GroundedSource[];
  webSearchStatus?: 'used' | 'quota_limited' | 'skipped';
  error?: boolean;
  retryPrompt?: string;
}

interface AiAssistantTabProps {
  sceneSummary: SceneSummaryPayload;
  onApplyActions: (actions: AiBuilderAction[]) => string[];
  onUndo: () => void;
  canUndo: boolean;
}

const STARTER_PROMPTS = [
  { label: 'Build playable survival hex base', prompt: 'Build a playable survival hex base' },
  { label: 'Build a Nordic village (offline)', prompt: 'Build a nordic village' },
  { label: 'Check my base balance', prompt: 'Check my base' },
  { label: 'Scan player bases & design', prompt: 'Scan popular player-built Minecraft survival bases online and design an inspired fortress on my hex base' },
];

const INITIAL_MESSAGE: ChatEntry = {
  id: 'welcome',
  role: 'assistant',
  engine: 'offline',
  text: 'Every structure now includes open walkable doors, interior stairs, chests, crafting stations, furnaces, and level-30 enchanting. Try "Build a playable survival hex base" or ask the Cloud Architect to design a custom theme!',
};

const CONFIDENCE_AUTO_THRESHOLD = 0.78;

function sanitizeClientSources(raw: unknown): GroundedSource[] {
  if (!Array.isArray(raw)) return [];
  const out: GroundedSource[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as { url?: unknown; title?: unknown };
    if (typeof rec.url !== 'string') continue;
    try {
      const parsed = new URL(rec.url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
      out.push({
        url: parsed.toString(),
        title: typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim().slice(0, 72) : parsed.hostname,
      });
    } catch {
      // ignore invalid URL
    }
  }
  return out;
}

export function AiAssistantTab({
  sceneSummary,
  onApplyActions,
  onUndo,
  canUndo,
}: AiAssistantTabProps) {
  const [routingMode, setRoutingMode] = useState<AiRoutingMode>('auto');
  const [isOnline, setIsOnline] = useState<boolean>(
    () => (typeof navigator !== 'undefined' ? navigator.onLine : true)
  );
  const [messages, setMessages] = useState<ChatEntry[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const appendMessage = (entry: ChatEntry) => {
    setMessages((prev) => [...prev.slice(-39), entry]);
  };

  const executeOffline = (prompt: string) => {
    const result = routeOfflineCommand(prompt, sceneSummary);
    const appliedLabels =
      result.handled && result.actions.length > 0
        ? onApplyActions(result.actions)
        : [];

    appendMessage({
      id: `a_local_${Date.now()}`,
      role: 'assistant',
      engine: 'offline',
      confidence: result.confidence,
      text: result.reply,
      appliedLabels,
    });
  };

  const executeCloud = async (prompt: string) => {
    const historyPayload = messages
      .filter((m) => !m.error && m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const response = await fetch(apiUrl('/api/ai/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: prompt,
        scene: sceneSummary,
        history: historyPayload,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      reply?: string;
      actions?: unknown;
      sources?: unknown;
      webSearchStatus?: 'used' | 'quota_limited' | 'skipped';
      error?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'Could not reach Cloud Architect right now.');
    }

    const actions = validateAiActions(data.actions);
    const sources = sanitizeClientSources(data.sources);
    const appliedLabels = actions.length > 0 ? onApplyActions(actions) : [];

    appendMessage({
      id: `a_cloud_${Date.now()}`,
      role: 'assistant',
      engine: 'cloud',
      text: data.reply?.trim() || 'Updated your 3D build.',
      appliedLabels,
      sources,
      webSearchStatus: data.webSearchStatus,
    });
  };

  const handleSend = async (rawText?: string, forceOffline = false) => {
    const prompt = (rawText ?? input).trim();
    if (!prompt || busy) return;

    if (!forceOffline) {
      setInput('');
      appendMessage({
        id: `u_${Date.now()}`,
        role: 'user',
        text: prompt,
      });
    }

    if (forceOffline || routingMode === 'offline') {
      executeOffline(prompt);
      return;
    }

    if (routingMode === 'auto') {
      const localCheck = routeOfflineCommand(prompt, sceneSummary);
      if (localCheck.handled && localCheck.confidence >= CONFIDENCE_AUTO_THRESHOLD) {
        const appliedLabels =
          localCheck.actions.length > 0 ? onApplyActions(localCheck.actions) : [];
        appendMessage({
          id: `a_local_${Date.now()}`,
          role: 'assistant',
          engine: 'offline',
          confidence: localCheck.confidence,
          text: localCheck.reply,
          appliedLabels,
        });
        return;
      }

      if (!isOnline) {
        executeOffline(prompt);
        return;
      }
    }

    if (!isOnline) {
      appendMessage({
        id: `err_${Date.now()}`,
        role: 'assistant',
        engine: 'cloud',
        error: true,
        text: 'You appear to be offline. Try running this command with the Offline engine or reconnect to use Cloud Architect.',
        retryPrompt: prompt,
      });
      return;
    }

    setBusy(true);
    try {
      await executeCloud(prompt);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cloud request failed.';
      appendMessage({
        id: `err_${Date.now()}`,
        role: 'assistant',
        engine: 'cloud',
        error: true,
        text: msg,
        retryPrompt: prompt,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#10161C]">
      {/* Mode Switcher Bar */}
      <div className="shrink-0 px-3 py-1.5 border-b border-[#1F2933] flex items-center justify-between gap-2 bg-[#0E1318]">
        <div
          role="group"
          aria-label="AI routing mode"
          className="inline-flex items-center p-0.5 bg-[#0B0F13] border border-[#232E38] rounded-md"
        >
          {(
            [
              ['auto', 'Auto', Sparkles],
              ['offline', 'Offline', Cpu],
              ['online', 'Online', Cloud],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = routingMode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setRoutingMode(id)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? id === 'offline'
                      ? 'bg-[#212B35] text-[#4AC4D6]'
                      : 'bg-[#212B35] text-[#E59A38]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-medium ${
              isOnline ? 'text-[#3FB984]' : 'text-[#E59A38]'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3 h-3" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3 h-3" aria-hidden="true" />
            )}
            {isOnline ? 'Online' : 'Offline'}
          </span>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([INITIAL_MESSAGE])}
              aria-label="Clear chat history"
              title="Clear chat"
              className="p-1 text-[#7D8F9F] hover:text-[#F1F5F8] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto min-h-0 px-3 py-3 space-y-2.5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#22303D] text-[#F1F5F8] border border-[#2F4152]'
                    : msg.error
                    ? 'bg-[#2A191B] text-[#F4B8BE] border border-[#5B2E34]'
                    : 'bg-[#141C24] text-[#DCE6EF] border border-[#232E38]'
                }`}
              >
                {!isUser && msg.engine && (
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide ${
                        msg.engine === 'offline' ? 'text-[#4AC4D6]' : 'text-[#E59A38]'
                      }`}
                    >
                      {msg.engine === 'offline' ? (
                        <>
                          <Cpu className="w-2.5 h-2.5" aria-hidden="true" />
                          Local Tool Engine
                        </>
                      ) : (
                        <>
                          <Cloud className="w-2.5 h-2.5" aria-hidden="true" />
                          Cloud Architect
                        </>
                      )}
                    </span>
                  </div>
                )}

                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.appliedLabels && msg.appliedLabels.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[#232E38] flex flex-wrap items-center gap-1">
                    {msg.appliedLabels.map((lbl, idx) => (
                      <span
                        key={`${lbl}_${idx}`}
                        className="px-1.5 py-0.5 text-[10px] font-mono bg-[#0E1318] border border-[#2B3A47] text-[#F2AD4E] rounded"
                      >
                        {lbl}
                      </span>
                    ))}
                    {canUndo && (
                      <button
                        type="button"
                        onClick={onUndo}
                        className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-[#9DB0C2] hover:text-white cursor-pointer"
                      >
                        <Undo2 className="w-2.5 h-2.5" aria-hidden="true" />
                        Undo
                      </button>
                    )}
                  </div>
                )}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[#232E38] space-y-1">
                    <div className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-[#8CA0B2]">
                      <Globe className="w-2.5 h-2.5" aria-hidden="true" />
                      Style inspiration scanned
                    </div>
                    <div className="flex flex-col gap-1">
                      {msg.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[10px] text-[#4AC4D6] hover:text-[#7CD7E5] hover:underline truncate"
                        >
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{src.title || src.url}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {msg.webSearchStatus === 'quota_limited' && (!msg.sources || msg.sources.length === 0) && (
                  <div className="mt-2 pt-1.5 border-t border-[#232E38] text-[10px] text-[#8CA0B2]">
                    Live web search quota reached on this key — designed using learned player-build styles.
                  </div>
                )}

                {msg.error && msg.retryPrompt && (
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSend(msg.retryPrompt, true)}
                      className="px-2 py-1 text-[11px] font-medium text-[#4AC4D6] bg-[#0E1318] border border-[#2E4250] rounded hover:border-[#4AC4D6] cursor-pointer"
                    >
                      Try Offline
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {busy && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#141C24] border border-[#232E38] text-xs text-[#E59A38]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Scanning player builds & designing…
            </div>
          </div>
        )}

        {messages.length <= 2 && !busy && (
          <div className="pt-1 space-y-1.5">
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#738596]">
              Quick prompts
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void handleSend(item.prompt)}
                  className="w-full text-left px-2.5 py-1.5 text-[11px] text-[#C8D4E0] bg-[#0E1318] border border-[#232E38] rounded-md hover:border-[#E59A38]/55 hover:text-white transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="shrink-0 px-2.5 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-[#1F2933] bg-[#0B0F13]"
      >
        <div className="flex items-end gap-2 p-1.5 pl-3 rounded-xl bg-[#141C24] border border-[#2A3744] focus-within:border-[#E59A38] focus-within:ring-2 focus-within:ring-[#E59A38]/25 transition-colors">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={
              routingMode === 'offline'
                ? 'e.g. add 2 deepslate towers'
                : 'Type a build command…'
            }
            aria-label="Ask AI builder"
            maxLength={600}
            className="flex-1 min-w-0 max-h-24 py-1.5 bg-transparent text-base sm:text-xs leading-snug text-[#F1F5F8] placeholder-[#6B7E8F] resize-none focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label="Send message to AI builder"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
