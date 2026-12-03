/**
 * Citybus (城巴乳豬紙 Style) A4 Portrait Route Diagram Layout, Renderer & Multi-Variant Engine.
 * Faithful proportions calibrated from Citybus B13 (2-column blue), B14 (1-column yellow + highways),
 * and 50M (parallel multi-service variants ①–⑤).
 *
 * Fonts:
 *  - Chinese: LiHei Pro ('LiHei Pro')
 *  - English: Gill Sans ('Gill Sans Citybus' 400 / 700)
 *  - Route Number: Roboto Condensed SemiBold ('Roboto Condensed Citybus' 600)
 *  - Fare Pills: SF Pro Expanded Heavy ('SF Pro Expanded Citybus' 800)
 */
(function (global) {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const XLINK_NS = 'http://www.w3.org/1999/xlink';

    const A4_WIDTH = 1754;
    const A4_HEIGHT = 2480;

    const BADGE_PRESETS = {
        theme: { label: '跟隨路線主色', bg: null, fg: null },
        normal: { label: '普通日間（黃底黑字）', bg: '#ffdf1c', fg: '#111111' },
        normal_blue: { label: '普通／區域（藍底白字）', bg: '#005bac', fg: '#ffffff' },
        cross_red: { label: '紅隧／東隧過海（紅底白字）', bg: '#e20010', fg: '#ffffff' },
        cross_green: { label: '西隧過海（綠底白字）', bg: '#2b6e3f', fg: '#ffffff' },
        overnight: { label: '通宵路線（黑底黃字）', bg: '#111111', fg: '#ffde00' },
        airport: { label: '機場快線（棗紅底白字）', bg: '#8e1b22', fg: '#ffffff' },
        custom: { label: '自訂底色與字色', bg: '#ffdf1c', fg: '#111111' },
    };

    const TONE_PALETTES = {
        yellow: {
            primary: '#ffdf1c',
            line: '#f2cf00',
            primaryText: '#111111',
            destTint: '#fff9be',
            tableTint: '#fff6b0',
            sectionEven: '#ffffff',
            sectionOdd: '#fff9be',
            districtBg: '#f2cf00',
            districtFg: '#111111',
            divider: '#d8cb74',
            hwFill: '#ffdf1c',
            hwStroke: '#e5b800',
            hwInner: '#ffffff',
            landmarkBg: '#e6e6e6',
            footerRule: '#f2cf00',
        },
        blue: {
            primary: '#263269',
            line: '#263269',
            primaryText: '#ffffff',
            destTint: '#d8deee',
            tableTint: '#dce1f0',
            sectionEven: '#ffffff',
            sectionOdd: '#e3e6ef',
            districtBg: '#7685b0',
            districtFg: '#ffffff',
            divider: '#8e9bb8',
            hwFill: '#263269',
            hwStroke: '#f4ce00',
            hwInner: '#ffffff',
            landmarkBg: '#e4e4e4',
            footerRule: '#263269',
        },
    };

    function el(tag, attrs = {}, children = []) {
        const node = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach(k => {
            if (attrs[k] === undefined || attrs[k] === null) return;
            if (k === 'xlink:href') node.setAttributeNS(XLINK_NS, 'xlink:href', attrs[k]);
            else node.setAttribute(k, String(attrs[k]));
        });
        children.forEach(c => {
            if (c) node.appendChild(c);
        });
        return node;
    }

    function textNode(txt, attrs = {}) {
        const n = el('text', attrs);
        n.textContent = txt;
        return n;
    }

    /**
     * Render mixed Chinese + English line so Chinese uses LiHei Pro (.cb-zh) and English uses Gill Sans Regular (.cb-en).
     */
    function bilingualTextNode(zh, sep, en, attrs = {}) {
        const n = el('text', attrs);
        const z = String(zh || '').trim();
        const e = String(en || '').trim();
        if (z) {
            const tz = el('tspan', { class: 'cb-zh' });
            tz.textContent = z;
            n.appendChild(tz);
        }
        if (z && e && sep) {
            const ts = el('tspan', { class: 'cb-en' });
            ts.textContent = sep;
            n.appendChild(ts);
        }
        if (e) {
            const te = el('tspan', { class: 'cb-en' });
            te.textContent = e;
            n.appendChild(te);
        }
        return n;
    }

    function approxWidth(str, fontSize, isZh = false, isBold = false) {
        if (!str) return 0;
        let w = 0;
        const boldMult = isBold && !isZh ? 1.12 : 1;
        for (const ch of str) {
            if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) {
                w += fontSize * 1.01;
            } else if (ch === ' ') {
                w += fontSize * 0.26 * boldMult;
            } else if (/[A-Z0-9]/.test(ch)) {
                w += fontSize * (isZh ? 0.58 : 0.54 * boldMult);
            } else {
                w += fontSize * 0.43 * boldMult;
            }
        }
        return w;
    }

    /**
     * Wrap bilingual string cleanly into <= maxLines lines within maxW px.
     */
    function wrapText(str, fontSize, maxW, isZh = false, maxLines = 3, isBold = false) {
        const clean = String(str || '').replace(/\s+/g, ' ').trim();
        if (!clean) return [];
        if (approxWidth(clean, fontSize, isZh, isBold) <= maxW || maxLines <= 1) return [clean];

        const lines = [];
        if (isZh) {
            const noLineStart = /^[、，。；：！？)）\]】]/;
            let cur = '';
            for (let i = 0; i < clean.length; i++) {
                const ch = clean[i];
                if (cur && approxWidth(cur + ch, fontSize, true) > maxW && lines.length < maxLines - 1) {
                    if (noLineStart.test(ch)) {
                        // Keep closing/separator punctuation attached to the end of the current line
                        cur += ch;
                        continue;
                    }
                    // Prefer breaking cleanly after natural Chinese delimiters (、 ， / space) or before opening ( （
                    let splitAt = -1;
                    for (let j = cur.length - 1; j >= Math.max(1, cur.length - 5); j--) {
                        if (/[、，/ ]/.test(cur[j])) {
                            splitAt = j + 1;
                            break;
                        }
                        if (/[（(]/.test(cur[j]) && j >= 2) {
                            splitAt = j;
                            break;
                        }
                    }
                    if (splitAt > 0 && splitAt < cur.length) {
                        lines.push(cur.slice(0, splitAt).trim());
                        cur = (cur.slice(splitAt) + ch).replace(/^\s+/, '');
                    } else {
                        lines.push(cur.trim());
                        cur = ch.replace(/^\s+/, '');
                    }
                } else {
                    cur += ch;
                }
            }
            if (cur.trim()) lines.push(cur.trim());
            return lines;
        }

        const words = clean.split(' ');
        let cur = '';
        for (const word of words) {
            const cand = cur ? `${cur} ${word}` : word;
            if (cur && approxWidth(cand, fontSize, false, isBold) > maxW && lines.length < maxLines - 1) {
                lines.push(cur);
                cur = word;
            } else {
                cur = cand;
            }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    function formatFare(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        return s.startsWith('$') ? s : `$${s}`;
    }

    /**
     * Resolve top-right badge colors: respects railway theme color by default when badgeColorMode === 'theme'.
     */
    function resolveBadgeColors(param) {
        const bus = param.bus || {};
        const mode = bus.badgeColorMode || 'theme';
        if (mode === 'theme') {
            return {
                bg: param.theme?.[2] || '#005bac',
                fg: param.theme?.[3] || '#ffffff',
            };
        }
        if (mode === 'custom') {
            return {
                bg: bus.badgeBg || '#005bac',
                fg: bus.badgeFg || '#ffffff',
            };
        }
        const preset = BADGE_PRESETS[mode] || BADGE_PRESETS.normal;
        return { bg: preset.bg, fg: preset.fg };
    }

    /**
     * Compute ordered primary stop IDs (top-to-bottom) from stn_list.
     * Citybus ALWAYS runs top-to-bottom (never flipped upward like railway straight mode).
     */
    function getPrimaryBusStopIds(param) {
        const { main, all } = global.VRMG_GRAPH.getOrderedStations(param.stn_list);
        const stnList = param.stn_list || {};
        // Include main stops (and any non-busOnly stations); busOnly stations belong exclusively to variants
        const base = main.filter(id => stnList[id] && !stnList[id].bus?.busOnly);
        if (base.length) return base;
        return all.filter(id => stnList[id] && !stnList[id].bus?.busOnly);
    }

    /**
     * Build unified top-to-bottom merged stop list and per-variant metadata for 1..5 parallel services.
     * Shared stops align horizontally on the same row; unique origins float cleanly above,
     * unique detours slot between neighbors, and unique termini sit in exact sequence.
     */
    function resolveBusTopology(param) {
        const stnList = param.stn_list || {};
        const rawVars = Array.isArray(param.bus?.variants) ? param.bus.variants : [];
        const primaryIds = getPrimaryBusStopIds(param);

        let variants;
        if (rawVars.length >= 2) {
            variants = rawVars
                .slice(0, 5)
                .map((v, idx) => ({
                    id: String(idx + 1),
                    stopIds: (v.stopIds || []).filter(id => stnList[id] && id !== 'linestart' && id !== 'lineend'),
                }))
                .filter(v => v.stopIds.length > 0);
        } else if (rawVars.length === 1 && rawVars[0].stopIds?.length) {
            const valid = rawVars[0].stopIds.filter(id => stnList[id] && id !== 'linestart' && id !== 'lineend');
            variants = [{ id: '1', stopIds: valid.length ? valid : primaryIds }];
        } else {
            variants = [{ id: '1', stopIds: primaryIds }];
        }

        if (!variants.length) {
            variants = [{ id: '1', stopIds: [] }];
        }

        if (variants.length === 1) {
            const ids = variants[0].stopIds.slice();
            return {
                unifiedIds: ids,
                variants: [
                    {
                        id: '1',
                        stopIds: ids,
                        servedSet: new Set(ids),
                        firstRow: 0,
                        lastRow: Math.max(0, ids.length - 1),
                    },
                ],
            };
        }

        // Canonical fallback index from stn_list traversal to break topological ties deterministically
        const { all: allCanon } = global.VRMG_GRAPH.getOrderedStations(stnList);
        const canonIdx = new Map();
        allCanon.forEach((id, i) => canonIdx.set(id, i));
        Object.keys(stnList).forEach((id, i) => {
            if (id !== 'linestart' && id !== 'lineend' && !canonIdx.has(id)) {
                canonIdx.set(id, allCanon.length + i);
            }
        });

        // Order-preserving Kahn topological merge across all variants
        const allSet = new Set();
        const adj = new Map();
        const inDeg = new Map();
        const firstSeen = new Map();

        variants.forEach((v, vIdx) => {
            v.stopIds.forEach((id, pos) => {
                if (!allSet.has(id)) {
                    allSet.add(id);
                    adj.set(id, new Set());
                    inDeg.set(id, 0);
                    firstSeen.set(id, { vIdx, pos, canon: canonIdx.get(id) ?? 9999 });
                }
            });
        });

        variants.forEach(v => {
            for (let i = 0; i < v.stopIds.length - 1; i++) {
                const a = v.stopIds[i];
                const b = v.stopIds[i + 1];
                if (a !== b && !adj.get(a).has(b)) {
                    adj.get(a).add(b);
                    inDeg.set(b, (inDeg.get(b) || 0) + 1);
                }
            }
        });

        const compareNodes = (a, b) => {
            const ca = canonIdx.get(a) ?? 9999;
            const cb = canonIdx.get(b) ?? 9999;
            if (ca !== cb) return ca - cb;
            const fa = firstSeen.get(a);
            const fb = firstSeen.get(b);
            if (fa.vIdx !== fb.vIdx) return fa.vIdx - fb.vIdx;
            return fa.pos - fb.pos;
        };

        const ready = [...allSet].filter(id => (inDeg.get(id) || 0) === 0).sort(compareNodes);
        const unifiedIds = [];
        const visited = new Set();

        while (ready.length) {
            const cur = ready.shift();
            if (visited.has(cur)) continue;
            visited.add(cur);
            unifiedIds.push(cur);
            adj.get(cur).forEach(nxt => {
                inDeg.set(nxt, inDeg.get(nxt) - 1);
                if (inDeg.get(nxt) === 0) {
                    ready.push(nxt);
                    ready.sort(compareNodes);
                }
            });
        }

        // Append any cyclic stragglers safely in canonical order
        if (unifiedIds.length < allSet.size) {
            [...allSet]
                .filter(id => !visited.has(id))
                .sort(compareNodes)
                .forEach(id => unifiedIds.push(id));
        }

        const rowIndex = new Map();
        unifiedIds.forEach((id, i) => rowIndex.set(id, i));

        const resolvedVariants = variants.map((v, idx) => {
            const rows = v.stopIds.map(id => rowIndex.get(id)).filter(r => r !== undefined);
            return {
                id: String(idx + 1),
                stopIds: v.stopIds.slice(),
                servedSet: new Set(v.stopIds),
                firstRow: rows.length ? Math.min(...rows) : 0,
                lastRow: rows.length ? Math.max(...rows) : 0,
            };
        });

        return { unifiedIds, variants: resolvedVariants };
    }

    // ───────────────────────────────────────────────────────────────────────────
    // Variant & Highway Editing Mutations (invoked from js/app.js)
    // ───────────────────────────────────────────────────────────────────────────

    function ensureVariantsArray(param) {
        if (!param.bus) param.bus = {};
        if (!Array.isArray(param.bus.variants) || param.bus.variants.length === 0) {
            const mainIds = getPrimaryBusStopIds(param);
            param.bus.variants = [{ id: '1', stopIds: mainIds.slice() }];
        }
        return param.bus.variants;
    }

    /**
     * Clone Variant ① side-by-side into a new Variant ②..⑤ (max 5).
     */
    function cloneMainVariant(param) {
        const variants = ensureVariantsArray(param);
        if (variants.length >= 5) return null;
        const baseStops = variants[0].stopIds.slice();
        const nextId = String(variants.length + 1);
        variants.push({ id: nextId, stopIds: baseStops });
        return variants.length - 1;
    }

    function deleteBusVariant(param, vIdx) {
        const variants = ensureVariantsArray(param);
        if (vIdx <= 0 || vIdx >= variants.length) return false;
        variants.splice(vIdx, 1);
        variants.forEach((v, i) => (v.id = String(i + 1)));

        // Remove orphaned busOnly stops no longer referenced by any remaining variant
        const used = new Set();
        variants.forEach(v => v.stopIds.forEach(id => used.add(id)));
        Object.keys(param.stn_list).forEach(id => {
            if (id === 'linestart' || id === 'lineend') return;
            if (param.stn_list[id]?.bus?.busOnly && !used.has(id)) {
                global.VRMG_GRAPH.deleteStationSafe(param.stn_list, id);
            }
        });
        if (variants.length <= 1) {
            // Sync remaining single variant back to clean default state
            param.bus.variants = [];
        }
        return true;
    }

    function skipStopInVariant(param, vIdx, stnId) {
        const variants = ensureVariantsArray(param);
        const v = variants[vIdx];
        if (!v || v.stopIds.length <= 2) return false;
        const idx = v.stopIds.indexOf(stnId);
        if (idx < 0) return false;
        v.stopIds.splice(idx, 1);

        // If no variant references stnId anymore, delete it from stn_list safely
        const stillUsed = variants.some(vr => vr.stopIds.includes(stnId));
        if (!stillUsed) {
            global.VRMG_GRAPH.deleteStationSafe(param.stn_list, stnId);
        } else if (vIdx === 0 && param.stn_list[stnId]) {
            param.stn_list[stnId].bus = { ...(param.stn_list[stnId].bus || {}), busOnly: true };
        }
        return true;
    }

    function restoreStopInVariant(param, vIdx, stnId) {
        const variants = ensureVariantsArray(param);
        const v = variants[vIdx];
        if (!v || v.stopIds.includes(stnId) || !param.stn_list[stnId]) return false;
        const { unifiedIds } = resolveBusTopology(param);
        const targetRow = unifiedIds.indexOf(stnId);
        let insertAt = v.stopIds.length;
        for (let i = 0; i < v.stopIds.length; i++) {
            const r = unifiedIds.indexOf(v.stopIds[i]);
            if (r > targetRow) {
                insertAt = i;
                break;
            }
        }
        v.stopIds.splice(insertAt, 0, stnId);
        if (vIdx === 0 && param.stn_list[stnId]?.bus?.busOnly) {
            delete param.stn_list[stnId].bus.busOnly;
        }
        return true;
    }

    /**
     * Insert a brand-new stop (or highway fake stop) into variant `vIdx` at position `insertPos` (0..stopIds.length).
     * When vIdx === 0 (or single-track mode), also splices cleanly into stn_list.
     * When vIdx >= 1, marks station `busOnly: true` and splices cleanly into stn_list near its anchor so
     * topological ordering stays deterministic while MTR/KCRC railway mode hides it completely.
     */
    function insertStopInVariant(param, vIdx, insertPos, opts = {}) {
        const isHighway = Boolean(opts.isHighway);
        const zh = opts.zh || (isHighway ? '公路 / 隧道' : '新巴士站');
        const en = opts.en || (isHighway ? 'Highway / Tunnel' : 'New Bus Stop');
        const stnList = param.stn_list;
        const hasMulti = Array.isArray(param.bus?.variants) && param.bus.variants.length >= 2;

        if (!hasMulti) {
            const mainIds = getPrimaryBusStopIds(param);
            let newId = null;
            if (insertPos <= 0) {
                const firstId = mainIds[0] || 'lineend';
                newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, 'linestart', firstId, zh, en);
            } else if (insertPos >= mainIds.length) {
                const lastId = mainIds[mainIds.length - 1] || 'linestart';
                newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, lastId, 'lineend', zh, en);
            } else {
                newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, mainIds[insertPos - 1], mainIds[insertPos], zh, en);
            }
            if (newId && isHighway) {
                stnList[newId].bus = { ...(stnList[newId].bus || {}), isHighway: true };
            }
            return newId;
        }

        const variants = ensureVariantsArray(param);
        const targetVar = variants[vIdx];
        if (!targetVar) return null;

        const prevId = insertPos > 0 ? targetVar.stopIds[insertPos - 1] : 'linestart';
        const nextId = insertPos < targetVar.stopIds.length ? targetVar.stopIds[insertPos] : 'lineend';

        // Splice into stn_list near prevId/nextId so canonical ordering stays aligned
        let newId = null;
        if (prevId !== 'linestart' && stnList[prevId]?.children?.includes(nextId)) {
            newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, prevId, nextId, zh, en);
        } else if (prevId !== 'linestart' && stnList[prevId]?.children?.length) {
            newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, prevId, stnList[prevId].children[0], zh, en);
        } else if (nextId !== 'lineend' && stnList[nextId]?.parents?.length) {
            newId = global.VRMG_GRAPH.insertStationOnEdge(stnList, stnList[nextId].parents[0], nextId, zh, en);
        } else {
            newId = global.VRMG_GRAPH.makeUniqueStationId(stnList);
            stnList[newId] = global.VRMG_GRAPH.createBlankStation(['linestart'], ['lineend'], zh, en);
        }

        if (!newId) return null;
        const busMeta = { ...(stnList[newId].bus || {}) };
        if (isHighway) busMeta.isHighway = true;
        if (vIdx > 0) busMeta.busOnly = true;
        if (Object.keys(busMeta).length) stnList[newId].bus = busMeta;

        targetVar.stopIds.splice(Math.max(0, Math.min(targetVar.stopIds.length, insertPos)), 0, newId);
        // When inserting a highway stop into main variant ①, offer it cleanly on ① only (user can restore on others)
        return newId;
    }

    // ───────────────────────────────────────────────────────────────────────────
    // Font CSS & Authentic Vector Icons
    // ───────────────────────────────────────────────────────────────────────────

    function buildCitybusFontCss(embeddedFonts) {
        const bundled = global.VRMG_BUNDLED_FONTS || {};
        const manifest = global.VRMG_WEB_FONT_MANIFEST || {};
        const srcOf = key => bundled[key] || manifest[key]?.path || '';

        let rules = '';
        const addFace = (family, weight, src) => {
            if (src) rules += `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url('${src}'); }\n`;
        };
        if (embeddedFonts?.zhDataUrl) {
            addFace('LiHei Pro', 400, embeddedFonts.zhDataUrl);
        } else {
            addFace('LiHei Pro', 400, srcOf('liheiPro'));
        }
        if (embeddedFonts?.enDataUrl) {
            addFace('Gill Sans Citybus', 400, embeddedFonts.enDataUrl);
            addFace('Gill Sans Citybus', 700, embeddedFonts.enDataUrl);
        } else {
            addFace('Gill Sans Citybus', 400, srcOf('gillSansRegular'));
            addFace('Gill Sans Citybus', 700, srcOf('gillSansBold'));
        }
        addFace('Roboto Condensed Citybus', 400, srcOf('robotoCondensedMedium'));
        addFace('SF Pro Expanded Citybus', 400, srcOf('sfProExpandedHeavy'));

        return `
            ${rules}
            .cb-zh { font-family: 'LiHei Pro', 'PingFang HK', 'Heiti TC', sans-serif; font-weight: 400; font-synthesis: none; dominant-baseline: central; }
            .cb-zh-bold { font-family: 'LiHei Pro', 'PingFang HK', 'Heiti TC', sans-serif; font-weight: 700; dominant-baseline: central; }
            .cb-en { font-family: 'Gill Sans Citybus', 'Gill Sans', 'Helvetica Neue', sans-serif; font-weight: 400; font-synthesis: none; dominant-baseline: central; }
            .cb-en-bold { font-family: 'Gill Sans Citybus', 'Gill Sans', 'Helvetica Neue', sans-serif; font-weight: 700; font-synthesis: none; dominant-baseline: central; }
            .cb-route-num { font-family: 'Roboto Condensed Citybus', 'Roboto Condensed', 'DIN Condensed', sans-serif; font-weight: 400; font-synthesis: none; letter-spacing: -0.05em; dominant-baseline: central; }
            .cb-fare { font-family: 'SF Pro Expanded Citybus', 'SF Pro Display', 'Arial Black', sans-serif; font-weight: 400; font-synthesis: none; dominant-baseline: central; }
        `;
    }

    const MTR_ROUNDEL_RATIO = 191 / 160;
    const MTR_ROUNDEL_PNG_URL = 'data:image/png;base64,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';

    /** Authentic Hong Kong MTR roundel (cropped directly from official superellipse-oval crimson logo). */
    function createMtrRoundel(cx, cy, r, extraAttrs = {}) {
        const h = r * 2;
        const w = h * MTR_ROUNDEL_RATIO;
        return el('image', {
            href: MTR_ROUNDEL_PNG_URL,
            x: cx - w / 2,
            y: cy - h / 2,
            width: w,
            height: h,
            preserveAspectRatio: 'xMidYMid meet',
            class: 'cb-mtr-icon',
            ...extraAttrs,
        });
    }

    /** Authentic Citybus Highway Square Badge (rounded square + thin yellow outer/inner outline + white highway bridge glyph). */
    function createHighwayBadge(cx, cy, size, palette) {
        const half = size / 2;
        const rx = size * 0.18;
        const sc = size / 100;
        return el('g', { class: 'cb-highway-icon' }, [
            el('rect', {
                x: cx - half,
                y: cy - half,
                width: size,
                height: size,
                rx,
                ry: rx,
                fill: palette.hwFill,
                stroke: palette.hwStroke,
                'stroke-width': Math.max(1.5, size * 0.065),
            }),
            el('rect', {
                x: cx - half + size * 0.09,
                y: cy - half + size * 0.09,
                width: size * 0.82,
                height: size * 0.82,
                rx: rx * 0.65,
                ry: rx * 0.65,
                fill: 'none',
                stroke: '#ffe84d',
                'stroke-width': Math.max(1, size * 0.032),
                opacity: 0.9,
            }),
            // Overpass + dual-carriageway icon centered inside square
            el('g', { transform: `translate(${cx},${cy})scale(${sc})`, fill: palette.hwInner }, [
                // Horizontal overpass bridge bar
                el('rect', { x: -32, y: -12, width: 64, height: 11, rx: 2 }),
                // Left carriageway lane (perspectival trapezoid)
                el('path', { d: 'M -15,-30 H -4 L -7,-15 H -21 Z M -23,3 H -8 L -11,32 H -31 Z' }),
                // Right carriageway lane
                el('path', { d: 'M 4,-30 H 15 L 21,-15 H 7 Z M 8,3 H 23 L 31,32 H 11 Z' }),
            ]),
        ]);
    }

    function createDownTriangleArrow(cx, tipY, size, fill) {
        const halfW = size * 0.54;
        const h = size * 0.82;
        return el('polygon', {
            points: `${cx},${tipY} ${cx - halfW},${tipY - h} ${cx + halfW},${tipY - h}`,
            fill,
        });
    }

    function createVariantCircleBadge(cx, cy, r, numText, bg, fg) {
        return el('g', { class: 'cb-variant-badge' }, [
            el('circle', { cx, cy, r, fill: bg }),
            textNode(String(numText), {
                x: cx,
                y: cy + r * 0.04,
                fill: fg,
                'font-size': r * 1.48,
                'text-anchor': 'middle',
                class: 'cb-en-bold',
            }),
        ]);
    }

    function createClockIcon(cx, cy, r, stroke) {
        return el('g', { fill: 'none', stroke, 'stroke-width': Math.max(1.5, r * 0.16), 'stroke-linecap': 'round' }, [
            el('circle', { cx, cy, r }),
            el('path', { d: `M ${cx},${cy - r * 0.55} V ${cy} L ${cx + r * 0.42},${cy + r * 0.25}` }),
        ]);
    }

    function createGlobeIcon(cx, cy, r, stroke) {
        return el('g', { fill: 'none', stroke, 'stroke-width': Math.max(1.4, r * 0.14) }, [
            el('circle', { cx, cy, r }),
            el('ellipse', { cx, cy, rx: r * 0.46, ry: r }),
            el('line', { x1: cx - r, y1: cy, x2: cx + r, y2: cy }),
            el('path', { d: `M ${cx - r * 0.85},${cy - r * 0.46} Q ${cx},${cy - r * 0.28} ${cx + r * 0.85},${cy - r * 0.46}` }),
            el('path', { d: `M ${cx - r * 0.85},${cy + r * 0.46} Q ${cx},${cy + r * 0.28} ${cx + r * 0.85},${cy + r * 0.46}` }),
        ]);
    }

    function createPhoneIcon(cx, cy, r, fill) {
        const sc = r / 12;
        return el('g', { transform: `translate(${cx - r},${cy - r})scale(${sc})`, fill }, [
            el('path', {
                d: 'M 7,2 H 17 A 2,2 0 0,1 19,4 V 20 A 2,2 0 0,1 17,22 H 7 A 2,2 0 0,1 5,20 V 4 A 2,2 0 0,1 7,2 Z M 7.5,5 V 17.5 H 16.5 V 5 Z M 12,19.2 A 1,1 0 1,0 12,21.2 A 1,1 0 1,0 12,19.2 Z',
                'fill-rule': 'evenodd',
            }),
        ]);
    }

    /** Official 2023 Citybus (Hong Kong) stacked corporate logo at bottom-left of right info panel. */
    function createCitybusLogoSvg(x, y, targetH) {
        const vw = 204;
        const vh = 76;
        const sc = targetH / vh;
        // Exact official vector paths from Citybus_HK_new_logo.svg, stacked cleanly like A4 乳豬紙
        const RED_DISC_D =
            'm164.117 50.883-2.941 8.98-.023.056c-.223.66-1.017.94-1.599.559l-32.99-21.718c-.704-.47-.626-1.51.135-1.856l45.067-20.733 2.158-.996c.84-.38 1.745.414 1.454 1.298l-2.628 8.03h20.733C188.541 10.265 175.032.032 159.118 0c-19.883-.045-36.278 16.07-36.557 35.954-.28 20.375 16.148 36.993 36.468 36.993 15.03 0 27.924-9.092 33.515-22.064zm0 0';
        const CITYBUS_EN_D =
            'M384.12 55.502c8.354 0 12.581-3.344 13.543-8.052 1.253-6.028-1.375-9.07-8.477-10.434l-2.918-.48c-3.814-.784-5.491-2.025-4.954-4.776.48-2.382 2.93-3.88 6.866-3.88 3.813 0 6.016 1.073 6.016 4.417 0 .783.358 1.252 1.141 1.252h3.4c.715 0 1.185-.414 1.252-1.13.235-5.78-3.344-9.192-11.272-9.192-7.225 0-12.056 2.863-13.13 7.94-1.252 5.849 1.857 9.07 7.997 10.2l2.74.469c4.719.839 6.027 2.214 5.367 5.133-.47 2.326-2.56 3.813-7.034 3.813-4.596 0-6.743-1.241-6.922-4.652 0-.771-.358-1.185-1.13-1.185h-3.634c-.716 0-1.197.414-1.197 1.13-.234 6.564 3.937 9.427 12.346 9.427m-13.654-31.559h-3.579c-.715 0-1.196.358-1.32 1.074l-3.399 16.293c-.056 0-.056.168-.235.649-1.431 5.726-5.725 8.23-9.718 8.23-3.701 0-5.725-1.968-4.596-7.335l3.635-17.591c.179-.783-.18-1.32-1.007-1.32h-3.578c-.716 0-1.197.425-1.32 1.074l-3.813 17.602c-1.913 8.767 1.845 12.815 8.465 12.815 4.294 0 7.873-2.024 10.445-4.887l-.66 2.863c-.179.783.235 1.309 1.074 1.309h3.276c.716 0 1.197-.414 1.32-1.074l6.017-28.382c.178-.783-.18-1.32-1.007-1.32m-44.083-.716c-3.758 0-6.979 1.432-9.484 3.702l2.807-13.364c.18-.771-.179-1.308-1.017-1.308h-3.579c-.716 0-1.185.414-1.308 1.073l-8.533 40.08c-.179.783.179 1.309 1.018 1.309h3.343c.716 0 1.186-.358 1.309-1.074l.715-3.455c1.734 3.4 4.955 5.244 9.428 5.244 8.644 0 14.728-6.25 16.64-15.141 2.147-10.378-2.572-17.066-11.34-17.066m5.257 16.462c-1.376 6.564-5.435 10.735-10.86 10.735-5.848 0-8.71-3.992-7.033-11.451 1.487-6.911 5.423-10.613 11.15-10.613 5.49 0 8.286 3.758 6.743 11.329m-24.816-15.746h-3.88c-.649 0-1.185.246-1.432.839-3.22 8.107-7.034 15.868-9.952 20.398-1.018-6.979-2.573-15.153-4.004-20.096-.235-.783-.537-1.141-1.252-1.141h-3.937c-.771 0-1.431.48-1.13 1.253 3.042 8.41 5.067 18.496 5.85 26.011-.303.593-.962 1.61-1.5 2.27-1.967 2.315-3.097 3.154-6.083 3.154h-1.9c-.717 0-1.197.425-1.32 1.074l-.537 2.572c-.18.827.246 1.308 1.017 1.308.66.056 1.376.056 2.45.056 6.553 0 8.521-2.438 12.636-7.929 6.207-8.298 11.989-19.447 15.813-28.338.414-.95.112-1.431-.839-1.431m-37.217 22.433 3.702-17.535h3.511c.604 0 1.141-.235 1.432-.783l1.554-2.672c.481-.84.18-1.432-.771-1.432h-4.653l1.544-7.515c.179-.783-.18-1.32-1.007-1.32h-3.578c-.716 0-1.197.358-1.32 1.074l-1.61 7.761h-3.87c-.715 0-1.196.414-1.32 1.074l-.536 2.505c-.179.771.246 1.308 1.074 1.308h3.578l-3.69 17.468c-1.197 5.67 1.487 8.589 6.855 8.589.48 0 1.018-.056 1.308-.112.537-.123.84-.246 1.253-.716l2.214-2.628c.649-.839.358-1.487-.66-1.487h-2.27c-2.438 0-3.276-1.141-2.74-3.579m-14.314-32.095-.839 4.003c-.179.772.246 1.309 1.074 1.309h3.701c.716 0 1.197-.414 1.309-1.074l.839-3.992c.178-.772-.235-1.32-1.074-1.32H256.6c-.715 0-1.185.358-1.308 1.074m-2.203 10.736-6.028 28.393c-.179.783.18 1.309 1.018 1.309h3.579c.715 0 1.185-.414 1.308-1.074l6.028-28.382c.178-.772-.18-1.32-1.018-1.32h-3.579c-.715 0-1.196.425-1.308 1.074M221.53 55.68c9.182 0 17.535-4.954 21.237-15.03.358-.95-.056-1.61-.895-1.61h-4.003c-.649 0-1.13.302-1.364.95-2.684 6.867-8.466 10.02-14.382 10.02-8.163 0-12.1-6.139-9.718-17.411 2.035-9.484 8.645-15.634 16.708-15.634 5.177 0 9.114 2.337 9.952 8.23.124.716.537 1.141 1.253 1.141h4.115c.783 0 1.197-.425 1.141-1.252-.716-9.483-7.582-13.778-15.936-13.778-11.451 0-21.225 8.466-23.786 20.689-3.22 15.276 3.511 23.685 15.678 23.685';
        const CITYBUS_ZH_D =
            'M71.857 19.727h13.912l-2.886 15.019H68.972Zm19.011 0h13.968l-2.886 15.019H87.983ZM68.032 39.409h37.083c.66 0 1.107-.335 1.22-.995l4.327-22.176c.157-.727-.224-1.219-.995-1.219h-41.03c-.66 0-1.052.335-1.164.995L61.882 44.62c-2.718 13.968 1.32 16.082 11.91 16.406l14.135.056c10.199 0 14.47-2.159 17.244-6.207 1.33-1.89 2.326-4.16 3.433-6.877.28-.604-.055-1.107-.604-1.443l-2.885-1.655c-.66-.392-1.163-.168-1.442.548-1.163 3.053-2.159 5.267-3.49 6.877-2.437 2.942-5.938 3.88-13.475 3.88l-12.413-.055c-7.426-.223-9.092-1.666-7.705-9.092ZM57.051 20.398h-9.92l1.555-7.873c.167-.716-.224-1.219-.996-1.219h-2.56c-.66 0-1.052.336-1.164.995l-1.599 8.097H25.46c-.671 0-1.108.324-1.22.995L20.584 40.08c-1.454 7.482-4.16 13.185-8.376 17.792-.504.492-.448 1.052.056 1.555l1.822 1.71c.504.504 1.119.504 1.555-.111 4.943-5.983 8.208-12.917 9.65-20.398l.884-4.596h4.552c-.615 3.992-1.331 8.03-2.226 11.138-.324 1.22-.827 1.61-1.934 1.61-.615 0-1.61 0-2.55-.111-.783-.056-1.22.335-1.163 1.05l.112 2.55c.056.727.38 1.108 1.107 1.164.771.055 1.666.111 2.382.111 3.545 0 5.826-1.766 6.71-5.435.939-4.16 1.934-9.26 2.94-15.186.101-.772-.223-1.219-1.006-1.219h-8.096l1.342-6.933h13.129c-1.88 10.87-2.662 18.798-2.326 23.618-3.322 3.545-6.822 6.542-10.691 9.036-.615.391-.671.94-.28 1.554l1.32 1.935c.391.615 1.006.727 1.554.28 3.333-2.494 6.43-5.1 8.924-7.65.895 4.272 2.773 8.041 6.318 8.041 2.226 0 3.724-1.219 4.887-2.606 1.443-1.722 2.875-5.658 3.49-7.816.167-.671 0-1.108-.615-1.443l-2.047-1.107c-.66-.336-1.163-.112-1.387.716-.883 2.997-1.498 5.323-2.773 6.43-.548.503-1.33.503-1.99-.436-.728-1.107-1.387-3.165-1.667-6.106 4.663-5.48 8.756-12.581 11.81-18.9.335-.66.223-1.442-.504-1.442h-2.382c-.771 0-1.219.056-1.554.839-1.99 4.596-4.932 9.807-7.918 13.8 0-4.328 1.275-12.201 2.606-18.743h8.532c.56 0 .996-.269 1.331-.716l1.666-2.326c.493-.727.168-1.33-.726-1.33m-6.766-4.497c1.33 1.22 2.606 2.327 3.612 3.5.492.549 1.051.605 1.554.113l1.823-1.834c.504-.504.548-.996.112-1.555-1.163-1.275-2.55-2.494-4.216-3.657-.548-.391-1.107-.28-1.554.224l-1.443 1.655c-.436.56-.436 1.118.112 1.554M16.367 47.673l.827-2.605c.28-.895-.28-1.387-1.107-1.063l-4.44 1.61 3.277-16.74h3.545c.56 0 .995-.28 1.331-.716l1.61-2.281c.492-.716.168-1.331-.727-1.331h-4.931l2.326-11.798c.167-.727-.213-1.22-.996-1.22h-2.55c-.659 0-1.106.325-1.218.996l-2.326 12.022H6.224c-.671 0-1.119.335-1.22 1.006l-.39 2.103c-.112.727.223 1.219.995 1.219h4.551L6.604 47.338.901 49.172c-.615.212-.95.604-.895 1.264l.168 2.337c.056.827.559 1.107 1.275.827l13.911-4.82c.56-.167.839-.503 1.007-1.107';

        return el(
            'g',
            {
                id: 'cb-operator-logo',
                class: 'cb-operator-logo',
                transform: `translate(${x.toFixed(2)},${y.toFixed(2)})scale(${sc.toFixed(4)})`,
            },
            [
                el('circle', { cx: 36.47, cy: 37.97, r: 35.5, fill: '#ffffff' }),
                el('path', { fill: '#e80028', transform: 'translate(-122.56,1.5)', d: RED_DISC_D }),
                el('path', { fill: '#0054b8', transform: 'translate(82,2)scale(0.60)translate(-203,-11.3)', d: CITYBUS_EN_D }),
                el('path', { fill: '#0054b8', transform: 'translate(82,36)scale(0.71)translate(0,-11.3)', d: CITYBUS_ZH_D }),
            ]
        );
    }

    // ───────────────────────────────────────────────────────────────────────────
    // Pure ISO/IEC 18004 QR Code Matrix Generator (Byte Mode, ECC Level M, V1–V7)
    // ───────────────────────────────────────────────────────────────────────────

    const QR_M_SPECS = [
        null,
        { ver: 1, total: 26, ecPerBlock: 10, blocks: 1, dataPerBlock: 16, maxBytes: 14, align: [] },
        { ver: 2, total: 44, ecPerBlock: 16, blocks: 1, dataPerBlock: 28, maxBytes: 26, align: [6, 18] },
        { ver: 3, total: 70, ecPerBlock: 26, blocks: 1, dataPerBlock: 44, maxBytes: 42, align: [6, 22] },
        { ver: 4, total: 100, ecPerBlock: 18, blocks: 2, dataPerBlock: 32, maxBytes: 62, align: [6, 26] },
        { ver: 5, total: 134, ecPerBlock: 24, blocks: 2, dataPerBlock: 43, maxBytes: 84, align: [6, 30] },
        { ver: 6, total: 172, ecPerBlock: 16, blocks: 4, dataPerBlock: 27, maxBytes: 106, align: [6, 34] },
        { ver: 7, total: 196, ecPerBlock: 18, blocks: 4, dataPerBlock: 31, maxBytes: 122, align: [6, 22, 38] },
    ];

    const QR_GF_EXP = new Uint8Array(512);
    const QR_GF_LOG = new Uint8Array(256);
    (() => {
        let v = 1;
        for (let i = 0; i < 255; i++) {
            QR_GF_EXP[i] = v;
            QR_GF_LOG[v] = i;
            v <<= 1;
            if (v & 0x100) v ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
    })();

    function qrGfMul(a, b) {
        return a === 0 || b === 0 ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
    }

    function qrComputeEc(dataBytes, ecLen) {
        let gen = [1];
        for (let i = 0; i < ecLen; i++) {
            const next = new Array(gen.length + 1).fill(0);
            const root = QR_GF_EXP[i];
            for (let j = 0; j < gen.length; j++) {
                next[j] ^= gen[j];
                next[j + 1] ^= qrGfMul(gen[j], root);
            }
            gen = next;
        }
        const rem = new Uint8Array(ecLen);
        for (let i = 0; i < dataBytes.length; i++) {
            const factor = dataBytes[i] ^ rem[0];
            rem.copyWithin(0, 1);
            rem[ecLen - 1] = 0;
            if (factor !== 0) {
                for (let j = 0; j < ecLen; j++) {
                    rem[j] ^= qrGfMul(gen[j + 1], factor);
                }
            }
        }
        return rem;
    }

    function qrFormatBits(maskIdx) {
        // ECC Level M indicator = 00
        let data = maskIdx & 7;
        let rem = data << 10;
        for (let i = 14; i >= 10; i--) {
            if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function qrVersionBits(ver) {
        let rem = ver << 12;
        for (let i = 17; i >= 12; i--) {
            if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
        }
        return (ver << 12) | rem;
    }

    function generateQrMatrix(text) {
        const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
        let bytes = encoder ? [...encoder.encode(text)] : [...unescape(encodeURIComponent(text))].map(c => c.charCodeAt(0));
        let spec = QR_M_SPECS.slice(1).find(s => bytes.length <= s.maxBytes);
        if (!spec) {
            spec = QR_M_SPECS[7];
            bytes = bytes.slice(0, spec.maxBytes);
        }

        const totalData = spec.blocks * spec.dataPerBlock;
        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
        };
        // Byte mode indicator (0100) + 8-bit character count (V1..V9)
        pushBits(0b0100, 4);
        pushBits(bytes.length, 8);
        bytes.forEach(b => pushBits(b, 8));
        pushBits(0, Math.min(4, totalData * 8 - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        let padToggle = 0;
        while (bits.length < totalData * 8) {
            pushBits(padToggle % 2 === 0 ? 0xec : 0x11, 8);
            padToggle++;
        }

        const rawData = new Uint8Array(totalData);
        for (let i = 0; i < totalData; i++) {
            let v = 0;
            for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
            rawData[i] = v;
        }

        const dataBlocks = [];
        const ecBlocks = [];
        for (let b = 0; b < spec.blocks; b++) {
            const slice = rawData.subarray(b * spec.dataPerBlock, (b + 1) * spec.dataPerBlock);
            dataBlocks.push(slice);
            ecBlocks.push(qrComputeEc(slice, spec.ecPerBlock));
        }

        const codewords = [];
        for (let i = 0; i < spec.dataPerBlock; i++) {
            for (let b = 0; b < spec.blocks; b++) codewords.push(dataBlocks[b][i]);
        }
        for (let i = 0; i < spec.ecPerBlock; i++) {
            for (let b = 0; b < spec.blocks; b++) codewords.push(ecBlocks[b][i]);
        }

        const bitStream = [];
        codewords.forEach(cw => {
            for (let i = 7; i >= 0; i--) bitStream.push((cw >>> i) & 1);
        });

        const n = spec.ver * 4 + 17;
        const base = Array.from({ length: n }, () => new Uint8Array(n));
        const isFn = Array.from({ length: n }, () => new Uint8Array(n));

        const setFn = (r, c, dark) => {
            if (r >= 0 && r < n && c >= 0 && c < n) {
                base[r][c] = dark ? 1 : 0;
                isFn[r][c] = 1;
            }
        };

        // 3 Finder Patterns + 1-module white separators
        const placeFinder = (r0, c0) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = r0 + dr;
                    const c = c0 + dc;
                    if (r < 0 || r >= n || c < 0 || c >= n) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const dark =
                        inOuter &&
                        (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
                    setFn(r, c, dark);
                }
            }
        };
        placeFinder(0, 0);
        placeFinder(0, n - 7);
        placeFinder(n - 7, 0);

        // Alignment Patterns
        const pos = spec.align;
        for (let i = 0; i < pos.length; i++) {
            for (let j = 0; j < pos.length; j++) {
                const ar = pos[i];
                const ac = pos[j];
                if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= n - 9) || (ar >= n - 9 && ac <= 8)) continue;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        setFn(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
                    }
                }
            }
        }

        // Timing Patterns + fixed dark module
        for (let i = 8; i < n - 8; i++) {
            const d = i % 2 === 0;
            if (!isFn[6][i]) setFn(6, i, d);
            if (!isFn[i][6]) setFn(i, 6, d);
        }
        setFn(n - 8, 8, 1);

        // Reserve Format Info strips (+ Version Info for V7)
        for (let i = 0; i <= 8; i++) {
            if (!isFn[8][i]) setFn(8, i, 0);
            if (!isFn[i][8]) setFn(i, 8, 0);
        }
        for (let i = n - 8; i < n; i++) {
            if (!isFn[8][i]) setFn(8, i, 0);
        }
        for (let i = n - 7; i < n; i++) {
            if (!isFn[i][8]) setFn(i, 8, 0);
        }
        if (spec.ver >= 7) {
            const vb = qrVersionBits(spec.ver);
            for (let i = 0; i < 18; i++) {
                const bit = (vb >>> i) & 1;
                const a = Math.floor(i / 3);
                const b = n - 11 + (i % 3);
                setFn(a, b, bit);
                setFn(b, a, bit);
            }
        }

        // Zigzag data placement
        let bitIdx = 0;
        let up = true;
        for (let right = n - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let step = 0; step < n; step++) {
                const r = up ? n - 1 - step : step;
                for (let k = 0; k < 2; k++) {
                    const c = right - k;
                    if (!isFn[r][c]) {
                        base[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
                        bitIdx++;
                    }
                }
            }
            up = !up;
        }

        const maskPred = [
            (r, c) => (r + c) % 2 === 0,
            (r, c) => r % 2 === 0,
            (r, c) => c % 3 === 0,
            (r, c) => (r + c) % 3 === 0,
            (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
            (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
            (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
            (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
        ];

        const scorePenalty = mat => {
            let pen = 0;
            for (let r = 0; r < n; r++) {
                let runCol = mat[r][0];
                let runLen = 1;
                for (let c = 1; c < n; c++) {
                    if (mat[r][c] === runCol) runLen++;
                    else {
                        if (runLen >= 5) pen += runLen - 2;
                        runCol = mat[r][c];
                        runLen = 1;
                    }
                }
                if (runLen >= 5) pen += runLen - 2;
            }
            for (let c = 0; c < n; c++) {
                let runCol = mat[0][c];
                let runLen = 1;
                for (let r = 1; r < n; r++) {
                    if (mat[r][c] === runCol) runLen++;
                    else {
                        if (runLen >= 5) pen += runLen - 2;
                        runCol = mat[r][c];
                        runLen = 1;
                    }
                }
                if (runLen >= 5) pen += runLen - 2;
            }
            for (let r = 0; r < n - 1; r++) {
                for (let c = 0; c < n - 1; c++) {
                    const v = mat[r][c];
                    if (mat[r][c + 1] === v && mat[r + 1][c] === v && mat[r + 1][c + 1] === v) pen += 3;
                }
            }
            let dark = 0;
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) if (mat[r][c]) dark++;
            }
            const pct5 = Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5);
            return pen + pct5 * 10;
        };

        let bestMat = null;
        let bestPen = Infinity;

        for (let m = 0; m < 8; m++) {
            const cand = base.map((row, r) => row.map((v, c) => (!isFn[r][c] && maskPred[m](r, c) ? v ^ 1 : v)));
            const fmt = qrFormatBits(m);
            // Apply format bits cleanly: MSB (bit 14) -> (8,0) .. LSB (bit 0) -> (0,8)
            for (let k = 0; k < 15; k++) {
                const bit = (fmt >>> (14 - k)) & 1;
                if (k < 6) cand[8][k] = bit;
                else if (k === 6) cand[8][7] = bit;
                else if (k === 7) cand[8][8] = bit;
                else if (k === 8) cand[7][8] = bit;
                else cand[14 - k][8] = bit;
            }
            // Strip 2: MSB (bit 14) -> (n-1,8)..(n-7,8), bits 7..0 -> (8,n-8)..(8,n-1)
            for (let k = 0; k < 15; k++) {
                const bit = (fmt >>> (14 - k)) & 1;
                if (k < 7) cand[n - 1 - k][8] = bit;
                else cand[8][n - 15 + k] = bit;
            }
            const p = scorePenalty(cand);
            if (p < bestPen) {
                bestPen = p;
                bestMat = cand;
            }
        }
        return bestMat;
    }

    function createQrCodeSvg(x, y, size, urlStr) {
        const mat = generateQrMatrix(urlStr);
        const n = mat.length;
        const quiet = 2;
        const mod = size / (n + quiet * 2);
        const g = el('g', {
            class: 'cb-bbi-qr',
            'data-qr-url': urlStr,
        });
        g.appendChild(el('rect', { x, y, width: size, height: size, fill: '#ffffff' }));

        const isFinderModule = (r, c) =>
            (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

        // Rounded outer/inner finder eyes matching the reference Citybus poster style
        const drawFinder = (r0, c0) => {
            const fx = x + (c0 + quiet) * mod;
            const fy = y + (r0 + quiet) * mod;
            g.appendChild(
                el('rect', {
                    x: fx + mod * 0.5,
                    y: fy + mod * 0.5,
                    width: mod * 6,
                    height: mod * 6,
                    rx: mod * 1.15,
                    ry: mod * 1.15,
                    fill: 'none',
                    stroke: '#000000',
                    'stroke-width': mod,
                })
            );
            g.appendChild(
                el('rect', {
                    x: fx + mod * 2,
                    y: fy + mod * 2,
                    width: mod * 3,
                    height: mod * 3,
                    rx: mod * 0.55,
                    ry: mod * 0.55,
                    fill: '#000000',
                })
            );
        };
        drawFinder(0, 0);
        drawFinder(0, n - 7);
        drawFinder(n - 7, 0);

        // Crisp SVG path for all non-finder dark modules (slightly overlapped 0.02px to avoid subpixel anti-alias seams)
        const parts = [];
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (isFinderModule(r, c) || !mat[r][c]) continue;
                const mx = (x + (c + quiet) * mod).toFixed(3);
                const my = (y + (r + quiet) * mod).toFixed(3);
                const mw = (mod + 0.03).toFixed(3);
                parts.push(`M${mx},${my}h${mw}v${mw}h-${mw}z`);
            }
        }
        if (parts.length) {
            g.appendChild(el('path', { d: parts.join(''), fill: '#000000' }));
        }
        return g;
    }

    // ───────────────────────────────────────────────────────────────────────────
    // Main A4 Citybus Canvas Renderer
    // ───────────────────────────────────────────────────────────────────────────

    function renderCitybusCanvas(param, options = {}) {
        const W = param.canvas?.width || A4_WIDTH;
        const H = param.canvas?.height || A4_HEIGHT;
        const bus = param.bus || {};
        const assets = options.assets || { icons: {}, arrows: {}, fonts: {} };
        const tone = bus.themeTone === 'yellow' ? 'yellow' : 'blue';
        const palette = TONE_PALETTES[tone];
        const badgeCol = resolveBadgeColors(param);

        const topo = resolveBusTopology(param);
        const { unifiedIds, variants } = topo;
        const stnList = param.stn_list || {};
        const nRows = unifiedIds.length;
        const nTracks = variants.length;

        const svg = el('svg', {
            xmlns: SVG_NS,
            'xmlns:xlink': XLINK_NS,
            viewBox: `0 0 ${W} ${H}`,
            width: W,
            height: H,
            'data-style-system': 'citybus',
            'data-bus-tone': tone,
            'data-zh-font': 'liheipro',
            class: 'vrmg-canvas-svg',
        });

        const styleEl = document.createElementNS(SVG_NS, 'style');
        styleEl.textContent = buildCitybusFontCss(assets.fonts);
        svg.appendChild(styleEl);

        svg.appendChild(el('rect', { id: 'canvas-bg', x: 0, y: 0, width: W, height: H, fill: '#ffffff' }));

        // Fixed A4 proportions relative to canonical 1754x2480
        const sx = W / A4_WIDTH;
        const sy = H / A4_HEIGHT;
        const sp = Math.min(sx, sy);

        const padX = 56 * sx;
        const padY = 66 * sy;

        // ── RIGHT PANEL (FIXED PROPORTION ON EVERY ROUTE) ──
        const rightW = 588 * sx;
        const rightX = W - padX - rightW;
        const rightG = el('g', { id: 'cb-right-panel' });
        svg.appendChild(rightG);

        let ry = padY;

        // 1. Top-Right Route Badge (tight small rounded rect + crisp 1.5-2px inner white outline near edge)
        const badgeH = 372 * sp;
        const badgeRx = 11 * sp;
        const inset = 6 * sp;
        rightG.appendChild(
            el('rect', {
                id: 'cb-route-badge-rect',
                x: rightX,
                y: ry,
                width: rightW,
                height: badgeH,
                rx: badgeRx,
                ry: badgeRx,
                fill: badgeCol.bg,
            })
        );
        rightG.appendChild(
            el('rect', {
                x: rightX + inset,
                y: ry + inset,
                width: rightW - inset * 2,
                height: badgeH - inset * 2,
                rx: Math.max(3, badgeRx - inset * 0.55),
                ry: Math.max(3, badgeRx - inset * 0.55),
                fill: 'none',
                stroke: badgeCol.fg === '#111111' ? '#ffffff' : '#ffffff',
                'stroke-width': 2.0 * sp,
                opacity: 0.94,
            })
        );

        const showRouteNum = bus.routeDisplayMode === 'number' && String(bus.routeNumber || '').trim().length > 0;
        const badgeCenterX = rightX + rightW / 2;
        const badgeCenterY = ry + badgeH / 2;
        if (showRouteNum) {
            const numStr = String(bus.routeNumber).trim();
            const numFont = numStr.length <= 3 ? 276 * sp : numStr.length === 4 ? 236 * sp : 190 * sp;
            rightG.appendChild(
                textNode(numStr, {
                    x: badgeCenterX,
                    y: badgeCenterY + 6 * sp,
                    fill: badgeCol.fg,
                    'font-size': numFont,
                    'text-anchor': 'middle',
                    class: 'cb-route-num vrmg-fit-text',
                    'data-fit-maxw': rightW - 56 * sp,
                    'data-fit-x': badgeCenterX,
                })
            );
        } else {
            const zhTitle = (param.line_name?.[0] || '').trim();
            const enTitle = (param.line_name?.[1] || '').trim();
            if (zhTitle && enTitle) {
                rightG.appendChild(
                    textNode(zhTitle, {
                        x: badgeCenterX,
                        y: badgeCenterY - 46 * sp,
                        fill: badgeCol.fg,
                        'font-size': 92 * sp,
                        'text-anchor': 'middle',
                        class: 'cb-zh vrmg-fit-text',
                        'data-fit-maxw': rightW - 60 * sp,
                        'data-fit-x': badgeCenterX,
                    })
                );
                rightG.appendChild(
                    textNode(enTitle, {
                        x: badgeCenterX,
                        y: badgeCenterY + 58 * sp,
                        fill: badgeCol.fg,
                        'font-size': 48 * sp,
                        'text-anchor': 'middle',
                        class: 'cb-en-bold vrmg-fit-text',
                        'data-fit-maxw': rightW - 60 * sp,
                        'data-fit-x': badgeCenterX,
                    })
                );
            } else {
                rightG.appendChild(
                    textNode(zhTitle || enTitle || '路線', {
                        x: badgeCenterX,
                        y: badgeCenterY,
                        fill: badgeCol.fg,
                        'font-size': 96 * sp,
                        'text-anchor': 'middle',
                        class: (zhTitle ? 'cb-zh' : 'cb-en-bold') + ' vrmg-fit-text',
                        'data-fit-maxw': rightW - 60 * sp,
                        'data-fit-x': badgeCenterX,
                    })
                );
            }
        }

        ry += badgeH + 22 * sp;

        // 2. Destination & Via Block
        const firstStop = stnList[unifiedIds[0]];
        const lastMainId = variants[0]?.stopIds?.[variants[0].stopIds.length - 1] || unifiedIds[nRows - 1];
        const lastStop = stnList[lastMainId];
        const rawDestZh = ((bus.destZh || '').trim() || (lastStop?.localisedName?.zh || '').replaceAll('\\', '')).replace(/\s*\/\s*/g, '/');
        const rawDestEn = (bus.destEn || '').trim() || (lastStop?.localisedName?.en || '').replaceAll('\\', ' ');
        const viaZh = (bus.viaZh || '').trim();
        const viaEn = (bus.viaEn || '').trim();

        const destHalfW = (rightW - 36 * sp) / 2;
        const destZhFont = 44 * sp;
        const destEnFont = 34 * sp;
        const viaZhFont = 27 * sp;
        const viaEnFont = 24 * sp;

        // Destinations stay strictly single-line (horizontally compressed if needed) unless the user explicitly adds "|" to break lines
        const splitExplicitLines = str =>
            String(str || '')
                .split('|')
                .map(s => s.trim())
                .filter(Boolean);
        const destZhLines = splitExplicitLines(rawDestZh);
        const destEnLines = splitExplicitLines(rawDestEn);

        // Independent "經" / "via" prefix on left + left-aligned content block on right (hanging indent)
        // Both Zh and En destinations align on the exact same baseline, AND Zh "經" and En "via" align on the exact same top Y!
        // Whole via group scales uniformly if needed so every wrapped line keeps identical glyph width proportions.
        const viaPadX = 16 * sp;
        const viaZhPrefixW = viaZhFont * 1.18;
        const viaEnPrefixW = viaEnFont * 1.72;
        const viaZhContentMaxW = Math.max(80 * sp, rightW / 2 - viaPadX * 2 - viaZhPrefixW);
        const viaEnContentMaxW = Math.max(80 * sp, rightW / 2 - viaPadX * 2 - viaEnPrefixW);
        const viaZhLines = viaZh
            ? viaZh.includes('|')
                ? splitExplicitLines(viaZh)
                : wrapText(viaZh, viaZhFont, viaZhContentMaxW, true, 4)
            : [];
        const viaEnLines = viaEn
            ? viaEn.includes('|')
                ? splitExplicitLines(viaEn)
                : wrapText(viaEn, viaEnFont, viaEnContentMaxW, false, 4, true)
            : [];

        const destRowsZhH = destZhLines.length * (destZhFont * 1.15);
        const destRowsEnH = destEnLines.length * (destEnFont * 1.18);
        const destSharedH = Math.max(destRowsZhH, destRowsEnH);
        const viaRowsZhH = viaZhLines.length ? viaZhLines.length * (viaZhFont * 1.24) : 0;
        const viaRowsEnH = viaEnLines.length ? viaEnLines.length * (viaEnFont * 1.22) : 0;
        const viaSharedH = Math.max(viaRowsZhH, viaRowsEnH);
        const hasAnyVia = viaSharedH > 0;
        const totalDestContentH = destSharedH + (hasAnyVia ? 12 * sp + viaSharedH : 0);
        const destBoxH = Math.max(128 * sp, totalDestContentH + 36 * sp);

        rightG.appendChild(
            el('rect', {
                x: rightX,
                y: ry,
                width: rightW,
                height: destBoxH,
                rx: 8 * sp,
                ry: 8 * sp,
                fill: palette.destTint,
            })
        );
        rightG.appendChild(
            el('line', {
                x1: rightX + rightW / 2,
                y1: ry + 14 * sp,
                x2: rightX + rightW / 2,
                y2: ry + destBoxH - 14 * sp,
                stroke: palette.divider,
                'stroke-width': 2 * sp,
            })
        );

        const contentTopY = ry + (destBoxH - totalDestContentH) / 2;
        const destMidY = contentTopY + destSharedH / 2;
        const viaTopY = contentTopY + destSharedH + 12 * sp;

        // Left half: Chinese Destination (centered vertically in destSharedH so it aligns cleanly with English!)
        const dlCx = rightX + rightW * 0.25;
        let ly = destMidY - ((destZhLines.length - 1) * (destZhFont * 1.15)) / 2;
        destZhLines.forEach(ln => {
            rightG.appendChild(
                textNode(ln, {
                    x: dlCx,
                    y: ly,
                    fill: '#141414',
                    'font-size': destZhFont,
                    'text-anchor': 'middle',
                    class: 'cb-zh vrmg-fit-text',
                    'data-fit-maxw': destHalfW - 10 * sp,
                    'data-fit-x': dlCx,
                })
            );
            ly += destZhFont * 1.15;
        });
        if (viaZhLines.length) {
            const halfLeftX = rightX + viaPadX;
            const halfRightEdge = rightX + rightW / 2 - viaPadX;
            const viaZhG = el('g', {
                class: 'cb-via-center-group',
                'data-cb-center-cx': dlCx.toFixed(2),
                'data-cb-center-minx': halfLeftX.toFixed(2),
                'data-cb-center-maxx': halfRightEdge.toFixed(2),
            });
            let vy = viaTopY + viaZhFont * 0.54;
            viaZhG.appendChild(
                textNode('經', {
                    x: halfLeftX,
                    y: vy,
                    fill: '#202020',
                    'font-size': viaZhFont,
                    'text-anchor': 'start',
                    class: 'cb-zh',
                })
            );
            viaZhLines.forEach(ln => {
                viaZhG.appendChild(
                    textNode(ln, {
                        x: halfLeftX + viaZhPrefixW,
                        y: vy,
                        fill: '#202020',
                        'font-size': viaZhFont,
                        'text-anchor': 'start',
                        class: 'cb-zh',
                    })
                );
                vy += viaZhFont * 1.24;
            });
            rightG.appendChild(viaZhG);
        }

        // Right half: English Destination (exact same vertical center `destMidY` as Chinese!) + hanging-indent `via` aligned to exact same `viaTopY`!
        const drCx = rightX + rightW * 0.75;
        let ry2 = destMidY - ((destEnLines.length - 1) * (destEnFont * 1.18)) / 2;
        destEnLines.forEach(ln => {
            rightG.appendChild(
                textNode(ln, {
                    x: drCx,
                    y: ry2,
                    fill: '#141414',
                    'font-size': destEnFont,
                    'text-anchor': 'middle',
                    class: 'cb-en-bold vrmg-fit-text',
                    'data-fit-maxw': destHalfW - 10 * sp,
                    'data-fit-x': drCx,
                })
            );
            ry2 += destEnFont * 1.18;
        });
        if (viaEnLines.length) {
            const halfLeftX = rightX + rightW / 2 + viaPadX;
            const halfRightEdge = rightX + rightW - viaPadX;
            const viaEnG = el('g', {
                class: 'cb-via-center-group',
                'data-cb-center-cx': drCx.toFixed(2),
                'data-cb-center-minx': halfLeftX.toFixed(2),
                'data-cb-center-maxx': halfRightEdge.toFixed(2),
            });
            let vy = viaTopY + viaZhFont * 0.54;
            viaEnG.appendChild(
                textNode('via', {
                    x: halfLeftX,
                    y: vy,
                    fill: '#202020',
                    'font-size': viaEnFont,
                    'text-anchor': 'start',
                    class: 'cb-en-bold',
                })
            );
            viaEnLines.forEach(ln => {
                viaEnG.appendChild(
                    textNode(ln, {
                        x: halfLeftX + viaEnPrefixW,
                        y: vy,
                        fill: '#202020',
                        'font-size': viaEnFont,
                        'text-anchor': 'start',
                        class: 'cb-en-bold',
                    })
                );
                vy += viaEnFont * 1.22;
            });
            rightG.appendChild(viaEnG);
        }

        ry += destBoxH + 18 * sp;

        // 3. Optional Slogan Banner (forced skewX(-12) simulated italic; English optically matched to Chinese height!)
        const sloganZh = (bus.sloganZh || '').trim();
        const sloganEn = (bus.sloganEn || '').trim();
        if (sloganZh || sloganEn) {
            const sZhFont = 36 * sp;
            const sEnFont = 42 * sp;
            const sMaxW = rightW - 44 * sp;
            const sZhLines = sloganZh ? splitExplicitLines(sloganZh) : [];
            const sEnLines = sloganEn ? splitExplicitLines(sloganEn) : [];
            const sContentH = sZhLines.length * (sZhFont * 1.2) + (sZhLines.length && sEnLines.length ? 8 * sp : 0) + sEnLines.length * (sEnFont * 1.14);
            const sloganH = Math.max(106 * sp, sContentH + 28 * sp);

            rightG.appendChild(
                el('rect', {
                    id: 'cb-slogan-banner',
                    x: rightX,
                    y: ry,
                    width: rightW,
                    height: sloganH,
                    rx: 14 * sp,
                    ry: 14 * sp,
                    fill: palette.primary,
                })
            );

            // Skew around banner center so simulated italic stays centered without drifting horizontally
            const scx = rightX + rightW / 2;
            const scy = ry + sloganH / 2;
            const skewG = el('g', {
                id: 'cb-slogan-skew',
                transform: `translate(${scx},${scy})skewX(-12)translate(${-scx},${-scy})`,
            });
            let syPos = ry + (sloganH - sContentH) / 2 + (sZhLines.length ? sZhFont * 0.55 : sEnFont * 0.55);
            sZhLines.forEach(ln => {
                skewG.appendChild(
                    textNode(ln, {
                        x: scx,
                        y: syPos,
                        fill: palette.primaryText,
                        'font-size': sZhFont,
                        'text-anchor': 'middle',
                        class: 'cb-zh vrmg-fit-text',
                        'data-fit-maxw': rightW - 48 * sp,
                        'data-fit-x': scx,
                    })
                );
                syPos += sZhFont * 1.2;
            });
            if (sZhLines.length && sEnLines.length) syPos += 4 * sp;
            sEnLines.forEach(ln => {
                skewG.appendChild(
                    textNode(ln, {
                        x: scx,
                        y: syPos,
                        fill: palette.primaryText,
                        'font-size': sEnFont,
                        'text-anchor': 'middle',
                        class: 'cb-en-bold vrmg-fit-text',
                        'data-fit-maxw': rightW - 48 * sp,
                        'data-fit-x': scx,
                    })
                );
                syPos += sEnFont * 1.2;
            });
            rightG.appendChild(skewG);
            ry += sloganH + 20 * sp;
        }

        // Pre-compute Footer height (includes Citybus logo row above colored bar) & optional BBI + Octopus heights
        const footerH = 196 * sp;
        const footerTopY = H - padY - footerH;
        const showBbi = bus.showBbi !== false;
        const bbiBlockH = showBbi ? 214 * sp : 0;

        // Pre-compute optional Octopus Section Fares block height
        const octFares = Array.isArray(bus.octopusFares) ? bus.octopusFares : [];
        const octBlockH = octFares.length
            ? 38 * sp + octFares.length * 60 * sp + 116 * sp
            : 0;

        const maxTtH = Math.max(
            200 * sp,
            footerTopY - ry - (octBlockH ? octBlockH + 18 * sp : 0) - (bbiBlockH ? bbiBlockH + 16 * sp : 0) - 16 * sp
        );

        // 4. Timetable Block (auto-compact if many rows like 50M so it never clips BBI or footer!)
        const ttGroups = Array.isArray(bus.timetableGroups) ? bus.timetableGroups : [];
        const totalTtRows = ttGroups.reduce((s, g) => s + (g.rows?.length || 0), 0);
        const totalTtGroupNotes = ttGroups.filter(g => g.noteZh || g.noteEn).length;
        const remarksZh = (bus.timetableRemarksZh || '').trim();
        const remarksEn = (bus.timetableRemarksEn || '').trim();
        const estTtNaturalH =
            38 * sp +
            66 * sp +
            ttGroups.length * 36 * sp +
            totalTtGroupNotes * 58 * sp +
            totalTtRows * 48 * sp +
            (remarksZh || remarksEn ? 148 * sp : 0) +
            44 * sp;
        const ts = estTtNaturalH > maxTtH ? Math.max(0.50, maxTtH / estTtNaturalH) : 1.0;

        // Timetable header bar
        const barH = 38 * sp;
        rightG.appendChild(
            el('rect', { x: rightX, y: ry, width: rightW, height: barH, rx: 4 * sp, fill: palette.primary })
        );
        rightG.appendChild(
            bilingualTextNode('時間表', '  |  ', 'Timetable', {
                x: rightX + 14 * sp,
                y: ry + barH / 2,
                fill: palette.primaryText,
                'font-size': 21 * sp,
                'text-anchor': 'start',
            })
        );
        ry += barH + 10 * sp * ts;

        // Origin / Headway column titles
        const originZh =
            (bus.timetableOriginZh || '').trim() ||
            ((firstStop?.localisedName?.zh || '').replaceAll('\\', '') ? `${firstStop.localisedName.zh.replaceAll('\\', '')}開出` : '總站開出');
        const originEn =
            (bus.timetableOriginEn || '').trim() ||
            ((firstStop?.localisedName?.en || '').replaceAll('\\', ' ') ? `From ${firstStop.localisedName.en.replaceAll('\\', ' ')}` : 'From Origin');

        const headColX = rightX + rightW * 0.68;
        rightG.appendChild(
            textNode(originZh, {
                x: rightX + 8 * sp,
                y: ry + 14 * sp * ts,
                fill: '#222222',
                'font-size': 22 * sp * ts,
                class: 'cb-zh vrmg-fit-text',
                'data-fit-maxw': rightW * 0.62,
                'data-fit-x': rightX + 8 * sp,
            })
        );
        rightG.appendChild(
            textNode(originEn, {
                x: rightX + 8 * sp,
                y: ry + 38 * sp * ts,
                fill: '#333333',
                'font-size': 18 * sp * ts,
                class: 'cb-en vrmg-fit-text',
                'data-fit-maxw': rightW * 0.62,
                'data-fit-x': rightX + 8 * sp,
            })
        );
        rightG.appendChild(
            textNode('班次(分鐘)', {
                x: headColX,
                y: ry + 14 * sp * ts,
                fill: '#222222',
                'font-size': 22 * sp * ts,
                class: 'cb-zh',
            })
        );
        rightG.appendChild(
            textNode('Headway (min)', {
                x: headColX,
                y: ry + 38 * sp * ts,
                fill: '#333333',
                'font-size': 18 * sp * ts,
                class: 'cb-en',
            })
        );
        ry += 56 * sp * ts;

        // Render each Timetable group
        ttGroups.forEach((grp, gIdx) => {
            if (grp.noteZh || grp.noteEn) {
                if (grp.noteZh) {
                    wrapText(grp.noteZh, 17 * sp * ts, rightW - 12 * sp, true, 2).forEach(ln => {
                        rightG.appendChild(textNode(ln, { x: rightX + 6 * sp, y: ry + 9 * sp * ts, fill: '#333333', 'font-size': 17 * sp * ts, class: 'cb-zh' }));
                        ry += 21 * sp * ts;
                    });
                }
                if (grp.noteEn) {
                    wrapText(grp.noteEn, 15.5 * sp * ts, rightW - 12 * sp, false, 2).forEach(ln => {
                        rightG.appendChild(textNode(ln, { x: rightX + 6 * sp, y: ry + 8 * sp * ts, fill: '#444444', 'font-size': 15.5 * sp * ts, class: 'cb-en' }));
                        ry += 19 * sp * ts;
                    });
                }
                ry += 4 * sp * ts;
            }

            const subH = 32 * sp * ts;
            rightG.appendChild(
                el('rect', { x: rightX, y: ry, width: rightW, height: subH, fill: palette.tableTint })
            );
            rightG.appendChild(
                bilingualTextNode(grp.titleZh || (!grp.titleEn ? '每日' : ''), '  |  ', grp.titleEn || (!grp.titleZh ? 'Daily' : ''), {
                    x: rightX + 10 * sp,
                    y: ry + subH / 2,
                    fill: '#1f1f1f',
                    'font-size': 19 * sp * ts,
                    class: 'vrmg-fit-text',
                    'data-fit-maxw': rightW * 0.62,
                    'data-fit-x': rightX + 10 * sp,
                })
            );
            const hasAnyHeadway = (grp.rows || []).some(r => String(r.headway || '').trim());
            if (hasAnyHeadway) {
                rightG.appendChild(createClockIcon(headColX + 16 * sp * ts, ry + subH / 2, 11 * sp * ts, '#333333'));
            }
            ry += subH + 6 * sp * ts;

            (grp.rows || []).forEach(row => {
                const rowH = row.noService ? 48 * sp * ts : 43 * sp * ts;
                const rowCy = ry + rowH / 2;
                let tx = rightX + 8 * sp;
                const vToken = String(row.variant || '').trim();
                if (/^[1-5]$/.test(vToken)) {
                    const br = 12 * sp * ts;
                    rightG.appendChild(
                        createVariantCircleBadge(tx + br, rowCy, br, vToken, palette.primary, palette.primaryText)
                    );
                    tx += br * 2 + 8 * sp * ts;
                }
                const ttNormalInk = tone === 'blue' ? palette.primary : '#111111';
                const rowInk = row.noService ? '#c4122e' : ttNormalInk;
                const ttNumFz = 32.4 * sp * ts;
                rightG.appendChild(
                    textNode(row.time || '', {
                        x: tx,
                        y: rowCy,
                        fill: rowInk,
                        'font-size': ttNumFz,
                        class: 'cb-en-bold vrmg-fit-text',
                        'data-fit-maxw': hasAnyHeadway ? Math.max(80, headColX - tx - 14 * sp) : rightW - (tx - rightX) - 10 * sp,
                        'data-fit-x': tx,
                    })
                );

                const hwStr = String(row.headway || '').trim();
                if (hwStr) {
                    if (row.noService || hwStr.includes('|')) {
                        const [hwZh, hwEn] = hwStr.split('|').map(s => s.trim());
                        rightG.appendChild(
                            textNode(hwZh || '不設服務', {
                                x: headColX,
                                y: rowCy - 10 * sp * ts,
                                fill: '#c4122e',
                                'font-size': 20 * sp * ts,
                                class: 'cb-zh',
                            })
                        );
                        if (hwEn) {
                            rightG.appendChild(
                                textNode(hwEn, {
                                    x: headColX,
                                    y: rowCy + 11 * sp * ts,
                                    fill: '#c4122e',
                                    'font-size': 17 * sp * ts,
                                    class: 'cb-en',
                                })
                            );
                        }
                    } else {
                        rightG.appendChild(
                            textNode(hwStr, {
                                x: headColX,
                                y: rowCy,
                                fill: ttNormalInk,
                                'font-size': ttNumFz,
                                class: 'cb-en-bold',
                            })
                        );
                    }
                }
                ry += rowH;
                if (row.noService) {
                    rightG.appendChild(
                        el('line', {
                            x1: rightX,
                            y1: ry - rowH,
                            x2: rightX + rightW,
                            y2: ry - rowH,
                            stroke: palette.footerRule,
                            'stroke-width': 1.2 * sp,
                            opacity: 0.7,
                        })
                    );
                }
            });

            if (gIdx < ttGroups.length - 1) ry += 10 * sp * ts;
        });

        // Timetable Remarks & standard note (1.5x authentic legible sizing!)
        if (remarksZh || remarksEn) {
            ry += 10 * sp * ts;
            if (remarksZh) {
                const remZhSz = 23.5 * sp * ts;
                wrapText(remarksZh, remZhSz, rightW - 14 * sp, true, 4).forEach(ln => {
                    rightG.appendChild(textNode(ln, { x: rightX + 6 * sp, y: ry + remZhSz * 0.5, fill: '#2a2a2a', 'font-size': remZhSz, class: 'cb-zh' }));
                    ry += remZhSz * 1.24;
                });
            }
            if (remarksEn) {
                ry += 3 * sp * ts;
                const remEnSz = 21.5 * sp * ts;
                wrapText(remarksEn, remEnSz, rightW - 14 * sp, false, 4).forEach(ln => {
                    rightG.appendChild(textNode(ln, { x: rightX + 6 * sp, y: ry + remEnSz * 0.5, fill: '#333333', 'font-size': remEnSz, class: 'cb-en' }));
                    ry += remEnSz * 1.2;
                });
            }
        }
        ry += 10 * sp * ts;
        rightG.appendChild(
            bilingualTextNode('本時間表僅供參考之用', '  |  ', 'This timetable is published as a guide to the general level of service.', {
                x: rightX + 6 * sp,
                y: ry + 10 * sp,
                fill: '#555555',
                'font-size': 18.5 * sp,
                class: 'vrmg-fit-text',
                'data-fit-maxw': rightW - 12 * sp,
                'data-fit-x': rightX + 6 * sp,
            })
        );
        ry += 34 * sp;

        // 5. Optional Octopus & e-payment Section Fares Block
        if (octFares.length) {
            ry += 10 * sp;
            rightG.appendChild(
                el('rect', { x: rightX, y: ry, width: rightW, height: barH, rx: 4 * sp, fill: palette.primary })
            );
            rightG.appendChild(
                bilingualTextNode('八達通及電子支付分段收費', '  |  ', 'Octopus & e-payment Section Fares', {
                    x: rightX + 12 * sp,
                    y: ry + barH / 2,
                    fill: palette.primaryText,
                    'font-size': 18.5 * sp,
                    class: 'vrmg-fit-text',
                    'data-fit-maxw': rightW - 24 * sp,
                    'data-fit-x': rightX + 12 * sp,
                })
            );
            ry += barH + 10 * sp;

            octFares.forEach(item => {
                const rowCy = ry + 26 * sp;
                rightG.appendChild(
                    textNode(item.labelZh || '', {
                        x: rightX + 8 * sp,
                        y: ry + 15 * sp,
                        fill: '#1a1a1a',
                        'font-size': 21 * sp,
                        class: 'cb-zh vrmg-fit-text',
                        'data-fit-maxw': rightW * 0.72,
                        'data-fit-x': rightX + 8 * sp,
                    })
                );
                rightG.appendChild(
                    textNode(item.labelEn || '', {
                        x: rightX + 8 * sp,
                        y: ry + 39 * sp,
                        fill: '#333333',
                        'font-size': 17.5 * sp,
                        class: 'cb-en vrmg-fit-text',
                        'data-fit-maxw': rightW * 0.72,
                        'data-fit-x': rightX + 8 * sp,
                    })
                );
                rightG.appendChild(
                    textNode(formatFare(item.fare), {
                        x: rightX + rightW - 8 * sp,
                        y: rowCy,
                        fill: '#111111',
                        'font-size': 30 * sp,
                        'text-anchor': 'end',
                        class: 'cb-fare',
                    })
                );
                ry += 58 * sp;
            });

            const octNoteZh = '乘客須在上、落車時各拍同一張八達通卡或電子支付工具一次，方可享分段收費。';
            const octNoteEn = 'To enjoy the section fare, passengers must tap the same Octopus or e-payment card upon boarding and alighting.';
            const octZhSz = 19.5 * sp;
            const octEnSz = 18.5 * sp;
            ry += 4 * sp;
            wrapText(octNoteZh, octZhSz, rightW - 16 * sp, true, 2).forEach(ln => {
                rightG.appendChild(
                    textNode(ln, {
                        x: rightX + 8 * sp,
                        y: ry + octZhSz * 0.5,
                        fill: '#3a3a3a',
                        'font-size': octZhSz,
                        class: 'cb-zh vrmg-fit-text',
                        'data-fit-maxw': rightW - 16 * sp,
                        'data-fit-x': rightX + 8 * sp,
                    })
                );
                ry += octZhSz * 1.24;
            });
            ry += 3 * sp;
            wrapText(octNoteEn, octEnSz, rightW - 16 * sp, false, 2).forEach(ln => {
                rightG.appendChild(
                    textNode(ln, {
                        x: rightX + 8 * sp,
                        y: ry + octEnSz * 0.5,
                        fill: '#4a4a4a',
                        'font-size': octEnSz,
                        class: 'cb-en vrmg-fit-text',
                        'data-fit-maxw': rightW - 16 * sp,
                        'data-fit-x': rightX + 8 * sp,
                    })
                );
                ry += octEnSz * 1.2;
            });
        }

        // 6. Bus-Bus Interchange (巴士轉乘計劃 | Bus-Bus Interchange) + Scannable QR Code (pinned cleanly above Footer)
        if (showBbi) {
            const rawBbiUrl = String(bus.bbiUrl || 'https://crystoria.24x7.hk').trim() || 'https://crystoria.24x7.hk';
            const bbiUrl = /^https?:\/\//i.test(rawBbiUrl) ? rawBbiUrl : `https://${rawBbiUrl}`;
            const bbiTopY = Math.max(ry + 12 * sp, footerTopY - bbiBlockH);
            const bbiG = el('g', { id: 'cb-bbi-section' });
            bbiG.appendChild(
                el('rect', { x: rightX, y: bbiTopY, width: rightW, height: barH, rx: 6 * sp, ry: 6 * sp, fill: palette.primary })
            );
            bbiG.appendChild(
                bilingualTextNode('巴士轉乘計劃', '  |  ', 'Bus-Bus Interchange', {
                    x: rightX + 16 * sp,
                    y: bbiTopY + barH / 2,
                    fill: palette.primaryText,
                    'font-size': 21 * sp,
                    'text-anchor': 'start',
                    class: 'vrmg-fit-text',
                    'data-fit-maxw': rightW - 32 * sp,
                    'data-fit-x': rightX + 16 * sp,
                })
            );
            const bbiBodyY = bbiTopY + barH + 8 * sp;
            const qrSize = 148 * sp;
            const qrX = rightX + rightW - qrSize - 26 * sp;
            const qrY = bbiBodyY + 8 * sp;
            const textMidX = rightX + (qrX - rightX) * 0.5;
            const textMidY = qrY + qrSize * 0.5;
            bbiG.appendChild(
                textNode('詳情請參閱城巴網頁', {
                    x: textMidX,
                    y: textMidY - 26 * sp,
                    fill: '#787b80',
                    'font-size': 22 * sp,
                    'text-anchor': 'middle',
                    class: 'cb-zh',
                })
            );
            bbiG.appendChild(
                textNode('Please refer to Citybus Website', {
                    x: textMidX,
                    y: textMidY + 2 * sp,
                    fill: '#787b80',
                    'font-size': 18.5 * sp,
                    'text-anchor': 'middle',
                    class: 'cb-en',
                })
            );
            bbiG.appendChild(
                textNode('for details', {
                    x: textMidX,
                    y: textMidY + 25 * sp,
                    fill: '#787b80',
                    'font-size': 18.5 * sp,
                    'text-anchor': 'middle',
                    class: 'cb-en',
                })
            );
            bbiG.appendChild(createQrCodeSvg(qrX, qrY, qrSize, bbiUrl));
            rightG.appendChild(bbiG);
        }

        // 7. Right-Panel Footer: Row 1 (Logo bottom-left + Colophon bottom-right) -> Colored Rule -> Notice + Wiki URL & Hotline
        let fy = footerTopY;
        const logoMode = ['citybus', 'custom', 'none'].includes(bus.logoMode) ? bus.logoMode : 'citybus';
        const logoH = 60 * sp;
        if (logoMode === 'citybus') {
            rightG.appendChild(createCitybusLogoSvg(rightX + 2 * sp, fy, logoH));
        } else if (logoMode === 'custom' && bus.customLogoDataUrl) {
            rightG.appendChild(
                el('image', {
                    id: 'cb-operator-logo',
                    class: 'cb-operator-logo',
                    href: bus.customLogoDataUrl,
                    x: rightX + 2 * sp,
                    y: fy,
                    width: 196 * sp,
                    height: logoH,
                    preserveAspectRatio: 'xMinYMid meet',
                })
            );
        }

        const illStr = (param.meta?.illustrator || '').trim();
        const dateStr = (param.meta?.date || '').trim();
        const codeTag = `${(bus.routeNumber || 'BUS').trim()}_${tone === 'yellow' ? 'Y' : 'B'}${dateStr ? '_' + dateStr.replace(/[^0-9A-Za-z]/g, '') : ''}_V1`;
        rightG.appendChild(
            textNode(codeTag, {
                x: rightX + rightW,
                y: fy + 26 * sp,
                fill: '#8a8d92',
                'font-size': 15 * sp,
                'text-anchor': 'end',
                class: 'cb-en',
            })
        );
        rightG.appendChild(
            illStr
                ? textNode(illStr, {
                      x: rightX + rightW,
                      y: fy + 47 * sp,
                      fill: '#8a8d92',
                      'font-size': 14 * sp,
                      'text-anchor': 'end',
                      class: 'cb-zh vrmg-fit-text',
                      'data-fit-maxw': rightW * 0.58,
                      'data-fit-x': rightX + rightW,
                  })
                : bilingualTextNode('城巴有限公司', '  ', 'Citybus Limited', {
                      x: rightX + rightW,
                      y: fy + 47 * sp,
                      fill: '#8a8d92',
                      'font-size': 14 * sp,
                      'text-anchor': 'end',
                      class: 'vrmg-fit-text',
                      'data-fit-maxw': rightW * 0.58,
                      'data-fit-x': rightX + rightW,
                  })
        );

        fy += logoH + 10 * sp;
        rightG.appendChild(
            el('rect', { id: 'cb-footer-rule', x: rightX, y: fy, width: rightW, height: 6 * sp, fill: palette.footerRule })
        );
        fy += 22 * sp;
        if (bus.effectiveDateZh || bus.effectiveDateEn) {
            rightG.appendChild(
                bilingualTextNode(bus.effectiveDateZh, '  |  ', bus.effectiveDateEn, {
                    x: rightX + 4 * sp,
                    y: fy,
                    fill: '#c4122e',
                    'font-size': 14.5 * sp,
                    class: 'vrmg-fit-text',
                    'data-fit-maxw': rightW - 8 * sp,
                    'data-fit-x': rightX + 4 * sp,
                })
            );
            fy += 24 * sp;
        }
        rightG.appendChild(
            bilingualTextNode('十二歲以下兒童及六十五歲或以上長者可獲半價優惠', '  |  ', 'Half fare for Children under 12 & Seniors aged 65 or above.', {
                x: rightX + 4 * sp,
                y: fy,
                fill: '#444444',
                'font-size': 13.5 * sp,
                class: 'vrmg-fit-text',
                'data-fit-maxw': rightW - 8 * sp,
                'data-fit-x': rightX + 4 * sp,
            })
        );
        fy += 34 * sp;

        const webTxt = (bus.website || 'crystoria.24x7.hk').trim();
        const phoneTxt = (bus.hotline || '0258 0258').trim();
        if (webTxt) {
            rightG.appendChild(createGlobeIcon(rightX + 16 * sp, fy, 12 * sp, '#333333'));
            rightG.appendChild(
                textNode(webTxt, {
                    x: rightX + 36 * sp,
                    y: fy,
                    fill: '#222222',
                    'font-size': 21 * sp,
                    class: 'cb-en',
                })
            );
        }
        if (phoneTxt) {
            const pxStart = rightX + rightW * 0.56;
            rightG.appendChild(createPhoneIcon(pxStart + 10 * sp, fy, 12 * sp, '#333333'));
            rightG.appendChild(
                textNode(phoneTxt, {
                    x: pxStart + 28 * sp,
                    y: fy,
                    fill: '#222222',
                    'font-size': 21 * sp,
                    class: 'cb-en',
                })
            );
        }

        // ── LEFT SIDE: ADAPTIVE 1-COL OR 2-COL STOP DIAGRAM ──
        const leftAreaX = padX;
        const leftAreaW = rightX - padX - 36 * sx;
        const availH = H - padY * 2;
        const splitThreshold = bus.splitThreshold || 22;
        const useTwoCols = nRows > splitThreshold;

        // Partition rows cleanly when > splitThreshold (preferring a district/fare break near midpoint!)
        let colRanges;
        if (useTwoCols) {
            const ideal = Math.ceil(nRows * 0.54);
            let splitAt = ideal;
            for (let d = 0; d <= 3; d++) {
                const candHi = ideal + d;
                const candLo = ideal - d;
                if (candHi < nRows - 2 && (stnList[unifiedIds[candHi]]?.bus?.districtZh || stnList[unifiedIds[candHi]]?.bus?.fare)) {
                    splitAt = candHi;
                    break;
                }
                if (candLo > 4 && (stnList[unifiedIds[candLo]]?.bus?.districtZh || stnList[unifiedIds[candLo]]?.bus?.fare)) {
                    splitAt = candLo;
                    break;
                }
            }
            colRanges = [
                { start: 0, end: splitAt, x: leftAreaX, w: (leftAreaW - 22 * sx) / 2, isFirst: true, isLast: false },
                { start: splitAt, end: nRows, x: leftAreaX + (leftAreaW - 22 * sx) / 2 + 22 * sx, w: (leftAreaW - 22 * sx) / 2, isFirst: false, isLast: true },
            ];
        } else {
            colRanges = [{ start: 0, end: nRows, x: leftAreaX, w: leftAreaW, isFirst: true, isLast: true }];
        }

        // Compute fare-section index per row so shaded background blocks alternate smoothly across fares
        const rowFareSection = new Array(nRows).fill(0);
        let curSec = 0;
        for (let r = 0; r < nRows; r++) {
            const st = stnList[unifiedIds[r]];
            if (r > 0 && st?.bus?.fare) curSec++;
            rowFareSection[r] = curSec;
        }

        // Measure unscaled height of each column at sLeft = 1.0 (reference base font = 34px zh & 34px en)
        const BASE_FONT = 34;
        const measureColUnits = (start, end, colW, sTest) => {
            const fz = BASE_FONT * sTest;
            const trackPitch = (nTracks <= 2 ? 56 : nTracks === 3 ? 46 : 38) * sTest;
            const endOuterRTest = nTracks === 1 ? 25.0 * sTest : Math.min(25.0 * sTest, trackPitch * 0.46);
            const trackBlockW = (nTracks - 1) * trackPitch + endOuterRTest * 2 + 20 * sTest;
            const hasAnyLandmark = unifiedIds.slice(start, end).some(id => stnList[id]?.bus?.landmarkZh || stnList[id]?.bus?.landmarkEn);
            const landmarkW = hasAnyLandmark ? Math.min(colW * (useTwoCols ? 0.28 : 0.25), 210 * sTest) : 0;
            const textMaxW = Math.max(120 * sTest, colW - trackBlockW - landmarkW - 34 * sTest);

            let h = 0;
            const rowsMeta = [];
            for (let r = start; r < end; r++) {
                const id = unifiedIds[r];
                const st = stnList[id];
                const b = st?.bus || {};
                const isFirstRow = r === 0;
                const isLastRow = r === nRows - 1;
                const isOriginPill = isFirstRow;
                const isTermPill = isLastRow;

                let preH = 0;
                const hasDistrict = Boolean(b.districtZh || b.districtEn);
                const hasFare = Boolean(b.fare);
                const hasTopFare = isFirstRow && hasFare;
                const hasMidFare = !isFirstRow && hasFare;
                const hasDirectMins = Boolean(b.directMins && String(b.directMins).trim());

                if (hasTopFare) preH += 94 * sTest;
                if (hasDistrict) preH += fz * 1.48 + 12 * sTest;
                if (hasMidFare) preH += 82 * sTest;
                if (hasDirectMins) preH += Math.max(76 * sTest, fz * 2.55);
                if (isFirstRow && nTracks >= 2) preH += hasTopFare ? 24 * sTest : 52 * sTest;

                const zhStr = (st?.localisedName?.zh || id).replaceAll('\\', '');
                const enStr = (st?.localisedName?.en || '').replaceAll('\\', ' ');
                const mtrGapEst = Math.max(8, 15 * sTest);
                const mtrRatioEst = !b.railOperator || b.railOperator === 'mtr' ? MTR_ROUNDEL_RATIO : 1;
                const mtrExtra = b.mtrIcon || b.railOperator ? fz * mtrRatioEst + mtrGapEst + 8 * sTest : 0;
                const zhLines = wrapText(zhStr, fz, textMaxW - (enStr ? 0 : mtrExtra), true, 2);
                const enLines = enStr ? wrapText(enStr, fz, textMaxW - mtrExtra, false, 2) : [];
                const noteH = b.noteZh || b.noteEn ? (b.noteZh ? fz * 0.72 : 0) + (b.noteEn ? fz * 0.68 : 0) + 10 * sTest : 0;

                // Measure B14-style inline Bus-to-Bus Interchange sub-block under this stop
                const interchanges = Array.isArray(b.interchanges) ? b.interchanges.filter(ic => (ic.routes?.length || 0) > 0 || ic.destZh || ic.destEn) : [];
                let icH = 0;
                if (interchanges.length) {
                    const icRowH = Math.max(40 * sTest, fz * 1.48);
                    const icGap = 8 * sTest;
                    const badgeGap = 6 * sTest;
                    const badgeBaseW = Math.max(46 * sTest, fz * 1.78);
                    const pillAndArrowW = 148 * sTest;
                    const icAvailW = Math.max(120 * sTest, colW - trackBlockW - pillAndArrowW - 24 * sTest);
                    let totalIcSubRows = 0;
                    interchanges.forEach(ic => {
                        const rts = ic.routes || [];
                        const destW = Math.min(130 * sTest, Math.max(approxWidth(ic.destZh, fz * 0.66, true), approxWidth(ic.destEn, fz * 0.56, false)) + 16 * sTest);
                        const perLine = Math.max(1, Math.floor((icAvailW - destW) / (badgeBaseW + badgeGap)));
                        totalIcSubRows += Math.max(1, Math.ceil(Math.max(1, rts.length) / perLine));
                    });
                    icH = 18 * sTest + totalIcSubRows * icRowH + Math.max(0, totalIcSubRows - 1) * icGap + 10 * sTest;
                }

                const textH = zhLines.length * (fz * 1.2) + enLines.length * (fz * 1.18);
                const minPillOrEndH = isOriginPill || isTermPill ? Math.max(fz * 2.55, endOuterRTest * 2 + 8 * sTest) : fz * 2.15;
                const bodyH =
                    Math.max(minPillOrEndH, textH + (isOriginPill || isTermPill ? 24 * sTest : 6 * sTest)) +
                    noteH +
                    icH;

                rowsMeta.push({
                    r,
                    id,
                    st,
                    b,
                    isOriginPill,
                    isTermPill,
                    hasTopFare,
                    hasMidFare,
                    hasDistrict,
                    hasDirectMins,
                    zhLines,
                    enLines,
                    preH,
                    bodyH,
                    noteH,
                    icH,
                    interchanges,
                });
                h += preH + bodyH;
            }
            const gapCount = Math.max(0, end - start - 1);
            const minGap = 24 * sTest;
            const totalMinH = h + gapCount * minGap + (useTwoCols && start === 0 ? 48 * sTest : 0);
            return { rowsMeta, bodySum: h, totalMinH, trackPitch, trackBlockW, landmarkW, textMaxW };
        };

        // Binary-search optimal sLeft so tallest column fills availH comfortably (big for short routes, crisp for dense routes!)
        let lo = 0.36;
        let hi = useTwoCols ? 0.88 : 1.42;
        for (let iter = 0; iter < 18; iter++) {
            const mid = (lo + hi) / 2;
            const tallest = Math.max(...colRanges.map(c => measureColUnits(c.start, c.end, c.w, mid).totalMinH));
            if (tallest <= availH) lo = mid;
            else hi = mid;
        }
        const sLeft = lo;
        const fz = BASE_FONT * sLeft;
        const lineW = Math.max(4.0, 9.6 * sLeft);
        const circleOuterR = 17.0 * sLeft;
        const circleStroke = Math.max(4.2, 8.2 * sLeft);
        const circleR = circleOuterR - circleStroke / 2;
        const pitchSLeft = (nTracks <= 2 ? 56 : nTracks === 3 ? 46 : 38) * sLeft;
        const endOuterR = nTracks === 1 ? 25.0 * sLeft : Math.min(25.0 * sLeft, pitchSLeft * 0.46);
        const endStroke = Math.max(5.0, 9.8 * sLeft);
        const endR = endOuterR - endStroke / 2;
        const hwSize = 37 * sLeft;

        // Place every column's rows and collect global station coordinates (for interactive selection!)
        const stationsPos = {};
        const colLayouts = colRanges.map(col => {
            const meas = measureColUnits(col.start, col.end, col.w, sLeft);
            const nInCol = meas.rowsMeta.length;
            const extraCont = useTwoCols && col.isFirst ? 44 * sLeft : 0;
            const freeH = Math.max(0, availH - meas.bodySum - extraCont);
            const maxRowGap = 96 * sLeft;
            const rowGap = nInCol > 1 ? Math.max(12 * sLeft, Math.min(maxRowGap, freeH / (nInCol - 1))) : 0;
            const colTotalH = meas.bodySum + Math.max(0, nInCol - 1) * rowGap + extraCont;
            // In 2-column mode, align column 2 cleanly to bottom margin (matching B13 reference!)
            let curY = col.isFirst ? padY : Math.max(padY, H - padY - colTotalH);

            const placed = meas.rowsMeta.map((rm, idx) => {
                const topY = curY;
                const stopTopY = topY + rm.preH;
                const stopAnchorY = stopTopY + (rm.isOriginPill || rm.isTermPill ? rm.bodyH * 0.5 : Math.min(rm.bodyH * 0.44, fz * 1.05));
                curY = stopTopY + rm.bodyH + (idx < nInCol - 1 ? rowGap : 0);
                return { ...rm, topY, stopTopY, stopAnchorY, botY: stopTopY + rm.bodyH };
            });
            return { col, meas, placed, colTopY: placed[0]?.topY ?? padY, colBotY: (placed[placed.length - 1]?.botY ?? padY) + extraCont, rowGap };
        });

        const leftBgG = el('g', { id: 'cb-left-sections' });
        const leftTracksG = el('g', { id: 'cb-left-tracks' });
        const leftStopsG = el('g', { id: 'cb-left-stops' });
        svg.appendChild(leftBgG);
        svg.appendChild(leftTracksG);
        svg.appendChild(leftStopsG);

        // Render each column
        colLayouts.forEach(({ col, meas, placed, rowGap }, colIdx) => {
            if (!placed.length) return;
            const trackBaseX = col.x + endOuterR + 4 * sLeft;
            const textStartX = trackBaseX + (nTracks - 1) * meas.trackPitch + endOuterR + 18 * sLeft;
            const landmarkX = col.x + col.w - meas.landmarkW;

            // 1. Alternating fare-section tinted background rectangles
            let secStartIdx = 0;
            while (secStartIdx < placed.length) {
                const secNum = rowFareSection[placed[secStartIdx].r];
                let secEndIdx = secStartIdx;
                while (secEndIdx + 1 < placed.length && rowFareSection[placed[secEndIdx + 1].r] === secNum) {
                    secEndIdx++;
                }
                const bgFill = secNum % 2 === 1 ? palette.sectionOdd : palette.sectionEven;
                if (bgFill !== '#ffffff') {
                    const y0 = placed[secStartIdx].topY - 8 * sLeft;
                    const y1 = placed[secEndIdx].botY + (secEndIdx < placed.length - 1 ? rowGap * 0.48 : 10 * sLeft);
                    leftBgG.appendChild(
                        el('rect', {
                            x: col.x - 10 * sLeft,
                            y: y0,
                            width: col.w + 20 * sLeft,
                            height: Math.max(20, y1 - y0),
                            rx: 8 * sLeft,
                            fill: bgFill,
                        })
                    );
                }
                secStartIdx = secEndIdx + 1;
            }

            // 2. Vertical parallel track lines (①..⑤) & top variant badges & terminus arrows
            const colFirstRow = placed[0].r;
            const colLastRow = placed[placed.length - 1].r;
            const placedByRow = new Map(placed.map(p => [p.r, p]));

            variants.forEach((v, vIdx) => {
                if (v.lastRow < colFirstRow || v.firstRow > colLastRow) return;
                const tx = trackBaseX + vIdx * meas.trackPitch;
                const startRowInCol = Math.max(v.firstRow, colFirstRow);
                const endRowInCol = Math.min(v.lastRow, colLastRow);
                const pStart = placedByRow.get(startRowInCol);
                const pEnd = placedByRow.get(endRowInCol);
                if (!pStart || !pEnd) return;

                const lineY1 = v.firstRow < colFirstRow ? pStart.topY - 12 * sLeft : pStart.stopAnchorY;
                const continuesNextCol = useTwoCols && col.isFirst && v.lastRow > colLastRow;
                const isTrackTerminusHere = v.lastRow === endRowInCol;
                const lineY2 = continuesNextCol
                    ? pEnd.botY + 34 * sLeft
                    : isTrackTerminusHere
                      ? pEnd.stopAnchorY - endOuterR - 2 * sLeft
                      : pEnd.stopAnchorY;

                if (lineY2 > lineY1) {
                    leftTracksG.appendChild(
                        el('line', {
                            x1: tx,
                            y1: lineY1,
                            x2: tx,
                            y2: lineY2,
                            stroke: palette.line,
                            'stroke-width': lineW,
                            'stroke-linecap': 'round',
                        })
                    );
                }

                // Variant circled header badge ①..⑤ directly above first served stop when >= 2 variants
                if (nTracks >= 2 && v.firstRow >= colFirstRow && v.firstRow <= colLastRow) {
                    const br = Math.min(16 * sLeft, meas.trackPitch * 0.42);
                    leftTracksG.appendChild(
                        createVariantCircleBadge(tx, pStart.stopAnchorY - endOuterR - br - 8 * sLeft, br, v.id, palette.primary, palette.primaryText)
                    );
                }

                // Downward arrowhead at terminus circle or column-1 continuation
                if (continuesNextCol) {
                    leftTracksG.appendChild(createDownTriangleArrow(tx, lineY2 + 12 * sLeft, 20 * sLeft, palette.line));
                } else if (isTrackTerminusHere && pEnd.r > v.firstRow) {
                    leftTracksG.appendChild(
                        createDownTriangleArrow(tx, pEnd.stopAnchorY - endOuterR - 1 * sLeft, 24 * sLeft, palette.line)
                    );
                }
            });

            // 3. Individual stop nodes, district bars, fare pills, direct-mins callouts, highway squares, MTR roundels & grey landmarks
            placed.forEach((p, idxInCol) => {
                const { r, id, b, isOriginPill, isTermPill, hasTopFare, hasMidFare, hasDistrict, hasDirectMins, zhLines, enLines, topY, stopTopY, stopAnchorY, botY } = p;
                const stnG = el('g', { class: 'vrmg-station', 'data-stn-id': id, style: 'cursor:pointer;' });
                stationsPos[id] = { x: trackBaseX, y: stopAnchorY, region: 'citybus' };

                let py = topY;

                // Top-of-route prominent fare pill
                if (hasTopFare) {
                    const fareStr = formatFare(b.fare);
                    const fSize = 62 * sLeft;
                    const pillH = 78 * sLeft;
                    const pillW = Math.max(190 * sLeft, approxWidth(fareStr, fSize, false) * 1.18 + 44 * sLeft);
                    const pillX = textStartX;
                    stnG.appendChild(
                        el('rect', {
                            x: pillX,
                            y: py,
                            width: Math.min(col.x + col.w - pillX, pillW),
                            height: pillH,
                            rx: 12 * sLeft,
                            fill: palette.primary,
                        })
                    );
                    stnG.appendChild(
                        textNode(fareStr, {
                            x: pillX + Math.min(col.x + col.w - pillX, pillW) / 2,
                            y: py + pillH / 2 + 2 * sLeft,
                            fill: palette.primaryText,
                            'font-size': fSize,
                            'text-anchor': 'middle',
                            class: 'cb-fare vrmg-fit-text',
                            'data-fit-maxw': Math.min(col.x + col.w - pillX, pillW) - 24 * sLeft,
                            'data-fit-x': pillX + Math.min(col.x + col.w - pillX, pillW) / 2,
                        })
                    );
                    py += 94 * sLeft;
                }

                // District section divider bar (EXACT same font size `fz` as bus stop names, Gill Sans for English, opaque light blue on blue routes!)
                if (hasDistrict) {
                    const dH = fz * 1.48;
                    const dW = Math.max(160 * sLeft, col.x + col.w - textStartX - (meas.landmarkW ? meas.landmarkW * 0.25 : 0));
                    stnG.appendChild(
                        el('rect', {
                            x: textStartX,
                            y: py + 4 * sLeft,
                            width: dW,
                            height: dH,
                            rx: Math.max(3, 5 * sLeft),
                            fill: palette.districtBg,
                        })
                    );
                    stnG.appendChild(
                        bilingualTextNode(b.districtZh, '  ', b.districtEn, {
                            x: textStartX + dW / 2,
                            y: py + 4 * sLeft + dH / 2,
                            fill: palette.districtFg,
                            'font-size': fz,
                            'text-anchor': 'middle',
                            class: 'vrmg-fit-text',
                            'data-fit-maxw': dW - 18 * sLeft,
                            'data-fit-x': textStartX + dW / 2,
                        })
                    );
                    py += dH + 12 * sLeft;
                }

                // Mid-route section fare pill + accent horizontal rule (e.g. $13.10 / $11.50 / $5.60)
                if (hasMidFare) {
                    const fareStr = formatFare(b.fare);
                    const fSize = 54 * sLeft;
                    const pillH = 66 * sLeft;
                    const pillW = Math.max(168 * sLeft, approxWidth(fareStr, fSize, false) * 1.16 + 38 * sLeft);
                    const effW = Math.min(col.x + col.w - textStartX, pillW);
                    stnG.appendChild(
                        el('rect', {
                            x: textStartX,
                            y: py + 4 * sLeft,
                            width: effW,
                            height: pillH,
                            rx: 10 * sLeft,
                            fill: palette.primary,
                        })
                    );
                    stnG.appendChild(
                        textNode(fareStr, {
                            x: textStartX + effW / 2,
                            y: py + 4 * sLeft + pillH / 2 + 2 * sLeft,
                            fill: palette.primaryText,
                            'font-size': fSize,
                            'text-anchor': 'middle',
                            class: 'cb-fare vrmg-fit-text',
                            'data-fit-maxw': effW - 20 * sLeft,
                            'data-fit-x': textStartX + effW / 2,
                        })
                    );
                    stnG.appendChild(
                        el('line', {
                            x1: textStartX,
                            y1: py + pillH + 10 * sLeft,
                            x2: col.x + col.w - 4 * sLeft,
                            y2: py + pillH + 10 * sLeft,
                            stroke: palette.line,
                            'stroke-width': 2.2 * sLeft,
                            opacity: 0.75,
                        })
                    );
                    py += 82 * sLeft;
                }

                // Optional express travel-time callout right above this stop: [clock] 約 XX 分鐘 直達 / approx XX mins direct to (bold + simulated italic!)
                if (hasDirectMins) {
                    const minsStr = String(b.directMins).trim();
                    const dirH = Math.max(76 * sLeft, fz * 2.55);
                    const dirInk = tone === 'blue' ? '#1e2b5c' : '#181818';
                    const zhSz = fz * 1.12;
                    const enSz = fz * 0.88;
                    const numSz = fz * 1.92;
                    const dirMidY = py + dirH * 0.46;
                    const clockR = zhSz * 0.62;
                    const baseDirX = textStartX;
                    const dirMaxW = Math.max(160 * sLeft, col.x + col.w - textStartX - 10 * sLeft);

                    const dirWrapG = el('g', {
                        class: 'cb-direct-callout',
                        'data-cb-fit-group-maxw': dirMaxW.toFixed(2),
                        'data-cb-fit-group-x': baseDirX.toFixed(2),
                    });

                    // Clock icon with bold V-shaped hands + tiny arrows matching Citybus express poster
                    const cCx = baseDirX + clockR + 2 * sLeft;
                    const cCy = dirMidY - zhSz * 0.14;
                    const clockG = el('g', { fill: 'none', stroke: dirInk, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
                        el('circle', { cx: cCx, cy: cCy, r: clockR, 'stroke-width': Math.max(1.8, 3.0 * sLeft) }),
                        // V-hands (~10:10) with small arrowheads
                        el('path', {
                            'stroke-width': Math.max(2.0, 3.6 * sLeft),
                            d: `M ${cCx - clockR * 0.46},${cCy - clockR * 0.36} L ${cCx},${cCy + clockR * 0.14} L ${cCx + clockR * 0.5},${cCy - clockR * 0.32}`,
                        }),
                        el('path', {
                            'stroke-width': Math.max(1.6, 2.4 * sLeft),
                            d: `M ${cCx + clockR * 0.28},${cCy - clockR * 0.38} L ${cCx + clockR * 0.52},${cCy - clockR * 0.34} L ${cCx + clockR * 0.48},${cCy - clockR * 0.08}`,
                        }),
                    ]);
                    dirWrapG.appendChild(clockG);

                    // Simulated italic skewX(-11) across the entire "約 XX 分鐘 直達 / approx mins direct to" block
                    const textOriginX = cCx + clockR + 12 * sLeft;
                    const skewDirG = el('g', {
                        transform: `translate(${textOriginX.toFixed(2)},${dirMidY.toFixed(2)})skewX(-11)`,
                    });

                    // Left stacked: 約 / approx
                    const approxW = Math.max(approxWidth('約', zhSz, true), approxWidth('approx', enSz, false) * 1.15);
                    skewDirG.appendChild(
                        textNode('約', {
                            x: approxW * 0.5,
                            y: -zhSz * 0.28,
                            fill: dirInk,
                            stroke: dirInk,
                            'stroke-width': (zhSz * 0.028).toFixed(2),
                            'paint-order': 'stroke fill',
                            'font-size': zhSz,
                            'text-anchor': 'middle',
                            class: 'cb-zh-bold',
                        })
                    );
                    skewDirG.appendChild(
                        textNode('approx', {
                            x: approxW * 0.5,
                            y: zhSz * 0.58,
                            fill: dirInk,
                            'font-size': enSz,
                            'text-anchor': 'middle',
                            class: 'cb-en-bold',
                        })
                    );

                    // Prominent Gill Sans Bold minutes number (e.g. 18)
                    const numX = approxW + 8 * sLeft;
                    const numEstW = Math.max(numSz * 0.62, approxWidth(minsStr, numSz, false) * 1.04);
                    skewDirG.appendChild(
                        textNode(minsStr, {
                            x: numX,
                            y: zhSz * 0.08,
                            fill: dirInk,
                            'font-size': numSz,
                            'text-anchor': 'start',
                            class: 'cb-en-bold',
                        })
                    );

                    // Right stacked: 分鐘  直達 / mins  direct to
                    const rightX0 = numX + numEstW + 10 * sLeft;
                    skewDirG.appendChild(
                        textNode('分鐘  直達', {
                            x: rightX0,
                            y: -zhSz * 0.28,
                            fill: dirInk,
                            stroke: dirInk,
                            'stroke-width': (zhSz * 0.028).toFixed(2),
                            'paint-order': 'stroke fill',
                            'font-size': zhSz,
                            'text-anchor': 'start',
                            class: 'cb-zh-bold',
                        })
                    );
                    skewDirG.appendChild(
                        textNode('mins  direct to', {
                            x: rightX0,
                            y: zhSz * 0.58,
                            fill: dirInk,
                            'font-size': enSz,
                            'text-anchor': 'start',
                            class: 'cb-en-bold',
                        })
                    );

                    dirWrapG.appendChild(skewDirG);
                    stnG.appendChild(dirWrapG);
                    py += dirH;
                }

                // Draw circle or highway square on every variant track that serves this stop
                variants.forEach((v, vIdx) => {
                    if (!v.servedSet.has(id)) return;
                    const tx = trackBaseX + vIdx * meas.trackPitch;
                    if (b.isHighway) {
                        stnG.appendChild(createHighwayBadge(tx, stopAnchorY, hwSize, palette));
                    } else {
                        const isEndpointOnTrack = r === v.firstRow || r === v.lastRow;
                        stnG.appendChild(
                            el('circle', {
                                cx: tx,
                                cy: stopAnchorY,
                                r: isEndpointOnTrack ? endR : circleR,
                                fill: '#ffffff',
                                stroke: palette.line,
                                'stroke-width': isEndpointOnTrack ? endStroke : circleStroke,
                                class: isEndpointOnTrack ? 'cb-stop-circle cb-stop-circle-endpoint' : 'cb-stop-circle',
                            })
                        );
                    }
                });

                // Origin / Terminus solid rounded pill behind stop name
                const textInk = isOriginPill || isTermPill ? palette.primaryText : '#111111';
                const hasLandmark = Boolean(b.landmarkZh || b.landmarkEn);
                const maxNameW = hasLandmark ? landmarkX - textStartX - 16 * sLeft : col.x + col.w - textStartX - 8 * sLeft;
                const pillPadX = isOriginPill || isTermPill ? 16 * sLeft : 0;

                if (isOriginPill || isTermPill) {
                    const pillW = Math.max(
                        180 * sLeft,
                        Math.min(
                            maxNameW,
                            Math.max(
                                ...zhLines.map(l => approxWidth(l, fz, true)),
                                ...enLines.map(l => approxWidth(l, fz, false))
                            ) +
                                (b.mtrIcon || b.railOperator ? fz * 1.3 : 0) +
                                pillPadX * 2 +
                                18 * sLeft
                        )
                    );
                    const pillRx = Math.max(3, 5.5 * sLeft);
                    stnG.appendChild(
                        el('rect', {
                            x: textStartX,
                            y: stopTopY + 2 * sLeft,
                            width: pillW,
                            height: p.bodyH - p.noteH - p.icH - 4 * sLeft,
                            rx: pillRx,
                            ry: pillRx,
                            fill: palette.primary,
                        })
                    );
                }

                // Stop name lines (Chinese & English SAME font size `fz`!)
                const nameX = textStartX + pillPadX;
                const iconR = fz * 0.5;
                const iconGap = Math.max(8, 15 * sLeft);
                const mtrRatio = !b.railOperator || b.railOperator === 'mtr' ? MTR_ROUNDEL_RATIO : 1;
                const mtrReserve = b.mtrIcon || b.railOperator ? iconR * 2 * mtrRatio + iconGap + 8 * sLeft : 0;
                const nameFitW = Math.max(80 * sLeft, maxNameW - pillPadX * 2 - mtrReserve);
                const totalTextLines = zhLines.length + enLines.length;
                const textBlockH = zhLines.length * (fz * 1.2) + enLines.length * (fz * 1.18);
                let ty = isOriginPill || isTermPill
                    ? stopTopY + (p.bodyH - p.noteH - p.icH - textBlockH) / 2 + fz * 0.56
                    : stopTopY + fz * 0.62;

                let lastLineY = ty;
                let lastLineEndX = nameX;
                const hasRailIcon = Boolean(b.mtrIcon || b.railOperator);
                const iconTargetIdx = enLines.length > 0 ? enLines.length - 1 : -1;
                const iconAnchorId = hasRailIcon ? `cb-txt-${colIdx}-${idxInCol}` : '';

                zhLines.forEach((ln, zIdx) => {
                    const isIconTarget = hasRailIcon && iconTargetIdx < 0 && zIdx === zhLines.length - 1;
                    stnG.appendChild(
                        textNode(ln, {
                            ...(isIconTarget ? { id: iconAnchorId } : {}),
                            x: nameX,
                            y: ty,
                            fill: textInk,
                            'font-size': fz,
                            'text-anchor': 'start',
                            class: 'cb-zh vrmg-fit-text',
                            'data-fit-maxw': nameFitW,
                            'data-fit-x': nameX,
                        })
                    );
                    lastLineY = ty;
                    lastLineEndX = nameX + Math.min(nameFitW, approxWidth(ln, fz, true));
                    ty += fz * 1.2;
                });
                enLines.forEach((ln, idx) => {
                    const isIconTarget = hasRailIcon && idx === iconTargetIdx;
                    stnG.appendChild(
                        textNode(ln, {
                            ...(isIconTarget ? { id: iconAnchorId } : {}),
                            x: nameX,
                            y: ty,
                            fill: textInk,
                            'font-size': fz,
                            'text-anchor': 'start',
                            class: 'cb-en vrmg-fit-text',
                            'data-fit-maxw': nameFitW,
                            'data-fit-x': nameX,
                        })
                    );
                    if (isIconTarget) {
                        lastLineY = ty;
                        lastLineEndX = nameX + Math.min(nameFitW, approxWidth(ln, fz, false));
                    }
                    ty += fz * 1.18;
                });

                // Optional inline Hong Kong MTR roundel (or rail operator icon) snapped via live getBBox() right beside stop text
                if (hasRailIcon) {
                    const iconHalfW = iconR * mtrRatio;
                    const maxIconRight = (hasLandmark ? landmarkX - 8 * sLeft : col.x + col.w - 6 * sLeft);
                    const iconCx = Math.min(maxIconRight - iconHalfW, lastLineEndX + iconHalfW + iconGap);
                    const snapAttrs = {
                        'data-cb-follow-id': iconAnchorId,
                        'data-cb-icon-r': iconR.toFixed(2),
                        'data-cb-icon-hw': iconHalfW.toFixed(2),
                        'data-cb-icon-gap': iconGap.toFixed(2),
                        'data-cb-icon-maxr': maxIconRight.toFixed(2),
                        'data-cb-icon-cy': lastLineY.toFixed(2),
                    };
                    if (!b.railOperator || b.railOperator === 'mtr') {
                        stnG.appendChild(createMtrRoundel(iconCx, lastLineY, iconR, snapAttrs));
                    } else {
                        const rawSvg = global.VRMG_PRESETS?.DEFAULT_ICON_SVGS?.[b.railOperator];
                        if (rawSvg) {
                            const href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(rawSvg.replaceAll('CURRENT_INK', '#141414'));
                            stnG.appendChild(
                                el('image', {
                                    href,
                                    x: iconCx - iconR,
                                    y: lastLineY - iconR,
                                    width: iconR * 2,
                                    height: iconR * 2,
                                    class: 'cb-rail-icon',
                                    ...snapAttrs,
                                })
                            );
                        }
                    }
                }

                // Optional stop footnote (e.g. *特別班次以此為終點站)
                if (b.noteZh || b.noteEn) {
                    let ny = ty + 4 * sLeft;
                    if (b.noteZh) {
                        stnG.appendChild(
                            textNode(b.noteZh, {
                                x: nameX,
                                y: ny,
                                fill: '#333333',
                                'font-size': fz * 0.62,
                                class: 'cb-zh vrmg-fit-text',
                                'data-fit-maxw': maxNameW,
                                'data-fit-x': nameX,
                            })
                        );
                        ny += fz * 0.72;
                    }
                    if (b.noteEn) {
                        stnG.appendChild(
                            textNode(b.noteEn, {
                                x: nameX,
                                y: ny,
                                fill: '#444444',
                                'font-size': fz * 0.58,
                                class: 'cb-en vrmg-fit-text',
                                'data-fit-maxw': maxNameW,
                                'data-fit-x': nameX,
                            })
                        );
                    }
                }

                // Optional B14-style Bus-to-Bus Interchange sub-block under this stop
                if (p.interchanges && p.interchanges.length > 0) {
                    const icG = el('g', { class: 'cb-stop-interchange' });
                    const icRowH = Math.max(40 * sLeft, fz * 1.48);
                    const icGap = 8 * sLeft;
                    const badgeH = icRowH * 0.92;
                    const badgeGap = 6 * sLeft;
                    const badgeBaseW = Math.max(46 * sLeft, fz * 1.78);
                    const icTopY = botY - p.icH + 14 * sLeft;

                    // Left "轉乘 / Interchange" pill + grey connector + arrow + hollow circle
                    const pillX = textStartX + 4 * sLeft;
                    const pillW = Math.max(82 * sLeft, fz * 2.55);
                    const pillH = Math.max(38 * sLeft, fz * 1.38);
                    const firstRowCy = icTopY + icRowH / 2;

                    // Vertical drop stub from stop name cleanly into 轉乘 pill
                    icG.appendChild(
                        el('line', {
                            x1: pillX + pillW / 2,
                            y1: Math.min(icTopY - 12 * sLeft, ty - fz * 0.28),
                            x2: pillX + pillW / 2,
                            y2: firstRowCy - pillH / 2,
                            stroke: '#707070',
                            'stroke-width': Math.max(4, 11 * sLeft),
                        })
                    );
                    icG.appendChild(
                        el('rect', {
                            x: pillX,
                            y: firstRowCy - pillH / 2,
                            width: pillW,
                            height: pillH,
                            rx: pillH * 0.36,
                            fill: '#ffffff',
                            stroke: '#7a7a7a',
                            'stroke-width': Math.max(1.4, 2.2 * sLeft),
                        })
                    );
                    icG.appendChild(
                        textNode('轉乘', {
                            x: pillX + pillW / 2,
                            y: firstRowCy - pillH * 0.19,
                            fill: '#555555',
                            'font-size': fz * 0.56,
                            'text-anchor': 'middle',
                            class: 'cb-zh',
                        })
                    );
                    icG.appendChild(
                        textNode('Interchange', {
                            x: pillX + pillW / 2,
                            y: firstRowCy + pillH * 0.21,
                            fill: '#666666',
                            'font-size': fz * 0.42,
                            'text-anchor': 'middle',
                            class: 'cb-en',
                        })
                    );

                    // Bold grey right arrow
                    const arrX0 = pillX + pillW + 2 * sLeft;
                    const arrShaftLen = 20 * sLeft;
                    const arrHeadLen = 18 * sLeft;
                    const arrHalfH = 7 * sLeft;
                    const arrHeadHalfH = 16 * sLeft;
                    icG.appendChild(
                        el('polygon', {
                            fill: '#707070',
                            points: [
                                `${arrX0},${firstRowCy - arrHalfH}`,
                                `${arrX0 + arrShaftLen},${firstRowCy - arrHalfH}`,
                                `${arrX0 + arrShaftLen},${firstRowCy - arrHeadHalfH}`,
                                `${arrX0 + arrShaftLen + arrHeadLen},${firstRowCy}`,
                                `${arrX0 + arrShaftLen},${firstRowCy + arrHeadHalfH}`,
                                `${arrX0 + arrShaftLen},${firstRowCy + arrHalfH}`,
                                `${arrX0},${firstRowCy + arrHalfH}`,
                            ].join(' '),
                        })
                    );

                    // Hollow interchange circle + vertical stem if multiple destination rows
                    const icCircR = Math.max(9 * sLeft, fz * 0.38);
                    const icCircX = arrX0 + arrShaftLen + arrHeadLen + icCircR + 8 * sLeft;
                    const routeStartX = icCircX + icCircR + 14 * sLeft;
                    const icRightBound = col.x + col.w - 4 * sLeft;

                    const rowCenters = [];
                    let curIcY = icTopY;

                    p.interchanges.forEach(ic => {
                        const rts = ic.routes || [];
                        const destZhW = approxWidth(ic.destZh, fz * 0.66, true);
                        const destEnW = approxWidth(ic.destEn, fz * 0.56, false);
                        const destW = (ic.destZh || ic.destEn) ? Math.min(138 * sLeft, Math.max(destZhW, destEnW) + 14 * sLeft) : 0;
                        const availBadgeAreaW = Math.max(badgeBaseW, icRightBound - routeStartX - destW - 6 * sLeft);
                        const perLine = Math.max(1, Math.floor((availBadgeAreaW + badgeGap) / (badgeBaseW + badgeGap)));
                        const subRows = Math.max(1, Math.ceil(Math.max(1, rts.length) / perLine));
                        const groupStartCy = curIcY + icRowH / 2;
                        rowCenters.push(groupStartCy);

                        let maxRowRightX = routeStartX;
                        for (let sr = 0; sr < subRows; sr++) {
                            const slice = rts.slice(sr * perLine, (sr + 1) * perLine);
                            let bx = routeStartX;
                            const by = curIcY + (icRowH - badgeH) / 2;
                            slice.forEach(rt => {
                                const bw = Math.max(badgeBaseW, approxWidth(rt.num, badgeH * 0.72, false) + 16 * sLeft);
                                const brx = Math.max(2.5, 4.2 * sLeft);
                                const bInset = Math.max(1.8, 2.4 * sLeft);
                                icG.appendChild(
                                    el('rect', {
                                        x: bx,
                                        y: by,
                                        width: bw,
                                        height: badgeH,
                                        rx: brx,
                                        ry: brx,
                                        fill: rt.bg || '#ffdf1c',
                                    })
                                );
                                // Crisp 1-2px inner white outline near edge (identical to top-right route badge!)
                                icG.appendChild(
                                    el('rect', {
                                        x: bx + bInset,
                                        y: by + bInset,
                                        width: bw - bInset * 2,
                                        height: badgeH - bInset * 2,
                                        rx: Math.max(1.5, brx - 1),
                                        ry: Math.max(1.5, brx - 1),
                                        fill: 'none',
                                        stroke: '#ffffff',
                                        'stroke-width': Math.max(1.1, 1.5 * sLeft),
                                        opacity: 0.92,
                                    })
                                );
                                icG.appendChild(
                                    textNode(rt.num, {
                                        x: bx + bw / 2,
                                        y: by + badgeH / 2 + 1 * sLeft,
                                        fill: rt.fg || '#111111',
                                        'font-size': badgeH * 0.72,
                                        'text-anchor': 'middle',
                                        class: 'cb-route-num vrmg-fit-text',
                                        'data-fit-maxw': bw - 10 * sLeft,
                                        'data-fit-x': bx + bw / 2,
                                    })
                                );
                                bx += bw + badgeGap;
                                maxRowRightX = Math.max(maxRowRightX, bx);
                            });
                            curIcY += icRowH + icGap;
                        }

                        // Destination label beside the badges
                        if (ic.destZh || ic.destEn) {
                            const dx = Math.min(icRightBound - destW + 6 * sLeft, maxRowRightX + 4 * sLeft);
                            const dMaxW = Math.max(48 * sLeft, icRightBound - dx);
                            const midGroupY = groupStartCy + ((subRows - 1) * (icRowH + icGap)) / 2;
                            if (ic.destZh && ic.destEn) {
                                icG.appendChild(
                                    textNode(ic.destZh, {
                                        x: dx,
                                        y: midGroupY - fz * 0.3,
                                        fill: '#222222',
                                        'font-size': fz * 0.64,
                                        class: 'cb-zh vrmg-fit-text',
                                        'data-fit-maxw': dMaxW,
                                        'data-fit-x': dx,
                                    })
                                );
                                icG.appendChild(
                                    textNode(ic.destEn, {
                                        x: dx,
                                        y: midGroupY + fz * 0.34,
                                        fill: '#333333',
                                        'font-size': fz * 0.54,
                                        class: 'cb-en vrmg-fit-text',
                                        'data-fit-maxw': dMaxW,
                                        'data-fit-x': dx,
                                    })
                                );
                            } else {
                                icG.appendChild(
                                    textNode(ic.destZh || ic.destEn, {
                                        x: dx,
                                        y: midGroupY,
                                        fill: '#222222',
                                        'font-size': fz * 0.62,
                                        class: (ic.destZh ? 'cb-zh' : 'cb-en') + ' vrmg-fit-text',
                                        'data-fit-maxw': dMaxW,
                                        'data-fit-x': dx,
                                    })
                                );
                            }
                        }
                    });

                    // Connect vertical line between row circles if >= 2 destination groups
                    if (rowCenters.length >= 2) {
                        icG.appendChild(
                            el('line', {
                                x1: icCircX,
                                y1: rowCenters[0],
                                x2: icCircX,
                                y2: rowCenters[rowCenters.length - 1],
                                stroke: '#707070',
                                'stroke-width': Math.max(2.5, 4 * sLeft),
                            })
                        );
                    }
                    rowCenters.forEach(cy => {
                        icG.appendChild(
                            el('circle', {
                                cx: icCircX,
                                cy,
                                r: icCircR,
                                fill: '#ffffff',
                                stroke: '#666666',
                                'stroke-width': Math.max(2.4, 3.8 * sLeft),
                            })
                        );
                    });
                    stnG.appendChild(icG);
                }

                // Right-side grey landmark / nearby building block (附站名)
                if (hasLandmark && meas.landmarkW > 0) {
                    const lmFz = Math.max(13 * sp, fz * 0.68);
                    const lmZhLines = b.landmarkZh ? wrapText(b.landmarkZh, lmFz, meas.landmarkW - 14 * sLeft, true, 2) : [];
                    const lmEnLines = b.landmarkEn ? wrapText(b.landmarkEn, lmFz * 0.94, meas.landmarkW - 14 * sLeft, false, 2) : [];
                    const lmTextH = lmZhLines.length * (lmFz * 1.18) + lmEnLines.length * (lmFz * 1.12);
                    const lmH = Math.max(fz * 1.65, lmTextH + 14 * sLeft);
                    const lmY = Math.max(stopTopY, stopAnchorY - lmH / 2);
                    stnG.appendChild(
                        el('rect', {
                            x: landmarkX,
                            y: lmY,
                            width: meas.landmarkW,
                            height: lmH,
                            rx: 3 * sLeft,
                            fill: palette.landmarkBg,
                        })
                    );
                    const lmCx = landmarkX + meas.landmarkW / 2;
                    let lmy = lmY + (lmH - lmTextH) / 2 + lmFz * 0.54;
                    lmZhLines.forEach(ln => {
                        stnG.appendChild(
                            textNode(ln, {
                                x: lmCx,
                                y: lmy,
                                fill: '#1a1a1a',
                                'font-size': lmFz,
                                'text-anchor': 'middle',
                                class: 'cb-zh vrmg-fit-text',
                                'data-fit-maxw': meas.landmarkW - 12 * sLeft,
                                'data-fit-x': lmCx,
                            })
                        );
                        lmy += lmFz * 1.18;
                    });
                    lmEnLines.forEach(ln => {
                        stnG.appendChild(
                            textNode(ln, {
                                x: lmCx,
                                y: lmy,
                                fill: '#222222',
                                'font-size': lmFz * 0.94,
                                'text-anchor': 'middle',
                                class: 'cb-en vrmg-fit-text',
                                'data-fit-maxw': meas.landmarkW - 12 * sLeft,
                                'data-fit-x': lmCx,
                            })
                        );
                        lmy += lmFz * 1.12;
                    });
                }

                leftStopsG.appendChild(stnG);
            });
        });

        if (options.fitImmediately && document.body && global.VRMG_RENDERER?.applyExactTextFits) {
            svg.style.position = 'fixed';
            svg.style.left = '-99999px';
            svg.style.top = '-99999px';
            document.body.appendChild(svg);
            global.VRMG_RENDERER.applyExactTextFits(svg);
            document.body.removeChild(svg);
        }

        return {
            svg,
            layout: {
                mode: useTwoCols ? 'citybus-2col' : 'citybus-1col',
                scale: sLeft,
                gap: Math.round(colLayouts[0]?.rowGap || 0),
                stations: stationsPos,
                orderedIds: unifiedIds,
                variants,
            },
        };
    }

    function applyCitybusExactFits(svg) {
        if (!svg || svg.getAttribute('data-style-system') !== 'citybus') return;
        svg.querySelectorAll('.cb-via-center-group').forEach(gEl => {
            try {
                gEl.removeAttribute('transform');
                const targetCx = Number(gEl.getAttribute('data-cb-center-cx') || 0);
                const minX = Number(gEl.getAttribute('data-cb-center-minx') || 0);
                const maxX = Number(gEl.getAttribute('data-cb-center-maxx') || 9999);
                const maxW = Math.max(40, maxX - minX);
                const bb = gEl.getBBox();
                if (bb.width > 0) {
                    // Uniform horizontal scale across the entire via group (every line keeps exact same glyph width!)
                    const sx = bb.width > maxW ? maxW / bb.width : 1;
                    const scaledW = bb.width * sx;
                    const desiredLeft = Math.max(minX, Math.min(maxX - scaledW, targetCx - scaledW / 2));
                    if (sx < 0.999) {
                        gEl.setAttribute(
                            'transform',
                            `translate(${desiredLeft.toFixed(2)},0)scale(${sx.toFixed(4)},1)translate(${(-bb.x).toFixed(2)},0)`
                        );
                    } else {
                        const dx = desiredLeft - bb.x;
                        if (Math.abs(dx) > 0.5) {
                            gEl.setAttribute('transform', `translate(${dx.toFixed(2)},0)`);
                        }
                    }
                }
            } catch (_) {}
        });
        svg.querySelectorAll('[data-cb-fit-group-maxw]').forEach(gEl => {
            try {
                gEl.removeAttribute('transform');
                const maxW = Number(gEl.getAttribute('data-cb-fit-group-maxw') || 0);
                const anchorX = Number(gEl.getAttribute('data-cb-fit-group-x') || 0);
                const bb = gEl.getBBox();
                if (maxW > 0 && bb.width > maxW) {
                    const sx = maxW / bb.width;
                    gEl.setAttribute('transform', `translate(${anchorX.toFixed(2)},0)scale(${sx.toFixed(4)},1)translate(${(-anchorX).toFixed(2)},0)`);
                }
            } catch (_) {}
        });
        svg.querySelectorAll('[data-cb-follow-id]').forEach(iconEl => {
            const targetId = iconEl.getAttribute('data-cb-follow-id');
            if (!targetId) return;
            const txtEl = svg.querySelector(`#${CSS.escape ? CSS.escape(targetId) : targetId}`);
            if (!txtEl) return;
            try {
                const r = Number(iconEl.getAttribute('data-cb-icon-r') || 14);
                const halfW = Number(iconEl.getAttribute('data-cb-icon-hw') || r);
                const gap = Number(iconEl.getAttribute('data-cb-icon-gap') || 8);
                const maxR = Number(iconEl.getAttribute('data-cb-icon-maxr') || 9999);
                const cy = Number(iconEl.getAttribute('data-cb-icon-cy') || 0);
                const anchorX = Number(txtEl.getAttribute('data-fit-x') || txtEl.getAttribute('x') || 0);
                const bb = txtEl.getBBox();
                let realEnd = bb.x + bb.width;
                // Account for horizontal scaleX applied by applyExactTextFits
                const tf = txtEl.getAttribute('transform') || '';
                const m = tf.match(/scale\(([0-9.]+)/);
                if (m) {
                    const sx = Number(m[1]);
                    if (sx > 0 && sx < 1) {
                        realEnd = anchorX + (bb.x + bb.width - anchorX) * sx;
                    }
                }
                const cx = Math.min(maxR - halfW, realEnd + gap + halfW);
                if (iconEl.tagName.toLowerCase() === 'g') {
                    const sc = r / 50;
                    iconEl.setAttribute('transform', `translate(${cx.toFixed(2)},${cy.toFixed(2)})scale(${sc.toFixed(4)})`);
                } else {
                    iconEl.setAttribute('x', (cx - halfW).toFixed(2));
                    iconEl.setAttribute('y', (cy - r).toFixed(2));
                }
            } catch (_) {}
        });
    }

    global.VRMG_CITYBUS = {
        A4_WIDTH,
        A4_HEIGHT,
        BADGE_PRESETS,
        TONE_PALETTES,
        resolveBadgeColors,
        getPrimaryBusStopIds,
        resolveBusTopology,
        cloneMainVariant,
        deleteBusVariant,
        skipStopInVariant,
        restoreStopInVariant,
        insertStopInVariant,
        applyCitybusExactFits,
        renderCitybusCanvas,
    };
})(window);
