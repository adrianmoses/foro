"use client";

import { useCallback, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { Button } from "@/components/ui/button";

interface PlaidLinkButtonProps {
  onSuccess: () => void;
}

export function PlaidLinkButton({ onSuccess }: PlaidLinkButtonProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const createLinkToken = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/plaid/create-link-token", {
        method: "POST",
      });
      const data = await response.json();
      setLinkToken(data.link_token);
    } catch (error) {
      console.error("Error creating link token:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken, metadata) => {
      try {
        await fetch("/api/plaid/exchange-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            public_token: publicToken,
            metadata,
          }),
        });

        await fetch("/api/plaid/sync", { method: "POST" });
        onSuccess();
      } catch (error) {
        console.error("Error exchanging token:", error);
      }
    },
    onExit: (error) => {
      if (error) console.error("Plaid Link exit error:", error);
      setLinkToken(null);
    },
  });

  if (!linkToken) {
    return (
      <Button onClick={createLinkToken} disabled={loading}>
        {loading ? "Preparing..." : "Connect Bank Account"}
      </Button>
    );
  }

  return (
    <Button onClick={() => open()} disabled={!ready}>
      {ready ? "Connect Bank Account" : "Loading..."}
    </Button>
  );
}
