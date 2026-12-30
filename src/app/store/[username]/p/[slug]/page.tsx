"use client";

import { use } from "react";
import { OfferCheckoutView } from "@/components/creator-studio/offer-checkout-view";

export default function StoreOfferCheckoutPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = use(params);
  return <OfferCheckoutView username={username} slug={slug} returnTo="store" />;
}
