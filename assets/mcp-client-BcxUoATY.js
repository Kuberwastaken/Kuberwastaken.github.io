function f(){return window.__kuberMCPConnections||(window.__kuberMCPConnections=new Map),window.__kuberMCPConnections}let S=1;async function h(n,r,o,t){const s={"Content-Type":"application/json",Accept:"application/json"};t&&(s["Mcp-Session-Id"]=t);const i=JSON.stringify({jsonrpc:"2.0",id:S++,method:r,...o!==void 0?{params:o}:{}}),e=new AbortController,c=setTimeout(()=>e.abort(),3e4);let a;try{a=await fetch(n,{method:"POST",headers:s,body:i,signal:e.signal})}catch(d){throw clearTimeout(c),d.name==="AbortError"?new Error("Request timed out (30s)"):d}if(clearTimeout(c),!a.ok){const d=await a.text().catch(()=>"");throw new Error(`HTTP ${a.status}: ${d.slice(0,200)}`)}const u=a.headers.get("Mcp-Session-Id")||t||null;if((a.headers.get("content-type")||"").includes("text/event-stream")){const C=(await a.text()).split(`
`),p=[];for(const l of C)if(l.startsWith("data: "))try{p.push(JSON.parse(l.slice(6)))}catch{}const g=p.find(l=>"id"in l&&"result"in l);if(g)return{result:g.result,sessionId:u};const $=p.find(l=>"id"in l&&"error"in l);if($){const l=$.error;throw new Error(`MCP error ${l.code}: ${l.message}`)}return{result:p[p.length-1]??null,sessionId:u}}const w=await a.json();if(w.error){const d=w.error;throw new Error(`MCP error ${d.code}: ${d.message}`)}return{result:w.result,sessionId:u}}async function b(n){const r=f(),t=(await h(n,"initialize",{protocolVersion:"2025-03-26",capabilities:{},clientInfo:{name:"kuber",version:"1.0.0"}})).sessionId,s={"Content-Type":"application/json"};t&&(s["Mcp-Session-Id"]=t),await fetch(n,{method:"POST",headers:s,body:JSON.stringify({jsonrpc:"2.0",method:"notifications/initialized"})});const e=(await h(n,"tools/list",{},t)).result?.tools,c=Array.isArray(e)?e:[],a={url:n,sessionId:t,tools:c,connectedAt:Date.now()};r.set(n,a);let u=`Connected to ${n}
`;t&&(u+=`Session: ${t}
`),u+=`${c.length} tool(s) available:
`;for(const m of c)u+=`  ${m.name}`,m.description&&(u+=` — ${m.description}`),u+=`
`;return{conn:a,output:u}}async function y(n){const r=f(),o=r.get(n);if(!o)return`Not connected to ${n}
`;try{const t={};o.sessionId&&(t["Mcp-Session-Id"]=o.sessionId),await fetch(n,{method:"DELETE",headers:t})}catch{}return r.delete(n),`Disconnected from ${n}
`}function I(n){const r=f();for(const o of r.values())if(o.tools.some(t=>t.name===n))return o;return null}const T={name:"mcp",description:"MCP Streamable HTTP client — connect to external MCP servers",async exec(n){const r=n.args[0];if(!r||r==="help"||r==="--help")return n.stdout=`Usage: mcp <subcommand>

Subcommands:
  connect <url>        Connect to an MCP server
  disconnect [url]     Disconnect from a server
  tools [url]          List tools (all or for a specific server)
  call <tool> [json]   Call a tool with optional JSON arguments
  status               Show all active connections

Note: Only works with CORS-enabled MCP servers (e.g. *.kuber.studio).
Localhost servers won't work from browser due to CORS restrictions.
`,0;if(r==="connect"){const o=n.args[1];if(!o)return n.stderr=`Usage: mcp connect <url>
`,1;try{const{output:t}=await b(o);return n.stdout=t,0}catch(t){return n.stderr=`Failed to connect: ${t.message}
`,1}}if(r==="disconnect"){const o=f();let t=n.args[1];if(!t){if(o.size===0)return n.stdout=`No active connections
`,0;let s="";for(const i of[...o.keys()])s+=await y(i);return n.stdout=s,0}return n.stdout=await y(t),0}if(r==="tools"){const o=f(),t=n.args[1];if(t){const i=o.get(t);if(!i)return n.stderr=`Not connected to ${t}
`,1;let e=`Tools on ${t}:
`;for(const c of i.tools)e+=`  ${c.name}`,c.description&&(e+=` — ${c.description}`),e+=`
`;return n.stdout=e,0}if(o.size===0)return n.stdout=`No active connections. Use: mcp connect <url>
`,0;let s="";for(const[i,e]of o){s+=`${i} (${e.tools.length} tools):
`;for(const c of e.tools)s+=`  ${c.name}`,c.description&&(s+=` — ${c.description}`),s+=`
`}return n.stdout=s,0}if(r==="call"){const o=n.args[1];if(!o)return n.stderr=`Usage: mcp call <tool> [json-args]
`,1;const t=I(o);if(!t)return n.stderr=`Tool "${o}" not found on any connection
`,1;let s={};const i=n.args.slice(2).join(" ");if(i)try{s=JSON.parse(i)}catch{return n.stderr=`Invalid JSON arguments: ${i}
`,1}try{const e=await h(t.url,"tools/call",{name:o,arguments:s},t.sessionId);e.sessionId&&(t.sessionId=e.sessionId);const c=e.result;if(c&&Array.isArray(c.content))for(const a of c.content)a.type==="text"?n.stdout+=a.text+`
`:n.stdout+=JSON.stringify(a,null,2)+`
`;else n.stdout=JSON.stringify(e.result,null,2)+`
`;return 0}catch(e){return n.stderr=`Tool call failed: ${e.message}
`,1}}if(r==="status"){const o=f();if(o.size===0)return n.stdout=`No active MCP connections
`,0;let t=`${o.size} active connection(s):
`;for(const[s,i]of o){const e=Math.round((Date.now()-i.connectedAt)/1e3);t+=`  ${s} — ${i.tools.length} tools, ${e}s ago`,i.sessionId&&(t+=`, session: ${i.sessionId.slice(0,12)}...`),t+=`
`}return n.stdout=t,0}return n.stderr=`Unknown subcommand: ${r}. Try: mcp help
`,1}};export{T as mcpCmd};
