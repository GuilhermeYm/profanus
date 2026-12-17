"use client";

import { useEffect, useState } from "react";

/** O CDN reescreve mailto e endereços em HTML antes da hidratação.
 * O endereço continua legível sem JS. O link é ativado no navegador. */
export function ContactEmail({ email }: { email: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const [name, domain] = email.split("@");
  return (
    <a
      href={ready ? `mailto:${email}` : undefined}
      className="inline-flex min-h-11 items-center underline-offset-[6px] hover-fine:text-alabaster-100 hover-fine:underline hover-fine:decoration-ember"
    >
      {name}<span>@</span>{domain}
    </a>
  );
}
