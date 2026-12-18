(() => {
  'use strict';
  const D = window.PROJECT_DATA;
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hash = (s) => {
    const chars = Array.from(s).map(c => c.codePointAt(0));
    const h1 = chars.reduce((x, c) => x + c, 0) % 32;
    const h2 = chars.reduce((x, c, i) => x + (i + 1) * c, 0) % 32;
    return [h1, h2, (h1 + 3 * h2 + 1) % 32];
  };
  const lines = (value) => value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const showError = (id, message) => { $(id).textContent = message; $(id).classList.add('error'); };
  const showSuccess = (id, message) => { $(id).textContent = message; $(id).classList.remove('error'); };

  const menuButton = $('menuButton');
  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    $('navLinks').classList.toggle('open', open);
  });
  document.querySelectorAll('#navLinks a').forEach(link => link.addEventListener('click', () => {
    menuButton?.setAttribute('aria-expanded', 'false');
    $('navLinks').classList.remove('open');
  }));
  const navAnchors = [...document.querySelectorAll('#navLinks a')];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(x => x.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
      if (!visible) return;
      navAnchors.forEach(a => {
        const current = a.hash === `#${visible.target.id}`;
        a.classList.toggle('active', current);
        if (current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-18% 0px -68% 0px', threshold: [0, .2, .5] });
    document.querySelectorAll('main section[id]').forEach(section => observer.observe(section));
  }

  // Bloom: the user can replace the incoming reading IDs and query any code.
  let bloomItems = [...D.bf.items];
  let bloomStep = 0;
  function bloomRender() {
    const bits = Array(32).fill(0), recent = new Set();
    bloomItems.slice(0, bloomStep).forEach(id => hash(id).forEach(i => { bits[i] = 1; recent.add(i); }));
    $('bloomBits').innerHTML = bits.map((v,i) => `<span class="bit ${v?'on':''} ${v&&recent.has(i)&&bloomStep?'active':''}" aria-label="Casilla ${i}: ${v?'encendida':'apagada'}"><small>${i}</small><br>${v}</span>`).join('');
    if (!bloomStep) $('bloomStatus').textContent = `Todavía no se han guardado lecturas. Pulsa “Insertar siguiente” para simular que llega el primer código de la lista.`;
    else $('bloomStatus').textContent = `Lectura ${bloomStep} de ${bloomItems.length}: ${bloomItems[bloomStep-1]}. Se encendieron las casillas ${hash(bloomItems[bloomStep-1]).join(', ')}; si vuelve a llegar este código, esas marcas avisan que hay que buscarlo en el registro.`;
    if (bloomStep === bloomItems.length && bloomStep) $('bloomStatus').textContent += ' Ya se cargaron todas las lecturas de la lista.';
    $('bloomPrev').disabled = bloomStep === 0;
    $('bloomNext').disabled = bloomStep === bloomItems.length;
  }
  $('bloomLoad').addEventListener('click', () => {
    const next = lines($('bloomItemsInput').value);
    if (!next.length || next.length > 100) return showError('bloomLoadStatus','Escribe entre 1 y 100 códigos, uno por línea.');
    if (new Set(next).size !== next.length) return showError('bloomLoadStatus','Hay códigos repetidos en la lista. Deja cada código una sola vez para distinguir las nuevas llegadas.');
    bloomItems = next; bloomStep = 0;
    showSuccess('bloomLoadStatus',`Lista cargada: ${next.length} lecturas. Avanza para marcar cada código.`);
    $('bloomResult').textContent = 'Avanza las llegadas y luego revisa un código.';
    bloomRender();
  });
  $('bloomNext').addEventListener('click', () => { bloomStep = Math.min(bloomStep + 1, bloomItems.length); bloomRender(); });
  $('bloomPrev').addEventListener('click', () => { bloomStep = Math.max(bloomStep - 1, 0); bloomRender(); });
  $('bloomReset').addEventListener('click', () => { bloomStep = 0; $('bloomResult').textContent='Avanza las llegadas y luego revisa un código.'; bloomRender(); });
  $('bloomCheck').addEventListener('click', () => {
    const id = $('bloomInput').value.trim();
    if (!id) return $('bloomResult').textContent='Escribe el código de lectura que quieres consultar.';
    if (!bloomStep) return $('bloomResult').textContent='Primero inserta al menos una lectura: todavía no hay datos en el registro de esta demostración.';
    const active = Array(32).fill(0);
    bloomItems.slice(0,bloomStep).forEach(x => hash(x).forEach(i => { active[i]=1; }));
    const positions = hash(id), maybe = positions.every(i => active[i]===1), exact = bloomItems.slice(0,bloomStep).includes(id);
    const explanation = maybe
      ? exact ? 'Las marcas y el registro completo confirman que esta lectura ya llegó; no se cuenta por segunda vez.' : 'Las marcas sugieren que pudo llegar antes, pero el registro completo no la encuentra. Es nueva y no debe descartarse.'
      : 'Al menos una marca está apagada: esta lectura no está entre las ya guardadas y puede registrarse.';
    $('bloomResult').textContent=`${id}: se revisaron las casillas ${positions.join(', ')}. ${explanation}`;
  });
  bloomRender();

  // Job scheduling: edit the task list, deadlines and priority values.
  const defaultJobs = [...D.jobs];
  $('jobsInput').value = defaultJobs.map(j => `${j.id} | ${j.name} | ${j.deadline} | ${j.reward}`).join('\n');
  let orderedJobs = [], jobTrace = [], maxDeadline = 0, jobStep = 0;
  function schedule(jobs) {
    const sorted = [...jobs].sort((a,b) => b.reward-a.reward || a.id.localeCompare(b.id));
    const max = Math.max(...sorted.map(j=>j.deadline));
    const slots = Array(max).fill(null);
    const trace = sorted.map(job => {
      const tried=[];
      for(let t=Math.min(job.deadline,max)-1;t>=0;t--){tried.push(t+1);if(!slots[t]){slots[t]=job;return {job,tried,slot:t+1,accepted:true};}}
      return {job,tried,slot:0,accepted:false};
    });
    return {sorted,max,trace};
  }
  function jobsRender() {
    const done=jobTrace.slice(0,jobStep), accepted=new Map(done.filter(x=>x.accepted).map(x=>[x.job.id,x.slot]));
    const rejected=new Set(done.filter(x=>!x.accepted).map(x=>x.job.id)), next=jobTrace[jobStep];
    $('jobsTable').innerHTML=orderedJobs.map(job=>{
      const slot=accepted.get(job.id), state=slot?`Asignada al turno ${slot}`:rejected.has(job.id)?'Sin turno disponible':'Pendiente';
      return `<tr class="${next?.job.id===job.id?'step-current':''}"><td>${esc(job.id)}</td><td>${esc(job.name)}</td><td>${job.deadline}</td><td>${job.reward}</td><td>${state}</td></tr>`;
    }).join('');
    const slots=Array(maxDeadline).fill(null);
    done.filter(x=>x.accepted).forEach(x=>slots[x.slot-1]=x.job);
    $('jobSlots').innerHTML=slots.map((job,i)=>`<div class="slot ${job?'filled':''}"><small>Turno ${i+1}</small>${job?`<b>${esc(job.id)}</b><span>${esc(job.name)}</span><span>${job.reward} puntos de prioridad</span>`:'Disponible'}</div>`).join('');
    const total=done.filter(x=>x.accepted).reduce((s,x)=>s+x.job.reward,0);
    $('jobTotal').textContent=`Puntos de prioridad de las tareas ubicadas: ${total}.`;
    if(!jobStep) $('jobStatus').textContent=`La cuadrilla tiene ${maxDeadline} turnos en esta simulación. Se empieza por “${jobTrace[0].job.name}”, prioridad ${jobTrace[0].job.reward}, que debe terminar a más tardar en el turno ${jobTrace[0].job.deadline}.`;
    else {
      const last=done[done.length-1], tried=last.tried.map(n=>`turno ${n}`).join(', luego ');
      $('jobStatus').textContent=last.accepted
        ? `“${last.job.name}” (${last.job.id}) tiene prioridad ${last.job.reward} y plazo ${last.job.deadline}. Se revisó ${tried}; se reserva el turno ${last.slot} para que la cuadrilla pueda atenderla a tiempo.`
        : `“${last.job.name}” (${last.job.id}) tiene prioridad ${last.job.reward} y plazo ${last.job.deadline}, pero ${tried} ya estaban ocupados. Queda pendiente: el algoritmo no decide que la tarea sea innecesaria; una persona puede reprogramarla o ajustar prioridades.`;
      if(jobStep===jobTrace.length) $('jobStatus').textContent+=` Resultado de esta lista: ${accepted.size} de ${jobTrace.length} órdenes ubicadas; ${total} puntos de prioridad.`;
    }
    $('jobsPrev').disabled=jobStep===0; $('jobsNext').disabled=jobStep===jobTrace.length;
  }
  $('jobsLoad').addEventListener('click',()=>{
    const parsed=[];
    for(const [i,line] of lines($('jobsInput').value).entries()){
      const p=line.split('|').map(x=>x.trim()), deadline=Number(p[2]), reward=Number(p[3]);
      if(p.length!==4||!p[0]||!p[1]||!Number.isInteger(deadline)||deadline<1||deadline>20||!Number.isFinite(reward)||reward<0) return showError('jobsLoadStatus',`Revisa la línea ${i+1}: usa código | tarea | turno límite (1–20) | prioridad (0 o mayor).`);
      parsed.push({id:p[0],name:p[1],deadline,reward});
    }
    if(!parsed.length||parsed.length>40) return showError('jobsLoadStatus','Escribe entre 1 y 40 órdenes.');
    if(new Set(parsed.map(j=>j.id)).size!==parsed.length) return showError('jobsLoadStatus','Cada orden necesita un código distinto.');
    ({sorted:orderedJobs,max:maxDeadline,trace:jobTrace}=schedule(parsed)); jobStep=0;
    showSuccess('jobsLoadStatus',`Se cargaron ${parsed.length} órdenes. La tabla muestra el nuevo orden y la asignación.`); jobsRender();
  });
  $('jobsNext').addEventListener('click',()=>{jobStep=Math.min(jobStep+1,jobTrace.length);jobsRender();});
  $('jobsPrev').addEventListener('click',()=>{jobStep=Math.max(jobStep-1,0);jobsRender();});
  $('jobsReset').addEventListener('click',()=>{jobStep=0;jobsRender();});
  ({sorted:orderedJobs,max:maxDeadline,trace:jobTrace}=schedule(defaultJobs)); jobsRender();

  // Graph inputs use one undirected candidate connection per line: A | B | weight.
  const edgeText = edges => edges.map(e=>`${e.u} | ${e.v} | ${e.w}`).join('\n');
  $('kruskalInput').value=edgeText(D.fibEdges);
  $('primInput').value=edgeText(D.pipeEdges);
  function parseGraph(text) {
    const edges=[], seen=new Set(), nodeList=[];
    for(const [i,line] of lines(text).entries()){
      const p=line.split('|').map(x=>x.trim()), w=Number(p[2]);
      if(p.length!==3||!p[0]||!p[1]||p[0]===p[1]||!Number.isFinite(w)||w<0) throw new Error(`Revisa la línea ${i+1}: usa punto A | punto B | número de costo o longitud.`);
      const pair=[p[0],p[1]].sort((a,b)=>a.localeCompare(b)).join('\u0000');
      if(seen.has(pair)) throw new Error(`La línea ${i+1} repite una conexión. Deja una sola línea por par de puntos.`);
      seen.add(pair); edges.push({u:p[0],v:p[1],w});
      for(const n of [p[0],p[1]]) if(!nodeList.includes(n)) nodeList.push(n);
    }
    if(edges.length<1||edges.length>40||nodeList.length>12) throw new Error('Usa de 1 a 40 conexiones y hasta 12 puntos para que el dibujo se entienda.');
    return {nodes:nodeList,edges};
  }
  function makeKruskal(nodes,edges) {
    const parent=new Map(nodes.map(n=>[n,n]));
    const find=x=>{if(parent.get(x)!==x)parent.set(x,find(parent.get(x)));return parent.get(x);};
    const sorted=[...edges].sort((a,b)=>a.w-b.w||a.u.localeCompare(b.u)||a.v.localeCompare(b.v));
    const trace=sorted.map(e=>{
      const a=find(e.u),b=find(e.v);
      if(a!==b){parent.set(b,a);return {...e,decision:'Aceptar: conecta puntos separados'};}
      return {...e,decision:'Descartar: ya existe un camino'};
    });
    const selected=trace.filter(e=>e.decision.startsWith('Aceptar'));
    return {trace,selected,total:selected.reduce((s,e)=>s+e.w,0),components:nodes.length-selected.length};
  }
  function makePrim(nodes,edges,start) {
    const inside=new Set([start]), trace=[];
    while(inside.size<nodes.length){
      const candidates=edges.filter(e=>inside.has(e.u)!==inside.has(e.v))
        .sort((a,b)=>a.w-b.w||a.u.localeCompare(b.u)||a.v.localeCompare(b.v));
      if(!candidates.length) break;
      const e=candidates[0], from=inside.has(e.u)?e.u:e.v, to=inside.has(e.u)?e.v:e.u;
      inside.add(to); trace.push({...e,u:from,v:to,visited:[...inside],considered:candidates});
    }
    return {trace,inside:[...inside],unreachable:nodes.filter(n=>!inside.has(n)),total:trace.reduce((s,e)=>s+e.w,0)};
  }
  function coordsFor(nodes) {
    const coords={};
    nodes.forEach((node,i)=>{const a=-Math.PI/2+(2*Math.PI*i/nodes.length);coords[node]=[380+285*Math.cos(a),210+155*Math.sin(a)];});
    return coords;
  }
  function edgeKey(e){return `${[e.u,e.v].sort().join('\u0000')}\u0001${e.w}`;}
  const graphState={
    kruskal:{...parseGraph($('kruskalInput').value),step:0},
    prim:{...parseGraph($('primInput').value),step:0,start:$('primStart').value}
  };
  function graphData(mode){
    const s=graphState[mode];
    return mode==='kruskal'?{...s,...makeKruskal(s.nodes,s.edges)}:{...s,...makePrim(s.nodes,s.edges,s.start)};
  }
  function drawGraph(mode) {
    const isK=mode==='kruskal', s=graphData(mode), svg=$(isK?'kruskalGraph':'primGraph');
    const list=$(isK?'kruskalTrace':'primTrace'), status=$(isK?'kruskalStatus':'primStatus');
    const prev=$(`${mode}Prev`),next=$(`${mode}Next`), coords=coordsFor(s.nodes), step=s.step;
    const done=s.trace.slice(0,step), chosen=new Set(done.filter(e=>!isK||e.decision.startsWith('Aceptar')).map(edgeKey));
    const skipped=new Set(isK?done.filter(e=>!e.decision.startsWith('Aceptar')).map(edgeKey):[]);
    const ns='http://www.w3.org/2000/svg', el=(tag,attrs,parent)=>{const x=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,v));parent.appendChild(x);return x;};
    svg.replaceChildren();
    s.edges.forEach(edge=>{
      const [x1,y1]=coords[edge.u],[x2,y2]=coords[edge.v],key=edgeKey(edge),selected=chosen.has(key),discarded=skipped.has(key);
      el('line',{x1,y1,x2,y2,class:`edge ${selected?'selected':''} ${discarded?'discarded':''}`},svg);
      const label=el('text',{x:(x1+x2)/2,y:(y1+y2)/2-8,class:'edge-label'},svg);label.textContent=edge.w;
    });
    s.nodes.forEach(node=>{
      const [x,y]=coords[node],g=el('g',{class:`node ${!isK&&node===s.start?'source':''}`},svg);
      el('circle',{cx:x,cy:y,r:30},g); const label=el('text',{x,y},g);label.textContent=node.length>18?`${node.slice(0,17)}…`:node;
      const title=el('title',{},g);title.textContent=node;
    });
    list.innerHTML=s.trace.map((e,i)=>{
      const finished=i<step, accepted=isK?e.decision.startsWith('Aceptar'):true;
      const state=!finished?'Pendiente':accepted?'Se añade al trazado':'Se omite: ya hay conexión';
      const detail=isK?accepted?'Conecta dos grupos para llevar datos a otro punto.':'No añade un punto nuevo a la conexión básica.':`Se compararon ${e.considered.length} rutas que llegaban a puntos nuevos.`;
      return `<li class="${!finished?'':accepted?'chosen':'skip'}"><b>Paso ${i+1}.</b> ${esc(e.u)} – ${esc(e.v)} (${e.w}). <span>${state}</span><small>${detail}</small></li>`;
    }).join('');
    if(isK){
      if(!step) status.textContent=`Tus rutas conectan ${s.nodes.length} puntos de comunicación. Se probarán empezando por el menor costo que escribiste.`;
      else if(step===s.trace.length) status.textContent=s.components===1?`Con tus datos se conectan los ${s.nodes.length} puntos con ${s.selected.length} tramos. El costo relativo total es ${s.total}.`:`Con tus datos se forman ${s.components} grupos separados: faltan rutas para conectar toda la red. Los tramos elegidos suman ${s.total} unidades.`;
      else {const e=s.trace[step-1];status.textContent=e.decision.startsWith('Aceptar')?`Se añade fibra entre ${e.u} y ${e.v}: cuesta ${e.w} unidades relativas y une dos puntos que aún estaban separados, para que los datos puedan viajar entre ellos.`:`Se omite la ruta ${e.u}–${e.v} (costo ${e.w}) porque ya existe otro camino entre esos puntos. Así no se paga dos veces por una conexión en este diseño básico; podría revisarse como respaldo aparte.`;}
    } else {
      if(!step&&s.trace.length) status.textContent=`Se parte de “${s.start}”. En cada turno se comparan las conexiones que salen de los puntos ya alcanzados y se agrega la más corta que llega a uno nuevo.`;
      else if(step===s.trace.length) status.textContent=s.unreachable.length?`Desde “${s.start}” solo se alcanza ${s.inside.length} de ${s.nodes.length} puntos. No hay tuberías candidatas hacia: ${s.unreachable.join(', ')}.`:`Desde “${s.start}” se alcanzan todos los puntos con ${s.trace.length} tramos. Su longitud sumada es ${s.total} unidades de las que ingresaste.`;
      else {const e=s.trace[step-1], choices=e.considered.slice(0,4).map(x=>`${x.u}–${x.v}: ${x.w}`).join('; ');status.textContent=`Para incorporar ${e.v}, se compararon estas rutas disponibles: ${choices}. Se elige ${e.u}–${e.v} (${e.w}) porque es la más corta que alcanza un punto todavía sin tubería en el dibujo.`;}
    }
    prev.disabled=step===0;next.disabled=step===s.trace.length;
  }
  function setGraph(mode,nodes,edges,start=''){
    graphState[mode]={nodes,edges,step:0,start};
    if(mode==='kruskal') $('kruskalInput').value=edgeText(edges);
    else {$('primInput').value=edgeText(edges);$('primStart').value=start;}
    drawGraph(mode);
  }
  $('kruskalLoad').addEventListener('click',()=>{
    try{const g=parseGraph($('kruskalInput').value);setGraph('kruskal',g.nodes,g.edges);showSuccess('kruskalLoadStatus',`Se recalculó la red con ${g.nodes.length} puntos y ${g.edges.length} rutas.`);}
    catch(e){showError('kruskalLoadStatus',e.message);}
  });
  $('primLoad').addEventListener('click',()=>{
    try{const g=parseGraph($('primInput').value),start=$('primStart').value.trim()||g.nodes[0];if(!g.nodes.includes(start))throw new Error(`El punto de partida “${start}” no aparece en tus conexiones.`);setGraph('prim',g.nodes,g.edges,start);showSuccess('primLoadStatus',`Se recalculó desde “${start}” con ${g.nodes.length} puntos y ${g.edges.length} rutas.`);}
    catch(e){showError('primLoadStatus',e.message);}
  });
  for(const mode of ['kruskal','prim']){
    $(`${mode}Prev`).addEventListener('click',()=>{graphState[mode].step=Math.max(0,graphState[mode].step-1);drawGraph(mode);});
    $(`${mode}Next`).addEventListener('click',()=>{graphState[mode].step=Math.min(graphData(mode).trace.length,graphState[mode].step+1);drawGraph(mode);});
    $(`${mode}Reset`).addEventListener('click',()=>{graphState[mode].step=0;drawGraph(mode);});
    drawGraph(mode);
  }
})();
