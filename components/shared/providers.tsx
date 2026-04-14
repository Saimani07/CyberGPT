// components/shared/providers.tsx
"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: "rgb(47, 47, 47)",
            color: "rgb(236, 236, 241)",
            border: "1px solid rgb(55, 55, 55)",
            borderRadius: "12px",
            fontSize: "14px",
            padding: "10px 16px",
          },
          success: {
            iconTheme: { primary: "rgb(16, 163, 127)", secondary: "white" },
          },
          error: {
            iconTheme: { primary: "rgb(239, 68, 68)", secondary: "white" },
          },
          duration: 3000,
        }}
      />
    </SessionProvider>
  );
}
