import { arcTestnet } from '@aomi-labs/client'
import type { Chain } from 'viem'
import { requireChain } from '@/onchain-facts'

/** Aomi's panel talks to Arc Testnet. KeepIt's own stakes stay on Arc Mainnet. */
export const ARC_TESTNET_CHAIN_ID = 5042002

const testnet = requireChain(ARC_TESTNET_CHAIN_ID)

export const ARC_TESTNET_RPC = testnet.rpcUrls[0]
export const ARC_TESTNET_USDC = testnet.usdc?.address ?? '0x3600000000000000000000000000000000000000'

/** The only EVM network the assistant wallet kit may query or simulate on. */
export const AOMI_EVM_CHAINS = [arcTestnet] as readonly [Chain, ...Chain[]]

const AGENT_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/

function blank(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function httpBase(value: string | undefined, fallback: string): string {
  if (!value) return fallback
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return fallback
    const path = url.pathname.replace(/\/$/, '')
    return `${url.origin}${path === '/' ? '' : path}`
  } catch {
    return fallback
  }
}

/** Public guest chat. Empty env vars keep the defaults: aomi.chat and aomi/main, no key. */
export const AOMI_BASE_URL = httpBase(blank(import.meta.env.VITE_AOMI_BASE_URL), 'https://aomi.chat')

export const AOMI_AGENT = (() => {
  const value = blank(import.meta.env.VITE_AOMI_AGENT)
  return value && AGENT_ID.test(value) ? value : 'aomi/main'
})()

export const AOMI_API_KEY = blank(import.meta.env.VITE_AOMI_API_KEY)

export interface AomiStarter {
  id: string
  label: string
  detail: string
  prompt: string
}

const CHAIN = `Arc Testnet (chain id ${ARC_TESTNET_CHAIN_ID}, RPC ${ARC_TESTNET_RPC})`
const BOUNDARY = 'Do not sign or broadcast. The KeepIt habit contract is deployed on Arc Mainnet only, so a signature against that contract needs a separate Arc Testnet deployment.'

/** One-click prompts. Each string is sent as the user message. */
export const AOMI_STARTERS: readonly AomiStarter[] = [
  {
    id: 'balances',
    label: 'USDC and gas',
    detail: 'Read Arc Testnet balances',
    prompt: `On ${CHAIN}, read the native gas balance and the ERC-20 USDC balance of 0x0000000000000000000000000000000000000000. USDC is ${ARC_TESTNET_USDC} with 6 decimals. Gas on Arc is also USDC, with 18 decimals. Confirm you queried Arc Testnet and not Arc Mainnet. ${BOUNDARY}`,
  },
  {
    id: 'reading',
    label: '14-day reading habit',
    detail: 'Stake 2 USDC a day',
    prompt: `Prepare a KeepIt goal on ${CHAIN}: name "Reading", 14 days, stake 2 USDC per day. USDC has 6 decimals, so the per-day stake is 2000000 base units and the total escrow is 28 USDC. Describe the create-goal transaction you would simulate, including value and token, and stop before any signature. ${BOUNDARY}`,
  },
  {
    id: 'status',
    label: 'Goal status',
    detail: 'Owner, days, settled',
    prompt: `On ${CHAIN}, explain how to read a KeepIt goal's status: owner, duration, stake per day, which days are checked in, and whether it is settled or claimed. Do not invent a contract address. If you cannot find KeepIt on Arc Testnet, say so. ${BOUNDARY}`,
  },
  {
    id: 'checkin',
    label: 'Simulate a check-in',
    detail: 'Today, without signing',
    prompt: `Simulate a daily check-in for a KeepIt habit on ${CHAIN}. Show the call you would simulate and the result you would expect. Stop before any signature. If KeepIt is not deployed on Arc Testnet, say that a real check-in signature needs that deployment and list the steps you would run once it exists. ${BOUNDARY}`,
  },
  {
    id: 'miss',
    label: 'A missed day',
    detail: 'What the pool does',
    prompt: `On ${CHAIN}, explain a missed KeepIt day: that day's stake joins the shared pool, a perfect finish returns the stake plus a share of missed stakes, and an imperfect finish returns only the kept days. Do not invent balances. ${BOUNDARY}`,
  },
]
