import { PaymentGatewayClient } from "@/components/PaymentGatewayClient";

type Props = {
  searchParams: Promise<{
    session?: string;
  }>;
};

export default async function PaymentGatewayPage({ searchParams }: Props) {
  const { session = "" } = await searchParams;
  return <PaymentGatewayClient sessionId={session} />;
}
