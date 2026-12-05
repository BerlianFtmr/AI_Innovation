"use client";

import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/format";

/**
 * Waktu relatif ("8 bulan yang lalu").
 * Date.now() tidak boleh dipanggil saat prerender (Next.js 16 Cache Components),
 * jadi dihitung di useEffect setelah mount.
 */
export default function RelativeTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    setLabel(relativeTime(iso));
  }, [iso]);

  return <span className={className}>{label}</span>;
}
