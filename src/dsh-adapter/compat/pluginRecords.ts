import * as sessionApi from '@deepseek-ai/dsh-session'
import type { SessionEvent } from '@deepseek-ai/dsh-session'

interface PluginRecord extends Pick<SessionEvent, 'seq' | 'time'> {
  readonly type: string
  readonly data: unknown
}
interface PluginRecordReader {
  pluginRecordOf(event: SessionEvent): PluginRecord | undefined
}
function hasPluginRecordReader(value: unknown): value is PluginRecordReader {
  return value !== null && typeof value === 'object'
    && 'pluginRecordOf' in value && typeof value.pluginRecordOf === 'function'
}

// 0.2.2 exports `pluginRecordOf` from `dsh-session`; 0.2.3+ / 0.4.x moved it to `dsh-session-store`.
const recordReader: PluginRecordReader | undefined = hasPluginRecordReader(sessionApi)
  ? sessionApi
  : await import('@deepseek-ai/dsh-session-store').then(
    mod => (hasPluginRecordReader(mod) ? mod : undefined),
    () => undefined,
  )

/** Legacy hosts have no plugin-record API; never decode a private envelope ourselves. */
export function pluginRecordOf(event: SessionEvent): PluginRecord | undefined {
  return recordReader === undefined ? undefined : recordReader.pluginRecordOf(event)
}
