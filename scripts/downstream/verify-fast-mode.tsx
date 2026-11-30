/** Fast model-tail presentation; no credentials or provider calls.
 * Run: node --import tsx/esm scripts/downstream/verify-fast-mode.tsx */
import '../lib/default-lang-zh.mjs'
import assert from 'node:assert/strict'
import type { ChannelUi } from '../../src/adapter/channel/ui-policy.js'
import { fastModeState } from '../../src/fastMode.js'
import { buildPowerlineFields, nodeText } from '../../src/powerline/fields.js'
import { normalizePowerlineOptions } from '../../src/powerline/config.js'

const channel = {
  provider: 'offline', model: 'gpt-fixture', reasoningEffort: 'high', sessionRef: { backendId: 'dsh', sessionId: 'one' },
  statusBar: { model: true, thinking: true, contextUsage: false, cost: false, cwd: false, gitBranch: false },
  fastMode: { enabled: true, applicable: true, provider: 'offline', model: 'gpt-fixture' } as ChannelUi['fastMode'],
}
const active = { enabled: true, applicable: true, provider: 'offline', model: 'gpt-fixture' }
const options = normalizePowerlineOptions({ icons: 'none', marker: '' })
function model() {
  return buildPowerlineFields(channel as ChannelUi, options, undefined, undefined, undefined, null).find(field => field.key === 'model')!
}
for (const [label, mode, state, text, width] of [
  ['active on the current route', active, 'active', 'gpt-fixture ⚡︎:high', 19],
  ['active regardless of the backend support flag', { ...active, supported: false }, 'active', 'gpt-fixture ⚡︎:high', 19],
  ['enabled on an ineligible model', { ...active, applicable: false }, 'enabled-inactive', 'gpt-fixture ⚡︎:high', 19],
  ['enabled with a different model', { ...active, model: 'background-model' }, 'enabled-inactive', 'gpt-fixture ⚡︎:high', 19],
  ['enabled with a different provider', { ...active, provider: 'other' }, 'enabled-inactive', 'gpt-fixture ⚡︎:high', 19],
  ['enabled without a projected route', { enabled: true, applicable: true }, 'enabled-inactive', 'gpt-fixture ⚡︎:high', 19],
  ['disabled on an eligible route', { ...active, enabled: false }, 'off', 'gpt-fixture:high', 16],
  ['missing capability', undefined, 'off', 'gpt-fixture:high', 16],
] as const) {
  channel.fastMode = mode
  assert.equal(fastModeState(channel), state, label)
  const field = model()
  assert.equal(field.text, text, label)
  assert.equal(nodeText(field.node), text, label)
  assert.equal(field.width, width, label)
}
const alias = { ...channel, modelDisplay: 'GPT display', fastMode: active }
assert.equal(fastModeState(alias), 'active', 'eligibility follows the route rather than its display name')
assert.equal(buildPowerlineFields(alias as ChannelUi, options, undefined, undefined, undefined, null).find(field => field.key === 'model')!.text,
  'GPT display ⚡︎:high', 'the displayed alias keeps the marker and effort')
console.log('PASS: Fast state and powerline model/effort layout follow the session and current route')
