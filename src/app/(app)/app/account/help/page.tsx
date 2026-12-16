import type { Metadata } from "next";
import { AppPage } from "@/components/app-shell/AppShell";
import { AccountNav, PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { HelpGuides } from "@/components/account/HelpGuides";
import { HELP_PATH } from "@/lib/navigation/app";

export const metadata: Metadata = { title: "Help and guides · Account" };

export default function HelpPage() {
  return (
    <AppPage>
      <PageHeader
        back={{ href: "/app/account", label: "Account" }}
        title="Help and guides"
        intro="How Unisonex works, what we charge and how to reach us. Each guide opens right here."
      />
      <TaskLayout className="mt-6" aside={<AccountNav current={HELP_PATH} />}>
        <HelpGuides />
      </TaskLayout>
    </AppPage>
  );
}
