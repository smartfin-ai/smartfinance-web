import { notFound } from "next/navigation";

import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("p1", "unavailable");

// Unknown addresses render the localized not-found page, inside <html lang dir>.
export default function UnknownPage() {
  notFound();
}
