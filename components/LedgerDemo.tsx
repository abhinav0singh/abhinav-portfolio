"use client";

import { useState } from "react";

type Entry = { id: number; amount: number; key: string };
type Log = { text: string; tone: "ok" | "warn" | "bad" };

const START = 5000;
const AMOUNT = 500;

export default function LedgerDemo() {
  const [idempotent, setIdempotent] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [log, setLog] = useState<Log[]>([{ text: "Ready. Send a transfer, then simulate a network drop.", tone: "ok" }]);
  const [seq, setSeq] = useState(1);
  const [lastKey, setLastKey] = useState<string | null>(null);

  const balance = START - entries.reduce((sum, e) => sum + e.amount, 0);
  const push = (l: Log) => setLog((prev) => [l, ...prev].slice(0, 5));

  const post = (key: string, retry: boolean) => {
    if (idempotent && entries.some((e) => e.key === key)) {
      push({ text: `retry ${key} → replayed stored result · no new entry`, tone: "ok" });
      return;
    }
    setEntries((es) => [{ id: seq, amount: AMOUNT, key }, ...es].slice(0, 8));
    setSeq((n) => n + 1);
    push(retry ? { text: `retry ${key} → DUPLICATE debit posted`, tone: "bad" } : { text: `POST /transfer ${key} → 201 · debit ₹${AMOUNT} posted`, tone: "ok" });
  };

  const send = () => {
    const key = `idem_${Math.random().toString(36).slice(2, 7)}`;
    setLastKey(key);
    post(key, false);
  };
  const retry = () => {
    if (!lastKey) { push({ text: "Send a transfer first.", tone: "warn" }); return; }
    push({ text: "⚡ connection dropped before the response. client retries…", tone: "warn" });
    post(lastKey, true);
  };
  const reset = () => { setEntries([]); setLastKey(null); setSeq(1); setLog([{ text: "Ledger reset.", tone: "ok" }]); };

  const overdrawn = entries.length > new Set(entries.map((e) => e.key)).size;

  return (
    <div className="ledger-demo">
      <div className="ledger-head">
        <div><span>derived balance</span><strong className={overdrawn ? "is-bad" : ""}>₹{balance.toLocaleString("en-IN")}</strong></div>
        <label className="ledger-toggle"><input type="checkbox" checked={idempotent} onChange={(e) => setIdempotent(e.target.checked)} /><i /> idempotency keys {idempotent ? "on" : "off"}</label>
      </div>
      <div className="ledger-actions">
        <button onClick={send}>Send ₹{AMOUNT} transfer</button>
        <button onClick={retry} className="is-ghost">Drop connection + retry</button>
        <button onClick={reset} className="is-ghost">Reset</button>
      </div>
      <div className="ledger-rows" aria-live="polite">
        {entries.length === 0 && <div className="ledger-empty">append-only ledger is empty</div>}
        {entries.map((e) => <div key={e.id} className="ledger-row"><b>#{e.id}</b><span>debit −₹{e.amount}</span><code>{e.key}</code></div>)}
      </div>
      <div className="ledger-log">{log.map((l, i) => <p key={`${i}-${l.text}`} data-tone={l.tone}>{l.text}</p>)}</div>
    </div>
  );
}
