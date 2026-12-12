"use client";

import { useTeamForm } from "@/hooks/teams/useTeams";
import { teamLink, VISIBILITY } from "@/lib/teams/teams";
import type { Team } from "@/types/teams";
import { CompanyLogo } from "@/components/products/Visuals";
import { AvailabilityHint, Field, SegmentedControl, SubmitButton, TextInput, errorProps, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { TeamButton, TeamError } from "./parts";

/** Starts a team; with `team`, the leader's settings for it. */
export function TeamForm({ team = null }: { team?: Team | null }) {
  const { form, set, visibility, setVisibility, logoPreview, chooseLogo, slugState, fields, error, made, skipLogo, busy, done, onSubmit } =
    useTeamForm(team);

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-[40rem] space-y-6">
      <div>
        <p className="text-[13px] font-medium text-ink-900">Team logo</p>
        <div className="mt-2 flex items-center gap-4">
          <CompanyLogo name={form.name || "Team"} logoUrl={logoPreview} size="lg" />
          <label className="inline-flex h-11 cursor-pointer items-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 focus-within:ring-2 focus-within:ring-green-500 hover:border-ink-900">
            {logoPreview ? "Change logo" : "Add a logo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-describedby="team-logo-hint"
              onChange={(e) => {
                chooseLogo(e.target.files?.[0] ?? null);
                // So the same file can be chosen again.
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p
          id="team-logo-hint"
          role={fields.logo ? "alert" : undefined}
          className={cn("mt-2 text-xs", fields.logo ? "font-medium text-danger-700" : "text-ink-500")}
        >
          {fields.logo ?? "Optional. PNG, JPEG or WebP, up to 2 MB."}
        </p>
      </div>

      <Field id="team-name" label="Team name" error={fields.name}>
        <TextInput
          id="team-name"
          value={form.name}
          maxLength={40}
          autoComplete="off"
          onChange={(e) => set("name", e.target.value)}
          {...errorProps("team-name", fields.name)}
        />
      </Field>

      <Field
        id="team-slug"
        label="Team username"
        error={fields.slug}
        hint={form.slug ? <span className="break-all">Your link: {teamLink(form.slug)}</span> : "It goes in the link you share."}
        aside={
          <span className="text-xs text-ink-500">
            <AvailabilityHint state={slugState} available="Available" />
          </span>
        }
      >
        <TextInput
          id="team-slug"
          value={form.slug}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => set("slug", e.target.value)}
          {...errorProps("team-slug", fields.slug)}
        />
      </Field>
      {team && form.slug !== team.slug && (
        <p className="-mt-3 text-xs font-medium text-caution-700">Links with the old username will stop working.</p>
      )}

      <Field id="team-description" label="About the team" hint="Optional. Anyone with your link can read this." error={fields.description}>
        <textarea
          id="team-description"
          value={form.description}
          maxLength={300}
          rows={3}
          onChange={(e) => set("description", e.target.value)}
          className={cn(inputClass, "h-auto py-3")}
          {...errorProps("team-description", fields.description)}
        />
      </Field>

      {team && (
        <div>
          <p className="text-[13px] font-medium text-ink-900">Who can see the members</p>
          <SegmentedControl label="Who can see the members" options={VISIBILITY} value={visibility} onChange={setVisibility} className="mt-2" />
          <p className="mt-2 text-xs text-ink-500">{VISIBILITY.find((v) => v.id === visibility)?.explain}</p>
        </div>
      )}

      <TeamError error={error} />
      <SubmitButton busy={busy} busyLabel="Saving…">
        {team ? "Save changes" : made ? "Try the logo again" : "Start team"}
      </SubmitButton>
      {made && !busy && !done && (
        <TeamButton variant="secondary" className="w-full" onClick={skipLogo}>
          Your team is ready. Skip the logo for now
        </TeamButton>
      )}
      <p role="status" className="text-sm font-medium text-success-700">
        {team && done ? "Saved." : ""}
      </p>
    </form>
  );
}
