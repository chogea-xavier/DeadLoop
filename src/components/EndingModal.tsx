import { Award, RotateCcw, Terminal } from 'lucide-react';
import type { EndingDefinition, EndingId, PlayerSkills } from '../game/types';
import { ENDINGS } from '../game/world';

interface EndingModalProps {
  ending: EndingDefinition;
  unlockedEndings: EndingId[];
  xp: number;
  trace: number;
  skills: PlayerSkills;
  onPlayAgain: () => void;
  onOpenCli: () => void;
}

const ALL_ENDING_IDS: EndingId[] = [
  'BLACKOUT',
  'GHOST_IN_GRID',
  'SYNDICATE_KING',
  'DOUBLE_AGENT',
];

export function EndingModal({
  ending,
  unlockedEndings,
  xp,
  trace,
  skills,
  onPlayAgain,
  onOpenCli,
}: EndingModalProps) {
  const accentText =
    ending.accent === 'amber'
      ? 'text-[#FBBF24]'
      : ending.accent === 'crimson'
      ? 'text-[#F87171]'
      : 'text-[#22C58B]';

  return (
    <div className="min-h-screen bg-[#090C10] flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-[#0F141B] border border-white/10 rounded-xl p-8 md:p-10 space-y-6">
        <div className="space-y-2">
          <div className={`text-xs font-mono ${accentText}`}>{ending.subtitle}</div>
          <h1 className="text-3xl md:text-4xl font-bold text-[#F8FAFC] tracking-tight">
            {ending.title}
          </h1>
          <div className="text-sm text-[#8B99AA]">
            Archetype: {ending.archetype} · Final Cyber XP: {xp} · Peak Trace: {trace}%
          </div>
        </div>

        <div className="space-y-3 text-[15px] leading-relaxed text-[#CBD5E1] border-y border-white/10 py-6">
          {ending.epilogue.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          <p className="italic text-[#94A3B8] pt-2">{ending.quote}</p>
        </div>

        {/* Unlocked Skills Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
          <div className="p-3 rounded-lg bg-[#0B0F14] border border-white/5">
            <div className="text-[#7C8B9E]">Recon</div>
            <div className="text-base text-[#F8FAFC] font-semibold mt-0.5">{skills.recon}%</div>
          </div>
          <div className="p-3 rounded-lg bg-[#0B0F14] border border-white/5">
            <div className="text-[#7C8B9E]">Malware Triage</div>
            <div className="text-base text-[#F8FAFC] font-semibold mt-0.5">{skills.malware}%</div>
          </div>
          <div className="p-3 rounded-lg bg-[#0B0F14] border border-white/5">
            <div className="text-[#7C8B9E]">Forensics</div>
            <div className="text-base text-[#F8FAFC] font-semibold mt-0.5">{skills.forensics}%</div>
          </div>
          <div className="p-3 rounded-lg bg-[#0B0F14] border border-white/5">
            <div className="text-[#7C8B9E]">Grid Defense</div>
            <div className="text-base text-[#F8FAFC] font-semibold mt-0.5">{skills.defense}%</div>
          </div>
        </div>

        {/* Endings Gallery */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <Award className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
            <span>Endings discovered ({unlockedEndings.length}/4)</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {ALL_ENDING_IDS.map((id) => {
              const def = ENDINGS[id];
              const seen = unlockedEndings.includes(id);
              return (
                <div
                  key={id}
                  className={`px-3 py-2 rounded border text-xs font-mono ${
                    seen
                      ? 'bg-[#122920] border-[#22C58B]/40 text-[#E2E8F0]'
                      : 'bg-[#0B0F14] border-white/5 text-[#64748B]'
                  }`}
                >
                  {seen ? def.title : 'Locked ending'}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenCli}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#18212E] hover:bg-[#223042] border border-white/10 text-[#F8FAFC] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Terminal className="w-4 h-4" aria-hidden="true" />
            Get Local CLI
          </button>
        </div>
      </div>
    </div>
  );
}
