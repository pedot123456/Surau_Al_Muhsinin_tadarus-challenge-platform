import { resolve, relative, isAbsolute } from 'node:path'
import { openDatabase, seedDatabase } from './db.mjs'
if(process.env.NODE_ENV==='production')throw new Error('Development reset is disabled in production mode.')
if(!process.argv.includes('--confirm-dev-reset'))throw new Error('Refusing to reset without --confirm-dev-reset. This deletes all development data.')
const path=resolve(process.env.DATABASE_PATH||'.data/tadarus-dev.sqlite'),root=resolve('.data'),rel=relative(root,path)
if(rel.startsWith('..')||isAbsolute(rel))throw new Error('DATABASE_PATH must stay inside the local .data development directory for reset.')
const db=openDatabase(path)
db.exec('BEGIN IMMEDIATE')
try{for(const table of ['sessions','auth_challenges','audit_logs','reading_corrections','reading_logs','team_claims','juzuk_allocations','invitation_redemptions','invitation_codes','programme_participants','user_roles','faqs','programme_settings','programmes','departments','businesses','users'])db.exec(`DELETE FROM ${table}`);seedDatabase(db);db.exec('COMMIT')}catch(error){db.exec('ROLLBACK');throw error}
db.close();console.log(`Fictional development data reset in ${path}`)
