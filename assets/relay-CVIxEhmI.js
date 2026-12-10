import{g as a,R as n}from"./system-BnDP_PAB.js";import"./index-B8VsgLZG.js";const s=`Run the relay on this computer first (needs Node 18 or newer):

  git clone --depth 1 https://github.com/Kuberwastaken/Kuberwastaken.github.io
  node Kuberwastaken.github.io/relay/node.mjs

If the browser asks to reach devices on your local network, allow it.
`;async function i(e){try{const t=await fetch(`${e}/health`,{signal:AbortSignal.timeout(3e4)});return t.ok&&(await t.text()).trim()==="ok"}catch{return!1}}const h={name:"relay",description:"Use a relay on this computer (for Codex on a ChatGPT plan)",async exec(e){const[t,o="8787"]=e.args;if(!t||t==="status"){const r=a();return e.stdout+=`${r} (${await i(r)?"working":"not answering"})
`,0}if(t==="reset")return localStorage.removeItem(n),e.stdout+=`Using the site's relay: ${a()}
`,0;if(t==="local"&&/^\d{1,5}$/.test(o)){const r=`http://localhost:${o}`;return await i(r)?(localStorage.setItem(n,r),e.stdout+=`Using the relay on this computer: ${r}
Codex now works with a ChatGPT plan. Run: codex
Undo with: relay reset
`,0):(e.stderr+=`relay: nothing answered at ${r}

${s}
Then run: relay local
`,1)}return e.stdout+=`usage: relay [status | local [port] | reset]

${s}`,t==="--help"||t==="-h"?0:1}};export{h as relayCmd};
