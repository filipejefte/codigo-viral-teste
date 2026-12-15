/* Retrato em relevo + código binário (WebGL 1).
   O primeiro passe entrega luz, cobertura, malha e reflexo em RGBA.
   O segundo controla a transformação em dígitos, a varredura e a chuva. */
(function () {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  const HEAD = (deriv) => `
${deriv ? '#extension GL_OES_standard_derivatives : enable' : ''}
precision highp float;
uniform vec2 uRes;
uniform vec2 uLook;
uniform float uZoom;
uniform float uExposure;
uniform sampler2D uPhoto;
uniform sampler2D uDepth; // cinza = relevo próximo, alfa = silhueta

// A linha tem um núcleo estreito e um halo difuso, ambos presos à superfície.
float wire(float coord) {
  float d=abs(fract(coord+.5)-.5);
  float px=${deriv ? 'max(fwidth(coord),.015)' : '32./uRes.y'};
  float core=1.-smoothstep(.0,px*1.15+.015,d);
  float halo=1.-smoothstep(.0,.22,d);
  return (core*.77+halo*.21)*(1.-smoothstep(.17,.46,px));
}

void main() {
  // Proporção 4:5, com a linha dos olhos a 42% do topo.
  float height=min(uRes.y*uZoom,uRes.x*1.25);
  vec2 uv=(gl_FragCoord.xy/uRes-.5)*vec2(1.,-1.)*uRes/height/vec2(.8,1.)+.5;
  vec2 offset=vec2(.086,.095)*uLook;
  float z0=texture2D(uDepth,uv).r;
  uv-=offset*(z0-.38);

  vec4 relief=texture2D(uDepth,uv);
  float z=relief.r;
  // Amostre a área do pixel para evitar cintilação em fios finos durante a rotação.
  vec2 tap=.25/(height*vec2(.8,1.));
  vec3 rgb=.25*(texture2D(uPhoto,uv-tap).rgb+texture2D(uPhoto,uv+tap).rgb
               +texture2D(uPhoto,uv-tap*vec2(1.,-1.)).rgb
               +texture2D(uPhoto,uv+tap*vec2(1.,-1.)).rgb);
  float lum=dot(rgb,vec3(.213,.715,.072));
  float mask=max(relief.a,smoothstep(.03,.18,lum));
  mask*=smoothstep(.0,.08,min(uv.x,1.-uv.x))*(1.-smoothstep(.78,.946,uv.y));
  mask*=smoothstep(0.,.018,uv.y);

  // Longitude e altura inclinada de uma superfície em perspectiva.
  vec2 p=(uv-vec2(.5,.42))*vec2(.8,1.);
  float longitude=p.x*(1.+.58*(.72-z)+1.6*p.x*p.x);
  float latitude=p.y+.102*(z-.7)+.26*p.x*p.x;
  float meridian=wire(longitude*32.);
  float parallel=wire(latitude*32.+.5);
  float line=max(meridian,parallel)+.22*min(meridian,parallel);

  // Normais por diferenças centrais no mapa suavizado.
  vec2 dx=vec2(3./512.,0.);
  vec2 dy=vec2(0.,3./640.);
  vec2 slope=vec2(texture2D(uDepth,uv-dx).r-texture2D(uDepth,uv+dx).r,
                  texture2D(uDepth,uv-dy).r-texture2D(uDepth,uv+dy).r);
  vec3 n=normalize(vec3(slope*16.,1.));
  vec3 halfDir=normalize(vec3(vec2(-.28,-.32)-uLook*.46,1.));
  float light=clamp(lum*uExposure,0.,1.);
  float shine=pow(max(0.,dot(n,halfDir)),30.)*light*smoothstep(.38,.95,z);
  // Preserve o contraste da íris, dos lábios e dos fios de cabelo.
  vec2 eye=(abs(p)-vec2(.08,0.))*vec2(16.,33.);
  float detail=smoothstep(.42,1.3,length(eye));
  vec2 mouth=(p-vec2(0.,.17))*vec2(11.,21.);
  float lips=1.-smoothstep(.42,1.16,length(mouth));
  light=min(1.,light*(1.+.35*(1.-detail)+.12*lips));
  line*=1.-.63*lips;
  line*=mix(.16,1.,detail)*(.27+.73*smoothstep(.035,.65,light));
  gl_FragColor=vec4(light,mask,line,.41*shine);
}`;

  const COMPOSE = `
precision highp float;
uniform sampler2D uHead;
uniform sampler2D uAtlas;
uniform vec2 uCanvas;
uniform vec2 uGrid;
uniform vec2 uCellPx;
uniform float uTime;
uniform float uScan;
uniform float uGlitch;
uniform float uDissolve;
uniform float uRain;
uniform float uBinary;

float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 ramp(float v){
  vec3 c=mix(vec3(.06,.26,.08),vec3(.55,1.,.25),smoothstep(.08,.72,v));
  return mix(c,vec3(.93,1.,.86),smoothstep(.86,1.2,v));
}

void main(){
  vec2 fc=gl_FragCoord.xy;
  vec4 H=texture2D(uHead,fc/uCanvas);

  // malha verde
  vec3 base=mix(vec3(.002,.014,.006),vec3(.24,.62,.11),H.r*H.r);
  base+=vec3(.1,.29,.046)*H.r+vec3(.58,.25,.54)*smoothstep(.61,1.,H.r);
  vec3 lineCol=mix(vec3(.19,.8,.065),vec3(.73,1.,.45),H.r);
  vec3 meshCol=base+H.b*lineCol+H.a*vec3(.85,1.,.8);
  vec4 mesh=vec4(meshCol*H.g,H.g);

  // dígitos
  vec2 cell=floor(fc/uCellPx);
  vec2 cuv=fract(fc/uCellPx);
  vec4 C=texture2D(uHead,(cell+.5)*uCellPx/uCanvas);
  float hit=step(.5,C.g);
  float lum=clamp(C.r*.85+C.b*.25+C.a*.35,0.,1.);
  float yN=(cell.y+.5)/uGrid.y;
  float r=h2(cell);

  float val=r*.55+yN*.45;
  float keep=smoothstep(uDissolve*1.25-.25,uDissolve*1.25,val);
  float vF=lum*keep*hit+keep*(1.-keep)*3.*hit;

  float cs=h1(cell.x+1.);
  float act=step(.5,h1(cell.x+7.));
  float spd=.05+.11*cs;
  float head=1.-fract(uTime*spd+cs*13.);
  float dy=yN-head;
  float trail=dy>0.?exp(-dy*11.):(dy>-.012?1.:0.);
  float vR=act*trail*uRain*(1.-hit*keep*.9);
  vR=max(vR,.05*step(.88,r)*(1.-hit));

  float band=0.;
  if(uScan>=0.){
    float dist=(yN-uScan)*16.;
    band=exp(-dist*dist);
    vF+=band*.55*hit;
  }

  float rate=.35+9.*uGlitch+14.*band;
  float bit=step(.5,h2(cell*1.31+floor(uTime*rate*(.4+r)+r*9.)));
  float v=max(vF,vR);
  float sz=mix(.72,1.,clamp(v*1.5,0.,1.));
  vec2 q=(cuv-.5)/sz+.5;
  float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  float a=texture2D(uAtlas,vec2((bit+clamp(q.x,.02,.98))*.5,q.y)).a*inside;

  float alF=a*smoothstep(.02,.11,vF);
  float alR=a*smoothstep(.02,.11,vR);
  vec4 digits=vec4(ramp(vF)*alF,alF);
  vec4 rain=vec4(ramp(vR)*alR,alR);

  float cb=smoothstep(r*.8,r*.8+.2,uBinary);
  vec4 face=mix(mesh,digits,cb);
  gl_FragColor=face+rain*(1.-face.a);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  class BinaryFace {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.cell = opts.cell || 9;
      this.zoom = opts.zoom || 1;
      this.scale = opts.scale || 1;
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) throw new Error('WebGL indisponível');
      this.gl = gl;
      const deriv = !!gl.getExtension('OES_standard_derivatives');
      this.pHead = program(gl, HEAD(deriv));
      this.pComp = program(gl, COMPOSE);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.headTex = gl.createTexture();
      this.fbo = gl.createFramebuffer();
      this.atlas = gl.createTexture();
      this.locs = new Map();
      const faces = opts.faces || [];
      this.state = { f: faces[0], yaw: 0, pitch: 0, scan: -1, glitch: 0, dissolve: 0, rain: .2, binary: 0 };
      this.resize();
      this.portraits = new Map();
      this.ready = Promise.all(faces.map(async face => {
        try {
          const [photo, depth] = await Promise.all([
            this.loadTexture(face.src + '.webp'),
            this.loadTexture(face.src + '-depth.webp')
          ]);
          this.portraits.set(face, { photo, depth });
        } catch (err) {
          // Sem o par completo, mantenha a chuva para esta pessoa.
          console.warn('Retrato indisponível', face.src, err);
        }
      }));
    }
    async loadTexture(url) {
      const image = new Image();
      image.src = url;
      await image.decode();
      const gl = this.gl;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.texParams(gl.LINEAR);
      return texture;
    }
    u(p, name) {
      const key = (p === this.pHead ? 'h:' : 'c:') + name;
      if (!this.locs.has(key)) this.locs.set(key, this.gl.getUniformLocation(p, name));
      return this.locs.get(key);
    }
    buildAtlas(cw, ch) {
      const gl = this.gl;
      const cv = document.createElement('canvas');
      cv.width = cw * 2; cv.height = ch;
      const x = cv.getContext('2d');
      x.fillStyle = '#fff';
      x.font = `700 ${Math.round(ch * .8)}px "JetBrains Mono", ui-monospace, monospace`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('0', cw / 2, ch * .55);
      x.fillText('1', cw * 1.5, ch * .55);
      gl.bindTexture(gl.TEXTURE_2D, this.atlas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      this.texParams(gl.LINEAR);
    }
    texParams(filter) {
      const gl = this.gl;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    resize() {
      const gl = this.gl;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = this.c.clientWidth, chh = this.c.clientHeight;
      this.c.width = Math.max(1, Math.round(cw * dpr));
      this.c.height = Math.max(1, Math.round(chh * dpr));
      const rs = Math.min(dpr, 1.25) * this.scale;
      this.rw = Math.max(1, Math.round(cw * rs));
      this.rh = Math.max(1, Math.round(chh * rs));
      gl.bindTexture(gl.TEXTURE_2D, this.headTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.rw, this.rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.texParams(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.headTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const chPx = Math.max(6, Math.round(this.cell * dpr));
      const cwPx = Math.max(5, Math.round(chPx * .72));
      this.cellPx = [cwPx, chPx];
      this.cols = Math.ceil(this.c.width / cwPx);
      this.rows = Math.ceil(this.c.height / chPx);
      this.buildAtlas(cwPx, chPx);
    }
    drawHead() {
      const gl = this.gl, s = this.state, p = this.pHead;
      const portrait = this.portraits.get(s.f);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, this.rw, this.rh);
      if (!portrait) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return;
      }
      gl.useProgram(p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, portrait.photo);
      gl.uniform1i(this.u(p, 'uPhoto'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, portrait.depth);
      gl.uniform1i(this.u(p, 'uDepth'), 1);
      gl.uniform2f(this.u(p, 'uRes'), this.rw, this.rh);
      gl.uniform2f(this.u(p, 'uLook'), s.yaw, s.pitch);
      gl.uniform1f(this.u(p, 'uZoom'), this.zoom);
      gl.uniform1f(this.u(p, 'uExposure'), s.f.exposure);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    render(time) {
      const gl = this.gl, s = this.state;
      this.drawHead();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.c.width, this.c.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const p = this.pComp;
      gl.useProgram(p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.headTex);
      gl.uniform1i(this.u(p, 'uHead'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.atlas);
      gl.uniform1i(this.u(p, 'uAtlas'), 1);
      gl.uniform2f(this.u(p, 'uCanvas'), this.c.width, this.c.height);
      gl.uniform2f(this.u(p, 'uGrid'), this.cols, this.rows);
      gl.uniform2f(this.u(p, 'uCellPx'), this.cellPx[0], this.cellPx[1]);
      gl.uniform1f(this.u(p, 'uTime'), time);
      gl.uniform1f(this.u(p, 'uScan'), s.scan);
      gl.uniform1f(this.u(p, 'uGlitch'), s.glitch);
      gl.uniform1f(this.u(p, 'uDissolve'), s.dissolve);
      gl.uniform1f(this.u(p, 'uRain'), s.rain);
      gl.uniform1f(this.u(p, 'uBinary'), s.binary);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  window.BinaryFace = BinaryFace;
})();
