// Dessin à l'encre : contours, hachures dans les ombres, ciel en aplats, grain de papier.
// flatColor : couleur à plat ; light : lumière et ombres ; normalDepth : normale (longueur = type d'objet) et distance.
varying vec2 u;
uniform sampler2D flatColor, light, normalDepth, grain;
uniform vec2 texel;
uniform mat4 inverseProjection, cameraWorld;
uniform vec3 cameraPosition3, skyTop, skyLow, lightTint, shadowTint, inkColor, starDirection, starColor, lamp, sandLow, sandTop;
uniform float night, boil, heatHaze, dpr, gust, lampGlow, lampReach;
// sans vent, tout ce qui dessine le sable disparaît à la compilation
#ifdef CALM
const float wind = 0.;
#else
uniform float wind;
#endif
float h1(vec2 p) {
  p = fract(p*vec2(123.34, 456.21));
  p += dot(p, p+45.32);
  return fract(p.x*p.y);
}
float ns(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1, 0)), f.x), mix(h1(i+vec2(0, 1)), h1(i+vec2(1, 1)), f.x), f.y);
}
float line(float v, float w) {
  float f = fwidth(v), d = abs(fract(v)-.5);
  return 1.-smoothstep(w-f*.8, w+f*.8, d);
}
// Les mêmes hasards, lus dans une petite image : bien moins chers, la tempête en demande beaucoup.
vec4 dice(vec2 p) {
  return texelFetch(grain, ivec2(p)&63, 0);
}
float soft(vec2 p) {
  vec2 i = floor(p), f = p-i;
  return texture2D(grain, (i+f*f*(3.-2.*f)+.5)/64.).r;
}
// Traînées de sable : des traits couchés par le vent, qui filent vers la droite. size : longueur et épaisseur.
float streaks(vec2 p, vec2 size, float speed, float amount) {
  float row = p.y/size.y, id = floor(row);
  vec4 lane = dice(vec2(id, 5.));
  float x = p.x/size.x+lane.x*40.-gust*speed*(.7+.6*lane.y);
  float cell = floor(x), f = x-cell;
  // plus épais à l'avant, effilé derrière
  float body = smoothstep(0., .75, f)*smoothstep(1., .93, f);
  return step(1.-amount, dice(vec2(cell, id)).z)*(1.-smoothstep(.3*body, .3*body+.22, abs(row-id-.5)))*step(.02, body);
}
vec3 nrm(vec4 t) {
  return t.a <= 0.?vec3(0.):normalize(t.xyz);
}
void main() {
  vec2 fc = u/texel/dpr;
  // pixels d'écran
  vec2 wob = (vec2(ns(fc*.035+boil), ns(fc*.035+40.+boil))-.5)*2.5+(vec2(ns(fc*.16+boil), ns(fc*.16+9.))-.5)*1.1;
  vec2 q = u+wob*texel*dpr;
  q.x += heatHaze*.0011*sin(u.y*150.+boil*9.)*smoothstep(.2, .5, u.y)*smoothstep(.75, .5, u.y);
  vec4 c = texture2D(normalDepth, q);
  float D = c.a <= 0.?900.:c.a;
  vec3 n = nrm(c);
  float kind = length(c.xyz);
  vec4 far = inverseProjection*vec4(u*2.-1., 1., 1.);
  vec3 ray = far.xyz/far.w;
  vec3 P = cameraPosition3+mat3(cameraWorld)*(ray/-ray.z*D);
  vec3 dir = normalize(mat3(cameraWorld)*ray);
  // sable en l'air : la vue se bouche, par bandes
  float haze = 0.;
  if (wind>0.) {
    haze = 1.-exp(-pow(D/mix(700., 42., sqrt(wind)), 1.6));
    haze += .16*(soft(vec2(fc.x*.004-gust*.9, fc.y*.022))-.5)*step(.02, haze);
    haze = c.a <= 0.?step(.97, wind):min(1., floor(haze*7.+.5)/7.);
  }
  // rien à dessiner derrière un voile opaque
  bool hidden = haze >= 1.;
  // traits de contour
  float near = smoothstep(70., 8., D), w = (.75+.75*near)*dpr;
  float e = 0., eo = 0.;
  vec3 al = texture2D(flatColor, q).rgb;
  for (int i = 0;i<4 && !hidden;i++) {
    vec2 dd = (i == 0?vec2(1, 0):i == 1?vec2(0, 1):i == 2?vec2(.7, .7):vec2(.7, -.7))*texel*w;
    vec4 a = texture2D(normalDepth, q+dd), b = texture2D(normalDepth, q-dd);
    float da = a.a <= 0.?900.:a.a, db = b.a <= 0.?900.:b.a;
    float lap = abs(da+db-2.*D)/min(D, min(da, db));
    e = max(e, smoothstep(.025, .06, lap));
    bool land = kind>1.5 && kind<2.5;
    float dn = 1.-dot(nrm(a), nrm(b));
    if (!land || D<45.)e = max(e, (land?.0:1.)*smoothstep(.25, .55, dn)*smoothstep(75., 30., D));
    vec3 dc = abs(texture2D(flatColor, q+dd).rgb-texture2D(flatColor, q-dd).rgb);
    e = max(e, smoothstep(.12, .3, max(dc.r, max(dc.g, dc.b))));
  }
  vec3 col = skyLow;
  if (hidden) {
    e = 0.;
  } else if (c.a <= 0.) {
    // ciel en aplats, bords tremblés
    float y = dir.y+.012*(ns(fc*.012+3.)-.5);
    float k = clamp(y/.42, 0., 1.);
    k = floor(k*6.+.02)/6.;
    col = mix(skyLow, skyTop, pow(k, .8));
    float m = dot(dir, normalize(starDirection)), an = acos(clamp(m, -1., 1.));
    float disc = 1.-smoothstep(.05, .0514, an+.0012*ns(fc*.1));
    for (int i = 1;i<4;i++) {
      float r = .05+.045*float(i);
      col = mix(col, starColor, .22*(1.-step(r, an))*(1.-night));
    }
    col = mix(col, starColor, disc);
    col = mix(col, inkColor, (1.-smoothstep(.0009, .0021, abs(an-.0507)))*.95);
    if (night*(1.-wind)>.05) {
      vec2 g = vec2(atan(dir.x, -dir.z), dir.y)*46.;
      vec2 id = floor(g);
      vec2 r = vec2(h1(id), h1(id+7.));
      vec2 s = fract(g)-.2-.6*r;
      float b = h1(id+3.);
      float st = step(.72, b)*(1.-smoothstep(.02+.05*(b-.72)*3., .035+.05*(b-.72)*3., length(s)));
      float big = step(.965, b)*max(1.-smoothstep(.012, .025, abs(s.x)+.12*abs(s.y)), 1.-smoothstep(.012, .025, abs(s.y)+.12*abs(s.x)))*step(length(s), .2);
      col = mix(col, vec3(1., .96, .82), max(st, big)*night*(1.-disc)*(1.-wind));
    }
  } else {
    bool land = kind>1.5 && kind<2.5;
    float lum = texture2D(light, q).r;
    float inkl = 0.;
    if (land) {
      float r = length(P.xz*vec2(1., 1.15))+5.*ns(P.xz*.12)+1.5*ns(P.xz*.5);
      float pan = 1.-smoothstep(29.8, 30.2, r);
      al = mix(al, vec3(.965, .9, .78), pan);
      // craquelures de l'argile
      if (pan>.5 && D<75.) {
        vec2 g = P.xz*.5;
        vec2 id = floor(g), f = fract(g);
        float d1 = 9., d2 = 9.;
        for (int j = -1;j <= 1;j++)for (int i = -1;i <= 1;i++) {
          vec2 b = vec2(i, j);
          vec2 o = vec2(h1(id+b), h1(id+b+31.));
          float d = length(b+o-f);
          if (d<d1) {
            d2 = d1;
            d1 = d;
          } else if (d<d2)d2 = d;
        }
        float cr = d2-d1;
        float fw = max(fwidth(g.x), fwidth(g.y));
        inkl = max(inkl, (1.-smoothstep(.012, .02+fw*1.3, cr))*smoothstep(.25, .6, ns(P.xz*.35))*smoothstep(60., 22., D)*.9);
      }
      // rides de sable : lignes cassées qui suivent la pente
      else if (pan<.5) {
        float v = P.z*.32+P.x*.1+1.6*ns(P.xz*.07)+P.y*.22;
        float dash = smoothstep(.52, .6, ns(vec2(P.x*.13+P.y*.1, floor(v)*7.3)));
        inkl = max(inkl, line(v, .035)*dash*smoothstep(230., 60., D)*.65);
      }
      // sable qui court au ras du sol
      if (wind>0.) {
        vec2 g = vec2(P.x*.1-gust*1.1, P.z*1.2+P.y*.5+1.1*soft(P.xz*.16));
        float run = soft(g)*.62+soft(g*vec2(2.7, 2.1)+7.)*.38;
        float edge = mix(.86, .5, wind), aa = fwidth(run)+.004;
        // rien ne court sous la bâche, autour de la lampe
        float open = smoothstep(3.6, 4.1, length(P-lamp)/lampReach);
        float veil = smoothstep(edge-aa, edge+aa, run)*smoothstep(160., 60., D)*open;
        al = mix(al, mix(al, vec3(1., .86, .62), .55), veil);
        inkl *= 1.-veil*.8;
        inkl = max(inkl, (1.-smoothstep(aa, aa*2.5, abs(run-edge)))*smoothstep(60., 15., D)*.45*open);
      }
    }
    float lq = lum+.02*(ns(fc*.05)-.5), t1 = clamp(.5+(lq-.29)/max(fwidth(lq)*1.2, .003), 0., 1.), t2 = smoothstep(.02, .05, lum);
    if (kind>2.5)t1 = 1.;
    float dl = length((P-lamp)*vec3(1., 1., 1.1))/lampReach;
    float ln = lampGlow*(1.-smoothstep(6.6, 6.75, dl+.5*ns(P.xz*1.5))), ln2 = lampGlow*(1.-smoothstep(3.7, 3.8, dl+.4*ns(P.xz*1.5)));
    vec3 lc = al*lightTint, sc2 = al*shadowTint;
    col = mix(sc2, lc, t1);
    col = mix(col, al*vec3(1., .8, .5)*.85, ln*.75);
    col = mix(col, al*vec3(1., .88, .55)*1.05, ln2);
    if (kind>2.5)col = mix(al, al*1.08, lampGlow);
    // hachures dans l'ombre
    float s = (1.-t1)*(1.-ln);
    float hh;
    if (land) {
      float v = (P.x*.55-P.z*.35+P.y*1.25)*(D<40.?1.5:D<110.?.7:.36)+.7*ns(P.xz*.09);
      hh = line(v, .07)*smoothstep(.3, .42, ns(vec2(P.z*.12+P.y*.05, floor(v)*3.1)));
    } else {
      float v = (fc.x*.72+fc.y)*.135;
      hh = line(v, .1);
      float v2 = (fc.x*.72-fc.y)*.12;
      hh = max(hh, line(v2, .07)*(1.-t2)*step(n.y, .2)*.8);
    }
    inkl = max(inkl, hh*s*(land?.62:.8));
    // lointain : encre plus pâle, couleur qui rejoint l'horizon
    float fog = smoothstep(60., 330., D);
    fog = floor(fog*5.+.5)/5.;
    col = mix(col, skyLow, fog*.62);
    inkl *= 1.-fog*.6;
    col = mix(col, inkColor, inkl*.82);
    e *= 1.-fog*.45;
  }
  col = mix(col, inkColor, clamp(e, 0., 1.));
  if (wind>0.) {
    // le sable en suspension : clair près du sol, sombre en hauteur, en nappes que le vent couche
    float high = dir.y+.07*(soft(vec2(fc.x*.0016-gust*.12, fc.y*.009))-.5);
    vec3 sand = mix(sandLow, sandTop, floor(clamp(high*3.+.12, 0., 1.)*6.+.5)/6.);
    if (c.a>0. || hidden) {
      col = mix(col, sand, haze);
    } else {
      // un mur monte à l'horizon, plus haut du côté du vent
      float side = atan(dir.x, -dir.z);
      vec2 g = vec2(side*4.-gust*.04, dir.y*1.6);
      float puff = .1*abs(2.*ns(g*1.8)-1.)+.045*abs(2.*ns(g*5.+4.)-1.);
      float depth = wind*(.46-.2*side)+smoothstep(.45, .9, wind)+puff*min(1., wind*2.5)-dir.y, aa = fwidth(depth)+.0004;
      col = mix(col, sand, smoothstep(0., aa, depth));
      float v = depth*8.+1.5*ns(g*2.3+9.);
      float folds = line(v, .03)*step(.02, depth)*smoothstep(.45, .5, ns(vec2(side*9., floor(v)*5.)));
      float rim = 1.-smoothstep(aa*1.5, aa*3., abs(depth));
      col = mix(col, inkColor, max(rim, folds*.5)*.8*smoothstep(1., .7, wind));
    }
    // sable arraché aux crêtes
    float strength = smoothstep(.08, .3, wind)*smoothstep(.9, .5, wind);
    if (strength>0. && D>35.) {
      float plume = 0.;
      for (int i = 1;i<4;i++) {
        vec4 a = texture2D(normalDepth, u-vec2(.008, .0035)*float(i));
        if (a.a>30. && length(a.xyz)>1.5 && D>a.a*1.2) plume = max(plume, 1.1-.27*float(i));
      }
      float torn = soft(vec2(fc.x*.016-gust*3.5, fc.y*.17+fc.x*.012));
      col = mix(col, mix(sandLow, vec3(1., .95, .82), .5), step(1.-plume*strength, torn)*.7);
    }
    // traînées à l'encre : au ras du sol quand le vent se lève, partout dans la tempête,
    // rares près de lui, à l'abri du 4x4
    vec2 p = vec2(fc.x, fc.y+fc.x*.045+14.*soft(vec2(fc.x*.003-gust*.4, fc.y*.006)));
    float reach = mix(-.16, .9, wind*wind);
    float open = wind*smoothstep(reach+.12, reach, dir.y)*mix(.1, 1., smoothstep(6., 17., D));
    float pale = max(streaks(p, vec2(420., 9.), 2.6, .3*open), streaks(p+300., vec2(240., 5.), 3.4, .3*open));
    float dark = max(streaks(p+90., vec2(330., 6.), 3.1, .15*open), streaks(p+510., vec2(620., 15.), 2.2, .07*open));
    col = mix(col, mix(sandLow, vec3(1., .93, .78), .4*(1.-night)), pale*.6);
    col = mix(col, inkColor, dark*.75);
  }
  // papier
  float g = ns(fc*.9)*.5+ns(fc*.33)*.3+ns(fc*vec2(.05, .6))*.2;
  col *= .955+.075*g;
  col = mix(col, vec3(.97, .93, .83), .035*(1.-night));
  gl_FragColor = vec4(col, 1.);
}
