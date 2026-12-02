import { expect, test } from 'claude-code/testing'

import { engine, MODE_FILE, say, type } from './engine'

// Its own file, so its stand-in hooks are the only ones answering.
test("the footer toggle shows a driver's mode, and a click writes the pane's mode file", async ($, on) => {
  const { files, contexts, setMode, clock, start } = engine(on)
  // Stands for the block beneath: herdr-jump's line, the heaviest workspaces, the bar.
  on('ui.render', { component: 'SessionMode' }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return Box({ flexDirection: 'column', children: [Text({ children: ['herdr w9B'] }), Text({ children: ['w6A 704k'] }), Text({ children: ['████░░'] })] })
  })
  await $.session.start(start)
  const footer = () => $.ui.mount({ plugin: 'turn-mode', surface: 'terminal', component: 'SessionMode', props: { modes: [] } })
  expect(await (await footer()).find({ text: /^async$/ })).toBeDefined()
  expect(await (await footer()).find({ text: /w6A 704k/ })).toBeDefined()

  // Awake (a keystroke), a driver's turn-mode.sh shows within the refresh.
  await $.prompt.edit(type('', 'x'))
  setMode('agentic', 'w9R:p3')
  await clock.advance(3000)
  const ui = await footer()
  expect(await ui.find({ text: /agentic/ })).toBeDefined()

  // A click hands it back to async; the next prompt is told so.
  await ui.press({ key: 'turn-mode' })
  expect(JSON.parse(files[MODE_FILE]!)).toMatchObject({ mode: 'async', driver: null, setBy: 'human' })
  await ui.press({ key: 'turn-mode' })
  expect(JSON.parse(files[MODE_FILE]!).mode).toBe('realtime')
  await $.prompt.submit(say('go'))
  expect(contexts[0]!.join()).toContain('[turn mode: real-time]')
})

// Windows refuses ':' in a file name: there the mode file has '_' for each ':' of the pane id. One set before that
// change is still read, so an upgrade keeps the pane's mode.
test("on Windows a click writes the mode file with '_' for ':', and an older file named with ':' is still read", async ($, on) => {
  const { files, setMode, clock, start } = engine(on, { env: { OS: 'Windows_NT' } })
  await $.session.start(start)
  const footer = () => $.ui.mount({ plugin: 'turn-mode', surface: 'terminal', component: 'SessionMode', props: { modes: [] } })
  await $.prompt.edit(type('', 'x'))
  setMode('agentic', 'w9R:p3')
  await clock.advance(3000)
  expect(await (await footer()).find({ text: /agentic/ })).toBeDefined()

  await (await footer()).press({ key: 'turn-mode' })
  const WIN_FILE = MODE_FILE.replace('w9B:p1', 'w9B_p1')
  expect(JSON.parse(files[WIN_FILE]!)).toMatchObject({ pane: 'w9B:p1', mode: 'async', setBy: 'human' })
  // The new name wins over the old one from then on.
  await (await footer()).press({ key: 'turn-mode' })
  await clock.advance(3000)
  expect(JSON.parse(files[WIN_FILE]!).mode).toBe('realtime')
  expect(await (await footer()).find({ text: /real-?time/ })).toBeDefined()
})
