import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCw, Zap } from 'lucide-react';
import { synth } from '../game/sound';

interface GridOverrideToolProps {
  solved: boolean;
  onSolved: () => void;
}

// Each cell defines base open sides: [top, right, bottom, left]
type Sides = [boolean, boolean, boolean, boolean];

interface TileDef {
  id: number;
  base: Sides;
  initialRot: number;
  locked?: boolean;
  label?: string;
}

const PUZZLE_TILES: TileDef[] = [
  { id: 0, base: [false, true, true, false], initialRot: 0, locked: true, label: 'SRC' },
  { id: 1, base: [false, true, false, true], initialRot: 1 },
  { id: 2, base: [false, false, true, true], initialRot: 1 },
  { id: 3, base: [true, true, false, false], initialRot: 2 },
  { id: 4, base: [true, true, true, true], initialRot: 0 },
  { id: 5, base: [true, false, true, false], initialRot: 1 },
  { id: 6, base: [true, true, false, false], initialRot: 2 },
  { id: 7, base: [false, true, false, true], initialRot: 1 },
  { id: 8, base: [true, false, false, true], initialRot: 0, locked: true, label: 'VAULT' },
];

function rotateSides(base: Sides, rot: number): Sides {
  const r = ((rot % 4) + 4) % 4;
  let s = [...base] as Sides;
  for (let i = 0; i < r; i++) {
    s = [s[3], s[0], s[1], s[2]];
  }
  return s;
}

function computePoweredSet(rotations: number[]): Set<number> {
  const powered = new Set<number>([0]);
  const queue = [0];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curSides = rotateSides(PUZZLE_TILES[cur].base, rotations[cur]);
    const row = Math.floor(cur / 3);
    const col = cur % 3;

    const neighbors: { idx: number; dir: number; opp: number }[] = [
      { idx: row > 0 ? cur - 3 : -1, dir: 0, opp: 2 },
      { idx: col < 2 ? cur + 1 : -1, dir: 1, opp: 3 },
      { idx: row < 2 ? cur + 3 : -1, dir: 2, opp: 0 },
      { idx: col > 0 ? cur - 1 : -1, dir: 3, opp: 1 },
    ];

    for (const n of neighbors) {
      if (n.idx < 0 || powered.has(n.idx)) continue;
      const nSides = rotateSides(PUZZLE_TILES[n.idx].base, rotations[n.idx]);
      if (curSides[n.dir] && nSides[n.opp]) {
        powered.add(n.idx);
        queue.push(n.idx);
      }
    }
  }
  return powered;
}

export function GridOverrideTool({ solved, onSolved }: GridOverrideToolProps) {
  const [rotations, setRotations] = useState<number[]>(
    solved ? [0, 0, 0, 0, 0, 0, 0, 0, 0] : PUZZLE_TILES.map((t) => t.initialRot)
  );
  const [moves, setMoves] = useState(0);

  const powered = useMemo(() => computePoweredSet(rotations), [rotations]);
  const isComplete = solved || powered.has(8);

  const rotateTile = (idx: number) => {
    const tile = PUZZLE_TILES[idx];
    if (tile.locked || isComplete) return;
    synth.playKeyClick();
    const next = [...rotations];
    next[idx] = (next[idx] + 1) % 4;
    setRotations(next);
    setMoves((m) => m + 1);

    const nextPowered = computePoweredSet(next);
    if (nextPowered.has(8)) {
      synth.playChime('success');
      onSolved();
    }
  };

  const resetGrid = () => {
    setRotations(PUZZLE_TILES.map((t) => t.initialRot));
    setMoves(0);
    synth.playChime('ui');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">ctOS Grid Override</h3>
          <p className="text-xs text-[#8B99AA] mt-0.5">
            Rotate substation relays to route power from <span className="font-mono text-[#22C58B]">SRC</span> to <span className="font-mono text-[#FBBF24]">VAULT</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-[#8B99AA] tabular-nums">Moves: {moves}</span>
          {!isComplete && (
            <button
              type="button"
              onClick={resetGrid}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#18212E] hover:bg-[#223042] border border-white/10 text-xs text-[#CBD5E1] transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 3x3 Interactive Relay Board */}
      <div className="max-w-sm w-full mx-auto bg-[#0B0F14] border border-white/10 rounded-lg p-5">
        <div className="grid grid-cols-3 gap-3">
          {PUZZLE_TILES.map((tile, idx) => {
            const sides = rotateSides(tile.base, rotations[idx]);
            const isHot = powered.has(idx);
            const strokeColor = isHot ? '#22C58B' : '#475569';
            return (
              <button
                key={tile.id}
                type="button"
                disabled={tile.locked || isComplete}
                onClick={() => rotateTile(idx)}
                aria-label={`Relay node ${idx + 1}${tile.label ? ` (${tile.label})` : ''}`}
                className={`relative aspect-square rounded-lg border transition-all duration-150 flex items-center justify-center ${
                  tile.locked
                    ? isHot
                      ? 'bg-[#10261D] border-[#22C58B]/60'
                      : 'bg-[#1A160B] border-[#F59E0B]/50'
                    : isHot
                    ? 'bg-[#0E2019] border-[#22C58B]/50 hover:border-[#22C58B] cursor-pointer'
                    : 'bg-[#121821] border-white/10 hover:border-white/30 cursor-pointer'
                }`}
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {sides[0] && <line x1="50" y1="50" x2="50" y2="0" stroke={strokeColor} strokeWidth="10" strokeLinecap="round" />}
                  {sides[1] && <line x1="50" y1="50" x2="100" y2="50" stroke={strokeColor} strokeWidth="10" strokeLinecap="round" />}
                  {sides[2] && <line x1="50" y1="50" x2="50" y2="100" stroke={strokeColor} strokeWidth="10" strokeLinecap="round" />}
                  {sides[3] && <line x1="50" y1="50" x2="0" y2="50" stroke={strokeColor} strokeWidth="10" strokeLinecap="round" />}
                  <circle cx="50" cy="50" r="11" fill={isHot ? '#22C58B' : '#334155'} />
                </svg>
                {tile.label && (
                  <span className="absolute bottom-1.5 inset-x-0 text-center font-mono text-[9px] font-semibold tracking-wider text-[#F8FAFC]">
                    {tile.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Footer */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 text-xs">
        {isComplete ? (
          <div className="flex items-start gap-2.5 text-[#34D399]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold">Harbor substation isolated & bypassed</div>
              <p className="text-[#94A3B8] mt-1">
                Security takeaway: Real municipal OT networks must be air-gapped or segmented behind strict VLAN firewalls so a weak camera cannot pivot to power relays.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 text-[#CBD5E1]">
            <Zap className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[#94A3B8]">
              Click any unpinned relay tile to rotate it 90°. Once green power reaches <span className="font-mono text-[#F8FAFC]">VAULT</span>, Act III unlocks immediately.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
