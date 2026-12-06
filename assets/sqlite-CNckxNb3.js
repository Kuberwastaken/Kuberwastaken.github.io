const O="https://cdn.jsdelivr.net/npm/sql.js@1.12.0/dist";let q=null,m=null;async function S(t){if(q)return q;if(m)return m;m=(async()=>{t.stdout+="Loading SQLite (sql.js)... ";let e=globalThis.initSqlJs;if(!e){const n=await fetch(`${O}/sql-wasm.js`);if(!n.ok)throw new Error(`Failed to download sql.js: ${n.status}`);const i=await n.text(),r={exports:{}};new Function("module","exports",i)(r,r.exports),e=r.exports.default||r.exports,typeof e=="function"&&(globalThis.initSqlJs=e)}if(typeof e!="function")throw new Error("Failed to load initSqlJs from sql-wasm.js");return q=await e({locateFile:n=>`${O}/${n}`}),t.stdout+=`done.
`,q})();try{return await m}catch(e){throw m=null,e}}async function L(t,e,n){if(n===":memory:")return new t.Database;const i=e.fs.resolvePath(n,e.cwd);try{const r=await e.fs.readFile(i);return r instanceof Uint8Array?new t.Database(r):new t.Database(new TextEncoder().encode(r))}catch{return new t.Database}}async function w(t,e,n){if(n===":memory:")return;const i=e.fs.resolvePath(n,e.cwd),r=t.export();await e.fs.writeFile(i,new Uint8Array(r))}function E(t){if(!t||t.length===0)return"";let e="";for(const n of t)if(n.columns&&n.columns.length>0){e+=n.columns.join("|")+`
`;for(const i of n.values)e+=i.map(r=>r===null?"NULL":String(r)).join("|")+`
`}return e}function b(t,e){const n=e.trim().split(/\s+/),i=n[0].toLowerCase();switch(i){case".tables":{const r=t.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");return r.length>0?{output:r[0].values.map(s=>s[0]).join("  ")+`
`,quit:!1}:{output:"",quit:!1}}case".schema":{const r=n[1],s=r?`SELECT sql FROM sqlite_master WHERE name='${r.replace(/'/g,"''")}'`:"SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name",a=t.exec(s);return a.length>0?{output:a[0].values.map(o=>o[0]+";").join(`
`)+`
`,quit:!1}:{output:"",quit:!1}}case".databases":return{output:`main
`,quit:!1};case".quit":case".exit":return{output:"",quit:!0};case".help":return{output:`.databases  List databases
.exit       Exit
.help       Show this help
.quit       Exit
.schema     Show CREATE statements
.tables     List tables
`,quit:!1};default:return{output:`Error: unknown command: "${i}"
`,quit:!1}}}const y={name:"sqlite3",description:"SQLite database engine",async exec(t){let e;try{e=await S(t)}catch(o){return t.stderr=`error: failed to load sql.js: ${o.message}
`,1}const n=t.args,i=n[0]||":memory:",r=n.slice(1).join(" ");let s;try{s=await L(e,t,i)}catch(o){return t.stderr=`Error: unable to open database "${i}": ${o.message}
`,1}if(t.stdin)try{const o=s.exec(t.stdin);return t.stdout+=E(o),await w(s,t,i),s.close(),0}catch(o){return t.stderr=`Error: ${o.message}
`,s.close(),1}if(r){if(r.startsWith(".")){const{output:o}=b(s,r);return t.stdout+=o,s.close(),0}try{const o=s.exec(r);return t.stdout+=E(o),await w(s,t,i),s.close(),0}catch(o){return t.stderr=`Error: ${o.message}
`,s.close(),1}}if(!t.terminal)return t.stderr=`sqlite3: interactive mode requires a terminal
`,s.close(),1;const a=t.terminal;return a.writeOutput(`SQLite (sql.js)\r
Connected to ${i}\r
Type ".help" for usage hints, ".quit" to exit.\r
`),new Promise(o=>{let u="",l="";const d=()=>l?"   ...> ":"sqlite> ";a.writeOutput(d()),a.enterRawMode(c=>{if(c==="\r"||c===`
`){a.writeOutput(`\r
`);const f=(l+u).trim();if(!l&&f.startsWith(".")){const{output:p,quit:h}=b(s,f);if(p&&a.writeOutput(p.replace(/\n/g,`\r
`)),h){w(s,t,i).then(()=>{s.close(),a.exitRawMode(),o(0)});return}u="",a.writeOutput(d());return}if(f&&!f.endsWith(";")&&f.toUpperCase()!=="BEGIN"&&f.toUpperCase()!=="END"){l=(l?l+" ":"")+u,u="",a.writeOutput(d());return}const g=l?l+" "+u:u;if(l="",u="",g.trim())try{const p=s.exec(g),h=E(p);h&&a.writeOutput(h.replace(/\n/g,`\r
`)),w(s,t,i).catch(()=>{})}catch(p){a.writeOutput(`Error: ${p.message}\r
`)}a.writeOutput(d())}else c===""||c==="\b"?u.length>0&&(u=u.slice(0,-1),a.writeOutput("\b \b")):c===""?(a.writeOutput(`^C\r
`),u="",l="",a.writeOutput(d())):c===""?(a.writeOutput(`\r
`),w(s,t,i).then(()=>{s.close(),a.exitRawMode(),o(0)})):c.charCodeAt(0)>=32&&(u+=c,a.writeOutput(c))})})}};export{y as sqlite3Cmd};
