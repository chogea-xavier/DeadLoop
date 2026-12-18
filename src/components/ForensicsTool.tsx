import { useState } from 'react';
import { CheckCircle2, KeyRound, Search } from 'lucide-react';
import { synth } from '../game/sound';

interface ForensicsToolProps {
  solved: boolean;
  onSolved: () => void;
}

const CIPHER_SAMPLE = 'CBFRVQBA_TNGRJNL_2026';

function applyRot13(input: string): string {
  return input.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function safeBase64Decode(input: string): string {
  try {
    return atob(input.trim());
  } catch {
    return '(invalid Base64 input)';
  }
}

export function ForensicsTool({ solved, onSolved }: ForensicsToolProps) {
  const [decoderInput, setDecoderInput] = useState(CIPHER_SAMPLE);
  const [mode, setMode] = useState<'rot13' | 'base64'>('rot13');
  const [ipAnswer, setIpAnswer] = useState(solved ? '185.220.101.44' : '');
  const [tokenAnswer, setTokenAnswer] = useState(solved ? 'POSEIDON_GATEWAY_2026' : '');
  const [message, setMessage] = useState<string | null>(null);

  const decodedOutput =
    mode === 'rot13' ? applyRot13(decoderInput) : safeBase64Decode(decoderInput);

  const expectedToken = applyRot13(CIPHER_SAMPLE);

  const handleSubmit = () => {
    const ipOk = ipAnswer.trim() === '185.220.101.44';
    const tokOk = tokenAnswer.trim().toUpperCase() === expectedToken.toUpperCase();

    if (ipOk && tokOk) {
      synth.playChime('success');
      setMessage('Forensics report verified! Act V (Stage Two) is now unlocked in your terminal.');
      onSolved();
    } else if (!ipOk) {
      synth.playChime('warn');
      setMessage('Check the repeated Failed password & SQLi WAF alert IP in auth.log.');
    } else {
      synth.playChime('warn');
      setMessage(`Decode ${CIPHER_SAMPLE} using ROT13 in the bench above and paste the exact output.`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold text-[#F8FAFC]">Forensics & Cipher Bench</h3>
        <p className="text-xs text-[#8B99AA] mt-0.5">
          Decode intercepted tokens and correlate OmniCorp’s <span className="font-mono text-[#CBD5E1]">auth.log</span> to identify the threat source.
        </p>
      </div>

      {/* Live Encoding Workbench */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#22C58B]" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-[#F8FAFC]">Live Decoder</h4>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-[#0B0F14] border border-white/10 rounded-md">
            <button
              type="button"
              onClick={() => setMode('rot13')}
              className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                mode === 'rot13' ? 'bg-[#1E2938] text-[#F8FAFC]' : 'text-[#8B99AA]'
              }`}
            >
              ROT13
            </button>
            <button
              type="button"
              onClick={() => setMode('base64')}
              className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                mode === 'base64' ? 'bg-[#1E2938] text-[#F8FAFC]' : 'text-[#8B99AA]'
              }`}
            >
              Base64
            </button>
          </div>
        </div>

        <input
          type="text"
          value={decoderInput}
          onChange={(e) => setDecoderInput(e.target.value)}
          aria-label="Encoded text input"
          className="w-full px-3 py-2 rounded bg-[#0B0F14] border border-white/10 font-mono text-xs text-[#E2E8F0] focus:outline-none focus:border-[#22C58B]"
        />
        <div className="flex items-center justify-between gap-3 px-3 py-2 rounded bg-[#0B0F14] border border-white/5 font-mono text-xs">
          <span className="text-[#7C8B9E]">Output:</span>
          <span className="text-[#22C58B] break-all">{decodedOutput}</span>
        </div>
        <div className="text-[11px] text-[#7C8B9E]">
          Try pasting <button type="button" onClick={() => { setMode('base64'); setDecoderInput('WmVyb0J5dGU6Ok9tbmlWYXVsdDo6MTk4NA=='); }} className="text-[#93C5FD] underline cursor-pointer">the hidden .ghost_key Base64 string</button> too. Remember: encoding is not encryption.
        </div>
      </div>

      {/* Auth Log Excerpt */}
      <div className="bg-[#0B0F14] border border-white/10 rounded-lg p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono text-[#8B99AA]">
          <Search className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
          <span>/var/log/auth.log (excerpt)</span>
        </div>
        <pre className="font-mono text-[11px] leading-[1.6] text-[#CBD5E1] overflow-x-auto term-scroll">
{`02:14:22 omni-db  sshd[8821]: Failed password for root  from 185.220.101.44
02:14:23 omni-db  sshd[8821]: Failed password for root  from 185.220.101.44
02:14:24 omni-db  sshd[8821]: Failed password for admin from 185.220.101.44
02:16:40 omni-api waf[901]:   BLOCKED SQLi: " OR 1=1 -- from 185.220.101.44`}
        </pre>
      </div>

      {/* Incident Report Submission */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <h4 className="text-sm font-semibold text-[#F8FAFC]">Verify Incident Findings</h4>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="ip-ans" className="text-xs text-[#94A3B8]">
              Brute-force / SQLi Attacker IP
            </label>
            <input
              id="ip-ans"
              type="text"
              value={ipAnswer}
              onChange={(e) => setIpAnswer(e.target.value)}
              placeholder="e.g. 10.0.0.1"
              className="w-full px-3 py-2 rounded bg-[#0B0F14] border border-white/10 font-mono text-xs text-[#F8FAFC] focus:outline-none focus:border-[#22C58B]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="tok-ans" className="text-xs text-[#94A3B8]">
              Decoded ROT13 Vault Token
            </label>
            <input
              id="tok-ans"
              type="text"
              value={tokenAnswer}
              onChange={(e) => setTokenAnswer(e.target.value)}
              placeholder="Paste decoded output"
              className="w-full px-3 py-2 rounded bg-[#0B0F14] border border-white/10 font-mono text-xs text-[#F8FAFC] focus:outline-none focus:border-[#22C58B]"
            />
          </div>
        </div>

        {solved ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#34D399]">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            Verified — Run `decide` in the terminal for Stage Two.
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="px-4 py-2 rounded bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Submit Findings
          </button>
        )}

        {message && (
          <p className="text-xs text-[#CBD5E1]">{message}</p>
        )}
      </div>
    </div>
  );
}
