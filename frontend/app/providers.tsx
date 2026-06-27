"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import { useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1 },
    },
  }));

  return (
    <QueryClientProvider client={client}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "hsl(220, 13%, 14%)",
              color: "hsl(220, 14%, 93%)",
              border: "1px solid hsl(220, 11%, 20%)",
              fontSize: "13px",
              borderRadius: "8px",
            },
          }}
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
