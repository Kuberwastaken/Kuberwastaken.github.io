import{g as S}from"./system-BO3PxgjI.js";import"./index-YSB73m6i.js";const u=()=>`${S()}/signal`,T={name:"ssh",description:"Connect to a remote Kuber instance",async exec(n){const a=n.args;if(a.length===0||a[0]==="--help"||a[0]==="-h")return n.stdout+=`Usage: ssh <connection-code>
`,n.stdout+=`
Connect to a remote Kuber instance via WebRTC.
`,n.stdout+="The remote must have run `remote start` first.\n",n.stdout+=`
Examples:
`,n.stdout+=`  ssh fluffy-cloud-shimutako
`,n.stdout+=`  ssh mycode          # short codes work too
`,a[0]==="--help"||a[0]==="-h"?0:1;const d=n.terminal;if(!d)return n.stderr+=`ssh: requires a terminal
`,1;const s=a[0],e=r=>d.writeOutput(r);if(e(`Connecting to ${s}...\r
`),typeof RTCPeerConnection>"u")return n.stderr+=`ssh: WebRTC not available in this environment
`,1;try{return await w(s,d,n,e)}catch(r){return e(`\r
ssh: ${r.message}\r
`),1}}};async function w(n,a,d,s){const e=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]}),r=e.createDataChannel("kuber-remote",{ordered:!0});let l=!1,i=!1,c;const m=new Promise(t=>{c=t}),h=[];e.onicecandidate=t=>{t.candidate&&h.push(t.candidate)};const p=await e.createOffer();await e.setLocalDescription(p),await new Promise(t=>{if(e.iceGatheringState==="complete")return t();const o=()=>{e.iceGatheringState==="complete"&&(e.removeEventListener("icegatheringstatechange",o),t())};e.addEventListener("icegatheringstatechange",o),setTimeout(t,5e3)});try{const t=await fetch(`${u()}/answer/${n}`);if(!t.ok)return s(`ssh: Could not reach signaling server\r
`),e.close(),1;if((await t.json()).expired)return s(`ssh: Connection code expired\r
`),e.close(),1}catch{return s(`ssh: Could not reach signaling server\r
`),e.close(),1}try{const t=await fetch(`${u()}/offer/${n}`);if(!t.ok)return s(`ssh: No remote host found for code '${n}'\r
`),e.close(),1;const o=await t.json();if(!o.offer)return s(`ssh: No offer available for code '${n}'\r
`),e.close(),1;if(await e.setRemoteDescription(new RTCSessionDescription(o.offer)),o.candidates)for(const C of o.candidates)await e.addIceCandidate(new RTCIceCandidate(C));const y=await e.createAnswer();await e.setLocalDescription(y),await fetch(`${u()}/answer`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:n,answer:e.localDescription,candidates:h})})}catch(t){return s(`ssh: Signaling failed: ${t.message}\r
`),e.close(),1}r.onopen=()=>{l=!0,s(`Connected to ${n}\r
`),r.send(JSON.stringify({type:"hello",name:"ssh-client",requestId:1}));const{cols:t,rows:o}=a.getSize();r.send(JSON.stringify({type:"terminal_start",cols:t,rows:o,requestId:2}))},r.onclose=()=>{i||(i=!0,s(`\r
Connection closed.\r
`),f(),c(0))},r.onmessage=t=>{try{const o=JSON.parse(t.data);o.type==="terminal_output"?s(o.data):o.type==="terminal_end"&&(i=!0,s(`\r
Session ended.\r
`),f(),c(0))}catch{s(t.data)}},e.onconnectionstatechange=()=>{(e.connectionState==="failed"||e.connectionState==="disconnected")&&(i||(i=!0,s(`\r
Connection lost.\r
`),f(),c(1)))};function f(){a.exitRawMode();try{e.close()}catch{}}a.enterRawMode(t=>{!l||i||r.send(JSON.stringify({type:"terminal_input",data:t}))});const g=d.shell?.abortController?.signal;return g&&g.addEventListener("abort",()=>{if(!i){i=!0;try{r.send(JSON.stringify({type:"terminal_end"}))}catch{}f(),c(130)}},{once:!0}),setTimeout(()=>{!l&&!i&&(i=!0,s(`ssh: Connection timed out\r
`),f(),c(1))},3e4),m}export{T as sshCmd};
