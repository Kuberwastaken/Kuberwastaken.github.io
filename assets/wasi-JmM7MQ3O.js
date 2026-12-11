import{W as l,j as p,a as f,b as y,L as h}from"./wasi-runtime-B9R9XKyh.js";import{D as S,E as b}from"./system-DHPvEOeM.js";import"./index-mA-OqiTK.js";const $={name:"wasi",description:"Run WASM+WASI binaries",async exec(s){const r=s.args[0];if(!r||r==="--help"||r==="-h")return s.stdout+=`Usage:
`,s.stdout+=`  wasi run [--raw] <file.wasm|url> [args...]   Run a WASM binary
`,s.stdout+=`  wasi exec [--raw] <package> [args...]        Run a package (auto-downloads)
`,s.stdout+=`
On a terminal, stdin is interactive: line-edited by default,
`,s.stdout+=`or raw keystrokes with --raw for full-screen programs.
`,s.stdout+=`
Run any WASM+WASI binary against Kuber's filesystem.
`,s.stdout+=`
Examples:
`,s.stdout+=`  wasi run ./program.wasm
`,s.stdout+=`  wasi run https://example.com/tool.wasm --flag
`,s.stdout+=`  wasi exec cowsay "hello world"
`,0;const d=s.args[1]==="--raw";if(d&&s.args.splice(1,1),r==="exec")return k(s,d);if(r!=="run")return s.stderr+=`wasi: unknown subcommand '${r}'
`,s.stderr+=`Usage: wasi run <file.wasm|url> [args...] | wasi exec <package> [args...]
`,1;const n=s.args[1];if(!n)return s.stderr+=`wasi: missing WASM file path or URL
`,1;const o=s.args.slice(2);try{let e;if(n.startsWith("http://")||n.startsWith("https://")){const a=await fetch(n);if(!a.ok)return s.stderr+=`wasi: failed to fetch ${n}: ${a.status} ${a.statusText}
`,1;e=await a.arrayBuffer()}else{const a=s.fs.resolvePath(n,s.cwd);try{const w=await s.fs.readFile(a);e=new Uint8Array(w).buffer}catch(w){return s.stderr+=`wasi: ${a}: ${w.message}
`,1}}const u=new Uint8Array(e,0,4);if(u[0]!==0||u[1]!==97||u[2]!==115||u[3]!==109)return s.stderr+=`wasi: ${n}: not a valid WASM binary
`,1;const t=await WebAssembly.compile(e),m=n.split("/").pop()||n,g={fs:s.fs,cwd:s.cwd,args:[m,...o],env:{...s.env},stdin:s.stdin||"",onStdout:a=>{s.stdout+=a},onStderr:a=>{s.stderr+=a},preopens:{"/":"/",".":s.cwd}};return await c(s,g,d,async a=>(await a.preloadTree(s.cwd,3,100),a.run(t)))}catch(e){return e instanceof l?e.code:(s.stderr+=`wasi: ${e.message}
`,1)}}};async function k(s,r=!1){const d=s.args[1];if(!d)return s.stderr+=`wasi exec: missing package name
`,s.stderr+=`Usage: wasi exec <package> [args...]
`,1;const n=S(d);if(!n)return s.stderr+=`wasi exec: unknown package '${d}'
`,s.stderr+=`Run "pkg available" to see available packages.
`,1;const o=s.args.slice(2);try{const e=await b(n.name,t=>{s.stderr+=`  ${t}
`}),u={fs:s.fs,cwd:s.cwd,args:[n.name,...o],env:{...s.env},stdin:s.stdin||"",onStdout:t=>{s.stdout+=t},onStderr:t=>{s.stderr+=t},preopens:{"/":"/",".":s.cwd}};return await c(s,u,r,async t=>(await t.preloadTree(s.cwd,3,100),t.run(e)))}catch(e){return e instanceof l?e.code:(s.stderr+=`wasi exec: ${e.message}
`,1)}}async function c(s,r,d,n){const o=s.terminal;if(!o||s.stdin||s.stdoutIsTTY===!1||!p())return d&&o&&!p()&&(s.stderr+=`wasi: interactive stdin needs a browser with WebAssembly JSPI; running without it
`),n(new f(r));const e=new y;e.raw=d;const u=i=>o.writeOutput(e.raw?i:i.replace(/\r?\n/g,`\r
`)),t=()=>{const i=o.getSize();return{cols:i.cols,rows:i.rows}},{cols:m,rows:g}=t();r.tty=e,r.ttySize=t,r.env={TERM:"xterm-256color",COLUMNS:String(m),LINES:String(g),...r.env},r.onStdout=u,r.onStderr=u;const a=()=>e.abort(new l(130)),w=new h(e,i=>o.writeOutput(i),a);o.enterStdinPassthrough(i=>w.input(i),a);try{return await n(new f(r))}catch(i){if(i instanceof l)return i.code;throw i}finally{o.exitStdinPassthrough()}}export{$ as wasiCmd};
