const p="https://esm.sh/@electric-sql/pglite@0.3.15",u=new Map;let d=null,f=null;async function m(e){if(d)return d;if(f)return f;f=(async()=>{e.stdout+="Loading PostgreSQL (PGlite)... ";const t=await import(p);if(d=t.PGlite||t.default?.PGlite,!d)throw new Error("Failed to load PGlite");return e.stdout+=`done.
`,d})();try{return await f}catch(t){throw f=null,d=null,t}}async function E(e,t){if(u.has(t))return u.get(t);const o=t===":memory:"?void 0:`idb://kuber-pg-${t}`,n=new e({dataDir:o});return await n.waitReady,u.set(t,n),n}function g(e){if(!e||!e.rows||e.rows.length===0)return e?.affectedRows!==void 0&&e.affectedRows>0?`${e.affectedRows} row(s) affected
`:"";const t=e.rows,o=e.fields||[],n=o.length>0?o.map(r=>r.name):Object.keys(t[0]);if(n.length===0)return"";const a=n.map(r=>r.length);for(const r of t)for(let s=0;s<n.length;s++){const l=String(r[n[s]]??"NULL");a[s]=Math.max(a[s],l.length)}let i=" "+n.map((r,s)=>r.padEnd(a[s])).join(" | ")+`
`;i+="-"+a.map(r=>"-".repeat(r)).join("-+-")+`-
`;for(const r of t)i+=" "+n.map((s,l)=>String(r[s]??"NULL").padEnd(a[l])).join(" | ")+`
`;return i+=`(${t.length} row${t.length!==1?"s":""})
`,i}const h={name:"psql",description:"PostgreSQL database (PGlite)",async exec(e){const t=e.args;if(t.includes("--version")||t.includes("-V"))return e.stdout=`psql (PGlite 0.3.15) — PostgreSQL in WebAssembly
`,0;if(t.includes("--help")||t.includes("-h"))return e.stdout=["psql (Kuber) — PostgreSQL powered by PGlite","","Usage:",'  psql "SELECT 1+1;"                         Run a query (in-memory)','  psql mydb "SELECT version();"              Use named database (persistent)','  psql mydb "CREATE TABLE t(x int);"         Create table','  echo "SELECT 42;" | psql                   Pipe SQL',"  psql --list                                List databases","  psql --version                             Show version","","Databases persist in IndexedDB across page reloads.",""].join(`
`),0;if(t.includes("--list")||t.includes("-l")){const s=Array.from(u.keys());if(s.length===0)e.stdout=`No databases currently open.
`,e.stdout+=`Use: psql <dbname> "SQL..." to create one.
`;else{e.stdout=`Open databases:
`;for(const l of s)e.stdout+=`  ${l}
`}return 0}let o=":memory:",n="";if(t.length>=2?(o=t[0],n=t.slice(1).join(" ")):t.length===1&&(t[0].match(/^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|BEGIN|COMMIT|ROLLBACK|WITH|EXPLAIN|TRUNCATE|GRANT|REVOKE|SET|SHOW|COPY|VACUUM|ANALYZE)/i)?n=t[0]:o=t[0]),!n&&e.stdin&&(n=e.stdin.trim()),!n)return e.stderr=`psql: no SQL provided
`,e.stderr+=`Usage: psql [dbname] "SQL statement"
`,1;let a;try{a=await m(e)}catch(s){return e.stderr=`psql: failed to load: ${s.message}
`,1}let i;try{i=await E(a,o)}catch(s){return e.stderr=`psql: failed to open database "${o}": ${s.message}
`,1}const r=n.split(/;\s*/).filter(s=>s.trim());try{for(const s of r){const l=await i.query(s),c=g(l);c&&(e.stdout+=c)}return 0}catch(s){return e.stderr=`ERROR: ${s.message}
`,1}}};export{h as psqlCmd};
