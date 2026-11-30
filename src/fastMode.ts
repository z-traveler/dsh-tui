import type { ChannelUi } from './adapter/channel/ui-policy.js'

/** Text presentation, not an emoji or server-confirmed acceleration indicator. */
export const FAST_MODE_MARK = ' ⚡︎'

/** Eligibility belongs to the backend projection; route equality guards its presentation. */
export function fastModeState(channel: Pick<ChannelUi, 'provider' | 'model' | 'fastMode'>): 'off' | 'active' | 'enabled-inactive' {
  const mode = channel.fastMode
  if (mode?.enabled !== true) return 'off'
  return mode.applicable === true && mode.provider === channel.provider && mode.model === channel.model
    ? 'active' : 'enabled-inactive'
}
