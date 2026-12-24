import { DatabaseSync } from 'node:sqlite'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const migrationPath = new URL('./migrations/001_initial.sql', import.meta.url)
export const DEMO_PROGRAMME_ID = 'programme-demo-ramadan-1447'
export const nowIso = () => new Date().toISOString()
export const hashValue = value => createHash('sha256').update(String(value)).digest('hex')
export const newId = prefix => `${prefix}-${randomUUID()}`

export function openDatabase(path = process.env.DATABASE_PATH || '.data/tadarus-dev.sqlite') {
  const resolved=path===':memory:'?path:resolve(path)
  if(resolved!==':memory:')mkdirSync(dirname(resolved),{recursive:true})
  const db = new DatabaseSync(resolved, { enableForeignKeyConstraints: true })
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)')
  const applied = db.prepare('SELECT 1 FROM schema_migrations WHERE version=?').get(1)
  if (!applied) {
    const migration = requireMigrationText()
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(migration)
      db.prepare('INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(1,?)').run(nowIso())
      db.exec('COMMIT')
    } catch (error) { db.exec('ROLLBACK'); throw error }
  }
  return db
}

let cachedMigration
function requireMigrationText() {
  if (cachedMigration !== undefined) return cachedMigration
  // Synchronous constructor setup is deliberately kept simple for this local development backend.
  cachedMigration = readFileSync(fileURLToPath(migrationPath), 'utf8')
  return cachedMigration
}

const insertIgnore = (db, sql, rows) => { const stmt = db.prepare(sql); for (const row of rows) stmt.run(...row) }

export function seedDatabase(db) {
  const now = nowIso()
  const businesses = [
    ['business-downstream','Downstream','Bringing teams together across the value chain.','active'],
    ['business-upstream','Upstream','A shared rhythm across a connected community.','active'],
    ['business-gas','Gas','Every contribution helps the community grow.','active'],
    ['business-maritime','Maritime','Moving forward together, one reading at a time.','active'],
    ['business-demo-inactive','Demo Inactive Business',null,'inactive'],
  ]
  insertIgnore(db,'INSERT OR IGNORE INTO businesses(id,name,description,status,created_at,updated_at) VALUES(?,?,?,?,?,?)',businesses.map(row=>[...row,now,now]))
  const departmentSeed = [
    ['department-downstream-0','business-downstream','Operations','active'],['department-downstream-1','business-downstream','Technology','active'],['department-downstream-2','business-downstream','Department A','active'],
    ['department-upstream-3','business-upstream','Exploration','active'],['department-upstream-4','business-upstream','Development','active'],['department-upstream-5','business-upstream','Department A','active'],
    ['department-gas-6','business-gas','Operations','active'],['department-gas-7','business-gas','Commercial','active'],['department-gas-8','business-gas','Department A','active'],
    ['department-maritime-9','business-maritime','Operations','active'],['department-maritime-10','business-maritime','Technical','active'],['department-maritime-11','business-maritime','Department A','active'],
    ['department-demo-inactive-business','business-demo-inactive','Operations','active'],['department-demo-inactive','business-gas','Demo Inactive Department','inactive'],
  ]
  insertIgnore(db,'INSERT OR IGNORE INTO departments(id,business_id,name,status,created_at,updated_at) VALUES(?,?,?,?,?,?)',departmentSeed.map(row=>[...row,now,now]))
  db.prepare(`INSERT OR IGNORE INTO programmes(id,name,tagline,description,status,start_date,end_date,registration_enabled,individual_allocation_enabled,group_allocation_enabled,self_verification_text,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(DEMO_PROGRAMME_ID,'PETRONAS Tadarus Challenge','Together in Recitation, United in Purpose.','A shared Ramadan reading journey for PETRONAS employees.','upcoming',null,null,1,1,1,'I confirm that I have completed reading this assigned Juzuk.',now,now)
  db.prepare('INSERT OR IGNORE INTO programme_settings(programme_id,leaderboard_overall,leaderboard_business,leaderboard_department,leaderboard_individual,updated_at) VALUES(?,?,?,?,?,?)').run(DEMO_PROGRAMME_ID,1,1,1,1,now)

  const people = [
    ['participant-ahmad-demo','Ahmad Demo','ahmad@demo.test','participant','business-downstream','department-downstream-0','DOWN26-OPS','active'],
    ['admin-demo','Demo Administrator','admin@demo.test','programme_admin',null,null,null,'active'],
    ['participant-inactive-demo','Inactive Demo Account','inactive@demo.test','participant','business-downstream','department-downstream-0',null,'inactive'],
    ['participant-sarah-demo','Sarah Demo','sarah@demo.test','participant','business-downstream','department-downstream-0',null,'active'],
    ['participant-amir-demo','Amir Demo','amir@demo.test','participant','business-downstream','department-downstream-0',null,'active'],
    ['participant-aisyah-demo','Aisyah Demo','aisyah@demo.test','participant','business-downstream','department-downstream-0',null,'active'],
    ['participant-danish-demo','Danish Demo','danish@demo.test','participant','business-downstream','department-downstream-0',null,'active'],
  ]
  for (const [id,name,email,role,businessId,departmentId,code,status] of people) {
    db.prepare('INSERT OR IGNORE INTO users(id,full_name,email,status,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(id,name,email,status,now,now,now)
    db.prepare('INSERT OR IGNORE INTO user_roles(user_id,role,programme_id) VALUES(?,?,?)').run(id,role,DEMO_PROGRAMME_ID)
    if (businessId) {
      db.prepare(`INSERT OR IGNORE INTO programme_participants(id,programme_id,user_id,business_id,department_id,status,joined_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?)`).run(`enrol-${id}`,DEMO_PROGRAMME_ID,id,businessId,departmentId,status,'2026-03-01T09:00:00.000Z',now)
    }
  }
  const codes = [
    ['invite-1','DOWN26-OPS','business-downstream','department-downstream-0',100,1,null,'active'],['invite-2','DOWN26-TECH','business-downstream','department-downstream-1',100,0,null,'active'],['invite-3','DOWN26-A','business-downstream','department-downstream-2',100,0,null,'active'],
    ['invite-4','UP26-EXP','business-upstream','department-upstream-3',100,0,null,'active'],['invite-5','UP26-DEV','business-upstream','department-upstream-4',100,0,null,'active'],['invite-6','UP26-A','business-upstream','department-upstream-5',100,0,null,'active'],
    ['invite-7','GAS26-OPS','business-gas','department-gas-6',100,0,null,'active'],['invite-8','GAS26-COM','business-gas','department-gas-7',100,0,null,'active'],['invite-9','GAS26-A','business-gas','department-gas-8',100,0,null,'active'],
    ['invite-10','MAR26-OPS','business-maritime','department-maritime-9',100,0,null,'active'],['invite-11','MAR26-TECH','business-maritime','department-maritime-10',100,0,null,'active'],['invite-12','MAR26-A','business-maritime','department-maritime-11',100,0,null,'active'],
    ['invite-13','EXPIRED26-OPS','business-downstream','department-downstream-0',100,0,'2020-01-01','active'],['invite-14','FULL26-OPS','business-downstream','department-downstream-0',1,1,null,'active'],['invite-15','INACTIVE26-OPS','business-downstream','department-downstream-0',100,0,null,'inactive'],
    ['invite-16','INACTIVE-BUSINESS26','business-demo-inactive','department-demo-inactive-business',100,0,null,'active'],['invite-17','INACTIVE-DEPT26','business-gas','department-demo-inactive',100,0,null,'active'],
  ]
  for (const [id,code,businessId,departmentId,limit,count,expiry,status] of codes) db.prepare(`INSERT OR IGNORE INTO invitation_codes(id,programme_id,code_hash,code_hint,business_id,department_id,usage_limit,usage_count,expiry_date,status,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,DEMO_PROGRAMME_ID,hashValue(code),code.slice(-3),businessId,departmentId,limit,count,expiry,status,now,now)
  db.prepare('INSERT OR IGNORE INTO invitation_redemptions(id,invitation_code_id,programme_participant_id,redeemed_at) VALUES(?,?,?,?)').run('redemption-ahmad','invite-1','enrol-participant-ahmad-demo','2026-03-01T09:00:00.000Z')

  const allocs = [
    ['individual-ahmad-1','individual','enrol-participant-ahmad-demo','business-downstream','department-downstream-0',1,'assigned','2026-03-01',null],
    ['individual-ahmad-2','individual','enrol-participant-ahmad-demo','business-downstream','department-downstream-0',2,'completed','2026-03-01','2026-03-05'],
    ...Array.from({length:10},(_,i)=>{const n=i+1;const status=[1,2,5].includes(n)?'completed':[4,7].includes(n)?'in-progress':'available';return [`group-downstream-ops-${n}`,'group',null,'business-downstream','department-downstream-0',n,status,status==='available'?null:status==='completed'?`2026-03-${String(4+n).padStart(2,'0')}`:'2026-03-02',status==='completed'?`2026-03-${String(4+n).padStart(2,'0')}`:null]})
  ]
  for(const [id,type,participant,business,department,juzuk,status,assigned,completed] of allocs) db.prepare(`INSERT OR IGNORE INTO juzuk_allocations(id,programme_id,allocation_type,participant_id,business_id,department_id,juzuk_number,status,assigned_date,completed_at,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,DEMO_PROGRAMME_ID,type,participant,business,department,juzuk,status,assigned,completed,now,now)
  for (const [n,userId] of [[1,'participant-sarah-demo'],[2,'participant-amir-demo'],[4,'participant-sarah-demo'],[5,'participant-danish-demo'],[7,'participant-amir-demo']]) db.prepare(`INSERT OR IGNORE INTO team_claims(id,allocation_id,programme_participant_id,claimed_at) VALUES(?,?,?,?)`).run(`claim-seed-${n}`,`group-downstream-ops-${n}`,`enrol-${userId}`,'2026-03-02T09:00:00.000Z')
  const logs = [['reading-ahmad-individual-2','enrol-participant-ahmad-demo','individual-ahmad-2',2,'individual','2026-03-05','2026-03-05T19:24:00.000Z'],['reading-sarah-group-1','enrol-participant-sarah-demo','group-downstream-ops-1',1,'group','2026-03-05','2026-03-05T20:10:00.000Z'],['reading-amir-group-2','enrol-participant-amir-demo','group-downstream-ops-2',2,'group','2026-03-06','2026-03-06T18:45:00.000Z'],['reading-danish-group-5','enrol-participant-danish-demo','group-downstream-ops-5',5,'group','2026-03-09','2026-03-09T21:05:00.000Z']]
  for (const [id,person,allocation,juzuk,type,date,at] of logs) db.prepare(`INSERT OR IGNORE INTO reading_logs(id,programme_id,participant_id,allocation_id,juzuk_number,allocation_type,completion_date,self_verified,self_verified_at,created_at)
    VALUES(?,?,?,?,?,?,?,1,?,?)`).run(id,DEMO_PROGRAMME_ID,person,allocation,juzuk,type,date,at,at)
  const faqs = [['faq-what-is-tadarus','What is the Tadarus Challenge?','A shared programme that encourages reflection, consistency and connection through Quran recitation.',1,1],['faq-how-to-join','How do I join?','Register with your programme invitation code. Your Business and Department are assigned from that code.',1,2],['faq-self-verification','How is reading completion recorded?','Participants confirm completed reading through the self-verification declaration in their tracker.',1,3]]
  for(const [id,q,a,active,order] of faqs) db.prepare('INSERT OR IGNORE INTO faqs(id,programme_id,question,answer,active,display_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,DEMO_PROGRAMME_ID,q,a,active,order,now,now)
}
