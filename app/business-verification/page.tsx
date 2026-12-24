"use client";

import { useEffect, useState, type FormEvent } from "react";

type Submission = { user_id: string; status: string; submitted_at: string };

async function request(query = "", init?: RequestInit) {
  const headers = new Headers(init?.headers);
  const token = localStorage.getItem("token");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch("/api/business-verification" + query, { ...init, headers });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}

export default function BusinessVerificationPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState<Submission[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [docs, setDocs] = useState<{ submission: Submission; urls: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    request().then(body => {
      setStatus(body.verification?.status ?? null);
      setReady(true);
    }).catch(error => setMessage(error.message));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Request failed"); }
    finally { setBusy(false); }
  }

  async function loadQueue(next: number) {
    const body = await request(`?mode=queue&offset=${next}`);
    setQueue(body.submissions);
    setOffset(next);
    setDocs(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run(async () => {
      const body = await request("", { method: "POST", body: data });
      setStatus(body.verification.status);
      form.reset();
    });
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <a href="/" className="underline">Quick Sales Hub</a>
      <h1 className="text-2xl font-semibold">Business verification</h1>
      {message && <p role="alert">{message}</p>}
      {ready && <p role="status">{status === "APPROVED" ? "Business Verified" : status === "PENDING" ? "Pending review" : status === "REJECTED" ? "Rejected" : status === "REVOKED" ? "Revoked" : "Not submitted"}</p>}
      {ready && status !== "PENDING" && status !== "APPROVED" && (
        <form onSubmit={submit} className="space-y-4">
          <label className="block">CAC registration
            <input className="block w-full" name="cac" type="file" accept="application/pdf,image/png,image/jpeg" required />
          </label>
          <label className="block">Proof of business address
            <input className="block w-full" name="address" type="file" accept="application/pdf,image/png,image/jpeg" required />
          </label>
          <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">Submit for review</button>
        </form>
      )}
      <section className="space-y-4 border-t pt-4">
        <button disabled={busy} onClick={() => void run(() => loadQueue(0))} className="underline">Admin review queue</button>
        {queue?.length === 0 && <p>No submissions</p>}
        {queue?.map(item => (
          <div key={item.user_id} className="flex flex-wrap items-center gap-3 border-b py-2">
            <span>{item.user_id}</span><span>{item.status}</span>
            <button disabled={busy} className="underline" onClick={() => void run(async () => {
              const body = await request(`?mode=documents&userId=${encodeURIComponent(item.user_id)}`);
              setDocs({ submission: item, urls: body.documents });
            })}>Review documents</button>
          </div>
        ))}
        {offset > 0 && <button disabled={busy} onClick={() => void run(() => loadQueue(offset - 50))}>Previous</button>}
        {queue?.length === 50 && <button disabled={busy} onClick={() => void run(() => loadQueue(offset + 50))}>Next</button>}
        {docs && <div className="space-y-3 border p-4">
          <p>{docs.submission.user_id}</p>
          {docs.urls.map((url, index) => <a key={index} className="block underline" href={url} target="_blank" rel="noopener noreferrer">{index === 0 ? "CAC registration" : "Proof of business address"}</a>)}
          {(docs.submission.status === "PENDING" ? ["APPROVED", "REJECTED"] : docs.submission.status === "APPROVED" ? ["REVOKED"] : []).map(decision => (
            <button key={decision} disabled={busy} className="mr-3 underline" onClick={() => void run(async () => {
              await request("", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: docs.submission.user_id, submittedAt: docs.submission.submitted_at, status: decision }),
              });
              await loadQueue(offset);
            })}>{decision === "APPROVED" ? "Approve" : decision === "REJECTED" ? "Reject" : "Revoke"}</button>
          ))}
        </div>}
      </section>
    </main>
  );
}
