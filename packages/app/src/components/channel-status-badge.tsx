import { For, Show, createMemo, createSignal, onCleanup } from "solid-js"
import { CONTENT } from "@/lib/public-content";
import { useConsole } from "@/context/console"
import { useBackend } from "@/context/backend"
import { cleanupDesktopChannelProcesses } from "@/lib/backend"
import {
  backendConnectionLabel,
  backendConnectionStatus,
  channelBadgeDotClass,
  channelSummaryText,
  frontendConnectionStatus,
  statusDotClass,
  statusLabel,
  statusTextClass,
  summarizeChannelStatuses,
} from "./channel-status-badge-model"

export function ChannelStatusBadge() {
  const consoleState = useConsole()
  const backend = useBackend()
  const [open, setOpen] = createSignal(false)
  const [cleanupBusy, setCleanupBusy] = createSignal(false)
  const [cleanupMessage, setCleanupMessage] = createSignal("")

  const channels = () => consoleState.channels() ?? []
  const channelError = () => consoleState.channelError()
  const channelCounts = createMemo(() => summarizeChannelStatuses(channels()))
  const backendConnected = createMemo(() => backend.state.connected)
  const backendLabel = createMemo(() =>
    backendConnectionLabel({
      initializing: backend.state.initializing,
      connected: backendConnected(),
    }),
  )

  const dotColor = createMemo(() => {
    return channelBadgeDotClass({
      backendConnected: backendConnected(),
      backendInitializing: backend.state.initializing,
      channelError: channelError(),
      counts: channelCounts(),
    })
  })

  const summaryText = createMemo(() =>
    channelSummaryText(channelCounts(), backendLabel()),
  )

  const backendStatus = createMemo(() =>
    backendConnectionStatus({
      initializing: backend.state.initializing,
      connected: backend.state.connected,
      error: backend.state.error,
      isRemote: backend.isRemote(),
      baseUrl: backend.state.config.baseUrl,
      resolvedBaseUrl: backend.state.resolvedBaseUrl,
    }),
  )

  const frontendStatus = createMemo(() => {
    const target =
      typeof window !== "undefined" && window.location?.origin && window.location.origin !== "null"
        ? window.location.origin
        : "desktop shell"
    return frontendConnectionStatus({
      isDesktop: backend.state.isDesktop,
      origin: target,
    })
  })
  const connectionStatuses = createMemo(() => [backendStatus(), frontendStatus()])

  let containerRef: HTMLDivElement | undefined

  const closeDropdown = () => {
    setOpen(false)
    document.removeEventListener("click", onClickOutside)
  }

  const openDropdown = () => {
    setOpen(true)
    setTimeout(() => {
      if (open()) document.addEventListener("click", onClickOutside)
    }, 0)
  }

  const onClickOutside = (e: MouseEvent) => {
    if (containerRef && !containerRef.contains(e.target as Node)) {
      closeDropdown()
    }
  }

  const toggle = (e: MouseEvent) => {
    e.stopPropagation()
    if (open()) {
      closeDropdown()
    } else {
      openDropdown()
    }
  }

  onCleanup(() => {
    document.removeEventListener("click", onClickOutside)
  })

  const cleanupDuplicates = async () => {
    if (!backend.state.isDesktop || cleanupBusy()) return
    setCleanupBusy(true)
    setCleanupMessage("")
    try {
      const cleanupResult = await cleanupDesktopChannelProcesses()
      setCleanupMessage(cleanupResult.message)
      await consoleState.refreshChannels()
    } catch (error) {
      setCleanupMessage(error instanceof Error ? error.message : String(error))
    } finally {
      setCleanupBusy(false)
    }
  }

  return (
    <div ref={containerRef} class="relative z-50 min-w-0">
      {/* 主 Badge 按钮 */}
      <button
        type="button"
        onClick={toggle}
        class="flex max-w-[calc(100vw-4.5rem)] items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--panel)] px-3 py-1.5 text-xs font-medium text-[color:var(--text-secondary)] shadow-sm transition hover:bg-[color:var(--surface)] hover:text-[color:var(--text-primary)] md:max-w-[min(70vw,680px)]"
      >
        <span class={["h-2 w-2 shrink-0 rounded-full", dotColor()].join(" ")} />
        <span class="min-w-0 truncate">{summaryText()}</span>
        {/* 下箭头 */}
        <svg
          class={["h-3 w-3 shrink-0 transition-transform duration-150", open() ? "rotate-180" : ""].join(" ")}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* 下拉面板 */}
      <Show when={open()}>
        <div class="absolute right-0 top-full mt-1.5 w-[min(360px,calc(100vw-1rem))] rounded-lg border border-[color:var(--border)] bg-[color:var(--panel)] p-3 shadow-xl md:min-w-[320px] md:max-w-[420px]">
          <Show when={backend.state.isDesktop}>
            <div class="mb-2.5 flex items-center justify-between gap-2">
              <div class="text-[10px] text-[color:var(--text-muted)]">
                {channelCounts().duplicateProcessCount > 0 ? CONTENT.chat_page.console.cs_duplicate.replace(
                      "{count}",
                      String(channelCounts().duplicateProcessCount),
                    ) : CONTENT.chat_page.console.cs_one_main}
              </div>
              <button
                type="button"
                disabled={cleanupBusy()}
                onClick={() => void cleanupDuplicates()}
                class="rounded-md border border-[color:var(--border)] px-2 py-1 text-[10px] font-semibold text-[color:var(--text-secondary)] transition hover:bg-[color:var(--surface)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cleanupBusy() ? CONTENT.chat_page.console.cs_cleaning : CONTENT.chat_page.console.cs_clean}
              </button>
            </div>
          </Show>

          {/* 错误提示 */}
          <Show when={channelError()}>
            <div class="mb-2.5 rounded-md border border-amber-300/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] text-amber-200">
              {channelError()}
            </div>
          </Show>
          <Show when={cleanupMessage()}>
            <div class="mb-2.5 rounded-md border border-sky-300/20 bg-sky-400/10 px-2.5 py-1.5 text-[11px] text-sky-100">
              {cleanupMessage()}
            </div>
          </Show>

          <div class="mb-3 flex flex-col gap-2">
            <div class="text-[10px] font-semibold uppercase tracking-wide text-[color:var(--text-muted)]">
              {CONTENT.chat_page.console.cs_system}
            </div>

            <For each={connectionStatuses()}>
              {(item) => (
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex min-w-0 items-center gap-1.5">
                      <span class={["h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(item.status)].join(" ")} />
                      <span class="truncate text-[12px] font-medium text-[color:var(--text-primary)]">
                        {item.label}
                      </span>
                    </div>
                    <div class="mt-1 break-all text-[10px] leading-4 text-[color:var(--text-muted)]">
                      {item.detail}
                    </div>
                  </div>
                  <span
                    class={["shrink-0 text-[10px] font-semibold uppercase tracking-wide", statusTextClass(item.status)].join(" ")}
                  >
                    {statusLabel(item.status)}
                  </span>
                </div>
              )}
            </For>
          </div>

          {/* 渠道列表 */}
          <div class="flex flex-col gap-2">
            <div class="text-[10px] font-semibold uppercase tracking-wide text-[color:var(--text-muted)]">
              {CONTENT.chat_page.console.cs_channels}
            </div>
            <For
              each={channels()}
              fallback={
                <div class="py-1 text-center text-[11px] text-[color:var(--text-muted)]">{CONTENT.chat_page.console.cs_no_data}</div>
              }
            >
              {(channel) => (
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex min-w-0 items-center gap-1.5">
                      <span
                        class={["h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(channel.status)].join(" ")}
                      />
                      <span class="truncate text-[12px] font-medium text-[color:var(--text-primary)]">
                        {channel.label}
                      </span>
                    </div>
                    <div class="mt-1 text-[10px] leading-4 text-[color:var(--text-muted)]">
                      {channel.detail}
                    </div>
                    <Show when={channel.processes?.length}>
                      <div class="mt-1 flex flex-wrap gap-1">
                        <For each={channel.processes}>
                          {(process) => (
                            <span
                              class={[
                                "rounded-full border px-1.5 py-0.5 text-[10px] leading-none",
                                process.running
                                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                  : "border-rose-400/30 bg-rose-400/10 text-rose-200",
                              ].join(" ")}
                              title={process.last_heartbeat_at ? `last_seen=${process.last_heartbeat_at}` : CONTENT.chat_page.console.cs_no_heartbeat}
                            >
                              pid {process.pid}
                            </span>
                          )}
                        </For>
                      </div>
                    </Show>
                  </div>
                  <span
                    class={["shrink-0 text-[10px] font-semibold uppercase tracking-wide", statusTextClass(channel.status)].join(" ")}
                  >
                    {statusLabel(channel.status)}
                  </span>
                </div>
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  )
}
