import { writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

const port = 9227
let targets
for (let attempt = 0; attempt < 30; attempt++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break } catch { await sleep(250) }
}
const target = targets?.find(item => item.type === 'page')
if (!target) throw new Error('Could not connect to headless Edge page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
let serial = 0
const pending = new Map()
ws.onmessage = event => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result) }
}
function call(method, params = {}) {
  const id = ++serial
  ws.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}
async function evaluate(expression) { return (await call('Runtime.evaluate', { expression, awaitPromise: true })).result?.value }
async function capture(name, route, sessionRole) {
  if (sessionRole) {
    const participantId = sessionRole === 'admin' ? 'admin-demo' : 'participant-ahmad-demo'
    const role = sessionRole
    await call('Runtime.evaluate', { expression: `localStorage.setItem('tadarus_session', JSON.stringify({participantId:${JSON.stringify(participantId)},role:${JSON.stringify(role)},authenticated:true,loginTimestamp:new Date().toISOString()}))` })
  } else {
    await call('Runtime.evaluate', { expression: "localStorage.removeItem('tadarus_session')" })
  }
  await call('Page.navigate', { url: `http://127.0.0.1:5173${route}` })
  await sleep(1800)
  await evaluate('document.fonts.ready')
  const result = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  await writeFile(`docs/screenshots/${name}.png`, Buffer.from(result.data, 'base64'))
  console.log(`${name}: ${route} ${await evaluate('document.title')}`)
}
await call('Page.enable')
await call('Runtime.enable')
await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
for (const item of [
  ['landing-page','/'], ['registration','/register'], ['participant-dashboard','/dashboard','participant'],
  ['reading-tracker','/my-tracker','participant'], ['team-progress','/my-team','participant'],
  ['leaderboard','/leaderboard','participant'], ['admin-dashboard','/admin','admin'],
  ['business-management','/admin/organisation','admin'], ['invitation-codes','/admin/invitation-codes','admin'],
  ['management-analytics','/admin/analytics','admin']
]) await capture(...item)
ws.close()
