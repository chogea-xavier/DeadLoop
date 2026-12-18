import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { CornerDownLeft, Terminal } from 'lucide-react';
import type { LineTone, TerminalLine } from '../game/types';
import { synth } from '../game/sound';

interface TerminalPaneProps {
  lines: TerminalLine[];
  cwd: string;
  history: string[];
  suggestedCommands: string[];
  onSubmitCommand: (cmd: string) => void;
}

const KNOWN_COMMANDS = [
  'help',
  'ls',
  'ls -a',
  'cd',
  'pwd',
  'cat',
  'whoami',
  'clear',
  'nmap',
  'ssh',
  'ping',
  'irc',
  'status',
  'hint',
  'sniffer',
  'grid',
  'crack',
  'forensics',
  'codex',
  'network',
  'base64',
  'rot13',
  'strings',
  'sha256sum',
  'decide',
  'choose',
  'export',
  'sound',
];

function toneClass(tone: LineTone): string {
  switch (tone) {
    case 'prompt':
      return 'text-[#22C58B] font-medium';
    case 'system':
      return 'text-[#93C5FD]';
    case 'story':
      return 'text-[#F1F5F9]';
    case 'irc':
      return 'text-[#F59E0B]';
    case 'success':
      return 'text-[#34D399]';
    case 'warn':
      return 'text-[#FBBF24]';
    case 'error':
      return 'text-[#F87171]';
    case 'accent':
      return 'text-[#22C58B] font-semibold tracking-wide';
    case 'dim':
      return 'text-[#7C8B9E]';
    default:
      return 'text-[#CBD5E1]';
  }
}

export function TerminalPane({
  lines,
  cwd,
  history,
  suggestedCommands,
  onSubmitCommand,
}: TerminalPaneProps) {
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number>(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    synth.playChime('ui');
    onSubmitCommand(trimmed);
    setInput('');
    setHistIdx(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(nextIdx);
      setInput(history[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx < 0) return;
      const nextIdx = histIdx + 1;
      if (nextIdx >= history.length) {
        setHistIdx(-1);
        setInput('');
      } else {
        setHistIdx(nextIdx);
        setInput(history[nextIdx]);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const lower = input.toLowerCase();
      if (!lower) return;
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(lower));
      if (match) setInput(match);
      return;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      synth.playKeyClick();
    }
  };

  return (
    <section
      aria-label="Interactive Terminal"
      className="flex flex-col h-full min-h-[480px] bg-[#0B0F14] border border-white/10 rounded-lg overflow-hidden"
      onClick={() => {
        if (window.getSelection()?.toString().length === 0) {
          inputRef.current?.focus();
        }
      }}
    >
      {/* Header strip */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#10161F] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 text-xs font-mono text-[#CBD5E1]">
          <Terminal className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
          <span className="whitespace-nowrap">zero@deadloop:{cwd}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#8B99AA] font-mono tabular-nums whitespace-nowrap">
          <span>Tab autocomplete</span>
          <span aria-hidden="true">·</span>
          <span>Up/Down history</span>
        </div>
      </div>

      {/* Scrollable terminal log */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 font-mono text-[13px] leading-[1.6] terminal-scanlines term-scroll space-y-1.5"
      >
        {lines.map((line) => (
          <div key={line.id} className={`whitespace-pre-wrap break-words ${toneClass(line.tone)}`}>
            {line.speaker ? (
              <>
                <span className="font-semibold text-[#F8FAFC] mr-2">{line.speaker}</span>
                <span>{line.text}</span>
              </>
            ) : (
              line.text
            )}
          </div>
        ))}
      </div>

      {/* Suggested quick commands */}
      {suggestedCommands.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 border-t border-white/5 bg-[#0D1219] overflow-x-auto shrink-0">
          <span className="text-[11px] font-sans text-[#7C8B9E] shrink-0">Quick run:</span>
          {suggestedCommands.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                synth.playChime('ui');
                onSubmitCommand(cmd);
              }}
              className="px-2.5 py-1 text-xs font-mono text-[#CBD5E1] bg-[#161E29] hover:bg-[#1E2938] hover:text-[#22C58B] border border-white/10 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      )}

      {/* Command input line */}
      <div className="flex items-center gap-2.5 px-4 py-3 bg-[#10161F] border-t border-white/10 shrink-0">
        <span className="font-mono text-[13px] text-[#22C58B] shrink-0 select-none">
          zero@deadloop:{cwd === '/home/zero' ? '~' : cwd}$
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command (try help, ls, nmap 10.0.4.12)"
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal command input"
          className="flex-1 min-w-0 bg-transparent font-mono text-[13px] text-[#F8FAFC] placeholder:text-[#5B687A] focus:outline-none"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSubmit();
          }}
          aria-label="Run command"
          className="inline-flex items-center justify-center px-3 py-1.5 rounded bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
