import{g as E}from"./system-BnDP_PAB.js";import"./index-B8VsgLZG.js";function W(e){const a=e.cols,c=e.rows,t=e.buffer.active,o=8,n=16,r=8,i=a*o+r*2,s=c*n+r*2,l=document.createElement("canvas");l.width=i,l.height=s;const d=l.getContext("2d");d.fillStyle="#1a1a2e",d.fillRect(0,0,i,s),d.font="14px monospace",d.textBaseline="top";const u=e.options.theme||{},f=u.foreground||"#e0e0e0";for(let p=0;p<c;p++){const m=t.getLine(p+t.viewportY);if(m)for(let g=0;g<a;g++){const S=m.getCell(g);if(!S)continue;const b=S.getChars();!b||b===" "||(d.fillStyle=_(S,u,f),d.fillText(b,r+g*o,r+p*n))}}return l}function _(e,a,c){const t=e.getFgColorMode(),o=e.getFgColor();if(t===0)return c;if(t===16777216&&o>=0&&o<16)return a[["black","red","green","yellow","blue","magenta","cyan","white","brightBlack","brightRed","brightGreen","brightYellow","brightBlue","brightMagenta","brightCyan","brightWhite"][o]]||c;if(t===33554432){if(o<16)return a[["black","red","green","yellow","blue","magenta","cyan","white","brightBlack","brightRed","brightGreen","brightYellow","brightBlue","brightMagenta","brightCyan","brightWhite"][o]]||c;if(o<232){const r=o-16,i=Math.floor(r/36)*51,s=Math.floor(r%36/6)*51,l=r%6*51;return`rgb(${i},${s},${l})`}const n=(o-232)*10+8;return`rgb(${n},${n},${n})`}return t===50331648?`#${(o>>16&255).toString(16).padStart(2,"0")}${(o>>8&255).toString(16).padStart(2,"0")}${(o&255).toString(16).padStart(2,"0")}`:c}function D(e,a,c){const t=e.getContext("2d"),o=e.width,n=e.height,r=56;t.fillStyle="rgba(26, 26, 46, 0.85)",t.fillRect(0,n-r,o,r),t.strokeStyle="#3d3d5c",t.lineWidth=1,t.beginPath(),t.moveTo(0,n-r),t.lineTo(o,n-r),t.stroke(),t.font="12px monospace",t.fillStyle="#8888cc",t.fillText(c,12,n-r+14),t.fillStyle="#666",t.fillText(`${a.files} files  ${a.sizeMB} MB`,12,n-r+30),t.fillStyle="#51cf66",t.fillText(`Drag this GIF to https://${c}`,12,n-r+44)}function F(e,a){const t=e.getContext("2d").getImageData(0,0,e.width,e.height),{width:o,height:n,data:r}=t,i=new Map,s=[];for(let u=0;u<r.length;u+=4){const f=r[u]<<16|r[u+1]<<8|r[u+2];!i.has(f)&&s.length/3<256&&(i.set(f,s.length/3),s.push(r[u],r[u+1],r[u+2]))}for(i.size<r.length/4;s.length<768;)s.push(0);const l=new Uint8Array(o*n);for(let u=0;u<o*n;u++){const f=u*4,p=r[f]<<16|r[f+1]<<8|r[f+2];let m=i.get(p);m===void 0&&(m=U(r[f],r[f+1],r[f+2],s)),l[u]=m}const d=O(l,8);return j(o,n,s,d,a)}function U(e,a,c,t){let o=0,n=1/0;const r=Math.min(t.length/3,256);for(let i=0;i<r;i++){const s=e-t[i*3],l=a-t[i*3+1],d=c-t[i*3+2],u=s*s+l*l+d*d;u<n&&(n=u,o=i)}return o}function O(e,a){const c=1<<a,t=c+1;let o=t+1,n=a+1;const r=[];let i=0,s=0;function l(p,m){for(i|=p<<s,s+=m;s>=8;)r.push(i&255),i>>=8,s-=8}let d=new Map;function u(){d.clear();for(let p=0;p<c;p++)d.set(String(p),p);o=t+1,n=a+1}if(u(),l(c,n),e.length===0)return l(t,n),s>0&&r.push(i&255),new Uint8Array(r);let f=String(e[0]);for(let p=1;p<e.length;p++){const m=f+","+e[p];d.has(m)?f=m:(l(d.get(f),n),o<4096?(d.set(m,o++),o>1<<n&&n<12&&n++):(l(c,n),u()),f=String(e[p]))}return l(d.get(f),n),l(t,n),s>0&&r.push(i&255),new Uint8Array(r)}function j(e,a,c,t,o){const n=[];n.push(new TextEncoder().encode("GIF89a"));const r=new Uint8Array(7);if(r[0]=e&255,r[1]=e>>8&255,r[2]=a&255,r[3]=a>>8&255,r[4]=247,r[5]=0,r[6]=0,n.push(r),n.push(new Uint8Array(c)),o&&o.length>0){n.push(new Uint8Array([33,255,11])),n.push(new TextEncoder().encode("KUBER1.0")),n.push(new Uint8Array([79,83,0]));const f=new Uint8Array(4);new DataView(f.buffer).setUint32(0,o.length,!0);const p=new Uint8Array(4+o.length);p.set(f,0),p.set(o,4);let m=0;for(;m<p.length;){const g=Math.min(255,p.length-m);n.push(new Uint8Array([g])),n.push(p.slice(m,m+g)),m+=g}n.push(new Uint8Array([0]))}const i=new Uint8Array(10);i[0]=44,i[5]=e&255,i[6]=e>>8&255,i[7]=a&255,i[8]=a>>8&255,i[9]=0,n.push(i),n.push(new Uint8Array([8]));let s=0;for(;s<t.length;){const f=Math.min(255,t.length-s);n.push(new Uint8Array([f])),n.push(t.slice(s,s+f)),s+=f}n.push(new Uint8Array([0])),n.push(new Uint8Array([59]));const l=n.reduce((f,p)=>f+p.length,0),d=new Uint8Array(l);let u=0;for(const f of n)d.set(f,u),u+=f.length;return d}const w="0.1.0";function x(e){let a="";for(let c=0;c<e.length;c++)a+=String.fromCharCode(e[c]);return btoa(a)}async function k(e){const a=new CompressionStream("gzip"),c=a.writable.getWriter();c.write(e),c.close();const t=[],o=a.readable.getReader();for(;;){const{done:s,value:l}=await o.read();if(s)break;t.push(l)}const n=t.reduce((s,l)=>s+l.length,0),r=new Uint8Array(n);let i=0;for(const s of t)r.set(s,i),i+=s.length;return r}function T(e){const a=[],c=[{name:"OpenAI",pattern:/^sk-[a-zA-Z0-9-_]{20,}$/},{name:"Anthropic",pattern:/^sk-ant-[a-zA-Z0-9-_]{20,}$/},{name:"Google",pattern:/^AIza[a-zA-Z0-9-_]{30,}$/},{name:"GitHub",pattern:/^gh[ps]_[a-zA-Z0-9]{36,}$/},{name:"Stripe",pattern:/^sk_(test|live)_[a-zA-Z0-9]{20,}$/},{name:"AWS",pattern:/^AKIA[A-Z0-9]{16}$/}];for(const[t,o]of Object.entries(e)){const n=t.toLowerCase();if(n.includes("key")||n.includes("token")||n.includes("secret")){for(const{name:r,pattern:i}of c)if(i.test(o)){a.push(r);break}if(o.length>20&&/^[a-zA-Z0-9-_]+$/.test(o)&&!a.includes(t)){const r=t.replace(/^kuber_/,"").replace(/_/g," ");a.some(i=>r.toLowerCase().includes(i.toLowerCase()))||a.push(r)}}}return[...new Set(a)]}function N(e,a,c,t){const o=s=>s.replace(/\\/g,"\\\\").replace(/`/g,"\\`").replace(/\$/g,"\\$"),n=o(a),r=o(c);return`${`// kuber seed v${t.version} | ${t.files} files, ${t.dirs} dirs | ${t.sizeMB} MB`}
(function(){
  if(document.getElementById('kuber-seed')){console.log('Kuber already seeded');return}
  var host=document.createElement('div');host.id='kuber-seed';
  var root=host.attachShadow?host.attachShadow({mode:'open'}):host;
  var w=document.createElement('div');
  var S=w.style;S.position='fixed';S.bottom='20px';S.right='20px';S.width='32em';S.height='22em';
  S.zIndex='2147483647';S.borderRadius='8px';S.overflow='hidden';
  S.boxShadow='rgb(206,170,227) 0px 5px 11px -3px';S.opacity='0.88';S.backdropFilter='blur(8px)';
  S.fontFamily='-apple-system,BlinkMacSystemFont,sans-serif';S.display='flex';S.flexDirection='column';
  var tb=document.createElement('div');
  var T=tb.style;T.background='#1a1a2e';T.height='32px';T.display='flex';T.alignItems='center';
  T.padding='0 10px';T.cursor='grab';T.userSelect='none';T.flexShrink='0';
  var dots=document.createElement('div');dots.style.display='flex';dots.style.gap='6px';
  function mkDot(col,icon){
    var d=document.createElement('div');d.style.cssText='width:14px;height:14px;border-radius:50%;background:'+col+';cursor:pointer;position:relative;margin:auto 0';
    var ic=document.createElement('span');ic.textContent=icon;ic.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:9px;line-height:1;color:#333;opacity:0;pointer-events:none;transition:opacity 0.12s';
    d.appendChild(ic);d.onmouseenter=function(){ic.style.opacity='0.8'};d.onmouseleave=function(){ic.style.opacity='0'};return d;
  }
  var close=mkDot('#ff5f57','\\u00b7');
  close.onclick=function(){host.remove()};
  var mini=mkDot('#febc2e','\\u2013');
  var minimized=false;
  mini.onclick=function(){
    minimized=!minimized;
    iframe.style.display=minimized?'none':'block';
    rh.style.display=minimized?'none':'block';
    w.style.height=minimized?'32px':savedH+'px';
    if(!minimized)setTimeout(focusKuber,0);
  };
  dots.appendChild(close);dots.appendChild(mini);
  var title=document.createElement('span');title.textContent='kuber';
  var ts=title.style;ts.color='#8888cc';ts.fontSize='13px';ts.fontWeight='600';ts.marginLeft='10px';ts.flex='1';
  /* Font size controls - hidden until hover */
  var fontSize=14;
  var zoomWrap=document.createElement('div');zoomWrap.style.cssText='display:flex;gap:4px;opacity:0;transition:opacity 0.15s';
  var zoomOut=document.createElement('div');zoomOut.textContent='\\u2212';
  zoomOut.style.cssText='width:14px;height:14px;border-radius:50%;background:#555;color:#fff;font-size:12px;line-height:14px;text-align:center;cursor:pointer';
  var zoomIn=document.createElement('div');zoomIn.textContent='+';
  zoomIn.style.cssText='width:14px;height:14px;border-radius:50%;background:#555;color:#fff;font-size:12px;line-height:14px;text-align:center;cursor:pointer';
  zoomOut.onclick=function(e){e.stopPropagation();fontSize=Math.max(8,fontSize-1);iframe.contentWindow.postMessage({type:'kuber-fontsize',size:fontSize},'*')};
  zoomIn.onclick=function(e){e.stopPropagation();fontSize=Math.min(24,fontSize+1);iframe.contentWindow.postMessage({type:'kuber-fontsize',size:fontSize},'*')};
  zoomWrap.appendChild(zoomOut);zoomWrap.appendChild(zoomIn);
  tb.onmouseenter=function(){zoomWrap.style.opacity='1'};
  tb.onmouseleave=function(){zoomWrap.style.opacity='0'};
  tb.appendChild(dots);tb.appendChild(title);tb.appendChild(zoomWrap);
  var iframe=document.createElement('iframe');iframe.src='${e}';
  var is=iframe.style;is.border='none';is.width='100%';is.flex='1';is.display='block';is.pointerEvents='auto';is.background='#0a0a1a';
  iframe.tabIndex=0;iframe.title='Kuber';
  iframe.allow='clipboard-read; clipboard-write';
  var rh=document.createElement('div');var rs=rh.style;
  rs.position='absolute';rs.bottom='0';rs.right='0';rs.width='16px';rs.height='16px';
  rs.cursor='nwse-resize';rs.background='linear-gradient(135deg,transparent 50%,#555 50%)';
  w.appendChild(tb);w.appendChild(iframe);w.appendChild(rh);
  root.appendChild(w);document.body.appendChild(host);
  function focusKuber(){
    iframe.style.pointerEvents='auto';
    try{iframe.focus()}catch(ex){}
    try{iframe.contentWindow&&iframe.contentWindow.focus&&iframe.contentWindow.focus()}catch(ex){}
    try{iframe.contentWindow&&iframe.contentWindow.postMessage({type:'kuber-focus-terminal'},'*')}catch(ex){}
  }
  var dx=0,dy=0,sx=0,sy=0,dragging=false;
  tb.onmousedown=function(e){dragging=true;sx=e.clientX;sy=e.clientY;
    var r=w.getBoundingClientRect();dx=r.left;dy=r.top;
    tb.style.cursor='grabbing';iframe.style.pointerEvents='none';e.preventDefault()};
  document.addEventListener('mousemove',function(e){
    if(dragging){w.style.left=(dx+e.clientX-sx)+'px';w.style.top=(dy+e.clientY-sy)+'px';
      w.style.right='auto';w.style.bottom='auto'}
    if(resizing){var rr=w.getBoundingClientRect();
      var nw=Math.max(300,e.clientX-rr.left);var nh=Math.max(200,e.clientY-rr.top);
      w.style.width=nw+'px';w.style.height=nh+'px';savedH=nh}});
  document.addEventListener('mouseup',function(){dragging=false;resizing=false;tb.style.cursor='grab';iframe.style.pointerEvents='auto'});
  var resizing=false,savedH=w.offsetHeight||352;
  rh.onmousedown=function(e){resizing=true;iframe.style.pointerEvents='none';e.preventDefault();e.stopPropagation()};
  /* Click on wrapper focuses iframe and terminal for keyboard input */
  iframe.onmousedown=function(){focusKuber()};
  iframe.ontouchstart=function(){focusKuber()};
  w.addEventListener('mousedown',function(e){if(e.target===iframe||iframe.contains(e.target)){focusKuber()}});
  /* NDJSON seed data - parsed incrementally */
  var SEED_FS=\`${n}\`;
  var SEED_STORAGE=\`${r}\`;
  function buildContext(){
    return {
      mode:'seed',
      injected:true,
      hcOuterAvailable:true,
      sameOriginParentAccess:false,
      hostUrl:location.href,
      hostOrigin:location.origin,
      hostTitle:document.title||'',
      createdAt:new Date().toISOString()
    };
  }
  var seeded=false,seedReady=false;
  function maybeSeed(){
    if(seeded||!seedReady||!iframe.contentWindow)return;
    seeded=true;
    iframe.contentWindow.postMessage({type:'kuber-seed-v2',ndjson:SEED_FS,storage:SEED_STORAGE,context:buildContext()},'*');
  }
  window.addEventListener('message',function(e){
    if(e.source===iframe.contentWindow&&e.data&&e.data.type==='kuber-seed-ready'){
      seedReady=true;
      maybeSeed();
    }
  });
  iframe.onload=function(){
    setTimeout(focusKuber,0);
    maybeSeed();
  };
  /* HC bridge: lets the Kuber iframe run HC commands against the host DOM */
  (function(){
    var cur=document.body,lastR=[],lastG=null;
    function _t(el,lim){var t=(el.textContent||'').replace(/\\s+/g,' ').trim();return lim&&t.length>lim?t.slice(0,lim)+'…':t}
    function _d(el){var d=0;while(el&&el!==document.body&&el!==document.documentElement){d++;el=el.parentElement}return d}
    function exec(cmd){
      cmd=cmd.trim();var m;
      if(cmd.includes(';')&&!cmd.startsWith(';'))return cmd.split(';').map(function(c){return c.trim()}).filter(Boolean).map(exec).join('\\n---\\n');
      if(cmd==='s')return 'p:outer c:'+lastR.length+' d:'+_d(cur)+' @'+(cur.tagName||'doc').toLowerCase();
      if(cmd==='t')return _t(cur);
      if((m=cmd.match(/^t(\\d+)$/)))return _t(cur,parseInt(m[1]));
      if(cmd.startsWith('q1 ')){try{var el=document.querySelector(cmd.slice(3).trim());if(!el)return '∅';cur=el;lastR=[el];return _t(el).slice(0,200)}catch(e){return '✗ '+e.message}}
      if(cmd.startsWith('q ')){try{var els=Array.from(document.querySelectorAll(cmd.slice(2).trim()));lastR=els;if(!els.length)return '∅';return els.slice(0,10).map(function(el,i){return '['+i+']'+_t(el).slice(0,60)}).join('\\n')}catch(e){return '✗ '+e.message}}
      if((m=cmd.match(/^n(\\d+)$/))){var idx=parseInt(m[1]);if(idx>=lastR.length)return '✗ out of range';cur=lastR[idx];return '✓ ['+idx+'] '+_t(cur).slice(0,100)}
      if(cmd==='up'){if(cur.parentElement)cur=cur.parentElement;return '✓ @'+(cur.tagName||'').toLowerCase()}
      if((m=cmd.match(/^up(\\d+)$/))){for(var i=0;i<parseInt(m[1]);i++)if(cur.parentElement)cur=cur.parentElement;return '✓ @'+(cur.tagName||'').toLowerCase()}
      if(cmd==='ch'){var ch=Array.from(cur.children);if(!ch.length)return '∅ no children';return ch.slice(0,15).map(function(c,i){var tag=c.tagName.toLowerCase();var cls=c.className?'.'+String(c.className).split(' ')[0]:'';return '['+i+']<'+tag+cls+'>'+_t(c).slice(0,30)}).join('\\n')}
      if(cmd.startsWith('g ')){var lines=(cur.textContent||'').split('\\n');var re=new RegExp(cmd.slice(2).trim(),'gi');var matches=[];lines.forEach(function(line,i){if(re.test(line)){var clean=line.replace(/\\s+/g,' ').trim();if(clean)matches.push('L'+(i+1)+': '+clean.slice(0,60))}});return matches.length?matches.slice(0,10).join('\\n'):'∅ no matches'}
      if(cmd==='look'){var inter=cur.querySelectorAll('a,button,input,select,textarea,[onclick],[href],.btn,[role=button]');var items=[];inter.forEach(function(el,idx){var text=(el.textContent||el.value||el.placeholder||el.getAttribute('title')||el.getAttribute('aria-label')||'').replace(/\\s+/g,' ').trim().slice(0,20);if(text||el.tagName.toLowerCase()==='input')items.push({text:text||'['+(el.type||'input')+']',el:el,idx:idx})});lastG=items;if(!items.length)return '∅ no interactive elements';var out=items.length+' elements\\n';items.slice(0,20).forEach(function(item,i){var tag=item.el.tagName.toLowerCase();var href=item.el.getAttribute('href');out+='@'+i+' <'+tag+'> "'+item.text+'"'+(href?' →'+href.slice(0,25):'')+' \\n'});return out.trim()}
      if((m=cmd.match(/^@(\\d+)$/))){if(!lastG||parseInt(m[1])>=lastG.length)return '✗ call look first or index out of range';var it=lastG[parseInt(m[1])];try{it.el.click()}catch(e){}return '✓ clicked "'+it.text+'"'}
      if(cmd==='a'){if(!cur.attributes)return '∅';var attrs=[];for(var j=0;j<cur.attributes.length;j++){var at=cur.attributes[j];attrs.push(at.name+'='+at.value.slice(0,30))}return attrs.length?attrs.join(' '):'∅ no attrs'}
      if(cmd==='h')return cur.outerHTML;
      if((m=cmd.match(/^h(\\d+)$/))){var html=cur.outerHTML;var lim=parseInt(m[1]);return html.length>lim?html.slice(0,lim)+'…[truncated]':html}
      return '✗ unknown: '+cmd;
    }
    window.addEventListener('message',function(e){
      if(e.data&&e.data.type==='kuber-hc'){
        var result;try{result=exec(e.data.cmd)}catch(err){result='✗ '+err.message}
        e.source.postMessage({type:'kuber-hc-result',id:e.data.id,result:result},'*');
      }
    });
  })();
})();`}function $(){if(typeof window>"u")return null;const a=window.location.hostname.match(/^([^.]+)\.kuber\.computer$/);return a?a[1]:null}function H(e){if(e)return`https://${e}.kuber.studio/`;const a=$();return a?`https://${a}.kuber.studio/`:"https://kuber.studio/"}async function B(){const e=window.location?.href||document.baseURI||"https://kuber.studio/",a=(()=>{try{return new URL(e,"https://kuber.studio/").origin}catch{return"https://kuber.studio"}})();let c=null;try{const s=await fetch(e,{cache:"no-store"});if(!s.ok)throw new Error(`HTTP ${s.status}`);const l=await s.text();typeof DOMParser<"u"&&(c=new DOMParser().parseFromString(l,"text/html"))}catch(s){console.warn(`Failed to fetch canonical HTML: ${e}`,s)}(!c||!c.documentElement)&&(c=document.cloneNode(!0)),c.getElementById("kuber-seed")?.remove();const t=c.getElementById("ks-hosts");t&&(t.innerHTML="");let o=c.head;o||(o=c.createElement("head"),c.documentElement.insertBefore(o,c.body||null));let n=o.querySelector("base");n||(n=c.createElement("base"),o.insertBefore(n,o.firstChild)),n.setAttribute("href",`${a}/`);const r=c.querySelectorAll("script[src]");for(const s of r){const l=s.getAttribute("src");if(l)try{const d=new URL(l,e).href,f=await(await fetch(d)).text(),p=c.createElement("script"),m=s.getAttribute("type");m&&p.setAttribute("type",m),p.textContent=f,s.parentNode?.replaceChild(p,s)}catch(d){console.warn(`Failed to inline script: ${l}`,d)}}const i=c.querySelectorAll('link[rel="stylesheet"]');for(const s of i){const l=s.getAttribute("href");if(l)try{const d=new URL(l,e).href,f=await(await fetch(d)).text(),p=c.createElement("style");p.textContent=f,s.parentNode?.replaceChild(p,s)}catch(d){console.warn(`Failed to inline stylesheet: ${l}`,d)}}return`<!DOCTYPE html>
`+c.documentElement.outerHTML}function G(e,a,c,t){return`${`// kuber blob seed v${t.version} | ${t.files} files | ${(t.compressedSize/1024).toFixed(0)}KB compressed`}
(async function(){
  if(document.getElementById('kuber-seed')){console.log('Kuber already seeded');return}
  async function _dc(b){var a=atob(b),u=new Uint8Array(a.length),i=0;for(;i<a.length;)u[i]=a.charCodeAt(i++);var s=new DecompressionStream('gzip'),w=s.writable.getWriter();w.write(u);w.close();var r=s.readable.getReader(),c=[],v;while(!(v=await r.read()).done)c.push(v.value);var t=0,x;for(x of c)t+=x.length;var o=new Uint8Array(t),p=0;for(x of c){o.set(x,p);p+=x.length}return new TextDecoder().decode(o)}
  var html=await _dc('${e}');
  var blob=new Blob([html],{type:'text/html'});
  var blobUrl=URL.createObjectURL(blob);
  var _fsP=_dc('${a}');
  var _lsP=_dc('${c}');
  var host=document.createElement('div');host.id='kuber-seed';
  var root=host.attachShadow?host.attachShadow({mode:'open'}):host;
  var w=document.createElement('div');
  var S=w.style;S.position='fixed';S.bottom='20px';S.right='20px';S.width='32em';S.height='22em';
  S.zIndex='2147483647';S.borderRadius='8px';S.overflow='hidden';
  S.boxShadow='rgb(206,170,227) 0px 5px 11px -3px';S.opacity='0.88';S.backdropFilter='blur(8px)';
  S.fontFamily='-apple-system,BlinkMacSystemFont,sans-serif';S.display='flex';S.flexDirection='column';
  var tb=document.createElement('div');
  var T=tb.style;T.background='#1a1a2e';T.height='32px';T.display='flex';T.alignItems='center';
  T.padding='0 10px';T.cursor='grab';T.userSelect='none';T.flexShrink='0';
  var dots=document.createElement('div');dots.style.display='flex';dots.style.gap='6px';
  function mkDot(col,icon){
    var d=document.createElement('div');d.style.cssText='width:14px;height:14px;border-radius:50%;background:'+col+';cursor:pointer;position:relative;margin:auto 0';
    var ic=document.createElement('span');ic.textContent=icon;ic.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:9px;line-height:1;color:#333;opacity:0;pointer-events:none;transition:opacity 0.12s';
    d.appendChild(ic);d.onmouseenter=function(){ic.style.opacity='0.8'};d.onmouseleave=function(){ic.style.opacity='0'};return d;
  }
  var close=mkDot('#ff5f57','\\u00b7');
  close.onclick=function(){URL.revokeObjectURL(blobUrl);host.remove()};
  var mini=mkDot('#febc2e','\\u2013');
  var minimized=false;
  mini.onclick=function(){
    minimized=!minimized;
    iframe.style.display=minimized?'none':'block';
    rh.style.display=minimized?'none':'block';
    w.style.height=minimized?'32px':savedH+'px';
    if(!minimized)setTimeout(focusKuber,0);
  };
  dots.appendChild(close);dots.appendChild(mini);
  var title=document.createElement('span');title.textContent='kuber';
  var ts=title.style;ts.color='#8888cc';ts.fontSize='13px';ts.fontWeight='600';ts.marginLeft='10px';ts.flex='1';
  var fontSize=14;
  var zoomWrap=document.createElement('div');zoomWrap.style.cssText='display:flex;gap:4px;opacity:0;transition:opacity 0.15s';
  var zoomOut=document.createElement('div');zoomOut.textContent='\\u2212';
  zoomOut.style.cssText='width:14px;height:14px;border-radius:50%;background:#555;color:#fff;font-size:12px;line-height:14px;text-align:center;cursor:pointer';
  var zoomIn=document.createElement('div');zoomIn.textContent='+';
  zoomIn.style.cssText='width:14px;height:14px;border-radius:50%;background:#555;color:#fff;font-size:12px;line-height:14px;text-align:center;cursor:pointer';
  zoomOut.onclick=function(e){e.stopPropagation();fontSize=Math.max(8,fontSize-1);iframe.contentWindow.postMessage({type:'kuber-fontsize',size:fontSize},'*')};
  zoomIn.onclick=function(e){e.stopPropagation();fontSize=Math.min(24,fontSize+1);iframe.contentWindow.postMessage({type:'kuber-fontsize',size:fontSize},'*')};
  zoomWrap.appendChild(zoomOut);zoomWrap.appendChild(zoomIn);
  tb.onmouseenter=function(){zoomWrap.style.opacity='1'};
  tb.onmouseleave=function(){zoomWrap.style.opacity='0'};
  tb.appendChild(dots);tb.appendChild(title);tb.appendChild(zoomWrap);
  var iframe=document.createElement('iframe');iframe.src=blobUrl;
  var is=iframe.style;is.border='none';is.width='100%';is.flex='1';is.display='block';is.pointerEvents='auto';is.background='#0a0a1a';
  iframe.tabIndex=0;iframe.title='Kuber';
  iframe.allow='clipboard-read; clipboard-write';
  var rh=document.createElement('div');var rs=rh.style;
  rs.position='absolute';rs.bottom='0';rs.right='0';rs.width='16px';rs.height='16px';
  rs.cursor='nwse-resize';rs.background='linear-gradient(135deg,transparent 50%,#555 50%)';
  w.appendChild(tb);w.appendChild(iframe);w.appendChild(rh);
  root.appendChild(w);document.body.appendChild(host);
  function focusKuber(){
    iframe.style.pointerEvents='auto';
    try{iframe.focus()}catch(ex){}
    try{iframe.contentWindow&&iframe.contentWindow.focus&&iframe.contentWindow.focus()}catch(ex){}
    try{iframe.contentWindow&&iframe.contentWindow.postMessage({type:'kuber-focus-terminal'},'*')}catch(ex){}
  }
  var dx=0,dy=0,sx=0,sy=0,dragging=false;
  tb.onmousedown=function(e){dragging=true;sx=e.clientX;sy=e.clientY;
    var r=w.getBoundingClientRect();dx=r.left;dy=r.top;
    tb.style.cursor='grabbing';iframe.style.pointerEvents='none';e.preventDefault()};
  document.addEventListener('mousemove',function(e){
    if(dragging){w.style.left=(dx+e.clientX-sx)+'px';w.style.top=(dy+e.clientY-sy)+'px';
      w.style.right='auto';w.style.bottom='auto'}
    if(resizing){var rr=w.getBoundingClientRect();
      var nw=Math.max(300,e.clientX-rr.left);var nh=Math.max(200,e.clientY-rr.top);
      w.style.width=nw+'px';w.style.height=nh+'px';savedH=nh}});
  document.addEventListener('mouseup',function(){dragging=false;resizing=false;tb.style.cursor='grab';iframe.style.pointerEvents='auto'});
  var resizing=false,savedH=w.offsetHeight||352;
  rh.onmousedown=function(e){resizing=true;iframe.style.pointerEvents='none';e.preventDefault();e.stopPropagation()};
  iframe.onmousedown=function(){focusKuber()};
  iframe.ontouchstart=function(){focusKuber()};
  w.addEventListener('mousedown',function(e){if(e.target===iframe||iframe.contains(e.target)){focusKuber()}});
  function buildContext(){
    return {
      mode:'seed-blob',
      injected:true,
      hcOuterAvailable:true,
      sameOriginParentAccess:true,
      hostUrl:location.href,
      hostOrigin:location.origin,
      hostTitle:document.title||'',
      createdAt:new Date().toISOString()
    };
  }
  var seeded=false,seedReady=false;
  async function maybeSeed(){
    if(seeded||!seedReady||!iframe.contentWindow)return;
    seeded=true;
    iframe.contentWindow.postMessage({type:'kuber-seed-v2',ndjson:await _fsP,storage:await _lsP,context:buildContext()},'*');
  }
  window.addEventListener('message',function(e){
    if(e.source===iframe.contentWindow&&e.data&&e.data.type==='kuber-seed-ready'){
      seedReady=true;
      maybeSeed();
    }
  });
  iframe.onload=function(){
    setTimeout(focusKuber,0);
    maybeSeed();
  };
  (function(){
    var cur=document.body,lastR=[],lastG=null;
    function _t(el,lim){var t=(el.textContent||'').replace(/\\s+/g,' ').trim();return lim&&t.length>lim?t.slice(0,lim)+'\\u2026':t}
    function _d(el){var d=0;while(el&&el!==document.body&&el!==document.documentElement){d++;el=el.parentElement}return d}
    function exec(cmd){
      cmd=cmd.trim();var m;
      if(cmd.includes(';')&&!cmd.startsWith(';'))return cmd.split(';').map(function(c){return c.trim()}).filter(Boolean).map(exec).join('\\n---\\n');
      if(cmd==='s')return 'p:outer c:'+lastR.length+' d:'+_d(cur)+' @'+(cur.tagName||'doc').toLowerCase();
      if(cmd==='t')return _t(cur);
      if((m=cmd.match(/^t(\\d+)$/)))return _t(cur,parseInt(m[1]));
      if(cmd.startsWith('q1 ')){try{var el=document.querySelector(cmd.slice(3).trim());if(!el)return '\\u2205';cur=el;lastR=[el];return _t(el).slice(0,200)}catch(e){return '\\u2717 '+e.message}}
      if(cmd.startsWith('q ')){try{var els=Array.from(document.querySelectorAll(cmd.slice(2).trim()));lastR=els;if(!els.length)return '\\u2205';return els.slice(0,10).map(function(el,i){return '['+i+']'+_t(el).slice(0,60)}).join('\\n')}catch(e){return '\\u2717 '+e.message}}
      if((m=cmd.match(/^n(\\d+)$/))){var idx=parseInt(m[1]);if(idx>=lastR.length)return '\\u2717 out of range';cur=lastR[idx];return '\\u2713 ['+idx+'] '+_t(cur).slice(0,100)}
      if(cmd==='up'){if(cur.parentElement)cur=cur.parentElement;return '\\u2713 @'+(cur.tagName||'').toLowerCase()}
      if((m=cmd.match(/^up(\\d+)$/))){for(var i=0;i<parseInt(m[1]);i++)if(cur.parentElement)cur=cur.parentElement;return '\\u2713 @'+(cur.tagName||'').toLowerCase()}
      if(cmd==='ch'){var ch=Array.from(cur.children);if(!ch.length)return '\\u2205 no children';return ch.slice(0,15).map(function(c,i){var tag=c.tagName.toLowerCase();var cls=c.className?'.'+String(c.className).split(' ')[0]:'';return '['+i+']<'+tag+cls+'>'+_t(c).slice(0,30)}).join('\\n')}
      if(cmd.startsWith('g ')){var lines=(cur.textContent||'').split('\\n');var re=new RegExp(cmd.slice(2).trim(),'gi');var matches=[];lines.forEach(function(line,i){if(re.test(line)){var clean=line.replace(/\\s+/g,' ').trim();if(clean)matches.push('L'+(i+1)+': '+clean.slice(0,60))}});return matches.length?matches.slice(0,10).join('\\n'):'\\u2205 no matches'}
      if(cmd==='look'){var inter=cur.querySelectorAll('a,button,input,select,textarea,[onclick],[href],.btn,[role=button]');var items=[];inter.forEach(function(el,idx){var text=(el.textContent||el.value||el.placeholder||el.getAttribute('title')||el.getAttribute('aria-label')||'').replace(/\\s+/g,' ').trim().slice(0,20);if(text||el.tagName.toLowerCase()==='input')items.push({text:text||'['+(el.type||'input')+']',el:el,idx:idx})});lastG=items;if(!items.length)return '\\u2205 no interactive elements';var out=items.length+' elements\\n';items.slice(0,20).forEach(function(item,i){var tag=item.el.tagName.toLowerCase();var href=item.el.getAttribute('href');out+='@'+i+' <'+tag+'> "'+item.text+'"'+(href?' \\u2192'+href.slice(0,25):'')+' \\n'});return out.trim()}
      if((m=cmd.match(/^@(\\d+)$/))){if(!lastG||parseInt(m[1])>=lastG.length)return '\\u2717 call look first or index out of range';var it=lastG[parseInt(m[1])];try{it.el.click()}catch(e){}return '\\u2713 clicked "'+it.text+'"'}
      if(cmd==='a'){if(!cur.attributes)return '\\u2205';var attrs=[];for(var j=0;j<cur.attributes.length;j++){var at=cur.attributes[j];attrs.push(at.name+'='+at.value.slice(0,30))}return attrs.length?attrs.join(' '):'\\u2205 no attrs'}
      if(cmd==='h')return cur.outerHTML;
      if((m=cmd.match(/^h(\\d+)$/))){var html2=cur.outerHTML;var lim=parseInt(m[1]);return html2.length>lim?html2.slice(0,lim)+'\\u2026[truncated]':html2}
      return '\\u2717 unknown: '+cmd;
    }
    window.addEventListener('message',function(e){
      if(e.data&&e.data.type==='kuber-hc'){
        var result;try{result=exec(e.data.cmd)}catch(err){result='\\u2717 '+err.message}
        e.source.postMessage({type:'kuber-hc-result',id:e.data.id,result:result},'*');
      }
    });
  })();
})();`}const ee={name:"seed",description:"Export Kuber state (seed [blob|gif|html|share] [subdomain])",async exec(e){if(e.args[0]==="gif")return P(e);if(e.args[0]==="html")return X(e);if(e.args[0]==="load")return Y(e,e.args[1]);if(e.args[0]==="share")return Z(e);const a=e.args[0]==="blob",c=a?e.args[1]:e.args[0],t=H(c);try{let o="",n=0,r=0;if(a){e.stdout=`Inlining document resources...
`;const h=await B();n=h.length,e.stdout+=`  HTML size: ${(n/1024).toFixed(0)} KB
`,e.stdout+=`Compressing...
`;const v=new TextEncoder().encode(h),z=await k(v);r=z.length,o=x(z),e.stdout+=`  Compressed: ${(r/1024).toFixed(0)} KB (${((1-r/n)*100).toFixed(0)}% reduction)
`}const i=await e.fs.exportAll();let s=0,l=0,d=0;const u=[];for(const h of i){h.type==="file"?(s++,d+=h.size||0):h.type==="dir"&&l++;const v={path:h.path,type:h.type,content:h.content?x(h.content):null,mode:h.mode,mtime:h.mtime,ctime:h.ctime,size:h.size,symlinkTarget:h.symlinkTarget};u.push(JSON.stringify(v))}const f=u.join(`
`),p={};for(let h=0;h<localStorage.length;h++){const v=localStorage.key(h);p[v]=localStorage.getItem(v)}const m=JSON.stringify(p),g=T(p),S={version:w,files:s,dirs:l,totalBytes:d,sizeKB:Math.round(d/1024),sizeMB:(d/(1024*1024)).toFixed(2),detectedKeys:g};let b;if(a){e.stdout+=`Compressing filesystem data...
`;const h=await k(new TextEncoder().encode(f)),v=x(h),z=await k(new TextEncoder().encode(m)),R=x(z);e.stdout+=`  FS compressed: ${(h.length/1024).toFixed(0)} KB (was ${(f.length/1024).toFixed(0)} KB)
`,b=G(o,v,R,{...S,htmlSize:n,compressedSize:r})}else b=N(t,f,m,S);const C=b.length/1024,I=C.toFixed(0),K=(b.length/(1024*1024)).toFixed(2);await navigator.clipboard.writeText(b);let y=`
`;if(y+=`  Kuber ${a?"Blob ":""}Seed v${w}
`,y+=`  ${"─".repeat(30)}
`,a?(y+=`  Mode:        self-contained blob (CSP-safe)
`,y+=`  HTML size:   ${(n/1024).toFixed(0)} KB
`,y+=`  Compressed:  ${(r/1024).toFixed(0)} KB
`):y+=`  Target:      ${t}
`,y+=`  Files:       ${s}
`,y+=`  Directories: ${l}
`,y+=`  Data size:   ${S.sizeMB} MB
`,y+=`  Seed size:   ${K} MB (${I} KB)
`,g.length>0){y+=`
  API keys detected:
`;for(const h of g)y+=`    - ${h}
`}return C>1e4&&(y+=`
  Warning: Large seed may crash low-memory devices.
`,y+=`  Consider: rm -rf node_modules && seed
`),y+=`
  Copied. Open DevTools (F12 or Cmd+Opt+J) → Console → Paste.

`,e.stdout=y,0}catch(o){return e.stderr=`seed: ${o.message}
`,1}}};async function A(e){const a=await e.fs.exportAll();let c=0,t=0,o=0;const n=[];for(const u of a)u.type==="file"?(c++,o+=u.size||0):u.type==="dir"&&t++,n.push(JSON.stringify({path:u.path,type:u.type,content:u.content?x(u.content):null,mode:u.mode,mtime:u.mtime,ctime:u.ctime,size:u.size,symlinkTarget:u.symlinkTarget}));const r=n.join(`
`),i={};for(let u=0;u<localStorage.length;u++){const f=localStorage.key(u);i[f]=localStorage.getItem(f)}const s=JSON.stringify(i),l=T(i),d={version:w,files:c,dirs:t,totalBytes:o,sizeKB:Math.round(o/1024),sizeMB:(o/(1024*1024)).toFixed(2),detectedKeys:l};return{ndjson:r,storageJson:s,stats:d}}function L(e,a,c){const t=new Blob([e],{type:a}),o=URL.createObjectURL(t),n=document.createElement("a");n.href=o,n.download=c,document.body.appendChild(n),n.click(),document.body.removeChild(n),URL.revokeObjectURL(o)}async function P(e){try{e.stdout=`Capturing terminal...
`;const{ndjson:a,storageJson:c,stats:t}=await A(e),o=typeof window<"u"?window.location.hostname:"kuber.studio",n=JSON.stringify({version:w,hostname:o,timestamp:Date.now(),files:t.files,dirs:t.dirs,totalBytes:t.totalBytes,ndjson:a,storage:c}),r=await k(new TextEncoder().encode(n)),i=window.__kuber?.terminal?.term;if(!i)return e.stderr=`seed gif: terminal not available
`,1;const s=W(i);D(s,{files:t.files,sizeMB:t.sizeMB},o),e.stdout+=`Encoding GIF...
`;const l=F(s,r);typeof window<"u"&&window.__kuber&&(window.__kuber.lastSeedGif=l);const d=$(),u=new Date().toISOString().slice(0,10),f=`${d||"kuber"}-${u}.gif`;L(l,"image/gif",f),J(l,f);const p=l.length-r.length;let m=`
`;if(m+=`  Kuber GIF Seed v${w}
`,m+=`  ${"─".repeat(30)}
`,m+=`  Files:       ${t.files}
`,m+=`  Directories: ${t.dirs}
`,m+=`  Data size:   ${t.sizeMB} MB
`,m+=`  GIF size:    ${(l.length/1024).toFixed(0)} KB (seed: ${(r.length/1024).toFixed(0)} KB + image: ${(p/1024).toFixed(0)} KB)
`,t.detectedKeys.length>0){m+=`
  API keys detected:
`;for(const g of t.detectedKeys)m+=`    - ${g}
`;m+=`
  Warning: This GIF contains your API keys.
`}return m+=`
  Downloaded: ${f}
`,m+=`  To restore: drag this GIF onto any kuber.studio tab.

`,e.stdout=m,0}catch(a){return e.stderr=`seed gif: ${a.message}
`,1}}function J(e,a){if(typeof document>"u")return;const c=document.getElementById("ks-hosts");if(!c)return;const t=document.getElementById("seed-gif-thumb");t&&t.remove();const o=new Blob([e],{type:"image/gif"}),n=URL.createObjectURL(o),r=document.createElement("div");r.id="seed-gif-thumb",r.draggable=!0,r.style.cssText=["position:absolute","bottom:16px","right:16px","z-index:1000","background:#1a1a2e","border:2px solid #51cf66","border-radius:8px","padding:6px","cursor:grab","box-shadow:0 4px 12px rgba(0,0,0,0.5)","display:flex","flex-direction:column","align-items:center","gap:4px"].join(";");const i=document.createElement("img");i.src=n,i.style.cssText="width:120px;height:auto;border-radius:4px;pointer-events:none";const s=document.createElement("span");s.textContent="⬆ Drag to another Kuber tab",s.style.cssText="font-size:10px;color:#51cf66;font-family:system-ui;font-weight:600";const l=document.createElement("button");l.textContent="×",l.style.cssText=["position:absolute","top:2px","right:6px","background:none","border:none","color:#666","font-size:14px","cursor:pointer","line-height:1","padding:0"].join(";"),l.onclick=()=>{r.remove(),URL.revokeObjectURL(n)},r.appendChild(l),r.appendChild(i),r.appendChild(s),r.addEventListener("dragstart",d=>{const u=new File([e],a,{type:"image/gif"});d.dataTransfer.items.add(u),d.dataTransfer.effectAllowed="copy"}),c.appendChild(r),setTimeout(()=>{r.parentNode&&(r.remove(),URL.revokeObjectURL(n))},6e4)}const M=[/^\/home\/user\/\.claude\.json/,/^\/home\/user\/\.claude(\/|$)/,/^\/home\/user\/\.codex(\/|$)/,/^\/home\/user\/\.config(\/|$)/,/^\/home\/user\/\.cache(\/|$)/,/^\/home\/user\/\.npm(\/|$)/,/^\/home\/user\/\.bash_history$/,/^\/home\/user\/\.git-credentials$/,/^\/home\/user\/\.npmrc$/,/^\/home\/user\/\.netrc$/,/^\/home\/user\/\.kuber(\/|$)/];async function q(e){const a=await e.fs.exportAll();let c=0,t=0,o=0;const n=[];for(const i of a)i.path!=="/home/user"&&!i.path.startsWith("/home/user/")||M.some(s=>s.test(i.path))||/(^|\/)node_modules(\/|$)/.test(i.path)||(i.type==="file"?(c++,o+=i.size||0):i.type==="dir"&&t++,n.push(JSON.stringify({path:i.path,type:i.type,content:i.content?x(i.content):null,mode:i.mode,mtime:i.mtime,ctime:i.ctime,size:i.size,symlinkTarget:i.symlinkTarget})));const r={version:w,files:c,dirs:t,totalBytes:o,sizeKB:Math.round(o/1024),sizeMB:(o/(1024*1024)).toFixed(2),detectedKeys:[]};return{ndjson:n.join(`
`),storageJson:"{}",stats:r}}async function Y(e,a){if(!/^[a-z0-9]{4,16}$/.test(a||""))return e.stderr=`usage: seed load <id>
`,1;const c=await fetch(`${E()}/api/seed/${a}`).catch(()=>null);if(!c||!c.ok)return e.stderr=`seed load: no shared workspace '${a}' (links expire 60 days after their last visit)
`,1;const t=new DecompressionStream("gzip"),o=await new Response(new Blob([await c.arrayBuffer()]).stream().pipeThrough(t)).text(),n=JSON.parse(o),r=[];for(const i of String(n.ndjson||"").split(`
`)){if(!i.trim())continue;const s=JSON.parse(i);s.path!=="/home/user"&&!String(s.path).startsWith("/home/user/")||M.some(l=>l.test(s.path))||r.push({...s,content:s.content?Uint8Array.from(atob(s.content),l=>l.charCodeAt(0)):null})}return await e.fs.importAll(r),e.stdout=`Loaded shared workspace ${a}: ${r.filter(i=>i.type==="file").length} files into ~
`,0}async function Z(e){try{e.stdout=`Packing your workspace (~, without logins, keys or history)...
`;const{ndjson:a,storageJson:c,stats:t}=await q(e),o=JSON.stringify({version:w,hostname:typeof window<"u"?window.location.hostname:"kuber.studio",timestamp:Date.now(),files:t.files,dirs:t.dirs,totalBytes:t.totalBytes,ndjson:a,storage:c});e.stdout+=`Compressing...
`;const n=await k(new TextEncoder().encode(o));e.stdout+=`  Compressed: ${(n.length/1024).toFixed(0)} KB
`,e.stdout+=`Uploading...
`;const r=E(),i=await fetch(`${r}/api/seed`,{method:"POST",body:n,headers:{"Content-Type":"application/octet-stream"}});if(!i.ok){const u=await i.json().catch(()=>({error:i.statusText}));return e.stderr=`seed share: ${u.error}
`,1}const{id:s}=await i.json(),l=`${location.origin}/#/seed/${s}`;try{await navigator.clipboard.writeText(l)}catch{}let d=`
`;if(d+=`  Kuber Shared Seed v${w}
`,d+=`  ${"─".repeat(30)}
`,d+=`  Files:       ${t.files}
`,d+=`  Directories: ${t.dirs}
`,d+=`  Data size:   ${t.sizeMB} MB
`,d+=`  Compressed:  ${(n.length/1024).toFixed(0)} KB
`,d+=`  ID:          ${s}
`,d+=`  URL:         ${l}
`,t.detectedKeys.length>0){d+=`
  API keys detected:
`;for(const u of t.detectedKeys)d+=`    - ${u}
`;d+=`
  Warning: This shared seed contains your API keys!
`}return d+=`
  Link copied. Anyone who opens it gets these files in their own ~ (no logins or keys are included).
`,d+=`  Link expires after 60 days of no visits.

`,e.stdout=d,0}catch(a){return e.stderr=`seed share: ${a.message}
`,1}}async function X(e){try{e.stdout=`Inlining document resources...
`;const a=await B();e.stdout+=`  HTML size: ${(a.length/1024).toFixed(0)} KB
`,e.stdout+=`Serializing filesystem...
`;const{ndjson:c,storageJson:t,stats:o}=await A(e);e.stdout+=`Compressing state...
`;const n=await k(new TextEncoder().encode(c)),r=x(n),i=await k(new TextEncoder().encode(t)),s=x(i);e.stdout+=`  FS compressed: ${(n.length/1024).toFixed(0)} KB (was ${(c.length/1024).toFixed(0)} KB)
`;const l=`<script>
(async function(){
  async function _dc(b){
    var a=atob(b),u=new Uint8Array(a.length);
    for(var i=0;i<a.length;i++)u[i]=a.charCodeAt(i);
    var s=new DecompressionStream('gzip'),w=s.writable.getWriter();
    w.write(u);w.close();
    var r=s.readable.getReader(),c=[],v;
    while(!(v=await r.read()).done)c.push(v.value);
    var t=0;for(var x of c)t+=x.length;
    var o=new Uint8Array(t),p=0;for(var x of c){o.set(x,p);p+=x.length}
    return new TextDecoder().decode(o);
  }
  var attempts=0;
  var timer=setInterval(async function(){
    if(window.__kuber||attempts++>50){
      clearInterval(timer);
      if(window.__kuber){
        window.postMessage({
          type:'kuber-seed-v2',
          ndjson:await _dc('${r}'),
          storage:await _dc('${s}')
        },'*');
      }
    }
  },100);
})();
<\/script>`,d=a.replace("</body>",l+`
</body>`),u=$(),f=new Date().toISOString().slice(0,10),p=`${u||"kuber"}-${f}.html`;L(d,"text/html",p);let m=`
`;if(m+=`  Kuber HTML Seed v${w}
`,m+=`  ${"─".repeat(30)}
`,m+=`  Files:       ${o.files}
`,m+=`  Directories: ${o.dirs}
`,m+=`  Data size:   ${o.sizeMB} MB
`,m+=`  HTML size:   ${(d.length/1024).toFixed(0)} KB
`,o.detectedKeys.length>0){m+=`
  API keys detected:
`;for(const g of o.detectedKeys)m+=`    - ${g}
`}return m+=`
  Downloaded: ${p}
`,m+=`  Open in any browser to boot with your filesystem.

`,e.stdout=m,0}catch(a){return e.stderr=`seed html: ${a.message}
`,1}}export{ee as seedCmd};
