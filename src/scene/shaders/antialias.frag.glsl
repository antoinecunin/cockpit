// Lissage des bords (FXAA), appliqué à l'image déjà dessinée.
varying vec2 u;
uniform sampler2D t;
uniform vec2 px;
float l(vec3 c) {
  return dot(c, vec3(.3, .59, .11));
}
void main() {
  vec3 m = texture2D(t, u).rgb;
  float a = l(texture2D(t, u+vec2(-1, -1)*px).rgb), b = l(texture2D(t, u+vec2(1, -1)*px).rgb), c = l(texture2D(t, u+vec2(-1, 1)*px).rgb), d = l(texture2D(t, u+vec2(1, 1)*px).rgb), o = l(m);
  float lo = min(o, min(min(a, b), min(c, d))), hi = max(o, max(max(a, b), max(c, d)));
  if (hi-lo<.06) {
    gl_FragColor = vec4(m, 1.);
    return;
  }
  vec2 g = vec2(-((a+b)-(c+d)), (a+c)-(b+d));
  float r = max((a+b+c+d)*.03, .0078);
  g = clamp(g/(min(abs(g.x), abs(g.y))+r), -8., 8.)*px;
  vec3 A = .5*(texture2D(t, u+g*(1./3.-.5)).rgb+texture2D(t, u+g*(2./3.-.5)).rgb), B = A*.5+.25*(texture2D(t, u-g*.5).rgb+texture2D(t, u+g*.5).rgb);
  float k = l(B);
  gl_FragColor = vec4(k<lo || k>hi?A:B, 1.);
}
