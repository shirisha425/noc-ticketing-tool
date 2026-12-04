
const DB_KEYS = {
  tickets: "nocTickets",
  events: "nocEvents",
  incidents: "nocIncidents",
  changes: "nocChanges",
  problems: "nocProblems",
  assets: "nocAssets",
  articles: "nocArticles",
  users: "nocUsers"
};
function readStore(key, fallback=[]) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
}
function writeStore(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function getTickets() { return readStore(DB_KEYS.tickets); }
function saveTickets(items) { writeStore(DB_KEYS.tickets, items); }
function seedData() {
  if (!localStorage.getItem(DB_KEYS.tickets)) {
    const now=Date.now();
    saveTickets([
      {id:"NOC-00001",customerName:"ABC Technologies",contact:"Ravi Kumar",email:"ravi@example.com",mobile:"9876543210",location:"Bengaluru",category:"Service / Network",service:"Internet Connectivity",impact:"High",urgency:"High",priority:"P1",assignedTeam:"L2 Network Team",description:"Primary internet link is down.",status:"In Progress",createdAt:new Date(now-75*60000).toISOString(),slaApplicable:true,history:["Ticket created"]},
      {id:"NOC-00002",customerName:"XYZ Solutions",contact:"Anita Rao",email:"anita@example.com",mobile:"9876501234",location:"Yelahanka",category:"Infra - Power",service:"Power",impact:"Medium",urgency:"High",priority:"P2",assignedTeam:"L2 Infra Team",description:"Power fluctuation reported in server room.",status:"Assigned",createdAt:new Date(now-35*60000).toISOString(),slaApplicable:true,history:["Ticket created"]},
      {id:"NOC-00003",customerName:"Global Services",contact:"Mohan",email:"mohan@example.com",mobile:"9876500000",location:"Chennai",category:"Other Enquiry",service:"General Enquiry",impact:"Low",urgency:"Low",priority:"P4",assignedTeam:"Sales Queue",description:"Request for service information.",status:"New",createdAt:new Date(now-20*60000).toISOString(),slaApplicable:false,history:["Ticket created"]}
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.events)) writeStore(DB_KEYS.events,[
    {id:"EVT-1001",device:"CORE-RTR-01",severity:"Critical",message:"Core router connectivity lost",status:"Active",time:new Date().toISOString()},
    {id:"EVT-1002",device:"SW-BLR-04",severity:"Major",message:"Interface down",status:"Active",time:new Date(Date.now()-3600000).toISOString()},
    {id:"EVT-1003",device:"SRV-APP-02",severity:"Warning",message:"High CPU utilization",status:"Acknowledged",time:new Date(Date.now()-7200000).toISOString()}
  ]);
  if (!localStorage.getItem(DB_KEYS.incidents)) writeStore(DB_KEYS.incidents,[
    {id:"INC-1001",title:"Primary link outage",ticketId:"NOC-00001",severity:"Critical",owner:"L2 Network Team",status:"In Progress",createdAt:new Date().toISOString(),notes:"Investigating provider link."}
  ]);
  for (const k of [DB_KEYS.changes,DB_KEYS.problems,DB_KEYS.assets,DB_KEYS.articles,DB_KEYS.users]) {
    if (!localStorage.getItem(k)) writeStore(k,[]);
  }
}
function nextId(prefix, items) {
  const nums=items.map(x=>parseInt(String(x.id||"").replace(/\D/g,""),10)).filter(Number.isFinite);
  return prefix + String(Math.max(0,...nums)+1).padStart(5,"0");
}
function escapeHTML(v) {
  return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function fmtDate(v) { const d=new Date(v); return Number.isNaN(d.getTime())?"—":d.toLocaleString(); }
seedData();
