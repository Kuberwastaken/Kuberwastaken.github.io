import{q as D,t as K,G as R,u as z,g as X,v as Y}from"./system-CI7_8OH1.js";import{evaluateJq as Q}from"./jq-Dx6Rn_rH.js";import"./index-B6WslaIS.js";function L(e,i){return Q(e,i).split(`
`).map(n=>{if(!n.startsWith('"'))return n;try{const t=JSON.parse(n);return typeof t=="string"?t:n}catch{return n}}).join(`
`)}async function Z(e,i){const n=["X","method","f","F","H","repo","R","jq","q","template"],{flags:t,positional:a}=E(e.args.slice(1),n),c=a[0];if(!c)return e.stderr=`usage: gh api <path> [-X METHOD] [-f key=value] [--jq EXPR] [--paginate] [--dry-run]
`,1;const u=t.X||t.method;let o=(u||"GET").toUpperCase(),r;const s=e.args.slice(1);for(let g=0;g<s.length;g++)if((s[g]==="-f"||s[g]==="-F")&&s[g+1]){const b=s[++g],w=b.indexOf("=");if(w>0){r||(r={});const y=b.slice(0,w),v=b.slice(w+1);if(s[g-1]==="-F")if(v.startsWith("@")){const _=v.slice(1);if(_==="-")r[y]=e.stdin;else try{const P=await e.fs.readFile(e.fs.resolvePath(_,e.cwd),"utf8");r[y]=typeof P=="string"?P:new TextDecoder().decode(P)}catch{return e.stderr=`open ${_}: no such file or directory
`,1}}else try{r[y]=JSON.parse(v)}catch{r[y]=v}else r[y]=v}}r&&!u&&(o="POST");const l={};for(let g=0;g<s.length;g++)if(s[g]==="-H"&&s[g+1]){const b=s[++g],w=b.indexOf(":");w>0&&(l[b.slice(0,w).trim()]=b.slice(w+1).trim())}let d=c;if(d.includes("{owner}")||d.includes("{repo}")){const g=H(t)||await S(e);g&&(d=d.replace("{owner}",g.owner).replace("{repo}",g.repo))}if((d==="graphql"||d==="/graphql")&&(o="POST"),o==="GET"&&r){const g=d.includes("?")?"&":"?",b=Object.entries(r).map(([w,y])=>`${encodeURIComponent(w)}=${encodeURIComponent(String(y))}`).join("&");d+=g+b,r=void 0}if(T(t)&&o!=="GET"){if(e.stdout=`[dry-run] Would ${o} /${d.replace(/^\//,"")}
`,r)for(const[g,b]of Object.entries(r))e.stdout+=`  ${g}: ${JSON.stringify(b)}
`;return 0}i||(e.stderr=`warning: no token set, request may fail for private resources
`);const f=t.jq??t.q;if(t.paginate==="true"){const g=d.includes("?")?"&":"?";d.includes("per_page=")||(d+=g+"per_page=100");let b=[],w=d;for(;w;){const{status:v,data:_,headers:P}=await p(i,o,w,r,l);if(v>=400)return e.stderr=`error: API returned ${v}
`,e.stdout=JSON.stringify(_,null,2)+`
`,1;Array.isArray(_)?b=b.concat(_):b.push(_),w=null;const G=P.get("link")||P.get("Link");if(G){const C=G.match(/<([^>]+)>;\s*rel="next"/);C&&(w=C[1])}}const y=b;return f?e.stdout=L(y,f):e.stdout=JSON.stringify(y,null,2)+`
`,0}const{status:m,data:h}=await p(i,o,d,r,l);return m>=400&&(e.stderr=`error: API returned ${m}
`),f?e.stdout=L(h,f):e.stdout=JSON.stringify(h,null,2)+`
`,m>=400?1:0}const x="list, create, view, close, reopen, comment, edit, delete, lock, label",ee=["state","L","limit","label","title","body","repo","R","assignee","search","milestone","json","t","b","m","p","add-label","remove-label","add","remove","project"];async function te(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh issue <command> [flags]

Commands:
  list     List issues [--state open|closed|all] [--assignee] [--search] [--milestone] [--json fields] [--label]
  create   Create an issue --title "..." [--body "..."] [--label] [--dry-run]
  view     View an issue [--json fields]
  close    Close an issue
  reopen   Reopen an issue
  comment  Add a comment --body "..."
  edit     Edit an issue [--title] [--body] [--add-label]
  delete   Delete an issue (admin only)
  lock     Lock an issue
  label    Manage labels --add/--remove
`,0;const{flags:t,positional:a}=E(e.args.slice(2),ee);if(!i&&!T(t))return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const u=`/repos/${c.owner}/${c.repo}`;switch(n){case"list":{const o=t.state||"open",r=parseInt(t.L||t.limit||"30",10),s=t.json;if(t.search){const m=encodeURIComponent(`${t.search} repo:${c.owner}/${c.repo} is:issue`),{status:h,data:g}=await p(i,"GET",`/search/issues?q=${m}&per_page=${r}`);if(h!==200)return e.stderr=`error: API returned ${h}: ${g?.message||""}
`,1;const b=(g.items||[]).filter(w=>!w.pull_request);return b.length===0?(e.stdout=`No issues match your search
`,0):s?O(e,b,s):I(e,b)}let l=`${u}/issues?state=${o}&per_page=${r}`;t.label&&(l+=`&labels=${encodeURIComponent(t.label)}`),t.assignee&&(l+=`&assignee=${encodeURIComponent(t.assignee)}`),t.milestone&&(l+=`&milestone=${encodeURIComponent(t.milestone)}`);const{status:d,data:f}=await p(i,"GET",l);if(d!==200)return e.stderr=`error: API returned ${d}: ${f?.message||""}
`,1;const $=f.filter(m=>!m.pull_request);return $.length===0?(e.stdout=`No issues match your search
`,0):s?O(e,$,s):I(e,$)}case"create":{const o=t.title||t.t,r=t.body||t.b||"";if(!o)return e.stderr=`error: --title is required
`,1;const s={title:o,body:r};t.label&&(s.labels=t.label.split(",")),t.assignee&&(s.assignees=t.assignee.split(",").map(m=>m.trim()));const l=t.milestone||t.m;l&&(s.milestone=parseInt(l,10));const d=t.project||t.p;if(d&&(s.project=d),T(t))return e.stdout=`[dry-run] Would POST ${u}/issues
`,e.stdout+=`  title: ${JSON.stringify(o)}
`,r&&(e.stdout+=`  body: ${JSON.stringify(r)}
`),s.labels&&(e.stdout+=`  labels: ${s.labels.join(", ")}
`),s.assignees&&(e.stdout+=`  assignees: ${s.assignees.join(", ")}
`),s.milestone&&(e.stdout+=`  milestone: ${s.milestone}
`),s.project&&(e.stdout+=`  project: ${s.project}
`),0;const{status:f,data:$}=await p(i,"POST",`${u}/issues`,s);if(f===201)e.stdout=`Created issue #${$.number}: ${$.title}
${$.html_url}
`;else return e.stderr=`error: failed to create issue (HTTP ${f}): ${$?.message||""}
`,1;break}case"view":{const o=a[0];if(!o)return e.stderr=`usage: gh issue view <number> [--json fields]
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/issues/${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;if(t.json)return O(e,s,t.json);e.stdout=`#${s.number} ${s.title}
`,e.stdout+=`State: ${s.state.toUpperCase()}  |  Author: ${s.user?.login}
`;const l=(s.labels||[]).map(d=>d.name).join(", ");l&&(e.stdout+=`Labels: ${l}
`),e.stdout+=`Created: ${A(s.created_at)}`,s.closed_at&&(e.stdout+=`  |  Closed: ${A(s.closed_at)}`),e.stdout+=`
`,s.body&&(e.stdout+=`
${s.body}
`),e.stdout+=`
${s.html_url}
`;break}case"close":{const o=a[0];if(!o)return e.stderr=`usage: gh issue close <number>
`,1;if(T(t))return e.stdout=`[dry-run] Would close issue #${o}
`,0;const{status:r,data:s}=await p(i,"PATCH",`${u}/issues/${o}`,{state:"closed"});if(r===200)e.stdout=`Closed issue #${o}
`;else return e.stderr=`error: failed to close issue (HTTP ${r}): ${s?.message||""}
`,1;break}case"reopen":{const o=a[0];if(!o)return e.stderr=`usage: gh issue reopen <number>
`,1;const{status:r,data:s}=await p(i,"PATCH",`${u}/issues/${o}`,{state:"open"});if(r===200)e.stdout=`Reopened issue #${o}
`;else return e.stderr=`error: failed to reopen issue (HTTP ${r}): ${s?.message||""}
`,1;break}case"comment":{const o=a[0],r=t.body||t.b;if(!o||!r)return e.stderr=`usage: gh issue comment <number> --body "..."
`,1;if(T(t))return e.stdout=`[dry-run] Would comment on issue #${o}
  body: ${JSON.stringify(r)}
`,0;const{status:s,data:l}=await p(i,"POST",`${u}/issues/${o}/comments`,{body:r});if(s===201)e.stdout=`Added comment to issue #${o}
${l.html_url}
`;else return e.stderr=`error: failed to comment (HTTP ${s}): ${l?.message||""}
`,1;break}case"edit":{const o=a[0];if(!o)return e.stderr=`usage: gh issue edit <number> [--title "..."] [--body "..."] [--add-label label]
`,1;const r={};if((t.title||t.t)&&(r.title=t.title||t.t),(t.body||t.b)&&(r.body=t.body||t.b),t["add-label"]&&(r.labels=t["add-label"].split(",")),Object.keys(r).length===0)return e.stderr=`error: specify --title, --body, or --add-label
`,1;if(T(t)){e.stdout=`[dry-run] Would edit issue #${o}
`;for(const[d,f]of Object.entries(r))e.stdout+=`  ${d}: ${JSON.stringify(f)}
`;return 0}const{status:s,data:l}=await p(i,"PATCH",`${u}/issues/${o}`,r);if(s===200)e.stdout=`Updated issue #${o}
`;else return e.stderr=`error: failed to edit issue (HTTP ${s}): ${l?.message||""}
`,1;break}case"delete":{const o=a[0];if(!o)return e.stderr=`usage: gh issue delete <number> (admin only)
`,1;if(T(t))return e.stdout=`[dry-run] Would delete issue #${o}
`,0;const{status:r,data:s}=await p(i,"DELETE",`${u}/issues/${o}`);if(r===204||r===200)e.stdout=`Deleted issue #${o}
`;else return e.stderr=`error: failed to delete issue (HTTP ${r}): ${s?.message||""}
`,1;break}case"lock":{const o=a[0];if(!o)return e.stderr=`usage: gh issue lock <number>
`,1;const{status:r,data:s}=await p(i,"PUT",`${u}/issues/${o}/lock`,{});if(r===204||r===200)e.stdout=`Locked issue #${o}
`;else return e.stderr=`error: failed to lock issue (HTTP ${r}): ${s?.message||""}
`,1;break}case"label":{const o=a[0];if(!o)return e.stderr=`usage: gh issue label <number> --add label1,label2 | --remove label
`,1;const r=t.add,s=t.remove;if(r){const l=r.split(",").map($=>$.trim()),{status:d,data:f}=await p(i,"POST",`${u}/issues/${o}/labels`,{labels:l});if(d===200)e.stdout=`Added labels to issue #${o}: ${l.join(", ")}
`;else return e.stderr=`error: failed to add labels (HTTP ${d}): ${f?.message||""}
`,1}else if(s){const{status:l,data:d}=await p(i,"DELETE",`${u}/issues/${o}/labels/${encodeURIComponent(s)}`);if(l===200||l===204)e.stdout=`Removed label '${s}' from issue #${o}
`;else return e.stderr=`error: failed to remove label (HTTP ${l}): ${d?.message||""}
`,1}else return e.stderr=`usage: gh issue label <number> --add label1,label2 | --remove label
`,1;break}default:return e.stderr=`gh issue: '${n}' is not a valid subcommand. Valid: ${x}
`,1}return 0}function I(e,i){for(const n of i){const t=`#${n.number}`.padEnd(6),a=n.title.slice(0,50).padEnd(50),c=(n.labels||[]).map(r=>r.name).join(","),u=n.state.toUpperCase().padEnd(8),o=A(n.created_at);e.stdout+=`${t}  ${a}  ${c.padEnd(20)}  ${u}  ${o}
`}return 0}function O(e,i,n){const t=n.split(",").map(a=>a.trim());if(Array.isArray(i)){const a=i.map(c=>j(c,t));e.stdout=JSON.stringify(a,null,2)+`
`}else e.stdout=JSON.stringify(j(i,t),null,2)+`
`;return 0}function j(e,i){const n={};for(const t of i)t in e&&(n[t]=e[t]);return n}const re="list, create, view, merge, close, reopen, comment, diff, checks, review, edit, ready",se=["state","L","limit","title","body","base","head","repo","R","json","t","b","add-label","remove-label","label","reviewer","assignee"];async function oe(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh pr <command> [flags]

Commands:
  list     List pull requests [--state open|closed|all] [--json fields]
  create   Create a pull request --title "..." [--body] [--base] [--head] [--dry-run]
  view     View a pull request [--json fields]
  merge    Merge a pull request [--merge|--squash|--rebase] [--dry-run]
  close    Close a pull request
  reopen   Reopen a pull request
  comment  Add a comment --body "..."
  diff     Show pull request diff
  checks   Show CI check status
  review   Submit a review [--approve|--comment|--request-changes] [--body]
  edit     Edit a pull request [--title] [--body] [--base]
  ready    Mark as ready for review
`,0;const{flags:t,positional:a}=E(e.args.slice(2),se);if(!i&&!T(t))return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo or run from a git repo with a GitHub remote.
`,1;const u=`/repos/${c.owner}/${c.repo}`;switch(n){case"list":{const o=t.state||"open",r=parseInt(t.L||t.limit||"30",10),{status:s,data:l}=await p(i,"GET",`${u}/pulls?state=${o}&per_page=${r}`);if(s!==200)return e.stderr=`error: API returned ${s}: ${l?.message||""}
`,1;if(!l||l.length===0)return e.stdout=`No pull requests match your search
`,0;if(t.json)return k(e,l,t.json);for(const d of l){const f=`#${d.number}`.padEnd(6),$=d.title.slice(0,50).padEnd(50),m=`${d.head?.ref||"?"} -> ${d.base?.ref||"?"}`,h=d.state.toUpperCase().padEnd(8),g=A(d.created_at);e.stdout+=`${f}  ${$}  ${m.padEnd(30)}  ${h}  ${g}
`}return 0}case"create":{const o=t.title||t.t,r=t.body||t.b||"",s=t.base||"main";let l=t.head||"";const d=t.draft==="true";if(!o)return e.stderr=`error: --title is required
`,1;if(!l)try{const h=e.fs.toIsomorphicGitFS();l=await D.currentBranch({fs:h,dir:e.cwd})||""}catch{}if(!l)return e.stderr=`error: could not detect current branch. Use --head <branch>
`,1;if(T(t))return e.stdout=`[dry-run] Would POST ${u}/pulls
`,e.stdout+=`  title: ${JSON.stringify(o)}
`,e.stdout+=`  head: ${l} -> base: ${s}
`,r&&(e.stdout+=`  body: ${JSON.stringify(r)}
`),d&&(e.stdout+=`  draft: true
`),t.label&&(e.stdout+=`  labels: ${t.label}
`),t.reviewer&&(e.stdout+=`  reviewers: ${t.reviewer}
`),t.assignee&&(e.stdout+=`  assignees: ${t.assignee}
`),0;const f={title:o,body:r,head:l,base:s};d&&(f.draft=!0);const{status:$,data:m}=await p(i,"POST",`${u}/pulls`,f);if($===201){if(e.stdout=`Created PR #${m.number}: ${m.title}
${m.html_url}
`,t.label){const h=t.label.split(",").map(g=>g.trim());await p(i,"POST",`${u}/issues/${m.number}/labels`,{labels:h})}if(t.reviewer){const h=t.reviewer.split(",").map(g=>g.trim());await p(i,"POST",`${u}/pulls/${m.number}/requested_reviewers`,{reviewers:h})}if(t.assignee){const h=t.assignee.split(",").map(g=>g.trim());await p(i,"POST",`${u}/issues/${m.number}/assignees`,{assignees:h})}}else return e.stderr=`error: failed to create PR (HTTP ${$}): ${m?.message||JSON.stringify(m?.errors)}
`,1;return 0}case"view":{const o=a[0];if(!o)return e.stderr=`usage: gh pr view <number> [--json fields]
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/pulls/${o}`);return r!==200?(e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1):t.json?k(e,s,t.json):(e.stdout=`#${s.number} ${s.title}
`,e.stdout+=`State: ${s.state.toUpperCase()}  |  ${s.head?.ref} -> ${s.base?.ref}
`,e.stdout+=`Author: ${s.user?.login}  |  Created: ${A(s.created_at)}
`,s.body&&(e.stdout+=`
${s.body}
`),e.stdout+=`
${s.html_url}
`,0)}case"merge":{const o=a[0];if(!o)return e.stderr=`usage: gh pr merge <number> [--merge|--squash|--rebase] [--delete-branch] [--auto] [--body MSG] [--dry-run]
`,1;let r="merge";t.squash==="true"&&(r="squash"),t.rebase==="true"&&(r="rebase");const s=t["delete-branch"]==="true"||t.d==="true",l=t.auto==="true",d=t.body||t.b||"";if(T(t))return e.stdout=`[dry-run] Would merge PR #${o} (${r})
`,l&&(e.stdout+=`[dry-run] Would enable auto-merge
`),d&&(e.stdout+=`[dry-run] Commit message: ${d}
`),s&&(e.stdout+=`[dry-run] Would delete head branch
`),0;const f={merge_method:r};d&&(f.commit_message=d),l&&(f.auto_merge=!0);const{status:$,data:m}=await p(i,"PUT",`${u}/pulls/${o}/merge`,f);if($===200){if(e.stdout=`Merged PR #${o} (${r})
`,s){const{data:h}=await p(i,"GET",`${u}/pulls/${o}`),g=h?.head?.ref;if(g){const{status:b}=await p(i,"DELETE",`${u}/git/refs/heads/${g}`);b===204&&(e.stdout+=`Deleted branch ${g}
`)}}}else return e.stderr=`error: merge failed (HTTP ${$}): ${m?.message||""}
`,1;return 0}case"close":{const o=a[0];if(!o)return e.stderr=`usage: gh pr close <number>
`,1;if(T(t))return e.stdout=`[dry-run] Would close PR #${o}
`,0;const{status:r,data:s}=await p(i,"PATCH",`${u}/pulls/${o}`,{state:"closed"});if(r===200)e.stdout=`Closed PR #${o}
`;else return e.stderr=`error: failed to close PR (HTTP ${r}): ${s?.message||""}
`,1;return 0}case"reopen":{const o=a[0];if(!o)return e.stderr=`usage: gh pr reopen <number>
`,1;const{status:r,data:s}=await p(i,"PATCH",`${u}/pulls/${o}`,{state:"open"});if(r===200)e.stdout=`Reopened PR #${o}
`;else return e.stderr=`error: failed to reopen PR (HTTP ${r}): ${s?.message||""}
`,1;return 0}case"comment":{const o=a[0],r=t.body||t.b;if(!o||!r)return e.stderr=`usage: gh pr comment <number> --body "..."
`,1;if(T(t))return e.stdout=`[dry-run] Would comment on PR #${o}
  body: ${JSON.stringify(r)}
`,0;const{status:s,data:l}=await p(i,"POST",`${u}/issues/${o}/comments`,{body:r});if(s===201)e.stdout=`Added comment to PR #${o}
${l.html_url}
`;else return e.stderr=`error: failed to comment (HTTP ${s}): ${l?.message||""}
`,1;return 0}case"diff":{const o=a[0];if(!o)return e.stderr=`usage: gh pr diff <number>
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/pulls/${o}`,void 0,{Accept:"application/vnd.github.diff"});if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;if(s===null){const d=`https://api.github.com${u}/pulls/${o}`,f=await fetch(d,{headers:{Accept:"application/vnd.github.diff",Authorization:`Bearer ${i}`,"X-GitHub-Api-Version":"2022-11-28"}});e.stdout=await f.text()}else e.stdout=typeof s=="string"?s:JSON.stringify(s,null,2)+`
`;return 0}case"checks":{const o=a[0];if(!o)return e.stderr=`usage: gh pr checks <number>
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/pulls/${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;const l=s.head?.sha;if(!l)return e.stderr=`error: could not determine head commit SHA
`,1;const{status:d,data:f}=await p(i,"GET",`${u}/commits/${l}/check-runs`);if(d!==200)return e.stderr=`error: API returned ${d}: ${f?.message||""}
`,1;const $=f.check_runs||[];if($.length===0)return e.stdout=`No checks found
`,0;for(const m of $){const h=m.conclusion==="success"?"pass":m.conclusion==="failure"?"fail":m.status,g=m.name.padEnd(40);e.stdout+=`${h.padEnd(10)}  ${g}  ${m.conclusion||m.status}
`}return 0}case"review":{const o=a[0];if(!o)return e.stderr=`usage: gh pr review <number> [--approve|--comment|--request-changes] [--body "..."]
`,1;let r="COMMENT";t.approve==="true"&&(r="APPROVE"),t["request-changes"]==="true"&&(r="REQUEST_CHANGES");const s=t.body||t.b||"";if(r==="REQUEST_CHANGES"&&!s)return e.stderr=`error: --body is required when requesting changes
`,1;if(T(t))return e.stdout=`[dry-run] Would submit ${r} review on PR #${o}
`,s&&(e.stdout+=`  body: ${JSON.stringify(s)}
`),0;const{status:l,data:d}=await p(i,"POST",`${u}/pulls/${o}/reviews`,{event:r,body:s});if(l===200)e.stdout=`Submitted ${r.toLowerCase()} review on PR #${o}
`;else return e.stderr=`error: failed to submit review (HTTP ${l}): ${d?.message||""}
`,1;return 0}case"edit":{const o=a[0];if(!o)return e.stderr=`usage: gh pr edit <number> [--title "..."] [--body "..."] [--base branch]
`,1;const r={};if((t.title||t.t)&&(r.title=t.title||t.t),(t.body||t.b)&&(r.body=t.body||t.b),t.base&&(r.base=t.base),Object.keys(r).length===0)return e.stderr=`error: specify --title, --body, or --base
`,1;if(T(t)){e.stdout=`[dry-run] Would edit PR #${o}
`;for(const[d,f]of Object.entries(r))e.stdout+=`  ${d}: ${JSON.stringify(f)}
`;return 0}const{status:s,data:l}=await p(i,"PATCH",`${u}/pulls/${o}`,r);if(s===200)e.stdout=`Updated PR #${o}
`;else return e.stderr=`error: failed to edit PR (HTTP ${s}): ${l?.message||""}
`,1;return 0}case"ready":{const o=a[0];if(!o)return e.stderr=`usage: gh pr ready <number>
`,1;const{status:r,data:s}=await p(i,"PUT",`${u}/pulls/${o}`,{draft:!1});if(r===200)e.stdout=`PR #${o} marked as ready for review
`;else return e.stderr=`error: failed to mark as ready (HTTP ${r}): ${s?.message||""}
`,1;return 0}default:return e.stderr=`gh pr: '${n}' is not a valid subcommand. Valid: ${re}
`,1}}function k(e,i,n){const t=n.split(",").map(a=>a.trim());return Array.isArray(i)?e.stdout=JSON.stringify(i.map(a=>U(a,t)),null,2)+`
`:e.stdout=JSON.stringify(U(i,t),null,2)+`
`,0}function U(e,i){const n={};for(const t of i)t in e&&(n[t]=e[t]);return n}const ne=["title","notes","target","repo","R","json","L","limit"];async function ae(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh release <command> [flags]

Commands:
  list       List releases
  create     Create a release <tag> [--title] [--notes] [--target] [--draft] [--prerelease]
  view       View a release <tag>
  download   Download release assets <tag>
`,0;if(!i)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:t,positional:a}=E(e.args.slice(2),ne),c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const u=`/repos/${c.owner}/${c.repo}`;switch(n){case"list":{const o=parseInt(t.L||t.limit||"30",10),{status:r,data:s}=await p(i,"GET",`${u}/releases?per_page=${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;if(!s||s.length===0)return e.stdout=`No releases found
`,0;for(const l of s){const d=l.tag_name.padEnd(20),f=(l.name||"").slice(0,40).padEnd(40),$=l.draft?"DRAFT":l.prerelease?"PRE":"LATEST",m=A(l.published_at||l.created_at);e.stdout+=`${d}  ${f}  ${$.padEnd(8)}  ${m}
`}return 0}case"create":{const o=a[0];if(!o)return e.stderr=`error: tag name is required
usage: gh release create <tag> [--title] [--notes]
`,1;const r=t.title||o,s=t.notes||"",l=t.target||"",d=t.draft==="true",f=t.prerelease==="true";if(T(t))return e.stdout=`[dry-run] Would POST ${u}/releases
`,e.stdout+=`  tag: ${o}
`,e.stdout+=`  title: ${JSON.stringify(r)}
`,s&&(e.stdout+=`  notes: ${JSON.stringify(s)}
`),d&&(e.stdout+=`  draft: true
`),f&&(e.stdout+=`  prerelease: true
`),0;const $={tag_name:o,name:r,body:s,draft:d,prerelease:f};l&&($.target_commitish=l);const{status:m,data:h}=await p(i,"POST",`${u}/releases`,$);if(m===201)e.stdout=`Created release ${h.tag_name}: ${h.name}
${h.html_url}
`;else return e.stderr=`error: failed to create release (HTTP ${m}): ${h?.message||""}
`,1;return 0}case"view":{const o=a[0];if(!o)return e.stderr=`usage: gh release view <tag>
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/releases/tags/${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;e.stdout=`${s.tag_name}  ${s.name||""}
`,e.stdout+=`Author: ${s.author?.login||"unknown"}
`,e.stdout+=`Published: ${A(s.published_at||s.created_at)}
`,s.draft&&(e.stdout+=`Status: DRAFT
`),s.prerelease&&(e.stdout+=`Status: PRE-RELEASE
`),s.body&&(e.stdout+=`
${s.body}
`);const l=s.assets||[];if(l.length>0){e.stdout+=`
Assets:
`;for(const d of l)e.stdout+=`  ${d.name} (${(d.size/1024).toFixed(1)} KB, ${d.download_count} downloads)
`}return e.stdout+=`
${s.html_url}
`,0}case"download":{const o=a[0];if(!o)return e.stderr=`usage: gh release download <tag>
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/releases/tags/${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;const l=s.assets||[];if(l.length===0)return e.stdout=`No assets found for this release
`,0;e.stdout=`Assets for ${o}:
`;for(const d of l)e.stdout+=`  ${d.name} (${(d.size/1024).toFixed(1)} KB)
`,e.stdout+=`    ${d.browser_download_url}
`;return e.stdout+=`
Note: binary download is limited in browser environments. Use the URLs above.
`,0}default:return e.stderr=`gh release: '${n}' is not a valid subcommand. Valid: list, create, view, download
`,1}}const W=["repo","R","L","limit","json"];async function ie(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh workflow <command> [flags]

Commands:
  list     List workflows

Related:
  gh run list    List workflow runs
  gh run view    View a workflow run
`,0;if(!i)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:t,positional:a}=E(e.args.slice(2),W),c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const u=`/repos/${c.owner}/${c.repo}`;if(n==="list"){const{status:o,data:r}=await p(i,"GET",`${u}/actions/workflows`);if(o!==200)return e.stderr=`error: API returned ${o}: ${r?.message||""}
`,1;const s=r.workflows||[];if(s.length===0)return e.stdout=`No workflows found
`,0;for(const l of s){const d=(l.name||"").padEnd(30),f=(l.state||"").padEnd(10);e.stdout+=`${d}  ${f}  ${l.path||""}
`}return 0}return e.stderr=`gh workflow: '${n}' is not a valid subcommand. Valid: list
`,1}async function ue(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh run <command> [flags]

Commands:
  list     List workflow runs
  view     View a workflow run <id>
`,0;if(!i)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:t,positional:a}=E(e.args.slice(2),W),c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const u=`/repos/${c.owner}/${c.repo}`;switch(n){case"list":{const o=parseInt(t.L||t.limit||"20",10),{status:r,data:s}=await p(i,"GET",`${u}/actions/runs?per_page=${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;const l=s.workflow_runs||[];if(l.length===0)return e.stdout=`No runs found
`,0;for(const d of l){const f=(d.status||"").padEnd(12),$=(d.conclusion||"").padEnd(10),m=(d.name||"").slice(0,30).padEnd(30),h=(d.head_branch||"").padEnd(20),g=A(d.created_at);e.stdout+=`${d.id}  ${f}  ${$}  ${m}  ${h}  ${g}
`}return 0}case"view":{const o=a[0];if(!o)return e.stderr=`usage: gh run view <run-id>
`,1;const{status:r,data:s}=await p(i,"GET",`${u}/actions/runs/${o}`);return r!==200?(e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1):(e.stdout=`${s.name||"Run"} #${s.run_number||o}
`,e.stdout+=`Status: ${s.status}  Conclusion: ${s.conclusion||"pending"}
`,e.stdout+=`Branch: ${s.head_branch}  Event: ${s.event}
`,e.stdout+=`Started: ${A(s.created_at)}
`,e.stdout+=`
${s.html_url}
`,0)}default:return e.stderr=`gh run: '${n}' is not a valid subcommand. Valid: list, view
`,1}}const le=["repo","R","color","description","L","limit"];async function de(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh label <command> [flags]

Commands:
  list     List labels
  create   Create a label <name> [--color HEX] [--description TEXT]
`,0;if(!i)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:t,positional:a}=E(e.args.slice(2),le),c=H(t)||await S(e);if(!c)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const u=`/repos/${c.owner}/${c.repo}`;switch(n){case"list":{const o=parseInt(t.L||t.limit||"30",10),{status:r,data:s}=await p(i,"GET",`${u}/labels?per_page=${o}`);if(r!==200)return e.stderr=`error: API returned ${r}: ${s?.message||""}
`,1;if(!s||s.length===0)return e.stdout=`No labels found
`,0;for(const l of s){const d=(l.name||"").padEnd(25),f=`#${l.color||"000000"}`,$=l.description||"";e.stdout+=`${d}  ${f}  ${$}
`}return 0}case"create":{const o=a[0];if(!o)return e.stderr=`error: label name is required
usage: gh label create <name> [--color HEX] [--description TEXT]
`,1;const r={name:o};if(t.color&&(r.color=t.color.replace(/^#/,"")),t.description&&(r.description=t.description),T(t))return e.stdout=`[dry-run] Would POST ${u}/labels
`,e.stdout+=`  name: ${o}
`,r.color&&(e.stdout+=`  color: #${r.color}
`),r.description&&(e.stdout+=`  description: ${r.description}
`),0;const{status:s,data:l}=await p(i,"POST",`${u}/labels`,r);if(s===201)e.stdout=`Created label "${l.name}" (#${l.color})
`;else return e.stderr=`error: failed to create label (HTTP ${s}): ${l?.message||""}
`,1;return 0}default:return e.stderr=`gh label: '${n}' is not a valid subcommand. Valid: list, create
`,1}}const ce=["L","limit","json"];async function fe(e,i){const n=e.args[1];if(!n||n==="--help")return e.stdout=`usage: gh search <command> <query> [flags]

Commands:
  issues   Search issues
  repos    Search repositories
`,0;const{flags:t,positional:a}=E(e.args.slice(2),ce),c=a.join(" ");if(!c)return e.stderr=`error: search query is required
usage: gh search ${n} <query>
`,1;const u=parseInt(t.L||t.limit||"30",10);switch(n){case"issues":{const{status:o,data:r}=await p(i,"GET",`/search/issues?q=${encodeURIComponent(c)}&per_page=${u}`);if(o!==200)return e.stderr=`error: API returned ${o}: ${r?.message||""}
`,1;const s=r.items||[];if(s.length===0)return e.stdout=`No issues found
`,0;for(const l of s){const d=l.repository_url?.split("/").slice(-2).join("/")||"",f=`#${l.number}`.padEnd(7),$=(l.title||"").slice(0,60);e.stdout+=`${d}  ${f}  ${$}
`}return e.stdout+=`
${r.total_count} results
`,0}case"repos":{const{status:o,data:r}=await p(i,"GET",`/search/repositories?q=${encodeURIComponent(c)}&per_page=${u}`);if(o!==200)return e.stderr=`error: API returned ${o}: ${r?.message||""}
`,1;const s=r.items||[];if(s.length===0)return e.stdout=`No repositories found
`,0;for(const l of s){const d=(l.full_name||"").padEnd(35),f=`★${l.stargazers_count||0}`.padEnd(8),$=(l.description||"").slice(0,50);e.stdout+=`${d}  ${f}  ${$}
`}return e.stdout+=`
${r.total_count} results
`,0}default:return e.stderr=`gh search: '${n}' is not a valid subcommand. Valid: issues, repos
`,1}}const B="Ov23liNAURCMJHGCHLvP",q=["repo","read:org","gist","workflow","user:email"],V="kuber_github_token";async function M(e,i,n){const t=await e(`${X()}/api/github-login${i}`,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(n)}),a=await t.json().catch(()=>null);if(!t.ok&&!a?.error)throw new Error(`GitHub returned HTTP ${t.status}`);return a}async function pe(e,i=fetch){const n=await M(i,"/login/device/code",{client_id:B,scope:e.join(" ")});if(n?.error)throw new Error(n.error==="device_flow_disabled"?"device flow is not enabled for the kuber.studio GitHub OAuth app":`${n.error}${n.error_description?": "+n.error_description:""}`);return n}async function ge(e,i={}){const n=i.fetchImpl||fetch,t=i.sleep||(u=>new Promise(o=>setTimeout(o,u)));let a=Math.max(1,e.interval||5);const c=Date.now()+(e.expires_in||900)*1e3;for(;Date.now()<c;){if(await t(a*1e3),i.signal?.aborted)throw new Error("cancelled");const u=await M(n,"/login/oauth/access_token",{client_id:B,device_code:e.device_code,grant_type:"urn:ietf:params:oauth:grant-type:device_code"});if(u?.access_token)return u.access_token;switch(u?.error){case"authorization_pending":i.onStatus?.("waiting");break;case"slow_down":a=u.interval||a+5,i.onStatus?.("slow_down");break;case"expired_token":throw new Error("the code expired before it was approved");case"access_denied":throw new Error("access was denied on GitHub");default:throw new Error(u?.error_description||u?.error||"unexpected response from GitHub")}}throw new Error("the code expired before it was approved")}function me(e){try{localStorage.setItem(V,e)}catch{}}async function $e(e,i,n=fetch){let t={};try{t=K(await e.readFile(R,"utf8"))}catch{}if(t["user.name"]&&t["user.email"])return{};const a=o=>n(`https://api.github.com${o}`,{headers:{Authorization:`Bearer ${i}`,Accept:"application/vnd.github+json"}}).then(r=>r.ok?r.json():null).catch(()=>null),c=await a("/user");if(!c?.login)return{};const u={};if(t["user.name"]||(u.name=t["user.name"]=c.name||c.login),!t["user.email"]){const o=await a("/user/emails"),r=Array.isArray(o)?o.find(s=>s.primary&&s.verified):null;u.email=t["user.email"]=r?.email||c.email||`${c.id}+${c.login}@users.noreply.github.com`}return await e.writeFile(R,z(t)),u}function he(e){return e.env.GITHUB_TOKEN||e.env.GH_TOKEN||typeof localStorage<"u"&&localStorage.getItem("kuber_github_token")||""}async function S(e){try{const i=e.fs.toIsomorphicGitFS(),n=await D.listRemotes({fs:i,dir:e.cwd}),t=n.find(c=>c.remote==="origin")||n[0];if(!t)return null;const a=t.url.match(/github\.com[/:]([^/]+)\/([^/.]+)/);return a?{owner:a[1],repo:a[2]}:null}catch{return null}}async function p(e,i,n,t,a){const u=n.startsWith("http")?n:`https://api.github.com${n.startsWith("/")?n:"/"+n}`,o={Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};e&&(o.Authorization=`Bearer ${e}`),t&&(o["Content-Type"]="application/json"),a&&Object.assign(o,a);const r=await fetch(u,{method:i,headers:o,body:t?JSON.stringify(t):void 0}),s=await r.json().catch(()=>null);return{status:r.status,data:s,headers:r.headers}}function E(e,i){const n={},t=[];for(let a=0;a<e.length;a++){const c=e[a];if(c.startsWith("--")||c.startsWith("-")&&c.length===2){const u=c.replace(/^-+/,"");if(i.includes(u)||i.includes(c))n[u]=e[++a]||"";else{const o=c.indexOf("=");o>0?n[c.slice(2,o)]=c.slice(o+1):n[u]="true"}}else t.push(c)}return{flags:n,positional:t}}function A(e){const i=Date.now(),n=new Date(e).getTime(),t=Math.floor((i-n)/1e3);if(t<60)return`${t}s ago`;const a=Math.floor(t/60);if(a<60)return`${a}m ago`;const c=Math.floor(a/60);if(c<24)return`${c}h ago`;const u=Math.floor(c/24);if(u<7)return`${u}d ago`;const o=Math.floor(u/7);return o<4?`${o}w ago`:`${Math.floor(u/30)}mo ago`}function H(e){const i=e.repo||e.R;if(!i)return null;const n=i.split("/");return n.length!==2?null:{owner:n[0],repo:n[1]}}function T(e){return e["dry-run"]==="true"}function N(e){return(e.get("x-oauth-scopes")||"").split(",").map(i=>i.trim()).filter(Boolean)}async function J(e,i){const n=r=>{e.terminal?e.terminal.writeOutput(r.replace(/\n/g,`\r
`)):e.stdout+=r};let t;try{t=await pe(i)}catch(r){return e.stderr+=`error: could not start GitHub sign-in: ${r?.message||r}
`,1}n(`! First copy your one-time code: ${t.user_code}
`),n(`Open this URL to continue in your web browser: ${t.verification_uri}
`);try{Y(t.user_code),n(`(Code copied to your clipboard.)
`)}catch{}try{window.open(t.verification_uri,"_blank","noopener")}catch{}n(`Waiting for you to approve on GitHub… (Ctrl+C to cancel)
`);let a;try{a=await ge(t,{signal:e.shell.abortController?.signal})}catch(r){return e.stderr+=`error: GitHub sign-in ${r?.message==="cancelled"?"cancelled":"failed: "+(r?.message||r)}
`,1}me(a),e.env.GITHUB_TOKEN=a;const{status:c,data:u}=await p(a,"GET","/user"),o=c===200?u.login:"your account";n(`✓ Authentication complete.
✓ Logged in as ${o}
`);try{const r=await $e(e.fs,a);r.name&&n(`✓ Set git user.name to "${r.name}"
`),r.email&&n(`✓ Set git user.email to ${r.email}
`)}catch{}return 0}function F(e){return(e.scopes??e.s??"").split(/[\s,]+/).filter(Boolean)}const ve={name:"gh",description:"GitHub CLI",async exec(e){const i=e.args[0];if(i==="--version"||i==="-v")return e.stdout=`gh 0.1.0 (kuber)
`,0;if(!i||i==="--help"||i==="-h")return e.stdout=`usage: gh <command> <subcommand> [flags]

Commands:
  pr        Pull requests (list, create, view, merge, close, comment, diff, checks, review, edit, ready)
  issue     Issues (list, create, view, close, reopen, comment, edit, delete, lock, label)
  release   Releases (list, create, view, download)
  api       Make GitHub API requests
  auth      Authentication (status, login, logout)
  repo      Repository (view, list, create, clone)
  workflow  Workflows (list)
  run       Workflow runs (list, view)
  label     Labels (list, create)
  search    Search (issues, repos)
`,0;const n=he(e);switch(i){case"auth":{const t=e.args[1]||"status";if(t==="status"){if(!n)return e.stderr=`You are not logged into any GitHub hosts. To log in, run: gh auth login
`,1;const{status:a,data:c,headers:u}=await p(n,"GET","/user");if(a!==200)return e.stderr=`error: authentication failed (HTTP ${a})
`,1;e.stdout=`github.com
  ✓ Logged in to github.com account ${c.login} (${c.name||""})
`,e.stdout+=`  - Token: ${n.slice(0,4)}${"*".repeat(Math.max(0,n.length-4))}
`;const o=N(u);o.length&&(e.stdout+=`  - Token scopes: ${o.map(r=>`'${r}'`).join(", ")}
`)}else if(t==="login"){const{flags:a}=E(e.args.slice(2),["scopes","s","hostname","h","git-protocol","p"]);if(a["with-token"]!=="true"){const c=F(a);return J(e,[...new Set([...q,...c])])}if(a["with-token"]==="true"){const c=(e.stdin||"").trim();if(!c)return e.stderr=`error: pipe a token via stdin: echo ghp_xxx | gh auth login --with-token
`,1;typeof localStorage<"u"&&localStorage.setItem(V,c),e.env.GITHUB_TOKEN=c,e.stdout=`Logged in. Token saved.
`}else return 1}else if(t==="refresh"){const{flags:a}=E(e.args.slice(2),["scopes","s","remove-scopes","r","hostname","h"]);let c=[];n&&(c=N((await p(n,"GET","/user")).headers));const u=new Set((a["remove-scopes"]??a.r??"").split(/[\s,]+/).filter(Boolean)),o=[...new Set([...q,...c,...F(a)])].filter(r=>!u.has(r));return J(e,o)}else if(t==="token"){if(!n)return e.stderr=`no oauth token found for github.com
`,1;e.stdout=n+`
`}else if(t==="setup-git"){if(!n)return e.stderr=`You are not logged into any GitHub hosts. Run gh auth login first.
`,1}else if(t==="logout")typeof localStorage<"u"&&localStorage.removeItem("kuber_github_token"),delete e.env.GITHUB_TOKEN,delete e.env.GH_TOKEN,e.stdout=`Logged out.
`;else return e.stderr=`gh auth: '${t}' is not a valid subcommand. Valid: login, logout, refresh, status, token, setup-git
`,1;return 0}case"repo":{const t=e.args[1];if(!t||t==="--help")return e.stdout=`usage: gh repo <command> [flags]

Commands:
  view     View a repository [--json fields]
  list     List repositories [owner]
  create   Create a repository [owner/]<name> --public|--private [-d desc] [--source dir [--push] [--remote name]] [--clone]
  clone    Clone a repository <owner/repo> [dir]
  delete   Delete a repository <owner/repo> --yes
`,0;if(t==="view"){if(!n)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:a,positional:c}=E(e.args.slice(2),["repo","R","json","q","jq"]);let u=null;if(c[0]){const s=c[0].split("/");s.length===2&&(u={owner:s[0],repo:s[1]})}if(u||(u=H(a)||await S(e)),!u)return e.stderr=`error: could not detect repository. Use --repo owner/repo.
`,1;const{status:o,data:r}=await p(n,"GET",`/repos/${u.owner}/${u.repo}`);if(o!==200)return e.stderr=`error: API returned ${o}: ${r?.message||""}
`,1;if(a.json!==void 0){const s={name:r.name,nameWithOwner:r.full_name,owner:{login:r.owner?.login},description:r.description??"",url:r.html_url,sshUrl:r.ssh_url,visibility:String(r.visibility||(r.private?"private":"public")).toUpperCase(),isPrivate:!!r.private,isFork:!!r.fork,defaultBranchRef:{name:r.default_branch},stargazerCount:r.stargazers_count,createdAt:r.created_at,pushedAt:r.pushed_at},l=a.json&&a.json!=="true"?a.json.split(","):Object.keys(s),d={};for(const f of l)f in s&&(d[f]=s[f]);return e.stdout=JSON.stringify(d,null,2)+`
`,0}return e.stdout=`${r.full_name}
`,r.description&&(e.stdout+=`${r.description}
`),e.stdout+=`
Stars: ${r.stargazers_count}  Forks: ${r.forks_count}  Open Issues: ${r.open_issues_count}
`,e.stdout+=`Default branch: ${r.default_branch}
`,e.stdout+=`Language: ${r.language||"N/A"}  License: ${r.license?.spdx_id||"N/A"}
`,e.stdout+=`
${r.html_url}
`,0}if(t==="list"){if(!n)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:a,positional:c}=E(e.args.slice(2),["L","limit"]),u=parseInt(a.L||a.limit||"30",10),o=c[0],r=o?`/users/${o}/repos?per_page=${u}&sort=updated`:`/user/repos?per_page=${u}&sort=updated`,{status:s,data:l}=await p(n,"GET",r);if(s!==200)return e.stderr=`error: API returned ${s}: ${l?.message||""}
`,1;if(!l||l.length===0)return e.stdout=`No repositories found
`,0;for(const d of l){const f=(d.full_name||"").padEnd(35),$=(d.description||"").slice(0,45),m=d.private?"private":"public";e.stdout+=`${f}  ${m.padEnd(8)}  ${$}
`}return 0}if(t==="create"){if(!n)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:a,positional:c}=E(e.args.slice(2),["description","d","source","s","remote","r","homepage","h","team","t","template","p","gitignore","g","license","l"]),u=a.private==="true"?"private":a.public==="true"?"public":a.internal==="true"?"internal":"",o=a.source??a.s;let r=c[0]||"";if(!r&&o&&(r=e.fs.resolvePath(o,e.cwd).split("/").filter(Boolean).pop()||""),!r)return e.stderr=`error: repository name is required
usage: gh repo create [owner/]<name> --public|--private [--source dir [--push]]
`,1;if(!u)return e.stderr=`--public, --private, or --internal required when not running interactively
`,1;const[s,l]=r.includes("/")?r.split("/",2):["",r],d={name:l,private:u!=="public"};u==="internal"&&(d.visibility="internal");const f=a.description??a.d;f&&(d.description=f);const $=a.homepage??a.h;$&&(d.homepage=$);let m="/user/repos";s&&(await p(n,"GET","/user")).data?.login?.toLowerCase()!==s.toLowerCase()&&(m=`/orgs/${s}/repos`);const{status:h,data:g}=await p(n,"POST",m,d);if(h!==201)return e.stderr=`error: failed to create repository (HTTP ${h}): ${g?.message||""}${g?.errors?" "+JSON.stringify(g.errors):""}
`,1;e.stdout=`✓ Created repository ${g.full_name} on GitHub
  ${g.html_url}
`;const b=g.clone_url,w=v=>e.shell.execute(v,_=>{e.stdout+=_},_=>{e.stderr+=_}),y=v=>"'"+v.replace(/'/g,"'\\''")+"'";if(o){const v=e.fs.resolvePath(o,e.cwd),_=a.remote??a.r??"origin",P=await w(`cd ${y(v)} && git remote add ${y(_)} ${y(b)}`);if(P!==0)return P;if(e.stdout+=`✓ Added remote ${b}
`,a.push==="true"){const G=await w(`cd ${y(v)} && git push ${y(_)}`);if(G!==0)return G;e.stdout+=`✓ Pushed commits to ${b}
`}}else if(a.clone==="true")return w(`git clone ${y(b)}`);return 0}if(t==="delete"){if(!n)return e.stderr=`error: not signed in to GitHub. Run: gh auth login
`,1;const{flags:a,positional:c}=E(e.args.slice(2),[]),u=c[0]?.includes("/")?{owner:c[0].split("/")[0],repo:c[0].split("/")[1]}:await S(e);if(!u)return e.stderr=`usage: gh repo delete <owner/repo> --yes
`,1;if(a.yes!=="true"&&a.confirm!=="true")return e.stderr=`--yes required to delete ${u.owner}/${u.repo} when not running interactively
`,1;const{status:o,data:r}=await p(n,"DELETE",`/repos/${u.owner}/${u.repo}`);if(o!==204){const s=o===403?" (the token needs the delete_repo scope)":"";return e.stderr=`error: failed to delete repository (HTTP ${o}): ${r?.message||""}${s}
`,1}return e.stdout=`✓ Deleted repository ${u.owner}/${u.repo}
`,0}if(t==="clone"){const a=e.args[2];if(!a)return e.stderr=`usage: gh repo clone <owner/repo> [directory]
`,1;const c=a.includes("/")?`https://github.com/${a}.git`:a,u=e.args[3]||"",o=u?`git clone ${c} ${u}`:`git clone ${c}`;return e.shell.execute(o,r=>{e.stdout+=r},r=>{e.stderr+=r})}return e.stderr=`gh repo: '${t}' is not a valid subcommand. Valid: view, list, create, clone, delete
`,1}case"pr":return oe(e,n);case"issue":return te(e,n);case"release":return ae(e,n);case"api":return Z(e,n);case"workflow":return ie(e,n);case"run":return ue(e,n);case"label":return de(e,n);case"search":return fe(e,n);default:return e.stderr=`gh: '${i}' is not a valid command. See 'gh --help'.
`,1}}};export{S as detectRepo,H as getRepoFromFlags,he as getToken,p as ghApi,ve as ghCmd,T as isDryRun,E as parseFlags,A as timeAgo};
