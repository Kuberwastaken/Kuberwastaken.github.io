async function $(e,t,a,i){const l=await e.readdir(t);for(const r of l){const n=t+(t.endsWith("/")?"":"/")+r,o=await e.stat(n);if(o){if(o.type==="dir")i.directories++,await $(e,n,a,i);else if(o.type==="file"){const d=await e.readFile(n),f=typeof d=="string"||w(d);let u,s;typeof d=="string"?(u=d,s="utf8"):f?(u=new TextDecoder().decode(d),s="utf8"):(u=btoa(String.fromCharCode(...d)),s="base64"),a.push({path:n,content:u,encoding:s,mode:o.mode||420,mtime:o.mtime?.getTime()||Date.now()}),i.fileCount++,i.totalSize+=d.length}}}}function w(e){const t=e.slice(0,1e3);let a=0;for(const i of t)(i<9||i>13&&i<32||i===127)&&a++;return a/t.length<.1}async function v(e,t,a,i){const l=e.fs,r="/home/user/kuber-images";await l.exists(r)||await l.mkdir(r,{recursive:!0});const n={version:"1.0",created:new Date().toISOString(),description:a,files:[],stats:{fileCount:0,totalSize:0,directories:0}};e.stdout=`Collecting files...
`;for(const s of i){const m=l.resolvePath(s,e.cwd);let g;try{g=await l.stat(m)}catch{e.stderr=`image: directory not found: ${s}
`;continue}if(g.type!=="dir"){e.stderr=`image: not a directory: ${s}
`;continue}n.stats.directories++,await $(l,m,n.files,n.stats)}const o=["HOME","USER","PWD","PATH","SHELL","TERM","NODE_ENV"];n.env={};for(const s of o)e.env[s]&&(n.env[s]=e.env[s]);const d=`${r}/${t}.json`,f=JSON.stringify(n,null,2);await l.writeFile(d,f);const u=(f.length/1024).toFixed(1);return e.stdout=`Saved image "${t}" to ${d}
`,e.stdout+=`  Files: ${n.stats.fileCount}
`,e.stdout+=`  Directories: ${n.stats.directories}
`,e.stdout+=`  Size: ${u} KB
`,e.stdout+=`  Description: ${a}
`,0}async function y(e,t,a){const i=e.fs,l=[`/home/user/kuber-images/${t}.json`,`/home/user/kuber-images/${t}`,t];let r=null;for(const s of l){const m=i.resolvePath(s,e.cwd);if(await i.exists(m)){r=m;break}}if(!r){e.stderr=`image: image not found: ${t}
`,e.stderr+=`Searched:
`;for(const s of l)e.stderr+=`  ${i.resolvePath(s,e.cwd)}
`;return 1}const n=await i.readFile(r,"utf8");let o;try{o=JSON.parse(n)}catch(s){return e.stderr=`image: invalid image file: ${s instanceof Error?s.message:"parse error"}
`,1}if(!o.version||!o.files)return e.stderr=`image: invalid image format
`,1;e.stdout=`Loading image "${t}"...
`,e.stdout+=`  Description: ${o.description}
`,e.stdout+=`  Created: ${o.created}
`,e.stdout+=`  Files: ${o.stats?.fileCount||o.files.length}
`;const d=a?i.resolvePath(a,e.cwd):"";let f=0,u=0;for(const s of o.files)try{let m=s.path;if(d){const c=s.path.indexOf("/",1),h=c>0?s.path.substring(c):s.path;m=d+h}const g=m.substring(0,m.lastIndexOf("/"));g&&!await i.exists(g)&&await i.mkdir(g,{recursive:!0});let p;if(s.encoding==="base64"){const c=atob(s.content);p=new Uint8Array(c.length);for(let h=0;h<c.length;h++)p[h]=c.charCodeAt(h)}else p=s.content;await i.writeFile(m,p),f++}catch(m){e.stderr+=`  Error restoring ${s.path}: ${m instanceof Error?m.message:"unknown"}
`,u++}if(o.env)for(const[s,m]of Object.entries(o.env))e.env[s]=m;return e.stdout+=`Restored ${f} files
`,u>0&&(e.stdout+=`Errors: ${u}
`),u>0?1:0}async function b(e){const t=e.fs,a="/home/user/kuber-images";if(!await t.exists(a))return e.stdout=`No images found
`,e.stdout+=`Images are stored in ${a}
`,0;const l=(await t.readdir(a)).filter(r=>r.endsWith(".json"));if(l.length===0)return e.stdout=`No images found
`,0;e.stdout=`Available images:
`;for(const r of l){const n=`${a}/${r}`;try{const o=await t.readFile(n,"utf8"),d=JSON.parse(o),f=(o.length/1024).toFixed(1),u=r.replace(".json","");e.stdout+=`  ${u}
`,e.stdout+=`    ${d.description||"No description"}
`,e.stdout+=`    ${d.stats?.fileCount||d.files?.length||"?"} files, ${f} KB
`,e.stdout+=`    Created: ${d.created||"unknown"}
`}catch{e.stdout+=`  ${r.replace(".json","")} (unreadable)
`}}return 0}async function k(e,t){const a=e.fs,i=`/home/user/kuber-images/${t}.json`;return await a.exists(i)?(await a.unlink(i),e.stdout=`Deleted image: ${t}
`,0):(e.stderr=`image: image not found: ${t}
`,1)}const S=`kuber image <command> [options]

Commands:
  save <name> [directories...]   Save filesystem state to an image
  load <name> [target]           Load an image into the filesystem
  list                           List available images
  delete <name>                  Delete an image

Options:
  -d, --description <text>       Description for saved image

Examples:
  # Save node_modules as an image
  kuber image save react-18 /home/user/myapp/node_modules -d "React 18 + deps"

  # Load an image
  kuber image load react-18

  # Load image to a specific directory
  kuber image load react-18 /home/user/newproject

  # List images
  kuber image list

  # Delete an image
  kuber image delete old-image

Use Cases:
  - Fast test setup: Pre-install dependencies once, load instantly in tests
  - Share configurations: Export and share development environments
  - Backup state: Save filesystem state before risky operations`,C={name:"image",description:"Manage kuber images (filesystem snapshots)",async exec(e){const t=e.args;if(t.length===0||t[0]==="--help"||t[0]==="-h")return e.stdout=S+`
`,0;const a=t[0];switch(a){case"save":{if(t.length<2)return e.stderr=`image save: missing name
`,1;const i=t[1];let l="";const r=[];for(let n=2;n<t.length;n++)t[n]==="-d"||t[n]==="--description"?l=t[++n]||"":r.push(t[n]);return r.length===0&&r.push(e.cwd),v(e,i,l||`Image created ${new Date().toLocaleDateString()}`,r)}case"load":{if(t.length<2)return e.stderr=`image load: missing name
`,1;const i=t[1],l=t[2];return y(e,i,l)}case"list":case"ls":return b(e);case"delete":case"rm":return t.length<2?(e.stderr=`image delete: missing name
`,1):k(e,t[1]);default:return e.stderr=`image: unknown command: ${a}
`,e.stderr+=`Run 'kuber image --help' for usage
`,1}}},D=C;export{C as imageCmd,D as kuberImageCmd};
