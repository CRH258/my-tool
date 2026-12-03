/**
 * SVG / PNG / Batch-ZIP Exporter.
 * Includes a lightweight zero-dependency ZIP archive writer so batch station exports work offline on file://.
 */
(function (global) {
    'use strict';

    function buildExportFontRules(styleSystem, zhFont, existingCss) {
        const bundled = global.VRMG_BUNDLED_FONTS || {};
        const rules = [];
        if (styleSystem === 'citybus') {
            if (bundled.liheiPro && !/'LiHei Pro'[^}]*data:font/i.test(existingCss)) {
                rules.push(`@font-face { font-family: 'LiHei Pro'; font-weight: 400; src: url('${bundled.liheiPro}'); }`);
            }
            if (bundled.gillSansRegular && !/'Gill Sans Citybus'[^}]*400[^}]*data:font/i.test(existingCss)) {
                rules.push(`@font-face { font-family: 'Gill Sans Citybus'; font-weight: 400; src: url('${bundled.gillSansRegular}'); }`);
            }
            if (bundled.gillSansBold && !/'Gill Sans Citybus'[^}]*700[^}]*data:font/i.test(existingCss)) {
                rules.push(`@font-face { font-family: 'Gill Sans Citybus'; font-weight: 700; src: url('${bundled.gillSansBold}'); }`);
            }
            if (bundled.robotoCondensedMedium && !/'Roboto Condensed Citybus'[^}]*data:font/i.test(existingCss)) {
                rules.push(`@font-face { font-family: 'Roboto Condensed Citybus'; font-weight: 400; src: url('${bundled.robotoCondensedMedium}'); }`);
            }
            if (bundled.sfProExpandedHeavy && !/'SF Pro Expanded Citybus'[^}]*data:font/i.test(existingCss)) {
                rules.push(`@font-face { font-family: 'SF Pro Expanded Citybus'; font-weight: 400; src: url('${bundled.sfProExpandedHeavy}'); }`);
            }
            return rules.join('\n');
        }
        if (styleSystem === 'kcrc') {
            if (bundled.mheihkMedium && !/font-weight:\s*500[^}]*MHeiHK/.test(existingCss) && !/MHeiHK[^}]*500/.test(existingCss)) {
                rules.push(`@font-face { font-family: 'MHeiHK'; font-weight: 500; src: url('${bundled.mheihkMedium}'); }`);
            }
            if (bundled.mheihkBold && !/font-weight:\s*700[^}]*MHeiHK/.test(existingCss) && !/MHeiHK[^}]*700/.test(existingCss)) {
                rules.push(`@font-face { font-family: 'MHeiHK'; font-weight: 700; src: url('${bundled.mheihkBold}'); }`);
            }
            if (bundled.caseyKcrc && !/'Casey KCRC'/.test(existingCss)) {
                rules.push(`@font-face { font-family: 'Casey KCRC'; font-weight: 400; src: url('${bundled.caseyKcrc}'); }`);
            }
            return rules.join('\n');
        }
        const hasMtrFace = /@font-face\s*\{\s*font-family:\s*'MTRSung'[^}]*data:font/i.test(existingCss);
        const hasDfpFace = /@font-face\s*\{\s*font-family:\s*'華康儷中宋\(P\)'[^}]*data:font/i.test(existingCss);
        const hasShsFace = /@font-face\s*\{\s*font-family:\s*'Source Han Serif TC'[^}]*data:font/i.test(existingCss);
        if (bundled.mtrsung && !hasMtrFace) {
            rules.push(`@font-face { font-family: 'MTRSung'; src: url('${bundled.mtrsung}'); }`);
        }
        if (zhFont !== 'mtrsung') {
            if (bundled.dfplisong && !hasDfpFace) {
                rules.push(`@font-face { font-family: '華康儷中宋(P)'; src: url('${bundled.dfplisong}'); }`);
            } else if (bundled.sourceHanSerif && !bundled.dfplisong && !hasShsFace) {
                rules.push(`@font-face { font-family: 'Source Han Serif TC'; font-weight: 500; src: url('${bundled.sourceHanSerif}'); }`);
            }
        }
        return rules.join('\n');
    }

    function serializeSvg(svgEl) {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
        const styleEl = clone.querySelector('style');
        if (styleEl) {
            // Strip relative http @font-face rules so standalone SVG/PNG embeds pure Data URLs
            const cleanedCss = (styleEl.textContent || '').replace(
                /@font-face\s*\{[^}]*url\(['"]\.\/fonts\/[^'"]+['"]\)[^}]*\}/gi,
                ''
            );
            const extra = buildExportFontRules(
                clone.getAttribute('data-style-system') || 'mtr',
                clone.getAttribute('data-zh-font') || 'dfplisong',
                cleanedCss
            );
            styleEl.textContent = (extra ? extra + '\n' : '') + cleanedCss;
        }
        const str = new XMLSerializer().serializeToString(clone);
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + str;
    }

    async function svgToPngBlob(svgEl, scale = 1) {
        if (typeof global.VRMG_ENSURE_FONTS_READY === 'function') {
            await global.VRMG_ENSURE_FONTS_READY();
        }
        return new Promise((resolve, reject) => {
            const vb = svgEl.viewBox.baseVal;
            const w = Math.round((vb.width || 1543) * scale);
            const h = Math.round((vb.height || 3375) * scale);

            const svgStr = serializeSvg(svgEl);
            const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);

            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(url);
                canvas.toBlob(
                    pngBlob => {
                        if (pngBlob) resolve(pngBlob);
                        else reject(new Error('Canvas 轉換 PNG 失敗'));
                    },
                    'image/png'
                );
            };
            img.onerror = err => {
                URL.revokeObjectURL(url);
                reject(err);
            };
            img.src = url;
        });
    }

    function downloadBlob(filename, blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    function sanitizeFilename(name) {
        return String(name || 'map').replaceAll(/[\\/|*:?"<>]/g, '_');
    }

    // Minimal CRC32 + Store ZIP builder (no external CDN needed)
    const CRC_TABLE = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            t[i] = c >>> 0;
        }
        return t;
    })();

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
        return (crc ^ 0xffffffff) >>> 0;
    }

    function buildZip(files) {
        const enc = new TextEncoder();
        const localParts = [];
        const centralParts = [];
        let offset = 0;

        files.forEach(file => {
            const nameBytes = enc.encode(file.name);
            const data = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
            const crc = crc32(data);

            const local = new Uint8Array(30 + nameBytes.length);
            const lv = new DataView(local.buffer);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0x0800, true); // UTF-8
            lv.setUint16(8, 0, true); // Store
            lv.setUint16(10, 0, true);
            lv.setUint16(12, 0, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, data.length, true);
            lv.setUint32(22, data.length, true);
            lv.setUint16(26, nameBytes.length, true);
            lv.setUint16(28, 0, true);
            local.set(nameBytes, 30);

            localParts.push(local, data);

            const central = new Uint8Array(46 + nameBytes.length);
            const cv = new DataView(central.buffer);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true);
            cv.setUint16(10, 0, true);
            cv.setUint16(12, 0, true);
            cv.setUint16(14, 0, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, data.length, true);
            cv.setUint32(24, data.length, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint16(30, 0, true);
            cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true);
            cv.setUint16(36, 0, true);
            cv.setUint32(38, 0, true);
            cv.setUint32(42, offset, true);
            central.set(nameBytes, 46);

            centralParts.push(central);
            offset += local.length + data.length;
        });

        const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, files.length, true);
        ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
    }

    async function exportBatchAllStations(param, assets, format = 'png', scale = 1, onProgress) {
        if (typeof global.VRMG_ENSURE_FONTS_READY === 'function') {
            await global.VRMG_ENSURE_FONTS_READY();
        }
        const { all } = global.VRMG_GRAPH.getOrderedStations(param.stn_list);
        const ids = ['', ...all]; // include overview + every station
        const entries = [];
        const enc = new TextEncoder();

        for (let i = 0; i < ids.length; i++) {
            const stnId = ids[i];
            if (onProgress) onProgress(i + 1, ids.length);
            const { svg } = global.VRMG_RENDERER.renderCanvas(param, {
                currentStationId: stnId,
                assets,
                fitImmediately: true,
            });
            const label = stnId
                ? `${String(i).padStart(2, '0')}_${param.stn_list[stnId]?.localisedName?.zh || stnId}`
                : '00_全覽圖';
            const base = sanitizeFilename(`${param.line_name[0]}_${label}`);

            if (format === 'svg') {
                entries.push({ name: `${base}.svg`, data: enc.encode(serializeSvg(svg)) });
            } else {
                const pngBlob = await svgToPngBlob(svg, scale);
                const buf = await pngBlob.arrayBuffer();
                entries.push({ name: `${base}.png`, data: new Uint8Array(buf) });
            }
        }

        const zipBlob = buildZip(entries);
        downloadBlob(sanitizeFilename(`${param.line_name[0]}_${param.line_name[1]}_${format.toUpperCase()}.zip`), zipBlob);
    }

    global.VRMG_EXPORTER = {
        serializeSvg,
        svgToPngBlob,
        downloadBlob,
        sanitizeFilename,
        exportBatchAllStations,
    };
})(window);
