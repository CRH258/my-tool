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

    /** Authentic Hong Kong MTR crimson roundel (#ac1f2d circle + exact official white MTR monogram). */
    function createMtrRoundel(cx, cy, r, extraAttrs = {}) {
        const sc = r / 50;
        return el('g', { transform: `translate(${cx},${cy})scale(${sc})`, class: 'cb-mtr-icon', ...extraAttrs }, [
            el('circle', { cx: 0, cy: 0, r: 50, fill: '#ac1f2d' }),
            // Authentic wide MTR monogram: ~60% diameter horizontal span (-30..+30) with wide U-arcs & vertical stem
            el('path', {
                fill: 'none',
                stroke: '#ffffff',
                'stroke-width': 10.6,
                'stroke-linecap': 'butt',
                d: 'M 0,-34.5 V 34.5 M -30,-30.5 A 30,20.5 0 0 0 30,-30.5 M -30,30.5 A 30,20.5 0 0 1 30,30.5',
            }),
        ]);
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
        const viaZhLines = viaZh ? wrapText(viaZh, viaZhFont, viaZhContentMaxW, true, 4) : [];
        const viaEnLines = viaEn ? wrapText(viaEn, viaEnFont, viaEnContentMaxW, false, 4, true) : [];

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

        // Pre-compute Footer height (pinned cleanly at bottom of Right Panel)
        const footerH = 148 * sp;
        const footerTopY = H - padY - footerH;

        // Pre-compute optional Octopus Section Fares block height
        const octFares = Array.isArray(bus.octopusFares) ? bus.octopusFares : [];
        const octBlockH = octFares.length
            ? 38 * sp + octFares.length * 60 * sp + 116 * sp
            : 0;

        const maxTtH = Math.max(220 * sp, footerTopY - ry - (octBlockH ? octBlockH + 22 * sp : 16 * sp));

        // 4. Timetable Block (auto-compact if many rows like 50M so it never clips footer!)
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
        const ts = estTtNaturalH > maxTtH ? Math.max(0.62, maxTtH / estTtNaturalH) : 1.0;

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

        // 6. Clean Footer (NO BBI, NO Citybus logo — custom wiki URL & hotline; Gill Sans Regular for all English!)
        let fy = footerTopY;
        rightG.appendChild(
            el('rect', { x: rightX, y: fy, width: rightW, height: 5 * sp, fill: palette.footerRule })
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
        fy += 36 * sp;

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

        // Bottom-right publication colophon (seamlessly integrating illustrator & date where Citybus places its code/publisher mark)
        const illStr = (param.meta?.illustrator || '').trim();
        const dateStr = (param.meta?.date || '').trim();
        const codeTag = `${(bus.routeNumber || 'BUS').trim()}_${tone === 'yellow' ? 'Y' : 'B'}${dateStr ? '_' + dateStr.replace(/[^0-9A-Za-z]/g, '') : ''}`;
        const colY = H - padY - 26 * sp;
        rightG.appendChild(
            textNode(dateStr ? `${codeTag}  ·  ${dateStr}` : codeTag, {
                x: rightX + rightW,
                y: colY,
                fill: '#666666',
                'font-size': 13 * sp,
                'text-anchor': 'end',
                class: 'cb-en',
            })
        );
        if (illStr) {
            rightG.appendChild(
                textNode(illStr, {
                    x: rightX + rightW,
                    y: colY + 18 * sp,
                    fill: '#777777',
                    'font-size': 13 * sp,
                    'text-anchor': 'end',
                    class: 'cb-zh vrmg-fit-text',
                    'data-fit-maxw': rightW * 0.65,
                    'data-fit-x': rightX + rightW,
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
            const trackPitch = (nTracks <= 2 ? 42 : nTracks === 3 ? 34 : 28) * sTest;
            const trackBlockW = (nTracks - 1) * trackPitch + 44 * sTest;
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
                if (isFirstRow && nTracks >= 2) preH += hasTopFare ? 16 * sTest : 46 * sTest;

                const zhStr = (st?.localisedName?.zh || id).replaceAll('\\', '');
                const enStr = (st?.localisedName?.en || '').replaceAll('\\', ' ');
                const mtrGapEst = Math.max(8, 15 * sTest);
                const mtrExtra = b.mtrIcon || b.railOperator ? fz * 1.0 + mtrGapEst + 8 * sTest : 0;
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
                const bodyH =
                    Math.max(isOriginPill || isTermPill ? fz * 2.55 : fz * 2.15, textH + (isOriginPill || isTermPill ? 24 * sTest : 6 * sTest)) +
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
        const lineW = Math.max(3.5, 9.2 * sLeft);
        const circleOuterR = 16.5 * sLeft;
        const circleStroke = Math.max(3.0, 5.8 * sLeft);
        const circleR = circleOuterR - circleStroke / 2;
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
            const trackBaseX = col.x + 24 * sLeft;
            const textStartX = trackBaseX + (nTracks - 1) * meas.trackPitch + 34 * sLeft;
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
                      ? pEnd.stopAnchorY - circleOuterR - 2 * sLeft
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
                        createVariantCircleBadge(tx, pStart.stopAnchorY - circleOuterR - br - 8 * sLeft, br, v.id, palette.primary, palette.primaryText)
                    );
                }

                // Downward arrowhead at terminus circle or column-1 continuation
                if (continuesNextCol) {
                    leftTracksG.appendChild(createDownTriangleArrow(tx, lineY2 + 12 * sLeft, 20 * sLeft, palette.line));
                } else if (isTrackTerminusHere && pEnd.r > v.firstRow) {
                    leftTracksG.appendChild(
                        createDownTriangleArrow(tx, pEnd.stopAnchorY - circleOuterR - 1 * sLeft, 20 * sLeft, palette.line)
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
                        stnG.appendChild(
                            el('circle', {
                                cx: tx,
                                cy: stopAnchorY,
                                r: circleR,
                                fill: '#ffffff',
                                stroke: palette.line,
                                'stroke-width': circleStroke,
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
                const mtrReserve = b.mtrIcon || b.railOperator ? iconR * 2 + iconGap + 8 * sLeft : 0;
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
                    const maxIconRight = (hasLandmark ? landmarkX - 8 * sLeft : col.x + col.w - 6 * sLeft);
                    const iconCx = Math.min(maxIconRight - iconR, lastLineEndX + iconR + iconGap);
                    const snapAttrs = {
                        'data-cb-follow-id': iconAnchorId,
                        'data-cb-icon-r': iconR.toFixed(2),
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
                const cx = Math.min(maxR - r, realEnd + gap + r);
                if (iconEl.tagName.toLowerCase() === 'g') {
                    const sc = r / 50;
                    iconEl.setAttribute('transform', `translate(${cx.toFixed(2)},${cy.toFixed(2)})scale(${sc.toFixed(4)})`);
                } else {
                    iconEl.setAttribute('x', (cx - r).toFixed(2));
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
