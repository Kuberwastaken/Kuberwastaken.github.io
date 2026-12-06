import{M as y,L as m}from"./system-Dmx0tn2M.js";import"./index-xEmCS0oz.js";function h(r,t,s){const i=`
<script>
(function() {
  var templateId = ${JSON.stringify(t)};
  var checkpoints = ${JSON.stringify(s)};

  // Load saved progress (stored in parent's localStorage via postMessage)
  var progressKey = 'kuber-template-progress-' + templateId;
  var completed = {};

  // Expose to guide page
  window.__bridge = {
    templateId: templateId,
    checkpoints: checkpoints,
    completed: completed,
    saveProgress: function() {
      parent.postMessage({
        type: 'kuber-guide-save-progress',
        key: progressKey,
        value: JSON.stringify(completed)
      }, '*');
    },
    // Send a check request to the parent
    checkFile: function(path, contains) {
      parent.postMessage({
        type: 'kuber-guide-check',
        checkType: contains ? 'file-contains' : 'file-exists',
        path: path,
        pattern: contains || null,
        requestId: Math.random().toString(36).slice(2)
      }, '*');
    },
    // Ask parent to run a command in the terminal
    execInTerminal: function(command) {
      parent.postMessage({
        type: 'kuber-guide-exec',
        command: command
      }, '*');
    },
    // Report progress
    reportProgress: function(step, total) {
      parent.postMessage({
        type: 'kuber-guide-progress',
        templateId: templateId,
        step: step,
        total: total
      }, '*');
    },
    // Mark a checkpoint as complete
    completeCheckpoint: function(id) {
      completed[id] = true;
      this.saveProgress();
      this.reportProgress(
        Object.keys(completed).length,
        checkpoints.length
      );
    }
  };

  // Listen for results from parent
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'kuber-guide-result') {
      var evt = new CustomEvent('kuber-check-result', { detail: e.data });
      window.dispatchEvent(evt);
    }
    if (e.data && e.data.type === 'kuber-guide-fs-change') {
      var evt2 = new CustomEvent('kuber-fs-change', { detail: e.data });
      window.dispatchEvent(evt2);
    }
    if (e.data && e.data.type === 'kuber-guide-loaded-progress') {
      try {
        var saved = JSON.parse(e.data.value || '{}');
        for (var k in saved) { completed[k] = saved[k]; }
        window.dispatchEvent(new CustomEvent('kuber-progress-loaded', { detail: completed }));
      } catch(e) {}
    }
  });

  // Request saved progress from parent
  parent.postMessage({ type: 'kuber-guide-load-progress', key: progressKey }, '*');
})();
<\/script>`;return r.includes("</body>")?r.replace("</body>",i+`
</body>`):r+i}async function S(r,t){const s=r.fs;await s.mkdir(t.workDir,{recursive:!0});for(const e of t.setup)await r.execute(e,()=>{},()=>{});const i=`/tmp/.guides/${t.id}`;await s.mkdir(i,{recursive:!0});const f=h(t.guideHtml,t.id,t.checkpoints);await s.writeFile(`${i}/index.html`,f),await r.execute(`serve ${i} ${t.guidePort}`,()=>{},()=>{});const{pid:g}=y(r,`cd ${t.workDir}`,t.name,t.guidePort),l=async e=>{if(!e.data||typeof e.data.type!="string")return;const d=document.querySelector("[data-server-window]");if(!d)return;const c=d.querySelector(`iframe[data-virtual-port="${t.guidePort}"]`);if(e.data.type==="kuber-guide-check"){const{checkType:a,path:o,pattern:p,requestId:u}=e.data;let n=!1;try{a==="file-exists"?n=await s.exists(o):a==="file-contains"?n=(await s.readFile(o,"utf8")).includes(p):a==="command-succeeds"&&(n=await r.execute(e.data.command,()=>{},()=>{})===0)}catch{n=!1}c?.contentWindow?.postMessage({type:"kuber-guide-result",passed:n,requestId:u,checkType:a,path:o},"*")}if(e.data.type==="kuber-guide-exec"){const a=m.get(g);if(a?.windowTerminal){const o=a.windowTerminal,p=e.data.command;for(const u of p)o.term.paste(u),await new Promise(n=>setTimeout(n,30));o.term.paste("\r")}}if(e.data.type==="kuber-guide-save-progress")try{localStorage.setItem(e.data.key,e.data.value)}catch{}if(e.data.type==="kuber-guide-load-progress"){const a=localStorage.getItem(e.data.key)||"{}";c?.contentWindow?.postMessage({type:"kuber-guide-loaded-progress",value:a},"*")}e.data.type};window.addEventListener("message",l);const k=s.onChange((e,d,c)=>{const a=document.querySelectorAll(`iframe[data-virtual-port="${t.guidePort}"]`);for(const o of a)o.contentWindow?.postMessage({type:"kuber-guide-fs-change",event:e,path:d,newPath:c},"*")}),v=setInterval(()=>{const e=m.get(g);(!e||e.status!=="running")&&(window.removeEventListener("message",l),k(),clearInterval(v))},2e3)}export{S as runLivingTemplate};
