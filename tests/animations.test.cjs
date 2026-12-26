// Sin dependencias: node --test tests/animations.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script); // Comprueba también la sintaxis del resto de la página.
const context = vm.createContext({});
vm.runInContext(script.slice(script.indexOf('const WORKOUTS'),script.indexOf('// Calendario:')) + '\n' +
  script.slice(script.indexOf('function setSeg'),script.indexOf('function baseSvg')) + '\n' +
  script.slice(script.indexOf('function sideRig'),script.indexOf('function setPoint')) + '\n' +
  script.slice(script.indexOf('function setPoint'),script.indexOf('function limbFront')) + '\n' +
  script.slice(script.indexOf('function limbFront'),script.indexOf('function drawFront')) + '\n' +
  script.slice(script.indexOf('function drawFront'),script.indexOf('function positionPopover')) + '\n' +
  '\nthis.api = { WORKOUTS, EXERCISES, PATTERN_OF, PATTERNS, FIG, poseAt, limb, sideRig, limbFront, pullupFrontElbow, drawSide, drawFront };',context);
const {WORKOUTS,EXERCISES,PATTERN_OF,PATTERNS,FIG,poseAt,limb,sideRig,limbFront,pullupFrontElbow,drawSide,drawFront} = context.api;
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const near = (a,b,message) => assert.ok(Math.abs(a-b)<1e-6,`${message}: ${a} ≠ ${b}`);
const sample = (pat,t) => pat.sample ? pat.sample(t) : poseAt(pat.poses,t,pat.loop);

test('Cada ejercicio tiene una demostración y poses completas',()=>{
  for(const [name] of Object.values(EXERCISES).flat()) {
    const pat = PATTERNS[PATTERN_OF[name]];
    assert.ok(pat,name);
    assert.ok(pat.poses || pat.front,name);
    for(const list of [pat.poses,pat.front].filter(Boolean)) {
      assert.ok(list.every(p=>p.length===list[0].length && p.every(Number.isFinite)),name);
    }
  }
});
test('Los días de actividad completa enlazan un vídeo de YouTube',()=>{
  // Días que son una sesión entera (no una serie de ejercicios): deben llevar
  // un enlace válido al vídeo de la actividad. Descanso y semana de
  // preparación aeróbica son excepciones (no hay un vídeo concreto).
  const sinVideo = ['rest','aerobic'];
  for(const [key,w] of Object.entries(WORKOUTS)) {
    if(EXERCISES[key] || sinVideo.includes(key)) continue;
    assert.ok(w.video,`${key} debería tener vídeo`);
    assert.match(w.video,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  }
  // Y los que enlazan vídeo no deben tener lista de ejercicios.
  for(const [key,w] of Object.entries(WORKOUTS)) {
    if(w.video) assert.ok(!EXERCISES[key],`${key} no debería ser a la vez lista y vídeo`);
  }
});
test('IK conserva ambos huesos incluso para objetivos inalcanzables o coincidentes',()=>{
  for(const target of [[0,0],[100,0],[0,100],[-100,-100],[1,1]]) {
    const points = limb([0,0],target,15,14,-1);
    near(distance(points[0],points[1]),15,'brazo');
    near(distance(points[1],points[2]),14,'antebrazo');
  }
});
test('Esqueleto de longitud constante y coordenadas finitas durante cada ciclo',()=>{
  for(const [key,pat] of Object.entries(PATTERNS)) {
    if(!pat.poses) continue;
    for(let i=0;i<=240;i++) {
      const rig = sideRig(pat,sample(pat,i/240),i/240);
      near(distance(rig.hip,rig.sh),FIG.torso,key+' torso');
      for(const [name,lengths] of Object.entries({arm:[15,14],farArm:[15,14],leg:[19,19],farLeg:[19,19]})) {
        const points=rig[name];
        assert.ok(points.flat().every(Number.isFinite),key+' '+name);
        near(distance(points[0],points[1]),lengths[0],key+' '+name);
        near(distance(points[1],points[2]),lengths[1],key+' '+name);
      }
    }
  }
});
test('Flexiones: apoyos fijos y cadera alineada en todo el recorrido',()=>{
  for(const key of ['pushup','pushup_narrow','pushup_wide','pushup_diamond','pushup_decline']) {
    const pat=PATTERNS[key];
    for(let i=0;i<=100;i++) {
      const rig=sideRig(pat,sample(pat,i/100),i/100);
      near(distance(rig.arm[2],[75,114]),0,key+' mano');
      near(distance(rig.leg[2],[138,key==='pushup_decline'?94:114]),0,key+' pie');
      near(distance(rig.sh,rig.leg[2]),68,key+' alineación');
    }
  }
});
test('Curl y kickback: codo inmóvil; tijeras: rodillas extendidas',()=>{
  for(const key of ['curl','tri_kick','tri_over']) {
    const pat=PATTERNS[key],initial=sideRig(pat,sample(pat,0),0).arm[1];
    for(let i=0;i<100;i++) near(distance(sideRig(pat,sample(pat,i/100),i/100).arm[1],initial),0,key);
  }
  const pat=PATTERNS.scissors;
  for(let i=0;i<100;i++) for(const key of ['leg','farLeg']) {
    const leg=sideRig(pat,sample(pat,i/100),i/100)[key];
    near(distance(leg[0],leg[2]),38,key);
  }
});
test('Ciclos continuos, tiempos normalizados y copias independientes',()=>{
  for(const pat of Object.values(PATTERNS)) for(const list of [pat.poses,pat.front].filter(Boolean)) {
    assert.deepEqual(poseAt(list,0,pat.loop),poseAt(list,1,pat.loop));
    assert.deepEqual(poseAt(list,.5,pat.loop),poseAt(list,-.5,pat.loop));
    assert.notEqual(poseAt(list,0),list[0]);
  }
});
test('El esqueleto no salta al reiniciar el bucle',()=>{
  for(const [key,pat] of Object.entries(PATTERNS)) {
    if(!pat.poses) continue;
    const first=sideRig(pat,sample(pat,0),0);
    const last=sideRig(pat,sample(pat,1-1e-8),1-1e-8);
    for(const limb of ['arm','farArm','leg','farLeg']) for(let i=0;i<3;i++) {
      assert.ok(distance(first[limb][i],last[limb][i])<.01,key+' '+limb);
    }
  }
});
test('Ninguna articulación atraviesa el suelo',()=>{
  for(const [key,pat] of Object.entries(PATTERNS)){
    if(!pat.poses) continue;
    for(let i=0;i<=60;i++){
      const t=i/60;
      const rig=sideRig(pat,pat.sample?pat.sample(t):poseAt(pat.poses,t,pat.loop),t);
      for(const p of [rig.hip,rig.sh,rig.head,rig.arm[2],rig.arm[1],rig.leg[2],rig.leg[1],rig.farArm[2],rig.farLeg[2]]){
        assert.ok(p[1]<=117.6,key+' y='+p[1].toFixed(1));
      }
    }
  }
});
// Reproduce la proyección frontal (drawFront) sin DOM: devuelve los codos y
// las rodillas calculados por el IK para una pose frontal dada.
const norm2 = (x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d];};
function frontJoints(pat,t){
  const p = poseAt(pat.front,t,pat.loop);
  const hip=[p[0],p[1]], sh=[p[2],p[3]];
  const td = norm2(sh[0]-hip[0], sh[1]-hip[1]);
  const perp = [-td[1], td[0]];
  const shL=[sh[0]-perp[0]*FIG.shw, sh[1]-perp[1]*FIG.shw];
  const shR=[sh[0]+perp[0]*FIG.shw, sh[1]+perp[1]*FIG.shw];
  const hipL=[hip[0]-perp[0]*FIG.hipw, hip[1]-perp[1]*FIG.hipw];
  const hipR=[hip[0]+perp[0]*FIG.hipw, hip[1]+perp[1]*FIG.hipw];
  const handL=[p[4],p[5]], handR=[p[6],p[7]];
  const footL=[p[8],p[9]], footR=[p[10],p[11]];
  // Reproduce la lógica de brazos de drawFront: codo explícito (dominadas),
  // brazos extendidos en esquema cenital (flexiones) o IK normal.
  const explicitElbow = pat.frontElbow && pat.frontElbow(p);
  const straight = !explicitElbow && !!pat.frontStraightArms;
  const mid = (a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const leftArm = explicitElbow ? null : straight ? [mid(shL,handL),handL] : limbFront(shL,handL,hip[0],-1);
  const rightArm = explicitElbow ? null : straight ? [mid(shR,handR),handR] : limbFront(shR,handR,hip[0],1);
  const projectedLeg=(a,b,sign)=>limb(a,b,FIG.th,FIG.th,sign);
  const leftLeg = projectedLeg(hipL,footL,1);
  const rightLeg = projectedLeg(hipR,footR,-1);
  const elbowL = explicitElbow ? explicitElbow[0] : leftArm[1];
  const elbowR = explicitElbow ? explicitElbow[1] : rightArm[1];
  return { sh, shL, shR, handL, handR, midx:sh[0],
    elbowL, elbowR, kneeL: leftLeg[1], kneeR: rightLeg[1] };
}
// Producto vectorial 2D: ~0 si los tres puntos son colineales.
const cross2 = (a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
test('Dominadas frontales: brazo extendido alineado y codo que baja en vertical',()=>{
  for(const key of ['pullup_wide','pullup_closed','chinup','pullup_switch','pullup_corncob']) {
    const pat = PATTERNS[key];
    if(!pat.front) continue;
    const hang = frontJoints(pat,0);
    const top = frontJoints(pat,.5);
    for(const [el,sh,hand] of [['elbowL','shL','handL'],['elbowR','shR','handR']]) {
      // Colgado con el brazo extendido: hombro, codo y mano colineales.
      assert.ok(Math.abs(cross2(hang[sh],hang[el],hang[hand]))<.01,
        `${key} ${el} colgado debe alinearse con la mano`);
      near(distance(hang[sh],hang[el]),FIG.ua,`${key} ${el} longitud del brazo`);
      // Arriba: el codo queda por debajo del hombro y de la barra, con la x
      // fija en el hombro (la flexión es en el eje z, sin desplazamiento
      // lateral) y a la altura del hombro.
      assert.ok(top[el][1] > top.sh[1]+1, `${key} ${el} arriba debe quedar por debajo del hombro`);
      assert.ok(top[el][1] > 18, `${key} ${el} arriba debe quedar por debajo de la barra`);
      near(top[el][0], top.sh[0] + (el==='elbowL' ? -FIG.shw : FIG.shw), `${key} ${el} x fija`);
      // Durante todo el recorrido el codo no cruza la línea media del tronco.
      for(let i=0;i<=40;i++) {
        const j = frontJoints(pat,i/40);
        if(el==='elbowL') assert.ok(j[el][0] <= j.midx+1, `${key} t=${i/40} ${el} cruza`);
        else assert.ok(j[el][0] >= j.midx-1, `${key} t=${i/40} ${el} cruza`);
      }
    }
  }
});
test('Esquema cenital de flexiones: hombro, codo y mano alineados',()=>{
  // En la vista «desde arriba» el brazo va extendido: la proyección debe ser
  // una recta hombro–codo–mano, sin quiebre, con la mano en el punto de apoyo.
  for(const key of ['pushup','pushup_wide','pushup_narrow','pushup_diamond']) {
    const pat = PATTERNS[key];
    if(!pat.front) continue;
    const j = frontJoints(pat,0);
    for(const [el,sh,hand] of [['elbowL','shL','handL'],['elbowR','shR','handR']]) {
      assert.ok(Math.abs(cross2(j[sh],j[el],j[hand]))<.01, `${key} ${el} debe alinearse`);
    }
  }
});
test('Dive-Bomber: la posición alta forma una V con brazos y piernas rectos',()=>{
  const pat = PATTERNS.dive_bomber;
  const rig = sideRig(pat, sample(pat,0), 0);
  // Brazos y piernas extendidos: los segmentos alcanzan su longitud máxima.
  assert.ok(distance(rig.arm[0],rig.arm[2]) > 28.5, 'brazo extendido');
  assert.ok(distance(rig.leg[0],rig.leg[2]) > 37, 'pierna extendida');
  // Tronco y brazo sobre la misma recta: la V tiene dos lados rectos que se
  // unen en la cadera, con las manos y los pies en el suelo.
  const sin = Math.abs(cross2(rig.hip,rig.sh,rig.arm[2]))/(FIG.torso*29);
  assert.ok(sin < .01, 'tronco y brazo alineados');
});
test('Remo inclinado (Heavy Pants / Lawnmowers): pies bajo la cadera y rodillas al frente',()=>{
  for(const key of ['row_bent','row_one']) {
    const pat = PATTERNS[key];
    for(const t of [0,.5,1]) {
      const rig = sideRig(pat, sample(pat,t), t);
      assert.ok(Math.abs(rig.leg[2][0]-rig.hip[0]) <= 8, `${key} pie bajo la cadera`);
      assert.ok(rig.leg[1][0] < rig.hip[0], `${key} rodilla semiflexionada hacia el frente`);
    }
  }
});
test('drawSide y drawFront no lanzan errores en ningún patrón ni vista',()=>{
  // Barrido de choque: reproduce la selección de vista y los tiempos de
  // toggleDemo/drawAnim contra un SVG simulado. Catchea regresiones como el
  // splice de la mano en los esquemas cenitales de brazo extendido.
  const makeR = () => new Proxy({}, {
    get(t,k){ if(!(k in t)) t[k] = { setAttribute() {}, style: {} }; return t[k]; },
  });
  let checked = 0;
  for(const [key,pat] of Object.entries(PATTERNS)) {
    for(const t of [0,.25,.5,.75,1]) {
      if(pat.poses && pat.view !== 'front') { drawSide(pat, sample(pat,t), makeR(), t); checked++; }
      if(pat.front) { drawFront(pat, pat.frontStatic ? pat.front[0] : poseAt(pat.front,t,pat.loop), makeR()); checked++; }
    }
  }
  assert.ok(checked > 100, 'barrido insuficiente: '+checked);
});
test('Vistas frontales: codos y rodillas no cruzan la línea media del tronco',()=>{
  for(const [key,pat] of Object.entries(PATTERNS)) {
    if(!pat.front || pat.frontStatic) continue;
    for(let i=0;i<=40;i++) {
      const t=i/40;
      const p = poseAt(pat.front,t,pat.loop);
      const sh = [p[2],p[3]], hip=[p[0],p[1]];
      const td = norm2(sh[0]-hip[0], sh[1]-hip[1]);
      if(Math.abs(td[0]) >= .3) continue; // solo troncos en vertical
      const j = frontJoints(pat,t);
      assert.ok(j.elbowL[0] <= j.midx+1, `${key} t=${t} codo izq cruza: ${j.elbowL}`);
      assert.ok(j.elbowR[0] >= j.midx-1, `${key} t=${t} codo der cruza: ${j.elbowR}`);
      assert.ok(j.kneeL[0] <= j.midx+1, `${key} t=${t} rodilla izq cruza: ${j.kneeL}`);
      assert.ok(j.kneeR[0] >= j.midx-1, `${key} t=${t} rodilla der cruza: ${j.kneeR}`);
    }
  }
});
test('No se confunden ejercicios diferentes ni se inventa material',()=>{
  assert.equal(PATTERN_OF['Congdon Locomotives'],'row_alt');
  assert.notEqual(PATTERN_OF['Hip Rock ‘N Roll'],PATTERN_OF['Pulse-Ups (Heels to Heaven)']);
  assert.notEqual(PATTERN_OF['V-Up Roll-Up'],PATTERN_OF['Wide Leg Sit-Ups']);
  assert.equal(PATTERNS.twist.prop,undefined);
  assert.equal(PATTERNS.twist.weight,undefined);
  assert.ok(PATTERNS.fly_row_press.poses.every(p=>p[3]<60));
});
