import{D as i,F as u,H as c,I as d,J as g,K as p,L as m}from"./system-DE9OzN-D.js";import"./index-DZPNU5XY.js";const r="/usr/local/bin";async function k(a){for(const s of["/usr","/usr/local",r])try{await a.stat(s)}catch{await a.mkdir(s)}}async function f(a,s){const e=i(s);if(!e)return;await k(a.fs);const t=`#!wasi-pkg ${e.name}
`,n=[e.name,...e.aliases||[]];for(const o of n)await a.fs.writeFile(`${r}/${o}`,t)}async function $(a,s){const e=i(s);if(!e)return;const t=[e.name,...e.aliases||[]];for(const n of t)try{await a.fs.unlink(`${r}/${n}`)}catch{}}async function h(a){const s=a.args[1];if(!s)return a.stderr+=`pkg install: missing package name
`,1;try{return await p(s,e=>{a.stdout+=e+`
`}),await f(a,s),0}catch(e){return a.stderr+=`pkg install: ${e.message}
`,1}}async function v(a){const s=a.args.slice(1).join(" ");if(!s)return a.stderr+=`pkg search: missing query
`,1;const e=g(s);if(e.length===0)return a.stdout+=`No packages found matching '${s}'
`,0;for(const t of e){const n=t.size>1e6?`${(t.size/1e6).toFixed(1)}MB`:`${(t.size/1e3).toFixed(0)}KB`;a.stdout+=`  ${t.name.padEnd(16)} ${t.version.padEnd(8)} ${n.padEnd(8)} ${t.description}
`}return 0}async function w(a){const s=await d();if(s.length===0)return a.stdout+=`No packages installed.
`,a.stdout+=`Run 'pkg available' to see available packages.
`,0;a.stdout+=`Installed packages:
`;for(const e of s){const t=e.size>1e6?`${(e.size/1e6).toFixed(1)}MB`:`${(e.size/1e3).toFixed(0)}KB`,n=new Date(e.installedAt).toLocaleDateString();a.stdout+=`  ${e.name.padEnd(16)} ${e.version.padEnd(8)} ${t.padEnd(8)} installed ${n}
`}return 0}async function y(a){const s=m(),e=await d(),t=new Set(e.map(n=>n.name));a.stdout+=`Available WASM packages:

`;for(const n of s){const o=n.size>1e6?`${(n.size/1e6).toFixed(1)}MB`:`${(n.size/1e3).toFixed(0)}KB`,l=t.has(n.name)?" [installed]":"";a.stdout+=`  ${n.name.padEnd(16)} ${n.version.padEnd(8)} ${o.padEnd(8)} ${n.description}${l}
`}return a.stdout+=`
${s.length} packages available. Use 'pkg install <name>' to install.
`,0}async function z(a){const s=a.args[1];if(!s)return a.stderr+=`pkg remove: missing package name
`,1;try{return await $(a,s),await u(s),c(s),a.stdout+=`Removed ${s}
`,0}catch(e){return a.stderr+=`pkg remove: ${e.message}
`,1}}async function S(a){const s=a.args[1];if(!s)return a.stderr+=`pkg info: missing package name
`,1;const e=i(s);if(!e)return a.stderr+=`pkg info: package '${s}' not found
`,1;const t=e.size>1e6?`${(e.size/1e6).toFixed(1)}MB`:`${(e.size/1e3).toFixed(0)}KB`;return a.stdout+=`Name:        ${e.name}
`,a.stdout+=`Version:     ${e.version}
`,a.stdout+=`Description: ${e.description}
`,a.stdout+=`Category:    ${e.category}
`,a.stdout+=`Size:        ${t}
`,a.stdout+=`URL:         ${e.url}
`,e.aliases?.length&&(a.stdout+=`Aliases:     ${e.aliases.join(", ")}
`),0}const F={name:"pkg",description:"WASM package manager",async exec(a){const s=a.args[0];if(!s||s==="--help"||s==="-h")return a.stdout+=`Usage: pkg <command> [args]

`,a.stdout+=`Commands:
`,a.stdout+=`  install <name>    Download and cache a WASM package
`,a.stdout+=`  search <query>    Search available packages
`,a.stdout+=`  list              Show installed packages
`,a.stdout+=`  available         Show all available packages
`,a.stdout+=`  remove <name>     Remove a cached package
`,a.stdout+=`  info <name>       Show package details
`,0;switch(s){case"install":case"i":return h(a);case"search":case"s":return v(a);case"list":case"ls":return w(a);case"available":case"avail":return y(a);case"remove":case"rm":case"uninstall":return z(a);case"info":return S(a);default:return a.stderr+=`pkg: unknown command '${s}'
`,a.stderr+=`Run 'pkg --help' for usage.
`,1}}};export{F as pkgCmd};
