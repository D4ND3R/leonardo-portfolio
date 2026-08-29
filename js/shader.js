/* ══════════════════════════════════════════════════════════════════
   CINEMATIC AMBIENT BACKGROUND SHADER
   Pure WebGL / GLSL — With Viewport Culling for 60 FPS Performance
   ══════════════════════════════════════════════════════════════════ */

(function () {
  const canvas = document.getElementById('shader-canvas');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { powerPreference: 'low-power', antialias: false }) ||
             canvas.getContext('experimental-webgl');
  if (!gl) return;

  const vsSource = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fsSource = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform float u_scroll;

    // Simplex 2D noise helpers
    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
               -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
        + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
        dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      
      // Aspect ratio correction
      vec2 p = uv * 2.0 - 1.0;
      p.x *= u_resolution.x / u_resolution.y;

      float time = u_time * 0.15;
      float scrollOffset = u_scroll * 0.0004;

      // Base fluid organic noise layers
      float n1 = snoise(p * 0.65 + vec2(time * 0.2, scrollOffset * 0.8));
      float n2 = snoise(p * 1.3 - vec2(time * 0.15, scrollOffset * 0.5 + n1 * 0.4));
      float n3 = snoise(p * 2.2 + vec2(n2 * 0.5, time * 0.25));

      float field = n1 * 0.5 + n2 * 0.35 + n3 * 0.15;

      vec3 colorBg     = vec3(0.02, 0.02, 0.025); // #050506
      vec3 colorDeep   = vec3(0.00, 0.08, 0.25);  // #001440
      vec3 colorBlue   = vec3(0.00, 0.31, 1.00);  // #0050FF
      vec3 colorCyan   = vec3(0.00, 0.84, 1.00);  // #00D6FF

      float glowCenter = smoothstep(0.8, -0.4, length(p - vec2(0.3, 0.2 - scrollOffset * 0.2)));
      float aura = smoothstep(-0.2, 0.7, field) * glowCenter;

      vec3 finalColor = mix(colorBg, colorDeep, smoothstep(0.0, 0.5, aura));
      finalColor = mix(finalColor, colorBlue, smoothstep(0.35, 0.85, aura) * 0.7);
      finalColor = mix(finalColor, colorCyan, smoothstep(0.7, 1.0, aura) * 0.45);

      // Noise dither
      float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.015;
      finalColor += dither;

      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return;
  }

  const positionLocation = gl.getAttribLocation(program, "position");
  const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
  const timeLocation = gl.getUniformLocation(program, "u_time");
  const scrollLocation = gl.getUniformLocation(program, "u_scroll");

  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,
     1, -1,
    -1,  1,
    -1,  1,
     1, -1,
     1,  1,
  ]), gl.STATIC_DRAW);

  let currentScroll = 0;
  let targetScroll = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = window.innerWidth * dpr;
    const height = window.innerHeight * dpr;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => {
    targetScroll = window.scrollY || window.pageYOffset || 0;
  }, { passive: true });

  resize();

  let startTime = performance.now();
  let isTabVisible = true;

  document.addEventListener('visibilitychange', () => {
    isTabVisible = !document.hidden;
  });

  function render() {
    // VIEWPORT CULLING: Only render if tab is visible AND hero is in viewport (scrollY < innerHeight * 1.3)
    const isHeroInView = targetScroll < window.innerHeight * 1.3;

    if (isTabVisible && isHeroInView) {
      const now = performance.now();
      const elapsed = (now - startTime) * 0.001;

      currentScroll += (targetScroll - currentScroll) * 0.08;

      gl.useProgram(program);
      gl.enableVertexAttribArray(positionLocation);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform1f(timeLocation, elapsed);
      gl.uniform1f(scrollLocation, currentScroll);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
