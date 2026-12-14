import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const REGISTRY_DIR = path.resolve(__dirname, '.gp7_runtime');
const REGISTRY_FILE = path.join(REGISTRY_DIR, 'dossier_registry.json');
const INITIAL_DOSSIER_BASE = 315;
const MAX_CANDIDATURES_PER_CANDIDATE = 3;

interface CandidateAllocation {
  dossierBase: number;
  slotsUsed: number[];
  entitiesUsed: string[];
}

interface DossierRegistryState {
  nextBase: number;
  candidates: Record<string, CandidateAllocation>;
}

function createInitialRegistry(): DossierRegistryState {
  return {
    nextBase: INITIAL_DOSSIER_BASE,
    candidates: {},
  };
}

function readRegistryFromDisk(): DossierRegistryState {
  try {
    if (!fs.existsSync(REGISTRY_FILE)) {
      return createInitialRegistry();
    }
    const raw = fs.readFileSync(REGISTRY_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DossierRegistryState>;
    const nextBase =
      typeof parsed.nextBase === 'number' && parsed.nextBase >= INITIAL_DOSSIER_BASE
        ? Math.floor(parsed.nextBase)
        : INITIAL_DOSSIER_BASE;
    const candidates =
      parsed.candidates && typeof parsed.candidates === 'object' ? parsed.candidates : {};
    return { nextBase, candidates };
  } catch {
    return createInitialRegistry();
  }
}

function writeRegistryToDisk(state: DossierRegistryState): void {
  fs.mkdirSync(REGISTRY_DIR, { recursive: true });
  const tmpFile = `${REGISTRY_FILE}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, REGISTRY_FILE);
}

// Verrou asynchrone sérialisant strictement toute réservation ou libération de numéro de dossier
let registryLockQueue: Promise<void> = Promise.resolve();

function withRegistryLock<T>(task: (state: DossierRegistryState) => Promise<T> | T): Promise<T> {
  const run = registryLockQueue.then(async () => {
    const state = readRegistryFromDisk();
    const result = await task(state);
    writeRegistryToDisk(state);
    return result;
  });
  registryLockQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function isSafeId(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= 80 && !['__proto__', 'constructor', 'prototype'].includes(val.trim());
}

async function startServer() {
  const app = express();
  app.use('/api/local-admissions', express.json({ limit: '512kb' }));

  // Endpoint atomique de réservation de plage consécutive (3 numéros par candidat) et contrôle d'unicité par entité
  app.post('/api/local-admissions/reserve-dossier', async (req, res) => {
    const body = (req.body || {}) as {
      candidatId?: unknown;
      entityId?: unknown;
      anneeAcademique?: unknown;
      existingEntities?: unknown;
      existingDossiers?: unknown;
      preferredBase?: unknown;
    };

    if (!isSafeId(body.candidatId) || !isSafeId(body.entityId)) {
      res.status(400).json({
        ok: false,
        message: 'Identifiant candidat et identifiant entité requis.',
      });
      return;
    }

    const candidatId = body.candidatId.trim();
    const entityId = body.entityId.trim().toUpperCase();
    const anneeAcademique =
      typeof body.anneeAcademique === 'string' && body.anneeAcademique.trim().length > 0
        ? body.anneeAcademique.trim()
        : '';
    const registryKey = anneeAcademique ? `${candidatId}::${anneeAcademique}` : candidatId;
    const clientEntities = Array.isArray(body.existingEntities)
      ? body.existingEntities.filter((e): e is string => typeof e === 'string').map((e) => e.trim().toUpperCase())
      : [];
    const clientDossiers = Array.isArray(body.existingDossiers)
      ? body.existingDossiers.filter((d): d is string => typeof d === 'string').map((d) => d.trim())
      : [];
    const preferredBase =
      typeof body.preferredBase === 'number' && Number.isInteger(body.preferredBase) && body.preferredBase >= INITIAL_DOSSIER_BASE
        ? body.preferredBase
        : null;

    try {
      const outcome = await withRegistryLock((state) => {
        const usedBases = new Set<number>(
          Object.values(state.candidates).map((c) => c.dossierBase)
        );
        for (const numStr of clientDossiers) {
          if (/^\d{5}$/.test(numStr)) {
            const b = Math.floor(Number(numStr) / 100);
            if (b >= INITIAL_DOSSIER_BASE) usedBases.add(b);
          }
        }

        let rec = Object.prototype.hasOwnProperty.call(state.candidates, registryKey)
          ? state.candidates[registryKey]
          : undefined;

        if (!rec) {
          let base = preferredBase && !usedBases.has(preferredBase) ? preferredBase : state.nextBase;
          while (usedBases.has(base)) {
            base += 1;
          }
          rec = {
            dossierBase: base,
            slotsUsed: [],
            entitiesUsed: [],
          };
          state.candidates[registryKey] = rec;
          if (base >= state.nextBase) {
            state.nextBase = base + 1;
          }
        }

        // Fusionner les entités déjà enregistrées côté client pour cette campagne
        for (const ent of clientEntities) {
          if (ent && !rec.entitiesUsed.includes(ent)) {
            rec.entitiesUsed.push(ent);
          }
        }

        if (rec.entitiesUsed.includes(entityId)) {
          return {
            status: 409,
            payload: {
              ok: false,
              message: `Inscription refusée : ce candidat possède déjà une inscription dans l'entité ${entityId}${anneeAcademique ? ` (${anneeAcademique})` : ''}.`,
            },
          };
        }

        // Vérifier aussi les numéros déjà portés par ce candidat dans sa plage réservée
        for (const numStr of clientDossiers) {
          if (/^\d+$/.test(numStr)) {
            const num = Number(numStr);
            const slotCandidate = num - rec.dossierBase * 100;
            if (slotCandidate >= 1 && slotCandidate <= MAX_CANDIDATURES_PER_CANDIDATE && !rec.slotsUsed.includes(slotCandidate)) {
              rec.slotsUsed.push(slotCandidate);
            }
          }
        }

        if (rec.entitiesUsed.length >= MAX_CANDIDATURES_PER_CANDIDATE || rec.slotsUsed.length >= MAX_CANDIDATURES_PER_CANDIDATE) {
          return {
            status: 400,
            payload: {
              ok: false,
              message: `Limite réglementaire atteinte : maximum ${MAX_CANDIDATURES_PER_CANDIDATE} candidatures par candidat${anneeAcademique ? ` pour la campagne ${anneeAcademique}` : ''}.`,
            },
          };
        }

        const nextSlot = [1, 2, 3].find((s) => !rec!.slotsUsed.includes(s));
        if (!nextSlot) {
          return {
            status: 400,
            payload: {
              ok: false,
              message: 'Plage de 3 numéros consécutifs déjà entièrement attribuée pour ce candidat.',
            },
          };
        }

        rec.slotsUsed.push(nextSlot);
        rec.slotsUsed.sort((a, b) => a - b);
        rec.entitiesUsed.push(entityId);

        const numeroDossier = String(rec.dossierBase * 100 + nextSlot);
        return {
          status: 201,
          payload: {
            ok: true,
            numeroDossier,
            dossierBase: rec.dossierBase,
            slot: nextSlot,
            rang: nextSlot - 1,
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch {
      res.status(500).json({
        ok: false,
        message: 'Erreur interne lors de la réservation atomique du numéro de dossier.',
      });
    }
  });

  app.post('/api/local-admissions/release-entity', async (req, res) => {
    const body = (req.body || {}) as {
      candidatId?: unknown;
      entityId?: unknown;
      anneeAcademique?: unknown;
      numeroDossier?: unknown;
    };
    if (!isSafeId(body.candidatId) || !isSafeId(body.entityId)) {
      res.status(400).json({ ok: false });
      return;
    }
    const candidatId = body.candidatId.trim();
    const entityId = body.entityId.trim().toUpperCase();
    const anneeAcademique =
      typeof body.anneeAcademique === 'string' && body.anneeAcademique.trim().length > 0
        ? body.anneeAcademique.trim()
        : '';
    const registryKey = anneeAcademique ? `${candidatId}::${anneeAcademique}` : candidatId;
    const numeroDossier = typeof body.numeroDossier === 'string' ? body.numeroDossier.trim() : '';

    await withRegistryLock((state) => {
      const rec =
        (Object.prototype.hasOwnProperty.call(state.candidates, registryKey)
          ? state.candidates[registryKey]
          : undefined) ||
        (Object.prototype.hasOwnProperty.call(state.candidates, candidatId)
          ? state.candidates[candidatId]
          : undefined);
      if (rec) {
        rec.entitiesUsed = rec.entitiesUsed.filter((e) => e !== entityId);
        if (/^\d+$/.test(numeroDossier)) {
          const slot = Number(numeroDossier) - rec.dossierBase * 100;
          rec.slotsUsed = rec.slotsUsed.filter((s) => s !== slot);
        }
      }
    });
    res.json({ ok: true });
  });

  app.post('/api/local-admissions/reset-registry', async (_req, res) => {
    await withRegistryLock((state) => {
      state.nextBase = INITIAL_DOSSIER_BASE;
      state.candidates = {};
    });
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GP7 Web server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
