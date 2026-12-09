"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function AutoRefresh({ seconds }: { seconds: number }) {
  const r = useRouter();
  useEffect(() => { const i = setInterval(() => r.refresh(), seconds * 1000); return () => clearInterval(i); }, [r, seconds]);
  return null;
}
