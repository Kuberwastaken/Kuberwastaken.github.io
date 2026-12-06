const s="/home/user/github-player-report.md";async function u(r,n){const l=n.filter(e=>e.runOk),c=n.filter(e=>!e.runOk),i=n.reduce((e,o)=>e+o.durationMs,0);let t=`# GitHub Player Test Report

`;t+=`**Date:** ${new Date().toISOString().slice(0,10)}
`,t+=`**Total:** ${n.length} repos | `,t+=`**Passed:** ${l.length} | `,t+=`**Failed:** ${c.length} | `,t+=`**Time:** ${(i/1e3).toFixed(1)}s

`,t+=`## Results

`,t+=`| Repo | Expected | Actual | Clone | Install | Build | Run | Time |
`,t+=`|------|----------|--------|-------|---------|-------|-----|------|
`;for(const e of n){const o=d=>d?"✅":"❌";t+=`| ${e.repo} | ${e.expectedKind} | ${e.actualKind} | ${o(e.cloneOk)} | ${o(e.installOk)} | ${o(e.buildOk)} | ${o(e.runOk)} | ${(e.durationMs/1e3).toFixed(1)}s |
`}if(c.length>0){t+=`
## Failures

`;for(const e of c){t+=`### ${e.repo}
`,t+=`- Expected: ${e.expectedKind}, Actual: ${e.actualKind}
`;for(const o of e.errors)t+=`- ${o}
`;t+=`
`}}const a=n.filter(e=>e.expectedKind===e.actualKind).length;t+=`## Detection Accuracy

`,t+=`${a}/${n.length} repos detected correctly (${Math.round(100*a/n.length)}%)
`;try{await r.writeFile(s,new TextEncoder().encode(t))}catch{}return t}function $(r,n){return{repo:r,expectedKind:n,actualKind:"unknown",cloneOk:!1,installOk:!1,buildOk:!1,runOk:!1,errors:[],durationMs:0}}export{$ as emptyResult,u as generateReport};
