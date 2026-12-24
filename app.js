(() => {
  const scene = document.getElementById('treeScene');
  const canvas = document.getElementById('treeCanvas');
  const ctx = canvas.getContext('2d');
  const confettiCanvas = document.getElementById('confettiCanvas');
  const confettiCtx = confettiCanvas.getContext('2d');
  const finale = document.getElementById('finale');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  let seed = 20261224;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const foliage = Array.from({ length: 820 }, () => {
    const t = .035 + rand() * .94;
    const theta = rand() * TAU;
    const radius = t * (.48 + rand() * .52);
    return { t, theta, radius, size: .55 + rand() * 1.45, hue: rand(), phase: rand() * TAU };
  });
  const garland = Array.from({ length: 340 }, (_, i) => {
    const t = .07 + i / 340 * .84;
    return { t, theta: t * 8.6 * Math.PI + .65, radius: t * 1.035, size: .8 + rand() * 1.25, phase: rand() * TAU };
  });
  const ornaments = Array.from({ length: 23 }, (_, i) => {
    const t = .21 + (i / 23) * .71;
    return { t, theta: rand() * TAU, radius: t * 1.04, color: ['#f3c978','#f2a7a0','#ddf6dd','#d3d9fb'][i % 4], lit: false, x: 0, y: 0 };
  });
  const stars = Array.from({ length: 64 }, () => ({ x: rand(), y: rand() * .85, r: .4 + rand() * 1.1, phase: rand() * TAU }));
  const snow = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), speed: .1 + rand() * .45, drift: .3 + rand() * 1.4, size: .5 + rand() * 1.3 }));
  const bursts = [];
  let width = 0, height = 0, dpr = 1, angle = -.2, targetAngle = -.2, last = 0, litMode = true, collected = 0, shake = 0, finaleOpen = false, confetti = [], confettiFrame = 0;
  const countEl = document.getElementById('starCount');
  const fillEl = document.getElementById('progressFill');

  function resize() {
    const rect = scene.getBoundingClientRect();
    width = rect.width; height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = innerWidth, ch = innerHeight;
    confettiCanvas.width = Math.round(cw * dpr); confettiCanvas.height = Math.round(ch * dpr);
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion) draw(0);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(scene);
  addEventListener('resize', resize, { passive: true });

  function project(p) {
    const a = p.theta + angle;
    const x3 = Math.cos(a) * p.radius;
    const z = Math.sin(a) * p.radius;
    const scale = Math.min(width / 560, height / 660);
    const r = 203 * scale;
    const treeH = 494 * scale;
    const centerY = height * .495;
    return { x: width * .5 + x3 * r * (1 + z * .1), y: centerY + (p.t - .5) * treeH + z * 12 * scale, z, scale };
  }
  function glowCircle(x, y, radius, color, blur, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.fillStyle = color;
    ctx.beginPath();ctx.arc(x, y, radius, 0, TAU);ctx.fill();
    ctx.shadowBlur = 0;ctx.globalAlpha = 1;
  }
  function starShape(x, y, r, color) {
    ctx.save();ctx.translate(x, y);ctx.shadowColor = color;ctx.shadowBlur = r * 2.3;ctx.fillStyle = color;ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r * .37 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function draw(time) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const s = Math.min(width / 560, height / 660);
    const centerX = width * .5, centerY = height * .495;
    const treeTop = centerY - 247 * s, treeBottom = centerY + 247 * s;
    const flicker = t => .75 + .25 * Math.sin(time * .002 + t);

    for (const p of stars) {
      glowCircle(p.x * width, p.y * height, p.r * s, '#f4dda8', p.r * 4 * s, (.21 + .42 * flicker(p.phase)));
    }
    for (const flake of snow) {
      const y = ((flake.y + time * flake.speed * .000016) % 1) * height;
      const x = ((flake.x + Math.sin(time * .0006 + flake.y * 10) * flake.drift * .016) % 1) * width;
      glowCircle(x, y, flake.size * s, '#e8f7ec', 2 * s, .15 + .2 * flicker(flake.y));
    }

    const ground = ctx.createRadialGradient(centerX, treeBottom + 15*s, 5, centerX, treeBottom + 15*s, 230*s);
    ground.addColorStop(0, litMode ? 'rgba(188,166,93,.19)' : 'rgba(84,134,98,.12)');ground.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=ground;ctx.beginPath();ctx.ellipse(centerX,treeBottom+21*s,235*s,52*s,0,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(178,125,69,.55)';ctx.lineWidth=8*s;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(centerX,treeBottom-10*s);ctx.lineTo(centerX,treeBottom+34*s);ctx.stroke();

    const shakeX = shake > 0 ? Math.sin(time * .05) * shake * 4 * s : 0;
    ctx.save();ctx.translate(shakeX,0);
    const ordered = foliage.map(p => ({ p, pos: project(p) })).sort((a,b)=>a.pos.z-b.pos.z);
    for (const {p,pos} of ordered) {
      const front = (pos.z + 1) * .5;
      const green = p.hue < .3 ? '#82dca6' : p.hue < .72 ? '#3ca674' : '#badfa9';
      glowCircle(pos.x,pos.y,(p.size + front * .55) * s,green,(litMode?4:2)*s,(litMode?.22:.13)+front*(litMode?.48:.33));
    }
    for (const p of garland) {
      const pos=project(p),front=(pos.z+1)*.5;
      const alpha = (litMode ? .2 : .13) + front * (litMode ? .78 : .34);
      glowCircle(pos.x,pos.y,p.size*s*(.8+front*.5),litMode?'#ffdfa1':'#a9bf9d',litMode?9*s:3*s,alpha*flicker(p.phase));
    }
    for (const p of ornaments) {
      const pos=project(p);p.x=pos.x+shakeX;p.y=pos.y;
      const front=(pos.z+1)*.5;
      const r=(3.6+front*3.3+(p.lit?1.2:0))*s;
      glowCircle(pos.x,pos.y,r,p.lit?'#fff3c9':p.color,(p.lit?26:litMode?15:7)*s,(litMode?.58:.34)+front*.41);
      glowCircle(pos.x-r*.25,pos.y-r*.28,r*.22,'#ffffff',2*s,.65);
    }
    starShape(centerX,treeTop-8*s,19*s,litMode?'#ffe6a6':'#c7cba4');
    glowCircle(centerX,treeTop-8*s,2.5*s,'#ffffff',15*s,.92);
    ctx.restore();

    // Little presents anchor the tree to the winter floor.
    drawPresent(centerX-104*s,treeBottom+13*s,48*s,38*s,'#9d453d','#e6c08c');
    drawPresent(centerX+54*s,treeBottom+17*s,55*s,43*s,'#c7a875','#355d46');
    drawPresent(centerX-18*s,treeBottom+23*s,39*s,31*s,'#47735e','#ebc993');
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=reducedMotion?.045:.016;
      if(b.life<=0){bursts.splice(i,1);continue}
      for(let j=0;j<12;j++){
        const a=j*TAU/12+b.spin,dist=(1-b.life)*b.radius;
        glowCircle(b.x+Math.cos(a)*dist,b.y+Math.sin(a)*dist,(1+b.life)*s,'#ffedbd',9*s,b.life*.85);
      }
    }
    if(shake>0)shake=Math.max(0,shake-.055);
  }
  function drawPresent(x,y,w,h,box,ribbon){
    ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=12;ctx.fillStyle=box;ctx.fillRect(x-w/2,y-h,w,h);ctx.shadowBlur=0;
    ctx.fillStyle=ribbon;ctx.fillRect(x-w*.08,y-h,w*.16,h);ctx.fillRect(x-w/2,y-h*.75,w,h*.12);
    ctx.strokeStyle=ribbon;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x-w*.13,y-h,w*.13,h*.11,-.4,0,TAU);ctx.ellipse(x+w*.13,y-h,w*.13,h*.11,.4,0,TAU);ctx.stroke();ctx.restore();
  }
  function animate(time){
    if(time-last<28){requestAnimationFrame(animate);return}last=time;
    if(!reducedMotion){targetAngle+=.0009;angle+=(targetAngle-angle)*.035}
    draw(time);requestAnimationFrame(animate);
  }
  resize();requestAnimationFrame(animate);

  scene.addEventListener('pointermove', e=>{
    if(reducedMotion)return;
    const rect=scene.getBoundingClientRect();
    targetAngle+=( (e.clientX-rect.left)/rect.width-.5)*.008;
  });
  scene.addEventListener('pointerdown', e=>{
    const rect=scene.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    let nearest=null,best=Infinity;
    for(const p of ornaments){const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;nearest=p}}
    if(nearest && best<Math.max(33,width*.06)){
      bursts.push({x:nearest.x,y:nearest.y,life:1,radius:48+rand()*28,spin:rand()*TAU});
      if(!nearest.lit){nearest.lit=true;collected=Math.min(5,collected+1);countEl.innerHTML=`${collected} <em>/ 5</em>`;fillEl.style.width=`${collected*20}%`}
      if(collected===5)setTimeout(openFinale,650);
    }else if(y<height*.82){bursts.push({x,y,life:1,radius:35,spin:rand()*TAU})}
  });
  document.getElementById('shakeTree').addEventListener('click',()=>{
    shake=2.5;
    for(let i=0;i<7;i++)bursts.push({x:width*(.25+rand()*.5),y:height*(.2+rand()*.6),life:1,radius:34+rand()*35,spin:rand()*TAU});
    scene.scrollIntoView({block:'center',behavior:reducedMotion?'instant':'smooth'});
  });
  document.getElementById('lightSwitch').addEventListener('click', e=>{
    litMode=!litMode;
    e.currentTarget.innerHTML=`<span class="switch-icon" aria-hidden="true">${litMode?'◌':'✦'}</span> ${litMode?'切换灯光模式':'重新点亮彩灯'} <span aria-hidden="true">→</span>`;
    if(reducedMotion)draw(performance.now());
  });

  function openFinale(){
    if(finaleOpen)return;
    finaleOpen=true;finale.classList.add('open');finale.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
    document.getElementById('closeFinale').focus();
    confetti=Array.from({length:135},()=>({x:rand()*innerWidth,y:-rand()*innerHeight,vy:1+rand()*2.8,vx:(rand()-.5)*1.8,spin:rand()*TAU,spinSpeed:(rand()-.5)*.07,size:2+rand()*4,color:['#f2d69e','#f9f2d8','#afdab9','#dfa9a8'][Math.floor(rand()*4)]}));
    if(!confettiFrame)confettiFrame=requestAnimationFrame(drawConfetti);
  }
  function drawConfetti(){
    confettiCtx.clearRect(0,0,innerWidth,innerHeight);
    if(!finaleOpen){confettiFrame=0;return}
    for(const p of confetti){
      if(!reducedMotion){p.y+=p.vy;p.x+=p.vx+Math.sin(p.spin)*.6;p.spin+=p.spinSpeed}
      if(p.y>innerHeight+10){p.y=-10;p.x=rand()*innerWidth}
      confettiCtx.save();confettiCtx.translate(p.x,p.y);confettiCtx.rotate(p.spin);confettiCtx.globalAlpha=.6;confettiCtx.fillStyle=p.color;confettiCtx.fillRect(-p.size/2,-p.size/2,p.size,p.size*2);confettiCtx.restore();
    }
    confettiFrame=requestAnimationFrame(drawConfetti);
  }
  function closeFinale(){finaleOpen=false;finale.classList.remove('open');finale.setAttribute('aria-hidden','true');document.body.style.overflow='';document.getElementById('revealWish').focus()}
  document.getElementById('openGift').addEventListener('click',openFinale);
  document.getElementById('revealWish').addEventListener('click',openFinale);
  document.getElementById('closeFinale').addEventListener('click',closeFinale);
  document.getElementById('againButton').addEventListener('click',()=>{
    closeFinale();scene.scrollIntoView({block:'center',behavior:reducedMotion?'instant':'smooth'});
    shake=2.5;
    for(let i=0;i<12;i++)bursts.push({x:width*(.2+rand()*.6),y:height*(.15+rand()*.65),life:1,radius:45+rand()*40,spin:rand()*TAU});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&finaleOpen)closeFinale()});
  finale.addEventListener('click',e=>{if(e.target===finale)closeFinale()});
})();
