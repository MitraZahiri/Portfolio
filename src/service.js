/**
 * Where the drawings of all visitors are kept: Cloud Firestore, asked over plain HTTP. A new drawing
 * goes into `waiting`, which only Mitra can read. What Mitra says yes to moves to `shown`, which
 * everybody can read. The service itself enforces this (tools/service/firestore.rules), not this file.
 * With an empty service.json there is no service, and drawings stay in the visitor's own browser.
 */
export const MOST = 12; // drawings that a visit loads
export const LARGEST = 20000; // letters in one drawing, the same as in the rules
const PATIENCE = 6000; // ms

export function createService({ project, key }, ask = (...a) => fetch(...a)) {
  if (!project || !key) return null;
  const root = `projects/${project}/databases/(default)/documents`;
  let token = null;

  async function post(url, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const answer = await ask(`${url}?key=${encodeURIComponent(key)}`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(PATIENCE) });
    if (!answer.ok) throw Object.assign(new Error(`the service said ${answer.status}`), { status: answer.status });
    return answer.json();
  }
  const store = (what, body) => post(`https://firestore.googleapis.com/v1/${root}:${what}`, body);
  const commit = (...writes) => store('commit', { writes });
  const write = (where, id, text) => ({
    update: { name: `${root}/${where}/${id}`, fields: { drawing: { stringValue: text } } },
    updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  });
  const remove = (where, id) => ({ delete: `${root}/${where}/${id}` });

  /** [{ id, text, drawing }], the newest first. drawing is as pack() in memory.js made it, not checked yet. */
  async function list(where, limit) {
    const rows = await store('runQuery', { structuredQuery: { from: [{ collectionId: where }], orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }], limit } });
    return rows.filter((r) => r.document).map(({ document: d }) => {
      const text = d.fields?.drawing?.stringValue ?? '';
      let drawing = [];
      try { drawing = JSON.parse(text); } catch { /* no drawing */ }
      return { id: d.name.split('/').at(-1), text, drawing };
    });
  }

  return {
    /** What everybody can see. */
    shown: (limit = MOST) => list('shown', limit),
    /** Hands a drawing in. It waits for Mitra. */
    async send(drawing) {
      const text = JSON.stringify(drawing);
      if (text.length > LARGEST) throw new Error('too large');
      await commit(write('waiting', crypto.randomUUID(), text));
    },
    // --- only for Mitra
    async signIn(email, password) {
      token = null;
      token = (await post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword', { email, password, returnSecureToken: true })).idToken;
    },
    waiting: () => list('waiting', 50),
    approve: ({ id, text }) => commit(write('shown', id, text), remove('waiting', id)),
    refuse: ({ id }) => commit(remove('waiting', id)),
    takeDown: ({ id }) => commit(remove('shown', id)),
  };
}
