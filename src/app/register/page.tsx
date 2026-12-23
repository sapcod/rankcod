"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthModal } from "@/components/auth-modal";

export default function RegisterRedirectPage() {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();

  useEffect(() => {
    router.replace("/");
    setTimeout(() => openAuthModal("register"), 50);
  }, [router, openAuthModal]);

  return null;
}
