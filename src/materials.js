import * as T from 'three';
import { maps } from './resources.js';

const fieldNoise = `
float hash21(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise2(vec2 a){vec2 f=fract(a);f=f*f*(3.-2.*f);vec2 i=floor(a);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);}
float field(vec2 a){return .51*noise2(a)+.27*noise2(a*2.39)+.14*noise2(a*6.02)+.08*noise2(a*16.);}`;

function surface(
  base,
  normal,
  strength,
  repeat,
  extra,
  code,
  rough = '',
  reflection = '',
  relief = '',
) {
  const m = new T.MeshStandardMaterial({
    map: maps[base + '_Diffuse'],
    normalMap: maps[normal + '_nor_gl'],
    normalScale: new T.Vector2(strength, strength),
    roughness: 0.89,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    let defs = '';
    for (const [k, id] of Object.entries(extra)) {
      shader.uniforms[k] = { value: maps[id] };
      defs += 'uniform sampler2D ' + k + ';\n';
    }
    shader.fragmentShader =
      defs +
      fieldNoise +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          'vec2 st=vMapUv;vec2 q=st*' +
            repeat +
            ';vec3 albedo=texture2D(map,q).rgb;' +
            code +
            '\ndiffuseColor.rgb*=albedo;',
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough);
    if (relief) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + relief,
      );
    }
    if (reflection) {
      // Only asphalt writes the reflection mask, after Three sets opaque alpha.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\n gl_FragColor.a=1.-clamp(' + reflection + ',0.,.95);',
      );
    }
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vNormalMapUv*=' + repeat + ';',
    );
  };
  m.customProgramCacheKey = () => base + repeat + code + rough + reflection + relief;
  return m;
}

// Tile coordinates are continuous across streamed districts, in units of 29 metres.
export const snow = surface(
  'snow_02',
  'snow_02',
  0.56,
  '4.6',
  { soil: 'withered_grass_Diffuse' },
  `
vec2 metres=st*29.;
float fine=noise2(metres*3.1);
float drift=field(metres*vec2(.052,.105));
float thaw=field(metres*.34)*.36+drift*.64+.075*(fine-.5);
float exposed=smoothstep(.567,.693,thaw);
float rim=smoothstep(.49,.59,thaw)*(1.-exposed);
vec3 straw=texture2D(soil,st*5.2).rgb;
vec3 earth=mix(vec3(.085,.061,.041),straw*vec3(.49,.43,.38),.35+.46*fine);
vec3 powder=mix(albedo,vec3(.82,.87,.94),.27)*(.79+.32*drift+.063*fine);
albedo=mix(powder,vec3(.36,.325,.28),rim*.64);
albedo=mix(albedo,earth*(.64+.58*noise2(metres*.49)),exposed);
`,
  `roughnessFactor=clamp(.89-.29*rim-.25*exposed+.09*(fine-.5),.38,.98);`,
);

// The ribbon uses 13 metres per UV repeat. Yards and side streets have no paint.
function pavement(kind) {
  const main = kind === 'main';
  const depot = kind === 'yard';
  return surface(
    'worn_asphalt',
    'worn_asphalt',
    0.5,
    depot ? 'vec2(3.55,3.55)' : main ? 'vec2(2.1,3.32)' : 'vec2(1.95,1.79)',
    { slush: 'asphalt_snow_Diffuse', roughMap: 'worn_asphalt_Rough' },
    `
vec2 m=st*${depot ? 'vec2(13.85,14.)' : main ? 'vec2(8.2,13.)' : 'vec2(7.6,7.)'};
float a=min(st.x,1.-st.x);
float grit=noise2(m*21.);
float chips=field(m*3.7);
float wander=.068*(noise2(vec2(m.y*.12,5.))-.5);
float wheelDist=abs(abs(m.x-${depot ? '6.925' : main ? '4.1' : '3.8'})-${depot ? '1.04' : main ? '2.05' : '1.9'}+wander);
float rut=1.-smoothstep(.055,.34,${depot ? 'wheelDist' : 'abs(wheelDist-1.02)'});
float grime=field(m*vec2(.74,.13));
float edge=1.-smoothstep(.009,.079,a+.10*(chips-.5)+.058*(grime-.5));
${
  main
    ? `// Leave the centre dashes intact at the Pagėgiai junctions.
float opening=st.x<.5?min(abs(m.y-438.),abs(m.y-504.)):min(abs(m.y-552.),abs(m.y-562.));
float shoulder=smoothstep(3.75,4.2,opening);
if(st.x<.5)shoulder*=smoothstep(8.,8.5,abs(m.y-963.5));
edge*=shoulder;`
    : ''
}
float wet=smoothstep(.3,.76,grime+.12*rut);
float pool=smoothstep(.67,.788,grime+.105*rut+.055*(chips-.5))*(1.-edge);
// Repairs of different sizes, with a dark seam around the cut.
vec2 cellSize=vec2(3.55,6.7);
vec2 tile=m/cellSize+vec2(.24,.09);
vec2 id=floor(tile);
float seed=hash21(id+3.19);
vec2 local=(fract(tile)-.5)*cellSize;
local.x+=local.y*(seed-.5)*.11;
vec2 cut=abs(local)-vec2(.38+.86*hash21(id+4.),.48+1.94*hash21(id+8.));
float seam=max(cut.x,cut.y)+.104*(chips-.5);
float repair=(1.-smoothstep(-.018,.018,seam))*step(.63,seed);
float tar=(1.-smoothstep(.008,.045,abs(seam)))*step(.63,seed);
float fracture=abs(m.y-5.8*floor(m.y/5.8)-2.9+.74*(noise2(m*.85)-.5)+.14*(chips-.5));
float crack=(1.-smoothstep(.004,.023,fracture))*smoothstep(.43,.64,noise2(m*.43));
float detail=1.-smoothstep(20.,65.,length(vViewPosition));
vec3 stone=mix(albedo*.74,vec3(.072,.075,.082),.32);
stone=mix(stone,vec3(.037,.041,.046)*(.65+.74*grit),repair*.83);
stone*=1.-detail*(.54*tar+.68*crack);
albedo=stone*(1.07-.24*wet-.23*rut-.18*pool+.12*(grit-.5));
${
  main
    ? `float dash=step(.667,fract(st.y))*step(.492,a);
float stripe=step(abs(a-.041),.0075)*shoulder;
float paint=max(dash,stripe)*smoothstep(.19,.52,chips+.19*(grit-.5))*(1.-repair*.83);
albedo=mix(albedo,vec3(.51,.49,.42),paint*.91);`
    : ''
}
albedo=mix(albedo,texture2D(slush,q*1.41).rgb*.86,edge*.86);
`,
    `
float dry=.43+.46*texture2D(roughMap,q).g+.08*repair;
roughnessFactor=clamp(mix(dry-.21*wet-.09*rut,.108,pool)+edge*.23,.105,.94);
`,
    `(.08+.43*wet+.15*rut+.46*pool)*(1.-edge)`,
    `normal=normalize(mix(normal,nonPerturbedNormal,pool*.94));`,
  );
}

export const asphalt = pavement('main');
export const asphaltSide = pavement('branch');
export const yard = pavement('yard');

function shoulder(piled) {
  return surface(
    'asphalt_snow',
    'snow_02',
    0.81,
    'vec2(3.4,3.8)',
    { mud: 'withered_grass_Diffuse' },
    `
float across=${piled ? 'clamp(st.x/.261,0.,1.)' : 'clamp((abs(st.x-.5)-.27)*4.35,0.,1.)'};
float grit=field(q*6.);
float wash=field(q*vec2(3.2,.7));
float crust=smoothstep(.18,.83,across+.92*(wash-.5)+.44*(grit-.5));
float sludge=smoothstep(.38,.72,wash+.24*(grit-.5))*(1.-crust);
vec3 mudColour=texture2D(mud,q*1.4).rgb*vec3(.55,.45,.37);
vec3 salt=mix(albedo*.72,mudColour,.28+.59*sludge);
albedo=mix(salt,vec3(.68,.70,.72)*(.74+.4*grit),crust);
`,
    `roughnessFactor=.63+.28*crust-.31*sludge;`,
  );
}

export const bank = shoulder(true);
export const verge = shoulder(false);

// Object-space metres keep stains attached even to moving or instanced parts.
export function weatheredMetal(color) {
  const m = new T.MeshStandardMaterial({ color, roughness: 0.43, metalness: 0.59 });
  m.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vMetal;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      mat4 part=modelMatrix;
      #ifdef USE_INSTANCING
        part=part*instanceMatrix;
      #endif
      vMetal=position*vec3(length(part[0].xyz),length(part[1].xyz),length(part[2].xyz));
      #ifdef USE_INSTANCING
        vMetal+=fract(instanceMatrix[3].xyz*.714)*8.;
      #endif
    `,
      );
    shader.fragmentShader =
      varying +
      fieldNoise +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 faceUV=vMetal.xy+vec2(.73,.41)*vMetal.z;
        float grain=noise2(faceUV*126.);
        float stain=.68*field(faceUV*vec2(13.,2.8))+.32*noise2(faceUV*1.6);
        float oxide=smoothstep(.606,.736,stain+.19*(grain-.5)+.22*(noise2(faceUV*42.)-.5));
        vec3 rustColour=mix(vec3(.079,.027,.012),vec3(.28,.098,.029),grain);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.57*grain+.39*(stain-.5)),rustColour,oxide);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor=mix(roughness+.21*(grain-.5),.94,oxide);
      `,
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-oxide);');
  };
  return m;
}

// District tiles carry a continuous agricultural mask. Road edges use
// ordinary snow, without a second shader attribute or a second draw pass.
export const fields = snow.clone();
fields.customProgramCacheKey = () => snow.customProgramCacheKey() + '-crops';
fields.onBeforeCompile = (shader) => {
  snow.onBeforeCompile(shader);
  shader.vertexShader =
    'attribute float farmland; varying float crops;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n crops=farmland;',
    );
  shader.fragmentShader =
    'varying float crops;\n' +
    shader.fragmentShader.replace(
      'diffuseColor.rgb*=albedo;',
      `
 float across=dot(metres,vec2(.8,.6))+5.*sin(metres.y/57.)+2.*sin(metres.x/39.);
 float along=dot(metres,vec2(-.6,.8));
 float edge=abs(fract(across/184.+.5)-.5)*184.;
 float plot=hash21(vec2(floor(across/184.+.5),0.));
 float row=mix(across,along,step(.66,plot));
 float aa=fwidth(row);
 float furrow=(.5+.5*cos(row*5.7))*(1.-smoothstep(.15,.83,aa));
 float tracks=abs(abs(fract(row/26.+.5)-.5)*26.-.92);
 float rut=(1.-smoothstep(.10,.24+aa,tracks))*(1.-smoothstep(.25,1.4,aa));
 float harvest=crops*smoothstep(3.,16.,edge);
 float soilPatch=smoothstep(.35,.76,drift+.19*plot+.1*furrow);
 albedo=mix(albedo,earth,harvest*(.39*soilPatch+.26*rut+.09*furrow));
 albedo*=1.-crops*.18*(1.-smoothstep(1.,11.,edge));
 diffuseColor.rgb*=albedo;`,
    );
};
