"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie-consent");
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem("cookie-consent", "accepted");
    setVisible(false);
  };

  const declineCookies = () => {
    localStorage.setItem("cookie-consent", "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed right-0 bottom-0 left-0 z-50 flex flex-col items-center justify-between gap-3 border-t border-marca-cinza-200 bg-marca-branco/95 p-4 text-marca-cinza-700 shadow-elevada backdrop-blur md:flex-row md:px-6">
      <p className="text-sm">
        Usamos cookies para melhorar sua experiência no site. Leia nossa{" "}
        <Link
          href="/privacy-policy"
          className="font-medium text-marca-preto underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:outline-none"
        >
          Política de Privacidade
        </Link>
        .
      </p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={declineCookies}
          className="h-10 rounded-full border border-marca-cinza-300 px-5 text-sm font-medium text-marca-preto transition-colors hover:border-marca-preto focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:outline-none"
        >
          Recusar
        </button>
        <button
          type="button"
          onClick={acceptCookies}
          className="h-10 rounded-full bg-marca-preto px-5 text-sm font-semibold text-marca-branco transition-colors hover:bg-marca-cinza-800 focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          Aceitar
        </button>
      </div>
    </div>
  );
}
