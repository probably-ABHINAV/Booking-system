"use client";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function ConnectionError({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <section className="counter">
      <div role="alert" className="problem">
        <p>The booking system can’t be reached. Nothing has been changed.</p>
        <button
          type="button"
          className="button"
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          Try again
        </button>
      </div>
    </section>
  );
}
