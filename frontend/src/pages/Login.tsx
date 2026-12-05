import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/auth";

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/app";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(username, password);
      const safeNext = next.startsWith("/app") ? next : "/app";
      navigate(safeNext, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-bg text-text lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-border bg-surface px-12 py-10 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark />
          <Wordmark />
        </div>
        <div className="max-w-md">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">Restricted console</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Evidence-first incident response.
          </h1>
          <p className="mt-5 text-sm leading-7 text-text-secondary">
            SAKSI reconstructs the attack from raw evidence, verifies every finding and keeps a
            tamper-evident chain of custody. Only authorised DFIR analysts may open a case.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <ShieldCheck aria-hidden className="size-4 text-green" />
          ML-DSA-65 sealed custody ledger
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark />
            <Wordmark />
          </div>
          <div className="mb-8">
            <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-surface">
              <LockKeyhole aria-hidden className="size-5 text-cyan" />
            </div>
            <h2 className="text-xl font-semibold">Analyst sign-in</h2>
            <p className="mt-2 text-sm text-text-secondary">
              Use your DFIR console credentials to continue.
            </p>
          </div>

          <form className="space-y-4" onSubmit={submit}>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-text-secondary">Username</span>
              <Input
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="dfir"
                required
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-text-secondary">Password</span>
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••"
                required
              />
            </label>

            {error && (
              <p role="alert" className="rounded-md border border-red/40 bg-red/10 px-3 py-2 text-sm text-red">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full" disabled={busy}>
              {busy ? "Signing in" : "Sign in"}
              {!busy && <ArrowRight aria-hidden />}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-text-muted">
            <Link to="/" className="hover:text-text">
              Back to the public overview
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
