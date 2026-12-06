import{serviceManager as i}from"./service-manager-Dp58sDzz.js";const f={name:"systemctl",description:"Control the system service manager",async exec(e){const s=e.args;if(s.length===0||s[0]==="--help"||s[0]==="-h")return e.stdout+=`Usage: systemctl <command> [service]
`,e.stdout+=`
Commands:
`,e.stdout+=`  start <service>     Start a service
`,e.stdout+=`  stop <service>      Stop a service
`,e.stdout+=`  restart <service>   Restart a service
`,e.stdout+=`  status [service]    Show service status
`,e.stdout+=`  list-units          List all services
`,e.stdout+=`  enable <service>    Enable a service (no-op)
`,e.stdout+=`  disable <service>   Disable a service (no-op)
`,s[0]==="--help"||s[0]==="-h"?0:1;i.bind(e.fs,e.shell);const r=s[0],t=s[1]?.replace(/\.service$/,"");switch(r){case"start":return t?await i.start(t)?0:(e.stderr+=`Failed to start ${t}.service
`,1):(e.stderr+=`systemctl: missing service name
`,1);case"stop":return t?i.stop(t)?0:(e.stderr+=`Failed to stop ${t}.service
`,1):(e.stderr+=`systemctl: missing service name
`,1);case"restart":return t?await i.restart(t)?0:(e.stderr+=`Failed to restart ${t}.service
`,1):(e.stderr+=`systemctl: missing service name
`,1);case"status":{if(t){const n=i.getStatus(t);if(!n)return e.stderr+=`Unit ${t}.service could not be found.
`,4;const d=n.status==="active"?m(Date.now()-n.startTime):"n/a";e.stdout+=`● ${t}.service - ${n.config.description||t}
`,e.stdout+=`   Loaded: loaded (/etc/services/${t}.conf)
`,e.stdout+=`   Active: ${l(n.status)} since ${new Date(n.startTime).toLocaleString()}
`,e.stdout+=`  Process: ${n.pid}
`,e.stdout+=`   Uptime: ${d}
`,e.stdout+=` Restarts: ${n.restarts}
`;const a=i.getLogs(t,5);if(a.length>0){e.stdout+=`
Recent logs:
`;for(const o of a){const u=new Date(o.timestamp).toLocaleTimeString();e.stdout+=`  ${u} ${o.message}
`}}return n.status==="active"?0:3}return c(e)}case"list-units":return c(e);case"enable":case"disable":return t?(e.stdout+=`${r==="enable"?"Created":"Removed"} symlink for ${t}.service
`,0):(e.stderr+=`systemctl: missing service name
`,1);default:return e.stderr+=`systemctl: unknown command '${r}'
`,1}}};function c(e){const s=i.listUnits();if(s.length===0)return e.stdout+=`No services registered.
`,0;e.stdout+=`UNIT                          LOAD   ACTIVE   SUB     DESCRIPTION
`;for(const r of s){const t=(r.config.name+".service").padEnd(30),n="loaded".padEnd(7),d=r.status.padEnd(9),a=(r.status==="active"?"running":r.status==="failed"?"failed":"dead").padEnd(8),o=r.config.description||r.config.name;e.stdout+=`${t}${n}${d}${a}${o}
`}return e.stdout+=`
${s.length} loaded units listed.
`,0}function l(e){switch(e){case"active":return"active (running)";case"inactive":return"inactive (dead)";case"failed":return"failed";case"activating":return"activating";default:return e}}function m(e){const s=Math.floor(e/1e3);if(s<60)return`${s}s`;const r=Math.floor(s/60);return r<60?`${r}min ${s%60}s`:`${Math.floor(r/60)}h ${r%60}min`}export{f as systemctlCmd};
