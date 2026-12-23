"use client";

import AppError from "./(app)/error";

export default function PublicError({ reset }: { reset: () => void }) {
  return <main id="main-content" tabIndex={-1} className="sf-container sf-auth-flow"><AppError reset={reset} /></main>;
}
