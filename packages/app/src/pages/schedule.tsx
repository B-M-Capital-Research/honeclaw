import { For, Show, createEffect, createMemo, createSignal } from "solid-js"
import { ActorSelect } from "@/components/actor-select"
import { useCompanyProfiles } from "@/context/company-profiles"
import { usePortfolio } from "@/context/portfolio"
import { useSessions } from "@/context/sessions"
import {
  getSchedule,
  type ScheduleEntry,
  type ScheduleOverview,
  type ScheduleSource,
} from "@/lib/api"
import { actorKey as uiActorKey, mergeActorSummaries, type ActorRef } from "@/lib/actors"
import { SCHEDULE } from "@/lib/admin-content/schedule"
import { tpl } from "@/lib/i18n"

function sourceLabel(source: ScheduleSource): string {
  switch (source) {
    case "digest":
      return SCHEDULE.source.digest
    case "cron_job":
      return SCHEDULE.source.cron_job
  }
}

function sourceBadgeClass(source: ScheduleSource): string {
  switch (source) {
    case "digest":
      return "text-purple-300 bg-purple-500/15"
    case "cron_job":
      return "text-emerald-300 bg-emerald-500/15"
  }
}

function activeCellClass(held: boolean): string {
  return held
    ? "text-amber-300 bg-amber-500/15"
    : "text-emerald-300 bg-emerald-500/15"
}

function scheduleActorKey(actor: ActorRef): string {
  return `${actor.channel.trim()}::${(actor.channel_scope ?? "").trim()}::${actor.user_id.trim()}`
}

function formatPct(value: number): string {
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")
}

function signedBands(values: number[], sign: "+" | "-"): string {
  return values.map((value) => `${sign}${formatPct(value)}%`).join(" / ")
}

export default function SchedulePage() {
  const sessions = useSessions()
  const portfolio = usePortfolio()
  const companyProfiles = useCompanyProfiles()
  const [selectedActor, setSelectedActor] = createSignal<ActorRef | null>(null)
  const [overview, setOverview] = createSignal<ScheduleOverview | null>(null)
  const [loading, setLoading] = createSignal(false)
  const [loadError, setLoadError] = createSignal<string | null>(null)

  const availableActors = createMemo(() =>
    mergeActorSummaries({
      sessions: sessions.state.users.filter((user) => user.user_id !== "ME"),
      portfolios: portfolio.actorsList() ?? [],
      profiles: companyProfiles.actorsList() ?? [],
    }),
  )

  async function refresh(actor = selectedActor()) {
    if (!actor) {
      setLoadError(SCHEDULE.page.err_pick_user)
      setOverview(null)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const nextOverview = await getSchedule(scheduleActorKey(actor))
      setOverview(nextOverview)
    } catch (e) {
      setLoadError(String(e))
      setOverview(null)
    } finally {
      setLoading(false)
    }
  }

  createEffect(() => {
    if (selectedActor()) return
    const first = availableActors()[0]?.actor
    if (!first) return
    setSelectedActor(first)
    void refresh(first)
  })

  return (
    <div class="hf-scrollbar flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-3 text-sm md:p-4">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-lg font-semibold text-[color:var(--text-primary)]">
          {SCHEDULE.page.title}
        </h1>
        <div class="flex items-center gap-1 text-xs text-[color:var(--text-muted)]">
          <span>{SCHEDULE.page.user_label}</span>
          <ActorSelect
            value={selectedActor() ? uiActorKey(selectedActor()!) : ""}
            onChange={(actor) => {
              setSelectedActor(actor)
              if (actor) void refresh(actor)
              else setOverview(null)
            }}
          />
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading()}
          class="rounded border border-[color:var(--border)] px-3 py-1 text-xs text-[color:var(--text-primary)] hover:bg-white/5 disabled:opacity-50"
        >
          {loading() ? SCHEDULE.page.loading_button : SCHEDULE.page.query_button}
        </button>
      </div>

      <Show when={loadError()}>
        <div class="rounded border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          {loadError()}
        </div>
      </Show>

      <Show when={!overview() && loading()}>
        <div class="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-5 py-8 text-center text-xs text-[color:var(--text-muted)]">
          {SCHEDULE.page.loading_overview}
        </div>
      </Show>

      <Show when={!overview() && !loading() && !loadError()}>
        <div class="rounded-xl border border-dashed border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-10 text-center">
          <div class="text-sm font-semibold text-[color:var(--text-primary)]">
            {availableActors().length === 0
              ? SCHEDULE.page.empty_no_users_title
              : SCHEDULE.page.empty_pick_user_title}
          </div>
          <div class="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[color:var(--text-muted)]">
            {availableActors().length === 0
              ? SCHEDULE.page.empty_no_users_desc
              : SCHEDULE.page.empty_pick_user_desc}
          </div>
        </div>
      </Show>

      <Show when={overview()}>
        {(scheduleOverview) => (
          <div class="flex flex-col gap-4">
            <div class="flex flex-wrap gap-3 text-xs">
              <div class="rounded border border-[color:var(--border)] bg-white/5 px-3 py-2">
                <div class="text-[color:var(--text-muted)]">{SCHEDULE.card.actor}</div>
                <div class="font-mono text-[color:var(--text-primary)]">
                  {scheduleOverview().actor}
                </div>
              </div>
              <div class="rounded border border-[color:var(--border)] bg-white/5 px-3 py-2">
                <div class="text-[color:var(--text-muted)]">{SCHEDULE.card.timezone}</div>
                <div class="text-[color:var(--text-primary)]">
                  {scheduleOverview().timezone}
                </div>
              </div>
              <div class="rounded border border-[color:var(--border)] bg-white/5 px-3 py-2">
                <div class="text-[color:var(--text-muted)]">{SCHEDULE.card.quiet_hours}</div>
                <div class="text-[color:var(--text-primary)]">
                  <Show
                    when={scheduleOverview().quiet_hours}
                    fallback={
                      <span class="text-[color:var(--text-muted)]">{SCHEDULE.card.quiet_disabled}</span>
                    }
                  >
                    {(quietHours) => (
                      <>
                        🌙 {quietHours().from} – {quietHours().to}
                        <Show when={quietHours().exempt_kinds.length > 0}>
                          <span class="ml-2 text-[color:var(--text-muted)]">
                            {tpl(SCHEDULE.card.quiet_exempt_prefix, { kinds: quietHours().exempt_kinds.join(", ") })}
                          </span>
                        </Show>
                      </>
                    )}
                  </Show>
                </div>
              </div>
              <div class="rounded border border-[color:var(--border)] bg-white/5 px-3 py-2">
                <div class="text-[color:var(--text-muted)]">{SCHEDULE.card.immediate}</div>
                <div class="text-[color:var(--text-primary)]">
                  {scheduleOverview().immediate.event_engine_enabled
                    ? SCHEDULE.card.event_engine_enabled
                    : SCHEDULE.card.event_engine_disabled}
                </div>
                <div class="text-[color:var(--text-primary)]">
                  {scheduleOverview().immediate.enabled ? SCHEDULE.card.immediate_enabled : SCHEDULE.card.immediate_disabled}
                  {SCHEDULE.card.immediate_min_prefix}
                  {scheduleOverview().immediate.min_severity}
                  <Show when={scheduleOverview().immediate.portfolio_only}>
                    {SCHEDULE.card.immediate_only_portfolio}
                  </Show>
                </div>
              </div>
              <div class="w-full rounded border border-[color:var(--border)] bg-white/5 px-3 py-2 sm:min-w-[22rem] sm:flex-1">
                <div class="text-[color:var(--text-muted)]">{SCHEDULE.card.price_ladder}</div>
                <div class="space-y-1 text-[color:var(--text-primary)]">
                  <Show when={!scheduleOverview().immediate.event_engine_enabled}>
                    <div class="text-amber-400">{SCHEDULE.card.price_engine_disabled}</div>
                  </Show>
                  <Show
                    when={
                      scheduleOverview().immediate.event_engine_enabled &&
                      scheduleOverview().immediate.globally_disabled_kinds.includes("price_alert")
                    }
                  >
                    <div class="text-amber-400">{SCHEDULE.card.price_globally_disabled}</div>
                  </Show>
                  <div>
                    {tpl(SCHEDULE.card.price_up, {
                      first: formatPct(scheduleOverview().immediate.effective_price_alert_policy.up.first_direct_pct),
                      step: formatPct(scheduleOverview().immediate.effective_price_alert_policy.repeat_step_pct),
                    })}
                  </div>
                  <div class="font-mono text-[10px] text-[color:var(--text-muted)]">
                    {signedBands(scheduleOverview().immediate.price_ladder_examples.up, "+")}
                  </div>
                  <div>
                    {tpl(SCHEDULE.card.price_down, {
                      first: formatPct(scheduleOverview().immediate.effective_price_alert_policy.down.first_direct_pct),
                      step: formatPct(scheduleOverview().immediate.effective_price_alert_policy.repeat_step_pct),
                    })}
                  </div>
                  <div class="font-mono text-[10px] text-[color:var(--text-muted)]">
                    {signedBands(scheduleOverview().immediate.price_ladder_examples.down, "-")}
                  </div>
                  <div class="text-[10px] text-[color:var(--text-muted)]">
                    {tpl(SCHEDULE.card.price_candidate_grid, {
                      first: formatPct(scheduleOverview().immediate.effective_price_alert_policy.candidate_first_pct),
                      step: formatPct(scheduleOverview().immediate.effective_price_alert_policy.candidate_step_pct),
                    })}
                  </div>
                  <div class="text-[10px] text-[color:var(--text-muted)]">
                    {scheduleOverview().immediate.high_severity_daily_cap > 0
                      ? tpl(SCHEDULE.card.price_daily_cap, {
                          cap: scheduleOverview().immediate.high_severity_daily_cap,
                        })
                      : SCHEDULE.card.price_daily_cap_disabled}
                  </div>
                  <div class="text-[10px] text-[color:var(--text-muted)]">
                    {scheduleOverview().immediate.same_symbol_cooldown_minutes > 0
                      ? tpl(SCHEDULE.card.price_cooldown, {
                          minutes: scheduleOverview().immediate.same_symbol_cooldown_minutes,
                        })
                      : SCHEDULE.card.price_cooldown_disabled}
                  </div>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto rounded border border-[color:var(--border)]">
              <table class="min-w-full text-xs">
                <thead class="bg-white/5 text-[color:var(--text-muted)]">
                  <tr>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_time}</th>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_type}</th>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_content}</th>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_freq}</th>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_active}</th>
                    <th class="px-3 py-2 text-left">{SCHEDULE.table.col_hint}</th>
                  </tr>
                </thead>
                <tbody>
                  <Show
                    when={scheduleOverview().schedule.length > 0}
                    fallback={
                      <tr>
                        <td
                          colspan="6"
                          class="px-3 py-6 text-center text-[color:var(--text-muted)]"
                        >
                          {SCHEDULE.table.empty}
                        </td>
                      </tr>
                    }
                  >
                    <For each={scheduleOverview().schedule}>
                      {(entry: ScheduleEntry) => (
                        <tr class="border-t border-[color:var(--border)]">
                          <td class="px-3 py-2 font-mono text-[color:var(--text-primary)]">
                            {entry.time_local}
                          </td>
                          <td class="px-3 py-2">
                            <span
                              class={`rounded px-2 py-0.5 text-xs ${sourceBadgeClass(entry.source)}`}
                            >
                              {sourceLabel(entry.source)}
                            </span>
                          </td>
                          <td class="px-3 py-2 text-[color:var(--text-primary)]">
                            {entry.content_hint}
                          </td>
                          <td class="px-3 py-2 text-[color:var(--text-muted)]">
                            {entry.frequency}
                          </td>
                          <td class="px-3 py-2">
                            <span
                              class={`rounded px-2 py-0.5 text-xs ${activeCellClass(entry.will_be_held_by_quiet)}`}
                            >
                              {entry.will_be_held_by_quiet
                                ? SCHEDULE.table.cell_quiet_held
                                : entry.bypass_quiet_hours
                                  ? SCHEDULE.table.cell_bypass_quiet
                                  : SCHEDULE.table.cell_active}
                            </span>
                          </td>
                          <td class="px-3 py-2 font-mono text-[10px] text-[color:var(--text-muted)]">
                            {entry.edit_hint}
                          </td>
                        </tr>
                      )}
                    </For>
                  </Show>
                </tbody>
              </table>
            </div>

            <Show
              when={
                scheduleOverview().immediate.blocked_kinds.length > 0 ||
                scheduleOverview().immediate.globally_disabled_kinds.length > 0 ||
                (scheduleOverview().immediate.allow_kinds &&
                  scheduleOverview().immediate.allow_kinds!.length > 0) ||
                scheduleOverview().immediate.exempt_in_quiet.length > 0
              }
            >
              <div class="rounded border border-[color:var(--border)] bg-white/5 p-3 text-xs text-[color:var(--text-muted)]">
                <Show when={scheduleOverview().immediate.globally_disabled_kinds.length > 0}>
                  <div>
                    {SCHEDULE.filters.globally_disabled_kinds}
                    <span class="text-[color:var(--text-primary)]">
                      {scheduleOverview().immediate.globally_disabled_kinds.join(", ")}
                    </span>
                  </div>
                </Show>
                <Show when={scheduleOverview().immediate.blocked_kinds.length > 0}>
                  <div>
                    {SCHEDULE.filters.blocked_kinds}
                    <span class="text-[color:var(--text-primary)]">
                      {scheduleOverview().immediate.blocked_kinds.join(", ")}
                    </span>
                  </div>
                </Show>
                <Show
                  when={
                    scheduleOverview().immediate.allow_kinds &&
                    scheduleOverview().immediate.allow_kinds!.length > 0
                  }
                >
                  <div>
                    {SCHEDULE.filters.allow_kinds}
                    <span class="text-[color:var(--text-primary)]">
                      {scheduleOverview().immediate.allow_kinds!.join(", ")}
                    </span>
                  </div>
                </Show>
                <Show when={scheduleOverview().immediate.exempt_in_quiet.length > 0}>
                  <div>
                    {SCHEDULE.filters.exempt_in_quiet}
                    <span class="text-[color:var(--text-primary)]">
                      {scheduleOverview().immediate.exempt_in_quiet.join(", ")}
                    </span>
                  </div>
                </Show>
              </div>
            </Show>
          </div>
        )}
      </Show>
    </div>
  )
}
