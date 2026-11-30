/** Actual footer terminal rendering, both styles, inline/fullscreen and narrow width.
 * Run: node --import tsx/esm scripts/downstream/verify-fast-mode-render.tsx */
import '../lib/default-lang-zh.mjs'
import assert from 'node:assert/strict'
process.env.FORCE_COLOR = '3'
process.env.TERM = 'xterm-256color'
delete process.env.TMUX
delete process.env.STY
delete process.env.TERM_PROGRAM
const [React, { PassThrough, Writable }, { Terminal }, ui, { StatusLine }, { PowerlineStatus }, { settled, viewportLines }] = await Promise.all([
  import('react'), import('node:stream'), import('@xterm/headless'), import('../../src/ui.js'),
  import('../../src/screens/StatusLine.js'), import('../../src/powerline/Status.js'), import('../lib/term-test.mjs'),
])
import type { ChannelUi } from '../../src/adapter/channel/ui-policy.js'
import { stringWidth } from '../../src/ink/stringWidth.js'
class Input extends PassThrough { isTTY = true; setRawMode() { return this }; ref() { return this }; unref() { return this } }
for (const theme of ['dark', 'light'] as const) for (const style of ['native', 'powerline']) for (const fullscreen of [false, true]) for (const columns of [40, 100]) {
  const term = new Terminal({ cols: columns, rows: 12, scrollback: 30, allowProposedApi: true })
  class Output extends Writable {
    isTTY = true; columns = columns; rows = 12
    _write(chunk: unknown, _encoding: BufferEncoding, done: () => void) { term.write(String(chunk), done) }
  }
  const channel = {
    model: 'gpt-fixture', provider: 'offline', reasoningEffort: 'high', cwd: '/offline', displayCwd: '/offline',
    sessionRef: { backendId: 'dsh', sessionId: 'fixture' }, agentId: 'fixture',
    tokens: { input: 0, output: 0 }, tpsSamples: [], backgroundJobs: [], contextSegments: {}, activityFrames: [],
    mode: { plan: false, sandbox: 'workspace-write', approval: 'on-request' }, modeIndex: 0,
    statusBar: { compact: true, model: true, thinking: true, cwd: false, contextUsage: false, cache: false,
      tokens: false, cost: false, tps: false, gitBranch: false, sessionTitle: false, sessionId: false,
      goal: false, mode: false, contextBar: false, activity: false, trajectory: false, shortcutHint: false,
      powerline: { left: ['model'], right: [], icons: 'none', padding: 0, marker: '' } },
    fastMode: { enabled: true, applicable: true, provider: 'offline', model: 'gpt-fixture' } as ChannelUi['fastMode'],
  }
  const node = () => React.createElement(fullscreen ? ui.AlternateScreen : React.Fragment, null,
    React.createElement(ui.ThemeProvider, { theme }, React.createElement(StatusLine, { channel: channel as ChannelUi,
      ...style !== 'powerline' ? {} : { render: view => React.createElement(PowerlineStatus, { ...view, channel: channel as ChannelUi, surface: 'row' }) },
    })))
  const stdout = new Output()
  const screen = () => viewportLines(term).join('\n')
  const markerColor = () => {
    const lines = viewportLines(term)
    const row = lines.findIndex(line => line.includes('⚡'))
    if (row < 0) return undefined
    const col = stringWidth(lines[row]!.slice(0, lines[row]!.indexOf('⚡')))
    return term.buffer.active.getLine(term.buffer.active.baseY + row)?.getCell(col)?.getFgColor()
  }
  const label = `${theme}/${style}/${fullscreen ? 'fullscreen' : 'inline'}/${columns}`
  const activeColor = theme === 'dark' ? 0x82b89d : 0x4e9675
  const inactiveColor = theme === 'dark' ? 0x8d95a6 : 0x8991a0
  const active = { enabled: true, applicable: true, provider: 'offline', model: 'gpt-fixture' }
  const instance = await ui.render(node(), { stdout: stdout as NodeJS.WriteStream, stdin: new Input() as NodeJS.ReadStream, exitOnCtrlC: false, patchConsole: false })
  try {
    assert.ok(await settled(() => screen().includes('gpt-fixture ⚡') && markerColor() === activeColor), `${label}: active marker uses success`)
    if (style === 'powerline') assert.ok(screen().includes('gpt-fixture ⚡︎:high'), `${label}: model/marker/effort order`)
    assert.ok(!screen().includes('fast'), 'model segment uses a glyph, not Fast text')

    channel.model = 'deepseek-fixture'
    channel.provider = 'deepseek'
    channel.fastMode = { enabled: true, applicable: false, provider: 'deepseek', model: 'deepseek-fixture' }
    instance.rerender(node())
    assert.ok(await settled(() => screen().includes('deepseek-fixture ⚡') && markerColor() === inactiveColor), `${label}: ineligible model uses dim: ${JSON.stringify({ screen: screen(), color: markerColor() })}`)
    if (style === 'powerline') assert.ok(screen().includes('deepseek-fixture ⚡︎:high'), `${label}: inactive marker preserves effort order`)

    channel.model = 'gpt-fixture'
    channel.provider = 'offline'
    channel.fastMode = active
    instance.rerender(node())
    assert.ok(await settled(() => screen().includes('gpt-fixture ⚡') && markerColor() === activeColor), `${label}: eligible model becomes active`)
    channel.fastMode = { ...active, provider: 'other' }
    instance.rerender(node())
    assert.ok(await settled(() => markerColor() === inactiveColor), `${label}: mismatched provider uses dim`)
    channel.fastMode = active
    instance.rerender(node())
    assert.ok(await settled(() => markerColor() === activeColor), `${label}: matching provider restores success`)
    channel.fastMode = { ...active, model: 'other-model' }
    instance.rerender(node())
    assert.ok(await settled(() => markerColor() === inactiveColor), `${label}: mismatched model uses dim`)
    channel.fastMode = undefined
    instance.rerender(node())
    assert.ok(await settled(() => screen().includes('gpt-fixture') && !screen().includes('⚡')), `${label}: missing capability hides marker`)
    channel.fastMode = active
    instance.rerender(node())
    assert.ok(await settled(() => markerColor() === activeColor), `${label}: restored capability restores success`)
    channel.fastMode = { ...active, enabled: false }
    instance.rerender(node())
    assert.ok(await settled(() => screen().includes('gpt-fixture') && !screen().includes('⚡')), `${label}: disabled hides marker`)
    if (style === 'powerline') assert.ok(screen().includes('gpt-fixture:high'), `${label}: off preserves effort order`)
    channel.statusBar.model = false
    channel.statusBar.cwd = true
    channel.statusBar.powerline.left = ['cwd']
    let fastReads = 0
    Object.defineProperty(channel, 'fastMode', { get() { fastReads++; return undefined } })
    instance.rerender(node())
    assert.ok(await settled(() => screen().includes('offline') && !screen().includes('gpt-fixture')), `${label}: hidden model rerenders`)
    assert.equal(fastReads, 0, `${label}: hidden model does not read Fast state`)
  } finally {
    instance.unmount()
    await new Promise<void>(resolve => { term.write('', resolve) })
    term.dispose()
  }
}
console.log('PASS: classic/powerline Fast states use theme colors in inline/fullscreen at 40/100 columns')
