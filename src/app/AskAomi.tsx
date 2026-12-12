import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAomiRuntime, useUser } from '@aomi-labs/react'
import { AomiFrame } from '@aomi-labs/widget/frame'
import { AomiWalletKitProvider, ShellTransportProvider, createWidgetX402Client, useAomiWalletKit } from '@aomi-labs/widget/host-composition'
import '@aomi-labs/widget/styles.css'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import { AOMI_AGENT, AOMI_API_KEY, AOMI_BASE_URL, AOMI_EVM_CHAINS, AOMI_STARTERS, ARC_TESTNET_CHAIN_ID, ARC_TESTNET_RPC } from '@/lib/aomi'
import { closeAomiPanel, useAomiPanel } from '@/lib/aomiPanel'

interface Phase {
  ready: boolean
  busy: boolean
}

type SendRef = { current: (text: string) => Promise<void> }

function AomiRuntimeBridge({ sendRef, onPhase }: { sendRef: SendRef; onPhase: (phase: Phase) => void }) {
  const { sendMessage, isRunning } = useAomiRuntime()
  const { user, setUser } = useUser()
  const pinned = user.evm?.chain_id === ARC_TESTNET_CHAIN_ID

  useEffect(() => {
    if (!pinned) setUser({ evm: { chain_id: ARC_TESTNET_CHAIN_ID } })
  }, [pinned, setUser])

  useEffect(() => {
    onPhase({ ready: true, busy: isRunning })
  }, [isRunning, onPhase])

  useEffect(() => {
    sendRef.current = (text: string) => {
      setUser({ evm: { chain_id: ARC_TESTNET_CHAIN_ID } })
      return sendMessage(text)
    }
  }, [sendMessage, sendRef, setUser])

  return <span className="sr-only" data-aomi-chain={user.evm?.chain_id ?? 'none'} data-aomi-pinned={pinned ? 'yes' : 'no'} />
}

function AomiChat({ theme, sendRef, onPhase }: { theme: 'light' | 'dark'; sendRef: SendRef; onPhase: (phase: Phase) => void }) {
  const walletKit = useAomiWalletKit()
  const payment = useMemo(
    () => createWidgetX402Client(walletKit),
    [walletKit],
  )
  const clientOptions = useMemo(() => ({
    ...(AOMI_API_KEY ? { apiKey: AOMI_API_KEY } : {}),
    ...(payment ? { x402: payment } : {}),
    ...(walletKit.getAccountBearer ? { getAccountBearer: walletKit.getAccountBearer } : {}),
  }), [payment, walletKit.getAccountBearer])

  return (
    <ShellTransportProvider baseUrl={AOMI_BASE_URL} getBearer={walletKit.getAccountBearer}>
      <AomiFrame.Root
        backendUrl={AOMI_BASE_URL}
        agent={AOMI_AGENT}
        agentTarget={{ agent: AOMI_AGENT }}
        clientOptions={clientOptions}
        showSidebar={false}
        defaultSidebarOpen={false}
        walletPosition={null}
        walletFamilies={['evm']}
        persistThread={false}
        height="100%"
        className={`${theme} keepit-aomi`}
      >
        <AomiFrame.Header
          showSidebarTrigger={false}
          withControl
          controlBarProps={{
            hideApiKey: true,
            hideSecrets: true,
            hideModel: true,
            hideSafety: true,
            hideWallet: false,
            hideNetwork: false,
          }}
        />
        <AomiFrame.Composer welcomeTitle="Ask about a keep on Arc Testnet" />
        <AomiRuntimeBridge sendRef={sendRef} onPhase={onPhase} />
      </AomiFrame.Root>
    </ShellTransportProvider>
  )
}

/** Guest Ask Aomi drawer. The wallet kit is Arc Testnet only and connects when a signature is needed. */
export function AskAomiDrawer() {
  const panel = useAomiPanel()
  const { theme } = useTheme()
  const sendRef = useRef<SendRef['current']>(() => Promise.reject(new Error('Aomi is still starting')))
  const [phase, setPhase] = useState<Phase>({ ready: false, busy: false })
  const [started, setStarted] = useState(false)
  const [showPrompts, setShowPrompts] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const onPhase = useCallback((next: Phase) => {
    setPhase((prev) => (prev.ready === next.ready && prev.busy === next.busy ? prev : next))
  }, [])

  useEffect(() => {
    if (!panel.isOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAomiPanel()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [panel.isOpen])

  const ask = async (prompt: string) => {
    if (!phase.ready || phase.busy) return
    setError(null)
    try {
      await sendRef.current(prompt)
      setStarted(true)
      setShowPrompts(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Aomi could not send that'
      setError(message.slice(0, 180))
    }
  }

  return (
        <motion.div
          className="fixed inset-0 z-[80] flex items-stretch justify-end bg-black/40"
          initial={false}
          animate={{ opacity: panel.isOpen ? 1 : 0 }}
          style={{ visibility: panel.isOpen ? 'visible' : 'hidden', pointerEvents: panel.isOpen ? 'auto' : 'none' }}
          transition={{ duration: 0.18 }}
          aria-hidden={!panel.isOpen}
          onClick={closeAomiPanel}
        >
          <motion.section
            id="ask-aomi"
            role="dialog"
            aria-modal={panel.isOpen}
            aria-labelledby="ask-aomi-title"
            data-network="arc-testnet"
            className="flex h-dvh w-full max-w-full flex-col overflow-hidden bg-[var(--paper)] shadow-pop-lg sm:max-w-[440px]"
            initial={false}
            animate={{ x: panel.isOpen ? 0 : 440 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start gap-3 border-b border-[var(--line-soft)] px-4 py-3.5 sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="ask-aomi-title" className="text-xl font-extrabold leading-none">Ask Aomi</h2>
                  <span className="tag">Arc Testnet</span>
                </div>
                <p className="mt-1.5 text-sm leading-snug text-muted">
                  Guest chat. A wallet is asked only when a transaction needs a signature.
                </p>
              </div>
              <button type="button" className="btn btn-icon shrink-0" onClick={closeAomiPanel} aria-label="Close Ask Aomi">
                <X size={18} />
              </button>
            </header>

            <div className="space-y-3 overflow-y-auto px-4 py-3 sm:px-5">
              <p className="text-sm leading-snug text-ink-2">
                Queries and simulations use Arc Testnet (chain {ARC_TESTNET_CHAIN_ID}). Signing a KeepIt goal still needs the habit contract deployed there. Live stakes in the app stay on Arc Mainnet.
              </p>
              {showPrompts ? (
                <ul className="space-y-2" aria-label="Starter prompts">
                  {AOMI_STARTERS.map((starter) => (
                    <li key={starter.id}>
                      <button
                        type="button"
                        className="w-full rounded-2xl border border-[var(--line-soft)] bg-[var(--card)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--paper-2)] disabled:cursor-not-allowed disabled:opacity-55"
                        disabled={!phase.ready || phase.busy}
                        onClick={() => void ask(starter.prompt)}
                      >
                        <span className="block font-bold leading-tight">{starter.label}</span>
                        <span className="mt-0.5 block text-sm text-muted">{starter.detail}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <button type="button" className="text-sm font-bold text-ink-2 underline-offset-2 hover:underline" onClick={() => setShowPrompts(true)}>
                  Show starter prompts
                </button>
              )}
              {!phase.ready && <p className="text-sm text-muted">Connecting to Aomi…</p>}
              {error && <p className="text-sm font-semibold text-[var(--berry)]" role="alert">{error}</p>}
              {started && phase.busy && <p className="text-sm text-muted">Aomi is replying…</p>}
            </div>

            <div className="min-h-0 flex-1 border-t border-[var(--line-soft)]">
              <AomiWalletKitProvider
                agent={AOMI_AGENT}
                auth={false}
                wallets={{
                  evm: {
                    chains: AOMI_EVM_CHAINS,
                    rpcUrls: { [ARC_TESTNET_CHAIN_ID]: ARC_TESTNET_RPC },
                    persistConnections: false,
                  },
                  solana: false,
                }}
                execution={{ aa: 'off', sponsorship: { mode: 'disabled' } }}
                account={{ mode: 'aomi-backend', baseUrl: AOMI_BASE_URL, widgetAuth: { mode: 'wallet' } }}
              >
                <AomiChat theme={theme} sendRef={sendRef} onPhase={onPhase} />
              </AomiWalletKitProvider>
            </div>
          </motion.section>
        </motion.div>
  )
}
