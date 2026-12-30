const fs=require('node:fs')
const {randomBytes}=require('node:crypto')
if(!fs.existsSync('.env')) fs.writeFileSync('.env',['JWT_KEY','PAY_KEY','QR_KEY','ADMIN','STAFF','PG_ROOT','STORAGE_KEY','MQ_KEY'].map(key=>key+'='+randomBytes(24).toString('hex')).join('\n')+'\n',{flag:'wx',mode:0o600})
