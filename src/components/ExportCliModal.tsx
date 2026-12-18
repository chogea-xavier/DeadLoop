import { useState } from 'react';
import { Check, Copy, Download, Terminal, X } from 'lucide-react';
import { LOCAL_CLI_SCRIPT, LOCAL_README_MD } from '../game/cliTemplate';

interface ExportCliModalProps {
  open: boolean;
  onClose: () => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportCliModal({ open, onClose }: ExportCliModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const runSnippet = 'node cli/deadloop.mjs';

  const handleCopy = () => {
    navigator.clipboard?.writeText(runSnippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cli-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0F141B] border border-white/15 rounded-xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-[#22C58B]" aria-hidden="true" />
            <div>
              <h2 id="cli-modal-title" className="text-lg font-semibold text-[#F8FAFC]">
                Play in Your Local Terminal
              </h2>
              <p className="text-xs text-[#8B99AA]">
                Zero external dependencies · Runs on macOS, Linux, and Windows with Node.js
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded hover:bg-white/10 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-[#CBD5E1]">
            This repository already includes <span className="font-mono text-[#22C58B]">cli/deadloop.mjs</span>. Anyone who clones your repo can launch the interactive terminal story directly:
          </p>
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#090C10] border border-white/10 font-mono text-xs text-[#22C58B]">
            <span>$ {runSnippet}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#18212E] hover:bg-[#223042] text-[#E2E8F0] font-sans text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => downloadTextFile('deadloop.mjs', LOCAL_CLI_SCRIPT)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download deadloop.mjs
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('DEADLOOP_CLI_README.md', LOCAL_README_MD)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#18212E] hover:bg-[#223042] border border-white/10 text-[#F8FAFC] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download README
          </button>
        </div>

        <div className="text-xs text-[#7C8B9E] border-t border-white/10 pt-3">
          Included in the CLI script: <span className="font-mono text-[#CBD5E1]">nmap</span>, <span className="font-mono text-[#CBD5E1]">sniffer</span>, <span className="font-mono text-[#CBD5E1]">grid</span>, <span className="font-mono text-[#CBD5E1]">crack</span> (Vice Noir VI triage), <span className="font-mono text-[#CBD5E1]">forensics</span>, and <span className="font-mono text-[#CBD5E1]">decide</span> (4 endings).
        </div>
      </div>
    </div>
  );
}
