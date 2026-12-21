// Anonymous matchmaking and a bounded relay. The caller's random ticket is never returned to the opponent.
const headers={'Content-Type':'application/json','Cache-Control':'no-store',
 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS',
 'Access-Control-Allow-Headers':'Content-Type'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const error=(status=400)=>reply({error:'invalid request'},status);

export async function matchmaking(request,db){
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return error(405);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return error(415);
 if(Number(request.headers.get('content-length'))>16000)return error(413);
 const data=await request.json().catch(()=>null);
 if(!data||typeof data.ticket!=='string'||!/^[0-9a-f]{32}$/.test(data.ticket)||data.version!==2)return error();
 const {ticket,action,frames,side}=data;
 const sql=(q,...args)=>db.prepare(q).bind(...args);
 const now=Date.now(),cutoff=now-25000;
 if(action==='leave'){
  await sql('DELETE FROM queue WHERE host=? OR guest=?',ticket,ticket).run();
  return reply({state:'left'});
 }
 if(action==='play'){
  if((side!==0&&side!==1)||!Array.isArray(frames)||frames.length>48||
     !frames.every((p,i)=>Array.isArray(p)&&p.length===7&&p.every(Number.isSafeInteger)&&
      p[0]>=0&&(!i||p[0]===frames[i-1][0]+1)&&p.slice(1,4).every(n=>n>=0&&n<=255)&&
      p[4]>=-1&&p[4]<384&&p[5]>=-1&&p[5]<216&&p[6]>=0&&p[6]<5))return error();
  // One atomic round trip to publish inputs and read the other player's window.
  const row=await sql(side===0?
    'UPDATE queue SET active=?,offer=? WHERE host=? AND partner>=? AND active>=? RETURNING answer AS buffer':
    'UPDATE queue SET partner=?,answer=? WHERE guest=? AND active>=? AND partner>=? RETURNING offer AS buffer',
    now,JSON.stringify(frames),ticket,cutoff,cutoff).first();
  return row?reply({state:'playing',frames:JSON.parse(row.buffer||'[]')}):reply({state:'expired'});
 }
 if(!['join','poll'].includes(action))return error();
 const batch=[];
 if(action==='join'){
  // D1 executes a batch in a transaction. Claim the oldest live slot or create one.
  batch.push(sql('DELETE FROM queue WHERE active<? OR partner<? OR (guest IS NULL AND created<?)',cutoff,cutoff,now-200000));
  batch.push(sql(`UPDATE queue SET guest=?,partner=? WHERE host=(
   SELECT host FROM queue WHERE guest IS NULL AND active>=? ORDER BY created,host LIMIT 1
  ) AND NOT EXISTS (SELECT 1 FROM queue WHERE host=? OR guest=?)`,
   ticket,now,now-8000,ticket,ticket));
  batch.push(sql(`INSERT INTO queue(host,created,active) SELECT ?,?,?
   WHERE NOT EXISTS (SELECT 1 FROM queue WHERE host=? OR guest=?)
   AND (SELECT COUNT(*) FROM queue)<500`,ticket,now,now,ticket,ticket));
 }else{
  batch.push(sql('UPDATE queue SET active=? WHERE host=? AND active>=?',now,ticket,cutoff));
  batch.push(sql('UPDATE queue SET partner=? WHERE guest=? AND partner>=?',now,ticket,cutoff));
 }
 batch.push(sql(`SELECT host=? AS first,guest IS NOT NULL AS paired
   FROM queue WHERE (host=? OR guest=?) AND active>=? AND (partner IS NULL OR partner>=?) AND created>=?`,
   ticket,ticket,ticket,cutoff,cutoff,now-200000));
 const row=(await db.batch(batch)).at(-1).results[0];
 if(!row)return reply({state:action==='join'?'busy':'expired'});
 if(!row.paired)return reply({state:'waiting'});
 return reply({state:'paired',side:row.first?0:1});
}
