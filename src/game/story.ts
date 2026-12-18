import type { ChoiceOption, EndingId, GameState, LineTone, MissionStep } from './types';

export interface ScriptBeat {
  lines: { tone: LineTone; speaker?: string; text: string }[];
}

export const OPENING_BEAT: ScriptBeat = {
  lines: [
    { tone: 'dim', text: 'DEADLOOP :: local session initialized [sandboxed cyber-defense sim]' },
    { tone: 'story', speaker: 'MONOLOGUE', text: 'Hello, friend. Two things keep the city awake at 02:14.' },
    { tone: 'story', speaker: 'MONOLOGUE', text: 'The first is ctOS—every camera, traffic light, and toll gate wired into one nervous system. The second is greed.' },
    { tone: 'irc', speaker: '<nyx@zerobyte>', text: 'Wake up, Zero. OmniCorp patched half our relays and RACK9 just dumped a fake "Vice Noir VI" game crack on the mirrors.' },
    { tone: 'irc', speaker: '<ray@zerobyte>', text: 'Kids are running it as admin tonight. There is a wallet-stealer inside the DRM bypass.' },
    { tone: 'system', text: 'OBJECTIVE 01: Inspect your home directory (`ls`, `cat manifest.note`) and run `nmap 10.0.4.12` to map the ctOS relay.' },
  ],
};

export const ACT_TRANSITIONS: Record<number, ScriptBeat> = {
  2: {
    lines: [
      { tone: 'accent', text: '--- ACT II: WATCHING THE WATCHERS (ctOS GRID) ---' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'The city thinks it knows us by license plate and credit limit. Wait until it looks at its own unsegmented subnet.' },
      { tone: 'irc', speaker: '<nyx@zerobyte>', text: 'We got a bridge to cam-sector-07 and grid-switch-04. Pull up the Sniffer or run `grid` to reroute the substation bypass.' },
      { tone: 'system', text: 'OBJECTIVE 02: Open the Grid Override tool (`grid`) or Packet Sniffer (`sniffer`) to expose ctOS MitM traffic.' },
    ],
  },
  3: {
    lines: [
      { tone: 'accent', text: '--- ACT III: VICE_NOIR.ISO (CRACK SYNDICATE) ---' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'Everybody wants the unreleased game for free. Nobody checks the SHA-256 hash. That’s how RACK9 built a botnet in forty-eight hours.' },
      { tone: 'irc', speaker: '<ray@zerobyte>', text: 'I mirrored the simulated installer `ViceNoir_Crack_Installer.sim` into your Crack Lab. Do NOT execute it—triage the hex and find the hidden dropper!' },
      { tone: 'system', text: 'OBJECTIVE 03: Run `crack` (or click Crack Lab) to reverse-engineer the fake game crack and neutralize the trojan.' },
    ],
  },
  4: {
    lines: [
      { tone: 'accent', text: '--- ACT IV: STAGE ONE (OMNICORP LOGS) ---' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'One compromised edge. One sloppy auth log. That’s all it takes to see who was really paying Palmetto.' },
      { tone: 'irc', speaker: '<nyx@zerobyte>', text: 'We pulled OmniCorp’s `auth.log` and a rotating vault cipher. Run `forensics` to decode the token and pinpoint the SQLi attacker.' },
      { tone: 'system', text: 'OBJECTIVE 04: Run `forensics` (or check `cat /var/log/auth.log`) to unlock the Stage Two vault key.' },
    ],
  },
  5: {
    lines: [
      { tone: 'warn', text: '--- ACT V: STAGE TWO (FINAL DECISION) ---' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'The cursor blinks. Four doors open in front of you. OmniCorp’s debt ledger, RACK9’s botnet, the ctOS grid—all sitting behind one last command.' },
      { tone: 'irc', speaker: '<nyx@zerobyte>', text: 'Whatever you push tonight, there is no rollback. Type `decide` to review your four endings and execute Stage Two.' },
      { tone: 'system', text: 'OBJECTIVE 05: Run `decide` in the terminal (or click Execute Final Choice) to pick your ending.' },
    ],
  },
};

export const FINAL_CHOICES: ChoiceOption[] = [
  {
    id: 'end_blackout',
    label: 'Execute Blackout (Mr. Robot)',
    commandHint: 'choose 1',
    description: 'Wipe OmniCorp debt ledgers and shut down ctOS sector 07. High chaos, total reset.',
    effects: { rebel: 3, trace: 20, xp: 200 },
    flagKey: 'final_choice',
    flagValue: 'BLACKOUT',
    responseLines: [
      { tone: 'warn', text: 'Executing ledger wipe sequence... flushing redundant replicas...' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'Five/Nine all over again. Lights flicker out down the avenue.' },
    ],
  },
  {
    id: 'end_ghost',
    label: 'Leak Evidence to CERT (Watch Dogs)',
    commandHint: 'choose 2',
    description: 'Keep power online, sinkhole the crack botnet, and publish signed proof to independent auditors.',
    effects: { vigilante: 3, trace: -10, xp: 240 },
    flagKey: 'final_choice',
    flagValue: 'GHOST_IN_GRID',
    responseLines: [
      { tone: 'success', text: 'PGP-signed evidence archive mirrored to 14 CERT relays and press rooms.' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'The truth spreads faster than a blackout—and nobody loses hospital power.' },
    ],
  },
  {
    id: 'end_syndicate',
    label: 'Hijack RACK9 Botnet (Syndicate)',
    commandHint: 'choose 3',
    description: 'Redirect the Vice Noir crack C2 beacon under your own keys and own the surveillance grid.',
    effects: { shadow: 3, trace: 15, xp: 200 },
    flagKey: 'final_choice',
    flagValue: 'SYNDICATE_KING',
    responseLines: [
      { tone: 'warn', text: 'Rewriting XOR C2 key... ownership transferred to Zero fingerprint.' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'Palmetto is locked out. Every camera on the harbor belongs to us now.' },
    ],
  },
  {
    id: 'end_corp',
    label: 'Sell Zero-Day to OmniCorp (Double Agent)',
    commandHint: 'choose 4',
    description: 'Trade ZeroByte’s relay list and the vault exploit for immunity, badge access, and silence.',
    effects: { corp: 3, trace: -30, xp: 180 },
    flagKey: 'final_choice',
    flagValue: 'DOUBLE_AGENT',
    responseLines: [
      { tone: 'dim', text: 'Uploading dossier to executive-counsel@omnicorp.example...' },
      { tone: 'story', speaker: 'MONOLOGUE', text: 'Warrant cleared. Coffee gets more expensive from here.' },
    ],
  },
];

export const IRC_ARCHIVE: Record<number, { speaker: string; text: string }[]> = {
  1: [
    { speaker: '<nyx@zerobyte>', text: 'If you forget commands, just run `help` or `hint`. Start with `nmap 10.0.4.12`.' },
    { speaker: '<ray@zerobyte>', text: 'I left a hidden key file in `/home/zero`. Try `ls -a` like a real sysadmin.' },
  ],
  2: [
    { speaker: '<nyx@zerobyte>', text: 'ctOS cameras are sending unverified TLS certs. Flag it in `sniffer`!' },
    { speaker: '<ray@zerobyte>', text: 'Also check `grid`—classic flat OT/IT network. Rotate those conduit nodes.' },
  ],
  3: [
    { speaker: '<ray@zerobyte>', text: 'People really download "ViceNoir_Crack_FREE_2026.exe" and turn off antivirus.' },
    { speaker: '<nyx@zerobyte>', text: 'Find the mismatched SHA-256 and the XOR stealer string in `crack`.' },
  ],
  4: [
    { speaker: '<nyx@zerobyte>', text: 'Look closely at `/var/log/auth.log` — IP `185.220.101.44` lit up the WAF with SQLi.' },
    { speaker: '<ray@zerobyte>', text: 'And ROT13 is NOT encryption. OmniCorp still uses it on dispatch headers.' },
  ],
  5: [
    { speaker: '<nyx@zerobyte>', text: 'All relays are armed. Run `decide` when you are ready to end the loop.' },
  ],
};

export function getMissionSteps(state: GameState): MissionStep[] {
  return [
    {
      id: 'm1',
      act: 1,
      actTitle: 'Act I · Hello, Friend',
      objective: 'Scan ctOS Relay (`10.0.4.12`) & inspect cleartext packet',
      hint: 'Run `nmap 10.0.4.12` in the terminal (or click the ctOS Relay node in Network Map).',
      suggestedCommands: ['ls', 'cat manifest.note', 'nmap 10.0.4.12', 'sniffer'],
      targetTab: 'network',
      completed: Boolean(state.flags['scanned_relay']),
    },
    {
      id: 'm2',
      act: 2,
      actTitle: 'Act II · ctOS Grid',
      objective: 'Bypass the Harbor Power & Traffic conduit puzzle',
      hint: 'Open the Grid tab (`grid`) and route power from SRC to VAULT.',
      suggestedCommands: ['grid', 'sniffer', 'irc'],
      targetTab: 'grid',
      completed: state.gridSolved,
    },
    {
      id: 'm3',
      act: 3,
      actTitle: 'Act III · Vice Noir Crack Lab',
      objective: 'Triage the fake GTA-style game crack & choose its fate',
      hint: 'Open Crack Lab (`crack`), verify the SHA-256 mismatch, flag the stealer string, and commit your decision.',
      suggestedCommands: ['crack', 'cat tools/vicenoir_crack.info'],
      targetTab: 'cracklab',
      completed: state.crackLabSolved,
    },
    {
      id: 'm4',
      act: 4,
      actTitle: 'Act IV · Forensics & Logs',
      objective: 'Decode the ROT13 token & flag the brute-force IP in Forensics',
      hint: 'Open Forensics (`forensics`) or run `cat /var/log/auth.log`.',
      suggestedCommands: ['forensics', 'cat /var/log/auth.log', 'cat loot/ctos_cipher.txt'],
      targetTab: 'forensics',
      completed: state.forensicsSolved,
    },
    {
      id: 'm5',
      act: 5,
      actTitle: 'Act V · Stage Two',
      objective: 'Execute your final choice to unlock 1 of 4 endings',
      hint: 'Type `decide` or pick an option when prompted.',
      suggestedCommands: ['decide', 'status', 'codex'],
      targetTab: 'network',
      completed: Boolean(state.activeEnding),
    },
  ];
}

export function resolveEnding(state: GameState): EndingId {
  const chosen = state.flags['final_choice'];
  if (
    chosen === 'BLACKOUT' ||
    chosen === 'GHOST_IN_GRID' ||
    chosen === 'SYNDICATE_KING' ||
    chosen === 'DOUBLE_AGENT'
  ) {
    return chosen;
  }

  // Fallback by highest alignment
  const entries: [EndingId, number][] = [
    ['BLACKOUT', state.alignment.rebel],
    ['GHOST_IN_GRID', state.alignment.vigilante],
    ['SYNDICATE_KING', state.alignment.shadow],
    ['DOUBLE_AGENT', state.alignment.corp],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}
