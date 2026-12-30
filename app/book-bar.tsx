"use client";
import { useEffect, useState } from "react";

/** On phones, keeps a booking button in reach whenever no other one, nor the form, is on screen. */
export function BookBar({ href, label }: { href: string; label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const watcher = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) isIntersecting ? visible.add(target) : visible.delete(target);
      setShown(visible.size === 0);
    });
    document.querySelectorAll("[data-book], .doorway").forEach((element) => watcher.observe(element));
    return () => watcher.disconnect();
  }, []);
  return (
    <div className="book-bar" data-shown={shown || undefined}>
      <a href={href}>{label}</a>
    </div>
  );
}
