/** IndexedDB crash-recovery chunks for in-progress recordings (local-only). */

const DB_NAME = "rapgenius-recovery-v1";
const STORE = "chunks";

export type RecoveryMeta = {
  sessionId: string;
  index: number;
  mime?: string;
  createdAt: number;
  projectId?: string | null;
  takeName?: string;
  /** Optional free-form flags from the recorder */
  [key: string]: unknown;
};

export type RecoveryChunkRecord = {
  id: string;
  sessionId: string;
  index: number;
  blob: Blob;
  meta: RecoveryMeta;
};

export type RecoverySession = {
  sessionId: string;
  chunks: RecoveryChunkRecord[];
  totalBytes: number;
  createdAt: number;
  updatedAt: number;
  mime: string;
  meta: RecoveryMeta | null;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("sessionId", "sessionId", { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function chunkId(sessionId: string, index: number): string {
  return `${sessionId}::${index}`;
}

export async function saveRecoveryChunk(
  sessionId: string,
  blobChunk: Blob,
  meta: Partial<RecoveryMeta> & { index?: number } = {},
): Promise<void> {
  if (!sessionId) throw new Error("sessionId required");
  const db = await openDb();
  try {
    const index =
      typeof meta.index === "number"
        ? meta.index
        : await nextIndex(db, sessionId);
    const record: RecoveryChunkRecord = {
      id: chunkId(sessionId, index),
      sessionId,
      index,
      blob: blobChunk,
      meta: {
        sessionId,
        index,
        createdAt: Date.now(),
        mime: blobChunk.type || meta.mime || "audio/webm",
        ...meta,
      },
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function nextIndex(db: IDBDatabase, sessionId: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const idx = tx.objectStore(STORE).index("sessionId");
    const req = idx.getAll(sessionId);
    req.onsuccess = () => {
      const rows = (req.result || []) as RecoveryChunkRecord[];
      if (!rows.length) {
        resolve(0);
        return;
      }
      resolve(Math.max(...rows.map((r) => r.index)) + 1);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function loadRecovery(
  sessionId: string,
): Promise<RecoverySession | null> {
  if (!sessionId) return null;
  const db = await openDb();
  try {
    const rows = await new Promise<RecoveryChunkRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const idx = tx.objectStore(STORE).index("sessionId");
      const req = idx.getAll(sessionId);
      req.onsuccess = () => resolve((req.result || []) as RecoveryChunkRecord[]);
      req.onerror = () => reject(req.error);
    });
    if (!rows.length) return null;
    rows.sort((a, b) => a.index - b.index);
    const createdAt = Math.min(
      ...rows.map((r) => r.meta?.createdAt || Date.now()),
    );
    const updatedAt = Math.max(
      ...rows.map((r) => r.meta?.createdAt || Date.now()),
    );
    const totalBytes = rows.reduce((n, r) => n + (r.blob?.size || 0), 0);
    const mime =
      rows[0]?.meta?.mime || rows[0]?.blob?.type || "audio/webm";
    return {
      sessionId,
      chunks: rows,
      totalBytes,
      createdAt,
      updatedAt,
      mime,
      meta: rows[rows.length - 1]?.meta ?? null,
    };
  } finally {
    db.close();
  }
}

export async function clearRecovery(sessionId: string): Promise<void> {
  if (!sessionId) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const idx = store.index("sessionId");
      const cursorReq = idx.openCursor(IDBKeyRange.only(sessionId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      cursorReq.onerror = () => reject(cursorReq.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export type RecoverySessionSummary = Omit<RecoverySession, "chunks"> & {
  chunkCount: number;
};

export async function listRecoveries(): Promise<RecoverySessionSummary[]> {
  const db = await openDb();
  try {
    const rows = await new Promise<RecoveryChunkRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result || []) as RecoveryChunkRecord[]);
      req.onerror = () => reject(req.error);
    });

    const bySession = new Map<string, RecoveryChunkRecord[]>();
    for (const row of rows) {
      const list = bySession.get(row.sessionId) || [];
      list.push(row);
      bySession.set(row.sessionId, list);
    }

    const out: RecoverySessionSummary[] = [];
    for (const [sessionId, list] of bySession) {
      list.sort((a, b) => a.index - b.index);
      const createdAt = Math.min(
        ...list.map((r) => r.meta?.createdAt || Date.now()),
      );
      const updatedAt = Math.max(
        ...list.map((r) => r.meta?.createdAt || Date.now()),
      );
      out.push({
        sessionId,
        totalBytes: list.reduce((n, r) => n + (r.blob?.size || 0), 0),
        createdAt,
        updatedAt,
        mime: list[0]?.meta?.mime || list[0]?.blob?.type || "audio/webm",
        meta: list[list.length - 1]?.meta ?? null,
        chunkCount: list.length,
      });
    }
    out.sort((a, b) => b.updatedAt - a.updatedAt);
    return out;
  } finally {
    db.close();
  }
}

/** Concatenate all chunks for a session into one Blob (for resume / save). */
export async function assembleRecoveryBlob(
  sessionId: string,
): Promise<Blob | null> {
  const session = await loadRecovery(sessionId);
  if (!session || !session.chunks.length) return null;
  return new Blob(
    session.chunks.map((c) => c.blob),
    { type: session.mime },
  );
}
