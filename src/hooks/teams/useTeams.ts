"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  answerJoin,
  askToJoin,
  checkTeamSlug,
  closeTeam,
  createTeam,
  inviteInvestor,
  leaveTeam,
  makeLeader,
  removeMember,
  searchInvestor,
  setMemberRole,
  updateTeam,
  uploadTeamLogo,
} from "@/actions/teams/teams";
import { useAvailability } from "@/hooks/shared/useAvailability";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { checkLogo, checkTeam, isTeamSlug, TEAMS_PATH, teamHref, toSlug } from "@/lib/teams/teams";
import type { ActionResult, ApiError } from "@/types/shared";
import type { FoundInvestor, JoinAnswer, Team, TeamMember, TeamQueue, TeamVisibility } from "@/types/teams";

/** State for the Team screens. The components in src/components/teams only render what these return. */

const through = (call: () => Promise<ActionResult<unknown>>) => call();
const checkSlug = (slug: string) => checkTeamSlug(slug);

/**
 * Runs one change at a time. `busy` names the one running, so its button can
 * say so. Afterwards the page is read again, even after a refusal: a "no"
 * usually means someone else changed the team first.
 */
function useChange() {
  const router = useRouter();
  const { run } = useServerAction(through);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function change(name: string, call: () => Promise<ActionResult<unknown>>): Promise<boolean> {
    setBusy(name);
    setError(null);
    const res = await run(call);
    setBusy(null);
    if (!res.ok) setError(res.error);
    router.refresh();
    return res.ok;
  }

  return { router, busy, error, clearError: () => setError(null), change };
}

/** Joining: accept, decline, ask, cancel. Also the leader's side: approve, reject, cancel an invite. */
export function useJoin() {
  const { router, busy, error, change } = useChange();
  return {
    busy,
    error,
    ask: (slug: string) => change("ask", () => askToJoin(slug)),
    answer: (id: string, answer: JoinAnswer) => change(`${answer}:${id}`, () => answerJoin(id, answer)),
    /** From the list of invites: opens the team once joined. */
    accept: async (id: string, slug: string) => {
      if (await change(`accept:${id}`, () => answerJoin(id, "accept"))) router.push(teamHref(slug));
    },
  };
}

export type MemberStep = "menu" | "remove" | "leader";

/** The member whose sheet is open, and what the leader or a moderator can do to them. */
export function useMembers(slug: string) {
  const { busy, error, clearError, change } = useChange();
  const [open, setOpen] = useState<{ member: TeamMember; step: MemberStep } | null>(null);

  async function act(name: string, call: () => Promise<ActionResult<unknown>>) {
    if (await change(name, call)) setOpen(null);
  }

  return {
    member: open?.member ?? null,
    step: open?.step ?? "menu",
    busy,
    error,
    show: (member: TeamMember) => {
      clearError();
      setOpen({ member, step: "menu" });
    },
    ask: (step: MemberStep) => setOpen((o) => (o ? { ...o, step } : o)),
    hide: () => setOpen(null),
    remove: () => open && act("remove", () => removeMember(slug, open.member.username)),
    setModerator: (on: boolean) => open && act("role", () => setMemberRole(slug, open.member.username, on ? "moderator" : "member")),
    makeLeader: () => open && act("leader", () => makeLeader(slug, open.member.username)),
  };
}

/** Find one investor by mobile number or username, then invite them. */
export function useInvite(slug: string) {
  const { busy, error, change } = useChange();
  const { run: search, pending: searching } = useServerAction(searchInvestor);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<FoundInvestor | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFound(null);
    setProblem(null);
    const res = await search(slug, q);
    if (!res.ok) return setProblem(res.error.fields?.q ?? res.error.message);
    if (!res.data.found) return setProblem("No investor has that mobile number or username. Check it and try again.");
    setFound(res.data.found);
  }

  async function invite() {
    if (found && (await change("invite", () => inviteInvestor(slug, found.username)))) setFound({ ...found, status: "invited" });
  }

  return {
    q,
    setQ: (v: string) => {
      setQ(v);
      setFound(null);
      setProblem(null);
    },
    found,
    problem,
    searching,
    inviting: busy === "invite",
    error,
    onSubmit,
    invite,
  };
}

/** Leave, or close the team; both end on the Team page. */
export function useLeaveTeam(slug: string) {
  const { router, busy, error, clearError, change } = useChange();
  const [asking, setAsking] = useState<"leave" | "close" | null>(null);

  async function confirm() {
    const done = await change("leave", () => (asking === "close" ? closeTeam(slug) : leaveTeam()));
    if (!done) return;
    setAsking(null);
    router.push(TEAMS_PATH);
  }

  return {
    asking,
    ask: (what: "leave" | "close") => {
      clearError();
      setAsking(what);
    },
    stay: () => setAsking(null),
    confirm,
    busy: busy !== null,
    error,
  };
}

/** Name, username, description, logo and (when editing) who sees the members: creating a team and its settings. */
export function useTeamForm(saved: Team | null) {
  const router = useRouter();
  const { run: create, pending: creating } = useServerAction(createTeam);
  const { run: update, pending: updating } = useServerAction(updateTeam);
  const { run: upload, pending: uploading } = useServerAction(uploadTeamLogo);

  const [form, setForm] = useState({ name: saved?.name ?? "", slug: saved?.slug ?? "", description: saved?.description ?? "" });
  const [visibility, setVisibility] = useState<TeamVisibility>(saved?.memberVisibility ?? "members");
  const [logo, setLogo] = useState<{ file: File; preview: string } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);
  // The team exists but its logo didn't upload: sending again must not try to create it twice.
  const [made, setMade] = useState<string | null>(null);

  const typed = isTeamSlug(form.slug) && form.slug !== saved?.slug && !made ? form.slug : null;
  const slugState = useAvailability(typed, checkSlug);

  const clearField = (field: string) => setFields((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== field)));

  function set(field: keyof typeof form, value: string) {
    setDone(false);
    setForm((f) => ({ ...f, [field]: field === "slug" ? toSlug(value) : value }));
    clearField(field);
  }

  function chooseLogo(file: File | null) {
    if (!file) return;
    const problem = checkLogo(file);
    if (problem) return setFields((f) => ({ ...f, logo: problem }));
    if (logo) URL.revokeObjectURL(logo.preview);
    setLogo({ file, preview: URL.createObjectURL(file) });
    clearField("logo");
    setDone(false);
  }

  function fail(e: ApiError) {
    setFields(e.fields ?? {});
    setError(e.fields ? null : e);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setDone(false);
    setError(null);
    const { value, fields: problems } = checkTeam(form);
    setFields(problems);
    if (Object.keys(problems).length) return;

    let slug = made;
    if (!slug) {
      const res = saved ? await update(saved.slug, { ...value, memberVisibility: visibility }) : await create(value);
      if (!res.ok) return fail(res.error);
      slug = res.data.slug;
      if (!saved) setMade(slug);
    }
    if (logo) {
      const body = new FormData();
      body.append("logo", logo.file);
      const res = await upload(slug, body);
      if (!res.ok) return fail(res.error);
      URL.revokeObjectURL(logo.preview);
      setLogo(null);
    }
    if (!saved || slug !== saved.slug) router.replace(teamHref(slug));
    router.refresh();
    setDone(true);
  }

  return {
    form,
    set,
    visibility,
    setVisibility: (v: TeamVisibility) => {
      setDone(false);
      setVisibility(v);
    },
    logoPreview: logo?.preview ?? saved?.logoUrl ?? null,
    chooseLogo,
    slugState,
    fields: slugState.status === "taken" ? { ...fields, slug: slugState.message } : fields,
    error,
    /** Created, but the logo still has to go up. */
    made: made !== null,
    skipLogo: () => {
      if (made) router.replace(teamHref(made));
    },
    busy: creating || updating || uploading,
    done,
    onSubmit,
  };
}

export type TeamTab = "members" | "requests" | "invite" | "settings";

/** The open tab on the leader's and moderators' team page. */
export function useTeamTabs(queue: TeamQueue | null, isLeader: boolean) {
  const [tab, setTab] = useState<TeamTab>("members");
  const tabs: Array<{ id: TeamTab; label: string }> = [
    { id: "members", label: "Members" },
    { id: "requests", label: queue?.requests.length ? `Requests (${queue.requests.length})` : "Requests" },
    { id: "invite", label: "Invite" },
    ...(isLeader ? [{ id: "settings" as const, label: "Settings" }] : []),
  ];
  // A leader who hands the team over while on Settings lands back on Members.
  return { tab: tabs.some((t) => t.id === tab) ? tab : ("members" as const), setTab, tabs };
}
