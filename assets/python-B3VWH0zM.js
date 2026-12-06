const f="https://cdn.jsdelivr.net/pyodide/v0.27.2/full";let _=null,l=null;async function g(t){if(_)return _;if(l)return l;l=(async()=>{t.stdout+="Loading Python (Pyodide)... ";const n=await import(`${f}/pyodide.mjs`),d=n.loadPyodide||n.default?.loadPyodide;if(!d)throw new Error("Failed to load Pyodide loader");return _=await d({indexURL:f}),t.stdout+=`done.
`,_})();try{return await l}catch(r){throw l=null,r}}async function P(t,r,n){try{try{t.FS.mkdir("/kuber")}catch{}const d=await r.fs.readdir(n);for(const o of d){if(o===".git")continue;const e=n==="/"?"/"+o:n+"/"+o,y="/kuber"+e;try{if((await r.fs.stat(e)).isDirectory()){try{t.FS.mkdir(y)}catch{}await P(t,r,e)}else{const s=await r.fs.readFile(e),i=y.split("/").slice(0,-1).join("/");try{t.FS.mkdirTree(i)}catch{}s instanceof Uint8Array,t.FS.writeFile(y,s)}}catch{}}}catch{}}const m={name:"python",description:"Python interpreter (Pyodide)",async exec(t){let r;try{r=await g(t)}catch(u){return t.stderr=`error: failed to load Pyodide: ${u.message}
`,1}const n=t.args,d=n.indexOf("-c");if(d!==-1&&n[d+1]){const u=n[d+1];try{r.runPython("import sys; sys.argv = ['python', '-c']"),r.runPython(`
import sys, io
_kuber_out = io.StringIO()
_kuber_err = io.StringIO()
sys.stdout = _kuber_out
sys.stderr = _kuber_err
`),r.runPython(u);const s=r.runPython("_kuber_out.getvalue()"),i=r.runPython("_kuber_err.getvalue()");return r.runPython("sys.stdout = sys.__stdout__; sys.stderr = sys.__stderr__"),s&&(t.stdout+=s),i&&(t.stderr+=i),i?1:0}catch(s){return t.stderr=s.message+`
`,1}}const o=n.find(u=>!u.startsWith("-"));if(o){const u=t.fs.resolvePath(o,t.cwd);let s;try{s=await t.fs.readFile(u,"utf8")}catch{return t.stderr=`python: can't open file '${o}': [Errno 2] No such file or directory
`,2}await P(r,t,t.cwd);try{r.runPython(`
import sys, io, os
sys.argv = ${JSON.stringify(["python",o,...n.slice(n.indexOf(o)+1)])}
os.chdir('/kuber${t.cwd}')
_kuber_out = io.StringIO()
_kuber_err = io.StringIO()
sys.stdout = _kuber_out
sys.stderr = _kuber_err
`),r.runPython(s);const i=r.runPython("_kuber_out.getvalue()"),a=r.runPython("_kuber_err.getvalue()");return r.runPython("sys.stdout = sys.__stdout__; sys.stderr = sys.__stderr__"),i&&(t.stdout+=i),a&&(t.stderr+=a),a?1:0}catch(i){return t.stderr=i.message+`
`,1}}if(!t.terminal)return t.stderr=`python: interactive mode requires a terminal
`,1;const e=t.terminal,y=r.runPython("import sys; sys.version");return e.writeOutput(`Python ${y} (Pyodide)\r
Type "exit()" to quit.\r
`),new Promise(u=>{let s="";const i=">>> ";e.writeOutput(i),e.enterRawMode(a=>{if(a==="\r"||a===`
`){e.writeOutput(`\r
`);const c=s.trim();if(s="",c==="exit()"||c==="quit()"){e.exitRawMode(),u(0);return}if(c)try{r.runPython(`
import sys, io
_kuber_out = io.StringIO()
_kuber_err = io.StringIO()
sys.stdout = _kuber_out
sys.stderr = _kuber_err
`);try{const w=r.runPython(`
try:
    _r = eval(${JSON.stringify(c)})
    if _r is not None:
        print(repr(_r))
except SyntaxError:
    exec(${JSON.stringify(c)})
`)}catch{}const p=r.runPython("_kuber_out.getvalue()"),h=r.runPython("_kuber_err.getvalue()");r.runPython("sys.stdout = sys.__stdout__; sys.stderr = sys.__stderr__"),p&&e.writeOutput(p.replace(/\n/g,`\r
`)),h&&e.writeOutput(h.replace(/\n/g,`\r
`))}catch(p){e.writeOutput(p.message.replace(/\n/g,`\r
`)+`\r
`)}e.writeOutput(i)}else a===""||a==="\b"?s.length>0&&(s=s.slice(0,-1),e.writeOutput("\b \b")):a===""?(e.writeOutput(`^C\r
`),s="",e.writeOutput(i)):a===""?(e.writeOutput(`\r
`),e.exitRawMode(),u(0)):a.charCodeAt(0)>=32&&(s+=a,e.writeOutput(a))})})}},b={...m,name:"python3",description:"Python 3 interpreter (Pyodide)"},O={name:"pip",description:"Python package manager",async exec(t){const r=t.args;if(r[0]!=="install"||!r[1])return t.stderr=`usage: pip install <package> [<package>...]
`,1;let n;try{n=await g(t)}catch(o){return t.stderr=`error: failed to load Pyodide: ${o.message}
`,1}const d=r.slice(1).filter(o=>!o.startsWith("-"));try{await n.loadPackage("micropip");const o=n.pyimport("micropip");for(const e of d)t.stdout+=`Installing ${e}...
`,await o.install(e),t.stdout+=`Successfully installed ${e}
`;return 0}catch(o){return t.stderr=`pip: error installing packages: ${o.message}
`,1}}};export{O as pipCmd,b as python3Cmd,m as pythonCmd};
