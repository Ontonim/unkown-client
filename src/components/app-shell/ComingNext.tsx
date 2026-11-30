import { ButtonLink, EmptyState, type IconName } from "@/components/ui";
import { APP_HOME } from "@/lib/navigation/app";

/** A tab whose screen is built in a later step of docs/investor-app-plan.md. */
export function ComingNext({ icon, title, children }: { icon: IconName; title: string; children: string }) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      action={
        <ButtonLink href={APP_HOME} variant="secondary">
          Back to home
        </ButtonLink>
      }
    >
      {children}
    </EmptyState>
  );
}
