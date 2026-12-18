import { useState } from 'react';
import { CheckCircle2, Flag, Radio } from 'lucide-react';
import type { PacketItem } from '../game/types';
import { synth } from '../game/sound';

interface PacketSnifferToolProps {
  packets: PacketItem[];
  flaggedIds: string[];
  onFlagPacket: (packet: PacketItem) => void;
}

const PROTOCOLS = ['ALL', 'ctOS', 'HTTP', 'TLS', 'DNS', 'TCP'] as const;

export function PacketSnifferTool({
  packets,
  flaggedIds,
  onFlagPacket,
}: PacketSnifferToolProps) {
  const [filter, setFilter] = useState<(typeof PROTOCOLS)[number]>('ALL');
  const [selectedId, setSelectedId] = useState<string>(packets[1]?.id ?? packets[0].id);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const visible = filter === 'ALL' ? packets : packets.filter((p) => p.proto === filter);
  const selected = packets.find((p) => p.id === selectedId) ?? visible[0];
  const totalSuspicious = packets.filter((p) => p.suspicious).length;
  const foundSuspicious = packets.filter((p) => p.suspicious && flaggedIds.includes(p.id)).length;

  const handleFlag = () => {
    if (!selected) return;
    if (flaggedIds.includes(selected.id)) {
      setStatusMsg('Already flagged in your incident report.');
      return;
    }
    if (selected.suspicious) {
      synth.playChime('success');
      setStatusMsg(`Confirmed threat: ${selected.flagReason}`);
    } else {
      synth.playChime('warn');
      setStatusMsg('Benign traffic frame. Look for cleartext tokens, SQLi probes, cert mismatches, or port 4444 beacons.');
    }
    onFlagPacket(selected);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">Live Packet Sniffer</h3>
          <p className="text-xs text-[#8B99AA] mt-0.5">
            Inspect simulated frames and flag suspicious leaks, beacons, or SQLi probes.
          </p>
        </div>
        <div className="text-xs font-mono text-[#22C58B] tabular-nums">
          Threats flagged: {foundSuspicious}/{totalSuspicious}
        </div>
      </div>

      {/* Interactive protocol filter tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#0F141B] border border-white/10 rounded-lg overflow-x-auto">
        {PROTOCOLS.map((proto) => (
          <button
            key={proto}
            type="button"
            onClick={() => setFilter(proto)}
            className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === proto
                ? 'bg-[#1E2938] text-[#F8FAFC]'
                : 'text-[#8B99AA] hover:text-[#E2E8F0]'
            }`}
          >
            {proto}
          </button>
        ))}
      </div>

      {/* Packet Table */}
      <div className="bg-[#0B0F14] border border-white/10 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead className="bg-[#10161F] text-[#7C8B9E] border-b border-white/10">
              <tr>
                <th className="px-3 py-2 font-medium">Time</th>
                <th className="px-3 py-2 font-medium">Proto</th>
                <th className="px-3 py-2 font-medium">Source → Dest</th>
                <th className="px-3 py-2 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {visible.map((pkt) => {
                const isSel = selected?.id === pkt.id;
                const isFlagged = flaggedIds.includes(pkt.id) && pkt.suspicious;
                return (
                  <tr
                    key={pkt.id}
                    onClick={() => {
                      setSelectedId(pkt.id);
                      setStatusMsg(null);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#18212E] text-[#F8FAFC]'
                        : 'hover:bg-[#111821] text-[#CBD5E1]'
                    }`}
                  >
                    <td className="px-3 py-2 whitespace-nowrap text-[#8B99AA]">{pkt.ts.slice(0, 8)}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#93C5FD]">{pkt.proto}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#94A3B8]">
                      {pkt.src}:{pkt.port}
                    </td>
                    <td className="px-3 py-2 truncate max-w-[260px]">
                      {isFlagged && (
                        <CheckCircle2 className="inline w-3.5 h-3.5 text-[#22C58B] mr-1.5 -mt-0.5" aria-hidden="true" />
                      )}
                      {pkt.summary}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Packet Inspector */}
      {selected && (
        <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono text-[#CBD5E1]">
              <Radio className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
              <span>{selected.src} → {selected.dst}:{selected.port}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#8B99AA]">{selected.size} B</span>
            </div>
            <button
              type="button"
              onClick={handleFlag}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#F59E0B] hover:bg-[#D97706] text-[#110C02] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              {flaggedIds.includes(selected.id) && selected.suspicious ? 'Flagged' : 'Flag Anomaly'}
            </button>
          </div>
          <pre className="p-3 rounded bg-[#0B0F14] border border-white/5 font-mono text-xs text-[#CBD5E1] whitespace-pre-wrap break-all">
            {selected.payload}
          </pre>
          {statusMsg && (
            <p className="text-xs text-[#FDE68A]">{statusMsg}</p>
          )}
        </div>
      )}
    </div>
  );
}
