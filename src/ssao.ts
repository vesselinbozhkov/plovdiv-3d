import * as THREE from 'three'; import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
/** Собствено SSAO в екранно пространство: 14 проби по спирала от дълбочината. */
export class SSAO extends Pass {
  q: FullScreenQuad; m: THREE.ShaderMaterial;
  constructor(public cam: THREE.PerspectiveCamera, n = 14) { super(); this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, iP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tC,tD;uniform mat4 iP,P;uniform vec2 px;
vec3 vp(vec2 c){vec4 q=iP*vec4(vec3(c,texture2D(tD,c).r)*2.-1.,1.);return q.xyz/q.w;}
void main(){vec4 c=texture2D(tC,u);vec3 p=vp(u);float ao=0.;if(-p.z<160.){vec3 a=vp(u+vec2(px.x,0.))-p,a2=p-vp(u-vec2(px.x,0.)),b=vp(u+vec2(0.,px.y))-p,b2=p-vp(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));float rot=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,R=.9;float rs=min(.12,R*P[1][1]*.5/-p.z);for(int i=0;i<${n};i++){float f=(float(i)+.5)/${n}.,t=rot+float(i)*2.4;vec2 o=vec2(cos(t)*px.x/px.y,sin(t))*rs*f;vec3 v=vp(u+o)-p;float d=length(v);ao+=max(0.,dot(n,v)/max(d,.001)-.12)*smoothstep(R*1.6,R*.4,d);}ao=ao/${n}.*smoothstep(160.,70.,-p.z);}gl_FragColor=vec4(c.rgb*clamp(1.-ao*1.7,.25,1.),c.a);}` }); this.q = new FullScreenQuad(this.m); }
  render(r: THREE.WebGLRenderer, w: THREE.WebGLRenderTarget, rd: THREE.WebGLRenderTarget) { const u = this.m.uniforms; u.tC.value = rd.texture; u.tD.value = rd.depthTexture; u.iP.value.copy(this.cam.projectionMatrixInverse); u.P.value.copy(this.cam.projectionMatrix); u.px.value.set(1 / rd.width, 1 / rd.height); r.setRenderTarget(this.renderToScreen ? null : w); this.q.render(r); }
  dispose() { this.m.dispose(); this.q.dispose(); }
}
