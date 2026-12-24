import { openDatabase } from './db.mjs'
if(process.env.NODE_ENV==='production')throw new Error('This local migration command is development-only.')
const db=openDatabase();console.log('Development schema migrations are current.');db.close()
