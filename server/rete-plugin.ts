// Plugin Vite: server WebSocket sulla stessa porta dell'app (5190), percorso /rete.
// Tiene lo stato condiviso del network, lo salva in data/stato.json e inoltra i segnali effimeri
// (chiamate WebRTC, squilli, presenza) senza salvarli. Nessun dato sanitario reale: solo dati della demo.
import type { Plugin } from 'vite';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import { networkInterfaces } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync, createReadStream, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { riduci, statoIniziale } from '../src/core/stato';
import type { Azione, Stato } from '../src/core/model';

const FILE = resolve(process.cwd(), process.env.GIARDINO_STATO ?? 'data/stato.json');
const APK = resolve(process.cwd(), 'dist-android/Giardino.apk');

function carica(): Stato {
  try {
    if (existsSync(FILE)) return JSON.parse(readFileSync(FILE, 'utf8')) as Stato;
  } catch { /* file rovinato: si riparte dal seme */ }
  return statoIniziale();
}

function ipLan(): string[] {
  const out: string[] = [];
  for (const lista of Object.values(networkInterfaces())) for (const n of lista ?? []) if (n.family === 'IPv4' && !n.internal) out.push(n.address);
  return out;
}

export function retePlugin(): Plugin {
  let stato: Stato = carica();
  let timerSalva: NodeJS.Timeout | null = null;
  const salva = () => {
    if (timerSalva) return;
    timerSalva = setTimeout(() => {
      timerSalva = null;
      try { mkdirSync(resolve(process.cwd(), 'data'), { recursive: true }); writeFileSync(FILE, JSON.stringify(stato)); } catch { /* */ }
    }, 400);
  };

  const wss = new WebSocketServer({ noServer: true, maxPayload: 6 * 1024 * 1024 }); // messaggi vocali in data URL
  const chi = new Map<WebSocket, string>(); // socket -> id persona (presenza)

  const manda = (c: WebSocket, m: unknown) => { if (c.readyState === WebSocket.OPEN) c.send(JSON.stringify(m)); };
  const presenza = () => {
    const online = [...new Set(chi.values())];
    for (const c of wss.clients) manda(c, { tipo: 'presenza', online });
  };
  const diffondi = () => { const m = { tipo: 'stato', stato }; for (const c of wss.clients) manda(c, m); };

  wss.on('connection', (ws) => {
    manda(ws, { tipo: 'stato', stato });
    ws.on('message', (raw) => {
      let m: { tipo?: string; azione?: Azione; io?: string; a?: string; da?: string } | null = null;
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m) return;
      if (m.tipo === 'azione' && m.azione && typeof m.azione.t === 'string') {
        stato = riduci(stato, m.azione);
        diffondi();
        salva();
      } else if (m.tipo === 'ciao' && typeof m.io === 'string') {
        chi.set(ws, m.io);
        presenza();
      } else if (m.tipo === 'segnale' && typeof m.a === 'string') {
        // inoltro a chi e' quella persona (o a tutti con '*'), mai salvato
        for (const [c, id] of chi) if (c !== ws && (m.a === '*' || id === m.a)) manda(c, m);
      }
    });
    ws.on('close', () => { chi.delete(ws); presenza(); });
  });

  const aggancia = (http: Server | null | undefined) => {
    if (!http) return;
    http.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      if (!req.url?.startsWith('/rete')) return;
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    });
  };

  const api = (port: number | undefined) => (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url === '/api/info') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ip: ipLan(), port: port ?? 5190, apk: existsSync(APK) }));
      return;
    }
    if (req.url === '/Giardino.apk' && existsSync(APK)) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Length', String(statSync(APK).size));
      createReadStream(APK).pipe(res);
      return;
    }
    if (req.url === '/api/reset' && req.method === 'POST') {
      stato = riduci(stato, { t: 'reset' });
      diffondi();
      salva();
      res.end('ok');
      return;
    }
    next();
  };

  return {
    name: 'giardino-rete',
    configureServer(server) {
      aggancia(server.httpServer as Server | null);
      server.middlewares.use(api(server.config.server.port));
    },
    configurePreviewServer(server) {
      aggancia(server.httpServer as unknown as Server);
      server.middlewares.use(api(server.config.preview.port));
    },
  };
}
