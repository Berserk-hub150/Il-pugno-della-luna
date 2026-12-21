import game from '../index.html?raw';
import { matchmaking } from './queue.mjs';

export default {
 async fetch(req: Request,env: Cloudflare.Env) {
  const path=new URL(req.url).pathname;
  if(path==='/api/duel'&&env.DB)return matchmaking(req,env.DB);
  if(path!=='/'&&path!=='/index.html')return new Response(null,{status:404});
  return new Response(game,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});
 }
};
