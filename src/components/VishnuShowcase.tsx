import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  Copy,
  HeartHandshake,
  Pause,
  Play,
  Shield,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { formatDialogueLine, type DialogueLang } from '../mc/kaliyaNaag';
import {
  SURYAPUTRA_PIECES,
  SURYAPUTRA_POWERS,
  VISHNU_ANIM_STATES,
  VISHNU_ATTACKS,
  VISHNU_BASE_DMG,
  VISHNU_BASE_HP,
  VISHNU_DIALOGUES,
  VISHNU_ENTITY_ID,
  VISHNU_PHASES,
  VISHNU_REST_QUEST_TICKS,
  type VishnuAnimPreviewId,
} from '../mc/vishnu';
import { renderSuryaputraPieceIconBytes } from '../mc/vishnuTexture';
import { BossInspectModal } from './BossInspectModal';
import type { BossInspectTargetId } from '../mc/bedrockPreviewParser';

interface VishnuShowcaseProps {
  lang: DialogueLang;
  previewPlayerName: string;
  onPreviewPlayerNameChange: (name: string) => void;
  completedLevel: number;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  initialFocus?: 'vishnu' | 'suryaputra_armour';
}

type VishnuDialogueTab =
  | 'signature_low_hp'
  | 'start'
  | 'midgame'
  | 'final_phase'
  | 'victory'
  | 'rest_complete';

const VOICE_CLIPS = [
  {
    id: 'parth_long',
    src: '/assets/aistudio/VID_20261227_015556_740_d0f27704.mp3',
    triggerLabelEn: 'Triggers when Player HP ≤ 55%',
    triggerLabelHi: 'खिलाड़ी HP ≤ 55% होने पर बजता है',
    titleEn: 'Gita Counsel — Full Hindi Voice (48s)',
    titleHi: 'गीता उपदेश — पूर्ण हिन्दी आवाज़ (48s)',
    captionEn: 'Full dramatic dialogue bundled inside .mcaddon as sounds/bs_vishnu/parth_long.ogg',
    captionHi: 'ऐड-ऑन में sounds/bs_vishnu/parth_long.ogg के रूप में शामिल',
  },
  {
    id: 'parth_short',
    src: '/assets/aistudio/9971490a-5490-4b83-bd65-0fb917b90270_2162d3cf.mp3',
    triggerLabelEn: 'Triggers when Player HP ≤ 30%',
    triggerLabelHi: 'खिलाड़ी HP ≤ 30% होने पर बजता है',
    titleEn: 'Stand Up, Parth! — Hindi Voice (15s)',
    titleHi: 'ये नपुंसकता तुम्हें शोभा नहीं देती, पार्थ! (15s)',
    captionEn: 'Bundled inside .mcaddon as sounds/bs_vishnu/parth_short.ogg',
    captionHi: 'ऐड-ऑन में sounds/bs_vishnu/parth_short.ogg के रूप में शामिल',
  },
] as const;

const SACRED_ARMS = [
  {
    posEn: 'Upper Right',
    posHi: 'ऊपरी दायाँ हाथ',
    itemEn: 'Sudarshana Chakra',
    itemHi: 'सुदर्शन चक्र',
    accent: '#FDE047',
  },
  {
    posEn: 'Upper Left',
    posHi: 'ऊपरी बायाँ हाथ',
    itemEn: 'Panchajanya Conch',
    itemHi: 'पाञ्चजन्य शंख',
    accent: '#93C5FD',
  },
  {
    posEn: 'Lower Right',
    posHi: 'निचला दायाँ हाथ',
    itemEn: 'Pink Lotus',
    itemHi: 'कमल पुष्प',
    accent: '#F9A8D4',
  },
  {
    posEn: 'Lower Left',
    posHi: 'निचला बायाँ हाथ',
    itemEn: 'Kaumodaki Mace',
    itemHi: 'कौमोदकी गदा',
    accent: '#FBBF24',
  },
] as const;

export function VishnuShowcase({
  lang,
  previewPlayerName,
  onPreviewPlayerNameChange,
  completedLevel,
  copiedKey,
  onCopy,
  initialFocus = 'vishnu',
}: VishnuShowcaseProps) {
  const [selectedPhase, setSelectedPhase] = useState<1 | 2 | 3>(1);
  const [animState, setAnimState] = useState<VishnuAnimPreviewId>('idle');
  const [dialogueTab, setDialogueTab] = useState<VishnuDialogueTab>('signature_low_hp');
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [inspectTarget, setInspectTarget] = useState<BossInspectTargetId | null>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  // Render crisp pixel data URLs for each Suryaputra armour piece icon lazily in browser
  const [pieceIconUrls, setPieceIconUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let active = true;
    const urls: string[] = [];
    Promise.all(
      SURYAPUTRA_PIECES.map(async (p) => {
        const bytes = await renderSuryaputraPieceIconBytes(p.slot);
        const url = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'image/png' }));
        urls.push(url);
        return [p.slot, url] as const;
      })
    )
      .then((pairs) => {
        if (!active) return;
        const map: Record<string, string> = {};
        for (const [k, u] of pairs) map[k] = u;
        setPieceIconUrls(map);
      })
      .catch(() => {});
    return () => {
      active = false;
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, []);

  const toggleVoiceClip = (clipId: string) => {
    const el = audioRefs.current[clipId];
    if (!el) return;
    if (playingClipId === clipId) {
      el.pause();
      setPlayingClipId(null);
      return;
    }
    for (const [otherId, otherEl] of Object.entries(audioRefs.current)) {
      if (otherId !== clipId && otherEl) {
        otherEl.pause();
        otherEl.currentTime = 0;
      }
    }
    el.play()
      .then(() => setPlayingClipId(clipId))
      .catch(() => setPlayingClipId(null));
  };

  const activePhase = VISHNU_PHASES.find((p) => p.phase === selectedPhase) ?? VISHNU_PHASES[0];
  const visibleAttacks = VISHNU_ATTACKS.filter((a) => a.phaseUnlock <= selectedPhase);

  return (
    <div className="space-y-4">
      {/* Header Card for Lord Vishnu (Final Boss 04) */}
      {initialFocus === 'vishnu' && (
        <div className="rounded-xl border border-[#FBBF24]/45 bg-gradient-to-b from-[#0E1B33] via-[#0B1426] to-[#080E1A] p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono text-[#FDE68A]">
                <span>{VISHNU_ENTITY_ID}</span>
                <span>·</span>
                <span>{VISHNU_BASE_HP} HP</span>
                <span>·</span>
                <span>{VISHNU_BASE_DMG} DMG</span>
                <span>·</span>
                <span>Lv.{completedLevel}/10</span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#FEF9C3]">
                {lang === 'hi'
                  ? 'अंतिम बॉस 04: भगवान विष्णु — अनंत पालक'
                  : 'Final Boss 04: Lord Vishnu — The Eternal Preserver'}
              </h2>
              <p className="text-xs text-[#BFDBFE] leading-relaxed">
                {lang === 'hi'
                  ? 'सौम्य नील वर्ण, किरीट मुकुट, मोरपंख, वैजयंती माला, सुनहरा प्रभामंडल और ठीक 4 दिव्य भुजाएँ — सुदर्शन चक्र, पाञ्चजन्य शंख, कमल और कौमोदकी गदा।'
                  : 'Serene royal-blue complexion, Kiritamukuta crown with peacock feather, Vaijayanti garland, multi-ring golden mandala halo, and exactly 4 articulated arms.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectTarget('vishnu')}
              className="px-3 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#110D04] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'hi' ? '3D मॉडल व एनिमेशन देखें' : 'Inspect 3D Model'}</span>
            </button>
          </div>

          {/* 4 Permanent Sacred Arms */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SACRED_ARMS.map((arm) => (
              <div
                key={arm.itemEn}
                className="rounded-lg border border-[#1E3A5F] bg-[#0A1324] px-2.5 py-2 space-y-0.5"
              >
                <div className="text-[10px] text-[#93C5FD]">
                  {lang === 'hi' ? arm.posHi : arm.posEn}
                </div>
                <div className="text-xs font-semibold truncate" style={{ color: arm.accent }}>
                  {lang === 'hi' ? arm.itemHi : arm.itemEn}
                </div>
              </div>
            ))}
          </div>

          {/* Real Voiced Hindi Battle Dialogue Players */}
          <div className="rounded-lg border border-[#F59E0B]/40 bg-[#14101C] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
                <Volume2 className="w-4 h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? 'असली हिन्दी आवाज़ संवाद (हारने की स्थिति में)'
                    : 'Real Hindi Voice Lines (Play When Player Is Losing)'}
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#FCD34D]">Bundled in .mcaddon (.ogg)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {VOICE_CLIPS.map((clip) => {
                const isPlaying = playingClipId === clip.id;
                return (
                  <div
                    key={clip.id}
                    className="rounded-lg border border-[#3B2E14] bg-[#0D0B12] p-2.5 flex items-center gap-2.5"
                  >
                    <audio
                      ref={(el) => {
                        audioRefs.current[clip.id] = el;
                      }}
                      src={clip.src}
                      preload="metadata"
                      onEnded={() => setPlayingClipId((cur) => (cur === clip.id ? null : cur))}
                    />
                    <button
                      type="button"
                      onClick={() => toggleVoiceClip(clip.id)}
                      aria-label={isPlaying ? 'Pause dialogue' : 'Play dialogue'}
                      className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
                        isPlaying
                          ? 'bg-[#F59E0B] text-[#110D04]'
                          : 'bg-[#291F0B] border border-[#F59E0B]/55 text-[#FDE047] hover:bg-[#3A2B0E]'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs font-semibold text-[#FEF3C7] truncate">
                        {lang === 'hi' ? clip.titleHi : clip.titleEn}
                      </div>
                      <div className="text-[10px] text-[#FBBF24]">
                        {lang === 'hi' ? clip.triggerLabelHi : clip.triggerLabelEn}
                      </div>
                      <div className="text-[9.5px] text-[#94A3B8] truncate">
                        {lang === 'hi' ? clip.captionHi : clip.captionEn}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3 Phases & 6 Animation States */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {VISHNU_PHASES.map((p) => {
              const active = selectedPhase === p.phase;
              return (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() => setSelectedPhase(p.phase)}
                  className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#13284A] border-[#FBBF24]/75'
                      : 'bg-[#091221] border-[#1D3252] hover:border-[#335280]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span style={{ color: p.accentHex }}>Phase {p.phase}</span>
                    <span className="text-[#93C5FD]">{p.hpRange}</span>
                  </div>
                  <div className="text-xs font-bold text-[#FEF9C3] mt-0.5">
                    {lang === 'hi' ? p.nameHi : p.nameEn}
                  </div>
                  <div className="text-[10px] text-[#CBD5E1] mt-1 leading-snug">
                    {lang === 'hi' ? p.behaviorHi : p.behaviorEn}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {VISHNU_ANIM_STATES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setAnimState(st.id)}
                className={`px-2.5 py-1 rounded-md border text-[10.5px] font-medium cursor-pointer transition-colors ${
                  animState === st.id
                    ? 'border-[#FBBF24] bg-[#F59E0B]/20 text-[#FEF3C7]'
                    : 'border-[#1E3A5F] bg-[#081221] text-[#BFDBFE] hover:bg-[#10203A]'
                }`}
              >
                {lang === 'hi' ? st.nameHi : st.nameEn}
              </button>
            ))}
          </div>

          {/* 8 Divine Attacks Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#FEF9C3]">
                {lang === 'hi'
                  ? `चरण ${activePhase.phase} तक के दिव्य प्रहार (${visibleAttacks.length}/8)`
                  : `Divine Attacks up to Phase ${activePhase.phase} (${visibleAttacks.length}/8)`}
              </span>
              <span className="text-[10px] text-[#93C5FD]">
                {lang === 'hi' ? 'स्पष्ट संकेत व विश्राम अंतराल' : 'Telegraphed safe lanes & pauses'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {visibleAttacks.map((atk) => (
                <div
                  key={atk.id}
                  className="rounded-lg border border-[#1B3357] bg-[#07101E] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#FDE68A]">
                      {lang === 'hi' ? atk.nameHi : atk.nameEn}
                    </span>
                    <span className="text-[10px] font-mono text-[#93C5FD]">
                      P{atk.phaseUnlock} · {atk.cooldownSec}s · {atk.rangeBlocks}m
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#CBD5E1] leading-snug">
                    {lang === 'hi' ? atk.summaryHi : atk.summaryEn}
                  </p>
                  <p className="text-[10px] text-[#7DD3FC]">
                    <span className="font-semibold">
                      {lang === 'hi' ? 'बचाव: ' : 'Counter: '}
                    </span>
                    {lang === 'hi' ? atk.counterplayHi : atk.counterplayEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Devanagari Hindi + English Dialogue Script */}
          <div className="rounded-lg border border-[#1E3A5F] bg-[#060E1B] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['signature_low_hp', 'Low HP', 'कम HP'],
                    ['start', 'Start', 'आरंभ'],
                    ['midgame', 'Phase 2', 'चरण 2'],
                    ['final_phase', 'Vishvarupa', 'विश्वरूप'],
                    ['victory', 'Victory', 'विजय'],
                    ['rest_complete', 'After 2 Days', '2 दिन बाद'],
                  ] as const
                ).map(([tabId, labelEn, labelHi]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setDialogueTab(tabId)}
                    className={`px-2 py-1 rounded text-[10.5px] font-medium border cursor-pointer transition-colors ${
                      dialogueTab === tabId
                        ? 'border-[#FBBF24] bg-[#F59E0B]/20 text-[#FEF3C7]'
                        : 'border-[#1E3A5F] text-[#93C5FD] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {lang === 'hi' ? labelHi : labelEn}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-[10.5px] text-[#93C5FD]">
                <span>{lang === 'hi' ? 'नाम:' : 'Name:'}</span>
                <input
                  type="text"
                  value={previewPlayerName}
                  onChange={(e) => onPreviewPlayerNameChange(e.target.value)}
                  maxLength={20}
                  className="w-24 rounded bg-[#0C182C] border border-[#1E3A5F] px-1.5 py-0.5 text-[10.5px] text-[#FEF9C3]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              {VISHNU_DIALOGUES[dialogueTab].map((line, idx) => (
                <div
                  key={`${dialogueTab}-${idx}`}
                  className="rounded-md bg-[#040914] border border-[#162C4D] px-3 py-2 text-xs leading-relaxed"
                >
                  <span className="font-semibold mr-2 text-[#FBBF24]">
                    {lang === 'hi' ? 'भगवान विष्णु' : 'Lord Vishnu'}:
                  </span>
                  <span className="text-[#FEF9C3]">
                    {formatDialogueLine(line, lang, previewPlayerName)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Non-Lethal Ending + 48,000-tick Rest Quest Strip */}
          <div className="rounded-lg border border-[#FCD34D]/35 bg-[#1B1609] px-3.5 py-2.5 flex items-start gap-2.5">
            <HeartHandshake className="w-4 h-4 text-[#FCD34D] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-[11px] text-[#FEF9C3] leading-snug">
              <span className="font-semibold text-[#FDE047]">
                {lang === 'hi'
                  ? 'निःहिंसक समाप्ति — विश्वरूप दर्शन और 2 दिन का विश्राम:'
                  : 'Non-Lethal Ending — Vishvarupa Darshan & Two-Day Rest:'}
              </span>{' '}
              {lang === 'hi'
                ? `भगवान विष्णु कभी मारे नहीं जाते। वे विश्वरूप दर्शन दिखाकर शांत चार-भुजा रूप में लौटते हैं, वैष्णव मुद्रा (रैंक V) और पूरा सूर्यपुत्र कवच एक बार प्रदान करते हैं, और सुरक्षित वापसी के बाद ${VISHNU_REST_QUEST_TICKS.toLocaleString()} टिक्स (2 Minecraft दिन) का विश्राम संदेश आरंभ करते हैं।`
                : `Lord Vishnu is never killed. After the Vishvarupa Darshan reveal, he returns to his calm 4-arm form, awards the Vaishnava Seal (Rank V) and full Suryaputra Armour set ONCE, saves your return location, teleports you near spawn, and starts the persistent ${VISHNU_REST_QUEST_TICKS.toLocaleString()}-tick (2 Minecraft days) rest quest.`}
            </div>
          </div>

          {/* Commands */}
          <div className="grid grid-cols-1 gap-2">
            {[
              {
                cmd: '/function bs_chakra/complete_level_vaishnava',
                label: lang === 'hi' ? 'वैष्णव लेवल +1 (10 पर भगवान विष्णु प्रकट)' : 'Advance Vaishnava level (+1 to Lv.10)',
              },
              {
                cmd: '/function bs_chakra/spawn_vishnu',
                label: lang === 'hi' ? 'भगवान विष्णु को बुलाएँ (केवल Lv.10 के बाद)' : 'Spawn Lord Vishnu (after Lv.10)',
              },
              {
                cmd: '/function bs_chakra/surya_tej',
                label: lang === 'hi' ? 'सूर्य तेज आभा (सूर्यपुत्र शक्ति)' : 'Trigger Surya Tej solar aura',
              },
              {
                cmd: '/function bs_chakra/karna_kavach',
                label: lang === 'hi' ? 'कर्ण कवच सुरक्षा ढाल (सूर्यपुत्र शक्ति)' : 'Trigger Karna Kavach divine shield',
              },
              {
                cmd: '/function bs_chakra/daanveer_blessing',
                label: lang === 'hi' ? 'दानवीर आशीर्वाद स्वास्थ्य लाभ (सूर्यपुत्र शक्ति)' : "Trigger Daanveer's Blessing restoration",
              },
              {
                cmd: '/function bs_chakra/rath_chakra',
                label: lang === 'hi' ? 'रथ चक्र सूर्य विस्फोट (सूर्यपुत्र शक्ति)' : 'Trigger Rath Chakra solar burst',
              },
              {
                cmd: '/function bs_chakra/solar_radiance',
                label: lang === 'hi' ? 'सूर्य प्रभा दुर्बल तरंग (सूर्यपुत्र शक्ति)' : 'Trigger Solar Radiance sunburst weaken',
              },
            ].map((item) => (
              <button
                key={item.cmd}
                type="button"
                onClick={() => onCopy(item.cmd, item.cmd)}
                className="rounded-md border border-[#1E3A5F] bg-[#081529] hover:bg-[#102340] px-2.5 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] text-[#FDE68A]">{item.label}</div>
                  <code className="block text-[10.5px] font-mono text-[#E0F2FE] break-all">
                    {item.cmd}
                  </code>
                </div>
                {copiedKey === item.cmd ? (
                  <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Suryaputra Armour Showcase ("The Divine Armour of Karna") */}
      <div className="rounded-xl border border-[#F59E0B]/50 bg-gradient-to-b from-[#1E1308] via-[#120C06] to-[#0A0806] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-[#FBBF24]">
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {lang === 'hi'
                  ? 'भगवान विष्णु का परम वरदान · पौराणिक कवच सेट'
                  : "Lord Vishnu's Reward · The Divine Armour of Karna"}
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#FEF3C7]">
              {lang === 'hi' ? 'सूर्यपुत्र कवच (Suryaputra Armour)' : 'Suryaputra Armour'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setInspectTarget('suryaputra_armour')}
            className="px-3 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#110D04] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Box className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'hi' ? '3D कवच देखें' : 'Inspect 3D Armour'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3.5 items-stretch">
          {/* User's official Suryaputra Armour concept sheet */}
          <div className="lg:col-span-2 rounded-lg overflow-hidden border border-[#F59E0B]/35 bg-[#090604] flex items-center justify-center">
            <img
              src="/assets/aistudio/file_0000000039909211b875242a71a0adbe_0653fc9e.png"
              alt="Suryaputra Armour official design sheet"
              className="w-full h-full object-cover max-h-[300px]"
            />
          </div>

          {/* 4 Pieces + 5 Divine Powers */}
          <div className="lg:col-span-3 flex flex-col gap-3">
            {/* 4 Armour Pieces */}
            <div className="grid grid-cols-2 gap-2">
              {SURYAPUTRA_PIECES.map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onCopy(`/give @s ${piece.id}`, piece.id)}
                  className="rounded-lg border border-[#452C0D] bg-[#160E05] hover:bg-[#221608] p-2 flex items-center gap-2 text-left transition-colors cursor-pointer"
                >
                  {pieceIconUrls[piece.slot] ? (
                    <img
                      src={pieceIconUrls[piece.slot]}
                      alt={piece.nameEn}
                      className="w-9 h-9 shrink-0"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : (
                    <Shield className="w-7 h-7 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-[#FEF3C7] truncate">
                      {piece.nameEn}
                    </div>
                    <div className="text-[10px] font-mono text-[#FBBF24]">
                      +{piece.protection} DEF · {piece.durability} DUR
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* 5 Legendary Divine Powers */}
            <div className="rounded-lg border border-[#F59E0B]/35 bg-[#100A04] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FDE68A]">
                <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? 'पाँच दिव्य सूर्य शक्तियाँ (कर्ण व सूर्य देव से प्रेरित)'
                    : 'Five Legendary Divine Powers (Inspired by Karna & Surya Dev)'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {SURYAPUTRA_POWERS.map((pw) => (
                  <div
                    key={pw.id}
                    className="rounded-md border border-[#3B250A] bg-[#171006] px-2.5 py-1.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold" style={{ color: pw.accentHex }}>
                        {pw.nameEn}
                      </span>
                      <span className="text-[9px] text-[#D6D3D1]">{pw.subtitleEn}</span>
                    </div>
                    <p className="text-[10px] text-[#E7E5E4] leading-snug">
                      {lang === 'hi' ? pw.effectHi : pw.effectEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {inspectTarget && (
        <BossInspectModal
          initialTarget={inspectTarget}
          lang={lang}
          onClose={() => setInspectTarget(null)}
        />
      )}
    </div>
  );
}
