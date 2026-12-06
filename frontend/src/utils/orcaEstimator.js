// Pure Client-Side Mesh Geometry & OrcaSlicer Process Estimator

export const ORCA_NOZZLES = [0.2, 0.4, 0.6];

export const ORCA_PROCESS_PRESETS = [
  {
    value: '0.12',
    label: '0.12mm Fine',
    badge: 'Ultra Detail',
    desc: 'Smooth curved surfaces',
    multiplier: 1.22,
    speedFactor: 0.72
  },
  {
    value: '0.16',
    label: '0.16mm Optimal',
    badge: 'Balanced',
    desc: 'High strength & clean walls',
    multiplier: 1.08,
    speedFactor: 0.88
  },
  {
    value: '0.20',
    label: '0.20mm Standard',
    badge: 'Recommended',
    desc: 'Standard farm profile',
    multiplier: 1.0,
    speedFactor: 1.0
  },
  {
    value: '0.28',
    label: '0.28mm Draft',
    badge: 'Fastest',
    desc: 'Rapid fitment prototypes',
    multiplier: 0.9,
    speedFactor: 1.28
  }
];

export const ORCA_INFILL_PATTERNS = [
  { id: 'Gyroid', label: 'Gyroid', sub: 'Isotropic Stress', densityFactor: 1.04, timeFactor: 1.06 },
  { id: 'Cross', label: 'Cross Hatch', sub: 'Balanced Mesh', densityFactor: 1.02, timeFactor: 1.03 },
  { id: 'Honeycomb', label: 'Honeycomb', sub: 'Rigid Core', densityFactor: 1.08, timeFactor: 1.1 },
  { id: 'Grid', label: 'Grid', sub: 'Fast Classic', densityFactor: 1.0, timeFactor: 0.96 }
];

export const ORCA_SUPPORT_MODES = [
  { id: 'none', label: 'None', desc: 'Flat / No Overhangs', weightOverhead: 0, timeOverhead: 0 },
  { id: 'tree', label: 'Tree (Auto)', desc: 'Organic Breakaway', weightOverhead: 0.11, timeOverhead: 0.14 },
  { id: 'normal', label: 'Normal (Auto)', desc: 'Classic Grid Pillars', weightOverhead: 0.15, timeOverhead: 0.18 }
];

function signedTetraVolume(x1, y1, z1, x2, y2, z2, x3, y3, z3) {
  return (
    x1 * (y2 * z3 - y3 * z2) -
    x2 * (y1 * z3 - y3 * z1) +
    x3 * (y1 * z2 - y2 * z1)
  ) / 6.0;
}

function isFinitePoint(x, y, z) {
  return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
}

const MAX_WEBGL_TRIS = 150000;

/**
 * Pack triangle vertex arrays ([p1, p2, p3]) into CAD Z-up Float32Array positions & face normals for hardware WebGL rendering.
 * Also keeps a lightweight sampledTriangles subset for optional 2D canvas fallback.
 */
function buildTypedMeshBuffers(allTris) {
  const total = allTris.length;
  const webglStep = Math.max(1, Math.floor(total / MAX_WEBGL_TRIS));
  const webglCount = Math.min(MAX_WEBGL_TRIS, Math.ceil(total / webglStep));
  const positions = new Float32Array(webglCount * 9);
  const normals = new Float32Array(webglCount * 9);
  const sampledTriangles = [];
  const sampleStep = Math.max(1, Math.floor(total / 1800));

  let ptr = 0;
  for (let i = 0; i < total && ptr < positions.length; i += webglStep) {
    const tri = allTris[i];
    const p1 = tri[0], p2 = tri[1], p3 = tri[2];

    positions[ptr] = p1.x; positions[ptr + 1] = p1.y; positions[ptr + 2] = p1.z;
    positions[ptr + 3] = p2.x; positions[ptr + 4] = p2.y; positions[ptr + 5] = p2.z;
    positions[ptr + 6] = p3.x; positions[ptr + 7] = p3.y; positions[ptr + 8] = p3.z;

    const ax = p2.x - p1.x, ay = p2.y - p1.y, az = p2.z - p1.z;
    const bx = p3.x - p1.x, by = p3.y - p1.y, bz = p3.z - p1.z;
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen; ny /= nLen; nz /= nLen;

    normals[ptr] = nx; normals[ptr + 1] = ny; normals[ptr + 2] = nz;
    normals[ptr + 3] = nx; normals[ptr + 4] = ny; normals[ptr + 5] = nz;
    normals[ptr + 6] = nx; normals[ptr + 7] = ny; normals[ptr + 8] = nz;

    ptr += 9;
  }

  for (let i = 0; i < total && sampledTriangles.length < 1800; i += sampleStep) {
    sampledTriangles.push(allTris[i]);
  }

  return {
    positions: ptr === positions.length ? positions : positions.subarray(0, ptr),
    normals: ptr === normals.length ? normals : normals.subarray(0, ptr),
    sampledTriangles
  };
}

/**
 * Pack wireframe edges ([[p1, p2], ...]) into Float32Array segments for WebGL line rendering.
 */
function buildTypedEdgeBuffer(edges) {
  const count = Math.min(edges.length, 60000);
  const edgePositions = new Float32Array(count * 6);
  let ptr = 0;
  for (let i = 0; i < count; i++) {
    const [p1, p2] = edges[i];
    edgePositions[ptr] = p1.x; edgePositions[ptr + 1] = p1.y; edgePositions[ptr + 2] = p1.z;
    edgePositions[ptr + 3] = p2.x; edgePositions[ptr + 4] = p2.y; edgePositions[ptr + 5] = p2.z;
    ptr += 6;
  }
  return edgePositions;
}

/**
 * Parse binary or ASCII STL ArrayBuffer into full WebGL typed buffers, bounding box, and exact volume (cm3).
 */
export function parseStlBufferGeometry(buffer) {
  if (!buffer || buffer.byteLength < 84) {
    return {
      trianglesCount: 2500,
      isRealMesh: false,
      dimensions: { x: 60, y: 50, z: 30 },
      volumeCm3: 0
    };
  }

  const dataView = new DataView(buffer);
  const trianglesCount = dataView.getUint32(80, true);
  const expectedSize = 84 + trianglesCount * 50;

  // Detect ASCII STL cleanly (some binary STLs start with "solid", so verify actual "facet normal" text)
  const headText = new TextDecoder('ascii').decode(buffer.slice(0, Math.min(256, buffer.byteLength)));
  const looksLikeAscii = /^\s*solid\b/i.test(headText) && /facet\s+normal/i.test(headText);
  const isBinary =
    !looksLikeAscii &&
    trianglesCount > 0 &&
    trianglesCount < 2500000 &&
    buffer.byteLength >= expectedSize &&
    buffer.byteLength <= expectedSize + 65536;

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let signedVolMm3 = 0;

  if (isBinary) {
    const webglStep = Math.max(1, Math.floor(trianglesCount / MAX_WEBGL_TRIS));
    const webglCount = Math.min(MAX_WEBGL_TRIS, Math.ceil(trianglesCount / webglStep));
    const positions = new Float32Array(webglCount * 9);
    const normals = new Float32Array(webglCount * 9);
    const sampledTriangles = [];
    const sampleStep = Math.max(1, Math.floor(trianglesCount / 1800));

    let ptr = 0;
    let offset = 84;

    for (let i = 0; i < trianglesCount; i++) {
      const v1x = dataView.getFloat32(offset + 12, true);
      const v1y = dataView.getFloat32(offset + 16, true);
      const v1z = dataView.getFloat32(offset + 20, true);
      const v2x = dataView.getFloat32(offset + 24, true);
      const v2y = dataView.getFloat32(offset + 28, true);
      const v2z = dataView.getFloat32(offset + 32, true);
      const v3x = dataView.getFloat32(offset + 36, true);
      const v3y = dataView.getFloat32(offset + 40, true);
      const v3z = dataView.getFloat32(offset + 44, true);

      if (isFinitePoint(v1x, v1y, v1z) && isFinitePoint(v2x, v2y, v2z) && isFinitePoint(v3x, v3y, v3z)) {
        if (v1x < minX) minX = v1x; if (v1x > maxX) maxX = v1x;
        if (v2x < minX) minX = v2x; if (v2x > maxX) maxX = v2x;
        if (v3x < minX) minX = v3x; if (v3x > maxX) maxX = v3x;

        if (v1y < minY) minY = v1y; if (v1y > maxY) maxY = v1y;
        if (v2y < minY) minY = v2y; if (v2y > maxY) maxY = v2y;
        if (v3y < minY) minY = v3y; if (v3y > maxY) maxY = v3y;

        if (v1z < minZ) minZ = v1z; if (v1z > maxZ) maxZ = v1z;
        if (v2z < minZ) minZ = v2z; if (v2z > maxZ) maxZ = v2z;
        if (v3z < minZ) minZ = v3z; if (v3z > maxZ) maxZ = v3z;

        signedVolMm3 += signedTetraVolume(v1x, v1y, v1z, v2x, v2y, v2z, v3x, v3y, v3z);

        if (i % webglStep === 0 && ptr + 8 < positions.length) {
          positions[ptr] = v1x; positions[ptr + 1] = v1y; positions[ptr + 2] = v1z;
          positions[ptr + 3] = v2x; positions[ptr + 4] = v2y; positions[ptr + 5] = v2z;
          positions[ptr + 6] = v3x; positions[ptr + 7] = v3y; positions[ptr + 8] = v3z;

          const ax = v2x - v1x, ay = v2y - v1y, az = v2z - v1z;
          const bx = v3x - v1x, by = v3y - v1y, bz = v3z - v1z;
          let nx = ay * bz - az * by;
          let ny = az * bx - ax * bz;
          let nz = ax * by - ay * bx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          nx /= nLen; ny /= nLen; nz /= nLen;

          normals[ptr] = nx; normals[ptr + 1] = ny; normals[ptr + 2] = nz;
          normals[ptr + 3] = nx; normals[ptr + 4] = ny; normals[ptr + 5] = nz;
          normals[ptr + 6] = nx; normals[ptr + 7] = ny; normals[ptr + 8] = nz;
          ptr += 9;
        }

        if (i % sampleStep === 0 && sampledTriangles.length < 1800) {
          sampledTriangles.push([
            { x: v1x, y: v1y, z: v1z },
            { x: v2x, y: v2y, z: v2z },
            { x: v3x, y: v3y, z: v3z }
          ]);
        }
      }
      offset += 50;
    }

    if (Number.isFinite(minX) && ptr > 0) {
      return {
        trianglesCount,
        isRealMesh: true,
        positions: ptr === positions.length ? positions : positions.subarray(0, ptr),
        normals: ptr === normals.length ? normals : normals.subarray(0, ptr),
        sampledTriangles,
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        dimensions: {
          x: Math.max(2, Math.round(maxX - minX)),
          y: Math.max(2, Math.round(maxY - minY)),
          z: Math.max(2, Math.round(maxZ - minZ))
        },
        volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100)
      };
    }
  }

  // ASCII STL fallback (scans up to 24MB and builds typed buffers across entire model)
  try {
    const decoder = new TextDecoder('utf-8');
    const ascii = decoder.decode(buffer.slice(0, Math.min(buffer.byteLength, 24 * 1024 * 1024)));
    const vertexRegex = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
    const allTris = [];
    const triVerts = [];
    let match;

    while ((match = vertexRegex.exec(ascii)) !== null) {
      const vx = parseFloat(match[1]);
      const vy = parseFloat(match[2]);
      const vz = parseFloat(match[3]);
      if (!isFinitePoint(vx, vy, vz)) continue;

      if (vx < minX) minX = vx; if (vx > maxX) maxX = vx;
      if (vy < minY) minY = vy; if (vy > maxY) maxY = vy;
      if (vz < minZ) minZ = vz; if (vz > maxZ) maxZ = vz;

      triVerts.push({ x: vx, y: vy, z: vz });
      if (triVerts.length === 3) {
        signedVolMm3 += signedTetraVolume(
          triVerts[0].x, triVerts[0].y, triVerts[0].z,
          triVerts[1].x, triVerts[1].y, triVerts[1].z,
          triVerts[2].x, triVerts[2].y, triVerts[2].z
        );
        allTris.push([triVerts[0], triVerts[1], triVerts[2]]);
        triVerts.length = 0;
      }
    }

    if (allTris.length > 0 && Number.isFinite(minX)) {
      const mesh = buildTypedMeshBuffers(allTris);
      return {
        trianglesCount: allTris.length,
        isRealMesh: true,
        ...mesh,
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        dimensions: {
          x: Math.max(2, Math.round(maxX - minX)),
          y: Math.max(2, Math.round(maxY - minY)),
          z: Math.max(2, Math.round(maxZ - minZ))
        },
        volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100)
      };
    }
  } catch {
    // Ignore decode errors
  }

  return {
    trianglesCount: 3200,
    isRealMesh: false,
    dimensions: { x: 60, y: 50, z: 30 },
    volumeCm3: 0
  };
}

/**
 * Pure client-side ISO-10303-21 (.STEP / .STP) B-Rep topology & vertex parser.
 * Extracts real 3D CAD bounding dimensions, edge wireframe segments, and loop face triangles.
 */
export function parseStepBufferGeometry(buffer) {
  try {
    const text = new TextDecoder('utf-8').decode(buffer.slice(0, Math.min(buffer.byteLength, 24 * 1024 * 1024)));
    const dataIdx = text.indexOf('DATA;');
    const body = dataIdx >= 0 ? text.slice(dataIdx + 5) : text;
    const statements = body.replace(/\r?\n/g, ' ').split(';');

    const cartesianPoints = new Map();
    const directions = new Map();
    const axis2Placements = new Map();
    const circles = new Map();
    const vertexPoints = new Map();
    const edgeCurves = new Map();
    const orientedEdges = new Map();
    const edgeLoops = [];

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      const eqIdx = stmt.indexOf('=');
      if (eqIdx < 0) continue;

      const idMatch = stmt.slice(0, eqIdx).match(/#(\d+)/);
      if (!idMatch) continue;
      const id = idMatch[1];
      const rhs = stmt.slice(eqIdx + 1).trim();

      if (rhs.startsWith('CARTESIAN_POINT')) {
        const coordMatch = rhs.match(/\(\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*,\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*,\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*\)/);
        if (coordMatch) {
          const x = parseFloat(coordMatch[1]);
          const y = parseFloat(coordMatch[2]);
          const z = parseFloat(coordMatch[3]);
          if (isFinitePoint(x, y, z)) {
            cartesianPoints.set(id, { x, y, z });
          }
        }
      } else if (rhs.startsWith('DIRECTION')) {
        const coordMatch = rhs.match(/\(\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*,\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*,\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*\)/);
        if (coordMatch) {
          const x = parseFloat(coordMatch[1]);
          const y = parseFloat(coordMatch[2]);
          const z = parseFloat(coordMatch[3]);
          if (isFinitePoint(x, y, z)) {
            directions.set(id, { x, y, z });
          }
        }
      } else if (rhs.startsWith('AXIS2_PLACEMENT_3D')) {
        const refs = rhs.match(/#(\d+)/g);
        if (refs && refs.length >= 1) {
          axis2Placements.set(id, {
            originId: refs[0].slice(1),
            axisId: refs[1]?.slice(1) || null,
            refId: refs[2]?.slice(1) || null
          });
        }
      } else if (rhs.startsWith('CIRCLE')) {
        const ref = rhs.match(/#(\d+)/);
        const radMatch = rhs.match(/,\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*\)\s*$/);
        if (ref && radMatch) {
          const radius = parseFloat(radMatch[1]);
          if (Number.isFinite(radius) && radius > 0) {
            circles.set(id, { axisId: ref[1], radius });
          }
        }
      } else if (rhs.startsWith('VERTEX_POINT')) {
        const ref = rhs.match(/#(\d+)/);
        if (ref) vertexPoints.set(id, ref[1]);
      } else if (rhs.startsWith('EDGE_CURVE')) {
        const refs = rhs.match(/#(\d+)/g);
        if (refs && refs.length >= 2) {
          edgeCurves.set(id, {
            v1: refs[0].slice(1),
            v2: refs[1].slice(1),
            geomId: refs[2]?.slice(1) || null
          });
        }
      } else if (rhs.startsWith('ORIENTED_EDGE')) {
        const refs = rhs.match(/#(\d+)/g);
        if (refs && refs.length >= 1) {
          const isForward = !rhs.includes('.F.');
          orientedEdges.set(id, { edgeId: refs[refs.length - 1].slice(1), forward: isForward });
        }
      } else if (rhs.startsWith('EDGE_LOOP')) {
        const refs = rhs.match(/#(\d+)/g);
        if (refs && refs.length >= 3) {
          edgeLoops.push(refs.map((r) => r.slice(1)));
        }
      }
    }

    const resolveVertexCoord = (vertexId) => {
      const cpId = vertexPoints.get(vertexId);
      return cpId ? cartesianPoints.get(cpId) : null;
    };

    // Collect real boundary points from VERTEX_POINTs (falling back to CARTESIAN_POINTs if needed)
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let ptCount = 0;

    const expandBounds = (p) => {
      if (!p) return;
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
      ptCount++;
    };

    for (const cpId of vertexPoints.values()) {
      expandBounds(cartesianPoints.get(cpId));
    }

    // Build wireframe edges from EDGE_CURVE endpoints + CIRCLE curves (for holes/cylinders)
    const allEdges = [];
    const sampledCircleKeys = new Set();
    for (const { v1, v2, geomId } of edgeCurves.values()) {
      const circle = geomId ? circles.get(geomId) : null;
      if (circle && !sampledCircleKeys.has(geomId)) {
        sampledCircleKeys.add(geomId);
        const ax = axis2Placements.get(circle.axisId);
        const center = ax ? cartesianPoints.get(ax.originId) : null;
        if (center) {
          const n = (ax.axisId && directions.get(ax.axisId)) || { x: 0, y: 0, z: 1 };
          const nLen = Math.hypot(n.x, n.y, n.z) || 1;
          const nx = n.x / nLen, ny = n.y / nLen, nz = n.z / nLen;
          // Construct orthonormal basis (u, v) perpendicular to normal n
          const helper = Math.abs(nx) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
          let ux = ny * helper.z - nz * helper.y;
          let uy = nz * helper.x - nx * helper.z;
          let uz = nx * helper.y - ny * helper.x;
          const uLen = Math.hypot(ux, uy, uz) || 1;
          ux /= uLen; uy /= uLen; uz /= uLen;
          const vx = ny * uz - nz * uy;
          const vy = nz * ux - nx * uz;
          const vz = nx * uy - ny * ux;

          const segs = 16;
          let prevPt = null;
          for (let s = 0; s <= segs; s++) {
            const ang = (s / segs) * Math.PI * 2;
            const ca = Math.cos(ang) * circle.radius;
            const sa = Math.sin(ang) * circle.radius;
            const pt = {
              x: center.x + ux * ca + vx * sa,
              y: center.y + uy * ca + vy * sa,
              z: center.z + uz * ca + vz * sa
            };
            expandBounds(pt);
            if (prevPt) allEdges.push([prevPt, pt]);
            prevPt = pt;
          }
          continue;
        }
      }

      const p1 = resolveVertexCoord(v1);
      const p2 = resolveVertexCoord(v2);
      if (p1 && p2) {
        allEdges.push([p1, p2]);
      }
    }

    if (ptCount === 0) {
      for (const p of cartesianPoints.values()) {
        expandBounds(p);
      }
    }

    if (ptCount < 2 || !Number.isFinite(minX)) {
      return null;
    }

    const maxEdges = 2200;
    const edgeStep = Math.max(1, Math.floor(allEdges.length / maxEdges));
    const sampledEdges = [];
    for (let i = 0; i < allEdges.length && sampledEdges.length < maxEdges; i += edgeStep) {
      sampledEdges.push(allEdges[i]);
    }

    // Fan-triangulate closed EDGE_LOOPs into drawable triangles for solid CAD shading
    const allTris = [];
    for (const loop of edgeLoops) {
      const poly = [];
      for (const oeId of loop) {
        const oe = orientedEdges.get(oeId);
        if (!oe) continue;
        const ec = edgeCurves.get(oe.edgeId);
        if (!ec) continue;
        const vId = oe.forward ? ec.v1 : ec.v2;
        const pt = resolveVertexCoord(vId);
        if (pt) poly.push(pt);
      }
      if (poly.length >= 3) {
        const p0 = poly[0];
        for (let k = 1; k + 1 < poly.length; k++) {
          allTris.push([p0, poly[k], poly[k + 1]]);
        }
      }
    }

    const dimX = Math.max(2, Math.round(maxX - minX));
    const dimY = Math.max(2, Math.round(maxY - minY));
    const dimZ = Math.max(2, Math.round(maxZ - minZ));
    const mesh = allTris.length > 0 ? buildTypedMeshBuffers(allTris) : { positions: null, normals: null, sampledTriangles: [] };
    const edgePositions = sampledEdges.length > 0 ? buildTypedEdgeBuffer(allEdges) : null;

    return {
      trianglesCount: Math.max(allTris.length, allEdges.length),
      isRealMesh: mesh.sampledTriangles.length > 0 || sampledEdges.length > 0,
      ...mesh,
      sampledEdges,
      edgePositions,
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
      dimensions: { x: dimX, y: dimY, z: dimZ },
      volumeCm3: 0
    };
  } catch {
    return null;
  }
}

/**
 * Pure browser .3MF ZIP + XML mesh extractor using native DecompressionStream('deflate-raw').
 */
export async function parse3mfBufferGeometry(buffer) {
  try {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const minScan = Math.max(0, bytes.length - 65557);
    let eocd = -1;

    for (let i = bytes.length - 22; i >= minScan; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) return null;

    const totalEntries = view.getUint16(eocd + 10, true);
    let cursor = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');

    for (let idx = 0; idx < totalEntries && cursor + 46 <= bytes.length; idx++) {
      if (view.getUint32(cursor, true) !== 0x02014b50) break;

      const method = view.getUint16(cursor + 10, true);
      const compSize = view.getUint32(cursor + 20, true);
      const uncompSize = view.getUint32(cursor + 24, true);
      const nameLen = view.getUint16(cursor + 28, true);
      const extraLen = view.getUint16(cursor + 30, true);
      const commentLen = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const entryName = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));

      cursor += 46 + nameLen + extraLen + commentLen;

      if (!entryName.toLowerCase().endsWith('.model') || uncompSize > 14 * 1024 * 1024) continue;
      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;

      const lfhNameLen = view.getUint16(localOffset + 26, true);
      const lfhExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
      const compBytes = bytes.subarray(dataStart, dataStart + compSize);

      let xmlBytes = null;
      if (method === 0) {
        xmlBytes = compBytes;
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compBytes);
        writer.close();
        xmlBytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      }
      if (!xmlBytes) continue;

      const xml = decoder.decode(xmlBytes);
      const vertices = [];
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;

      const vRegex = /<vertex\s+[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*z="([^"]+)"/gi;
      let vm;
      while ((vm = vRegex.exec(xml)) !== null) {
        const x = parseFloat(vm[1]);
        const y = parseFloat(vm[2]);
        const z = parseFloat(vm[3]);
        if (!isFinitePoint(x, y, z)) continue;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        vertices.push({ x, y, z });
      }
      if (vertices.length < 3) continue;

      const allTris = [];
      let signedVolMm3 = 0;
      const tRegex = /<triangle\s+[^>]*v1="(\d+)"[^>]*v2="(\d+)"[^>]*v3="(\d+)"/gi;
      let tm;
      while ((tm = tRegex.exec(xml)) !== null) {
        const p1 = vertices[Number(tm[1])];
        const p2 = vertices[Number(tm[2])];
        const p3 = vertices[Number(tm[3])];
        if (!p1 || !p2 || !p3) continue;
        signedVolMm3 += signedTetraVolume(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
        allTris.push([p1, p2, p3]);
      }
      if (allTris.length === 0 || !Number.isFinite(minX)) continue;

      const mesh = buildTypedMeshBuffers(allTris);
      return {
        trianglesCount: allTris.length,
        isRealMesh: true,
        ...mesh,
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        dimensions: {
          x: Math.max(2, Math.round(maxX - minX)),
          y: Math.max(2, Math.round(maxY - minY)),
          z: Math.max(2, Math.round(maxZ - minZ))
        },
        volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100)
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Pure browser Wavefront .OBJ parser for real 3D mesh rendering, dimensions & signed volume.
 */
export function parseObjBufferGeometry(buffer) {
  try {
    const text = new TextDecoder('utf-8').decode(buffer.slice(0, Math.min(buffer.byteLength, 24 * 1024 * 1024)));
    const lines = text.split(/\r?\n/);
    const vertices = [];
    const allTris = [];
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let signedVolMm3 = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      if (line.startsWith('v ')) {
        const parts = line.split(/\s+/);
        const x = parseFloat(parts[1]);
        const y = parseFloat(parts[2]);
        const z = parseFloat(parts[3]);
        if (isFinitePoint(x, y, z)) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
          if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
          vertices.push({ x, y, z });
        }
      } else if (line.startsWith('f ')) {
        const idxTokens = line.slice(2).trim().split(/\s+/);
        const poly = [];
        for (const tok of idxTokens) {
          const rawIdx = parseInt(tok.split('/')[0], 10);
          if (!Number.isFinite(rawIdx) || rawIdx === 0) continue;
          const idx = rawIdx > 0 ? rawIdx - 1 : vertices.length + rawIdx;
          if (vertices[idx]) poly.push(vertices[idx]);
        }
        if (poly.length >= 3) {
          const p0 = poly[0];
          for (let k = 1; k + 1 < poly.length; k++) {
            signedVolMm3 += signedTetraVolume(p0.x, p0.y, p0.z, poly[k].x, poly[k].y, poly[k].z, poly[k + 1].x, poly[k + 1].y, poly[k + 1].z);
            allTris.push([p0, poly[k], poly[k + 1]]);
          }
        }
      }
    }

    if (allTris.length === 0 || !Number.isFinite(minX)) return null;

    const mesh = buildTypedMeshBuffers(allTris);
    return {
      trianglesCount: allTris.length,
      isRealMesh: true,
      ...mesh,
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
      dimensions: {
        x: Math.max(2, Math.round(maxX - minX)),
        y: Math.max(2, Math.round(maxY - minY)),
        z: Math.max(2, Math.round(maxZ - minZ))
      },
      volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100)
    };
  } catch {
    return null;
  }
}

/**
 * Calibrated Hybrid OrcaSlicer quote calculation combining true mesh volume / backend slice telemetry
 * with live process parameters (layer height, nozzle, walls, infill pattern, supports).
 */
export function computeOrcaSlicerQuote({
  dimensions,
  volumeCm3 = 0,
  scalePercent = 100,
  manualWeightGrams = null,
  backendAnalysis = null,
  material,
  infillPercent = 30,
  wallCount = 3,
  resolution,
  nozzleDiameter = 0.4,
  infillPatternId = 'Gyroid',
  supportModeId = 'none',
  autoOrient = true,
  quantity = 1,
  isRush = false,
  pricingConfig = null
}) {
  const safeInfill = Math.max(0, Math.min(100, Number.isFinite(Number(infillPercent)) ? Number(infillPercent) : 30));
  const scaleFactor = Math.max(0.25, Math.min(4.0, scalePercent / 100));
  const scaledDims = {
    x: Math.max(1, Math.round(dimensions.x * scaleFactor)),
    y: Math.max(1, Math.round(dimensions.y * scaleFactor)),
    z: Math.max(1, Math.round(dimensions.z * scaleFactor))
  };

  const patternObj =
    ORCA_INFILL_PATTERNS.find((p) => p.id.toLowerCase() === String(infillPatternId).toLowerCase()) ||
    ORCA_INFILL_PATTERNS[0];
  const supportObj =
    ORCA_SUPPORT_MODES.find((s) => s.id === supportModeId) || ORCA_SUPPORT_MODES[0];

  const layerVal = Number(resolution?.value || 0.2);
  const layerCount = Math.max(4, Math.ceil(scaledDims.z / Math.max(0.08, layerVal)));

  // Use true mesh volume if parsed locally or by backend, else 42% solid factor inside bounding box
  const activeVolumeCm3 = volumeCm3 > 0
    ? volumeCm3 * Math.pow(scaleFactor, 3)
    : ((scaledDims.x * scaledDims.y * scaledDims.z) / 1000) * 0.42;

  const shellThicknessMm = wallCount * nozzleDiameter;
  const avgSpanMm = Math.max(6, (scaledDims.x + scaledDims.y + scaledDims.z) / 3);
  const shellFraction = Math.min(0.68, Math.max(0.22, (shellThicknessMm * 2.1) / avgSpanMm));
  const infillFraction = (1 - shellFraction) * (safeInfill / 100) * patternObj.densityFactor;
  const effectiveVolume = activeVolumeCm3 * Math.min(1.0, shellFraction + infillFraction);

  const density = material?.density || 1.25;
  const basePartGrams = Math.max(8, effectiveVolume * density);
  const orientSupportFactor = autoOrient !== false ? 1.0 : 1.15;
  const supportGrams = Math.round(basePartGrams * supportObj.weightOverhead * orientSupportFactor);
  const calculatedWeight = Math.max(10, Math.round(basePartGrams + supportGrams));

  // If backend sliced via real CLI or parsed verified .3mf / hybrid mesh engine
  const isVerifiedSlice = Boolean(
    backendAnalysis && (backendAnalysis.source === 'orca-3mf-metadata' || backendAnalysis.source === 'orca-cli')
  );

  const estimatedWeight = manualWeightGrams !== null && manualWeightGrams > 0
    ? manualWeightGrams
    : backendAnalysis?.source === 'orca-cli' && backendAnalysis?.estimatedWeightGrams > 0
      ? Math.max(6, Math.round(backendAnalysis.estimatedWeightGrams))
      : backendAnalysis?.source === 'orca-3mf-metadata' && backendAnalysis?.estimatedWeightGrams > 0
        ? Math.max(6, Math.round(backendAnalysis.estimatedWeightGrams * (1 + supportObj.weightOverhead * orientSupportFactor)))
        : calculatedWeight;

  const rate = material?.ratePerGram || 3.5;
  const infillMult = 0.85 + (safeInfill / 100) * 0.7;
  const resMult = resolution?.multiplier || 1.0;
  const supportCostMult = 1 + supportObj.weightOverhead * 0.65;

  const baseSetupFee = Number.isFinite(Number(pricingConfig?.baseSetupFee)) ? Number(pricingConfig.baseSetupFee) : 79;
  const setupWaiverThreshold = Number.isFinite(Number(pricingConfig?.setupWaiverThreshold)) ? Number(pricingConfig.setupWaiverThreshold) : 450;
  const minUnitPrice = Number.isFinite(Number(pricingConfig?.minUnitPrice)) ? Number(pricingConfig.minUnitPrice) : 69;
  const rushFeeConfig = Number.isFinite(Number(pricingConfig?.rushFee)) ? Number(pricingConfig.rushFee) : 149;
  const tier3Pct = Number.isFinite(Number(pricingConfig?.discountTier3)) ? Number(pricingConfig.discountTier3) : 8;
  const tier6Pct = Number.isFinite(Number(pricingConfig?.discountTier6)) ? Number(pricingConfig.discountTier6) : 12;
  const tier10Pct = Number.isFinite(Number(pricingConfig?.discountTier10)) ? Number(pricingConfig.discountTier10) : 18;

  const materialCost = estimatedWeight * rate * infillMult * resMult * supportCostMult;

  let unitPrice = Math.max(minUnitPrice, Math.round(materialCost + baseSetupFee));
  const subtotalBeforeDiscounts = unitPrice * quantity;
  const isSetupWaived = subtotalBeforeDiscounts >= setupWaiverThreshold;
  const finalUnitPrice = isSetupWaived
    ? Math.max(Math.min(49, minUnitPrice), unitPrice - Math.round(baseSetupFee / quantity))
    : unitPrice;

  let discountPercent = 0;
  if (quantity >= 10) discountPercent = tier10Pct;
  else if (quantity >= 6) discountPercent = tier6Pct;
  else if (quantity >= 3) discountPercent = tier3Pct;

  const grossTotal = finalUnitPrice * quantity;
  const discountAmount = Math.round(grossTotal * (discountPercent / 100));
  const rushFee = isRush && pricingConfig?.rushEnabled !== false ? rushFeeConfig : 0;
  const grandTotal = Math.max(minUnitPrice, grossTotal - discountAmount + rushFee);

  const speedFactor = resolution?.speedFactor || 1.0;
  const nozzleScale = 0.4 / Math.max(0.2, nozzleDiameter);
  const baseMinutes = isVerifiedSlice && backendAnalysis?.estimatedTimeSeconds
    ? Math.round((backendAnalysis.estimatedTimeSeconds / 60) * (1 + supportObj.timeOverhead))
    : Math.round(
        ((estimatedWeight * 2.0 * nozzleScale) / speedFactor) *
          patternObj.timeFactor *
          (1 + supportObj.timeOverhead) +
          10
      );

  const hours = Math.floor(baseMinutes / 60);
  const mins = Math.max(1, baseMinutes % 60);

  return {
    scaledDimensions: scaledDims,
    volumeCm3: Math.round(activeVolumeCm3 * 10) / 10,
    estimatedWeight,
    supportWeightGrams: isVerifiedSlice ? 0 : supportGrams,
    layerCount,
    unitPrice: finalUnitPrice,
    baseSetupFee,
    isSetupWaived,
    discountPercent,
    discountAmount,
    rushFee,
    grandTotal,
    printTimeText: `${hours}h ${mins}m`,
    materialCost: Math.round(materialCost),
    slicerSourceLabel: backendAnalysis?.sourceLabel || 'Hybrid 3D Profile',
    isVerifiedSlice
  };
}
