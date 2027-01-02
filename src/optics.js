import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { graphics } from './graphics.js';
import * as T from 'three';

// Linear scene colour, depth and wetness (inverse alpha on opaque asphalt).
export function optics(renderer, camera, scene) {
  // Blend geometry before MSAA resolve too: edge samples may share sky depth.
  const horizonFog = new T.Fog(0, 0, 1);
  const gl = renderer.getContext();
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const samples = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  );
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 0,
  });
  // FXAA reads display-encoded colour after grading. The canvas itself
  // is single-sampled in every mode; only MSAA allocates a 4x scene target.
  const resolved = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const aaPass = new T.Scene();
  const aa = new T.ShaderMaterial({ ...FXAAShader, depthTest: false, depthWrite: false });
  aa.uniforms.tDiffuse.value = resolved.texture;
  aaPass.add(new T.Mesh(new T.PlaneGeometry(2, 2), aa));
  const uniforms = {
    contactOn: { value: true },
    wetness: { value: 1 },
    roadOn: { value: true },
    grade: { value: true },
    fxaa: { value: true },
    farPlane: { value: camera.far },
    col: { value: target.texture },
    depthMap: { value: target.depthTexture },
    px: { value: new T.Vector2() },
    lens: { value: new T.Vector2() },
    basis: { value: new T.Matrix3() },
    eye: { value: camera.position },
    haze: { value: scene.fog.color },
    density: { value: 0 },
    exposure: { value: 1 },
    trafficBeams: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
    beamGround: { value: new Float32Array(3) },
    beamCount: { value: 0 },
    beam: { value: new T.Vector3() },
    axis: { value: new T.Vector3() },
    strength: { value: 0 },
    tint: { value: new T.Vector3() },
    level: { value: 0 },
  };
  const screen = new T.Scene();
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms,
        vertexShader: `varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
    varying vec2 st;
    uniform sampler2D col,depthMap;
    uniform vec2 px,lens;
    uniform bool contactOn,roadOn,grade,fxaa;
    uniform mat3 basis;
    uniform vec4 trafficBeams[3];
    uniform float beamGround[3];
    uniform int beamCount;
    uniform vec3 eye,haze,beam,axis,tint;
    uniform float wetness,farPlane,density,exposure,strength,level;
    float linearDepth(float depth){
      return .16/(1.-depth*(1.-.16/farPlane));
    }
    float distanceZ(vec2 uv){
      return linearDepth(texture2D(depthMap,uv).r);
    }
    // Opposing samples cancel the gradient of a flat, sloping surface.
    float contact(float z){
      if(z>=75.)return 1.;
      float sum=0.;
      vec2 spread=px*clamp(.85/(z*px.y),3.,58.);
      for(int i=0;i<6;i++){
        float a=float(i)*2.39996;
        vec2 d=vec2(cos(a),sin(a))*spread*(.06+.176*float(i));
        vec2 dz=z-vec2(distanceZ(st+d),distanceZ(st-d));
        // A silhouette crossing one sample invalidates the pair.
        float bend=(dz.x+dz.y)*(1.-smoothstep(.42,1.65,max(dz.x,dz.y)));
        vec2 w=smoothstep(.014,.22,dz)*(1.-smoothstep(.42,1.65,dz));
        sum+=(w.x+w.y)*smoothstep(.016,.16,bend);
      }
      return 1.-min(.46,sum*.10833)*(1.-smoothstep(40.,75.,z));
    }
    // Screen-space reflection with an environment fallback at the viewport edge.
    vec3 road(vec3 base,vec3 ray,float z,float wet){
      float weight=wet*(.046+.46*pow(max(0.,1.+ray.y),4.));
      if(weight<.018||z>=80.||ray.y>-.025)return base;
      vec3 r=transpose(basis)*reflect(ray,vec3(0.,1.,0.));
      vec3 p=vec3((st*2.-1.)*lens,-1.)*z;
      vec3 reflection=haze*.43;
      for(int i=1;i<=10;i++){
        // Cover the original 44 m ray in ten steps, denser near its origin.
        float sampleIndex=float(i)*(1.+float(i)*.06);
        vec3 q=p+r*(.17*sampleIndex*sampleIndex+.35);
        if(q.z>=-.2)break;
        vec2 uv=.5-.5*q.xy/(q.z*lens);
        if(any(greaterThan(abs(uv-.5),vec2(.5))))break;
        float hit=-q.z-distanceZ(uv);
        if(hit>0. && hit<.65+.37*sampleIndex){
          vec2 off=px*vec2(1.,2.)*(1.+sampleIndex*.27);
          vec3 blurred=(texture2D(col,uv+off).rgb+texture2D(col,uv-off).rgb+texture2D(col,uv).rgb)/3.;
          reflection=mix(reflection,blurred,smoothstep(0.,.08,min(uv.x,1.-uv.x)));
          break;
        }
      }
      return mix(base,reflection,weight*(1.-smoothstep(55.,80.,z)));
    }
    // Integrate light in the two headlight cones only up to the visible surface.
    float shafts(vec3 ray,float lengthToSurface){
      if(strength<=0.||dot(ray,axis)<-.35)return 0.;
      float start=max(0.,dot(beam-eye,ray)-3.);
      float stepLen=min(44.,lengthToSurface-start)/14.;
      if(stepLen<=0.)return 0.;
      float scatter=0.;
      vec3 lateral=normalize(cross(axis,vec3(0.,1.,0.)));
      for(int i=0;i<14;i++){
        vec3 delta=eye-beam+ray*(start+(float(i)+.5)*stepLen);
        float z=dot(delta,axis);
        vec2 d=vec2(abs(dot(delta,lateral))-.88,dot(delta,cross(lateral,axis))*1.65);
        float radius=max(.01,.25+.35*z);
        scatter+=(1.-smoothstep(.05,1.,dot(d,d)/(radius*radius)))*smoothstep(0.,3.,z)/(1.+z*z*.017);
      }
      return scatter*stepLen*strength*density;
    }
    void main(){
      vec4 raw=texture2D(col,st);
      float depth=texture2D(depthMap,st).r;
      float z=linearDepth(depth);
      vec3 v=basis*vec3((st*2.-1.)*lens,-1.);
      float len=length(v)*z;
      vec3 ray=normalize(v);
      vec3 c=raw.rgb;
      if(roadOn)c=road(c,ray,z,wetness*(1.-raw.a));
      // Approximate pools on the road in the existing depth pass.
      if(beamCount>0 && len<108.){
        vec3 hit=eye+ray*len;
        for(int i=0;i<3;i++){
          if(i>=beamCount)break;
          vec4 lamp=trafficBeams[i];
          vec2 offset=hit.xz-lamp.xy;
          float d=dot(offset,lamp.zw);
          float side=abs(dot(offset,vec2(-lamp.w,lamp.z)));
          float levelAtHit=abs(hit.y-beamGround[i]);
          float pool=smoothstep(0.,3.,d)*(1.-smoothstep(4.,22.,d));
          pool*=1.-smoothstep(.72,1.55+max(0.,d)*.23,side);
          pool*=1.-smoothstep(.23,1.05,levelAtHit);
          // Retain the variations in asphalt, snow and painted lines.
          vec3 diffuse=min(c*2.9+vec3(.008),vec3(.16));
          c+=diffuse*vec3(1.,.76,.46)*pool*strength;
        }
      }
      if(contactOn)c*=contact(z);
      if(grade){
      if(depth<1.){
        // Analytic optical depth for an exponential layer above the valley.
        float h=clamp(ray.y*len*.055,-4.,8.);
        float integral=abs(h)<.001?1.:(1.-exp(-h))/h;
        float tau=density*len*(.34+.66*integral*exp(clamp((level-eye.y)*.055,-2.,1.)));
        c=mix(c,haze,1.-exp(-tau*(.41+tau*.59)));
      }
      c+=vec3(1.,.79,.49)*shafts(ray,len);
      c=max(vec3(0.),c*exposure*tint);
      float y=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(y),c,.81);
      c*=mix(vec3(.92,.97,1.06),vec3(1.035,1.,.96),smoothstep(.045,.65,y));
      // Filmic shoulder rolls off bright snow, lamps and HDR sky together.
      c=(c*(1.68*c+.18))/(c*(1.68*c+1.04)+.19);
      c=c*.985+.004;
      c*=1.-.235*dot(st-.5,st-.5);
      }
      gl_FragColor=fxaa?sRGBTransferOETF(vec4(c,1.)):linearToOutputTexel(vec4(c,1.));
    }`,
      }),
    ),
  );
  function render(warm = false) {
    const { width: w, height: h } = warm ? { width: 128, height: 80 } : renderer.domElement;
    const count = graphics.aa === 'MSAA' && samples.includes(4) ? 4 : 0;
    if (target.samples !== count) {
      target.dispose();
      target.samples = count;
    }
    const fxaa = graphics.aa === 'FXAA';
    uniforms.fxaa.value = fxaa;
    uniforms.contactOn.value = graphics.contact;
    uniforms.roadOn.value = graphics.road;
    uniforms.grade.value = graphics.post;
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
    }
    uniforms.px.value.set(1 / w, 1 / h);
    uniforms.lens.value.set(
      1 / camera.projectionMatrix.elements[0],
      1 / camera.projectionMatrix.elements[5],
    );
    uniforms.farPlane.value = camera.far;
    uniforms.density.value = scene.fog.density;
    const atmosphere = scene.fog;
    horizonFog.color.copy(atmosphere.color);
    horizonFog.near = camera.far * 0.69;
    horizonFog.far = camera.far * 0.94;
    if (graphics.post) {
      scene.fog = horizonFog;
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    scene.fog = atmosphere;
    uniforms.basis.value.setFromMatrix4(camera.matrixWorld);
    renderer.setRenderTarget(null);
    if (warm) {
      return;
    }
    if (fxaa) {
      resolved.setSize(w, h);
      aa.uniforms.resolution.value.copy(uniforms.px.value);
      renderer.setRenderTarget(resolved);
      renderer.render(screen, flat);
      renderer.setRenderTarget(null);
      renderer.render(aaPass, flat);
    } else {
      renderer.render(screen, flat);
    }
  }
  return { uniforms, render, msaa: samples.includes(4) };
}
