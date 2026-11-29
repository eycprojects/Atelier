import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync,readFileSync} from 'node:fs';
import {dirname} from 'node:path';

// The same SQLite statements run on D1 and on the isolated cPanel application.
export function openDatabase(filename){
 if(filename!==':memory:'){mkdirSync(dirname(filename),{recursive:true,mode:0o700});chmodSync(dirname(filename),0o700);}
 const sql=new DatabaseSync(filename);
 if(filename!==':memory:')chmodSync(filename,0o600);
 sql.exec('PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;');
 sql.exec(readFileSync(new URL('../drizzle/0000_great_newton_destine.sql',import.meta.url),'utf8').replaceAll('CREATE TABLE ','CREATE TABLE IF NOT EXISTS ').replaceAll('CREATE INDEX ','CREATE INDEX IF NOT EXISTS '));
 sql.exec(readFileSync(new URL('../drizzle/0001_transfer_presence.sql',import.meta.url),'utf8'));
 function prepare(query,values=[]){return{bind(...args){return prepare(query,args);},async first(){return sql.prepare(query).get(...values)||null;},async run(){return{meta:{changes:Number(sql.prepare(query).run(...values).changes)}};},execute(){return sql.prepare(query).run(...values);}};}
 return {sql,prepare,async batch(items){sql.exec('BEGIN IMMEDIATE');try{const out=items.map(item=>({meta:{changes:Number(item.execute().changes)}}));sql.exec('COMMIT');return out;}catch(error){sql.exec('ROLLBACK');throw error;}},close(){sql.close();}};
}
