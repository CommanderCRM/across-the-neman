import { graphics, quality, bindGraphics } from './graphics.js';
import { optics } from './optics.js';
import * as T from 'three';
import { hdr } from './resources.js';

const $ = (id) => document.getElementById(id);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(52, 1, 0.16, 980);
const ren = new T.WebGLRenderer({ antialias: false });
document.body.append(ren.domElement);
// Water's mirror camera sees layer 0. The main view also sees layer 1.
cam.layers.enable(1);
const pixelBudget = { high: 2300000, low: 1100000 };

function size() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  const ratio =
    scale *
    Math.min(
      quality ? 1.35 : 1,
      devicePixelRatio,
      Math.sqrt((quality ? pixelBudget.high : pixelBudget.low) / (innerWidth * innerHeight)),
    );
  if (ren.getPixelRatio() !== ratio) {
    ren.setPixelRatio(ratio);
  }
  if (
    ren.domElement.style.width !== innerWidth + 'px' ||
    ren.domElement.style.height !== innerHeight + 'px'
  ) {
    ren.setSize(innerWidth, innerHeight);
  }
  $('dimensions').textContent = ren.domElement.width + ' × ' + ren.domElement.height + ' px';
}

export let scale = 1;

export function resolution(level) {
  const value =
    graphics.resolution === 'auto' ? 1 - level * 0.1 : Number(graphics.resolution) / 100;
  if (scale !== value) {
    scale = value;
    size();
  }
}

ren.info.autoReset = false;
onresize = size;
const sun = new T.DirectionalLight(0xffe1b5, 1.19);
const sky = new T.HemisphereLight(0xfffaff, 0x9caec9, 1.19);
scene.add(sun, sky, sun.target);
scene.fog = new T.FogExp2(0xd6d2cc, 0.00285);
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
sun.shadow.normalBias = 0.035;
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -56, right: 56, top: 56, bottom: -56, far: 230 });
scene.environment = hdr;
scene.environmentIntensity = 0.39;
const farSun = new T.DirectionalLight(0xffeddb, 0.66);
farSun.castShadow = true;
farSun.shadow.autoUpdate = false;
// The cached sun must never retain a vehicle at an earlier position.
// Three uses the viewing camera's layers for both shadow passes. Filter
// only this light's frustum, leaving the per-frame sun and receivers intact.
const mobileCasters = new WeakSet();
export function movingVehicle(root) {
  root.traverse((part) => {
    if (part.isMesh) {
      mobileCasters.add(part);
    }
  });
}
const staticFrustum = farSun.shadow.getFrustum();
const intersects = staticFrustum.intersectsObject.bind(staticFrustum);
staticFrustum.intersectsObject = (part) => !mobileCasters.has(part) && intersects(part);

let lastShadow = -Infinity;

export function shadows(p, time) {
  sun.position.set(p.x + 81, p.h + 40, -p.y - 68);
  sun.target.position.set(p.x, p.h, -p.y);
  if (!farSun.castShadow) {
    farSun.position.copy(sun.position);
    farSun.target.position.copy(sun.target.position);
  }
  if (
    farSun.castShadow &&
    (time - lastShadow >= 0.25 ||
      farSun.target.position.distanceToSquared(sun.target.position) > 36)
  ) {
    lastShadow = time;
    farSun.position.copy(sun.position).lerp(sun.target.position, -1.62);
    farSun.target.position.copy(sun.target.position);
    farSun.shadow.needsUpdate = true;
  }
}

farSun.shadow.mapSize.set(1536, 1536);
Object.assign(farSun.shadow.camera, { left: -168, right: 168, top: 168, bottom: -168, far: 650 });
farSun.shadow.normalBias = 0.19;
farSun.shadow.bias = -0.0002;
scene.add(farSun, farSun.target);
sun.shadow.bias = -0.00015;
sun.shadow.radius = 3.2;
farSun.shadow.radius = 2.4;
const dome = new T.Mesh(
  new T.SphereGeometry(900, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      lightLevel: { value: 1 },
      day: { value: 0 },
      env: { value: hdr },
      fogTint: { value: scene.fog.color },
    },
    vertexShader:
      'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform float lightLevel;uniform float day;uniform sampler2D env;uniform vec3 fogTint;
void main(){
vec3 n=normalize(v);
vec2 st=vec2(fract(.27+atan(n.z,n.x)*.15915494),.50+asin(clamp(n.y*1.35,-1.,1.))*.31830988);
vec3 sky=texture2D(env,st).rgb;
sky=pow(max(sky,vec3(.01)),vec3(1.7))*mix(vec3(.68,.87,1.14),vec3(.91,.97,1.04),day);
float d=distance(n,normalize(vec3(.81,.40,-.68)));
sky+=vec3(1.,.66,.35)*(.27*exp(-d*6.)+1.35*(1.-smoothstep(.012,.018,d)))*(1.-day*.64);
gl_FragColor=vec4(mix(fogTint,sky*lightLevel+vec3(.007,.013,.028)*(1.-lightLevel),smoothstep(-.025,.17,n.y)),1.);
#include <colorspace_fragment>
}`,
  }),
);
dome.renderOrder = -10;
scene.add(dome);
const pipeline = optics(ren, cam, scene);
export const lighting = pipeline.uniforms;

export function horizon(far) {
  cam.far = far;
  cam.updateProjectionMatrix();
  dome.scale.setScalar(far / 980);
}

export function warmDraw() {
  pipeline.render(true);
}

function draw() {
  ren.info.reset();
  if (graphics.post || graphics.road || graphics.contact || graphics.aa !== 'off') {
    pipeline.render();
  } else {
    ren.render(scene, cam);
  }
}

bindGraphics(pipeline.msaa, () => {
  lastShadow = -Infinity;
  sun.castShadow = graphics.shadows !== 'off';
  farSun.castShadow = graphics.shadows === 'both';
  resolution(0);
  size();
});
export { $, scene, cam, ren, sun, sky, farSun, dome, quality, draw };
