import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PayForm } from "@/components/PayForm";
import { getVenueBySlug } from "@/lib/venues";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) {
    return { title: "Parking" };
  }
  return {
    title: `Pay · ${venue.name}`,
    description: `Pay for parking at ${venue.name}.`,
  };
}

export default async function VenuePayPage({ params }: Props) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  return <PayForm venue={{ slug: venue.slug, name: venue.name }} />;
}
