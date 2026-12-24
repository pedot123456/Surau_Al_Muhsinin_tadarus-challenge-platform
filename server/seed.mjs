import { openDatabase, seedDatabase } from './db.mjs'
if(process.env.NODE_ENV==='production')throw new Error('Development seeding is disabled in production mode.')
const db=openDatabase();seedDatabase(db);console.log('Fictional development seed data verified. Existing rows were not overwritten.');db.close()
