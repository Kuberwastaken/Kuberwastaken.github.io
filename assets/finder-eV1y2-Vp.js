import{z as _,A as j}from"./system-BnDP_PAB.js";import"./index-B8VsgLZG.js";function U(a){const s=document.createElement("style");s.textContent=`
    .finder-root {
      display: flex; flex-direction: column; height: 100%; background: #12121e;
      color: rgba(255,255,255,0.85); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 13px; user-select: none; -webkit-user-select: none;
    }
    .finder-toolbar {
      display: flex; align-items: center; gap: 6px; padding: 6px 10px;
      background: #1a1a2e; border-bottom: 1px solid rgba(255,255,255,0.06); flex-shrink: 0;
    }
    .finder-toolbar button {
      height: 26px; padding: 0 10px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.1);
      background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.7); font-size: 12px;
      cursor: pointer; font-family: inherit; white-space: nowrap;
    }
    .finder-toolbar button:hover { background: rgba(255,255,255,0.1); }
    .finder-breadcrumb {
      display: flex; align-items: center; gap: 2px; flex: 1; overflow: hidden;
    }
    .finder-crumb {
      color: rgba(255,255,255,0.5); cursor: pointer; padding: 2px 4px; border-radius: 3px;
      white-space: nowrap; font-size: 12px;
    }
    .finder-crumb:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.8); }
    .finder-crumb-sep { color: rgba(255,255,255,0.2); font-size: 11px; }
    .finder-grid {
      flex: 1; overflow-y: auto; padding: 8px; display: grid;
      grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: 4px;
      align-content: start;
    }
    .finder-item {
      display: flex; flex-direction: column; align-items: center; padding: 8px 4px;
      border-radius: 6px; cursor: default; min-width: 0;
    }
    .finder-item:hover { background: rgba(255,255,255,0.04); }
    .finder-item.selected { background: rgba(50,100,255,0.2); }
    .finder-item-icon { font-size: 28px; line-height: 1.2; }
    .finder-item-name {
      font-size: 11px; color: rgba(255,255,255,0.75); text-align: center;
      word-break: break-all; max-width: 100%; margin-top: 4px; line-height: 1.3;
    }
    .finder-item-name[contenteditable] {
      background: rgba(255,255,255,0.1); border-radius: 3px; padding: 1px 4px;
      outline: none; color: #fff;
    }
    .finder-ctx {
      position: fixed; z-index: 2147483647; background: #1e1e32;
      border: 1px solid rgba(255,255,255,0.1); border-radius: 6px;
      padding: 4px 0; min-width: 160px; box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    .finder-ctx-item {
      padding: 6px 14px; cursor: pointer; font-size: 13px; color: rgba(255,255,255,0.8);
    }
    .finder-ctx-item:hover { background: rgba(50,100,255,0.3); }
    .finder-ctx-sep {
      height: 1px; background: rgba(255,255,255,0.06); margin: 4px 0;
    }
    .finder-empty {
      color: rgba(255,255,255,0.25); font-size: 13px; padding: 20px;
      text-align: center; grid-column: 1 / -1;
    }
  `,a.appendChild(s)}function L(a,s){if(s==="dir")return"📁";if(s==="symlink")return"🔗";const c=a.split(".").pop()?.toLowerCase()||"";return{js:"🟨",ts:"🔷",jsx:"⚛️",tsx:"⚛️",py:"🐍",html:"🌐",css:"🎨",json:"📋",md:"📝",txt:"📄",sh:"⚙️",yaml:"📋",yml:"📋",png:"🖼️",jpg:"🖼️",jpeg:"🖼️",gif:"🖼️",svg:"🖼️",webp:"🖼️",mp3:"🎵",wav:"🎵",mp4:"🎬",webm:"🎬",zip:"📦",gz:"📦",tar:"📦",wasm:"⚙️",toml:"📋",lock:"🔒"}[c]||"📄"}function O(a,s,c){a.innerHTML="";const o=s==="/"?[""]:s.split("/");for(let t=0;t<o.length;t++){if(t>0){const d=document.createElement("span");d.className="finder-crumb-sep",d.textContent="/",a.appendChild(d)}const l=document.createElement("span");l.className="finder-crumb",l.textContent=t===0?"/":o[t];const u=t===0?"/":o.slice(0,t+1).join("/");l.onclick=()=>c(u),a.appendChild(l)}}function q(a,s,c,o){if(a.innerHTML="",a.ondragover=t=>{t.preventDefault(),t.dataTransfer.dropEffect="copy"},a.ondrop=t=>{t.preventDefault(),t.dataTransfer?.files?.length&&o.onDrop(t.dataTransfer.files)},a.oncontextmenu=t=>{t.target===a&&(t.preventDefault(),o.onContextMenu(null,t))},s.length===0){const t=document.createElement("div");t.className="finder-empty",t.textContent="Empty folder",a.appendChild(t);return}for(const t of s){const l=document.createElement("div");l.className="finder-item",l.draggable=!0,l.setAttribute("data-name",t.name);const u=document.createElement("div");u.className="finder-item-icon",u.textContent=L(t.name,t.type);const d=document.createElement("div");d.className="finder-item-name",d.textContent=t.name,l.appendChild(u),l.appendChild(d),a.appendChild(l),l.onclick=m=>{m.stopPropagation(),o.onSelect(t.name,m)},l.ondblclick=()=>o.onOpen(t),l.oncontextmenu=m=>{m.preventDefault(),m.stopPropagation(),o.onContextMenu(t,m)},t.type==="dir"&&(l.ondragover=m=>{m.preventDefault(),m.stopPropagation(),l.style.outline="2px solid rgba(50,100,255,0.5)",m.dataTransfer.dropEffect="move"},l.ondragleave=()=>{l.style.outline=""},l.ondrop=m=>{m.preventDefault(),m.stopPropagation(),l.style.outline="";const x=m.dataTransfer?.getData("text/x-finder-name");x&&x!==t.name&&o.onMoveToDir(x,t.name)}),l.ondragstart=m=>{m.dataTransfer?.setData("text/x-finder-name",t.name)}}a.onclick=t=>{t.target===a&&o.onSelect("",t)}}function B(a,s,c,o){o.querySelectorAll(".finder-ctx").forEach(d=>d.remove());const t=document.createElement("div");t.className="finder-ctx",t.style.left=a+"px",t.style.top=s+"px";for(const d of c){if(d==="separator"){const x=document.createElement("div");x.className="finder-ctx-sep",t.appendChild(x);continue}const m=document.createElement("div");m.className="finder-ctx-item",m.textContent=d.label,m.onclick=x=>{x.stopPropagation(),l(),d.action()},t.appendChild(m)}o.appendChild(t),requestAnimationFrame(()=>{const d=t.getBoundingClientRect();d.right>window.innerWidth&&(t.style.left=window.innerWidth-d.width-8+"px"),d.bottom>window.innerHeight&&(t.style.top=window.innerHeight-d.height-8+"px")});const l=()=>t.remove(),u=d=>{t.contains(d.target)||(l(),document.removeEventListener("click",u,!0))};return setTimeout(()=>document.addEventListener("click",u,!0),0),l}function H(a){return a<1024?a+" B":a<1024*1024?(a/1024).toFixed(1)+" KB":(a/(1024*1024)).toFixed(1)+" MB"}const I={name:"finder",description:"Visual file manager",async exec(a){const s=a.fs;let c=a.args[0]?s.resolvePath(a.args[0],a.cwd):a.cwd;const o=new Set,t=_({mode:"terminal",title:"Finder",width:"36em",height:"26em",onClose:()=>{}}),l=t.contentDiv;l.style.cssText="flex:1;display:flex;flex-direction:column;overflow:hidden";const u=document.createElement("div");u.className="finder-root",u.style.cssText="display:flex;flex-direction:column;height:100%",l.appendChild(u),U(u);const d=document.createElement("div");d.className="finder-toolbar";const m=document.createElement("div");m.className="finder-breadcrumb";const x=document.createElement("button");x.textContent="+ Folder",x.onclick=()=>z();const k=document.createElement("button");k.textContent="Upload",k.onclick=()=>D(),d.appendChild(m),d.appendChild(x),d.appendChild(k),u.appendChild(d);const y=document.createElement("div");y.className="finder-grid",u.appendChild(y);let C=[];async function w(e){try{C=(await j(s,e)).sort((n,i)=>n.type==="dir"&&i.type!=="dir"?-1:n.type!=="dir"&&i.type==="dir"?1:n.name.localeCompare(i.name)),c=e,o.clear(),T(),t.setTitle("Finder — "+c)}catch(r){a.stderr+=`finder: ${r.message}
`}}function T(){O(m,c,w),q(y,C,c,{onSelect:(e,r)=>{if(!e)o.clear();else if(r.metaKey||r.ctrlKey)o.has(e)?o.delete(e):o.add(e);else if(r.shiftKey&&o.size>0){const n=C.map(v=>v.name),i=[...o].pop(),p=n.indexOf(i),g=n.indexOf(e),[f,b]=p<g?[p,g]:[g,p];for(let v=f;v<=b;v++)o.add(n[v])}else o.clear(),o.add(e);E()},onOpen:e=>{if(e.type==="dir"){const r=c==="/"?"/"+e.name:c+"/"+e.name;w(r)}else{const r=c==="/"?"/"+e.name:c+"/"+e.name,n=window.__kuber?.shell,i=window.__kuber?.terminal;n&&i&&(i.term.writeln(""),n.execute(`vi "${r}"`,p=>i.term.write(p),p=>i.term.write(`\x1B[31m${p}\x1B[0m`)).then(()=>i.showPrompt?.()))}},onContextMenu:(e,r)=>{e?(o.has(e.name)||(o.clear(),o.add(e.name),E()),P(r.clientX,r.clientY,e)):$(r.clientX,r.clientY)},onDrop:e=>F(e),onMoveToDir:async(e,r)=>{const n=h(c,e),i=h(h(c,r),e);try{await s.rename(n,i),await w(c)}catch(p){console.error("Move failed:",p)}}}),E()}function E(){y.querySelectorAll(".finder-item").forEach(e=>{const r=e.getAttribute("data-name")||"";e.classList.toggle("selected",o.has(r))})}function h(e,r){return e==="/"?"/"+r:e+"/"+r}function P(e,r,n){const i=[],p=h(c,n.name);i.push({label:"Open",action:()=>{if(n.type==="dir")w(p);else{const g=window.__kuber?.shell,f=window.__kuber?.terminal;g&&f&&(f.term.writeln(""),g.execute(`vi "${p}"`,b=>f.term.write(b),b=>f.term.write(`\x1B[31m${b}\x1B[0m`)).then(()=>f.showPrompt?.()))}}}),i.push("separator"),i.push({label:"Rename",action:()=>R(n.name)}),n.type==="file"&&i.push({label:`Download (${H(n.size)})`,action:()=>M(p,n.name)}),i.push("separator"),o.size>1&&(i.push({label:`Zip ${o.size} items`,action:()=>A()}),i.push("separator")),i.push({label:"Delete",action:()=>N()}),B(e,r,i,u)}function $(e,r){B(e,r,[{label:"New Folder",action:()=>z()},{label:"Upload",action:()=>D()}],u)}async function z(){const e=prompt("Folder name:");if(e)try{await s.mkdir(h(c,e),{recursive:!0}),await w(c)}catch(r){alert("Failed: "+r.message)}}function D(){const e=document.createElement("input");e.type="file",e.multiple=!0,e.onchange=()=>{e.files?.length&&F(e.files)},e.click()}async function F(e){for(const r of Array.from(e)){const n=new Uint8Array(await r.arrayBuffer());await s.writeFile(h(c,r.name),n)}await w(c)}async function M(e,r){try{const n=await s.readFile(e),i=n instanceof Uint8Array?n:new TextEncoder().encode(n),p=new Blob([new Uint8Array(i)]),g=URL.createObjectURL(p),f=document.createElement("a");f.href=g,f.download=r,f.click(),URL.revokeObjectURL(g)}catch(n){console.error("Download failed:",n)}}async function N(){const e=[...o];if(!e.length)return;const r=e.length===1?`Delete "${e[0]}"?`:`Delete ${e.length} items?`;if(confirm(r)){for(const n of e){const i=h(c,n);try{(await s.lstat(i)).isDirectory()?await S(i):await s.unlink(i)}catch{}}await w(c)}}async function S(e){const r=await s.readdir(e);for(const n of r){const i=h(e,n);(await s.lstat(i)).isDirectory()?await S(i):await s.unlink(i)}await s.rmdir(e)}function R(e){const r=y.querySelector(`[data-name="${CSS.escape(e)}"]`);if(!r)return;const n=r.querySelector(".finder-item-name");if(!n)return;n.contentEditable="true",n.focus();const i=document.createRange();i.selectNodeContents(n);const p=window.getSelection();p?.removeAllRanges(),p?.addRange(i);const g=async()=>{n.contentEditable="false";const f=n.textContent?.trim();if(!f||f===e){n.textContent=e;return}try{await s.rename(h(c,e),h(c,f)),await w(c)}catch(b){n.textContent=e,alert("Rename failed: "+b.message)}};n.onblur=g,n.onkeydown=f=>{f.key==="Enter"&&(f.preventDefault(),n.blur()),f.key==="Escape"&&(n.textContent=e,n.blur())}}async function A(){const e=[...o];if(e.length<2)return;const r=prompt("Zip file name:","archive.zip");if(!r)return;const n=window.__kuber?.shell,i=window.__kuber?.terminal;if(!n||!i)return;const p=e.map(g=>`"${h(c,g)}"`).join(" ");i.term.writeln(""),n.execute(`zip "${h(c,r)}" ${p}`,g=>i.term.write(g),g=>i.term.write(`\x1B[31m${g}\x1B[0m`)).then(()=>{i.showPrompt?.(),w(c)})}return await w(c),0}};export{I as finderCmd};
