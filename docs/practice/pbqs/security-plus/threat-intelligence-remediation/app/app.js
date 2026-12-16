'use strict';

const byId = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[role="tab"]')];
function activate(tab) {
  for (const item of tabs) {
    item.setAttribute('aria-selected', item === tab);
    item.tabIndex = item === tab ? 0 : -1;
    byId(item.getAttribute('aria-controls')).hidden = item !== tab;
  }
  tab.focus();
}
tabs.forEach((tab, i) => {
  tab.onclick = () => activate(tab);
  tab.onkeydown = event => {
    const next = { ArrowLeft: 1 - i, ArrowRight: 1 - i, Home: 0, End: 1 }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      activate(tabs[next]);
    }
  };
});
byId('return').onclick = () => activate(tabs[0]);

const initial = {
  web: {
    host: "WEB-01",
    local: "10.42.10.20",
    processes: {
      "718":  { pid: 718,  name: "rsyslogd",    user: "root",  path: "/usr/sbin/rsyslogd",          args: "-n", legitimate: true,  running: true, service: "rsyslog" },
      "911":  { pid: 911,  name: "sshd",       user: "root",  path: "/usr/sbin/sshd",              args: "sshd: root@pts/0", legitimate: true,  running: true, service: "sshd" },
      "1094": { pid: 1094, name: "nginx",      user: "nginx", path: "/usr/sbin/nginx",             args: "nginx: worker process", legitimate: true,  running: true, service: "nginx" },
      "1578": { pid: 1578, name: "portal-api", user: "portal",path: "/opt/portal/portal-api",      args: "--listen 10.42.10.20:5050", legitimate: true,  running: true, service: "portal-api" },
      "1740": { pid: 1740, name: "backup-agent",user: "backup",path: "/opt/backup/backup-agent",     args: "--target 192.0.2.60:443", legitimate: true,  running: true, service: "backup-agent" },
      "4821": { pid: 4821, name: "cachemon",   user: "root",  path: "/usr/local/bin/cachemon",     args: "--peer 198.51.100.77:443", legitimate: false, running: true, service: "cachemon" }
    },
    services: {
      "rsyslog":     { enabled: true, running: true, pid: 718 },
      "sshd":       { enabled: true, running: true, pid: 911 },
      "nginx":      { enabled: true, running: true, pid: 1094 },
      "portal-api": { enabled: true, running: true, pid: 1578 },
      "backup-agent": { enabled: true, running: true, pid: 1740 },
      "cachemon":   { enabled: true, running: true, pid: 4821 }
    },
    files: {
      "/usr/sbin/sshd": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 946080, modified: "Jun 11 09:12", malicious: false },
      "/usr/local/bin/cachemon": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 187424, modified: "Aug  9 21:07", malicious: true },
      "/usr/sbin/rsyslogd": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 774512, modified: "Jun 11 09:12", malicious: false },
      "/usr/sbin/nginx": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 1265360, modified: "Jun 18 08:11", malicious: false },
      "/opt/portal/portal-api": { exists: true, owner: "portal", group: "portal", mode: "-rwxr-x---", size: 8921440, modified: "Jul 22 14:33", malicious: false },
      "/opt/backup/backup-agent": { exists: true, owner: "backup", group: "backup", mode: "-rwxr-x---", size: 5120048, modified: "Jul 02 05:40", malicious: false }
    },
    connections: [
      { local: "0.0.0.0:22",         foreign: "0.0.0.0:*",              state: "LISTEN",      pid: 911 },
      { local: "10.42.10.20:443",    foreign: "0.0.0.0:*",              state: "LISTEN",      pid: 1094 },
      { local: "10.42.10.20:5050",   foreign: "0.0.0.0:*",              state: "LISTEN",      pid: 1578 },
      { local: "10.42.10.20:22",    foreign: "10.42.1.10:56002",     state: "ESTABLISHED", pid: 911 },
      { local: "10.42.10.20:443",   foreign: "198.51.100.24:53112",  state: "ESTABLISHED", pid: 1094 },
      { local: "10.42.10.20:443",   foreign: "192.0.2.88:49318",      state: "ESTABLISHED", pid: 1094 },
      { local: "10.42.10.20:443",   foreign: "203.0.113.144:50318",   state: "CLOSE_WAIT",  pid: 1094 },
      { local: "10.42.10.20:5050",  foreign: "10.42.20.15:8443",     state: "ESTABLISHED", pid: 1578 },
      { local: "10.42.10.20:44832", foreign: "10.42.40.8:6514",      state: "ESTABLISHED", pid: 718 },
      { local: "10.42.10.20:47214", foreign: "192.0.2.60:443",       state: "ESTABLISHED", pid: 1740 },
      { local: "10.42.10.20:48316", foreign: "198.51.100.77:443",    state: "ESTABLISHED", pid: 4821 },
      { local: "10.42.10.20:49108", foreign: "198.51.100.24:443",    state: "TIME_WAIT",   pid: null }
    ]
  },
  emr: {
    host: "EMR-01",
    local: "10.42.20.15",
    processes: {
      "801":  { pid: 801,  name: "node-exporter", user: "monitor",path: "/opt/monitor/node-exporter", args: "--web.listen-address=10.42.20.15:9100", legitimate: true,  running: true, service: "node-exporter" },
      "922":  { pid: 922,  name: "sshd",         user: "root",   path: "/usr/sbin/sshd",          args: "sshd: root@pts/0", legitimate: true,  running: true, service: "sshd" },
      "2021": { pid: 2021, name: "postgres",     user: "postgres",path: "/usr/bin/postgres",       args: "-D /var/lib/pgsql/data", legitimate: true,  running: true, service: "postgresql" },
      "2310": { pid: 2310, name: "emr-api",      user: "emr",    path: "/opt/emr/emr-api",         args: "--listen 10.42.20.15:8443", legitimate: true,  running: true, service: "emr-api" },
      "2488": { pid: 2488, name: "claims-agent", user: "claims", path: "/opt/claims/claims-agent", args: "--remote 192.0.2.45:443", legitimate: true,  running: true, service: "claims-agent" },
      "2677": { pid: 2677, name: "lab-interface",user: "lab",    path: "/opt/emr/lab-interface",   args: "--remote 10.42.25.30:2575", legitimate: true,  running: true, service: "lab-interface" },
      "3350": { pid: 3350, name: "emr-backup",   user: "backup", path: "/opt/backup/emr-backup",    args: "--target 198.51.100.60:443", legitimate: true,  running: true, service: "emr-backup" },
      "5174": { pid: 5174, name: "patient_sync", user: "root",   path: "/tmp/.patient_sync",       args: "--remote 203.0.113.91:9443", legitimate: false, running: true, service: null }
    },
    services: {
      "node-exporter": { enabled: true, running: true, pid: 801 },
      "sshd":         { enabled: true, running: true, pid: 922 },
      "postgresql":   { enabled: true, running: true, pid: 2021 },
      "emr-api":      { enabled: true, running: true, pid: 2310 },
      "claims-agent": { enabled: true, running: true, pid: 2488 },
      "lab-interface": { enabled: true, running: true, pid: 2677 },
      "emr-backup": { enabled: true, running: true, pid: 3350 }
    },
    files: {
      "/usr/sbin/sshd": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 946080, modified: "Jun 11 09:12", malicious: false },
      "/usr/bin/postgres": { exists: true, owner: "root", group: "root", mode: "-rwxr-xr-x", size: 8953040, modified: "Jul 12 06:10", malicious: false },
      "/tmp/.patient_sync": { exists: true, owner: "root", group: "root", mode: "-rwx------", size: 221816, modified: "Aug  9 21:10", malicious: true },
      "/opt/monitor/node-exporter": { exists: true, owner: "monitor", group: "monitor", mode: "-rwxr-x---", size: 21145120, modified: "Jul 12 06:10", malicious: false },
      "/opt/emr/emr-api": { exists: true, owner: "emr", group: "emr", mode: "-rwxr-x---", size: 11344112, modified: "Jul 19 10:04", malicious: false },
      "/opt/claims/claims-agent": { exists: true, owner: "claims", group: "claims", mode: "-rwxr-x---", size: 4296112, modified: "Jul 05 16:27", malicious: false },
      "/opt/emr/lab-interface": { exists: true, owner: "lab", group: "lab", mode: "-rwxr-x---", size: 6832128, modified: "Jul 08 11:29", malicious: false },
      "/opt/backup/emr-backup": { exists: true, owner: "backup", group: "backup", mode: "-rwxr-x---", size: 9720368, modified: "Jul 02 05:42", malicious: false }
    },
    connections: [
      { local: "0.0.0.0:22",         foreign: "0.0.0.0:*",             state: "LISTEN",      pid: 922 },
      { local: "10.42.20.15:5432",   foreign: "0.0.0.0:*",             state: "LISTEN",      pid: 2021 },
      { local: "10.42.20.15:8443",   foreign: "0.0.0.0:*",             state: "LISTEN",      pid: 2310 },
      { local: "10.42.20.15:9100",   foreign: "0.0.0.0:*",             state: "LISTEN",      pid: 801 },
      { local: "10.42.20.15:22",    foreign: "10.42.1.10:56018",    state: "ESTABLISHED", pid: 922 },
      { local: "10.42.20.15:5432",  foreign: "10.42.30.12:45120",   state: "ESTABLISHED", pid: 2021 },
      { local: "10.42.20.15:8443",  foreign: "10.42.10.20:5050",    state: "ESTABLISHED", pid: 2310 },
      { local: "10.42.20.15:52481", foreign: "192.0.2.45:443",      state: "ESTABLISHED", pid: 2488 },
      { local: "10.42.20.15:53011", foreign: "10.42.25.30:2575",    state: "ESTABLISHED", pid: 2677 },
      { local: "10.42.20.15:54403", foreign: "198.51.100.60:443",   state: "ESTABLISHED", pid: 3350 },
      { local: "10.42.20.15:54472", foreign: "203.0.113.91:9443",   state: "ESTABLISHED", pid: 5174 },
      { local: "10.42.20.15:55108", foreign: "10.42.40.20:443",     state: "TIME_WAIT",   pid: null },
      { local: "10.42.20.15:8443",  foreign: "10.42.10.21:50612",    state: "CLOSE_WAIT",  pid: 2310 }
    ]
  }
};

const banners = {
  web: "Riverside Regional Health secure console\nWEB-01 | Linux 4.18 | 10.42.10.20\nRestricted command set. Type help for available commands.\n",
  emr: "Riverside Regional Health secure console\nEMR-01 | Linux 4.18 | 10.42.20.15\nRestricted command set. Type help for available commands.\n"
};

const histories = { web: [], emr: [] };
const historyIndexes = { web: 0, emr: 0 };
const drafts = { web: "", emr: "" };
const outputs = { web: [], emr: [] };
let state = structuredClone(initial);
let focusedWindow = null;

// User-entered service names and paths must refer to this host's own inventory.
function lookup(inventory, key) {
  return Object.hasOwn(inventory, key) ? inventory[key] : null;
}

function invalidateResults() {
  byId("results").hidden = true;
  byId("checks").replaceChildren();
  byId("score-number").textContent = "";
  byId("score-copy").textContent = "";
  byId("score-banner").className = "score-banner";
}

function update(record, key, value) {
  if (record[key] === value) return;
  record[key] = value;
  invalidateResults();
}

function setRunning(server, process, running) {
  update(process, "running", running);
  if (process.service) update(server.services[process.service], "running", running);
}

function visibleProcess(server, pid) {
  const process = server.processes[String(pid)];
  return process && process.running ? process : null;
}

function netstat(server, flags) {
  const showAll = flags.includes("a");
  const showOwner = flags.includes("o") || flags.includes("p");
  const lines = [
    showAll ? "Active Internet connections (servers and established)" : "Active Internet connections",
    "Proto Recv-Q Send-Q Local Address     Foreign Address     State" + (showOwner ? "       PID/Program name" : "")
  ];
  if (flags.includes("o")) {
    lines.unshift("Simulator alias: -o shows owners here. Linux uses -p for owners and -o for timers.");
  }
  server.connections.forEach(connection => {
    if (!showAll && connection.state === "LISTEN") return;
    const process = connection.pid === null ? null : visibleProcess(server, connection.pid);
    if (connection.pid !== null && !process) return;
    const local = connection.local.padEnd(17);
    const foreign = connection.foreign.padEnd(19);
    const status = connection.state.padEnd(11, " ");
    const owner = process ? `${process.pid}/${process.name}` : "-";
    lines.push(showOwner
      ? `tcp        0      0 ${local} ${foreign} ${status} ${owner}`
      : `tcp        0      0 ${local} ${foreign} ${connection.state}`);
  });
  return lines.join("\n");
}

function psOutput(process) {
  if (!process || !process.running) return "error: process not found";
  return [
    "UID          PID    PPID  C STIME TTY          TIME CMD",
    `${process.user.padEnd(10, " ")} ${String(process.pid).padStart(6, " ")}       1  0 Aug09 ?        00:00:12 ${process.path} ${process.args}`
  ].join("\n");
}

function lsofOutput(server, process) {
  if (!process || !process.running) return "lsof: no process found";
  const file = server.files[process.path];
  const identity = `${process.name.padEnd(14)} ${String(process.pid).padStart(5)} ${process.user.padEnd(8)}`;
  const lines = [
    "COMMAND          PID USER     FD   TYPE NAME",
    `${identity} txt  REG  ${process.path}${file.exists ? "" : " (deleted)"}`
  ];
  server.connections.filter(socket => socket.pid === process.pid).forEach((socket, index) => {
    const peer = socket.state === "LISTEN" ? "" : "->" + socket.foreign;
    lines.push(`${identity} ${String(index + 3).padStart(2)}u  IPv4 TCP ${socket.local}${peer} (${socket.state})`);
  });
  return lines.join("\n");
}

function serviceLine(name, service) {
  const status = service.running ? `running (pid ${service.pid})` : "stopped";
  return `${name} is ${status}`;
}

function chkLine(name, service) {
  const mid = service.enabled ? "on " : "off";
  return `${name.padEnd(14, " ")} 0:off   1:off   2:${mid}    3:${mid}    4:${mid}    5:${mid}    6:off`;
}

function listFile(file, path) {
  return `${file.mode} 1 ${file.owner} ${file.group} ${String(file.size).padStart(8, " ")} ${file.modified} ${path}`;
}

function helpText() {
  return [
    "Case-sensitive commands · replace <placeholders> with values",
    "netstat                 numeric TCP connections",
    "netstat -p              include PID/program",
    "netstat -antp           include listeners (-a), numeric (-n), TCP (-t), owners (-p)",
    "Combine flags or separate them. -o is a simulator alias for -p. Linux -o shows timers.",
    "ps -fp <PID>            account and command line (also ps -p <PID>)",
    "lsof -p <PID>           executable (txt) and sockets",
    "ls -l <path>            file details or visible directory entries",
    "service <name> status   check a registered service",
    "service <name> stop     stop a service",
    "service <name> start    start a service",
    "chkconfig --list [name] list startup settings for all services or one",
    "chkconfig <name> off    disable automatic startup",
    "chkconfig <name> on     enable automatic startup",
    "kill -9 <PID>           force termination without cleanup (SIGKILL)",
    "rm <path>               remove one file, leaving running processes intact",
    "clear                   clear output, keeping history",
    "help or --help          display this guide"
  ].join("\n");
}

const syntax = {
  help: "help",
  clear: "clear",
  netstat: "netstat [-a] [-n] [-t] [-p] [-o]",
  ps: "ps -fp <PID> or ps -p <PID>",
  lsof: "lsof -p <PID>",
  ls: "ls -l <path>",
  kill: "kill -9 <PID>",
  service: "service <name> status|stop|start",
  chkconfig: "chkconfig --list [name] or chkconfig <name> on|off",
  rm: "rm <path>"
};

function parseCommand(hostKey, raw) {
  const server = state[hostKey];
  const command = raw.trim().replace(/\s+/g, " ");
  if (!command) return "";
  const verb = command.split(" ")[0];

  if (command === "help" || command === "--help") return helpText();
  if (command === "clear") return "__CLEAR__";

  if (verb === "netstat") {
    const tokens = command.split(" ").slice(1);
    const valid = tokens.every(token => /^-[antpo]+$/.test(token));
    if (!valid) return "usage: " + syntax.netstat;
    const flags = tokens.map(token => token.slice(1)).join("");
    return netstat(server, flags);
  }

  let match = command.match(/^ps\s+-f?p\s+(\d+)$/);
  if (match) return psOutput(server.processes[match[1]]);

  match = command.match(/^lsof\s+-p\s+(\d+)$/);
  if (match) return lsofOutput(server, server.processes[match[1]]);

  match = command.match(/^ls\s+-l\s+(\S+)$/);
  if (match) {
    const path = match[1];
    if (lookup(server.files, path)) {
      return server.files[path].exists ? listFile(server.files[path], path) : `ls: cannot access '${path}': No such file or directory`;
    }
    const dir = path.endsWith("/") ? path.slice(0, -1) : path;
    const entries = Object.entries(server.files).filter(([filePath]) => filePath.slice(0, filePath.lastIndexOf("/")) === dir);
    if (!entries.length) return `ls: cannot access '${path}': No such file or directory`;
    const visible = entries.filter(([filePath, file]) => file.exists && !filePath.split("/").pop().startsWith("."));
    return visible.map(([filePath, file]) => listFile(file, filePath.split("/").pop())).join("\n") || "total 0";
  }

  match = command.match(/^kill\s+-9\s+(\d+)$/);
  if (match) {
    const process = server.processes[match[1]];
    if (!process || !process.running) return `kill: (${match[1]}) - No such process`;
    setRunning(server, process, false);
    return "";
  }

  match = command.match(/^service\s+([a-z0-9_-]+)\s+(status|stop|start)$/);
  if (match) {
    const name = match[1];
    const action = match[2];
    const service = lookup(server.services, name);
    if (!service) return `${name}: unrecognized service`;
    const process = server.processes[String(service.pid)];
    if (action === "status") return serviceLine(name, service);
    if (action === "start" && !server.files[process.path].exists) {
      return `Starting ${name}: executable not found [FAILED]`;
    }
    setRunning(server, process, action === "start");
    return `${action === "start" ? "Starting" : "Stopping"} ${name}: [  OK  ]`;
  }

  match = command.match(/^chkconfig\s+--list(?:\s+([a-z0-9_-]+))?$/);
  if (match) {
    const name = match[1];
    if (name) return lookup(server.services, name) ? chkLine(name, server.services[name]) : `chkconfig: no registered service named ${name}`;
    return Object.entries(server.services).map(([serviceName, service]) => chkLine(serviceName, service)).join("\n");
  }

  match = command.match(/^chkconfig\s+([a-z0-9_-]+)\s+(off|on)$/);
  if (match) {
    const name = match[1];
    const service = lookup(server.services, name);
    if (!service) return `chkconfig: no registered service named ${name}`;
    update(service, "enabled", match[2] === "on");
    return "";
  }

  match = command.match(/^rm\s+(\S+)$/);
  if (match) {
    const path = match[1];
    const file = lookup(server.files, path);
    if (!file || !file.exists) return `rm: cannot remove '${path}': No such file or directory`;
    update(file, "exists", false);
    return "";
  }

  const usage = lookup(syntax, verb);
  return usage ? "usage: " + usage : `${verb}: command not available. Type help.`;
}

function runCommand(hostKey, raw) {
  const trimmed = raw.trim();
  if (!trimmed) return;
  drafts[hostKey] = "";
  histories[hostKey].push(trimmed);
  historyIndexes[hostKey] = histories[hostKey].length;
  const response = parseCommand(hostKey, trimmed);
  if (response === "__CLEAR__") {
    outputs[hostKey] = [];
  } else {
    outputs[hostKey].push({ command: trimmed, response });
  }
  renderTerminal(hostKey);
}

function renderTerminal(hostKey) {
  const output = byId(`${hostKey}-output`);
  const prompt = `root@${state[hostKey].host}:~#`;
  const session = outputs[hostKey].map(item => `${prompt} ${item.command}${item.response ? `\n${item.response}` : ""}`).join("\n");
  output.textContent = `${banners[hostKey]}${session ? `\n${session}\n` : ""}`;
  output.scrollLeft = 0;
  output.scrollTop = output.scrollHeight;
}

function evaluate() {
  const web = state.web;
  const emr = state.emr;
  const preserved = Object.values(state).every(server =>
    Object.values(server.processes).every(process => !process.legitimate || process.running) &&
    Object.values(server.services).every(service =>
      !server.processes[service.pid].legitimate || (service.running && service.enabled)) &&
    Object.values(server.files).every(file => file.malicious || file.exists)
  );
  return [
    { label: "WEB-01 malicious process and connection terminated", pass: !web.processes["4821"].running },
    { label: "WEB-01 malicious executable removed", pass: !web.files["/usr/local/bin/cachemon"].exists },
    { label: "EMR-01 malicious process and connection terminated", pass: !emr.processes["5174"].running },
    { label: "EMR-01 malicious executable removed", pass: !emr.files["/tmp/.patient_sync"].exists },
    { label: "Legitimate processes, services, startup settings and files preserved", pass: preserved }
  ];
}

function submit() {
  const checks = evaluate();
  const score = checks.filter(check => check.pass).length;
  const banner = byId("score-banner");
  const copy = byId("score-copy");
  byId("score-number").textContent = `${score} / ${checks.length}`;
  banner.className = `score-banner ${score === checks.length ? "pass" : "partial"}`;
  copy.textContent = score === checks.length
    ? "Both malicious processes have stopped. Their files are gone and legitimate operations are intact."
    : "Review the items marked incomplete. You can continue in either terminal and submit again.";
  const checksElement = byId("checks");
  checksElement.replaceChildren();
  checks.forEach(check => {
    const item = document.createElement("div");
    item.className = `check ${check.pass ? "ok" : "no"}`;
    item.textContent = (check.pass ? "Complete · " : "Incomplete · ") + check.label;
    checksElement.appendChild(item);
  });
  const results = byId("results");
  results.hidden = false;
  results.focus({ preventScroll: true });
  results.scrollIntoView({ block: "start" });
}

function reset() {
  state = structuredClone(initial);
  if (focusedWindow) toggleFocus(focusedWindow);
  invalidateResults();
  byId("results").querySelector("details").open = true;
  for (const host of Object.keys(state)) {
    outputs[host] = [];
    histories[host] = [];
    historyIndexes[host] = 0;
    drafts[host] = "";
    byId(host + "-input").value = "";
    renderTerminal(host);
  }
  document.querySelectorAll(".browser-search").forEach(input => { input.value = ""; });
  document.querySelectorAll(".listing, .ioc-row").forEach(row => row.classList.remove("hidden"));
  document.querySelectorAll(".browser-body").forEach(body => body.scrollTo(0, 0));
  byId("dark-search").focus();
}

function toggleFocus(key) {
  focusedWindow = focusedWindow === key ? null : key;
  document.querySelectorAll("[data-window]").forEach(panel => {
    const selected = panel.dataset.window === focusedWindow;
    panel.classList.toggle("focused", selected);
    panel.classList.toggle("dimmed", focusedWindow !== null && !selected);
    const button = panel.querySelector("[data-focus]");
    button.textContent = selected ? "×" : "□";
    button.title = selected ? "Restore all windows" : "Enlarge window";
    button.setAttribute("aria-label", selected ? "Restore all windows" : "Enlarge " + button.dataset.label);
  });
  document.querySelector(`[data-focus="${key}"]`).scrollIntoView({ block: "nearest" });
}

function wireSearch(inputId, selector, attribute) {
  byId(inputId).addEventListener("input", event => {
    const query = event.target.value.trim().toLowerCase();
    // Match a complete IP or a single status exactly so "active" excludes "inactive".
    const exact = /^(active|inactive|unknown|(?:\d+\.){3}\d+)$/.test(query);
    document.querySelectorAll(selector).forEach(row => {
      const fields = [...row.children].map(cell => cell.textContent.toLowerCase());
      const searchable = [row.dataset[attribute], ...fields].join(" ");
      const matches = exact ? searchable.split(/\s+/).includes(query) : searchable.includes(query);
      row.classList.toggle("hidden", !matches);
    });
  });
}

document.querySelectorAll("[data-terminal]").forEach(input => {
  input.addEventListener("keydown", event => {
    const hostKey = input.dataset.terminal;
    if (event.key === "Enter") {
      event.preventDefault();
      runCommand(hostKey, input.value);
      input.value = "";
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const history = histories[hostKey];
      const index = historyIndexes[hostKey];
      if (index === history.length) drafts[hostKey] = input.value;
      const step = event.key === "ArrowUp" ? -1 : 1;
      const next = Math.max(0, Math.min(history.length, index + step));
      historyIndexes[hostKey] = next;
      input.value = history[next] ?? drafts[hostKey];
    }
  });
});

document.querySelectorAll("[data-focus]").forEach(button => button.addEventListener("click", () => toggleFocus(button.dataset.focus)));
byId("submit").addEventListener("click", submit);
byId("reset").addEventListener("click", reset);
wireSearch("dark-search", "[data-dark-record]", "darkRecord");
wireSearch("ioc-search", "[data-ioc-record]", "iocRecord");

renderTerminal("web");
renderTerminal("emr");
