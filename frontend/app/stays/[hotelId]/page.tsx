import { StayDetailClient } from "@/components/StayDetailClient";

export default async function StayDetailPage({ params }: { params: Promise<{ hotelId: string }> }) {
  const { hotelId } = await params;
  return <StayDetailClient hotelId={hotelId} />;
}
