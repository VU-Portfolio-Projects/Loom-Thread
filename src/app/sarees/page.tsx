import type { Metadata } from "next";
import { Suspense } from "react";
import { Listing, ListingView } from "@/components/Listing";

export const metadata: Metadata = {
  title: "All handloom sarees",
  description: "Kanjivaram, Banarasi, Chanderi, Jamdani, ikat and more. Filter by weave, fabric, colour, occasion and price.",
  alternates: { canonical: "/sarees" },
};

export default function SareesPage() {
  return (
    <Suspense fallback={<ListingView query="" />}>
      <Listing />
    </Suspense>
  );
}
