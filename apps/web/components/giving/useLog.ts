import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Expired, type WebSession } from "../../lib/session.js";
import type { RecipientType } from "./Recipient.js";

export function useLog(session: WebSession, owner: string, category: RecipientType | "",
  refresh: () => Promise<unknown>, expire: () => void) {
  const [writing, setWriting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const attempt = useRef<{ type: RecipientType; key: string } | null>(null);
  const mounted = useRef(true);
  const query = useInfiniteQuery({
    queryKey: ["donations", owner, category],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => session.donations(category || undefined, pageParam),
    getNextPageParam: page => page.next,
    retry: false, gcTime: 0
  });
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (query.error instanceof Expired) expire();
  }, [query.error]);

  async function reconcile() {
    const result = await query.refetch();
    if (mounted.current && result.isSuccess) {
      setUncertain(false);
      await refresh();
    }
  }

  async function write(action: () => Promise<unknown>) {
    setWriting(true);
    try {
      await action();
      if (!mounted.current) return;
      attempt.current = null;
      await reconcile();
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof Expired) expire();
      else setUncertain(true);
    } finally {
      if (mounted.current) setWriting(false);
    }
  }

  function create(type: RecipientType) {
    return write(() => {
      if (attempt.current?.type !== type) attempt.current = { type, key: crypto.randomUUID() };
      return session.draftDonation(type, attempt.current.key);
    });
  }

  function advance(id: string, receiptUrl?: string) {
    return write(() => session.advanceDonation(id, receiptUrl
      ? { status: "RECEIPT_SUBMITTED", receiptUrl } : { status: "PLEDGED" }));
  }

  return { query, create, advance, reconcile, uncertain, writing };
}
