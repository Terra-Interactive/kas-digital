/**
 * Storage. Two backends behind one interface:
 *  - shared: the Claude artifact database, when the page runs as an artifact. Everyone
 *    sees the same ledger and the access level from the Share menu sets the role
 *    (Viewer = anggota, Contributor = panitia, Editor = bendahara).
 *  - local: localStorage in this browser, seeded with sample data. Used everywhere else
 *    (npm run dev, Vercel, a downloaded copy).
 */
import { sampleData } from './sample';
import { COLS, emptyData, type Col, type Data, type Role } from './types';

export interface Store {
  mode: 'local' | 'shared';
  /** The highest role this viewer holds. */
  level: Role;
  /** Opaque id of the viewer in the shared store. */
  me: string | null;
  canUpload: boolean;
  put(col: Col, id: string, data: object): Promise<boolean>;
  del(col: Col, id: string): Promise<boolean>;
  /** Upload a receipt; resolves its stored reference. */
  upload(file: File): Promise<{ nota: string; type: string } | null>;
  /** URL to show a stored receipt, or '' if there is nothing to show. */
  notaUrl(nota: string): string;
  /** Display name for the person who recorded something. */
  nameOf(by: string): string;
}

export interface Hooks {
  onData(d: Data): void;
  onNote(msg: string, warn?: boolean): void;
  onError(msg: string): void;
}

const LOCAL_KEY = 'kas-terbuka:data';

/* ------------------------------------------------------------------ */
/* Local                                                               */
/* ------------------------------------------------------------------ */

function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 700 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}

function localStore(h: Hooks, note: string): Store {
  let data: Data = emptyData();
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
    if (saved && saved.rab) data = { ...emptyData(), ...saved };
    else data = sampleData();
  } catch {
    data = sampleData();
  }
  const save = () => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    } catch {
      h.onError('Peramban menolak penyimpanan lokal; perubahan hilang saat dimuat ulang.');
    }
    h.onData(data);
  };
  h.onNote(note);
  queueMicrotask(() => h.onData(data));
  return {
    mode: 'local',
    level: 2,
    me: 'Anda',
    canUpload: true,
    async put(col, id, doc) {
      (data[col] as Record<string, unknown>)[id] = doc;
      save();
      return true;
    },
    async del(col, id) {
      delete (data[col] as Record<string, unknown>)[id];
      save();
      return true;
    },
    async upload(file) {
      if (!file.type.startsWith('image/')) {
        h.onError('Mode lokal hanya menyimpan foto. Untuk PDF, tempel link Google Drive.');
        return null;
      }
      const nota = await shrinkImage(file);
      return nota ? { nota, type: 'image/jpeg' } : null;
    },
    notaUrl: (nota) => (nota.startsWith('data:image/') ? nota : ''),
    nameOf: (by) => (by ? by : 'Data simulasi'),
  };
}

/* ------------------------------------------------------------------ */
/* Shared (Claude artifact runtime)                                    */
/* ------------------------------------------------------------------ */

/* The runtime is untyped here on purpose: only the calls below are used. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Runtime = { use(name: string): Promise<any> };
const runtime = (): Runtime | null => {
  const c = (window as unknown as { claude?: Runtime }).claude;
  return c && typeof c.use === 'function' ? c : null;
};

function failMessage(e: unknown) {
  const code = (e as { code?: string } | null)?.code;
  if (code === 'invalid_argument') return 'Peran Anda tidak diizinkan mengubah data ini.';
  if (code === 'quota_exceeded') return 'Penyimpanan penuh. Hapus data lama dulu.';
  return 'Gagal menyimpan. Coba lagi sebentar lagi.';
}

async function sharedStore(rt: Runtime, db: any, h: Hooks): Promise<Store> {
  const user = await rt.use('user');
  let canEdit = false;
  let canWrite: boolean | null = null;
  let me: string | null = null;
  if (user) {
    try { canEdit = !!(await user.canEdit()); } catch {}
    try { canWrite = await user.can('data.write'); } catch {}
    try { me = await user.id(); } catch {}
  }
  // can('data.write') null = not told: keep the inputs and let refused writes decide.
  const level: Role = canEdit ? 2 : canWrite === false ? 0 : 1;
  const assets = level >= 1 ? await rt.use('assets') : null;

  const data = emptyData();
  const names: Record<string, string> = {};
  const loaded = new Set<Col>();
  // Anggota cannot read raw transactions (they hold payer names): don't ask.
  const cols = COLS.filter((c) => c !== 'tx' || level >= 1);

  async function resolveNames() {
    if (!user) return;
    const ids = [...new Set(Object.values(data.tx).map((x) => x?.by).filter((b): b is string => !!b && !(b in names)))];
    if (!ids.length) return;
    try {
      const ps = await user.profiles(ids);
      ids.forEach((id) => (names[id] = ps?.[id]?.name || 'Anggota tim'));
      h.onData(data);
    } catch {}
  }

  h.onNote('Buku kas bersama. Contoh bertanda simulasi bisa dihapus bendahara di halaman verifikasi.');
  const timer = setTimeout(() => {
    if (loaded.size < cols.length) h.onNote('Data belum bisa dijangkau. Yang tampil mungkin belum terbaru.', true);
  }, 10000);
  for (const c of cols) {
    db.collection(c).onSnapshot(
      (snap: any) => {
        const o: Record<string, unknown> = {};
        for (const d of snap.docs) o[d.id] = d.data();
        (data as unknown as Record<Col, unknown>)[c] = o;
        if (!snap.metadata.fromCache) {
          loaded.add(c);
          if (loaded.size === cols.length) clearTimeout(timer);
        }
        h.onData(data);
        if (c === 'tx') resolveNames();
      },
      (err: any) => {
        loaded.add(c);
        if (loaded.size === cols.length) clearTimeout(timer);
        if (err?.code !== 'invalid_argument') h.onNote('Sambungan ke buku kas terputus. Muat ulang halaman nanti.', true);
      },
    );
  }

  return {
    mode: 'shared',
    level,
    me,
    canUpload: !!assets,
    async put(col, id, doc) {
      try {
        await db.collection(col).doc(id).set(doc);
        return true;
      } catch (e) {
        h.onError(failMessage(e));
        return false;
      }
    },
    async del(col, id) {
      try {
        await db.collection(col).doc(id).delete();
        return true;
      } catch (e) {
        h.onError(failMessage(e));
        return false;
      }
    },
    async upload(file) {
      if (!assets) return null;
      try {
        const a = await assets.upload(file);
        return { nota: String(a.id), type: String(a.contentType || file.type) };
      } catch (e: any) {
        h.onError(e?.code === 'unsupported_type' && e.message ? String(e.message) : 'Nota gagal diunggah; transaksi dikirim tanpa foto.');
        return null;
      }
    },
    notaUrl: (nota) => (nota && nota !== 'sim' ? '/_blob/' + encodeURIComponent(nota) : ''),
    nameOf: (by) => (!by ? 'Data simulasi' : names[by] || 'Anggota tim'),
  };
}

export async function connect(h: Hooks): Promise<Store> {
  const rt = runtime();
  if (!rt) return localStore(h, 'Mode lokal: data simulasi, tersimpan hanya di peramban ini.');
  h.onNote('Menghubungkan ke buku kas bersama…');
  const db = await rt.use('db');
  if (!db) return localStore(h, 'Buku kas bersama tidak tersedia di tampilan ini. Mode lokal: data tersimpan di peramban ini saja.');
  return sharedStore(rt, db, h);
}
