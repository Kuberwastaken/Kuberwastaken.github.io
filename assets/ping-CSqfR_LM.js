const b={name:"ping",description:"Measure round-trip time to a host (over HTTPS)",async exec(s){let g=4,d=1,o="";for(let t=0;t<s.args.length;t++){const e=s.args[t];if(e==="-c"||e==="-n")g=Math.max(1,parseInt(s.args[++t]||"4",10)||4);else if(e==="-i")d=Math.max(.2,parseFloat(s.args[++t]||"1")||1);else{if(e==="-h"||e==="--help")return s.stdout=`usage: ping [-c count] [-i seconds] host
`,0;e.startsWith("-")||(o=e)}}if(!o)return s.stderr=`usage: ping [-c count] [-i seconds] host
`,2;let r;try{r=new URL(/^https?:\/\//.test(o)?o:`https://${o}`)}catch{return s.stderr=`ping: ${o}: invalid host
`,2}const h=r.host,a=t=>{s.terminal&&s.stdoutIsTTY!==!1?s.terminal.writeOutput(t.replace(/\n/g,`\r
`)):s.stdout+=t},i=s.shell.abortController?.signal,$=t=>new Promise(e=>{const u=setTimeout(e,t);i?.addEventListener("abort",()=>{clearTimeout(u),e()},{once:!0})});a(`PING ${h} (${r.protocol.replace(":","").toUpperCase()}, ${r.origin})
`);const l=[];let c=0;for(let t=1;t<=g&&!i?.aborted;t++){c++;const e=new URL(r.toString());e.searchParams.set("_ping",`${Date.now()}-${t}`);const u=performance.now();try{const n=AbortSignal.timeout(5e3);await fetch(e.toString(),{mode:"no-cors",cache:"no-store",signal:i?AbortSignal.any([i,n]):n});const p=performance.now()-u;l.push(p),a(`reply from ${h}: seq=${t} time=${p.toFixed(1)} ms
`)}catch(n){if(i?.aborted)break;a(`request timeout or unreachable: seq=${t}${n?.name==="TimeoutError"?" (5 s)":""}
`)}t<g&&await $(d*1e3)}const m=l.length,f=c?Math.round((c-m)/c*100):0;if(a(`
--- ${h} ping statistics ---
${c} requests, ${m} replies, ${f}% loss
`),m){const t=Math.min(...l),e=Math.max(...l),u=l.reduce((n,p)=>n+p,0)/m;a(`rtt min/avg/max = ${t.toFixed(1)}/${u.toFixed(1)}/${e.toFixed(1)} ms
`)}return m?0:1}};export{b as pingCmd};
