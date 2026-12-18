import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileWarning, Shield } from 'lucide-react';
import { synth } from '../game/sound';

interface CrackLabToolProps {
  solved: boolean;
  decisionMade: string | null;
  onComplete: (decision: 'quarantine' | 'leak' | 'hijack') => void;
}

const STRING_SAMPLES = [
  {
    id: 'str-1',
    offset: '0x0041A0',
    value: 'd3d12_renderer_init() -> viewport_scale=1.0',
    tag: 'Graphics engine stub',
    malicious: false,
    note: 'Standard DirectX-style renderer symbol. Nothing suspicious here.',
  },
  {
    id: 'str-2',
    offset: '0x0048C4',
    value: 'xor(browser_cookies + wallet_seed, 0x5A) -> POST 185.220.101.44:4444/beacon',
    tag: 'Encoded exfiltration routine',
    malicious: true,
    note: 'Confirmed infostealer dropper! Uses XOR obfuscation to hide stolen credentials before beaconing to port 4444.',
  },
  {
    id: 'str-3',
    offset: '0x0052E8',
    value: 'audio_mixer_load("vice_noir_radio.bank")',
    tag: 'Audio asset loader',
    malicious: false,
    note: 'Normal asset bank lookup string.',
  },
  {
    id: 'str-4',
    offset: '0x0060F0',
    value: 'ui_font_fallback("sans-serif")',
    tag: 'UI routine',
    malicious: false,
    note: 'Safe font configuration entry.',
  },
];

export function CrackLabTool({ solved, decisionMade, onComplete }: CrackLabToolProps) {
  const [hashChecked, setHashChecked] = useState(solved);
  const [selectedStr, setSelectedStr] = useState<string | null>(solved ? 'str-2' : null);
  const [stealerFound, setStealerFound] = useState(solved);
  const [hexKey, setHexKey] = useState(solved ? '5A' : '');
  const [xorVerified, setXorVerified] = useState(solved);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleInspectString = (id: string, malicious: boolean, note: string) => {
    setSelectedStr(id);
    if (malicious) {
      setStealerFound(true);
      synth.playChime('success');
      setFeedback(note);
    } else {
      synth.playChime('ui');
      setFeedback(note);
    }
  };

  const handleVerifyXor = () => {
    if (hexKey.trim().toUpperCase().replace(/^0X/, '') === '5A') {
      setXorVerified(true);
      synth.playChime('success');
      setFeedback('XOR key 0x5A verified. Decoded C2 URL: http://185.220.101.44:4444/beacon');
    } else {
      synth.playChime('warn');
      setFeedback('Key mismatch. Look closely at the second parameter inside xor(..., 0x__).');
    }
  };

  const readyToDecide = hashChecked && stealerFound && xorVerified;

  return (
    <div className="flex flex-col gap-4">
      {/* Dossier Header Banner using generated artwork */}
      <div className="relative rounded-lg overflow-hidden border border-white/10 bg-[#0B0F14]">
        <img
          src="/src/assets/images/vicenoir_dossier_art_1797629250635.jpg"
          alt="Vice Noir midnight coastal highway artwork"
          referrerPolicy="no-referrer"
          className="w-full h-36 object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/65 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono text-[#FBBF24]">
              Fictional Malware Triage Lab · Sandbox Only
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFC]">
              Vice Noir VI — Pirated Crack Analysis
            </h3>
          </div>
          <div className="text-xs font-mono text-[#CBD5E1]">
            {solved ? 'Analysis Complete' : `${[hashChecked, stealerFound, xorVerified].filter(Boolean).length}/3 checks`}
          </div>
        </div>
      </div>

      {/* Step 1: SHA-256 Checksum Comparison */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-[#F8FAFC]">1. Verify SHA-256 Integrity Hash</h4>
          </div>
          {hashChecked && (
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Mismatch flagged
            </span>
          )}
        </div>
        <div className="grid gap-1.5 font-mono text-xs bg-[#0B0F14] border border-white/5 rounded p-3 tabular-nums break-all">
          <div className="text-[#8B99AA]">
            Claimed: <span className="text-[#CBD5E1]">9f8a7c12e4b09911a084c2d8f03e3b4</span>
          </div>
          <div className="text-[#8B99AA]">
            Actual:  <span className="text-[#F87171]">2d19be0477fa109c3b81de441027a11</span>
          </div>
        </div>
        {!hashChecked && (
          <button
            type="button"
            onClick={() => {
              setHashChecked(true);
              synth.playChime('warn');
              setFeedback('SHA-256 mismatch confirmed. Never execute an unsigned crack with an altered checksum.');
            }}
            className="px-3.5 py-2 rounded bg-[#F59E0B] hover:bg-[#D97706] text-[#110C02] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Flag Tampered Checksum
          </button>
        )}
      </div>

      {/* Step 2: Static String Inspection */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-[#F8FAFC]">2. Locate Hidden Trojan Dropper String</h4>
          {stealerFound && (
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Isolated
            </span>
          )}
        </div>
        <p className="text-xs text-[#8B99AA]">
          Inspect extracted strings from <span className="font-mono text-[#CBD5E1]">ViceNoir_Crack_Installer.sim</span> and click the malicious payload routine.
        </p>
        <div className="space-y-1.5">
          {STRING_SAMPLES.map((s) => {
            const active = selectedStr === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleInspectString(s.id, s.malicious, s.note)}
                className={`w-full text-left px-3 py-2.5 rounded border font-mono text-xs transition-colors cursor-pointer ${
                  active && s.malicious
                    ? 'bg-[#2B1F0A] border-[#F59E0B]/60 text-[#FDE68A]'
                    : active
                    ? 'bg-[#18212E] border-white/25 text-[#E2E8F0]'
                    : 'bg-[#0B0F14] border-white/5 hover:border-white/20 text-[#94A3B8]'
                }`}
              >
                <span className="text-[#64748B] mr-2">{s.offset}</span>
                <span className="break-all">{s.value}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: XOR Key Extraction */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-[#F8FAFC]">3. Decode Obfuscation Key</h4>
          {xorVerified && (
            <span className="inline-flex items-center gap-1 text-xs font-mono text-[#34D399]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="xor-key-input" className="text-xs text-[#94A3B8]">
            XOR byte used by dropper (hex):
          </label>
          <input
            id="xor-key-input"
            type="text"
            value={hexKey}
            onChange={(e) => setHexKey(e.target.value)}
            placeholder="0x??"
            className="w-24 px-2.5 py-1.5 rounded bg-[#0B0F14] border border-white/15 font-mono text-xs text-[#F8FAFC] focus:outline-none focus:border-[#22C58B]"
          />
          <button
            type="button"
            onClick={handleVerifyXor}
            className="px-3 py-1.5 rounded bg-[#18212E] hover:bg-[#243244] border border-white/10 text-xs font-medium text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Verify Key
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-start gap-2 px-3.5 py-2.5 rounded bg-[#0B0F14] border border-white/10 text-xs text-[#CBD5E1]">
          <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Decision Gate */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#22C58B]" aria-hidden="true" />
          <h4 className="text-sm font-semibold text-[#F8FAFC]">Decide How to Handle the Crack Binary</h4>
        </div>
        {solved && decisionMade ? (
          <p className="text-xs text-[#34D399] font-mono">
            Decision locked: {decisionMade.toUpperCase()}. Act IV unlocked in your terminal.
          </p>
        ) : (
          <div className="grid sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={!readyToDecide}
              onClick={() => onComplete('quarantine')}
              className="px-3 py-2.5 rounded border border-white/10 bg-[#122920] hover:bg-[#173629] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#E2E8F0] transition-colors text-left cursor-pointer"
            >
              <div className="text-[#34D399] font-semibold">Quarantine & Patch</div>
              <div className="text-[#94A3B8] mt-0.5">Warn players & publish clean checksum.</div>
            </button>
            <button
              type="button"
              disabled={!readyToDecide}
              onClick={() => onComplete('leak')}
              className="px-3 py-2.5 rounded border border-white/10 bg-[#18212E] hover:bg-[#223042] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#E2E8F0] transition-colors text-left cursor-pointer"
            >
              <div className="text-[#93C5FD] font-semibold">Leak to CERT</div>
              <div className="text-[#94A3B8] mt-0.5">Expose RACK9’s C2 mirror publicly.</div>
            </button>
            <button
              type="button"
              disabled={!readyToDecide}
              onClick={() => onComplete('hijack')}
              className="px-3 py-2.5 rounded border border-white/10 bg-[#2B1F0A] hover:bg-[#3A290D] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#E2E8F0] transition-colors text-left cursor-pointer"
            >
              <div className="text-[#FBBF24] font-semibold">Hijack Beacon</div>
              <div className="text-[#94A3B8] mt-0.5">Redirect botnet keys to your box.</div>
            </button>
          </div>
        )}
        {!readyToDecide && !solved && (
          <p className="text-[11px] text-[#7C8B9E]">
            Complete steps 1, 2, and 3 above to unlock your containment decision.
          </p>
        )}
      </div>
    </div>
  );
}
