import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Download,
  FileWarning,
  Music,
  Network,
  Play,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  EndingId,
  GameState,
  LineTone,
  PacketItem,
  TerminalLine,
  TrackId,
  WorkspaceTab,
} from './game/types';
import { CODEX_ENTRIES, ENDINGS, INITIAL_FILES, INITIAL_NODES, PACKET_STREAM } from './game/world';
import {
  ACT_TRANSITIONS,
  FINAL_CHOICES,
  IRC_ARCHIVE,
  OPENING_BEAT,
  getMissionSteps,
} from './game/story';
import { TRACK_PRESETS, synth } from './game/sound';
import { TerminalPane } from './components/TerminalPane';
import { NetworkMap } from './components/NetworkMap';
import { CrackLabTool } from './components/CrackLabTool';
import { PacketSnifferTool } from './components/PacketSnifferTool';
import { GridOverrideTool } from './components/GridOverrideTool';
import { ForensicsTool } from './components/ForensicsTool';
import { CodexPanel } from './components/CodexPanel';
import { ExportCliModal } from './components/ExportCliModal';
import { EndingModal } from './components/EndingModal';

const STORAGE_KEY = 'deadloop_save_v1';

let lineCounter = 1;
function makeLine(tone: LineTone, text: string, speaker?: string): TerminalLine {
  lineCounter += 1;
  return {
    id: `ln-${Date.now()}-${lineCounter}`,
    tone,
    text,
    speaker,
  };
}

function createInitialState(unlockedEndings: EndingId[] = []): GameState {
  return {
    screen: 'TITLE_MENU',
    act: 1,
    cwd: '/home/zero',
    connectedNode: 'local',
    trace: 8,
    xp: 0,
    credits: 1200,
    alignment: { rebel: 0, vigilante: 0, shadow: 0, corp: 0 },
    skills: { recon: 15, malware: 10, forensics: 10, defense: 15 },
    flags: {},
    discoveredNodes: ['local', 'router', 'ctos-relay', 'vice-mirror'],
    compromisedNodes: ['local'],
    securedNodes: [],
    unlockedCodex: ['recon-basics'],
    flaggedPackets: [],
    crackDecisionMade: null,
    activeEnding: null,
    unlockedEndings,
    activeTab: 'network',
    activeChoicePrompt: null,
    lines: OPENING_BEAT.lines.map((l) => makeLine(l.tone, l.text, l.speaker)),
    history: [],
    crackLabSolved: false,
    gridSolved: false,
    forensicsSolved: false,
    snifferSolved: false,
  };
}

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.alignment || !Array.isArray(parsed.lines)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function resolvePath(cwd: string, target: string): string {
  if (!target) return cwd;
  if (target.startsWith('/')) return target.replace(/\/+$/, '') || '/';
  if (target === '~') return '/home/zero';
  if (target === '..') {
    const parts = cwd.split('/').filter(Boolean);
    parts.pop();
    return '/' + parts.join('/');
  }
  const clean = target.replace(/^\.\//, '').replace(/\/+$/, '');
  return cwd === '/' ? `/${clean}` : `${cwd}/${clean}`;
}

export default function App() {
  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadSavedState()));
  const [state, setState] = useState<GameState>(() => {
    const saved = loadSavedState();
    return createInitialState(saved?.unlockedEndings ?? []);
  });
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [trackId, setTrackId] = useState<TrackId>('fsociety');
  const [volume, setVolume] = useState(0.42);
  const [cliOpen, setCliOpen] = useState(false);
  const [showDecisionDrawer, setShowDecisionDrawer] = useState(false);

  const traceSyncedRef = useRef(0);

  // Sync trace intensity to Web Audio engine
  useEffect(() => {
    if (traceSyncedRef.current !== state.trace) {
      traceSyncedRef.current = state.trace;
      synth.setTraceIntensity(state.trace);
    }
  }, [state.trace]);

  // Persist to localStorage while playing or viewing endings
  useEffect(() => {
    if (state.screen === 'TITLE_MENU') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSavedExists(true);
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const appendLines = useCallback(
    (newLines: { tone: LineTone; text: string; speaker?: string }[]) => {
      setState((prev) => ({
        ...prev,
        lines: [...prev.lines, ...newLines.map((l) => makeLine(l.tone, l.text, l.speaker))],
      }));
    },
    []
  );

  const advanceToAct = useCallback((prev: GameState, targetAct: number): GameState => {
    if (targetAct <= prev.act) return prev;
    const beat = ACT_TRANSITIONS[targetAct];
    const nextDiscovered = new Set(prev.discoveredNodes);
    if (targetAct >= 2) {
      nextDiscovered.add('ctos-cam');
      nextDiscovered.add('ctos-grid');
    }
    if (targetAct >= 3) {
      nextDiscovered.add('vice-mirror');
      nextDiscovered.add('vice-c2');
    }
    if (targetAct >= 4) {
      nextDiscovered.add('omni-edge');
      nextDiscovered.add('omni-core');
    }
    return {
      ...prev,
      act: targetAct,
      discoveredNodes: Array.from(nextDiscovered),
      lines: beat
        ? [...prev.lines, ...beat.lines.map((l) => makeLine(l.tone, l.text, l.speaker))]
        : prev.lines,
    };
  }, []);

  const startNewGame = (autoMusic = true) => {
    if (autoMusic && !synth.musicEnabled) {
      synth.startMusic();
      setMusicOn(true);
    }
    synth.playChime('connect');
    const fresh = createInitialState(state.unlockedEndings);
    fresh.screen = 'PLAYING';
    setShowDecisionDrawer(false);
    setState(fresh);
  };

  const continueSavedGame = () => {
    const saved = loadSavedState();
    if (!saved) {
      startNewGame(true);
      return;
    }
    if (!synth.musicEnabled) {
      synth.startMusic();
      setMusicOn(true);
    }
    synth.playChime('connect');
    setState({ ...saved, screen: 'PLAYING' });
  };

  const handleToggleMusic = () => {
    const enabled = synth.toggleMusic();
    setMusicOn(enabled);
  };

  const handleToggleSfx = () => {
    const enabled = synth.toggleSfx();
    setSfxOn(enabled);
  };

  const handleSelectTrack = (id: TrackId) => {
    setTrackId(id);
    synth.setTrack(id);
    if (!synth.musicEnabled) {
      synth.startMusic();
      setMusicOn(true);
    }
  };

  const executeEnding = useCallback((choiceIndex: number) => {
    const choice = FINAL_CHOICES[choiceIndex];
    if (!choice) return;
    synth.playChime('success');
    setShowDecisionDrawer(false);
    setState((prev) => {
      const nextEnding = choice.flagValue as EndingId;
      const unlocked = prev.unlockedEndings.includes(nextEnding)
        ? prev.unlockedEndings
        : [...prev.unlockedEndings, nextEnding];

      return {
        ...prev,
        activeEnding: nextEnding,
        unlockedEndings: unlocked,
        xp: prev.xp + (choice.effects.xp ?? 0),
        trace: Math.max(0, Math.min(100, prev.trace + (choice.effects.trace ?? 0))),
        alignment: {
          rebel: prev.alignment.rebel + (choice.effects.rebel ?? 0),
          vigilante: prev.alignment.vigilante + (choice.effects.vigilante ?? 0),
          shadow: prev.alignment.shadow + (choice.effects.shadow ?? 0),
          corp: prev.alignment.corp + (choice.effects.corp ?? 0),
        },
        flags: { ...prev.flags, [choice.flagKey]: choice.flagValue },
        lines: [
          ...prev.lines,
          ...choice.responseLines.map((l) => makeLine(l.tone, l.text, l.speaker)),
        ],
        screen: 'ENDING',
      };
    });
  }, []);

  const handleRunCommand = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      const [rawCmd, ...args] = trimmed.split(/\s+/);
      const cmd = rawCmd.toLowerCase();
      const arg = args.join(' ');

      setState((prev) => ({
        ...prev,
        history: [...prev.history.slice(-40), trimmed],
        lines: [...prev.lines, makeLine('prompt', `zero@deadloop:${prev.cwd}$ ${trimmed}`)],
      }));

      switch (cmd) {
        case 'help':
          appendLines([
            { tone: 'accent', text: 'Available commands:' },
            { tone: 'default', text: '  ls [-a] / cd / pwd / cat <file> / whoami / clear' },
            { tone: 'default', text: '  nmap <ip> / ssh <ip> / ping <ip> / irc / status / hint' },
            { tone: 'default', text: '  sniffer / grid / crack / forensics / codex / network' },
            { tone: 'default', text: '  base64 -d <str> / rot13 <str> / strings <file> / sha256sum' },
            { tone: 'default', text: '  decide / choose <1-4> / export / sound <on|off>' },
          ]);
          return;

        case 'clear':
          setState((prev) => ({ ...prev, lines: [makeLine('dim', 'Terminal cleared. Type `help` for commands.')] }));
          return;

        case 'whoami':
          appendLines([{ tone: 'default', text: 'zero (alias: night-shift analyst · ZeroByte cell)' }]);
          return;

        case 'pwd':
          appendLines([{ tone: 'default', text: state.cwd }]);
          return;

        case 'ls': {
          const showHidden = args.includes('-a') || args.includes('-la');
          const prefix = state.cwd === '/' ? '/' : `${state.cwd}/`;
          const children = INITIAL_FILES.filter((f) => {
            if (f.path === state.cwd || !f.path.startsWith(prefix)) return false;
            const remainder = f.path.slice(prefix.length);
            if (remainder.includes('/')) return false;
            if (f.hidden && !showHidden) return false;
            return true;
          }).map((f) => (f.type === 'dir' ? `${f.name}/` : f.name));
          appendLines([
            {
              tone: 'default',
              text: children.length > 0 ? children.join('   ') : '(empty directory)',
            },
          ]);
          return;
        }

        case 'cd': {
          const target = resolvePath(state.cwd, arg || '/home/zero');
          const exists = INITIAL_FILES.some((f) => f.path === target && f.type === 'dir');
          if (!exists) {
            appendLines([{ tone: 'error', text: `cd: ${arg}: No such directory` }]);
            return;
          }
          setState((prev) => ({ ...prev, cwd: target }));
          return;
        }

        case 'cat': {
          if (!arg) {
            appendLines([{ tone: 'warn', text: 'Usage: cat <filename> (try: cat manifest.note)' }]);
            return;
          }
          const full = resolvePath(state.cwd, arg);
          const file = INITIAL_FILES.find((f) => f.path === full && f.type === 'file');
          if (!file || !file.content) {
            appendLines([{ tone: 'error', text: `cat: ${arg}: No such file` }]);
            return;
          }
          appendLines([{ tone: 'default', text: file.content }]);
          return;
        }

        case 'strings':
          appendLines([
            { tone: 'dim', text: 'Extracting printable strings from ViceNoir_Crack_Installer.sim...' },
            { tone: 'default', text: '  0x0041A0  d3d12_renderer_init()' },
            { tone: 'warn', text: '  0x0048C4  xor(browser_cookies + wallet_seed, 0x5A) -> POST 185.220.101.44:4444/beacon' },
            { tone: 'default', text: '  0x0052E8  audio_mixer_load("vice_noir_radio.bank")' },
            { tone: 'system', text: 'Open the Crack Lab (`crack`) to complete full malware triage.' },
          ]);
          return;

        case 'sha256sum':
          appendLines([
            { tone: 'default', text: '9f8a7c12e4b09911a084c2d8f03e3b4  claimed_release.hash' },
            { tone: 'error', text: '2d19be0477fa109c3b81de441027a11  ViceNoir_Crack_Installer.sim  [MISMATCH]' },
          ]);
          return;

        case 'base64': {
          const rawStr = args[0] === '-d' ? args.slice(1).join(' ') : arg;
          try {
            appendLines([{ tone: 'success', text: atob(rawStr.trim()) }]);
          } catch {
            appendLines([{ tone: 'error', text: 'base64: invalid input string' }]);
          }
          return;
        }

        case 'rot13': {
          if (!arg) {
            appendLines([{ tone: 'warn', text: 'Usage: rot13 CBFRVQBA_TNGRJNL_2026' }]);
            return;
          }
          const decoded = arg.replace(/[A-Za-z]/g, (ch) => {
            const base = ch <= 'Z' ? 65 : 97;
            return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
          });
          appendLines([{ tone: 'success', text: decoded }]);
          return;
        }

        case 'ping':
          appendLines([
            { tone: 'dim', text: `PING ${arg || '10.0.4.12'} (56 data bytes)` },
            { tone: 'default', text: `64 bytes from ${arg || '10.0.4.12'}: icmp_seq=1 ttl=61 time=4.2 ms` },
            { tone: 'default', text: `64 bytes from ${arg || '10.0.4.12'}: icmp_seq=2 ttl=61 time=3.9 ms` },
          ]);
          return;

        case 'nmap': {
          const ip = arg || '10.0.4.12';
          const node = INITIAL_NODES.find((n) => n.ip === ip || n.hostname === ip);
          if (!node) {
            appendLines([{ tone: 'warn', text: `No response from ${ip}. Check Network tab for valid subnet IPs.` }]);
            return;
          }
          synth.playChime('connect');
          const portLines = node.ports.map((p) => ({
            tone: (p.vuln ? 'warn' : 'default') as LineTone,
            text: `  ${p.port}/tcp   ${p.state.padEnd(8)}  ${p.service.padEnd(14)} ${p.vuln ?? ''}`,
          }));
          appendLines([
            { tone: 'dim', text: `Starting simulated Nmap scan against ${node.ip} (${node.hostname})...` },
            ...portLines,
          ]);
          setState((prev) => {
            const nextDisc = prev.discoveredNodes.includes(node.id)
              ? prev.discoveredNodes
              : [...prev.discoveredNodes, node.id];
            const alreadyScanned = Boolean(prev.flags['scanned_relay']);
            let updated: GameState = {
              ...prev,
              discoveredNodes: nextDisc,
              trace: Math.min(100, prev.trace + (alreadyScanned ? 2 : 6)),
              xp: prev.xp + (node.id === 'ctos-relay' && !alreadyScanned ? 100 : 15),
              skills: {
                ...prev.skills,
                recon: Math.min(100, prev.skills.recon + (alreadyScanned ? 5 : 25)),
              },
              flags:
                node.id === 'ctos-relay'
                  ? { ...prev.flags, scanned_relay: true }
                  : prev.flags,
            };
            if (node.id === 'ctos-relay' && !alreadyScanned) {
              updated = advanceToAct(updated, 2);
            }
            return updated;
          });
          return;
        }

        case 'ssh': {
          const ip = arg || '10.0.4.12';
          const node = INITIAL_NODES.find((n) => n.ip === ip || n.hostname === ip);
          if (!node) {
            appendLines([{ tone: 'error', text: `ssh: could not resolve ${ip}` }]);
            return;
          }
          synth.playChime('connect');
          setState((prev) => ({
            ...prev,
            connectedNode: node.id,
            compromisedNodes: prev.compromisedNodes.includes(node.id)
              ? prev.compromisedNodes
              : [...prev.compromisedNodes, node.id],
            trace: Math.min(100, prev.trace + 5),
            lines: [
              ...prev.lines,
              makeLine('success', `Connected to ${node.hostname} (${node.ip}) [sandboxed tunnel]`),
              makeLine('dim', `Profiler: ${node.profiler.owner} — ${node.profiler.flag}`),
            ],
          }));
          return;
        }

        case 'irc': {
          const msgs = IRC_ARCHIVE[state.act] ?? IRC_ARCHIVE[1];
          appendLines([
            { tone: 'accent', text: `#zerobyte channel (Act ${state.act})` },
            ...msgs.map((m) => ({ tone: 'irc' as LineTone, speaker: m.speaker, text: m.text })),
          ]);
          return;
        }

        case 'status':
          appendLines([
            {
              tone: 'accent',
              text: `ACT ${state.act}/5 · TRACE ${state.trace}% · CYBER XP ${state.xp}`,
            },
            {
              tone: 'default',
              text: `Labs: recon=${Boolean(state.flags['scanned_relay'])}  grid=${state.gridSolved}  crack=${state.crackLabSolved}  forensics=${state.forensicsSolved}`,
            },
          ]);
          return;

        case 'hint': {
          const step = getMissionSteps(state).find((s) => !s.completed);
          appendLines([
            { tone: 'system', text: step ? `HINT: ${step.hint}` : 'All labs cleared! Type `decide` to choose your ending.' },
          ]);
          return;
        }

        case 'sniffer':
        case 'grid':
        case 'crack':
        case 'forensics':
        case 'codex':
        case 'network': {
          const mapTab: Record<string, WorkspaceTab> = {
            sniffer: 'sniffer',
            grid: 'grid',
            crack: 'cracklab',
            forensics: 'forensics',
            codex: 'codex',
            network: 'network',
          };
          setState((prev) => ({ ...prev, activeTab: mapTab[cmd] }));
          appendLines([{ tone: 'system', text: `Opened ${cmd} panel in right workspace.` }]);
          return;
        }

        case 'decide':
          setShowDecisionDrawer(true);
          appendLines([
            { tone: 'accent', text: '--- STAGE TWO: SELECT YOUR ENDING ---' },
            ...FINAL_CHOICES.map((c, i) => ({
              tone: 'default' as LineTone,
              text: `  [${i + 1}] ${c.label} — ${c.description}`,
            })),
            { tone: 'system', text: 'Type `choose 1`, `choose 2`, `choose 3`, or `choose 4` (or click below).' },
          ]);
          return;

        case 'choose': {
          const n = parseInt(arg, 10);
          if (n >= 1 && n <= 4) {
            executeEnding(n - 1);
          } else {
            appendLines([{ tone: 'warn', text: 'Usage: choose <1|2|3|4>. Run `decide` to inspect all endings.' }]);
          }
          return;
        }

        case 'export':
          setCliOpen(true);
          appendLines([{ tone: 'system', text: 'Opened Local Terminal CLI download dialog.' }]);
          return;

        case 'sound':
          if (arg === 'on') {
            synth.startMusic();
            setMusicOn(true);
            appendLines([{ tone: 'success', text: 'Soundtrack enabled.' }]);
          } else if (arg === 'off') {
            synth.stopMusic();
            setMusicOn(false);
            appendLines([{ tone: 'dim', text: 'Soundtrack muted.' }]);
          } else {
            const on = synth.toggleMusic();
            setMusicOn(on);
            appendLines([{ tone: 'default', text: `Soundtrack ${on ? 'enabled' : 'muted'}.` }]);
          }
          return;

        default:
          synth.playChime('error');
          appendLines([{ tone: 'error', text: `bash: ${cmd}: command not found. Type \`help\` for available commands.` }]);
      }
    },
    [state, appendLines, advanceToAct, executeEnding]
  );

  const handleFlagPacket = useCallback((pkt: PacketItem) => {
    setState((prev) => {
      if (prev.flaggedPackets.includes(pkt.id)) return prev;
      const nextFlagged = [...prev.flaggedPackets, pkt.id];
      const xpGain = pkt.suspicious ? 80 : 0;
      const allSuspicious = PACKET_STREAM.filter((p) => p.suspicious).map((p) => p.id);
      const allFound = allSuspicious.every((id) => nextFlagged.includes(id));

      const nextCodex =
        pkt.suspicious && !prev.unlockedCodex.includes('packet-inspection')
          ? [...prev.unlockedCodex, 'packet-inspection']
          : prev.unlockedCodex;

      return {
        ...prev,
        flaggedPackets: nextFlagged,
        xp: prev.xp + xpGain,
        snifferSolved: allFound || prev.snifferSolved,
        unlockedCodex: nextCodex,
        skills: {
          ...prev.skills,
          defense: Math.min(100, prev.skills.defense + (pkt.suspicious ? 20 : 0)),
        },
        lines: pkt.suspicious
          ? [...prev.lines, makeLine('success', `[SNIFFER +${xpGain} XP] Flagged ${pkt.proto} threat: ${pkt.flagReason}`)]
          : prev.lines,
      };
    });
  }, []);

  const handleGridSolved = useCallback(() => {
    setState((prev) => {
      if (prev.gridSolved) return prev;
      const nextCodex = prev.unlockedCodex.includes('segmentation-ctos')
        ? prev.unlockedCodex
        : [...prev.unlockedCodex, 'segmentation-ctos'];
      let updated: GameState = {
        ...prev,
        gridSolved: true,
        xp: prev.xp + 120,
        compromisedNodes: prev.compromisedNodes.includes('ctos-grid')
          ? prev.compromisedNodes
          : [...prev.compromisedNodes, 'ctos-grid'],
        unlockedCodex: nextCodex,
        skills: {
          ...prev.skills,
          defense: Math.min(100, prev.skills.defense + 30),
        },
        flags: { ...prev.flags, grid_done: true },
        lines: [
          ...prev.lines,
          makeLine('success', '[GRID +120 XP] Harbor substation isolated & vault bypass active.'),
        ],
      };
      updated = advanceToAct(updated, 3);
      return updated;
    });
  }, [advanceToAct]);

  const handleCrackLabComplete = useCallback(
    (decision: 'quarantine' | 'leak' | 'hijack') => {
      synth.playChime('success');
      setState((prev) => {
        if (prev.crackLabSolved) return prev;
        const nextCodex = prev.unlockedCodex.includes('crack-malware-triage')
          ? prev.unlockedCodex
          : [...prev.unlockedCodex, 'crack-malware-triage'];
        const alignDelta =
          decision === 'quarantine'
            ? { vigilante: 2 }
            : decision === 'leak'
            ? { rebel: 2 }
            : { shadow: 2 };
        let updated: GameState = {
          ...prev,
          crackLabSolved: true,
          crackDecisionMade: decision,
          xp: prev.xp + 150,
          trace: Math.max(0, Math.min(100, prev.trace + (decision === 'hijack' ? 12 : 4))),
          alignment: {
            ...prev.alignment,
            rebel: prev.alignment.rebel + (alignDelta.rebel ?? 0),
            vigilante: prev.alignment.vigilante + (alignDelta.vigilante ?? 0),
            shadow: prev.alignment.shadow + (alignDelta.shadow ?? 0),
          },
          securedNodes:
            decision === 'quarantine' && !prev.securedNodes.includes('vice-mirror')
              ? [...prev.securedNodes, 'vice-mirror']
              : prev.securedNodes,
          compromisedNodes:
            decision === 'hijack' && !prev.compromisedNodes.includes('vice-c2')
              ? [...prev.compromisedNodes, 'vice-c2']
              : prev.compromisedNodes,
          unlockedCodex: nextCodex,
          skills: {
            ...prev.skills,
            malware: Math.min(100, prev.skills.malware + 55),
          },
          flags: { ...prev.flags, crack_analyzed: true, crack_decision: decision },
          lines: [
            ...prev.lines,
            makeLine(
              'success',
              `[CRACK LAB +150 XP] ViceNoir_Crack_Installer.sim triaged (${decision.toUpperCase()}). Codex entry unlocked.`
            ),
          ],
        };
        updated = advanceToAct(updated, 4);
        return updated;
      });
    },
    [advanceToAct]
  );

  const handleForensicsSolved = useCallback(() => {
    setState((prev) => {
      if (prev.forensicsSolved) return prev;
      const nextCodex = prev.unlockedCodex.includes('log-forensics')
        ? prev.unlockedCodex
        : [...prev.unlockedCodex, 'log-forensics'];
      let updated: GameState = {
        ...prev,
        forensicsSolved: true,
        xp: prev.xp + 140,
        unlockedCodex: nextCodex,
        skills: {
          ...prev.skills,
          forensics: Math.min(100, prev.skills.forensics + 55),
        },
        flags: { ...prev.flags, forensics_done: true },
        lines: [
          ...prev.lines,
          makeLine('success', '[FORENSICS +140 XP] SQLi IP 185.220.101.44 & ROT13 vault key verified.'),
        ],
      };
      updated = advanceToAct(updated, 5);
      return updated;
    });
  }, [advanceToAct]);

  const missions = useMemo(() => getMissionSteps(state), [state]);
  const currentMission = missions.find((m) => !m.completed) ?? missions[missions.length - 1];

  // Clean Ending View
  if (state.screen === 'ENDING' && state.activeEnding) {
    return (
      <>
        <EndingModal
          ending={ENDINGS[state.activeEnding]}
          unlockedEndings={state.unlockedEndings}
          xp={state.xp}
          trace={state.trace}
          skills={state.skills}
          onPlayAgain={() => startNewGame(false)}
          onOpenCli={() => setCliOpen(true)}
        />
        <ExportCliModal open={cliOpen} onClose={() => setCliOpen(false)} />
      </>
    );
  }

  // Title Screen View
  if (state.screen === 'TITLE_MENU') {
    return (
      <div className="min-h-screen bg-[#090C10] text-[#E2E8F0] flex flex-col">
        {/* Clean 3-zone Top Bar */}
        <header className="flex items-center justify-between gap-8 px-6 lg:px-10 py-4 border-b border-white/10 bg-[#090C10]/90 backdrop-blur-md">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            DEADLOOP
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[#94A3B8]">
            <a href="#story" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Storyline
            </a>
            <a href="#tools" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
              Hacking Tools
            </a>
            <button
              type="button"
              onClick={() => setCliOpen(true)}
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Local CLI
            </button>
            <button
              type="button"
              onClick={handleToggleMusic}
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {musicOn ? 'Mute Audio' : 'Soundtrack'}
            </button>
          </nav>
          <button
            type="button"
            onClick={() => startNewGame(true)}
            className="px-4 py-2 rounded-lg bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Session
          </button>
        </header>

        {/* Cinematic Hero Section */}
        <main id="top" className="flex-1">
          <section className="relative overflow-hidden border-b border-white/10">
            <img
              src="/src/assets/images/deadloop_hero_desk_1797629249610.jpg"
              alt="Dark apartment hacker desk overlooking a rainy skyline"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#090C10] via-[#090C10]/85 to-[#090C10]/45" />
            <div className="relative max-w-6xl mx-auto px-6 lg:px-10 py-20 md:py-28">
              <div className="max-w-2xl space-y-6">
                <div className="text-xs font-mono text-[#22C58B]">
                  Five acts · Four endings · Browser and local terminal editions
                </div>
                <h1 className="text-4xl md:text-6xl font-bold text-[#F8FAFC] leading-[1.06] tracking-tight [text-wrap:balance]">
                  Every system leaves a log. Even the ones watching you.
                </h1>
                <p className="text-base md:text-lg text-[#CBD5E1] leading-relaxed">
                  A cyberpunk terminal thriller inspired by Mr. Robot and Watch Dogs. Map a city ctOS grid, reverse-engineer a trojanized <span className="text-[#F8FAFC]">Vice Noir VI</span> game crack, inspect live packets, and choose who owns the blackout.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => startNewGame(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    Start Simulation
                  </button>
                  {savedExists && (
                    <button
                      type="button"
                      onClick={continueSavedGame}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#151C26] hover:bg-[#1E2836] border border-white/15 text-[#F8FAFC] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Continue Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCliOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F141B]/80 hover:bg-[#18212E] border border-white/10 text-[#CBD5E1] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#22C58B]" aria-hidden="true" />
                    Download Local CLI
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Compact Story & Tools Showcase */}
          <section id="story" className="max-w-6xl mx-auto px-6 lg:px-10 py-14 grid md:grid-cols-3 gap-8">
            <div className="space-y-2 border-t border-white/10 pt-5">
              <div className="text-xs font-mono text-[#8B99AA]">01. Storyline</div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">Mr. Robot meets ctOS</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Unravel a five-act conspiracy across ZeroByte IRC chatter, inner monologues, city camera profilers, and four branching endings persisted across runs.
              </p>
            </div>
            <div id="tools" className="space-y-2 border-t border-white/10 pt-5">
              <div className="text-xs font-mono text-[#FBBF24]">02. Vice Noir Crack Lab</div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">Safe Malware Triage</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Dissect a fictional pirated game crack installer—verify SHA-256 mismatches, locate the hidden XOR infostealer string, and learn real supply-chain defense.
              </p>
            </div>
            <div className="space-y-2 border-t border-white/10 pt-5">
              <div className="text-xs font-mono text-[#22C58B]">03. Play Anywhere</div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">Built-in Node.js CLI</h2>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Run the full terminal edition locally with zero dependencies using <span className="font-mono text-[#E2E8F0]">node cli/deadloop.mjs</span> right after cloning your repository.
              </p>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/10 px-6 lg:px-10 py-5 text-xs text-[#64748B] flex flex-wrap items-center justify-between gap-3">
          <span>DEADLOOP · Educational cybersecurity simulation · All exploits and cracks are fictional.</span>
          <span className="font-mono">Endings unlocked: {state.unlockedEndings.length}/4</span>
        </footer>

        <ExportCliModal open={cliOpen} onClose={() => setCliOpen(false)} />
      </div>
    );
  }

  // Active Game Workspace
  const tabs: { id: WorkspaceTab; label: string; icon: typeof Network; badge?: string }[] = [
    { id: 'network', label: 'Network', icon: Network },
    { id: 'cracklab', label: 'Crack Lab', icon: FileWarning, badge: state.crackLabSolved ? 'OK' : undefined },
    { id: 'sniffer', label: 'Sniffer', icon: Activity },
    { id: 'grid', label: 'Grid', icon: Zap, badge: state.gridSolved ? 'OK' : undefined },
    { id: 'forensics', label: 'Forensics', icon: Search, badge: state.forensicsSolved ? 'OK' : undefined },
    { id: 'codex', label: 'Codex', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#090C10] text-[#E2E8F0] flex flex-col">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-4 lg:px-6 py-3 border-b border-white/10 bg-[#0D1219] shrink-0">
        <button
          type="button"
          onClick={() => setState((prev) => ({ ...prev, screen: 'TITLE_MENU' }))}
          className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
        >
          DEADLOOP
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm text-[#94A3B8]">
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, activeTab: 'network' }))}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Network
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, activeTab: 'cracklab' }))}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Crack Lab
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, activeTab: 'forensics' }))}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Forensics
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, activeTab: 'codex' }))}
            className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Codex
          </button>
        </nav>

        <button
          type="button"
          onClick={() => setCliOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Local CLI
        </button>
      </header>

      {/* Mission & Audio Toolbar below header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 lg:px-6 py-2.5 border-b border-white/10 bg-[#0B0F14] text-xs">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="font-mono text-[#22C58B] shrink-0">{currentMission.actTitle}</span>
          <span className="text-[#475569]" aria-hidden="true">·</span>
          <span className="text-[#CBD5E1] truncate max-w-[420px]">{currentMission.objective}</span>
          <span className="text-[#475569]" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[#F8FAFC] shrink-0">XP {state.xp}</span>
          <span className="text-[#475569]" aria-hidden="true">·</span>
          <span
            className={`font-mono tabular-nums shrink-0 ${
              state.trace >= 60 ? 'text-[#F87171]' : state.trace >= 30 ? 'text-[#FBBF24]' : 'text-[#34D399]'
            }`}
          >
            Trace {state.trace}%
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Soundtrack track"
            value={trackId}
            onChange={(e) => handleSelectTrack(e.target.value as TrackId)}
            className="bg-[#121821] border border-white/10 rounded px-2 py-1 text-xs font-mono text-[#CBD5E1] focus:outline-none focus:border-[#22C58B]"
          >
            {TRACK_PRESETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={musicOn ? 'Mute soundtrack' : 'Play soundtrack'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              musicOn
                ? 'bg-[#122920] border-[#22C58B]/50 text-[#34D399]'
                : 'bg-[#121821] border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            {musicOn ? 'Music On' : 'Music Off'}
          </button>
          <button
            type="button"
            onClick={handleToggleSfx}
            aria-label={sfxOn ? 'Mute sound effects' : 'Enable sound effects'}
            className="p-1.5 rounded bg-[#121821] border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            {sfxOn ? <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> : <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setVolume(v);
              synth.setVolume(v);
            }}
            aria-label="Audio volume"
            className="w-16 accent-[#22C58B] hidden sm:block cursor-pointer"
          />
          <button
            type="button"
            onClick={() => startNewGame(false)}
            aria-label="Restart game"
            title="Restart game"
            className="p-1.5 rounded bg-[#121821] border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Tactical Workspace */}
      <main className="flex-1 grid lg:grid-cols-12 gap-4 p-4 lg:p-5 items-stretch max-w-[1680px] w-full mx-auto">
        {/* Left: Interactive Terminal + Final Decision Drawer */}
        <div className="lg:col-span-6 flex flex-col gap-3 min-h-[540px]">
          <div className="flex-1 min-h-0">
            <TerminalPane
              lines={state.lines}
              cwd={state.cwd}
              history={state.history}
              suggestedCommands={currentMission.suggestedCommands}
              onSubmitCommand={handleRunCommand}
            />
          </div>

          {(state.act >= 5 || showDecisionDrawer) && (
            <div className="bg-[#10161F] border border-[#F59E0B]/40 rounded-lg p-4 space-y-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FBBF24]">
                  Stage Two — Choose Your Ending
                </h3>
                <span className="text-xs font-mono text-[#94A3B8]">4 branches</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {FINAL_CHOICES.map((choice, idx) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => executeEnding(idx)}
                    className="text-left p-3 rounded border border-white/10 bg-[#0B0F14] hover:border-[#22C58B]/60 hover:bg-[#122920]/40 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#F8FAFC]">
                      {idx + 1}. {choice.label}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] mt-1">{choice.description}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Tabbed Interactive Hacking Tools Dock */}
        <aside className="lg:col-span-6 flex flex-col bg-[#0E131A] border border-white/10 rounded-lg overflow-hidden min-h-[540px]">
          <div className="flex items-center gap-1 p-1.5 bg-[#10161F] border-b border-white/10 overflow-x-auto shrink-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = state.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, activeTab: tab.id }))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1E2938] text-[#F8FAFC]'
                      : 'text-[#8B99AA] hover:text-[#E2E8F0]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#22C58B]' : ''}`} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="text-[10px] font-mono text-[#34D399]">✓</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 lg:p-5 term-scroll">
            {state.activeTab === 'network' && (
              <NetworkMap
                nodes={INITIAL_NODES}
                discoveredNodes={state.discoveredNodes}
                compromisedNodes={state.compromisedNodes}
                securedNodes={state.securedNodes}
                connectedNode={state.connectedNode}
                trace={state.trace}
                act={state.act}
                onRunCommand={handleRunCommand}
              />
            )}
            {state.activeTab === 'cracklab' && (
              <CrackLabTool
                solved={state.crackLabSolved}
                decisionMade={state.crackDecisionMade}
                onComplete={handleCrackLabComplete}
              />
            )}
            {state.activeTab === 'sniffer' && (
              <PacketSnifferTool
                packets={PACKET_STREAM}
                flaggedIds={state.flaggedPackets}
                onFlagPacket={handleFlagPacket}
              />
            )}
            {state.activeTab === 'grid' && (
              <GridOverrideTool
                solved={state.gridSolved}
                onSolved={handleGridSolved}
              />
            )}
            {state.activeTab === 'forensics' && (
              <ForensicsTool
                solved={state.forensicsSolved}
                onSolved={handleForensicsSolved}
              />
            )}
            {state.activeTab === 'codex' && (
              <CodexPanel
                entries={CODEX_ENTRIES}
                unlockedIds={state.unlockedCodex}
                xp={state.xp}
                skills={state.skills}
              />
            )}
          </div>
        </aside>
      </main>

      <ExportCliModal open={cliOpen} onClose={() => setCliOpen(false)} />
    </div>
  );
}
