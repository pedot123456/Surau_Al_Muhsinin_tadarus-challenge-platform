import { spawn } from 'node:child_process'
const env={...process.env,NODE_ENV:'development',DEV_MAILBOX_ENABLED:'true'}
const children=[
  spawn(process.execPath,['server/index.mjs'],{env,stdio:'inherit'}),
  spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1'],{env,stdio:'inherit'}),
]
let stopping=false
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)if(!child.killed)child.kill();process.exitCode=code}
for(const child of children)child.on('exit',code=>{if(!stopping)stop(code??1)})
process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0))
