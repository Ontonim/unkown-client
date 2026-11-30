"use client";

import { useRouter } from "next/navigation";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { Icon } from "@/components/ui";

export function SignOutButton() {
  const router = useRouter();
  const { signOut, pending } = useSignOut();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        await signOut();
        router.push("/login");
        router.refresh();
      }}
      className="flex h-14 w-full items-center gap-3 px-5 text-left text-sm font-medium text-danger-700 transition-colors hover:bg-danger-50 disabled:cursor-wait disabled:opacity-70"
    >
      <Icon name="logout" className="size-5" />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
