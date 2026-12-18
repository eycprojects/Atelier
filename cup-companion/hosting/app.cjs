// cPanel/Passenger requires a CommonJS startup file. The application stays ESM.
import('./hosting/server.mjs').then(({createServer})=>{
 const server=createServer({proxyMode:'apache'});
 server.listen(process.env.PORT||3000,process.env.HOST||'127.0.0.1');
}).catch(()=>{console.error('Atelier cup companion could not start. Check the Node version and private storage permissions.');process.exitCode=1;});
