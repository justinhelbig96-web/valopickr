import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ComponentProps } from "react"
import DiscoverPage from "@/app/(app)/discover/page"
import { translations } from "@/lib/translations"

type CardAnimation = { onAnimationComplete: (definition: string) => unknown }
const state = vi.hoisted(() => ({
  card: null as CardAnimation | null,
  client: null as unknown,
  loadProfiles: vi.fn(),
  undoSwipe: vi.fn(),
}))

// Control animation completion deterministically, including duplicate and stale
// callbacks. Network/database calls are fixtures; no real user is swiped.
vi.mock("framer-motion", async () => {
  const React = await import("react")
  const cache = new Map<string, unknown>()
  const motion = new Proxy({}, { get: (_, tag: string) => {
    if (!cache.has(tag)) cache.set(tag, React.forwardRef<HTMLElement, Record<string, unknown>>(function MockMotion(props, ref) {
      if (props.onDragEnd) state.card = props as unknown as CardAnimation
      const dom = { ...props }
      for (const key of ["animate", "initial", "exit", "transition", "variants", "drag", "dragConstraints", "dragElastic", "onDragEnd", "onAnimationComplete", "whileTap", "whileHover"])
        delete dom[key]
      const style = { ...(dom.style as Record<string, unknown> | undefined) }
      for (const key of ["x", "rotate", "scale"]) delete style[key]
      return React.createElement(tag, { ...dom, ref, style })
    }))
    return cache.get(tag)
  } })
  return {
    motion, AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
    useMotionValue: () => React.useMemo(() => ({ set: vi.fn() }), []),
    useTransform: () => 0,
  }
})
vi.mock("@/lib/supabase/client", () => ({ createClient: () => state.client }))
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ locale: "en", setLocale: vi.fn(), t: translations.en }) }))
vi.mock("@/components/PushSetup", () => ({ default: () => null }))
vi.mock("@/components/RankIcon", () => ({ default: () => null }))
vi.mock("@/components/MatchModal", () => ({ default: ({ profile }: { profile: { display_name: string } }) => <div>Matched {profile.display_name}</div> }))
vi.mock("@/components/RankFilterPanel", () => ({ default: ({ onChange }: { onChange: (value: unknown) => void }) => <div>
  <button onClick={() => onChange({ min: "gold", max: "radiant", regions: [], playstyles: [], languages: [] })}>Gold only</button>
  <button onClick={() => onChange({ min: "platinum", max: "radiant", regions: [], playstyles: [], languages: [] })}>Platinum only</button>
</div> }))
vi.mock("next/image", () => ({ default: (props: ComponentProps<"img">) => <img {...props} alt={props.alt || ""} /> }))

function profile(id: string) {
  return { id, display_name: id, region: "eu", rank_tier: "gold", riot_name: null, riot_tag: null, languages: [], agent_mains: [], created_at: "2026-01-01", valorant_stats: [] }
}
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
function likeCurrent() {
  const icon = document.querySelector("button .lucide-heart")
  if (!icon) throw new Error("Like button missing")
  fireEvent.click(icon.closest("button")!)
}
async function openDeck() {
  render(<DiscoverPage />)
  await screen.findByRole("heading", { name: "Alice" })
}

beforeEach(() => {
  state.card = null
  state.loadProfiles.mockReset().mockResolvedValue({ data: [profile("Alice"), profile("Bob"), profile("Carol")], error: null })
  state.undoSwipe.mockReset().mockResolvedValue({ error: null })
  const query = (table: string) => {
    const builder = {
      select: () => builder, eq: () => builder, neq: () => builder, not: () => builder,
      order: () => builder, in: () => builder, overlaps: () => builder, gt: () => builder, or: () => builder,
      update: () => builder, upsert: () => builder,
      single: async () => ({ data: profile("Me") }),
      limit: () => state.loadProfiles(),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: table === "swipes" ? [] : null, count: 0 }).then(resolve),
    }
    return builder
  }
  const channel = { on: () => channel, subscribe: () => channel }
  state.client = { auth: { getUser: async () => ({ data: { user: { id: "Me" } } }) }, from: query, rpc: state.undoSwipe, channel: () => channel, removeChannel: vi.fn() }
  vi.stubGlobal("fetch", vi.fn())
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe("Discover swipe lifecycle", () => {
  it("one swipe removes only Alice when its animation completes twice before the response", async () => {
    const response = deferred<Response>()
    vi.mocked(fetch).mockReturnValue(response.promise)
    await openDeck()
    likeCurrent()
    const complete = state.card!.onAnimationComplete
    act(() => { void complete("right"); void complete("right") })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string)).toEqual({ toUserId: "Alice", direction: "right" })
    await act(async () => { response.resolve(Response.json({ matched: false })) })
    await screen.findByRole("heading", { name: "Bob" })
    expect(screen.queryByRole("heading", { name: "Carol" })).toBeNull()
  })

  it("ignores idle completions and late callbacks from the previous card", async () => {
    vi.mocked(fetch).mockImplementation(async () => Response.json({ matched: false }))
    await openDeck()
    likeCurrent()
    const aliceComplete = state.card!.onAnimationComplete
    await act(async () => { void aliceComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    likeCurrent()
    const bobComplete = state.card!.onAnimationComplete
    act(() => { void aliceComplete("right"); void bobComplete("idle") })
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => { void bobComplete("right") })
    await screen.findByRole("heading", { name: "Carol" })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string).toUserId).toBe("Bob")
  })

  it.each(["http", "network", "json"])("keeps Alice and allows retry after a %s failure", async failure => {
    if (failure === "network") vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"))
    else vi.mocked(fetch).mockResolvedValueOnce(failure === "http" ? Response.json({ error: "Failed" }, { status: 500 }) : new Response("invalid json"))
    await openDeck()
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("alert")
    expect(screen.getByRole("heading", { name: "Alice" })).toBeDefined()
    expect(screen.queryByRole("heading", { name: "Bob" })).toBeNull()
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ matched: false }))
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(vi.mocked(fetch).mock.calls.every(call => JSON.parse(call[1]!.body as string).toUserId === "Alice")).toBe(true)
  })

  it("blocks double clicks and reloads until the current swipe is saved", async () => {
    const response = deferred<Response>()
    vi.mocked(fetch).mockReturnValue(response.promise)
    await openDeck()
    likeCurrent(); likeCurrent()
    act(() => { void state.card!.onAnimationComplete("right") })
    fireEvent.click(screen.getByRole("button", { name: translations.en.ui.refresh }))
    expect(state.loadProfiles).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => { response.resolve(Response.json({ matched: false })) })
    await screen.findByRole("heading", { name: "Bob" })
  })

  it("shows a match for the swiped person while the next card is Bob", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ matched: true }))
    await openDeck()
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByText("Matched Alice")
    expect(screen.getByRole("heading", { name: "Bob" })).toBeDefined()
  })

  it("keeps Bob visible when a reload returns a newly registered player first", async () => {
    vi.mocked(fetch).mockImplementation(async () => Response.json({ matched: false }))
    await openDeck()
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    state.loadProfiles.mockResolvedValueOnce({ data: [profile("Dave"), profile("Bob"), profile("Carol")], error: null })
    fireEvent.click(screen.getByRole("button", { name: translations.en.ui.refresh }))
    await waitFor(() => expect(state.loadProfiles).toHaveBeenCalledTimes(2))
    await screen.findByRole("heading", { name: "Bob" })
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Carol" })
  })

  it("ignores an older profile request that finishes after newer filters", async () => {
    await openDeck()
    const older = deferred<{ data: ReturnType<typeof profile>[]; error: null }>()
    const newer = deferred<{ data: ReturnType<typeof profile>[]; error: null }>()
    state.loadProfiles.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise)
    fireEvent.click(screen.getAllByRole("button", { name: "Filter" })[0])
    fireEvent.click(screen.getByRole("button", { name: "Gold only" }))
    await waitFor(() => expect(state.loadProfiles).toHaveBeenCalledTimes(2))
    fireEvent.click(screen.getByRole("button", { name: "Platinum only" }))
    await waitFor(() => expect(state.loadProfiles).toHaveBeenCalledTimes(3))
    await act(async () => { newer.resolve({ data: [profile("Frank")], error: null }) })
    await screen.findByRole("heading", { name: "Frank" })
    await act(async () => { older.resolve({ data: [profile("Dave")], error: null }) })
    expect(screen.getByRole("heading", { name: "Frank" })).toBeDefined()
    expect(screen.queryByRole("heading", { name: "Dave" })).toBeNull()
  })

  it("undo restores Alice once and keeps Bob next, even with repeated clicks", async () => {
    vi.mocked(fetch).mockImplementation(async () => Response.json({ matched: false }))
    await openDeck()
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    const undo = deferred<{ error: null }>()
    state.undoSwipe.mockReturnValueOnce(undo.promise)
    const button = screen.getByRole("button", { name: "Undo (VIP)" })
    fireEvent.click(button); fireEvent.click(button)
    fireEvent.keyDown(window, { key: "ArrowRight" })
    expect(state.undoSwipe).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => { undo.resolve({ error: null }) })
    await screen.findByRole("heading", { name: "Alice" })
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it("failed VIP undo does not change Bob or reinsert Alice", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ matched: false }))
    await openDeck()
    likeCurrent()
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    state.undoSwipe.mockResolvedValueOnce({ error: { message: "VIP required" } })
    fireEvent.click(screen.getByRole("button", { name: "Undo (VIP)" }))
    await waitFor(() => expect(state.undoSwipe).toHaveBeenCalledTimes(1))
    expect(screen.getByRole("heading", { name: "Bob" })).toBeDefined()
    expect(screen.queryByRole("heading", { name: "Alice" })).toBeNull()
  })

  it("keyboard swipes advance once and holding an arrow does not consume more profiles", async () => {
    vi.mocked(fetch).mockImplementation(async () => Response.json({ matched: false }))
    await openDeck()
    fireEvent.keyDown(window, { key: "ArrowRight", repeat: true })
    act(() => { void state.card!.onAnimationComplete("right") })
    expect(fetch).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: "ArrowRight" })
    await act(async () => { void state.card!.onAnimationComplete("right") })
    await screen.findByRole("heading", { name: "Bob" })
    fireEvent.keyDown(window, { key: "ArrowRight", repeat: true })
    act(() => { void state.card!.onAnimationComplete("right") })
    expect(fetch).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(window, { key: "ArrowLeft" })
    await act(async () => { void state.card!.onAnimationComplete("left") })
    await screen.findByRole("heading", { name: "Carol" })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string)).toEqual({ toUserId: "Bob", direction: "left" })
  })
})
