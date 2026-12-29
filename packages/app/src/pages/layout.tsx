import { useLocation, useNavigate, useParams } from "@solidjs/router"
import { Show, createEffect, createSignal, type ParentProps } from "solid-js"
import { SidebarNav } from "@/components/sidebar-nav"
import { ChannelStatusBadge } from "@/components/channel-status-badge"
import { SessionList } from "@/components/session-list"
import { SkillList } from "@/components/skill-list"
import { ActorList } from "@/components/actor-list"
import { SymbolDrawer } from "@/components/symbol-drawer"
import { SymbolDrawerProvider } from "@/context/symbol-drawer"
import { useConsole } from "@/context/console"
import { useSessions } from "@/context/sessions"
import { useSkills } from "@/context/skills"
import { useTasks } from "@/context/tasks"
import { useResearch } from "@/context/research"
import { useBackend } from "@/context/backend"
import { TaskList } from "@/components/task-list"
import { ResearchList } from "@/components/research-list"
import { actorKey } from "@/lib/actors"
import { SHARED } from "@/lib/admin-content/shared"
import { resolveUsersTab } from "@/pages/users-model"

export default function ConsoleLayout(props: ParentProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const params = useParams()
  const consoleState = useConsole()
  const backend = useBackend()
  const sessions = useSessions()
  const skills = useSkills()

  const tasks = useTasks()
  const research = useResearch()
  const [mobileNavOpen, setMobileNavOpen] = createSignal(false)

  createEffect(() => {
    void location.pathname
    setMobileNavOpen(false)
  })

  createEffect(() => {
    const currentPath = location.pathname
    if (currentPath.startsWith("/dashboard") || currentPath.startsWith("/start")) {
      consoleState.setModule("dashboard")
    } else if (currentPath.startsWith("/skills")) {
      consoleState.setModule("skills")
    } else if (currentPath.startsWith("/tasks")) {
      consoleState.setModule("tasks")
    } else if (currentPath.startsWith("/users")) {
      consoleState.setModule("users")
    } else if (currentPath.startsWith("/research")) {
      consoleState.setModule("research")
    } else if (currentPath.startsWith("/llm-audit")) {
      consoleState.setModule("llm-audit")
    } else if (currentPath.startsWith("/logs")) {
      consoleState.setModule("logs")
    } else if (currentPath.startsWith("/task-health")) {
      consoleState.setModule("task-health")
    } else if (currentPath.startsWith("/notifications")) {
      consoleState.setModule("notifications")
    } else if (currentPath.startsWith("/schedule")) {
      consoleState.setModule("schedule")
    } else if (currentPath.startsWith("/settings")) {
      consoleState.setModule("settings")
    } else {
      consoleState.setModule("sessions")
    }
  })

  createEffect(() => {
    const userId = params.userId ? decodeURIComponent(params.userId) : undefined
    if (location.pathname.startsWith("/sessions")) {
      void sessions.selectUser(userId)
    }
  })

  createEffect(() => {
    const skillId = params.skillId ? decodeURIComponent(params.skillId) : undefined
    if (location.pathname.startsWith("/skills")) {
      skills.selectSkill(skillId)
    }
  })

  createEffect(() => {
    const taskId = params.taskId ? decodeURIComponent(params.taskId) : undefined
    if (location.pathname.startsWith("/tasks")) {
      tasks.selectTask(taskId)
    }
  })

  createEffect(() => {
    const taskId = params.taskId ? decodeURIComponent(params.taskId) : undefined
    if (location.pathname.startsWith("/research")) {
      research.selectTask(taskId ?? null)
    }
  })

  const usersCurrentKey = () =>
    params.actorKey ? decodeURIComponent(params.actorKey) : ""

  const onSelectUserActor = (actor: { channel: string; user_id: string; channel_scope?: string }) => {
    const k = encodeURIComponent(actorKey(actor))
    // 保留当前 tab,默认 portfolio
    const tab = resolveUsersTab(params.tab)
    navigate(`/users/${k}/${tab}`)
  }

  const isSplitModule = () => {
    const mod = consoleState.state.module
    return mod === "sessions" || mod === "skills" || mod === "tasks" || mod === "users" || mod === "research"
  }

  const hasDetailSelection = () => {
    switch (consoleState.state.module) {
      case "sessions":
        return Boolean(params.userId)
      case "skills":
        return Boolean(params.skillId)
      case "tasks":
      case "research":
        return Boolean(params.taskId)
      case "users":
        return Boolean(params.actorKey)
      default:
        return false
    }
  }

  const listPanelClass = () =>
    hasDetailSelection()
      ? "hidden h-full min-h-0 md:flex md:shrink-0"
      : "flex h-full min-h-0 w-full md:w-auto md:shrink-0"

  return (
    <SymbolDrawerProvider>
    <div class="flex h-screen min-h-0 overflow-hidden">
      <SidebarNav />

      {/* 移动端导航抽屉（安全边距 8px，点击遮罩或切换路由自动关闭） */}
      <Show when={mobileNavOpen()}>
        <div
          class="fixed inset-0 z-50 flex bg-black/50 p-2 backdrop-blur-[1px] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={SHARED.layout.open_nav}
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            class="h-full w-[256px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--panel)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarNav mobile onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      </Show>

      {/* 侧边栏右侧：header + 内容区纵向排列 */}
      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* 全局顶部 header 行：窄屏左侧放菜单/返回按钮，右侧放渠道状态 Badge */}
        <div class="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[color:var(--border)] bg-[color:var(--panel)] px-3 md:justify-end md:px-4">
          <div class="flex shrink-0 items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={SHARED.layout.open_nav}
              class="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[color:var(--border)] text-[color:var(--text-secondary)] transition hover:bg-black/5 hover:text-[color:var(--text-primary)]"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path stroke-linecap="round" d="M3 5.5h14M3 10h14M3 14.5h14" />
              </svg>
            </button>
            <Show when={isSplitModule() && hasDetailSelection()}>
              <button
                type="button"
                onClick={() => navigate(`/${consoleState.state.module}`)}
                class="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--border)] px-2 text-xs font-medium text-[color:var(--text-secondary)] transition hover:bg-black/5 hover:text-[color:var(--text-primary)]"
              >
                <span aria-hidden="true">←</span>
                <span>{SHARED.layout.back_to_list}</span>
              </button>
            </Show>
          </div>
          <ChannelStatusBadge />
        </div>

        {/* 内容行：中间列表面板 + 主区域 */}
        <div class="flex min-h-0 flex-1 overflow-hidden">
          <Show when={isSplitModule()}>
            <div class={listPanelClass()}>
              {consoleState.state.module === "sessions" ? <SessionList /> : null}
              {consoleState.state.module === "skills" ? <SkillList /> : null}
              {consoleState.state.module === "tasks" ? <TaskList /> : null}
              {consoleState.state.module === "users" ? (
                <ActorList currentKey={usersCurrentKey()} onSelect={onSelectUserActor} />
              ) : null}
              {consoleState.state.module === "research" ? <ResearchList /> : null}
            </div>
          </Show>
          {/* logs 等非双栏模块不需要侧边列表，main 区域全宽展示；窄屏未选中项时隐藏 main 展示全宽列表 */}
          <main
            class={[
              "min-h-0 min-w-0 flex-1 overflow-hidden p-3 md:p-4",
              isSplitModule() && !hasDetailSelection() ? "hidden md:block" : "",
            ].join(" ")}
          >
            {!backend.state.connected && !backend.state.initializing ? (
              <div class="mb-3 rounded-lg border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {SHARED.layout.not_connected_prefix}
                {backend.state.error || SHARED.layout.not_connected_hint}
              </div>
            ) : null}
            {props.children}
          </main>
        </div>
      </div>
      <SymbolDrawer />
    </div>
    </SymbolDrawerProvider>
  )
}
