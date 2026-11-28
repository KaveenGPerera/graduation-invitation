(function(){
var body=document.body;
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ======================================================
   1. Realistic waving Union Jack (WebGL cloth shader)
   ====================================================== */
var fcv=document.getElementById('flagbg');
var UJ='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" width="2048" height="1024" preserveAspectRatio="none">'+
'<clipPath id="s"><path d="M0,0 v30 h60 v-30 z"/></clipPath>'+
'<clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>'+
'<g clip-path="url(#s)"><path d="M0,0 v30 h60 v-30 z" fill="#012169"/>'+
'<path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>'+
'<path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/>'+
'<path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/>'+
'<path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></g></svg>';

function makeTexture(cb){
  var img=new Image();
  img.onload=function(){
    var c=document.createElement('canvas');c.width=2048;c.height=1024;
    var x=c.getContext('2d');
    x.drawImage(img,0,0,2048,1024);
    // woven-cloth texture
    x.fillStyle='rgba(0,0,0,.07)';for(var i=0;i<2048;i+=3)x.fillRect(i,0,1,1024);
    x.fillStyle='rgba(255,255,255,.05)';for(var j=0;j<1024;j+=3)x.fillRect(0,j,2048,1);
    cb(c);
  };
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(UJ);
}

function fallback(tex){
  var s=Math.min(devicePixelRatio||1,2);
  fcv.width=innerWidth*s;fcv.height=innerHeight*s;
  var x=fcv.getContext('2d'),sa=fcv.width/fcv.height,fa=2,sw,sh;
  if(sa>fa){sw=2048;sh=2048/sa}else{sh=1024;sw=1024*sa}
  x.drawImage(tex,(2048-sw)/2,(1024-sh)/2,sw,sh,0,0,fcv.width,fcv.height);
}

function startFlag(tex){
  var gl=fcv.getContext('webgl')||fcv.getContext('experimental-webgl');
  if(!gl){fallback(tex);addEventListener('resize',function(){fallback(tex)});return}
  var vs='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var fs='precision highp float;uniform vec2 R;uniform float T;uniform sampler2D S;'+
  'float H(vec2 p){'+
  'float a=sin(p.x*3.1-T*1.5+p.y*1.1);'+
  'float b=sin(p.x*6.3-T*2.3-p.y*2.2)*.42;'+
  'float c=sin(p.x*1.6+T*.7+p.y*2.9)*.55;'+
  'float d=sin(p.x*11.0-T*3.1+p.y*4.0)*.12;'+
  'return a+b+c+d;}'+
  'void main(){'+
  'vec2 uv=gl_FragCoord.xy/R;float sa=R.x/R.y;'+
  'vec2 p=vec2(uv.x*sa,uv.y)*1.7;float e=.01;'+
  'float h=H(p);'+
  'float hx=(H(p+vec2(e,0.))-H(p-vec2(e,0.)))/(2.*e);'+
  'float hy=(H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e);'+
  'vec3 n=normalize(vec3(-hx*.085,-hy*.085,1.));'+
  'vec3 L=normalize(vec3(-.55,.45,.7));'+
  'float diff=dot(n,L);'+
  'float shade=.58+.62*diff;'+
  'float spec=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),22.)*.16;'+
  'float fa=2.;vec2 s=sa>fa?vec2(1.,fa/sa):vec2(sa/fa,1.);'+
  'vec2 t=(uv-.5)*s+.5;t+=n.xy*.03*s;t.y=1.-t.y;'+
  'vec3 col=texture2D(S,t).rgb*shade+spec;'+
  'col*=1.-.10*smoothstep(.3,1.,-h*.5);'+
  'gl_FragColor=vec4(col,1.);}';
  function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o}
  var pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){fallback(tex);return}
  gl.useProgram(pr);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  var uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T');
  function resize(){
    var s=Math.min(devicePixelRatio||1,1.5)*0.9;
    fcv.width=Math.max(2,Math.round(innerWidth*s));fcv.height=Math.max(2,Math.round(innerHeight*s));
    gl.viewport(0,0,fcv.width,fcv.height);gl.uniform2f(uR,fcv.width,fcv.height);
  }
  resize();addEventListener('resize',function(){resize();if(reduce)draw(3)});
  function draw(sec){gl.uniform1f(uT,sec);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(reduce){draw(3);return}
  function loop(now){draw(now/1000*0.85);requestAnimationFrame(loop)}
  requestAnimationFrame(loop);
}
makeTexture(startFlag);

/* ======================================================
   2. Confetti
   ====================================================== */
var cv=document.getElementById('conf'),cx=cv.getContext('2d'),parts=[],raf=0,t0=0;
function csize(){cv.width=innerWidth;cv.height=innerHeight}
csize();addEventListener('resize',csize);
function burst(){
  if(reduce)return;
  cx.clearRect(0,0,cv.width,cv.height);parts=[];
  var cols=['#ffffff','#c8102e','#2f5fd0','#e9d28f','#a8c8f5'];
  for(var i=0;i<120;i++){parts.push({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.6,w:5+Math.random()*6,h:8+Math.random()*8,vy:1.5+Math.random()*2.4,vx:-1+Math.random()*2,r:Math.random()*6,vr:-.15+Math.random()*.3,c:cols[i%cols.length]})}
  t0=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function tick(now){
  cx.clearRect(0,0,cv.width,cv.height);var alive=false;
  parts.forEach(function(p){p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;if(p.y<cv.height+20)alive=true;
    cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);cx.restore()});
  if(alive&&now-t0<9000)raf=requestAnimationFrame(tick);else cx.clearRect(0,0,cv.width,cv.height);
}

/* ======================================================
   3. Countdown
   ====================================================== */
var target=new Date('2026-12-04T00:00:00+05:30').getTime();
function pad(n){return n<10?'0'+n:''+n}
function count(){
  var ms=target-Date.now();if(ms<0)ms=0;
  var s=Math.floor(ms/1000);
  document.getElementById('d').textContent=Math.floor(s/86400);
  document.getElementById('h').textContent=pad(Math.floor(s%86400/3600));
  document.getElementById('m').textContent=pad(Math.floor(s%3600/60));
  document.getElementById('s').textContent=pad(s%60);
}
count();setInterval(count,1000);

/* ======================================================
   4. Logo fallback (if assets/logo.png is missing)
   ====================================================== */
var img=document.getElementById('logoImg'),fb=document.getElementById('logoFb');
function showFb(){img.hidden=true;fb.hidden=false}
img.addEventListener('error',showFb);
if(img.complete&&img.naturalWidth===0)showFb();

/* ======================================================
   5. Music  (assets/music.mp3, else built-in melody)
   ====================================================== */
var btn=document.getElementById('music');
var playing=false,audio=null,ac=null,seqTimer=0,master=null,step=0,useSynth=false;
var chords=[[261.63,329.63,392.00],[220.00,261.63,329.63],[174.61,220.00,261.63],[196.00,246.94,293.66]];
function note(f,when,dur,vol,type){
  var o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+0.05);g.gain.exponentialRampToValueAtTime(0.0001,when+dur);
  o.connect(g);g.connect(master);o.start(when);o.stop(when+dur+0.05);
}
function schedule(){
  var c=chords[Math.floor(step/8)%chords.length],now=ac.currentTime+0.05;
  if(step%8===0){c.forEach(function(f){note(f/2,now,3.2,0.05,'sine')})}
  note(c[step%3]*2,now,1.1,0.06,'triangle');
  if(step%4===2)note(c[(step+1)%3]*4,now,0.9,0.025,'sine');
  step++;
}
function startSynth(){
  useSynth=true;
  if(!ac){var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();master=ac.createGain();master.gain.value=0.9;master.connect(ac.destination)}
  if(ac.state==='suspended')ac.resume();
  clearInterval(seqTimer);schedule();seqTimer=setInterval(schedule,380);
}
function setBtn(on){btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',on?'true':'false')}
function startMusic(){
  playing=true;setBtn(true);
  if(!useSynth){
    if(!audio){audio=new Audio('assets/music.mp3');audio.loop=true;audio.volume=0.55;audio.addEventListener('error',function(){if(playing)startSynth()})}
    var p=audio.play();
    if(p&&p.catch)p.catch(function(){if(playing)startSynth()});
  }else startSynth();
}
function stopMusic(){
  playing=false;setBtn(false);
  if(audio)audio.pause();
  clearInterval(seqTimer);if(ac&&ac.state==='running')ac.suspend();
}
btn.addEventListener('click',function(){playing?stopMusic():startMusic()});

/* ======================================================
   6. Opening screen  (the tap that starts the music)
   ====================================================== */
var gate=document.getElementById('gate'),opened=false;
function openInvite(){
  if(opened)return;opened=true;
  startMusic();                       // allowed: this runs inside a user tap
  btn.classList.add('show');
  gate.classList.add('opening');
  body.style.setProperty('--b','1.1');
  body.classList.remove('locked');
  body.classList.add('go');
  setTimeout(function(){gate.style.display='none'},1800);
  setTimeout(burst,2600);
}
document.getElementById('open').addEventListener('click',openInvite);
document.getElementById('open').focus({preventScroll:true});

document.getElementById('replay').addEventListener('click',function(){
  window.scrollTo(0,0);
  body.classList.remove('go');void body.offsetWidth;
  body.style.setProperty('--b','0.1');
  body.classList.add('go');
  setTimeout(burst,1800);
});
})();
