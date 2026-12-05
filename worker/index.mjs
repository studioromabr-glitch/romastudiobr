import { OWNER_HASH, OWNER_EMAIL } from './bootstrap.mjs';

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff', ...headers}
});
const err = (message, status = 400) => json({error:message}, status);
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), n=>n.toString(16).padStart(2,'0')).join('');
const hex = a => Array.from(new Uint8Array(a), n=>n.toString(16).padStart(2,'0')).join('');
const digest = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const equal = (a,b) => {if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;};
const hashPassword = async (password,salt) => {
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256));
};
const str=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const emailOf=v=>str(v,254).toLowerCase();
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const date=()=>new Date().toISOString();
const cookie=(token,maxAge=604800)=>'roma_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+maxAge;
const publicUser=u=>({id:u.id,name:u.name,email:u.email,company:u.company,role:u.role,verified:!!u.verified});
const root='/api/portal/';
const allowedStatus=['Planejamento','Em andamento','Em revisão','Entregue','Em acompanhamento'];
const statuses=['Em análise','Enviada','Aprovada','Recusada','Concluída'];
const safeURL=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const siteOrigin=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:''}catch{return ''}};
export class RomaPortal {
  constructor(ctx) {
    this.ctx=ctx; this.sql=ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,company TEXT NOT NULL,password TEXT NOT NULL,salt TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'client',verified INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,attempts INTEGER NOT NULL,until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,title TEXT NOT NULL,service TEXT NOT NULL,status TEXT NOT NULL,progress INTEGER NOT NULL,deadline TEXT NOT NULL,notes TEXT NOT NULL,site_origin TEXT NOT NULL,site_key TEXT UNIQUE NOT NULL,updated TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,title TEXT NOT NULL,amount INTEGER NOT NULL,status TEXT NOT NULL,description TEXT NOT NULL,created TEXT NOT NULL,response TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,sender TEXT NOT NULL,body TEXT NOT NULL,created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,title TEXT NOT NULL,url TEXT NOT NULL,created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS views(site_key TEXT NOT NULL,day TEXT NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(site_key,day));`);
  }
  rows(q,...b){return this.sql.exec(q,...b).toArray()}
  one(q,...b){return this.rows(q,...b)[0]}
  run(q,...b){this.sql.exec(q,...b)}
  rate(key,max,seconds){
    const now=Date.now();const row=this.one('SELECT * FROM limits WHERE key=?',key);
    if(row&&row.until>now&&row.attempts>=max)return false;
    if(!row||row.until<=now)this.run('INSERT OR REPLACE INTO limits VALUES(?,1,?)',key,now+seconds*1000);
    else this.run('UPDATE limits SET attempts=attempts+1 WHERE key=?',key);
    return true;
  }
  async user(req){
    const t=req.headers.get('Cookie')?.match(/(?:^|;\s*)roma_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    if(!t)return null;
    return this.one('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?',await digest(t),Date.now());
  }
  async session(user){
    const t=random();this.run('DELETE FROM sessions WHERE expires<=?',Date.now());
    this.run('INSERT INTO sessions VALUES(?,?,?)',await digest(t),user.id,Date.now()+604800000);
    return json({user:publicUser(user)},200,{'Set-Cookie':cookie(t)});
  }
  async fetch(req){
    try{
      const path=new URL(req.url).pathname.slice(root.length), method=req.method;
      if(path==='health'&&method==='GET')return json({ok:true,version:1});
      if(path==='track'&&(method==='POST'||method==='OPTIONS'))return this.track(req);
      if(method!=='GET'&&method!=='POST') return err('Método não permitido.',405);
      if(method==='POST'&&req.headers.get('Origin')!==new URL(req.url).origin)return err('Origem inválida.',403);
      let b={};
      if(method==='POST'){
        const raw=await req.text();if(raw.length>18000)return err('Solicitação muito grande.',413);
        try{b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw 0}catch{return err('Dados inválidos.')}
      }
      if(path==='register'&&method==='POST'){
        const email=emailOf(b.email), name=str(b.name,100), company=str(b.company,120), pw=b.password, activation=str(b.activation,100);
        if(!validEmail(email)||!name||typeof pw!=='string'||pw.length<12||pw.length>128)return err('Informe nome, e-mail válido e senha de 12 a 128 caracteres.');
        if(!this.rate('reg:'+await digest(email),4,3600)||!this.rate('reg:global',50,3600))return err('Tente novamente mais tarde.',429);
        const owner=!!activation&&equal(await digest(activation),OWNER_HASH)&&email===OWNER_EMAIL;
        if(activation&&!owner)return err('Código de ativação inválido.',403);
        const salt=random(), password=await hashPassword(pw,salt), id=random();
        // Check again after asynchronous password hashing; inserts are atomic.
        if(this.one('SELECT id FROM users WHERE email=?',email))return err('Não foi possível cadastrar. Se já tem conta, entre ou fale com a Roma.',409);
        if(email===OWNER_EMAIL&&!owner)return err('Esta conta está reservada para a agência.',403);
        if(owner&&this.one("SELECT id FROM users WHERE role='admin'"))return err('A gestão já foi ativada.',409);
        this.run('INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?)',id,email,name,company,password,salt,owner?'admin':'client',owner?1:0,date());
        return this.session(this.one('SELECT * FROM users WHERE id=?',id));
      }
      if(path==='login'&&method==='POST'){
        const email=emailOf(b.email),pw=b.password;
        if(!validEmail(email)||typeof pw!=='string'||pw.length>128)return err('E-mail ou senha incorretos.',401);
        if(!this.rate('log:'+await digest(email),8,900)||!this.rate('log:global',200,900))return err('Aguarde antes de tentar novamente.',429);
        const u=this.one('SELECT * FROM users WHERE email=?',email);
        const result=await hashPassword(pw,u?.salt||'roma-invalid-login-fixed-salt');
        if(!u||!equal(result,u.password))return err('E-mail ou senha incorretos.',401);
        this.run('DELETE FROM limits WHERE key=?','log:'+await digest(email));
        return this.session(u);
      }
      if(path==='recover'&&method==='POST'){
        const email=emailOf(b.email),pw=b.password,code=await digest(str(b.code,100));
        if(!validEmail(email)||typeof pw!=='string'||pw.length<12||pw.length>128)return err('Informe e-mail e uma nova senha de 12 a 128 caracteres.');
        if(!this.rate('recover:'+await digest(email),6,3600)||!this.rate('recover:global',50,3600))return err('Aguarde antes de tentar novamente.',429);
        const user=this.one("SELECT * FROM users WHERE email=? AND role='client'",email);
        if(!user||!this.one('SELECT code FROM invites WHERE code=? AND email=? AND expires>?',code,email,Date.now()))return err('Código inválido ou expirado.',403);
        const salt=random(),password=await hashPassword(pw,salt);
        if(!this.one('SELECT code FROM invites WHERE code=? AND email=? AND expires>?',code,email,Date.now()))return err('Código inválido ou expirado.',403);
        this.ctx.storage.transactionSync(()=>{
          this.run('DELETE FROM invites WHERE code=?',code);
          this.run('DELETE FROM sessions WHERE user_id=?',user.id);
          this.run('UPDATE users SET password=?,salt=?,verified=1 WHERE id=?',password,salt,user.id);
        });
        return this.session(this.one('SELECT * FROM users WHERE id=?',user.id));
      }
      const u=await this.user(req);
      if(path==='me'&&method==='GET')return json({user:u?publicUser(u):null});
      if(!u)return err('Entre em sua conta.',401);
      if(path==='logout'&&method==='POST'){
        const t=req.headers.get('Cookie')?.match(/roma_session=([a-f0-9]{64})/)?.[1];
        if(t)this.run('DELETE FROM sessions WHERE token=?',await digest(t));
        return json({ok:true},200,{'Set-Cookie':cookie('',0)});
      }
      if(path==='password'&&method==='POST'){
        if(!this.rate('pw:'+u.id,5,900))return err('Aguarde antes de tentar novamente.',429);
        if(typeof b.current!=='string'||b.current.length>128||typeof b.password!=='string'||b.password.length<12||b.password.length>128)return err('Use uma nova senha de 12 a 128 caracteres.');
        if(!equal(await hashPassword(b.current,u.salt),u.password))return err('Senha atual incorreta.',403);
        const salt=random(),pw=await hashPassword(b.password,salt);
        this.run('UPDATE users SET password=?,salt=? WHERE id=?',pw,salt,u.id);
        this.run('DELETE FROM sessions WHERE user_id=?',u.id);return this.session(u);
      }
      if(path==='redeem'&&method==='POST'&&u.role==='client'){
        if(!this.rate('redeem:'+u.id,6,3600))return err('Tente novamente mais tarde.',429);
        const code=await digest(str(b.code,100));
        // A one-time agency activation is bound to the confirmed account email.
        if(u.email===OWNER_EMAIL&&equal(code,OWNER_HASH)){
          const activated=this.ctx.storage.transactionSync(()=>{
            if(this.one("SELECT id FROM users WHERE role='admin'"))return false;
            this.run("UPDATE users SET role='admin',verified=1 WHERE id=? AND email=?",u.id,OWNER_EMAIL);
            this.run('DELETE FROM sessions WHERE user_id=?',u.id);
            return true;
          });
          if(!activated)return err('A gestão já foi ativada. Entre na conta administrativa.',409);
          return this.session(this.one('SELECT * FROM users WHERE id=?',u.id));
        }
        const invite=this.one('SELECT * FROM invites WHERE code=? AND email=? AND expires>?',code,u.email,Date.now());
        if(!invite)return err('Convite inválido ou expirado.',403);
        this.ctx.storage.transactionSync(()=>{this.run('DELETE FROM invites WHERE code=?',code);this.run('UPDATE users SET verified=1 WHERE id=?',u.id)});
        return json({ok:true});
      }
      if(path==='dashboard'&&method==='GET'){
        if(u.role==='admin')return json({user:publicUser(u),clients:this.rows("SELECT id,name,email,company,verified,created FROM users WHERE role='client' ORDER BY created DESC LIMIT 500")});
        return json({user:publicUser(u),...this.dashboard(u.id,!!u.verified)});
      }
      if(path==='message'&&method==='POST'&&u.role==='client'&&u.verified){
        const body=str(b.body,3000);if(!body)return err('Escreva uma mensagem.');
        if(!this.rate('msg:'+u.id,30,3600))return err('Aguarde antes de enviar outra mensagem.',429);
        this.run('INSERT INTO messages VALUES(?,?,?,?,?)',random(),u.id,'client',body,date());return json({ok:true});
      }
      if(path==='proposal-response'&&method==='POST'&&u.role==='client'&&u.verified){
        const p=this.one('SELECT * FROM proposals WHERE id=? AND user_id=?',str(b.id,64),u.id);
        if(!p||p.status!=='Enviada'||p.response)return err('Proposta indisponível.',409);
        if(!['Gostaria de aprovar','Solicito ajustes'].includes(b.response))return err('Resposta inválida.');
        this.run('UPDATE proposals SET response=? WHERE id=?',b.response,p.id);
        return json({ok:true});
      }
      if(u.role!=='admin')return err('Acesso não permitido.',403);
      if(path==='invite'&&method==='POST'){
        const email=emailOf(b.email);if(!validEmail(email)||email===OWNER_EMAIL)return err('E-mail inválido.');
        const code=random(),hash=await digest(code);
        this.run('DELETE FROM invites WHERE email=? OR expires<=?',email,Date.now());
        this.run('INSERT INTO invites VALUES(?,?,?)',hash,email,Date.now()+86400000*7);return json({code});
      }
      if(path==='client'&&method==='POST'){
        const c=this.one("SELECT * FROM users WHERE id=? AND role='client'",str(b.userId,64));
        if(!c)return err('Cliente não localizado.',404);
        return json({user:publicUser(c),...this.dashboard(c.id,!!c.verified)});
      }
      if(method==='POST'&&['project','proposal','admin-message','document'].includes(path)){
        const c=this.one("SELECT * FROM users WHERE id=? AND role='client' AND verified=1",str(b.userId,64));
        if(!c)return err('O cliente precisa validar o convite antes do vínculo.',403);
        if(path==='project'){
          const id=str(b.id,64), existing=id?this.one('SELECT * FROM projects WHERE id=? AND user_id=?',id,c.id):null;
          if(id&&!existing)return err('Projeto não localizado.',404);
          const title=str(b.title,120),service=str(b.service,100),status=b.status,progress=Number(b.progress),deadline=str(b.deadline,20),notes=str(b.notes,3000),origin=b.siteOrigin?siteOrigin(b.siteOrigin):'';
          if(!title||!service||!allowedStatus.includes(status)||!Number.isInteger(progress)||progress<0||progress>100||(b.siteOrigin&&!origin)||(deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(deadline)))return err('Confira os campos do projeto e use um domínio HTTPS sem caminho.');
          if(existing){
            const key=existing.site_origin===origin?existing.site_key:random();
            this.run('UPDATE projects SET title=?,service=?,status=?,progress=?,deadline=?,notes=?,site_origin=?,site_key=?,updated=? WHERE id=?',title,service,status,progress,deadline,notes,origin,key,date(),id);
          }else this.run('INSERT INTO projects VALUES(?,?,?,?,?,?,?,?,?,?,?)',random(),c.id,title,service,status,progress,deadline,notes,origin,random(),date());
        }
        if(path==='proposal'){
          const id=str(b.id,64),p=id?this.one('SELECT * FROM proposals WHERE id=? AND user_id=?',id,c.id):null;
          if(id&&!p)return err('Proposta não localizada.',404);
          const title=str(b.title,150),description=str(b.description,3000),amount=Math.round(Number(b.amount)*100),status=b.status;
          if(!title||!Number.isSafeInteger(amount)||amount<0||amount>10000000000||!statuses.includes(status))return err('Confira título, valor e situação.');
          if(p)this.run('UPDATE proposals SET title=?,amount=?,status=?,description=?,response=? WHERE id=?',title,amount,status,description,p.amount===amount&&p.description===description&&p.title===title?p.response:'',id);
          else this.run('INSERT INTO proposals VALUES(?,?,?,?,?,?,?,?)',random(),c.id,title,amount,status,description,date(),'');
        }
        if(path==='admin-message'){
          const body=str(b.body,3000);if(!body)return err('Escreva uma mensagem.');
          this.run('INSERT INTO messages VALUES(?,?,?,?,?)',random(),c.id,'admin',body,date());
        }
        if(path==='document'){
          const title=str(b.title,120),url=safeURL(str(b.url,2000));if(!title||!url)return err('Informe título e link HTTPS.');
          this.run('INSERT INTO documents VALUES(?,?,?,?,?)',random(),c.id,title,url,date());
        }
        return json({ok:true});
      }
      return err('Recurso não encontrado.',404);
    }catch(e){console.error('Portal operation failed',e?.name||'Error');return err('Não foi possível concluir. Tente novamente.',500)}
  }
  dashboard(id,verified){
    if(!verified)return {projects:[],proposals:[],messages:[],documents:[]};
    const projects=this.rows('SELECT * FROM projects WHERE user_id=? ORDER BY updated DESC LIMIT 50',id).map(p=>({...p,views:this.rows('SELECT day,count FROM views WHERE site_key=? AND day>=? ORDER BY day',p.site_key,new Date(Date.now()-29*86400000).toISOString().slice(0,10))}));
    return {projects,proposals:this.rows('SELECT * FROM proposals WHERE user_id=? ORDER BY created DESC LIMIT 100',id),messages:this.rows('SELECT * FROM messages WHERE user_id=? ORDER BY created DESC LIMIT 100',id).reverse(),documents:this.rows('SELECT * FROM documents WHERE user_id=? ORDER BY created DESC LIMIT 100',id)};
  }
  async track(req){
    const u=new URL(req.url),key=u.searchParams.get('site')||'',origin=req.headers.get('Origin')||'';
    if(!/^[a-f0-9]{64}$/.test(key))return new Response(null,{status:404});
    const project=this.one('SELECT site_origin FROM projects WHERE site_key=?',key);
    if(!project||!origin||origin!==project.site_origin)return new Response(null,{status:403});
    const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(!this.rate('track:'+key,1200,60))return new Response(null,{status:429,headers});
    this.run('INSERT INTO views VALUES(?,?,1) ON CONFLICT(site_key,day) DO UPDATE SET count=count+1',key,date().slice(0,10));
    return new Response(null,{status:204,headers});
  }
}
export default {
  async fetch(req,env){
    const url=new URL(req.url);
    if(url.pathname.startsWith(root)){
      if(req.headers.get('Content-Length')&&Number(req.headers.get('Content-Length'))>18000)return err('Solicitação muito grande.',413);
      return env.PORTAL.get(env.PORTAL.idFromName('roma-portal-v1')).fetch(req);
    }
    if(/^\/(area-do-cliente|cadastro)\/?$/.test(url.pathname)){
      const response=await env.ASSETS.fetch(new Request(new URL('/',url),req));
      const h=new Headers(response.headers);h.set('Cache-Control','no-store');h.set('X-Robots-Tag','noindex, nofollow');h.set('Referrer-Policy','no-referrer');h.set('X-Frame-Options','DENY');h.set('X-Content-Type-Options','nosniff');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
      return new Response(response.body,{status:response.status,headers:h});
    }
    return env.ASSETS.fetch(req);
  }
};
