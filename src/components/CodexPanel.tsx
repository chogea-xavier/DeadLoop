import { BookOpen, CheckCircle2, Lock } from 'lucide-react';
import type { CodexEntry, PlayerSkills } from '../game/types';

interface CodexPanelProps {
  entries: CodexEntry[];
  unlockedIds: string[];
  xp: number;
  skills: PlayerSkills;
}

function getRank(xp: number): string {
  if (xp >= 700) return 'Principal Incident Responder';
  if (xp >= 450) return 'Senior Threat Analyst';
  if (xp >= 220) return 'Security Specialist';
  return 'Junior SOC Analyst';
}

export function CodexPanel({ entries, unlockedIds, xp, skills }: CodexPanelProps) {
  const rank = getRank(xp);

  const skillRows = [
    { label: 'Network Recon', value: Math.min(100, skills.recon) },
    { label: 'Malware Triage', value: Math.min(100, skills.malware) },
    { label: 'Log Forensics', value: Math.min(100, skills.forensics) },
    { label: 'Grid Defense', value: Math.min(100, skills.defense) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">Cybersecurity Field Codex</h3>
          <p className="text-xs text-[#8B99AA] mt-0.5">
            Real defensive lessons unlocked as you complete missions and labs.
          </p>
        </div>
        <div className="text-right font-mono text-xs tabular-nums">
          <div className="text-[#22C58B] font-semibold">{xp} XP</div>
          <div className="text-[#94A3B8]">{rank}</div>
        </div>
      </div>

      {/* Skill Proficiency Bars */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 grid sm:grid-cols-2 gap-3">
        {skillRows.map((row) => (
          <div key={row.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-[#CBD5E1]">{row.label}</span>
              <span className="text-[#8B99AA]">{row.value}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#0B0F14] overflow-hidden">
              <div
                className="h-full bg-[#22C58B] transition-all duration-300"
                style={{ width: `${row.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Codex Entries */}
      <div className="space-y-3">
        {entries.map((entry) => {
          const isUnlocked = !entry.unlockedByFlag || unlockedIds.includes(entry.id);
          return (
            <article
              key={entry.id}
              className={`border rounded-lg p-4 transition-colors ${
                isUnlocked
                  ? 'bg-[#10161F] border-white/10'
                  : 'bg-[#0C1016] border-white/5 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono text-[#8B99AA]">
                    {entry.category} · +{entry.xpReward} XP
                  </div>
                  <h4 className="text-sm font-semibold text-[#F8FAFC] mt-0.5 flex items-center gap-2">
                    {isUnlocked ? (
                      <BookOpen className="w-3.5 h-3.5 text-[#22C58B] shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                    )}
                    {entry.title}
                  </h4>
                </div>
                {isUnlocked && (
                  <CheckCircle2 className="w-4 h-4 text-[#22C58B] shrink-0 mt-1" aria-hidden="true" />
                )}
              </div>

              {isUnlocked ? (
                <div className="mt-3 space-y-2.5 text-xs text-[#CBD5E1]">
                  <p className="leading-relaxed text-[#94A3B8]">{entry.summary}</p>
                  <div>
                    <div className="font-semibold text-[#E2E8F0] mb-1">Key Takeaways</div>
                    <ul className="list-disc list-inside space-y-1 text-[#CBD5E1]">
                      {entry.keyTakeaways.map((k) => (
                        <li key={k}>{k}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-[#34D399] mb-1">Defense Checklist</div>
                    <ul className="list-disc list-inside space-y-1 text-[#94A3B8]">
                      {entry.defenseChecklist.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#64748B]">
                  Complete the matching interactive lab to decrypt this field guide.
                </p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
