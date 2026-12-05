// Zero-Dependency Hardware WebGL1 3D CAD Viewport Renderer
// Renders 100% of mesh triangles (up to 150K tris) solid & Z-buffered with two-sided Phong lighting + 3D build-plate grid.

const MESH_VERT = `
  attribute vec3 aPos;
  attribute vec3 aNorm;
  uniform vec3 uCenter;
  uniform float uScale;
  uniform float uSinY;
  uniform float uCosY;
  uniform float uSinX;
  uniform float uCosX;
  uniform float uAspect;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    // Convert CAD Z-up (x, y, z) -> Viewer Y-up (x, z, -y)
    vec3 p = vec3(
      (aPos.x - uCenter.x) * uScale,
      (aPos.z - uCenter.z) * uScale,
      -(aPos.y - uCenter.y) * uScale
    );
    vec3 n = vec3(aNorm.x, aNorm.z, -aNorm.y);

    // Yaw around Y
    float x1 = p.x * uCosY + p.z * uSinY;
    float z1 = -p.x * uSinY + p.z * uCosY;
    float nx1 = n.x * uCosY + n.z * uSinY;
    float nz1 = -n.x * uSinY + n.z * uCosY;

    // Pitch around X
    float y2 = p.y * uCosX - z1 * uSinX;
    float z2 = p.y * uSinX + z1 * uCosX;
    float ny2 = n.y * uCosX - nz1 * uSinX;
    float nz2 = n.y * uSinX + nz1 * uCosX;

    vNormal = normalize(vec3(nx1, ny2, nz2));
    vViewPos = vec3(x1, y2, z2);

    // Gentle CAD perspective
    float persp = 3.2 / max(1.2, 3.2 - z2 * 0.65);
    gl_Position = vec4((x1 * persp) / uAspect, y2 * persp, -z2 * 0.35, 1.0);
  }
`;

const MESH_FRAG = `
  precision mediump float;
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform float uUnlit;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    if (uUnlit > 0.5) {
      gl_FragColor = vec4(uColor, uAlpha);
      return;
    }
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 keyDir = normalize(vec3(0.45, 0.85, 0.75));
    vec3 fillDir = normalize(vec3(-0.6, -0.3, 0.5));
    float diffKey = abs(dot(n, keyDir));
    float diffFill = max(0.0, dot(n, fillDir)) * 0.28;
    float spec = pow(max(0.0, dot(reflect(-keyDir, n), vec3(0.0, 0.0, 1.0))), 24.0) * 0.16;
    float shade = 0.34 + 0.58 * diffKey + diffFill;
    vec3 col = clamp(uColor * shade + vec3(spec), 0.0, 1.0);
    gl_FragColor = vec4(col, uAlpha);
  }
`;

const GRID_VERT = `
  attribute vec3 aPos;
  uniform float uGridY;
  uniform float uZoom;
  uniform float uSinY;
  uniform float uCosY;
  uniform float uSinX;
  uniform float uCosX;
  uniform float uAspect;

  void main() {
    vec3 p = vec3(aPos.x * uZoom, uGridY, aPos.z * uZoom);
    float x1 = p.x * uCosY + p.z * uSinY;
    float z1 = -p.x * uSinY + p.z * uCosY;
    float y2 = p.y * uCosX - z1 * uSinX;
    float z2 = p.y * uSinX + z1 * uCosX;
    float persp = 3.2 / max(1.2, 3.2 - z2 * 0.65);
    gl_Position = vec4((x1 * persp) / uAspect, y2 * persp, -z2 * 0.35 + 0.002, 1.0);
  }
`;

const GRID_FRAG = `
  precision mediump float;
  uniform vec4 uColor;
  void main() {
    gl_FragColor = uColor;
  }
`;

function hexToRgbNorm(hex) {
  const clean = String(hex || '#F97316').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [0.976, 0.451, 0.086];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function compileProgram(gl, vsSrc, fsSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function buildGridVertices(halfExtent = 0.85, divisions = 14) {
  const verts = [];
  const step = (halfExtent * 2) / divisions;
  for (let i = 0; i <= divisions; i++) {
    const c = -halfExtent + i * step;
    verts.push(-halfExtent, 0, c, halfExtent, 0, c);
    verts.push(c, 0, -halfExtent, c, 0, halfExtent);
  }
  return new Float32Array(verts);
}

function buildWireframeFromTriangles(positions, maxTris = 28000) {
  const triCount = Math.min(maxTris, Math.floor(positions.length / 9));
  const lines = new Float32Array(triCount * 18);
  let wp = 0;
  for (let i = 0; i < triCount; i++) {
    const o = i * 9;
    // Edge 1-2
    lines[wp++] = positions[o]; lines[wp++] = positions[o + 1]; lines[wp++] = positions[o + 2];
    lines[wp++] = positions[o + 3]; lines[wp++] = positions[o + 4]; lines[wp++] = positions[o + 5];
    // Edge 2-3
    lines[wp++] = positions[o + 3]; lines[wp++] = positions[o + 4]; lines[wp++] = positions[o + 5];
    lines[wp++] = positions[o + 6]; lines[wp++] = positions[o + 7]; lines[wp++] = positions[o + 8];
    // Edge 3-1
    lines[wp++] = positions[o + 6]; lines[wp++] = positions[o + 7]; lines[wp++] = positions[o + 8];
    lines[wp++] = positions[o]; lines[wp++] = positions[o + 1]; lines[wp++] = positions[o + 2];
  }
  return lines;
}

/**
 * Create a reusable WebGL CAD renderer bound to a <canvas>. Returns null if WebGL is unsupported.
 */
export function createWebglCadRenderer(canvas) {
  if (!canvas) return null;
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true })
    || canvas.getContext('experimental-webgl', { antialias: true, alpha: true });
  if (!gl) return null;

  const meshProg = compileProgram(gl, MESH_VERT, MESH_FRAG);
  const gridProg = compileProgram(gl, GRID_VERT, GRID_FRAG);
  if (!meshProg || !gridProg) return null;

  const posBuf = gl.createBuffer();
  const normBuf = gl.createBuffer();
  const edgeBuf = gl.createBuffer();
  const wireBuf = gl.createBuffer();
  const gridBuf = gl.createBuffer();

  const gridData = buildGridVertices(0.9, 14);
  gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
  gl.bufferData(gl.ARRAY_BUFFER, gridData, gl.STATIC_DRAW);

  let cachedMeshRef = null;
  let triVertexCount = 0;
  let edgeVertexCount = 0;
  let wireVertexCount = 0;

  const uploadMeshIfChanged = (meshData) => {
    if (meshData === cachedMeshRef) return;
    cachedMeshRef = meshData;
    triVertexCount = 0;
    edgeVertexCount = 0;
    wireVertexCount = 0;
    if (!meshData) return;

    if (meshData.positions && meshData.positions.length >= 9) {
      triVertexCount = Math.floor(meshData.positions.length / 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, meshData.positions, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, meshData.normals, gl.STATIC_DRAW);

      const wireLines = buildWireframeFromTriangles(meshData.positions);
      wireVertexCount = Math.floor(wireLines.length / 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
      gl.bufferData(gl.ARRAY_BUFFER, wireLines, gl.STATIC_DRAW);
    }

    if (meshData.edgePositions && meshData.edgePositions.length >= 6) {
      edgeVertexCount = Math.floor(meshData.edgePositions.length / 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, meshData.edgePositions, gl.STATIC_DRAW);
    }
  };

  return {
    render({ meshData, width, height, dpr, rotation, zoom, scalePercent, colorHex, isWireframe, isLight }) {
      uploadMeshIfChanged(meshData);

      const targetW = Math.max(1, Math.floor(width * dpr));
      const targetH = Math.max(1, Math.floor(height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      gl.viewport(0, 0, targetW, targetH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      const aspect = Math.max(0.5, width / Math.max(1, height));
      const radX = (rotation.x * Math.PI) / 180;
      const radY = (rotation.y * Math.PI) / 180;
      const sinY = Math.sin(radY), cosY = Math.cos(radY);
      const sinX = Math.sin(radX), cosX = Math.cos(radX);

      const { min, max } = meshData;
      const spanX = Math.max(0.01, max.x - min.x);
      const spanY = Math.max(0.01, max.y - min.y);
      const spanZ = Math.max(0.01, max.z - min.z);
      const maxSpan = Math.max(spanX, spanY, spanZ);
      const cx = (min.x + max.x) / 2;
      const cy = (min.y + max.y) / 2;
      const cz = (min.z + max.z) / 2;

      const modelScale = (1.32 * zoom * (scalePercent / 100)) / maxSpan;
      const gridY = -(spanZ * 0.5 * modelScale) - 0.025;

      // 1) Draw 3D Build-Plate Grid right below model bottom
      gl.useProgram(gridProg);
      const gPosLoc = gl.getAttribLocation(gridProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
      gl.enableVertexAttribArray(gPosLoc);
      gl.vertexAttribPointer(gPosLoc, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uGridY'), gridY);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uZoom'), Math.max(0.75, zoom * (scalePercent / 100)));
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uSinY'), sinY);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uCosY'), cosY);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uSinX'), sinX);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uCosX'), cosX);
      gl.uniform1f(gl.getUniformLocation(gridProg, 'uAspect'), aspect);
      gl.uniform4fv(
        gl.getUniformLocation(gridProg, 'uColor'),
        isLight ? [0.06, 0.09, 0.16, 0.14] : [1.0, 1.0, 1.0, 0.13]
      );
      gl.drawArrays(gl.LINES, 0, gridData.length / 3);
      gl.disableVertexAttribArray(gPosLoc);

      // 2) Draw 3D Mesh / CAD Wireframe
      gl.useProgram(meshProg);
      const mPosLoc = gl.getAttribLocation(meshProg, 'aPos');
      const mNormLoc = gl.getAttribLocation(meshProg, 'aNorm');
      gl.uniform3f(gl.getUniformLocation(meshProg, 'uCenter'), cx, cy, cz);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uScale'), modelScale);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uSinY'), sinY);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uCosY'), cosY);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uSinX'), sinX);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uCosX'), cosX);
      gl.uniform1f(gl.getUniformLocation(meshProg, 'uAspect'), aspect);

      const rgb = hexToRgbNorm(colorHex);
      const uColorLoc = gl.getUniformLocation(meshProg, 'uColor');
      const uAlphaLoc = gl.getUniformLocation(meshProg, 'uAlpha');
      const uUnlitLoc = gl.getUniformLocation(meshProg, 'uUnlit');

      if (triVertexCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(mPosLoc);
        gl.vertexAttribPointer(mPosLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.enableVertexAttribArray(mNormLoc);
        gl.vertexAttribPointer(mNormLoc, 3, gl.FLOAT, false, 0, 0);

        if (!isWireframe) {
          gl.uniform3fv(uColorLoc, rgb);
          gl.uniform1f(uAlphaLoc, 1.0);
          gl.uniform1f(uUnlitLoc, 0.0);
          gl.drawArrays(gl.TRIANGLES, 0, triVertexCount);
        } else {
          // Subtle translucent silhouette + crisp mesh wireframe
          gl.uniform3fv(uColorLoc, rgb);
          gl.uniform1f(uAlphaLoc, 0.22);
          gl.uniform1f(uUnlitLoc, 0.0);
          gl.drawArrays(gl.TRIANGLES, 0, triVertexCount);

          if (wireVertexCount > 0) {
            gl.disableVertexAttribArray(mNormLoc);
            gl.vertexAttrib3f(mNormLoc, 0, 0, 1);
            gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
            gl.vertexAttribPointer(mPosLoc, 3, gl.FLOAT, false, 0, 0);
            gl.uniform3fv(uColorLoc, rgb);
            gl.uniform1f(uAlphaLoc, 0.85);
            gl.uniform1f(uUnlitLoc, 1.0);
            gl.drawArrays(gl.LINES, 0, wireVertexCount);
          }
        }
        gl.disableVertexAttribArray(mPosLoc);
        gl.disableVertexAttribArray(mNormLoc);
      }

      // 3) Draw crisp CAD B-Rep / Circle edges (STEP files)
      if (edgeVertexCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
        gl.enableVertexAttribArray(mPosLoc);
        gl.vertexAttribPointer(mPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.vertexAttrib3f(mNormLoc, 0, 0, 1);
        const edgeRgb = !isWireframe && triVertexCount > 0
          ? (isLight ? [0.06, 0.09, 0.16] : [1.0, 1.0, 1.0])
          : rgb;
        gl.uniform3fv(uColorLoc, edgeRgb);
        gl.uniform1f(uAlphaLoc, !isWireframe && triVertexCount > 0 ? 0.55 : 0.95);
        gl.uniform1f(uUnlitLoc, 1.0);
        gl.drawArrays(gl.LINES, 0, edgeVertexCount);
        gl.disableVertexAttribArray(mPosLoc);
      }
    },
    destroy() {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(edgeBuf);
      gl.deleteBuffer(wireBuf);
      gl.deleteBuffer(gridBuf);
      gl.deleteProgram(meshProg);
      gl.deleteProgram(gridProg);
    }
  };
}
