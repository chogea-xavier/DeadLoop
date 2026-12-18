export const LOCAL_CLI_SCRIPT = `#!/usr/bin/env node
/**
 * DEADLOOP — Standalone Local Terminal Hacking Simulation
 * Inspired by Mr. Robot & Watch Dogs (100% safe cybersecurity education sim)
 *
 * Run locally with zero external dependencies:
 *   node deadloop.mjs
 */

import readline from 'node:readline';

const C = {
  reset: '\\x1b[0m',
  dim: '\\x1b[2m',
  bold: '\\x1b[1m',
  green: '\\x1b[32m',
  brightGreen: '\\x1b[92m',
  amber: '\\x1b[33m',
  red: '\\x1b[31m',
  cyan: '\\x1b[36m',
  white: '\\x1b[97m',
};

const state = {
  act: 1,
  trace: 8,
  xp: 0,
  cwd: '/home/zero',
  flags: new Set(),
  ending: null,
  files: {
    '/home/zero/readme.txt': [
      'HELLO, FRIEND.',
      'You are playing DEADLOOP inside your real local terminal.',
      'Commands: help, ls, cat <file>, nmap <ip>, irc, sniffer, crack, forensics, grid, decide, status, quit',
    ].join('\\n'),
    '/home/zero/manifest.note': [
      '--- ZEROBYTE INTERNAL MEMO ---',
      '1. OmniCorp manages 68% of consumer debt ledgers.',
      '2. ctOS city relay sits at 10.0.4.12 (run: nmap 10.0.4.12).',
      '3. RACK9 leaked "ViceNoir_Crack_Installer.sim" with a hidden stealer.',
    ].join('\\n'),
    '/var/log/auth.log': [
      'Dec 18 02:14:22 omni-db sshd[8821]: Failed password for root from 185.220.101.44',
      'Dec 18 02:14:24 omni-db sshd[8821]: Failed password for admin from 185.220.101.44',
      'Dec 18 02:16:40 omni-api waf[901]: BLOCKED SQLi: " OR 1=1 -- from 185.220.101.44',
    ].join('\\n'),
  },
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function print(text, color = C.white) {
  console.log(\`\${color}\${text}\${C.reset}\`);
}

function banner() {
  console.clear();
  print(\`
  ____  _____    _    ____  _     ___   ___  ____
 |  _ \\\\| ____|  / \\\\  |  _ \\\\| |   / _ \\\\ / _ \\\\|  _ \\\\
 | | | |  _|   / _ \\\\ | | | | |  | | | | | | | |_) |
 | |_| | |___ / ___ \\\\| |_| | |__| |_| | |_| |  __/
 |____/|_____/_/   \\\\_\\\\____/|_____\\\\___/ \\\\___/|_|
  \`, C.brightGreen);
  print('  Local Terminal Edition  ·  Cyber-Defense Story Simulation', C.dim);
  print('  Inspired by Mr. Robot & Watch Dogs  ·  Type "help" for commands\\n', C.dim);
  print('[MONOLOGUE] Hello, friend. Every system leaves a log. Even the ones watching you.', C.cyan);
  print('<nyx@zerobyte> Read manifest.note and run "nmap 10.0.4.12" to begin.\\n', C.amber);
}

function rot13(s) {
  return s.replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function showStatus() {
  print(\`\\n  ACT: \${state.act}/5   |   TRACE: \${state.trace}%   |   CYBER XP: \${state.xp}   |   FLAGS: \${state.flags.size}/4\`, C.brightGreen);
  print(\`  Completed: recon=\${state.flags.has('recon')} grid=\${state.flags.has('grid')} crack=\${state.flags.has('crack')} forensics=\${state.flags.has('forensics')}\\n\`, C.dim);
}

function runCommand(raw) {
  const line = raw.trim();
  if (!line) return prompt();
  const [cmd, ...rest] = line.split(/\\s+/);
  const arg = rest.join(' ');

  switch (cmd.toLowerCase()) {
    case 'help':
      print('\\n  Shell & Story Commands:', C.brightGreen);
      print('    ls                  List files in current workspace');
      print('    cat <file>          Read readme.txt, manifest.note, or /var/log/auth.log');
      print('    nmap <ip>           Scan ctOS node (start with: nmap 10.0.4.12)');
      print('    irc                 Read ZeroByte crew chatter');
      print('    sniffer             Inspect live simulated packet stream');
      print('    grid                Solve ctOS Harbor substation relay override');
      print('    crack               Triage the fake Vice Noir VI game crack (interactive!)');
      print('    forensics           Decode ROT13 cipher & identify SQLi IP from logs');
      print('    decide              Execute Stage Two and pick 1 of 4 endings');
      print('    status              Show act, trace level, and Cyber XP');
      print('    clear | quit        Clear screen or exit\\n');
      break;

    case 'ls':
      print('  readme.txt   manifest.note   /var/log/auth.log   ViceNoir_Crack_Installer.sim', C.cyan);
      break;

    case 'cat': {
      const key = arg.startsWith('/') ? arg : \`/home/zero/\${arg}\`;
      const body = state.files[key] || state.files[arg];
      if (!body) {
        print(\`  cat: \${arg || '(missing file)'}: No such file\`, C.red);
      } else {
        print(\`\\n\${body}\\n\`, C.white);
      }
      break;
    }

    case 'irc':
      print('\\n<nyx@zerobyte> Stay quiet. Loud scans spike trace.', C.amber);
      print('<ray@zerobyte> Check "crack" — RACK9 hid an XOR stealer in the Vice Noir repack.', C.amber);
      print('<nyx@zerobyte> When all four labs are clear, run "decide".\\n', C.amber);
      break;

    case 'nmap':
      if (!arg || arg === '10.0.4.12') {
        print('\\n  Scanning 10.0.4.12 (ctos-relay-01)...', C.dim);
        print('  PORT     STATE   SERVICE       NOTE', C.white);
        print('  22/tcp   open    openssh-7.2   Weak key rotation policy', C.amber);
        print('  8080/tcp open    ctos-proxy    ?debug=true leaks API token!', C.brightGreen);
        state.flags.add('recon');
        state.xp += 100;
        state.trace = Math.min(100, state.trace + 8);
        state.act = Math.max(state.act, 2);
        print('  [+100 XP] Lesson: Disable verbose debug headers and restrict admin ports.\\n', C.green);
      } else {
        print(\`  Host \${arg} filtered. Try: nmap 10.0.4.12\`, C.amber);
      }
      break;

    case 'sniffer':
      print('\\n  [02:12:18] ctOS  10.0.4.12 -> 10.0.4.88  GET /api/v1/cam-token?debug=true', C.amber);
      print('  [02:14:22] HTTP  185.220.101.44 -> 172.16.88.19  POST /beacon/steal_cookies', C.red);
      print('  [02:16:40] HTTP  185.220.101.44 -> 10.99.0.10    GET /sso/login?user=admin%27%20OR%201%3D1--', C.red);
      print('  Lesson: Enforce TLS 1.3 and monitor unexpected outbound C2 ports (like 4444).\\n', C.green);
      break;

    case 'grid':
      return rl.question('  [ctOS GRID] Enter relay sequence to isolate OT/IT (hint: 2-4-1): ', (ans) => {
        if (ans.trim().replace(/\\s+/g, '') === '2-4-1' || ans.trim() === '241') {
          state.flags.add('grid');
          state.xp += 120;
          state.act = Math.max(state.act, 3);
          print('  [SUCCESS] Harbor power isolated from camera VLAN. [+120 XP]\\n', C.brightGreen);
        } else {
          state.trace = Math.min(100, state.trace + 6);
          print('  [MISS] Circuit tripped. Trace +6%. Hint: type 2-4-1.\\n', C.red);
        }
        prompt();
      });

    case 'crack':
      print('\\n  === VICE NOIR VI :: CRACK & MALWARE TRIAGE ===', C.amber);
      print('  Claimed SHA-256: 9f8a7c12...e3b4', C.dim);
      print('  Actual  SHA-256: 2d19be04...7a11  [MISMATCH]', C.red);
      print('  Extracted strings:');
      print('    [1] d3d12_renderer.dll  (clean stub)');
      print('    [2] xor(wallet_seed, 0x5A) -> POST http://185.220.101.44:4444/beacon', C.amber);
      print('    [3] audio_mixer_init()  (clean stub)');
      return rl.question('  Which string index hides the trojan dropper? (1/2/3): ', (ans) => {
        if (ans.trim() === '2') {
          state.flags.add('crack');
          state.xp += 150;
          state.act = Math.max(state.act, 4);
          print('  [VERIFIED] Supply-chain infostealer isolated! [+150 XP]', C.brightGreen);
          print('  Lesson: Unofficial game cracks frequently bundle credential stealers.\\n', C.green);
        } else {
          print('  [SAFE] Not quite—check the POST beacon pointing to port 4444.\\n', C.amber);
        }
        prompt();
      });

    case 'forensics': {
      const cipher = 'CBFRVQBA_TNGRJNL_2026';
      print(\`\\n  Intercepted ROT13 token: \${cipher}\`, C.cyan);
      print('  Auth log attacker IP: check /var/log/auth.log', C.dim);
      return rl.question('  Enter the brute-force IP from auth.log: ', (ans) => {
        if (ans.trim() === '185.220.101.44') {
          state.flags.add('forensics');
          state.xp += 140;
          state.act = 5;
          print(\`  [DECODED] Token = \${rot13(cipher)}  [+140 XP]\`, C.brightGreen);
          print('  Lesson: Base64/ROT13 is encoding, NOT encryption. Use prepared statements for SQL.\\n', C.green);
        } else {
          print('  [RETRY] Run "cat /var/log/auth.log" and look at the repeated Failed password IP.\\n', C.amber);
        }
        prompt();
      });
    }

    case 'decide':
      print('\\n  === STAGE TWO :: CHOOSE YOUR ENDING ===', C.brightGreen);
      print('  [1] Five/Nine Blackout   — Wipe OmniCorp debt & darken ctOS (Mr. Robot)');
      print('  [2] Ghost in the Grid    — Publish signed proof to CERT (Watch Dogs)');
      print('  [3] Palmetto\\'s Crown     — Hijack the Vice Noir botnet for yourself');
      print('  [4] Clean Slate          — Sell the zero-day to OmniCorp for immunity');
      return rl.question('  Select ending (1-4): ', (ans) => {
        const map = {
          '1': ['Five/Nine Blackout', 'Debt scores reset to zero. The skyline blinks in amber emergency light.'],
          '2': ['Ghost in the Grid', 'CERT sinkholes the botnet while hospitals keep power. Quiet victory.'],
          '3': ['Palmetto\\'s Crown', 'The syndicate answers to your PGP key now.'],
          '4': ['Clean Slate, Dirty Hands', 'Warrant gone. Corner desk assigned. NDA signed.'],
        };
        const choice = map[ans.trim()];
        if (!choice) {
          print('  Cancelled. Pick 1, 2, 3, or 4 when ready.\\n', C.amber);
        } else {
          print(\`\\n  *** ENDING UNLOCKED: \${choice[0]} ***\`, C.brightGreen);
          print(\`  \${choice[1]}\`, C.white);
          print(\`  Final Cyber XP: \${state.xp + 200}  ·  Trace: \${state.trace}%\\n\`, C.dim);
          rl.close();
          return;
        }
        prompt();
      });

    case 'status':
      showStatus();
      break;

    case 'clear':
      banner();
      break;

    case 'quit':
    case 'exit':
      print('  Session closed. Stay sharp, friend.\\n', C.dim);
      rl.close();
      return;

    default:
      print(\`  bash: \${cmd}: command not found. Type "help".\`, C.red);
  }
  prompt();
}

function prompt() {
  rl.question(\`\${C.brightGreen}zero@deadloop\${C.reset}:\${C.cyan}\${state.cwd}\${C.reset}$ \`, runCommand);
}

banner();
prompt();
`;

export const LOCAL_README_MD = `# DEADLOOP — Local Terminal Edition

An interactive Mr. Robot & Watch Dogs inspired cybersecurity story simulation playable right in your real terminal (zero external npm packages needed).

## Quick Start

\`\`\`bash
# Option A: From the cloned repository
node cli/deadloop.mjs

# Option B: Downloaded standalone script
node deadloop.mjs
\`\`\`

## Included Interactive Tools
- \`nmap 10.0.4.12\` — Network recon & exposure analysis
- \`sniffer\` — Simulated packet inspection & cleartext token detection
- \`grid\` — ctOS substation segmentation puzzle
- \`crack\` — Fictional Vice Noir VI crack malware-triage lab (SHA-256 + string analysis)
- \`forensics\` — Auth log brute-force/SQLi triage & ROT13 decoder
- \`decide\` — Branching Stage Two finale with 4 distinct endings

All exploits, cracks, IPs, and beacons are fictional and strictly for defensive cybersecurity education.
`;
