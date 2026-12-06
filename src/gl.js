/*
 * Claude Wrapped — psychedelic backgrounds.
 * One WebGL2 fragment shader with several "scenes" (liquid marble, topographic
 * contours, sunburst, tunnel, lava, waves, op-art, moiré). Everything is drawn in
 * hard poster bands from a 5-colour palette. An optional "island" (a wobbly
 * superellipse with echo rings) gives the text a calm place to sit.
 */
(function (root) {
  'use strict';

  var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  var FRAG = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2 u_res; uniform float u_time; uniform int u_scene; uniform float u_seed;',
    'uniform vec3 u_pal[5]; uniform vec3 u_ink; uniform float u_line; uniform float u_grain;',
    'uniform vec4 u_isle; uniform float u_isleN; uniform vec3 u_isleCol; uniform float u_rings; uniform float u_ringW;',
    'uniform vec2 u_center; uniform float u_density;',
    'out vec4 outColor;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
    'vec3 pal(float i){int k=int(mod(i,5.));return u_pal[k];}',
    // hard poster bands with antialiased edges and an optional ink outline
    'vec3 bands(float x){float w=clamp(fwidth(x)*1.3,0.0005,.5);float i=floor(x),f=fract(x);',
    ' vec3 c=mix(pal(i),pal(i+1.),smoothstep(1.-w,1.,f));',
    ' float lw=u_line*w*2.2; float ln=1.-smoothstep(lw,lw+w,min(f,1.-f));',
    ' return mix(c,u_ink,ln*step(.001,u_line));}',
    'float marble(vec2 p,float t){',
    ' vec2 q=vec2(fbm(p+vec2(0.,t*.10)),fbm(p+vec2(5.2,1.3)-t*.08));',
    ' vec2 r=vec2(fbm(p+3.6*q+vec2(1.7,9.2)+t*.06),fbm(p+3.6*q+vec2(8.3,2.8)-t*.05));',
    ' return fbm(p+3.2*r);}',
    'void main(){',
    ' vec2 p=vec2(gl_FragCoord.x,u_res.y-gl_FragCoord.y)/u_res.x;',   // x:0..1, y:0..aspect (down)
    ' float t=u_time; vec2 s=vec2(u_seed*3.7,u_seed*1.9); float D=u_density;',
    ' vec2 d=p-u_center; float r=length(d); float a=atan(d.y,d.x);',
    ' vec3 col;',
    ' if(u_scene==0){', // liquid marble
    '  float v=marble(p*1.25+s,t); col=bands(v*9.*D+t*.12);',
    ' }else if(u_scene==1){', // topographic contours
    '  float h=fbm(p*1.5+s+t*.025)+.28*fbm(p*4.2-s+t*.03);',
    '  float x=h*5.*D; float w=fwidth(x)*1.3; float i=floor(x),f=fract(x);',
    '  col=mix(pal(i),pal(i+1.),smoothstep(1.-w,1.,f));',
    '  float y=h*30.*D; float wy=fwidth(y); float ln=1.-smoothstep(.06,.06+wy*1.5,abs(fract(y)-.5)*2.*.5);',
    '  col=mix(col,u_ink,ln*.85);',
    ' }else if(u_scene==2){', // sunburst
    '  float aa=a+.28*sin(r*7.-t*.6)+.08*sin(r*19.+t*.4);',
    '  float v=aa/6.28318*20.*D+t*.35; col=bands(v);',
    '  float rr=r*6.-t*.2; float k=smoothstep(.0,.02,abs(fract(rr)-.5)-.47); col=mix(col,u_ink,k*.0);',
    ' }else if(u_scene==3){', // tunnel
    '  float v=log(r+.03)*3.2*D-t*.28+.16*sin(a*6.+t*.4+r*7.)+.07*sin(a*14.-t*.7);',
    '  col=bands(v);',
    ' }else if(u_scene==4){', // lava lamp
    '  float f=0.;',
    '  for(int i=0;i<7;i++){float fi=float(i);',
    '   vec2 c=vec2(.5+.42*sin(t*.11*(1.+fi*.13)+fi*2.4+u_seed),.9+.85*sin(t*.09*(1.+fi*.17)+fi*1.7+u_seed*2.));',
    '   float rad=.10+.05*sin(fi*3.1+u_seed); vec2 e=p-c; f+=rad*rad/(dot(e,e)+.0008);}',
    '  col=bands(log(f+.02)*2.4*D+t*.05);',
    ' }else if(u_scene==5){', // groovy waves
    '  float v=p.y*4.4*D+.34*sin(p.x*6.283+t*.5+p.y*2.7)+.14*sin(p.x*17.-t*.8+p.y*5.)+.9*fbm(p*1.4+s+t*.04);',
    '  col=bands(v);',
    ' }else if(u_scene==6){', // op-art
    '  vec2 q=p+.11*vec2(fbm(p*2.2+s+t*.05),fbm(p*2.2-s-t*.05))-.055;',
    '  vec2 e=q-u_center; float b=1.+.9*exp(-dot(e,e)*5.); q=u_center+e/b;',
    '  vec2 g=q*7.*D; vec2 w=fwidth(g)*1.2; vec2 fg=fract(g);',
    '  vec2 sx=smoothstep(vec2(0.),w,fg)-smoothstep(vec2(.5),vec2(.5)+w,fg);',
    '  float c=sx.x+sx.y-2.*sx.x*sx.y;',
    '  float ring=floor(length(e)*5.-t*.12);',
    '  col=mix(pal(ring),pal(ring+2.),c);',
    ' }else{', // moiré rings
    '  vec2 c2=u_center+vec2(.34*cos(t*.13),.5*sin(t*.11));',
    '  float v=r*9.*D+.6*sin(length(p-c2)*16.-t*.5)+.5*fbm(p*2.+s);',
    '  col=bands(v-t*.2);',
    ' }',
    // island + echo rings
    ' if(u_isle.z>0.){',
    '  vec2 e=(p-u_isle.xy)/u_isle.zw; float n=u_isleN;',
    '  float sd=pow(pow(abs(e.x),n)+pow(abs(e.y),n),1./n)-1.;',
    '  float sc=min(u_isle.z,u_isle.w);',
    '  float ang=atan(e.y,e.x);',
    '  float wob=.020*sin(ang*5.+t*.6+u_seed)+.014*sin(ang*9.-t*.45)+.05*(fbm(p*2.6+s+t*.07)-.5);',
    '  float dist=sd*sc+wob*smoothstep(-.02,.10,sd*sc+.05);',
    '  float aw=fwidth(dist)*1.2;',
    '  float total=u_rings*u_ringW;',
    '  if(dist<total){',
    '   float x=dist/u_ringW; float i=floor(x); float f=fract(x); float w=aw/u_ringW;',
    '   vec3 rc=mix(pal(i+1.),pal(i+2.),smoothstep(1.-w,1.,f));',
    '   float lw=u_line*w*2.2; float ln=1.-smoothstep(lw,lw+w,min(f,1.-f)); rc=mix(rc,u_ink,ln*step(.001,u_line));',
    '   float edge=smoothstep(total-aw,total,dist);',
    '   col=mix(rc,col,edge);',
    '   float inside=1.-smoothstep(-aw,0.,dist);',
    '   col=mix(col,u_isleCol,inside);',
    '   if(u_line>.001){float o=1.-smoothstep(aw*u_line*1.6,aw*u_line*1.6+aw,abs(dist));col=mix(col,u_ink,o);}',
    '  }',
    ' }',
    ' float g=(hash(gl_FragCoord.xy+fract(u_seed)*91.)-.5)*u_grain;',
    ' col+=g; ',
    ' outColor=vec4(col,1.);',
    '}'
  ].join('\n');

  function hex(h) {
    var n = parseInt(h.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function createBackground(width, height) {
    var canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    var gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
    if (!gl) return { canvas: canvas, ok: false, render: function (o) { fallback(canvas, o); }, resize: function () {} };

    function compile(type, src) {
      var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (err) {
      console.warn('Claude Wrapped: shader failed, using fallback', err);
      return { canvas: canvas, ok: false, render: function (o) { fallback(canvas, o); }, resize: function () {} };
    }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['u_res', 'u_time', 'u_scene', 'u_seed', 'u_pal', 'u_ink', 'u_line', 'u_grain', 'u_isle', 'u_isleN', 'u_isleCol', 'u_rings', 'u_ringW', 'u_center', 'u_density']
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    /**
     * o: { scene, palette:[5 hex], ink, time, seed, line, grain, density, center:[x,y],
     *      isle:{x,y,rx,ry,n,color,rings,ringW} }   (island units: fractions of the width)
     */
    function render(o) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.u_res, canvas.width, canvas.height);
      gl.uniform1f(U.u_time, o.time || 0);
      gl.uniform1i(U.u_scene, o.scene || 0);
      gl.uniform1f(U.u_seed, o.seed || 0);
      var flat = [];
      for (var i = 0; i < 5; i++) flat = flat.concat(hex(o.palette[i % o.palette.length]));
      gl.uniform3fv(U.u_pal, new Float32Array(flat));
      gl.uniform3fv(U.u_ink, new Float32Array(hex(o.ink || '#141413')));
      gl.uniform1f(U.u_line, o.line == null ? 1 : o.line);
      gl.uniform1f(U.u_grain, o.grain == null ? 0.05 : o.grain);
      gl.uniform1f(U.u_density, o.density || 1);
      var c = o.center || [0.5, 0.89];
      gl.uniform2f(U.u_center, c[0], c[1]);
      var is = o.isle;
      if (is) {
        gl.uniform4f(U.u_isle, is.x, is.y, is.rx, is.ry);
        gl.uniform1f(U.u_isleN, is.n || 2);
        gl.uniform3fv(U.u_isleCol, new Float32Array(hex(is.color || '#F0EEE6')));
        gl.uniform1f(U.u_rings, is.rings == null ? 3 : is.rings);
        gl.uniform1f(U.u_ringW, is.ringW || 0.028);
      } else {
        gl.uniform4f(U.u_isle, 0, 0, 0, 0);
        gl.uniform1f(U.u_isleN, 2); gl.uniform1f(U.u_rings, 0); gl.uniform1f(U.u_ringW, 0.03);
        gl.uniform3fv(U.u_isleCol, new Float32Array([0, 0, 0]));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
    return { canvas: canvas, ok: true, render: render, resize: resize };
  }

  // No WebGL2: a flat but still colourful 2D fallback so the stories remain usable.
  function fallback(canvas, o) {
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var w = canvas.width, h = canvas.height, pal = o.palette;
    var bandsN = 14;
    for (var i = 0; i < bandsN; i++) {
      ctx.fillStyle = pal[i % pal.length];
      ctx.beginPath();
      var y0 = (i / bandsN) * h * 1.2 - h * 0.1;
      ctx.moveTo(0, y0);
      for (var x = 0; x <= w; x += w / 24) ctx.lineTo(x, y0 + Math.sin(x / w * 6.28 + i + (o.time || 0) * 0.4) * h * 0.03);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    }
    if (o.isle) {
      var is = o.isle;
      ctx.fillStyle = is.color || '#F0EEE6';
      ctx.beginPath();
      ctx.ellipse(is.x * w, is.y * w, is.rx * w * 1.05, is.ry * w * 1.05, 0, 0, 6.2832);
      ctx.fill();
    }
  }

  root.CWBackground = { create: createBackground };
})(typeof self !== 'undefined' ? self : this);
