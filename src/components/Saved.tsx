"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { backend, backendAvailable, type SavedWeek } from "@/lib/backend";
import { money, when } from "@/lib/format";
import { localise, MARKETS } from "@/lib/markets";
import { decodeSettings, encodeSettings, recipe, weekCost, type Settings } from "@/lib/plan";
import type { Catalogue } from "@/lib/types";

type Props = { catalogue: Catalogue; settings: Settings; total: number; onOpen: (settings: Settings) => void };

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  USER_ALREADY_EXISTS: "That email already has an account. Sign in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "That email already has an account. Sign in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
};

export function Saved({ catalogue, settings, total, onOpen }: Props) {
  const market = MARKETS[catalogue.market];
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [weeks, setWeeks] = useState<SavedWeek[]>([]);
  const [creating, setCreating] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await backend().from("saved_weeks").select("id, settings, total, created_at").order("created_at", { ascending: false }).limit(10);
    if (error) setMessage("Your saved weeks could not be loaded. Try again in a moment.");
    else setWeeks((data ?? []) as unknown as SavedWeek[]);
  }, []);

  useEffect(() => {
    if (!backendAvailable) return;
    backend().auth.getSession()
      .then(({ data }) => {
        setEmail(data?.session?.user.email ?? null);
        if (data?.session) void load();
      })
      .catch(() => setEmail(null));
  }, [load]);

  if (!backendAvailable) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const address = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setMessage("");
    try {
      const auth = backend().auth;
      const { error } = creating
        ? await auth.signUp.email({ email: address, password, name: address.split("@")[0] })
        : await auth.signIn.email({ email: address, password });
      if (error) setMessage(MESSAGES[error.code ?? ""] ?? "That did not work. Check your details and try again.");
      else {
        setEmail(address);
        await load();
      }
    } catch {
      setMessage("Sign-in is unavailable right now. Everything else still works.");
    } finally {
      setBusy(false);
    }
  };

  const act = async (run: () => PromiseLike<{ error: unknown }>, done: string) => {
    setBusy(true);
    const { error } = await run();
    setMessage(error ? "That did not save. Try again in a moment." : done);
    if (!error) await load();
    setBusy(false);
  };

  return (
    <section aria-labelledby="saved" className="card p-4 sm:p-5">
      <h2 id="saved" className="text-xl font-bold">Saved weeks</h2>
      <p className="text-sm text-muted">Save a week and see how its price moves.</p>
      {email === undefined && <p className="mt-3 text-sm">Checking sign-in…</p>}

      {email === null && (
        <form onSubmit={submit} className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-semibold">Email<input className="field mt-1 font-normal" type="email" name="email" autoComplete="email" required /></label>
          <label className="text-sm font-semibold">Password<input className="field mt-1 font-normal" type="password" name="password" minLength={8} autoComplete={creating ? "new-password" : "current-password"} required /></label>
          <button className="btn border-accent bg-accent text-on-accent" disabled={busy}>{creating ? "Create account" : "Sign in"}</button>
          <button type="button" className="btn" onClick={() => { setCreating(!creating); setMessage(""); }}>{creating ? "I have an account" : "I need an account"}</button>
          <p className="text-xs text-muted sm:col-span-2">We keep your email address and the weeks you save, nothing else. You can delete saved weeks at any time.</p>
        </form>
      )}

      {email && (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn border-accent bg-accent text-on-accent" disabled={busy}
              onClick={() => act(() => backend().from("saved_weeks").insert({ settings: encodeSettings(settings), total }), "Week saved.")}>
              Save this week
            </button>
            <button className="btn" onClick={async () => { await backend().auth.signOut(); setEmail(null); setWeeks([]); setMessage(""); }}>Sign out</button>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {weeks.map((week) => {
              const then = decodeSettings(week.settings);
              if (!then) return null;
              const where = MARKETS[then.market];
              const here = then.market === market.id;
              const change = here ? weekCost(catalogue, then.meals, then.people, then.have) - week.total : 0;
              return (
                <li key={week.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <p>
                    <strong>{when(week.created_at, where)}</strong> · {where.label} · {then.people} people · {money(Number(week.total), where)}
                    <span className="block text-muted">{then.meals.slice(0, 3).map((id) => localise(recipe(id)!.name, where)).join(", ")}…</span>
                    {here && (
                      <span className={change > 0.5 ? "text-error" : "text-save"}>
                        {Math.abs(change) <= 0.5 ? "Same price today" : `${change > 0 ? "Up" : "Down"} ${money(Math.abs(change), where)} today`}
                      </span>
                    )}
                  </p>
                  <span className="flex gap-2">
                    {here
                      ? <button className="btn" onClick={() => onOpen(then)}>Open</button>
                      : <a className="btn" href={`${where.path}?${week.settings}`}>Open</a>}
                    <button className="btn text-muted" disabled={busy} aria-label={`Delete week saved ${when(week.created_at, where)}`}
                      onClick={() => act(() => backend().from("saved_weeks").delete().eq("id", week.id), "Deleted.")}>Delete</button>
                  </span>
                </li>
              );
            })}
          </ul>
          {weeks.length === 0 && <p className="mt-2 text-sm text-muted">Nothing saved yet.</p>}
        </div>
      )}
      <p role="status" className="mt-2 text-sm">{message}</p>
    </section>
  );
}
