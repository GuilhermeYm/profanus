"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Field } from "@/components/ui/field";
import { AuthSubmit } from "./auth-submit";
import { FormAlert } from "./form-alert";
import { authErrorMessage, postJson, safeNextPath } from "./auth-api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failures, setFailures] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  // O campo fica desativado durante o pedido; o foco só pode voltar depois.
  useEffect(() => {
    if (!pending && failures > 0) passwordRef.current?.focus();
  }, [pending, failures]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const trimmedEmail = email.trim();
    const nextEmailError = EMAIL_RE.test(trimmedEmail) ? null : "Informe um e-mail válido.";
    const nextPasswordError = password.length > 0 ? null : "Informe a senha.";
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setFormError(null);
    if (nextEmailError || nextPasswordError) {
      const field = nextEmailError ? "email" : "password";
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();
      return;
    }

    setPending(true);
    try {
      const result = await postJson("/api/auth/login", { email: trimmedEmail, password });
      if (!result.ok) {
        setFormError(authErrorMessage(result.status, result.body));
        setFailures((n) => n + 1);
        return;
      }
      router.replace(safeNextPath(searchParams.get("next")) as Route);
      router.refresh();
    } catch {
      setFormError("Sem conexão com o servidor. Verifique a rede e tente de novo.");
      setFailures((n) => n + 1);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <Field
        label="E-mail"
        className="max-sm:text-base"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        disabled={pending}
        value={email}
        error={emailError ?? undefined}
        onChange={(event) => {
          setEmail(event.target.value);
          if (emailError) setEmailError(null);
          if (formError) setFormError(null);
        }}
      />

      <Field
        ref={passwordRef}
        label="Senha"
        name="password"
        className="max-sm:text-base"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        required
        disabled={pending}
        value={password}
        error={passwordError ?? undefined}
        onChange={(event) => {
          setPassword(event.target.value);
          if (passwordError) setPasswordError(null);
          if (formError) setFormError(null);
        }}
      />

      <div className="-mt-2 flex flex-wrap items-center justify-between gap-x-3 font-text text-base">
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={showPassword}
            disabled={pending}
            onChange={(event) => setShowPassword(event.target.checked)}
            className="size-4 accent-ember"
          />
          Mostrar senha
        </label>
        <Link
          href={"/redefinir" as Route}
          className="inline-flex min-h-11 items-center text-ember-text underline decoration-ember underline-offset-4 transition-colors duration-140 ease-smooth hover:text-alabaster-100"
        >
          Esqueci minha senha
        </Link>
      </div>

      <AuthSubmit pending={pending} className="mt-1">
        {pending ? "Entrando…" : "Entrar"}
      </AuthSubmit>
    </form>
  );
}
