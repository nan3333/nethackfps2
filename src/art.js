import { paintDepth, themes } from './themes.js'
import * as T from 'three'
import { rng } from './game.js'
const R = rng(345)
const S = 128
// Pixel-painted material atlas. All artwork, including the heraldry, is built here.
function atlas() {
  const sheet = document.createElement('canvas')
  sheet.width = S * 4
  sheet.height = S * 4
  const c = sheet.getContext('2d')
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  const field = (size) => Float32Array.from({ length: size ** 2 }, () => R() - 0.5)
  const noise = [2, 4, 8, 16, 32, 64, 128].map((n) => {
    const v = field(n)
    return (x, y) => {
      x = (x * n) / S
      y = (y * n) / S
      const i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j
      const val = (i, j) => v[(i % n) + (j % n) * n]
      return (
        (val(i, j) * (1 - a) + val(i + 1, j) * a) * (1 - b) +
        (val(i, j + 1) * (1 - a) + val(i + 1, j + 1) * a) * b
      )
    }
  })
  for (let k = 0; k < 10; k++) {
    c.save()
    c.translate((k % 4) * S, Math.floor(k / 4) * S)
    const img = c.createImageData(S, S)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        let n = 0
        for (let l = 0; l < 7; l++) n += noise[l](x, k === 3 ? y / 6 : y) * [35, 44, 36, 47, 44, 38, 55][l]
        const edge = Math.min(x, 127 - x, y, 127 - y)
        let v = 188 + n
        if (k < 2) {
          const d = edge + noise[4](x, y) * 6 + noise[6](x, y) * 3
          if (d < 1) v *= 0.35
          else if (d < 4) v *= x === edge || y === edge ? 1.22 : 0.67
          else if (d < 8) v *= 0.9
          if (R() < 0.025) v *= 0.55
          if (k === 1) v *= 0.92
        }
        if (k === 2) v = 202 + n * 0.55 + Math.sin(x * 0.43 + y * 0.1) * 7
        if (k === 3) v = 169 + n + Math.sin(x * 0.76 + n * 0.03) * 16
        if (k === 4) v = 185 + n * 0.62 + ((x % 2) + (y % 2)) * 10
        if (k === 5) v = 255
        const i = (x + y * S) * 4
        img.data[i] = v
        img.data[i + 1] = v
        img.data[i + 2] = v
        img.data[i + 3] = 255
      }
    c.putImageData(img, (k % 4) * S, Math.floor(k / 4) * S)
    if (k < 2 || k === 2) {
      for (let i = 0; i < (k === 2 ? 17 : 7); i++) {
        let x = Math.floor(R() * 128),
          y = R() > 0.5 ? 0 : 127,
          dir = y === 0 ? 1 : -1
        for (let j = 0; j < R() * 65; j++) {
          rect(x, y, 2, 1, '#0004')
          rect(x + 2, y, 1, 1, '#fff3')
          x += Math.floor(R() * 4) - 1
          y += dir
        }
      }
    }
    if (k === 6 || k === 7) {
      c.globalCompositeOperation = 'multiply'
      rect(0, 0, S, S, k === 6 ? '#ac1622' : '#911722')
      c.globalCompositeOperation = 'source-over'
      for (let i = 0; i < 2; i++) {
        c.save()
        if (i) {
          c.translate(S, 0)
          c.scale(-1, 1)
        }
        rect(4, 0, 2, S, '#edad55')
        rect(9, 0, 6, S, '#501212')
        rect(17, 0, 1, S, '#de893a')
        for (let j = 0; j < 128; j += 16)
          for (let p = 0; p < 8; p++) rect(11 - Math.abs(4 - p), j + p, 2 * Math.abs(4 - p) + 1, 1, '#ba7935')
        c.restore()
      }
      if (k === 6) {
        c.fillStyle = '#fac367'
        c.beginPath()
        for (const [x, y] of [
          [64, 17],
          [76, 42],
          [68, 38],
          [68, 65],
          [85, 48],
          [82, 34],
          [101, 26],
          [95, 55],
          [71, 74],
          [72, 86],
          [64, 99],
          [56, 86],
          [57, 74],
          [33, 55],
          [27, 26],
          [46, 34],
          [43, 48],
          [60, 65],
          [60, 38],
          [52, 42],
        ])
          c.lineTo(x, y)
        c.fill()
        rect(37, 63, 4, 15, '#ce852e')
        rect(87, 63, 4, 15, '#ce852e')
      }
      for (let i = 0; i < 128; i++) {
        rect(i, 0, 1, S, 'rgba(12,3,4,' + (0.19 + 0.17 * Math.sin(i * 0.23) + R() * 0.13) + ')')
        if (k === 6) rect(i, 126 - Math.abs(64 - i) * 0.45 - R() * 7, 1, 45, '#100b0a')
      }
      for (let i = 0; i < 2400; i++)
        rect(Math.floor(R() * 128), Math.floor(R() * 128), 2, 1, R() < 0.5 ? '#1908104f' : '#f3974924')
    }
    c.restore()
  }
  const t = new T.CanvasTexture(sheet)
  t.magFilter = T.NearestFilter
  t.minFilter = T.LinearMipmapNearestFilter
  return t
}
const vertex = `
 attribute vec3 shade;
 #ifdef HAND
   uniform mat4 handToWorld;
 #endif
 varying vec3 pos,norm,tint;
 varying vec2 tex;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  pos=p.xyz;norm=normalize(mat3(modelMatrix)*normal);
  #ifdef HAND
    // Sample light at the held object's dungeon position, but project in eye space.
    pos=(handToWorld*p).xyz;
    norm=mat3(handToWorld)*norm;
  #endif
  tint=shade;tex=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
const fragment = `
 uniform sampler2D surface;
 uniform vec4 lamps[8];
 uniform vec3 lanterns[2];
 uniform sampler2D floorPlan;
 uniform vec2 gridUV;
 uniform vec4 shrine;
 uniform vec2 shaft;
 #ifdef HAND
   uniform mat4 handToWorld;
 #endif
 uniform float time,decay;
 uniform vec3 contact;
 uniform vec3 haze,ambient,lampColor,flash,flare;
 uniform float depth;
 varying vec3 pos,norm,tint;
 varying vec2 tex;
 // Soft visibility at tile boundaries. Closed doors block light like masonry.
 float openness(vec2 p) {
   return texture2D(floorPlan,p*gridUV.x+gridUV.y).r;
 }
 float passage(vec2 a,vec2 b) {
   float open=min(openness(mix(a,b,.34)),openness(mix(a,b,.67)));
   return .055+.945*smoothstep(.26,.74,open);
 }
 void main(){
  vec3 n=normalize(norm);
  #ifdef HAND
    vec3 v=handToWorld[3].xyz-pos;
  #else
    vec3 v=cameraPosition-pos;
  #endif
  float d=length(v);
  v/=max(.0001,d);
  vec3 albedo=texture2D(surface,tex).rgb;
  vec3 base=albedo*tint;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
  #ifdef ACTOR
    float cinder=0.;
    if(decay>0.){
      // Scorch in small world-space patches. Dither only the glowing edge.
      vec3 cell=floor(pos*19.);
      float ash=fract(dot(fract(cell*.1031),vec3(37.13,17.37,53.71)));
      float remaining=.68*ash+.16*grain+.16*clamp(pos.y/1.7,0.,1.)-decay;
      if(remaining<0.)discard;
      cinder=(1.-smoothstep(.0,.14,remaining))*smoothstep(.0,.15,decay);
    }
  #endif
  vec2 room=pos.xz+n.xz*.62;
  vec3 light=ambient*(.78+.32*n.y);
  #ifndef HAND
    light+=vec3(.82,.77,.72)*(.35+.65*max(0.,dot(v,n)))/(1.+.18*d*d);
  #endif
  float shine=0.;
  float reflected=0.;
  for(int i=0;i<8;i++){
   vec3 l=lamps[i].xyz-pos;
   float r2=dot(l,l);
   if(r2>64. || lamps[i].w==0.)continue;
   float s=max(0.,1./(.96+r2*.38)-.04)*lamps[i].w;
   s*=passage(room,lamps[i].xz);
   l*=inversesqrt(max(r2,.0001));
   float lambert=.16+.84*max(dot(l,n),0.);
   light+=lampColor*s*lambert;
   float glint=max(dot(n,normalize(l+v)),0.);
   shine+=pow(glint,22.)*s;
   reflected+=s*glint*glint*glint*glint;
  }
  for(int i=0;i<2;i++){
   vec3 l=lanterns[i]-pos;
   float s=max(0.,1./(.45+dot(l,l)*1.3)-.12);
   if(s>0.)light+=vec3(1.55,.74,.22)*s*(.38+.62*max(dot(n,normalize(l)),0.));
  }
  vec3 gold=shrine.xyz-pos;
  float shrineLight=0.;
  if(shrine.w>0. && dot(gold,gold)<25.){
    shrineLight=shrine.w*max(0.,1./(.56+dot(gold,gold)*.67)-.058)*passage(room,shrine.xz);
    light+=vec3(1.98,1.24,.38)*shrineLight*(.3+.7*max(0.,dot(n,normalize(gold))));
  }
  // A cool pool of light below the opening contrasts with the ladder lantern.
  vec2 offset=pos.xz-shaft;
  vec3 sky=mix(vec3(.45,.66,1.),ambient, .32);
  float skylight=1.-smoothstep(.3,1.55,dot(offset,offset));
  light+=sky*skylight*(.28+.84*max(0.,n.y));
  #ifdef HAND
    // Keep the silhouette readable in darkness. Let the floor palette colour
    // the fill and let nearby lights move across the blade as the player turns.
    vec3 key=mat3(handToWorld)*normalize(vec3(-.65,.65,.32));
    float lit=max(dot(n,key),0.);
    float rim=max(0.,dot(n,handToWorld[0].xyz));
    vec3 fill=vec3(.41,.43,.47)+.62*lit+.28*(haze-vec3(.2));
    vec3 col=base*(fill+lampColor*.14*rim+min(light,vec3(1.6))*.47+flare*.14);
    col+=base*.24*pow(max(dot(n,normalize(v+key)),0.),12.);
    col+=lampColor*(.12*shine+.035*reflected);
    if(max(max(tint.r,tint.g),tint.b)>1.01)col=max(col,base);
  #else
    vec3 bolt=flash-pos;
    float ao=.74+.26*smoothstep(0.,.52,pos.y);
    ao*=.69+.31*smoothstep(.19,.91,openness(room));
    light+=flare*(.32+.68*max(dot(n,normalize(bolt)),0.))/(1.+.48*dot(bolt,bolt));
    vec3 col=base*light*ao+lampColor*.144*shine;
    #ifndef ACTOR
      // Broad, broken reflections on stone paving. Leave rugs and timber matte.
      if(n.y>.7 && pos.y<.08 && tex.y>.75 && tex.x>.25 && tex.x<.5){
        float polish=smoothstep(.08,.55,albedo.r);
        col+=(lampColor*reflected+vec3(1.,.65,.18)*shrineLight)*(.12+.49*polish)*ao;
      }
      if(depth==5. && pos.y<1.95 && pos.y>-.08){
        vec2 p=pos.xz;
        float ripple=sin(p.x*6.+2.*sin(p.y*7.-time*1.5)+time)*sin(p.y*13.+sin(p.x*5.+time*2.));
        float glint=smoothstep(.62,.97,ripple);
        if(pos.y<.024 && n.y>.7){
          col=mix(col,vec3(.02,.186,.187),.31);
          col+=vec3(.23,.69,.59)*(glint*.36+shine*1.6+.2*pow(1.-abs(v.y),2.));
        }else col+=vec3(.04,.18,.15)*glint*(1.-pos.y*.5);
      }
      if(depth==6. && tex.y>.75 && tex.x<.5 && albedo.r>.7 && albedo.b<.14)
        col=max(col,albedo*(.85+.15*sin(pos.x*4.+time*2.+pos.z)));
      if(depth==4. && tex.y>.75 && tex.x<.5)
        col+=vec3(.135,.318,.382)*(.57*pow(1.-abs(dot(n,v)),3.)+shine*.84);
    #endif
    #ifdef ACTOR
      col+=contact*(.26+.54*pow(1.-abs(dot(v,n)),2.)+.28*base);
      col+=base*(vec3(.28,.28,.26)+vec3(.21,.23,.24)*max(0.,n.y));
      col+=vec3(.36,.16,.04)*pow(1.-abs(dot(v,n)),3.);
    #endif
    if(max(max(tint.r,tint.g),tint.b)>1.01)col=max(col,base*.88);
    #ifdef ACTOR
      if(decay>0.)col=mix(col*(1.-decay*.86),vec3(1.36,.34,.046),cinder);
    #endif
    // Slow, uneven banks of mist drift along the floor in world space.
    float fog=smoothstep(3.3,17.6,d);
    float drift=sin(pos.x*.82+pos.z*.37+time*.23)*sin(pos.z*.69-pos.x*.28-time*.16);
    float lowMist=(1.-smoothstep(.08,1.85+.6*drift,pos.y))*smoothstep(1.9,10.,d);
    float veil=fog*.82+lowMist*(.21+.08*drift);
    #ifdef ACTOR
      // Retain a silhouette through the haze as a creature approaches.
      veil*=.86;
    #endif
    col=mix(col,haze,min(.96,veil));
    // Closest point on the visible ray to the shaft, clipped by the first surface.
    vec2 toShaft=cameraPosition.xz-shaft;
    if(dot(toShaft,toShaft)<225.){
      float along=clamp(dot(toShaft,v.xz)/max(dot(v.xz,v.xz),.001),0.,d);
      vec2 radial=toShaft-v.xz*along;
      float height=cameraPosition.y-v.y*along;
      float beam=1.-smoothstep(.08,1.4-.15*clamp(height,0.,5.5),dot(radial,radial));
      float dust=.12+.035*sin(radial.x*19.+time*.4)+.021*sin(radial.y*37.-time*.32);
      col+=sky*beam*dust*smoothstep(0.,1.5,along)*(1.-smoothstep(5.3,5.8,height))*(1.-fog);
    }
    col=mix(col,vec3(.029,.039,.062),smoothstep(15.,30.,d));
  #endif
  gl_FragColor=vec4(floor(max(vec3(0.),col)*48.+grain)/48.,1.);
 }`
export function materials() {
  const floorPlan = new T.DataTexture(new Uint8Array(32 * 32), 32, 32, T.RedFormat)
  floorPlan.minFilter = floorPlan.magFilter = T.LinearFilter
  const uniforms = {
    surface: { value: atlas() },
    time: { value: 0 },
    decay: { value: 0 },
    contact: { value: new T.Vector3() },
    flash: { value: new T.Vector3() },
    flare: { value: new T.Vector3() },
    floorPlan: { value: floorPlan },
    gridUV: { value: new T.Vector2() },
    shrine: { value: new T.Vector4(0, 0, 0, 0) },
    shaft: { value: new T.Vector2(999, 999) },
    handToWorld: { value: new T.Matrix4() },
    ambient: { value: new T.Vector3() },
    lampColor: { value: new T.Vector3() },
    depth: { value: 1 },
    haze: { value: new T.Vector3(0.105, 0.235, 0.29) },
    lanterns: { value: [new T.Vector3(), new T.Vector3()] },
    lamps: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
  }
  const make = (defines) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      defines,
      side: T.DoubleSide,
    })
  const surfaces = [uniforms.surface.value]
  function changeDepth(depth) {
    const spec = themes[depth - 1]
    uniforms.ambient.value.set(...spec.ambient)
    uniforms.haze.value.set(...spec.haze)
    uniforms.lampColor.value.set(...spec.lamp)
    uniforms.depth.value = depth
    if (!surfaces[depth - 1]) {
      const map = new T.CanvasTexture(paintDepth(surfaces[0].image, depth))
      map.magFilter = T.NearestFilter
      map.minFilter = T.LinearMipmapNearestFilter
      surfaces[depth - 1] = map
    }
    uniforms.surface.value = surfaces[depth - 1]
  }
  return { world: make({}), actor: make({ ACTOR: 1 }), hand: make({ HAND: 1 }), uniforms, changeDepth }
}
const geom = new Map()
const shape = (id, create) => {
  if (!geom.has(id)) {
    const g = create()
    geom.set(id, g.index ? g.toNonIndexed() : g)
  }
  return geom.get(id)
}
const M = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  nMat = new T.Matrix3()
const p = new T.Vector3(),
  n = new T.Vector3(),
  scale = new T.Vector3()
export class Batch {
  constructor() {
    this.pos = []
    this.norm = []
    this.uv = []
    this.shade = []
  }
  color(c) {
    if (typeof c === 'number') return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]
    return c
  }
  push(p, n, u, v, k, color) {
    this.pos.push(p.x, p.y, p.z)
    this.norm.push(n.x, n.y, n.z)
    this.uv.push(((k % 4) + 0.008 + 0.984 * u) / 4, 1 - (Math.floor(k / 4) + 0.992 - 0.984 * v) / 4)
    this.shade.push(...color)
  }
  add(g, x, y, z, w, h, d, c, k, rx = 0, ry = 0, rz = 0) {
    const a = g.attributes,
      col = this.color(c)
    M.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), scale.set(w, h, d))
    nMat.getNormalMatrix(M)
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(M)
      n.fromBufferAttribute(a.normal, i).applyMatrix3(nMat).normalize()
      this.push(p, n, a.uv.getX(i), a.uv.getY(i), k, col)
    }
  }
  box(x, y, z, w, h, d, c, k = 0, rx, ry, rz) {
    this.add(
      shape('box', () => new T.BoxGeometry()),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      k,
      rx,
      ry,
      rz
    )
  }
  ball(x, y, z, w, h, d, c, k = 4, rx, ry, rz, detail = 0) {
    this.add(
      shape('ball' + detail, () => new T.IcosahedronGeometry(0.5, detail)),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      k,
      rx,
      ry,
      rz
    )
  }
  rod(a, b, r, t, c, k = 2, sides = 7) {
    const v = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a))
    const len = v.length(),
      mid = v
        .clone()
        .multiplyScalar(0.5)
        .add(new T.Vector3(...a))
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()),
      'YXZ'
    )
    const ratio = Math.round((t / r) * 100) / 100
    this.add(shape(sides + ':' + ratio, cylinder), mid.x, mid.y, mid.z, r, len, r, c, k, rot.x, rot.y, rot.z)
    function cylinder() {
      const g = new T.CylinderGeometry(ratio, 1, 1, sides).toNonIndexed()
      g.computeVertexNormals()
      return g
    }
  }
  quad(a, b, c, d, color, k = 2) {
    const A = new T.Vector3(...a)
    n.subVectors(new T.Vector3(...b), A)
      .cross(new T.Vector3(...c).sub(A))
      .normalize()
    const col = this.color(color)
    for (const [v, u, t] of [
      [a, 0, 0],
      [b, 1, 0],
      [c, 1, 1],
      [a, 0, 0],
      [c, 1, 1],
      [d, 0, 1],
    ])
      this.push(p.set(...v), n, u, t, k, col)
  }
  geometry() {
    const g = new T.BufferGeometry()
    for (const [k, v] of Object.entries({
      position: this.pos,
      normal: this.norm,
      uv: this.uv,
      shade: this.shade,
    }))
      g.setAttribute(k, new T.Float32BufferAttribute(v, k === 'uv' ? 2 : 3))
    return g
  }
  mesh(mat) {
    return new T.Mesh(this.geometry(), mat)
  }
}
