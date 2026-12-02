import { expect, test } from 'claude-code/testing'

import { DONE, engine, MIN } from './cache-engine'

const FILE = '/home/ubuntu/.claude/ctx/cache/w9B:p1.json'

test('each pane writes its cache state for other sessions: at start, turn start and turn end', async ($, on) => {
  const { seen, clock, start } = engine(on)
  await $.session.start(start)
  expect(JSON.parse(seen.files[FILE]!)).toMatchObject({ pane: 'w9B:p1', session: 's1', lastResponseAt: null, expiresAt: null, isWorking: false })

  await $.turn.start({ text: 'go', turnId: 't1' } as never)
  expect(JSON.parse(seen.files[FILE]!).isWorking).toBe(true)

  await clock.advance(1 * MIN)
  await $.turn.complete(DONE)
  const state = JSON.parse(seen.files[FILE]!)
  // No transcript to say otherwise: the 1-hour TTL.
  expect(state).toMatchObject({ isWorking: false, lastResponseAt: 1 * MIN, ttlMs: 60 * MIN, expiresAt: 61 * MIN })
})

// Windows refuses ':' in a file name (the engine's fs.write: "takes plain names"), as it does under WSL: '_' stands in.
for (const [name, extra] of [['Windows', { OS: 'Windows_NT' }], ['WSL', { WSL_DISTRO_NAME: 'Ubuntu' }]] as const) {
  test(`on ${name} the cache state file has '_' for each ':' of the pane id`, async ($, on) => {
    const env = { CLAUDE_CONFIG_DIR: '/home/ubuntu/.claude', HERDR_ENV: '1', HERDR_WORKSPACE_ID: 'w9B', HERDR_PANE_ID: 'w9B:p1', ...extra }
    const { seen, start } = engine(on, { env })
    await $.session.start(start)
    const written = Object.keys(seen.files).filter(path => path.includes('/ctx/cache/'))
    expect(written).toEqual(['/home/ubuntu/.claude/ctx/cache/w9B_p1.json'])
    expect(JSON.parse(seen.files[written[0]!]!).pane).toBe('w9B:p1')
  })
}
