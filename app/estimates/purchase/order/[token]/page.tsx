import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicOrderView from "@/components/purchase/PublicOrderView";
import { getPublicOrderByToken } from "@/lib/purchase/repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Purchase Order | Adco Caterers",
  robots: { index: false, follow: false },
};

export default async function PublicOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const order = await getPublicOrderByToken(token);
  if (!order) notFound();

  return <PublicOrderView order={order} />;
}
