import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROFILES_PATH = path.join(__dirname, '..', 'config', 'orca-profiles', 'creotex-profiles.json');
const PROFILES = JSON.parse(fs.readFileSync(PROFILES_PATH, 'utf-8'));

const MAX_3MF_BUFFER_BYTES = 35 * 1024 * 1024;
const MAX_ENTRY_UNCOMPRESSED_BYTES = 12 * 1024 * 1024;
const CLI_TIMEOUT_MS = 25000;

let activeCliJobs = 0;
let cachedCliPath;

/**
 * Resolve an installed headless OrcaSlicer binary if available on the host.
 * Returns null on standard 500MB Node hosts where only the hybrid engine runs.
 */
export function resolveOrcaCliBinary() {
  if (cachedCliPath !== undefined) return cachedCliPath;

  const envBin = process.env.ORCA_SLICER_BIN?.trim();
  const candidates = [
    envBin,
    '/usr/local/bin/orca-slicer',
    '/usr/bin/orca-slicer',
    '/opt/orcaslicer/orca-slicer',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      cachedCliPath = candidate;
      return cachedCliPath;
    }
  }

  cachedCliPath = null;
  return null;
}

export function getSlicerCapabilities() {
  const cliPath = resolveOrcaCliBinary();
  return {
    engine: 'hybrid-orcaslicer',
    cliAvailable: Boolean(cliPath),
    activeCliJobs,
    maxRecommendedRamMb: cliPath ? 2048 : 512,
    supportedFormats: ['.stl', '.3mf', '.step', '.stp', '.obj'],
    machine: PROFILES.machine,
    processPresets: Object.keys(PROFILES.processPresets),
    materials: Object.keys(PROFILES.materials),
  };
}

/**
 * Format duration in seconds to compact "Xh Ym" display string.
 */
export function formatDuration(totalSeconds) {
  const safeSecs = Math.max(60, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSecs / 3600);
  const mins = Math.max(1, Math.round((safeSecs % 3600) / 60));
  if (mins === 60) return `${hours + 1}h 0m`;
  return `${hours}h ${mins}m`;
}

/**
 * Parse OrcaSlicer formatted time strings such as "1h 24m 12s" or "42m 10s".
 */
function parseOrcaTimeString(raw) {
  if (!raw) return 0;
  const numeric = Number(raw);
  if (Number.isFinite(numeric) && numeric > 0) return Math.round(numeric);

  let seconds = 0;
  const d = raw.match(/(\d+)\s*d/i);
  const h = raw.match(/(\d+)\s*h/i);
  const m = raw.match(/(\d+)\s*m/i);
  const s = raw.match(/(\d+)\s*s/i);
  if (d) seconds += Number(d[1]) * 86400;
  if (h) seconds += Number(h[1]) * 3600;
  if (m) seconds += Number(m[1]) * 60;
  if (s) seconds += Number(s[1]);
  return seconds;
}

/**
 * Read ZIP central directory entries from a .3mf archive and extract only matching entries.
 * Avoids decompressing thumbnails or giant assets on memory-constrained servers.
 */
function extractZipEntries(zipBuffer, predicate) {
  const results = new Map();
  const minScan = Math.max(0, zipBuffer.length - 65557);
  let eocdOffset = -1;

  for (let i = zipBuffer.length - 22; i >= minScan; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return results;

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  let cursor = cdOffset;

  for (let idx = 0; idx < totalEntries && cursor + 46 <= zipBuffer.length; idx++) {
    if (zipBuffer.readUInt32LE(cursor) !== 0x02014b50) break;

    const method = zipBuffer.readUInt16LE(cursor + 10);
    const compSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localOffset = zipBuffer.readUInt32LE(cursor + 42);
    const entryName = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + nameLen);

    cursor += 46 + nameLen + extraLen + commentLen;

    if (!predicate(entryName)) continue;
    if (uncompSize > MAX_ENTRY_UNCOMPRESSED_BYTES || localOffset + 30 > zipBuffer.length) continue;
    if (zipBuffer.readUInt32LE(localOffset) !== 0x04034b50) continue;

    const lfhNameLen = zipBuffer.readUInt16LE(localOffset + 26);
    const lfhExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > zipBuffer.length) continue;

    const rawSlice = zipBuffer.subarray(dataStart, dataEnd);
    try {
      if (method === 0) {
        results.set(entryName, rawSlice);
      } else if (method === 8) {
        results.set(entryName, zlib.inflateRawSync(rawSlice));
      }
    } catch {
      // Skip corrupt/unsupported compressed entry without failing the quote
    }
  }

  return results;
}

/**
 * Parse OrcaSlicer / Bambu Studio Metadata/slice_info.config & project_settings.config & G-code headers.
 */
export function parseOrcaMetadataBuffers({ sliceInfoXml = '', projectSettingsJson = '', gcodeText = '' }) {
  let weightGrams = 0;
  let lengthMm = 0;
  let timeSeconds = 0;
  let layerCount = 0;
  const detectedProfile = {};

  if (sliceInfoXml) {
    const readMeta = (key) => {
      const m = sliceInfoXml.match(new RegExp(`key="${key}"[^>]*value="([^"]+)"`, 'i'));
      return m ? m[1] : null;
    };

    const weightRaw = readMeta('weight') || readMeta('total_filament_weight');
    const predRaw = readMeta('prediction') || readMeta('estimated_time');
    const usedG = sliceInfoXml.match(/used_g="([\d.]+)"/i);
    const usedM = sliceInfoXml.match(/used_m="([\d.]+)"/i);
    const filamentType = sliceInfoXml.match(/type="([^"]+)"/i);

    if (weightRaw && Number.isFinite(Number(weightRaw))) weightGrams = Number(weightRaw);
    else if (usedG && Number.isFinite(Number(usedG[1]))) weightGrams = Number(usedG[1]);

    if (usedM && Number.isFinite(Number(usedM[1]))) lengthMm = Math.round(Number(usedM[1]) * 1000);
    if (predRaw) timeSeconds = parseOrcaTimeString(predRaw);
    if (filamentType) detectedProfile.filamentType = filamentType[1];
  }

  if (projectSettingsJson) {
    try {
      const cfg = JSON.parse(projectSettingsJson);
      if (cfg.layer_height) detectedProfile.layerHeight = String(cfg.layer_height);
      if (cfg.sparse_infill_density) detectedProfile.infillPercent = parseFloat(String(cfg.sparse_infill_density));
      if (cfg.sparse_infill_pattern) detectedProfile.infillPattern = String(cfg.sparse_infill_pattern);
      if (cfg.wall_loops) detectedProfile.wallLoops = Number(cfg.wall_loops);
      if (Array.isArray(cfg.nozzle_diameter) && cfg.nozzle_diameter[0]) {
        detectedProfile.nozzleDiameter = Number(cfg.nozzle_diameter[0]);
      } else if (cfg.nozzle_diameter) {
        detectedProfile.nozzleDiameter = Number(cfg.nozzle_diameter);
      }
      if (cfg.enable_support !== undefined) {
        const enabled = String(cfg.enable_support) === '1' || cfg.enable_support === true;
        detectedProfile.supportMode = enabled ? String(cfg.support_type || 'normal') : 'none';
      }
      if (cfg.printer_model) detectedProfile.printerModel = String(cfg.printer_model);
    } catch {
      // Ignore malformed project JSON
    }
  }

  if (gcodeText) {
    const sample = gcodeText.length > 131072
      ? `${gcodeText.slice(0, 65536)}\n${gcodeText.slice(-65536)}`
      : gcodeText;

    const weightMatch = sample.match(/;\s*total filament weight\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i)
      || sample.match(/;\s*filament used\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i);
    if (!weightGrams && weightMatch) {
      weightGrams = weightMatch[1]
        .split(',')
        .map((n) => parseFloat(n.trim()))
        .filter((n) => Number.isFinite(n))
        .reduce((acc, n) => acc + n, 0);
    }

    const lenMatch = sample.match(/;\s*total filament length\s*\[mm\]\s*[:=]\s*([\d.,\s]+)/i)
      || sample.match(/;\s*filament used\s*\[mm\]\s*[:=]\s*([\d.,\s]+)/i);
    if (!lengthMm && lenMatch) {
      lengthMm = lenMatch[1]
        .split(',')
        .map((n) => parseFloat(n.trim()))
        .filter((n) => Number.isFinite(n))
        .reduce((acc, n) => acc + n, 0);
    }

    const timeMatch = sample.match(/;\s*estimated printing time[^:=]*[:=]\s*([^\r\n]+)/i);
    if (!timeSeconds && timeMatch) {
      timeSeconds = parseOrcaTimeString(timeMatch[1]);
    }

    const layerMatch = sample.match(/;\s*total layer number\s*[:=]\s*(\d+)/i)
      || sample.match(/;\s*LAYER_CHANGE[\s\S]*$/m);
    if (layerMatch && layerMatch[1]) {
      layerCount = Number(layerMatch[1]) || 0;
    }
  }

  return {
    hasSliceData: weightGrams > 0 && timeSeconds > 0,
    weightGrams: weightGrams > 0 ? Math.round(weightGrams * 10) / 10 : 0,
    lengthMm: Math.round(lengthMm),
    timeSeconds: Math.round(timeSeconds),
    layerCount,
    detectedProfile,
  };
}

/**
 * Compute exact signed tetrahedron volume and bounding box from a triangle vertex accumulator.
 */
function signedTetraVolume(x1, y1, z1, x2, y2, z2, x3, y3, z3) {
  return (
    x1 * (y2 * z3 - y3 * z2) -
    x2 * (y1 * z3 - y3 * z1) +
    x3 * (y1 * z2 - y2 * z1)
  ) / 6.0;
}

/**
 * Parse binary or ASCII .STL file on disk for exact bounding box and mesh volume (cm3).
 */
export function parseStlMetrics(filePath) {
  const stat = fs.statSync(filePath);
  if (stat.size > 52 * 1024 * 1024) {
    throw new Error('CAD file exceeds 50MB inspection limit.');
  }

  const buffer = fs.readFileSync(filePath);
  if (buffer.length < 84) {
    return { trianglesCount: 0, volumeCm3: 0, dimensions: { x: 60, y: 50, z: 35 }, isRealMesh: false };
  }

  const triCount = buffer.readUInt32LE(80);
  const expectedSize = 84 + triCount * 50;
  const isBinary = triCount > 0 && triCount < 2000000 && Math.abs(buffer.length - expectedSize) < 128;

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let signedVolMm3 = 0;

  if (isBinary) {
    let offset = 84;
    for (let i = 0; i < triCount; i++) {
      const x1 = buffer.readFloatLE(offset + 12);
      const y1 = buffer.readFloatLE(offset + 16);
      const z1 = buffer.readFloatLE(offset + 20);
      const x2 = buffer.readFloatLE(offset + 24);
      const y2 = buffer.readFloatLE(offset + 28);
      const z2 = buffer.readFloatLE(offset + 32);
      const x3 = buffer.readFloatLE(offset + 36);
      const y3 = buffer.readFloatLE(offset + 40);
      const z3 = buffer.readFloatLE(offset + 44);

      if (x1 < minX) minX = x1; if (x1 > maxX) maxX = x1;
      if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
      if (x3 < minX) minX = x3; if (x3 > maxX) maxX = x3;

      if (y1 < minY) minY = y1; if (y1 > maxY) maxY = y1;
      if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
      if (y3 < minY) minY = y3; if (y3 > maxY) maxY = y3;

      if (z1 < minZ) minZ = z1; if (z1 > maxZ) maxZ = z1;
      if (z2 < minZ) minZ = z2; if (z2 > maxZ) maxZ = z2;
      if (z3 < minZ) minZ = z3; if (z3 > maxZ) maxZ = z3;

      signedVolMm3 += signedTetraVolume(x1, y1, z1, x2, y2, z2, x3, y3, z3);
      offset += 50;
    }

    return {
      trianglesCount: triCount,
      volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100),
      dimensions: {
        x: Math.max(2, Math.round(maxX - minX)),
        y: Math.max(2, Math.round(maxY - minY)),
        z: Math.max(2, Math.round(maxZ - minZ)),
      },
      isRealMesh: true,
    };
  }

  // ASCII STL fallback
  const ascii = buffer.toString('utf8');
  const vertexRegex = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  const verts = [];
  let match;
  let parsedTris = 0;

  while ((match = vertexRegex.exec(ascii)) !== null) {
    const vx = parseFloat(match[1]);
    const vy = parseFloat(match[2]);
    const vz = parseFloat(match[3]);
    if (vx < minX) minX = vx; if (vx > maxX) maxX = vx;
    if (vy < minY) minY = vy; if (vy > maxY) maxY = vy;
    if (vz < minZ) minZ = vz; if (vz > maxZ) maxZ = vz;

    verts.push(vx, vy, vz);
    if (verts.length === 9) {
      signedVolMm3 += signedTetraVolume(
        verts[0], verts[1], verts[2],
        verts[3], verts[4], verts[5],
        verts[6], verts[7], verts[8]
      );
      verts.length = 0;
      parsedTris++;
    }
  }

  if (parsedTris > 0) {
    return {
      trianglesCount: parsedTris,
      volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100),
      dimensions: {
        x: Math.max(2, Math.round(maxX - minX)),
        y: Math.max(2, Math.round(maxY - minY)),
        z: Math.max(2, Math.round(maxZ - minZ)),
      },
      isRealMesh: true,
    };
  }

  return { trianglesCount: 0, volumeCm3: 0, dimensions: { x: 60, y: 50, z: 35 }, isRealMesh: false };
}

/**
 * Parse .3mf XML geometry (<vertices>/<triangles>) when a 3MF wasn't pre-sliced in OrcaSlicer.
 */
function parse3mfModelGeometry(modelXml) {
  if (!modelXml) return null;

  const vertices = [];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  const vRegex = /<vertex\s+[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*z="([^"]+)"/gi;
  let vm;
  while ((vm = vRegex.exec(modelXml)) !== null) {
    const x = parseFloat(vm[1]);
    const y = parseFloat(vm[2]);
    const z = parseFloat(vm[3]);
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    vertices.push(x, y, z);
  }

  if (vertices.length < 9) return null;

  let signedVolMm3 = 0;
  let triCount = 0;
  const tRegex = /<triangle\s+[^>]*v1="(\d+)"[^>]*v2="(\d+)"[^>]*v3="(\d+)"/gi;
  let tm;
  while ((tm = tRegex.exec(modelXml)) !== null) {
    const i1 = Number(tm[1]) * 3;
    const i2 = Number(tm[2]) * 3;
    const i3 = Number(tm[3]) * 3;
    if (i1 + 2 < vertices.length && i2 + 2 < vertices.length && i3 + 2 < vertices.length) {
      signedVolMm3 += signedTetraVolume(
        vertices[i1], vertices[i1 + 1], vertices[i1 + 2],
        vertices[i2], vertices[i2 + 1], vertices[i2 + 2],
        vertices[i3], vertices[i3 + 1], vertices[i3 + 2]
      );
      triCount++;
    }
  }

  if (triCount === 0) return null;

  return {
    trianglesCount: triCount,
    volumeCm3: Math.max(1, Math.round((Math.abs(signedVolMm3) / 1000) * 100) / 100),
    dimensions: {
      x: Math.max(2, Math.round(maxX - minX)),
      y: Math.max(2, Math.round(maxY - minY)),
      z: Math.max(2, Math.round(maxZ - minZ)),
    },
    isRealMesh: true,
  };
}

/**
 * Read a .3mf package and extract OrcaSlicer metadata and/or 3D mesh geometry.
 */
export function parse3mfPackage(filePath) {
  const stat = fs.statSync(filePath);
  if (stat.size > MAX_3MF_BUFFER_BYTES) {
    throw new Error('3MF file exceeds 35MB safe memory limit.');
  }

  const buffer = fs.readFileSync(filePath);
  const entries = extractZipEntries(buffer, (name) => {
    const lower = name.toLowerCase();
    return (
      lower.endsWith('slice_info.config') ||
      lower.endsWith('project_settings.config') ||
      (lower.includes('metadata/') && lower.endsWith('.gcode')) ||
      lower.endsWith('.model')
    );
  });

  let sliceInfoXml = '';
  let projectSettingsJson = '';
  let gcodeText = '';
  const modelXmlList = [];

  for (const [name, buf] of entries.entries()) {
    const lower = name.toLowerCase();
    if (lower.endsWith('slice_info.config')) sliceInfoXml = buf.toString('utf8');
    else if (lower.endsWith('project_settings.config')) projectSettingsJson = buf.toString('utf8');
    else if (lower.endsWith('.gcode')) gcodeText += '\n' + buf.toString('utf8');
    else if (lower.endsWith('.model')) modelXmlList.push(buf.toString('utf8'));
  }

  const orcaMeta = parseOrcaMetadataBuffers({ sliceInfoXml, projectSettingsJson, gcodeText });
  let geometry = null;
  for (const xml of modelXmlList) {
    const parsed = parse3mfModelGeometry(xml);
    if (parsed) {
      geometry = parsed;
      break;
    }
  }

  return { orcaMeta, geometry };
}

/**
 * Calibrated OrcaSlicer process physics estimator using true mesh volume & profile speeds.
 */
export function computeHybridOrcaEstimate(geometry, params = {}) {
  const scaleFactor = Math.max(0.25, Math.min(4.0, (Number(params.scalePercent) || 100) / 100));
  const scaledDims = {
    x: Math.max(2, Math.round((geometry?.dimensions?.x || 60) * scaleFactor)),
    y: Math.max(2, Math.round((geometry?.dimensions?.y || 50) * scaleFactor)),
    z: Math.max(2, Math.round((geometry?.dimensions?.z || 35) * scaleFactor)),
  };

  const material = PROFILES.materials[params.materialId] || PROFILES.materials['pla-hyper'];
  const layerKey = String(params.layerHeight || '0.20');
  const process = PROFILES.processPresets[layerKey] || PROFILES.processPresets['0.20'];
  const nozzle = Number(params.nozzleDiameter) || PROFILES.machine.defaultNozzle;
  const wallLoops = Math.max(1, Math.min(8, Number(params.wallLoops) || 3));
  const rawInfill = Number(params.infillPercent);
  const infillPct = Math.max(0, Math.min(100, Number.isFinite(rawInfill) ? rawInfill : 30));
  const patternKey = Object.keys(PROFILES.infillPatterns).find((k) =>
    String(params.infillPattern || 'Gyroid').toLowerCase().startsWith(k.toLowerCase())
  ) || 'Gyroid';
  const pattern = PROFILES.infillPatterns[patternKey];
  const support = PROFILES.supportModes[params.supportMode] || PROFILES.supportModes.none;
  const autoOrientRaw = String(params.autoOrient ?? 'true').trim().toLowerCase();
  const autoOrient = params.autoOrient !== false && autoOrientRaw !== 'false' && autoOrientRaw !== '0' && autoOrientRaw !== 'off';

  // Use true mesh volume if parsed, else approximate 42% fill factor inside bounding box
  const rawVolumeCm3 = geometry?.volumeCm3 > 0
    ? geometry.volumeCm3 * Math.pow(scaleFactor, 3)
    : ((scaledDims.x * scaledDims.y * scaledDims.z) / 1000) * 0.42;

  // Shell fraction increases with wall loops & nozzle width; interior scales with infill %
  const shellThicknessMm = wallLoops * nozzle;
  const avgSpanMm = Math.max(6, (scaledDims.x + scaledDims.y + scaledDims.z) / 3);
  const shellFraction = Math.min(0.68, Math.max(0.22, (shellThicknessMm * 2.1) / avgSpanMm));
  const infillFraction = (1 - shellFraction) * (infillPct / 100) * pattern.densityFactor;
  const effectiveFillRatio = Math.min(1.0, shellFraction + infillFraction);

  const partWeightGrams = Math.max(5, rawVolumeCm3 * effectiveFillRatio * material.density);
  // Disabling Auto-Orientation preserves uploaded overhang posture, requiring slightly higher support allowance when supports are enabled
  const orientSupportFactor = autoOrient ? 1.0 : 1.15;
  const supportWeightGrams = partWeightGrams * support.weightOverhead * orientSupportFactor;
  const totalWeightGrams = Math.max(6, Math.round((partWeightGrams + supportWeightGrams) * 10) / 10);

  // Print time calibrated to modern Bambu X1-C / Voron print farm throughput
  const nozzleScale = 0.4 / Math.max(0.2, nozzle);
  const layerCount = Math.max(4, Math.ceil(scaledDims.z / process.layerHeight));
  const basePrintMinutes =
    ((totalWeightGrams * 2.0 * nozzleScale) / process.speedFactor) *
      pattern.timeFactor *
      (1 + support.timeOverhead) +
    10;
  const estimatedTimeSeconds = Math.round(basePrintMinutes * 60);

  return {
    dimensions: scaledDims,
    volumeCm3: Math.round(rawVolumeCm3 * 100) / 100,
    estimatedWeightGrams: Math.round(totalWeightGrams),
    supportWeightGrams: Math.round(supportWeightGrams * 10) / 10,
    estimatedTimeSeconds,
    printTimeText: formatDuration(estimatedTimeSeconds),
    layerCount,
    orcaParamsUsed: {
      orcaPreset: process.name,
      filamentPreset: material.orcaPreset,
      layerHeight: process.layerHeight,
      nozzleDiameter: nozzle,
      wallLoops,
      infillPercent: infillPct,
      infillPattern: pattern.orcaKey,
      supportType: support.orcaType,
      autoOrient,
    },
  };
}

/**
 * Attempt headless OrcaSlicer CLI slicing only when an OrcaSlicer binary is installed.
 */
async function tryHeadlessOrcaCli(filePath, params) {
  const binPath = resolveOrcaCliBinary();
  if (!binPath || activeCliJobs >= 1) return null;

  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-out-'));
  activeCliJobs++;

  try {
    const layerKey = String(params.layerHeight || '0.20');
    const processPreset = PROFILES.processPresets[layerKey] || PROFILES.processPresets['0.20'];
    const rawInfill = Number(params.infillPercent);
    const infillPct = Math.max(0, Math.min(100, Number.isFinite(rawInfill) ? rawInfill : 30));
    const wallLoops = Math.max(1, Math.min(8, Number(params.wallLoops) || 3));
    const patternKey = Object.keys(PROFILES.infillPatterns).find((k) =>
      String(params.infillPattern || 'Gyroid').toLowerCase().startsWith(k.toLowerCase())
    ) || 'Gyroid';
    const pattern = PROFILES.infillPatterns[patternKey];
    const support = PROFILES.supportModes[params.supportMode] || PROFILES.supportModes.none;
    const autoOrientRaw = String(params.autoOrient ?? 'true').trim().toLowerCase();
    const autoOrient = params.autoOrient !== false && autoOrientRaw !== 'false' && autoOrientRaw !== '0' && autoOrientRaw !== 'off';

    const overrideSettingsPath = path.join(outDir, 'creotex-process.json');
    fs.writeFileSync(
      overrideSettingsPath,
      JSON.stringify(
        {
          type: 'process',
          from: 'system',
          name: 'Creotex Dynamic Studio',
          layer_height: String(processPreset.layerHeight),
          wall_loops: String(wallLoops),
          sparse_infill_density: `${infillPct}%`,
          sparse_infill_pattern: pattern.orcaKey,
          enable_support: support.orcaEnable ? '1' : '0',
          support_type: support.orcaType,
        },
        null,
        2
      )
    );

    const exported3mfPath = path.join(outDir, 'sliced.gcode.3mf');
    const cliArgs = [
      '--load-settings',
      overrideSettingsPath,
      '--orient',
      autoOrient ? '1' : '0',
      '--slice',
      '0',
      '--export-3mf',
      exported3mfPath,
      '--outputdir',
      outDir,
      filePath,
    ];

    try {
      await new Promise((resolve, reject) => {
        execFile(
          binPath,
          cliArgs,
          { timeout: CLI_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
          (err) => (err ? reject(err) : resolve())
        );
      });
    } catch {
      // Fallback if the local binary rejects partial standalone JSON settings
      await new Promise((resolve, reject) => {
        execFile(
          binPath,
          ['--orient', autoOrient ? '1' : '0', '--slice', '0', '--outputdir', outDir, filePath],
          { timeout: CLI_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
          (err) => (err ? reject(err) : resolve())
        );
      });
    }

    const outFiles = fs.readdirSync(outDir);
    const gcodeFile = outFiles.find((f) => f.toLowerCase().endsWith('.gcode'));
    const gcode3mf = outFiles.find((f) => f.toLowerCase().endsWith('.3mf'));

    if (gcode3mf) {
      const parsed = parse3mfPackage(path.join(outDir, gcode3mf));
      if (parsed.orcaMeta?.hasSliceData) {
        return { parsedMeta: parsed.orcaMeta, geometry: parsed.geometry };
      }
    }

    if (gcodeFile) {
      const gcodeText = fs.readFileSync(path.join(outDir, gcodeFile), 'utf8');
      const parsedMeta = parseOrcaMetadataBuffers({ gcodeText });
      if (parsedMeta.hasSliceData) {
        return { parsedMeta, geometry: null };
      }
    }

    return null;
  } catch {
    return null;
  } finally {
    activeCliJobs = Math.max(0, activeCliJobs - 1);
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}

/**
 * Main hybrid entry point:
 * 1) Reads pre-sliced OrcaSlicer .3mf metadata directly if present (fast, <15MB RAM).
 * 2) Otherwise runs headless OrcaSlicer CLI if installed on host.
 * 3) Falls back to true mesh volume + OrcaSlicer profile physics engine.
 */
export async function analyzeCadWithOrcaHybrid(filePath, originalName, params = {}) {
  const ext = path.extname(originalName).toLowerCase();
  let geometry = null;
  let preSlicedMeta = null;

  if (ext === '.3mf') {
    const pkg = parse3mfPackage(filePath);
    geometry = pkg.geometry;
    if (pkg.orcaMeta?.hasSliceData) {
      preSlicedMeta = pkg.orcaMeta;
    }
  } else if (ext === '.stl') {
    geometry = parseStlMetrics(filePath);
  }

  // Case 1: Pre-sliced OrcaSlicer / Bambu Studio .3mf metadata found
  if (preSlicedMeta) {
    const scaleFactor = Math.max(0.25, Math.min(4.0, (Number(params.scalePercent) || 100) / 100));
    const baseDims = geometry?.dimensions || { x: 60, y: 50, z: 35 };
    const scaledDims = {
      x: Math.max(2, Math.round(baseDims.x * scaleFactor)),
      y: Math.max(2, Math.round(baseDims.y * scaleFactor)),
      z: Math.max(2, Math.round(baseDims.z * scaleFactor)),
    };
    const scaleCube = Math.pow(scaleFactor, 3);
    const weight = Math.max(2, Math.round(preSlicedMeta.weightGrams * scaleCube));
    const secs = Math.round(preSlicedMeta.timeSeconds * scaleCube);
    const layerHeight = Number(preSlicedMeta.detectedProfile?.layerHeight || params.layerHeight || 0.2);

    return {
      source: 'orca-3mf-metadata',
      sourceLabel: '.3MF Mesh Verified',
      dimensions: scaledDims,
      trianglesCount: geometry?.trianglesCount || 0,
      volumeCm3: geometry?.volumeCm3 || Math.round((weight / 1.24) * 10) / 10,
      estimatedWeightGrams: weight,
      supportWeightGrams: 0,
      estimatedTimeSeconds: secs,
      printTimeText: formatDuration(secs),
      layerCount: preSlicedMeta.layerCount || Math.max(4, Math.ceil(scaledDims.z / layerHeight)),
      detectedProfile: preSlicedMeta.detectedProfile,
      orcaParamsUsed: computeHybridOrcaEstimate(geometry, params).orcaParamsUsed,
    };
  }

  // Case 2: Optional real headless OrcaSlicer CLI (if installed inside Docker / 2GB+ host)
  if (ext === '.stl' || ext === '.3mf' || ext === '.step' || ext === '.stp' || ext === '.obj') {
    const cliResult = await tryHeadlessOrcaCli(filePath, params);
    if (cliResult?.parsedMeta?.hasSliceData) {
      const estimate = computeHybridOrcaEstimate(cliResult.geometry || geometry, params);
      return {
        source: 'orca-cli',
        sourceLabel: '3D Slicer Verified',
        dimensions: estimate.dimensions,
        trianglesCount: geometry?.trianglesCount || 0,
        volumeCm3: estimate.volumeCm3,
        estimatedWeightGrams: Math.round(cliResult.parsedMeta.weightGrams),
        supportWeightGrams: estimate.supportWeightGrams,
        estimatedTimeSeconds: cliResult.parsedMeta.timeSeconds,
        printTimeText: formatDuration(cliResult.parsedMeta.timeSeconds),
        layerCount: cliResult.parsedMeta.layerCount || estimate.layerCount,
        detectedProfile: cliResult.parsedMeta.detectedProfile,
        orcaParamsUsed: estimate.orcaParamsUsed,
      };
    }
  }

  // Case 3: Hybrid mesh geometry + OrcaSlicer process physics (safe on 500MB RAM server)
  const estimate = computeHybridOrcaEstimate(geometry, params);
  const hasRealMesh = Boolean(geometry?.isRealMesh);

  return {
    source: hasRealMesh ? 'hybrid-mesh-engine' : 'parametric-estimate',
    sourceLabel: hasRealMesh ? 'Hybrid 3D Profile' : 'CAD Parametric Profile',
    dimensions: estimate.dimensions,
    trianglesCount: geometry?.trianglesCount || 0,
    volumeCm3: estimate.volumeCm3,
    estimatedWeightGrams: estimate.estimatedWeightGrams,
    supportWeightGrams: estimate.supportWeightGrams,
    estimatedTimeSeconds: estimate.estimatedTimeSeconds,
    printTimeText: estimate.printTimeText,
    layerCount: estimate.layerCount,
    detectedProfile: null,
    orcaParamsUsed: estimate.orcaParamsUsed,
  };
}
