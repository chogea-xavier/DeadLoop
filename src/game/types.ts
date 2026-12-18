export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'ENDING';

export type WorkspaceTab =
  | 'network'
  | 'cracklab'
  | 'sniffer'
  | 'grid'
  | 'forensics'
  | 'codex';

export type NodeStatus =
  | 'hidden'
  | 'discovered'
  | 'vulnerable'
  | 'compromised'
  | 'secured';

export interface ProfilerRecord {
  owner: string;
  role: string;
  income: string;
  flag: string;
  quote: string;
}

export interface NetworkNode {
  id: string;
  ip: string;
  hostname: string;
  label: string;
  zone: 'LOCAL' | 'ctOS' | 'SYNDICATE' | 'OMNICORP';
  x: number;
  y: number;
  links: string[];
  ports: { port: number; service: string; state: 'open' | 'filtered'; vuln?: string }[];
  status: NodeStatus;
  requiresAct: number;
  profiler: ProfilerRecord;
}

export interface PacketItem {
  id: string;
  ts: string;
  src: string;
  dst: string;
  proto: 'TCP' | 'HTTP' | 'DNS' | 'TLS' | 'ctOS';
  port: number;
  size: number;
  summary: string;
  payload: string;
  suspicious: boolean;
  flagReason?: string;
  act?: number;
}

export interface VirtualFile {
  path: string;
  name: string;
  type: 'file' | 'dir';
  content?: string;
  executable?: boolean;
  hidden?: boolean;
}

export type LineTone =
  | 'default'
  | 'prompt'
  | 'system'
  | 'story'
  | 'irc'
  | 'success'
  | 'warn'
  | 'error'
  | 'accent'
  | 'dim';

export interface TerminalLine {
  id: string;
  tone: LineTone;
  text: string;
  speaker?: string;
  timestamp?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  commandHint: string;
  description: string;
  effects: {
    rebel?: number;
    vigilante?: number;
    shadow?: number;
    corp?: number;
    trace?: number;
    xp?: number;
  };
  responseLines: { tone: LineTone; speaker?: string; text: string }[];
  flagKey: string;
  flagValue: string;
}

export interface MissionStep {
  id: string;
  act: number;
  actTitle: string;
  objective: string;
  hint: string;
  suggestedCommands: string[];
  targetTab?: WorkspaceTab;
  completed: boolean;
}

export interface CodexEntry {
  id: string;
  title: string;
  category: 'Recon' | 'Malware Triage' | 'Network Defense' | 'Forensics' | 'Privacy';
  xpReward: number;
  summary: string;
  keyTakeaways: string[];
  defenseChecklist: string[];
  unlockedByFlag?: string;
}

export type EndingId = 'BLACKOUT' | 'GHOST_IN_GRID' | 'SYNDICATE_KING' | 'DOUBLE_AGENT';

export interface EndingDefinition {
  id: EndingId;
  title: string;
  subtitle: string;
  archetype: string;
  epilogue: string[];
  quote: string;
  accent: 'mint' | 'amber' | 'crimson' | 'slate';
}

export type TrackId = 'fsociety' | 'ctos' | 'vicenoir' | 'lockdown';

export interface PlayerAlignment {
  rebel: number;     // Mr. Robot blackout / anti-corp
  vigilante: number; // Watch Dogs white-hat exposure
  shadow: number;    // Crime syndicate / botnet control
  corp: number;      // Sellout / OmniCorp immunity
}

export interface PlayerSkills {
  recon: number;
  malware: number;
  forensics: number;
  defense: number;
}

export interface GameState {
  screen: GameScreen;
  act: number;
  cwd: string;
  connectedNode: string;
  trace: number; // 0..100
  xp: number;
  credits: number;
  alignment: PlayerAlignment;
  skills: PlayerSkills;
  flags: Record<string, string | boolean>;
  discoveredNodes: string[];
  compromisedNodes: string[];
  securedNodes: string[];
  unlockedCodex: string[];
  flaggedPackets: string[];
  crackDecisionMade: string | null;
  activeEnding: EndingId | null;
  unlockedEndings: EndingId[];
  activeTab: WorkspaceTab;
  activeChoicePrompt: string | null; // id of pending choice
  lines: TerminalLine[];
  history: string[];
  crackLabSolved: boolean;
  gridSolved: boolean;
  forensicsSolved: boolean;
  snifferSolved: boolean;
}
