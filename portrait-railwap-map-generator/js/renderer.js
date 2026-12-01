/**
 * Pure SVG DOM Renderer for Vertical MTR-Style Route Maps.
 * Matches railmapgen/rmg's declarative SVG architecture with exact proportions from reference posters.
 */
(function (global) {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const XLINK_NS = 'http://www.w3.org/1999/xlink';

    const COLORS = {
        DARK: '#123254',
        GREY: '#a2aaad',
        WHITE: '#ffffff',
        HEADER: '#123254',
    };

    const KCR_COLORS = {
        TEXT_FUTURE: '#484b52',   // Rule 3: upcoming station dark grey
        TEXT_CURRENT: '#141619',  // crisp near-black current station label
        DARK: '#2c2e33',
        CURRENT_RING: '#f5ce00',  // Rule 4: bright yellow ring
        CURRENT_ARROW: '#1c2430', // modern chevron arrow inside current ring
        OSI_INK: '#484b52',
    };

    function parseHexRgb(hex) {
        const m = String(hex || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
        if (!m) return null;
        const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }

    /** Detect bright yellow backgrounds that require black icon foreground; all other colors keep white icons. */
    function isBrightYellow(hex) {
        const rgb = parseHexRgb(hex);
        if (!rgb) return false;
        const [r, g, b] = rgb;
        const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        return r >= 178 && g >= 178 && b <= 115 && luma >= 0.48;
    }

    function getContrastInk(bgHex) {
        return isBrightYellow(bgHex) ? '#000000' : '#ffffff';
    }

    /**
     * Build a 57:74 KCRC route badge SVG data URI in `bgColor`, using white (or black on yellow)
     * SP1900 EMU train silhouette without any KCR logo, or Light Rail / special facility silhouette.
     */
    function buildKcrBadgeDataUrl(facilityKey, bgColor, customIcons) {
        const keyLower = (facilityKey || '').replace(/\.(svg|png|jpe?g|webp)$/i, '').toLowerCase();
        if (customIcons && keyLower && customIcons[keyLower]) return customIcons[keyLower];
        if (customIcons && facilityKey && customIcons[facilityKey]) return customIcons[facilityKey];

        const bg = bgColor || '#378abc';
        const fg = getContrastInk(bg);

        if (keyLower === 'lightrail') {
            const svgStr = [
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 57 74">`,
                `<rect width="57" height="74" fill="${bg}"/>`,
                `<g stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">`,
                `<path d="M19,12.2 L21.4,9.6 H35.6 L38,12.2"/>`,
                `<path d="M23.5,9.8 L28.5,18.2 L33.5,9.8"/>`,
                `<path d="M28.5,14.5 V19.5"/>`,
                `</g>`,
                `<path fill="${fg}" d="M16.2,18.6 H40.8 C43.5,18.6 45.2,20.8 45.4,24 L46.2,57.5 C46.3,61.2 44.2,64.2 41,64.5 L39.8,64.5 H17.2 L16,64.5 C12.8,64.2 10.7,61.2 10.8,57.5 L11.6,24 C11.8,20.8 13.5,18.6 16.2,18.6 Z"/>`,
                `<rect x="21" y="21.4" width="15" height="2.4" rx="0.8" fill="${bg}"/>`,
                `<path fill="${bg}" d="M16.2,26.2 H40.8 C41.6,26.2 42.1,26.8 42.2,27.6 L43,43.8 C43.1,44.7 42.5,45.4 41.6,45.4 H15.4 C14.5,45.4 13.9,44.7 14,43.8 L14.8,27.6 C14.9,26.8 15.4,26.2 16.2,26.2 Z"/>`,
                `<rect x="16.2" y="51.2" width="5.6" height="4.2" rx="1" fill="${bg}"/>`,
                `<rect x="35.2" y="51.2" width="5.6" height="4.2" rx="1" fill="${bg}"/>`,
                `<path fill="${bg}" d="M16.5,64.6 L19.2,60.2 H37.8 L40.5,64.6 Z"/>`,
                `</svg>`,
            ].join('');
            return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        }

        const svgs = global.VRMG_PRESETS.DEFAULT_ICON_SVGS;
        if (keyLower && keyLower !== 'railway' && svgs[keyLower]) {
            let innerSvg = svgs[keyLower].replaceAll('CURRENT_INK', bg);
            if (fg === '#000000') {
                innerSvg = innerSvg.replace(/fill=["']#(?:fff|ffffff|FFF|FFFFFF)["']/g, 'fill="#000000"')
                                   .replace(/stroke=["']#(?:fff|ffffff|FFF|FFFFFF)["']/g, 'stroke="#000000"');
            }
            const vbMatch = innerSvg.match(/viewBox=["']([^"']+)["']/i);
            const vb = vbMatch ? vbMatch[1] : '0 0 64 64';
            const innerBody = innerSvg.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
            const svgStr = [
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 57 74">`,
                `<rect width="57" height="74" fill="${bg}"/>`,
                `<svg x="2" y="10.5" width="53" height="53" viewBox="${vb}">${innerBody}</svg>`,
                `</svg>`,
            ].join('');
            return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        }

        // Authentic KCR SP1900 EMU front silhouette (matching reference 57:74 card, without KCR logo)
        const svgStr = [
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 57 74">`,
            `<rect width="57" height="74" fill="${bg}"/>`,
            `<path fill="${fg}" d="M28.5,9.8 C35.6,9.8 43.2,12.2 46.8,14.8 C49.0,16.5 49.5,18.2 49.8,22.0 L51.3,36.0 C51.6,40.0 51.6,55.0 51.5,58.5 C51.4,62.5 50.6,64.8 49.6,64.9 H45.7 C45.2,64.9 44.5,63.0 43.3,61.9 C40.2,59.7 34.4,59.8 28.5,59.8 C22.6,59.8 16.8,59.7 13.7,61.9 C12.5,63.0 11.8,64.9 11.3,64.9 H7.4 C6.4,64.8 5.6,62.5 5.5,58.5 C5.4,55.0 5.4,40.0 5.7,36.0 L7.2,22.0 C7.5,18.2 8.0,16.5 10.2,14.8 C13.8,12.2 21.4,9.8 28.5,9.8 Z"/>`,
            `<path fill="${bg}" d="M28.5,10.8 C32.8,10.8 37.2,11.6 40.3,12.8 C40.5,15.6 41.8,19.4 43.3,22.4 C44.5,24.8 45.0,27.0 45.0,29.1 C45.0,33.4 43.0,37.8 39.2,40.9 C35.9,43.5 32.3,44.4 28.5,44.4 C24.7,44.4 21.1,43.5 17.8,40.9 C14.0,37.8 12.0,33.4 12.0,29.1 C12.0,27.0 12.5,24.8 13.7,22.4 C15.2,19.4 16.5,15.6 16.7,12.8 C19.8,11.6 24.2,10.8 28.5,10.8 Z"/>`,
            `<path fill="${fg}" d="M14.6,21.9 H42.4 C43.6,24.4 44.0,26.8 44.0,29.0 C44.0,31.3 43.5,33.7 42.3,35.9 H14.7 C13.5,33.7 13.0,31.3 13.0,29.0 C13.0,26.8 13.4,24.4 14.6,21.9 Z"/>`,
            `<path fill="${fg}" d="M16.5,39.1 Q20.4,39.7 23.4,42.3 C21.8,43.0 18.0,41.6 16.5,39.1 Z"/>`,
            `<path fill="${fg}" d="M40.5,39.1 Q36.6,39.7 33.6,42.3 C35.2,43.0 39.0,41.6 40.5,39.1 Z"/>`,
            `</svg>`,
        ].join('');
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    }

    /** Modern KCRC winged chevron arrow pointing RIGHT at 0 deg; rotate cleanly to angleDeg. */
    function createKcrChevronArrow(cx, cy, size, angleDeg, fill = '#1c2430') {
        const sc = size / 100;
        return el(
            'g',
            { transform: `translate(${cx},${cy})rotate(${angleDeg})scale(${sc})`, fill },
            [
                el('path', {
                    d: 'M -42,-8 H 10 L -16,-34 L -5,-45 L 40,0 L -5,45 L -16,34 L 10,8 H -42 Z',
                }),
            ]
        );
    }

    function el(tag, attrs = {}, children = []) {
        const node = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach(k => {
            if (attrs[k] === undefined || attrs[k] === null) return;
            if (k === 'xlink:href') {
                node.setAttributeNS(XLINK_NS, 'xlink:href', attrs[k]);
            } else {
                node.setAttribute(k, String(attrs[k]));
            }
        });
        children.forEach(c => {
            if (c) node.appendChild(c);
        });
        return node;
    }

    function textNode(txt, attrs = {}) {
        const node = el('text', attrs);
        node.textContent = txt;
        return node;
    }

    function createNRLogo(cx, cy, size, fill = '#ffffff') {
        const sc = size / 100;
        return el(
            'g',
            {
                transform: `translate(${cx - size / 2},${cy - size / 2})scale(${sc})`,
                fill,
            },
            [
                el('path', {
                    'fill-rule': 'evenodd',
                    d: 'M 5,7 H 19 L 44,32 V 7 H 93 V 21 L 63,51 L 95,83 L 85,93 L 58,66 V 93 H 44 V 52 L 19,27 V 93 H 5 Z M 58,21 H 73 L 58,36 Z',
                }),
            ]
        );
    }

    function resolveIconDataUrl(facilityKey, stateColor, customIcons) {
        if (!facilityKey) return null;
        if (customIcons && customIcons[facilityKey]) return customIcons[facilityKey];
        const keyLower = facilityKey.replace(/\.(svg|png|jpe?g|webp)$/i, '').toLowerCase();
        if (customIcons && customIcons[keyLower]) return customIcons[keyLower];
        const svgs = global.VRMG_PRESETS.DEFAULT_ICON_SVGS;
        if (svgs[keyLower]) {
            const svgStr = svgs[keyLower].replaceAll('CURRENT_INK', stateColor);
            return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        }
        return null;
    }

    function buildFontCss(param, embeddedFonts) {
        if (param.styleSystem === 'kcrc') {
            const bundled = global.VRMG_BUNDLED_FONTS || {};
            const zhChoice = `'MHeiHK', 'PingFang HK', 'Microsoft JhengHei', sans-serif`;
            const enChoice = `'Casey KCRC', 'Casey KCRC 九廣鐵路-港鐵', 'MHeiHK', 'Myriad Pro', sans-serif`;
            let embeddedRules = '';
            if (embeddedFonts?.zhDataUrl) {
                embeddedRules += `@font-face { font-family: 'MHeiHK'; font-weight: 500; src: url('${embeddedFonts.zhDataUrl}'); }\n`;
            } else {
                const mhMedSrc = bundled.mheihkMedium || global.VRMG_WEB_FONT_MANIFEST?.mheihkMedium?.path;
                const mhBoldSrc = bundled.mheihkBold || global.VRMG_WEB_FONT_MANIFEST?.mheihkBold?.path;
                if (mhMedSrc) {
                    embeddedRules += `@font-face { font-family: 'MHeiHK'; font-weight: 500; src: url('${mhMedSrc}'); }\n`;
                }
                if (mhBoldSrc) {
                    embeddedRules += `@font-face { font-family: 'MHeiHK'; font-weight: 700; src: url('${mhBoldSrc}'); }\n`;
                }
            }
            if (embeddedFonts?.enDataUrl) {
                embeddedRules += `@font-face { font-family: 'Casey KCRC'; font-weight: 400; src: url('${embeddedFonts.enDataUrl}'); }\n`;
            } else {
                const caseySrc = bundled.caseyKcrc || global.VRMG_WEB_FONT_MANIFEST?.caseyKcrc?.path;
                if (caseySrc) {
                    embeddedRules += `@font-face { font-family: 'Casey KCRC'; font-weight: 400; src: url('${caseySrc}'); }\n`;
                }
            }
            return `
                ${embeddedRules}
                .vrmg-zh { font-family: ${zhChoice}; font-weight: 500; dominant-baseline: central; }
                .vrmg-zh-bold { font-weight: 700; }
                .vrmg-en { font-family: ${enChoice}; dominant-baseline: central; }
            `;
        }

        const bundled = global.VRMG_BUNDLED_FONTS || {};
        const webManifest = global.VRMG_WEB_FONT_MANIFEST || {};
        const hasDfp = Boolean(bundled.dfplisong || webManifest.dfplisong);
        const useSourceHan = Boolean(bundled.sourceHanSerif || webManifest.sourceHanSerif) && !hasDfp;
        const zhFontChoice =
            param.zhFont === 'mtrsung'
                ? `'MTRSung', 'MTRSungBold', '地鐵宋體', serif`
                : useSourceHan
                  ? `'Source Han Serif TC', '思源宋體 Medium', '思源宋體', 'Noto Serif CJK TC', 'Noto Serif TC', serif`
                  : `'華康儷中宋(P)', '華康儷中宋 (P)', 'DFPLiSong-Md', 'DFLiSong Std', serif`;

        const enFontChoice = `'MTRSung', 'mtrsong', 'MTRSungBold', 'MyriadPro-Semibold', sans-serif`;

        let embeddedRules = '';
        if (embeddedFonts?.zhDataUrl) {
            const targetFamily = param.zhFont === 'mtrsung' ? 'MTRSung' : useSourceHan ? 'Source Han Serif TC' : '華康儷中宋(P)';
            const weightRule = useSourceHan && param.zhFont !== 'mtrsung' ? ' font-weight: 500;' : '';
            embeddedRules += `@font-face { font-family: '${targetFamily}';${weightRule} src: url('${embeddedFonts.zhDataUrl}'); }\n`;
        } else {
            const shSrc = bundled.sourceHanSerif || webManifest.sourceHanSerif?.path;
            const dfpSrc = bundled.dfplisong || webManifest.dfplisong?.path;
            const mtrSrc = bundled.mtrsung || webManifest.mtrsung?.path;
            if (param.zhFont === 'mtrsung' && mtrSrc) {
                embeddedRules += `@font-face { font-family: 'MTRSung'; src: url('${mtrSrc}'); }\n`;
            } else if (useSourceHan && shSrc) {
                embeddedRules += `@font-face { font-family: 'Source Han Serif TC'; font-weight: 500; src: url('${shSrc}'); }\n`;
            } else if (dfpSrc) {
                embeddedRules += `@font-face { font-family: '華康儷中宋(P)'; src: url('${dfpSrc}'); }\n`;
            }
        }
        if (embeddedFonts?.enDataUrl) {
            embeddedRules += `@font-face { font-family: 'MTRSung'; src: url('${embeddedFonts.enDataUrl}'); }\n`;
        } else {
            const mtrEnSrc = bundled.mtrsung || webManifest.mtrsung?.path;
            if (mtrEnSrc && !embeddedRules.includes("font-family: 'MTRSung'")) {
                embeddedRules += `@font-face { font-family: 'MTRSung'; src: url('${mtrEnSrc}'); }\n`;
            }
        }

        const zhWeight = useSourceHan && param.zhFont !== 'mtrsung' ? ' font-weight: 500;' : '';
        return `
            ${embeddedRules}
            .vrmg-zh { font-family: ${zhFontChoice};${zhWeight} dominant-baseline: central; }
            .vrmg-en { font-family: ${enFontChoice}; dominant-baseline: central; }
        `;
    }

    function approxTextWidth(str, fontSize) {
        if (!str) return 0;
        let w = 0;
        for (const ch of str) {
            w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? fontSize * 1.02 : fontSize * 0.56;
        }
        return w;
    }

    function measureInkMetrics(textEl, fontSize, fallbackRatio) {
        const text = textEl?.textContent || '';
        if (!text) return { inkHeight: 0, opticalDy: 0 };
        try {
            const canvas = measureInkMetrics._canvas || (measureInkMetrics._canvas = document.createElement('canvas'));
            const ctx = canvas.getContext('2d');
            if (ctx) {
                const cs = global.getComputedStyle ? global.getComputedStyle(textEl) : null;
                const family =
                    cs?.fontFamily || (textEl.classList.contains('vrmg-en') ? 'MTRSung, sans-serif' : 'MTRSung, serif');
                ctx.font = `${fontSize}px ${family}`;
                ctx.textBaseline = 'middle';
                const m = ctx.measureText(text);
                if (typeof m.actualBoundingBoxAscent === 'number' && typeof m.actualBoundingBoxDescent === 'number') {
                    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
                    if (inkH > 0) {
                        return {
                            inkHeight: inkH,
                            opticalDy: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
                        };
                    }
                }
            }
        } catch (_) {}
        return { inkHeight: fontSize * fallbackRatio, opticalDy: 0 };
    }

    function fitMtrHeaderBox(svg) {
        const wrap = svg.querySelector('#vrmg-header-title-wrap[data-mtr-box="1"]');
        if (!wrap) return;
        const rect = wrap.querySelector('#vrmg-header-title-rect');
        const zhEl = wrap.querySelector('[data-role="zh-title"]');
        const enEl = wrap.querySelector('[data-role="en-title"]');
        if (!rect || (!zhEl && !enEl)) return;

        if (zhEl) zhEl.removeAttribute('transform');
        if (enEl) enEl.removeAttribute('transform');

        const centerX = Number(wrap.getAttribute('data-center-x') || 771.5);
        const centerY = Number(wrap.getAttribute('data-center-y') || 145);
        const headerH = Number(wrap.getAttribute('data-header-h') || 290);
        const maxBoxW = Number(wrap.getAttribute('data-max-box-w') || 1443);
        const targetPad = Number(wrap.getAttribute('data-pad') || 36);
        const lineGap = Number(wrap.getAttribute('data-line-gap') || 18);

        let zhLen = 0;
        let enLen = 0;
        try {
            if (zhEl) zhLen = zhEl.getComputedTextLength();
            if (enEl) enLen = enEl.getComputedTextLength();
        } catch (_) {}

        // Pick the longer of Chinese vs English line names so horizontal padding equals vertical padding
        const longestW = enLen >= zhLen ? enLen : zhLen;
        const zhSize = zhEl ? Number(zhEl.getAttribute('font-size') || 94) : 0;
        const enSize = enEl ? Number(enEl.getAttribute('font-size') || 58) : 0;
        const zhM = zhEl ? measureInkMetrics(zhEl, zhSize, 0.85) : { inkHeight: 0, opticalDy: 0 };
        const enM = enEl ? measureInkMetrics(enEl, enSize, 0.78) : { inkHeight: 0, opticalDy: 0 };

        const both = Boolean(zhEl && enEl && zhM.inkHeight > 0 && enM.inkHeight > 0);
        const textInkH = zhM.inkHeight + (both ? lineGap : 0) + enM.inkHeight;
        const boxH = Math.min(headerH - 48, Math.max(110, textInkH + targetPad * 2));
        const pad = Math.max(20, (boxH - textInkH) / 2);
        const boxW = Math.min(maxBoxW, Math.max(120, longestW + pad * 2));
        const rx = Math.min(20, boxH / 2, boxW / 2);

        rect.setAttribute('x', (centerX - boxW / 2).toFixed(2));
        rect.setAttribute('y', (centerY - boxH / 2).toFixed(2));
        rect.setAttribute('width', boxW.toFixed(2));
        rect.setAttribute('height', boxH.toFixed(2));
        rect.setAttribute('rx', rx.toFixed(2));
        rect.setAttribute('ry', rx.toFixed(2));

        const topInkY = centerY - textInkH / 2;
        if (zhEl && enEl) {
            zhEl.setAttribute('y', (topInkY + zhM.inkHeight / 2 + zhM.opticalDy).toFixed(2));
            enEl.setAttribute('y', (topInkY + zhM.inkHeight + lineGap + enM.inkHeight / 2 + enM.opticalDy).toFixed(2));
        } else if (zhEl) {
            zhEl.setAttribute('y', (centerY + zhM.opticalDy).toFixed(2));
        } else if (enEl) {
            enEl.setAttribute('y', (centerY + enM.opticalDy).toFixed(2));
        }

        const innerMaxW = Math.max(60, boxW - pad * 2);
        if (zhEl) zhEl.setAttribute('data-fit-maxw', innerMaxW.toFixed(2));
        if (enEl) enEl.setAttribute('data-fit-maxw', innerMaxW.toFixed(2));
    }

    /**
     * Render MTR-style directional arrow, U-turn, Inverted-U, guidance pattern, or custom asset.
     */
    function createHeaderArrowGraphic(platform, cx, cy, size, customArrows, styleSystem = 'mtr') {
        const type = platform.arrowType || 'angle';
        const angle = Number(platform.arrowAngle ?? 180);

        if (type === 'custom' && platform.customArrowKey && customArrows?.[platform.customArrowKey]) {
            return el('image', {
                href: customArrows[platform.customArrowKey],
                x: cx - size / 2,
                y: cy - size / 2,
                width: size,
                height: size,
                preserveAspectRatio: 'xMidYMid meet',
            });
        }

        if (styleSystem === 'kcrc' && type === 'angle') {
            return createKcrChevronArrow(cx, cy, size * 0.92, angle, '#ffffff');
        }

        // Authentic MTR arrow proportions (~74% of the 196px platform number circle height when arrowBox=194)
        const sc = size / 216;
        const g = el('g', { transform: `translate(${cx},${cy})scale(${sc})`, fill: '#ffffff' });

        if (type === 'uturn-left' || type === 'uturn-right') {
            // Compact U-turn arrow: height ~170px (~87% of circle), separated arrowhead with top flush at y=-85
            const flipX = type === 'uturn-right' ? -1 : 1;
            const inner = el('g', { transform: `scale(${flipX},1)` });
            inner.appendChild(
                el('path', {
                    d: 'M 82,-85 V 16 A 68,68 0 0,1 -54,16 V -22 L -100,24 V -23 L -38,-85 L 24,-23 V 24 L -20,-20 V 16 A 34,34 0 0,0 48,16 V -85 Z',
                })
            );
            g.appendChild(inner);
            return g;
        }

        if (type === 'inv-u-left' || type === 'inv-u-right') {
            // Inverted-U turn arrow: vertical flip of U-turn; bottom tip flush with stem bottom (y=+85)
            const flipX = type === 'inv-u-right' ? -1 : 1;
            const inner = el('g', { transform: `scale(${flipX},-1)` });
            inner.appendChild(
                el('path', {
                    d: 'M 82,-85 V 16 A 68,68 0 0,1 -54,16 V -22 L -100,24 V -23 L -38,-85 L 24,-23 V 24 L -20,-20 V 16 A 34,34 0 0,0 48,16 V -85 Z',
                })
            );
            g.appendChild(inner);
            return g;
        }

        if (type === 'guide-left' || type === 'guide-right' || type === 'guide-ahead') {
            // Bold compact MTR corridor / route guidance pattern (height ~170px)
            const flipX = type === 'guide-right' ? -1 : 1;
            if (type === 'guide-ahead') {
                g.appendChild(
                    el('path', {
                        d: 'M -76,62 H 76 V 84 H -76 Z M -17,46 V -22 L -62,23 V -23 L 0,-85 L 62,-23 V 23 L 17,-22 V 46 Z',
                    })
                );
            } else {
                const inner = el('g', { transform: `scale(${flipX},1)` });
                inner.appendChild(
                    el('path', {
                        d: 'M -96,-24 L -34,-86 H 12 L -33,-41 H 80 V 56 H 46 V -7 H -33 L 12,38 H -34 Z',
                    })
                );
                inner.appendChild(el('rect', { x: 24, y: 68, width: 78, height: 16, rx: 4, opacity: 0.65 }));
                g.appendChild(inner);
            }
            return g;
        }

        // Standard MTR directional arrow matching official 4:3 RMG destination-mtr proportions (width=216, height=162 = 82.7% of circle)
        const stdScale = 1.35;
        g.appendChild(
            el('path', {
                d: 'M 20,-60 L 80,0 L 20,60 H -20 L 25,15 H -80 V -15 H 25 L -20,-60 Z',
                transform: `rotate(${angle})scale(${stdScale})`,
            })
        );
        return g;
    }

    /**
     * Render 1, 2, 3, or 4 platform number circles neatly inside the 290px header bar.
     */
    function renderPlatformCircles(headerG, nums, startX, dir, headerH, lineColor, lineFg) {
        const list = (nums && nums.length ? nums : ['1']).slice(0, 4);
        const count = list.length;

        if (count === 1) {
            const r = 98;
            const cx = startX + dir * r;
            const cy = headerH / 2;
            headerG.appendChild(el('circle', { cx, cy, r, fill: lineColor }));
            headerG.appendChild(
                textNode(list[0], {
                    x: cx,
                    y: cy,
                    fill: lineFg,
                    'font-size': 162,
                    'text-anchor': 'middle',
                    class: 'vrmg-en vrmg-plat-num',
                    'data-target-cy': cy,
                    'data-opt-dy': -5,
                })
            );
            return 2 * r;
        }

        if (count === 2) {
            const r = 76;
            const gap = 20;
            const totalW = 4 * r + gap;
            const cy = headerH / 2;
            const cxs = dir > 0 ? [startX + r, startX + 3 * r + gap] : [startX - 3 * r - gap, startX - r];
            list.forEach((n, idx) => {
                headerG.appendChild(el('circle', { cx: cxs[idx], cy, r, fill: lineColor }));
                headerG.appendChild(
                    textNode(n, {
                        x: cxs[idx],
                        y: cy,
                        fill: lineFg,
                        'font-size': 124,
                        'text-anchor': 'middle',
                        class: 'vrmg-en vrmg-plat-num',
                        'data-target-cy': cy,
                        'data-opt-dy': -4,
                    })
                );
            });
            return totalW;
        }

        // 3 or 4 platforms: clean 2x2 grid fitting snugly inside 290px header height
        const r = 54;
        const gap = 14;
        const gridW = 4 * r + gap;
        const leftEdge = dir > 0 ? startX : startX - gridW;
        const cyTop = headerH / 2 - r - gap / 2;
        const cyBot = headerH / 2 + r + gap / 2;

        list.forEach((n, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const cx = leftEdge + r + col * (2 * r + gap);
            const cy = row === 0 ? cyTop : cyBot;
            headerG.appendChild(el('circle', { cx, cy, r, fill: lineColor }));
            headerG.appendChild(
                textNode(n, {
                    x: cx,
                    y: cy,
                    fill: lineFg,
                    'font-size': 86,
                    'text-anchor': 'middle',
                    class: 'vrmg-en vrmg-plat-num',
                    'data-target-cy': cy,
                    'data-opt-dy': -3,
                })
            );
        });
        return gridW;
    }

    function renderHeader(svgRoot, param, routes, targetCurrentId, assets) {
        const W = param.canvas.width;
        const headerH = global.VRMG_LAYOUT.REF.HEADER_H;
        const lineColor = param.theme[2] || '#378abc';
        const lineFg = param.theme[3] || '#ffffff';

        const headerG = el('g', { id: 'vrmg-header' });
        headerG.appendChild(
            el('rect', { x: 0, y: 0, width: W, height: headerH, fill: param.headerColor || COLORS.HEADER })
        );

        if (param.headerMode === 'platform') {
            const plat = param.platform || {};
            const arrowSide = plat.arrowSide === 'right' ? 'right' : 'left';
            const dest = global.VRMG_GRAPH.computeDestinations(
                param.stn_list,
                routes,
                targetCurrentId,
                param.direction,
                plat.destScope || 'direction'
            );
            const customDest = (plat.customDest || '').trim();
            let destZh = dest.zh;
            let destEn = dest.en;
            let destEnShort = dest.enShort || dest.en;
            if (customDest) {
                const parts = customDest.split('|');
                destZh = parts[0].trim();
                destEn = (parts[1] || '').trim();
                destEnShort = destEn.includes(' and ') ? destEn.replaceAll(' and ', ' & ') : destEn;
            }
            const enFitAltAttrs = destEnShort && destEnShort !== destEn
                ? { 'data-full-text': destEn, 'data-alt-text': destEnShort }
                : {};

            const arrowBox = 194;
            const sidePad = 56;
            const gapArrowCircle = 40;
            const gapCircleText = 44;

            // Group all bar elements so applyExactTextFits centers the entire assembly horizontally inside W
            const contentG = el('g', { id: 'vrmg-header-content', 'data-header-w': W });
            headerG.appendChild(contentG);

            const zhBoldCls = param.styleSystem === 'kcrc' ? ' vrmg-zh-bold' : '';
            if (arrowSide === 'right') {
                // Destination text (left) -> Platform circles -> Arrow (right)
                const arrowCx = W - sidePad - arrowBox / 2;
                contentG.appendChild(createHeaderArrowGraphic(plat, arrowCx, headerH / 2, arrowBox, assets?.arrows, param.styleSystem));

                const circleStartRight = W - sidePad - arrowBox - gapArrowCircle;
                const circlesW = renderPlatformCircles(
                    contentG,
                    plat.nums,
                    circleStartRight,
                    -1,
                    headerH,
                    lineColor,
                    lineFg
                );

                const textX = circleStartRight - circlesW - gapCircleText;
                const maxDestW = Math.max(180, textX - sidePad);
                contentG.appendChild(
                    textNode(destZh, {
                        x: textX,
                        y: destEn ? headerH / 2 - 44 : headerH / 2,
                        fill: '#ffffff',
                        'font-size': 110,
                        'text-anchor': 'end',
                        class: `vrmg-zh${zhBoldCls} vrmg-fit-text`,
                        'data-fit-maxw': maxDestW,
                        'data-fit-x': textX,
                    })
                );
                if (destEn) {
                    contentG.appendChild(
                        textNode(destEn, {
                            x: textX,
                            y: headerH / 2 + 52,
                            fill: '#ffffff',
                            'font-size': 77,
                            'text-anchor': 'end',
                            class: 'vrmg-en vrmg-fit-text',
                            'data-fit-maxw': maxDestW,
                            'data-fit-x': textX,
                            ...enFitAltAttrs,
                        })
                    );
                }
            } else {
                // Arrow (left) -> Platform circles -> Destination text (right)
                const arrowCx = sidePad + arrowBox / 2;
                contentG.appendChild(createHeaderArrowGraphic(plat, arrowCx, headerH / 2, arrowBox, assets?.arrows, param.styleSystem));

                const circleStartLeft = sidePad + arrowBox + gapArrowCircle;
                const circlesW = renderPlatformCircles(
                    contentG,
                    plat.nums,
                    circleStartLeft,
                    1,
                    headerH,
                    lineColor,
                    lineFg
                );

                const textX = circleStartLeft + circlesW + gapCircleText;
                const maxDestW = Math.max(180, W - textX - sidePad);
                contentG.appendChild(
                    textNode(destZh, {
                        x: textX,
                        y: destEn ? headerH / 2 - 44 : headerH / 2,
                        fill: '#ffffff',
                        'font-size': 110,
                        'text-anchor': 'start',
                        class: `vrmg-zh${zhBoldCls} vrmg-fit-text`,
                        'data-fit-maxw': maxDestW,
                        'data-fit-x': textX,
                    })
                );
                if (destEn) {
                    contentG.appendChild(
                        textNode(destEn, {
                            x: textX,
                            y: headerH / 2 + 52,
                            fill: '#ffffff',
                            'font-size': 77,
                            'text-anchor': 'start',
                            class: 'vrmg-en vrmg-fit-text',
                            'data-fit-maxw': maxDestW,
                            'data-fit-x': textX,
                            ...enFitAltAttrs,
                        })
                    );
                }
            }
        } else {
            const isMtr = param.headerMode === 'mtr';
            const [zhTitle = '', enTitle = ''] = param.line_name;
            const hasZh = Boolean(zhTitle.trim());
            const hasEn = Boolean(enTitle.trim());
            const zhSize = isMtr ? 94 : 98;
            const enSize = 58;
            const zhW = hasZh ? approxTextWidth(zhTitle, zhSize) : 0;
            const enW = hasEn ? approxTextWidth(enTitle, enSize) : 0;
            const longestW = enW >= zhW ? enW : zhW;
            const mtrPad = 36;
            const mtrGap = hasZh && hasEn ? 18 : 0;
            const mtrTextH = (hasZh ? zhSize * 0.85 : 0) + mtrGap + (hasEn ? enSize * 0.78 : 0);
            const pillW = isMtr
                ? Math.min(W - 100, Math.max(120, longestW + mtrPad * 2))
                : Math.max(600, Math.min(W - 140, longestW + 170));
            const pillH = isMtr ? Math.min(headerH - 48, Math.max(110, mtrTextH + mtrPad * 2)) : 228;
            const pillX = (W - pillW) / 2;
            const pillY = (headerH - pillH) / 2;
            const pillRx = isMtr ? Math.min(20, pillH / 2, pillW / 2) : pillH / 2;
            const innerMaxW = pillW - (isMtr ? mtrPad * 2 : 90);

            const titleAttrs = isMtr
                ? {
                      id: 'vrmg-header-title-wrap',
                      'data-mtr-box': '1',
                      'data-center-x': W / 2,
                      'data-center-y': headerH / 2,
                      'data-header-h': headerH,
                      'data-max-box-w': W - 100,
                      'data-pad': mtrPad,
                      'data-line-gap': mtrGap,
                  }
                : { id: 'vrmg-header-title-wrap' };
            const titleWrap = el('g', titleAttrs);
            titleWrap.appendChild(
                el('rect', {
                    id: 'vrmg-header-title-rect',
                    x: pillX,
                    y: pillY,
                    width: pillW,
                    height: pillH,
                    rx: pillRx,
                    ry: pillRx,
                    fill: lineColor,
                })
            );
            if (hasZh || !hasEn) {
                titleWrap.appendChild(
                    textNode(zhTitle, {
                        x: W / 2,
                        y: isMtr && !hasEn ? headerH / 2 : pillY + 84,
                        fill: lineFg,
                        'font-size': zhSize,
                        'text-anchor': 'middle',
                        class: param.styleSystem === 'kcrc' ? 'vrmg-zh vrmg-zh-bold vrmg-fit-text' : 'vrmg-zh vrmg-fit-text',
                        'data-role': 'zh-title',
                        'data-fit-maxw': innerMaxW,
                        'data-fit-x': W / 2,
                    })
                );
            }
            if (hasEn) {
                titleWrap.appendChild(
                    textNode(enTitle, {
                        x: W / 2,
                        y: isMtr && !hasZh ? headerH / 2 : pillY + 174,
                        fill: lineFg,
                        'font-size': enSize,
                        'text-anchor': 'middle',
                        class: 'vrmg-en vrmg-fit-text',
                        'data-role': 'en-title',
                        'data-fit-maxw': innerMaxW,
                        'data-fit-x': W / 2,
                    })
                );
            }
            headerG.appendChild(titleWrap);
        }

        svgRoot.appendChild(headerG);
    }

    function renderTopLeftLineName(svgRoot, param, layout) {
        if (!param.showTopLeftLineName) return;
        const REF = global.VRMG_LAYOUT.REF;
        const [zhTitle, enTitle] = param.line_name;
        const baseX = 52;
        const baseY = REF.HEADER_H + 92;
        const titleTop = baseY - 40;
        const titleBot = enTitle ? baseY + 82 + 20 : baseY + 40;

        // Initial approximate collision check; fitTopLeftLineNameCollision refines from true station bboxes
        let minLeftX = param.canvas.width * 0.45;
        Object.keys(layout.stations).forEach(id => {
            const st = layout.stations[id];
            const stTop = st.y - (st.capsuleLen || 0) / 2 - REF.R_OUT * layout.scale;
            const stBot = st.y + (st.capsuleLen || 0) / 2 + REF.R_OUT * layout.scale;
            const labelHalfH = 44 * layout.scale;
            const occTop = Math.min(stTop, st.y - labelHalfH);
            const occBot = Math.max(stBot, st.y + labelHalfH);
            if (occTop < titleBot && occBot > titleTop) {
                const stnObj = param.stn_list[id];
                const zhNm = stnObj?.localisedName?.zh || '';
                const enNm = stnObj?.localisedName?.en || '';
                const approxNameW = Math.max(
                    approxTextWidth(zhNm, 65 * layout.scale),
                    approxTextWidth(enNm, 46 * layout.scale)
                );
                const leftEdge =
                    st.nameSide === 'left'
                        ? st.x - (REF.R_OUT + 28) * layout.scale - approxNameW
                        : st.x - 45 * layout.scale;
                if (leftEdge < minLeftX) minLeftX = leftEdge;
            }
        });

        const isKcr = param.styleSystem === 'kcrc';
        const maxAllowedW = Math.max(160, minLeftX - baseX - 28);
        const g = el('g', {
            id: 'vrmg-topleft-linename',
            fill: isKcr ? KCR_COLORS.DARK : COLORS.DARK,
            'data-base-x': baseX,
            'data-title-top': titleTop,
            'data-title-bot': titleBot,
        });
        g.appendChild(
            textNode(zhTitle, {
                x: baseX,
                y: baseY,
                'font-size': 94,
                'text-anchor': 'start',
                class: isKcr ? 'vrmg-zh vrmg-zh-bold vrmg-fit-text' : 'vrmg-zh vrmg-fit-text',
                'data-fit-maxw': maxAllowedW,
                'data-fit-x': baseX,
            })
        );
        g.appendChild(
            textNode(enTitle, {
                x: baseX,
                y: baseY + 82,
                'font-size': 50,
                'text-anchor': 'start',
                class: 'vrmg-en vrmg-fit-text',
                'data-fit-maxw': maxAllowedW,
                'data-fit-x': baseX,
            })
        );
        svgRoot.appendChild(g);
    }

    function fitTopLeftLineNameCollision(svg) {
        const tl = svg.querySelector('#vrmg-topleft-linename');
        if (!tl) return;
        const baseX = Number(tl.getAttribute('data-base-x') || 52);
        const titleTop = Number(tl.getAttribute('data-title-top') || 342);
        const titleBot = Number(tl.getAttribute('data-title-bot') || 484);
        const svgW = Number(svg.getAttribute('width') || 1543);
        let minBarrierX = svgW * 0.45;
        const shapes = svg.querySelectorAll(
            '.vrmg-station circle, .vrmg-station rect, .vrmg-station line, .vrmg-station image, .vrmg-station text'
        );
        shapes.forEach(node => {
            try {
                const b = node.getBBox();
                if (b.width <= 0 || b.height <= 0) return;
                // Trim invisible font em-box ascender/descender padding on text elements before testing overlap
                const trim = node.tagName.toLowerCase() === 'text' ? Math.min(8, b.height * 0.12) : 0;
                const elTop = b.y + trim;
                const elBot = b.y + b.height - trim;
                if (elTop < titleBot && elBot > titleTop && b.x > baseX) {
                    if (b.x < minBarrierX) minBarrierX = b.x;
                }
            } catch (_) {}
        });
        const maxW = Math.max(160, minBarrierX - baseX - 28);
        tl.querySelectorAll('.vrmg-fit-text').forEach(t => {
            t.setAttribute('data-fit-maxw', maxW.toFixed(2));
        });
    }

    function renderTickGroup(lines, side, baseX, baseY, s, isPassed, iconSideMode, assets, zhFont, styleSystem = 'mtr') {
        const isKcr = styleSystem === 'kcrc';
        const metrics = global.VRMG_LAYOUT.getStyleMetrics(styleSystem);
        const g = el('g', { class: 'vrmg-tr-stack' });
        // In KCRC mode passed elements render at full color/opacity inside one unified <g opacity="0.5"> composite layer
        const useGrey = !isKcr && isPassed;
        const inkColor = isKcr ? KCR_COLORS.TEXT_FUTURE : useGrey ? COLORS.GREY : COLORS.DARK;
        const tickW = metrics.TICK_W * s;          // 30px MTR vs 18px slim KCR bar
        const tickCapR = tickW / 2;
        const tickExtent = metrics.TICK_EXTENT * s;
        const rOut = metrics.R_OUT * s;
        const baseIconW = (metrics.ICON_W || metrics.ICON_SIZE) * s;
        const baseIconH = (metrics.ICON_H || metrics.ICON_SIZE) * s;
        // MTR optional transfer icons default to +20% (1.2x), shrinking cleanly down to 1.0x if adjacent collision occurs.
        const initOptScale = isKcr ? 1 : 1.2;
        const zhSize = 35 * s;
        const enSize = 20 * s;
        const isMtrSung = !isKcr && zhFont === 'mtrsung';
        const zhScaleX = isMtrSung ? 0.9 : 1;

        lines.forEach((ln, idx) => {
            const yOffset = lines.length === 1 ? 0 : idx * metrics.TICK_STEP * s;
            const ty = baseY + yOffset;
            const lineHex = ln.theme?.[2] || '#378abc';
            const tickColor = useGrey ? COLORS.GREY : lineHex;
            const zhParts = (ln.name?.[0] || '').split('\\');
            const enParts = (ln.name?.[1] || '').split('\\');
            const noTick = Boolean(ln.noTick);
            const iconUrl = isKcr
                ? buildKcrBadgeDataUrl(ln.facility, lineHex, assets?.icons)
                : resolveIconDataUrl(ln.facility, inkColor, assets?.icons);
            const isOptIcon = Boolean(!isKcr && iconUrl);
            const iconW = isOptIcon ? baseIconW * initOptScale : baseIconW;
            const iconH = isOptIcon ? baseIconH * initOptScale : baseIconH;
            const imgOpacity = !isKcr && isPassed ? 0.55 : 1;

            if (side === 'top') {
                const topTipY = ty - tickExtent;
                if (!noTick) {
                    g.appendChild(
                        el('line', {
                            x1: baseX,
                            y1: ty,
                            x2: baseX,
                            y2: topTipY + tickCapR,
                            stroke: tickColor,
                            'stroke-width': tickW,
                            'stroke-linecap': 'round',
                        })
                    );
                }
                const zhStep = 34 * s;
                const enStep = 22 * s;
                const zhToEn = 29 * s;
                const gapAboveTip = (noTick ? 10 : 16) * s;
                const tipAnchorY = noTick ? ty - rOut - 10 * s : topTipY;
                const labelY = tipAnchorY - gapAboveTip;
                const itemG = el('g', {
                    class: 'vrmg-tr-item',
                    ...(isOptIcon
                        ? {
                              'data-opt-icon': '1',
                              'data-side': 'top',
                              'data-dir': '0',
                              'data-base-w': baseIconW.toFixed(3),
                              'data-base-h': baseIconH.toFixed(3),
                              'data-top-label-y': labelY.toFixed(3),
                          }
                        : {}),
                });
                if (iconUrl) {
                    itemG.appendChild(
                        el('image', {
                            href: iconUrl,
                            x: baseX - iconW / 2,
                            y: labelY - iconH,
                            width: iconW,
                            height: iconH,
                            opacity: imgOpacity,
                            ...(isOptIcon ? { class: 'vrmg-tr-opt-icon' } : {}),
                        })
                    );
                }
                const textBottomY = iconUrl ? labelY - iconH - 16 * s : labelY;
                const hasEn = enParts.some(Boolean);
                const lastEnY = textBottomY - enSize * 0.44;
                const firstEnY = hasEn ? lastEnY - (enParts.length - 1) * enStep : textBottomY;
                const lastZhY = hasEn ? firstEnY - zhToEn : textBottomY - zhSize * 0.44;

                zhParts.forEach((t, j) => {
                    const yPos = lastZhY - (zhParts.length - 1 - j) * zhStep;
                    itemG.appendChild(
                        textNode(t, {
                            x: baseX,
                            y: yPos,
                            fill: inkColor,
                            'font-size': zhSize,
                            'text-anchor': 'middle',
                            class: isOptIcon ? 'vrmg-zh vrmg-tr-opt-text' : 'vrmg-zh',
                            ...(isOptIcon ? { 'data-orig-y': yPos.toFixed(3) } : {}),
                            ...(isMtrSung ? { transform: `translate(${baseX},0)scale(0.9,1)translate(${-baseX},0)` } : {}),
                        })
                    );
                });
                enParts.forEach((t, j) => {
                    const yPos = lastEnY - (enParts.length - 1 - j) * enStep;
                    itemG.appendChild(
                        textNode(t, {
                            x: baseX,
                            y: yPos,
                            fill: inkColor,
                            'font-size': enSize,
                            'text-anchor': 'middle',
                            class: isOptIcon ? 'vrmg-en vrmg-tr-opt-text' : 'vrmg-en',
                            ...(isOptIcon ? { 'data-orig-y': yPos.toFixed(3) } : {}),
                        })
                    );
                });
                g.appendChild(itemG);
                return;
            }

            const dir = side === 'left' ? -1 : 1;
            const tickStartX = baseX;
            const tickOuterX = noTick ? baseX + dir * (rOut + 12 * s) : baseX + dir * tickExtent;
            const tickLineEndX = noTick ? tickOuterX : baseX + dir * (tickExtent - tickCapR);

            if (!noTick) {
                g.appendChild(
                    el('line', {
                        x1: tickStartX,
                        y1: ty,
                        x2: tickLineEndX,
                        y2: ty,
                        stroke: tickColor,
                        'stroke-width': tickW,
                        'stroke-linecap': 'round',
                    })
                );
            }

            const gapAfterTick = (noTick ? 10 : 16) * s;
            const anchorX = tickOuterX + dir * gapAfterTick;
            let textStartX = anchorX;

            const zhMaxW = Math.max(...zhParts.map(p => approxTextWidth(p, zhSize))) * zhScaleX;
            const enMaxW = Math.max(...enParts.map(p => approxTextWidth(p, enSize)));
            const maxLabelW = Math.max(zhMaxW, enMaxW);
            const iconGap = 14 * s;

            const itemG = el('g', {
                class: 'vrmg-tr-item',
                ...(isOptIcon
                    ? {
                          'data-opt-icon': '1',
                          'data-side': side,
                          'data-dir': String(dir),
                          'data-icon-mode': iconSideMode || 'between',
                          'data-base-w': baseIconW.toFixed(3),
                          'data-base-h': baseIconH.toFixed(3),
                          'data-gap': iconGap.toFixed(3),
                          'data-anchor-x': anchorX.toFixed(3),
                          'data-ty': ty.toFixed(3),
                          'data-label-w': maxLabelW.toFixed(3),
                          'data-is-mtrsung': isMtrSung ? '1' : '0',
                      }
                    : {}),
            });

            if (iconUrl) {
                if (iconSideMode === 'outer') {
                    const iconX =
                        dir > 0 ? textStartX + maxLabelW + iconGap : textStartX - maxLabelW - iconGap - iconW;
                    itemG.appendChild(
                        el('image', {
                            href: iconUrl,
                            x: iconX,
                            y: ty - iconH / 2,
                            width: iconW,
                            height: iconH,
                            opacity: imgOpacity,
                            ...(isOptIcon ? { class: 'vrmg-tr-opt-icon' } : {}),
                        })
                    );
                } else {
                    const iconX = dir > 0 ? textStartX : textStartX - iconW;
                    itemG.appendChild(
                        el('image', {
                            href: iconUrl,
                            x: iconX,
                            y: ty - iconH / 2,
                            width: iconW,
                            height: iconH,
                            opacity: imgOpacity,
                            ...(isOptIcon ? { class: 'vrmg-tr-opt-icon' } : {}),
                        })
                    );
                    textStartX += dir * (iconW + iconGap);
                }
            }

            const anchor = dir > 0 ? 'start' : 'end';
            const zhStep = 34 * s;
            const enStep = 22 * s;
            const zhToEn = 29 * s;
            const totalSpan = (zhParts.length - 1) * zhStep + zhToEn + (enParts.length - 1) * enStep;
            const firstZhY = ty - totalSpan / 2;
            const firstEnY = firstZhY + (zhParts.length - 1) * zhStep + zhToEn;

            zhParts.forEach((txt, j) => {
                itemG.appendChild(
                    textNode(txt, {
                        x: textStartX,
                        y: firstZhY + j * zhStep,
                        fill: inkColor,
                        'font-size': zhSize,
                        'text-anchor': anchor,
                        class: isOptIcon ? 'vrmg-zh vrmg-tr-opt-text' : 'vrmg-zh',
                        ...(isMtrSung
                            ? { transform: `translate(${textStartX},0)scale(0.9,1)translate(${-textStartX},0)` }
                            : {}),
                    })
                );
            });
            enParts.forEach((txt, j) => {
                itemG.appendChild(
                    textNode(txt, {
                        x: textStartX,
                        y: firstEnY + j * enStep,
                        fill: inkColor,
                        'font-size': enSize,
                        'text-anchor': anchor,
                        class: isOptIcon ? 'vrmg-en vrmg-tr-opt-text' : 'vrmg-en',
                    })
                );
            });
            g.appendChild(itemG);
        });

        return g;
    }

    /**
     * Determine vertical placement (`above` vs `below`) for horizontal OSI station labels.
     * Unified default places ALL connected OSI station names below the circle,
     * with per-station opt-in via `osiGroup.nameAbove` checkbox.
     */
    function computeOsiPlacements(layout, effectiveMap) {
        const result = {};
        Object.keys(layout.stations).forEach(stnId => {
            const stnPos = layout.stations[stnId];
            if (!stnPos || stnPos.osiVerticalDir) return;
            result[stnId] = Boolean(effectiveMap[stnId]?.osiGroup?.nameAbove);
        });
        return result;
    }

    function renderStationNode(stnPos, stnData, eff, state, param, assets, s, osiPlaceUp, travelAngleDeg = -90, stnId = '') {
        const styleSystem = param.styleSystem || 'mtr';
        const isKcr = styleSystem === 'kcrc';
        const metrics = global.VRMG_LAYOUT.getStyleMetrics(styleSystem);
        const lineColor = param.theme?.[2] || '#378abc';
        const isPassed = state === global.VRMG_GRAPH.StationState.PASSED;
        const isCurrent = state === global.VRMG_GRAPH.StationState.CURRENT;
        const useGrey = !isKcr && isPassed;
        const inkColor = isKcr ? KCR_COLORS.TEXT_FUTURE : useGrey ? COLORS.GREY : COLORS.DARK;
        const circleStrokeInk = isKcr ? lineColor : inkColor;
        const osiStrokeInk = isKcr ? KCR_COLORS.OSI_INK : inkColor;

        const r = metrics.STN_R * s;
        const strokeW = metrics.STN_STROKE * s;
        const capR = (metrics.CAPSULE_R || metrics.STN_R) * s;
        const capStrokeW = (metrics.CAPSULE_STROKE || metrics.STN_STROKE) * s;
        const curR = (metrics.CUR_R || metrics.STN_R) * s;
        const curStrokeW = (metrics.CUR_STROKE || metrics.STN_STROKE) * s;
        const stnG = el('g', { class: 'vrmg-station', ...(stnId ? { 'data-stn-id': stnId } : {}) });

        const directLines = eff?.directLines || [];
        const osiGroup = eff?.osiGroup || null;
        const hasOsi = Boolean(osiGroup && osiGroup.lines?.length > 0);
        const vertOsiDir = stnPos.osiVerticalDir || 0;
        const hasSideOsi = hasOsi && vertOsiDir === 0;
        const hasCapsule = directLines.length >= 2 || (directLines.length >= 1 && hasSideOsi);
        const capLen = stnPos.capsuleLen || 0;
        const topCapY = stnPos.y - capLen / 2;
        const botCapY = stnPos.y + capLen / 2;

        if (directLines.length > 0) {
            const baseTickY = !hasCapsule ? stnPos.y : topCapY;
            stnG.appendChild(
                renderTickGroup(
                    directLines,
                    stnPos.tickSide,
                    stnPos.x,
                    baseTickY,
                    s,
                    isPassed,
                    param.layout.iconSideMode,
                    assets,
                    param.zhFont,
                    styleSystem
                )
            );
        }

        if (hasOsi) {
            const paidArea = stnData.transfer?.paid_area !== false;
            const osiCount = osiGroup.lines.length;
            const osiCapLen = osiCount >= 2 ? (osiCount - 1) * metrics.TICK_STEP * s : 0;
            const osiR = osiCapLen > 0 ? capR : r;
            const osiStrokeW = osiCapLen > 0 ? capStrokeW : strokeW;
            const osiROut = (osiCapLen > 0 ? metrics.CAPSULE_R_OUT : metrics.R_OUT) * s;
            const osiZh = osiGroup.name?.[0] || '';
            const osiEn = osiGroup.name?.[1] || '';
            const isMtrSung = !isKcr && param.zhFont === 'mtrsung';
            const osiBaseSx = isMtrSung ? '0.9' : '1';

            let osiX;
            let osiTopY;
            let osiCenterY;
            let osiTickSide;
            let bx1;
            let by1;
            let bx2;
            let by2;
            let placeUp = false;
            let dir = 1;

            if (vertOsiDir !== 0) {
                // Terminal station vertical OSI / paid-area link (straight layout only: up at top, down at bottom)
                const bridgeGap = stnPos.osiBridgeGap || 88 * s;
                const mainR = hasCapsule ? capR : r;
                const mainOuterY = vertOsiDir > 0 ? (hasCapsule ? botCapY : stnPos.y) + mainR : (hasCapsule ? topCapY : stnPos.y) - mainR;
                const osiNearOuterY = mainOuterY + vertOsiDir * bridgeGap;
                osiX = stnPos.x;
                osiTopY = vertOsiDir > 0 ? osiNearOuterY + osiR : osiNearOuterY - osiR - osiCapLen;
                osiCenterY = osiTopY + osiCapLen / 2;
                osiTickSide = stnPos.tickSide || 'right';
                const joinPad = paidArea ? strokeW * 0.45 : 0;
                bx1 = osiX;
                by1 = mainOuterY - vertOsiDir * joinPad;
                bx2 = osiX;
                by2 = osiNearOuterY + vertOsiDir * joinPad;
            } else {
                dir = stnPos.tickSide === 'left' ? -1 : 1;
                placeUp = osiPlaceUp !== undefined ? Boolean(osiPlaceUp) : Boolean(osiGroup.nameAbove);

                const baseIconW = metrics.ICON_W || metrics.ICON_SIZE;
                const iconW = isKcr ? baseIconW : baseIconW * 1.2;
                const hasInnerDirectIcon =
                    param.layout.iconSideMode !== 'outer' &&
                    directLines.some(l => isKcr || Boolean(l.facility));
                const alignOffset =
                    (metrics.TICK_EXTENT + 16 + (hasInnerDirectIcon ? iconW + 14 : 0)) * s;
                const alignedDistX = alignOffset + osiROut;

                let osiDistX = alignedDistX;
                if (placeUp && directLines.length > 0) {
                    let maxDirectLabelW = 0;
                    directLines.forEach(l => {
                        const lw = Math.max(
                            approxTextWidth(l.name?.[0], 35 * s),
                            approxTextWidth(l.name?.[1], 20 * s)
                        );
                        const iconExtra = isKcr || l.facility ? iconW * s + 14 * s : 0;
                        maxDirectLabelW = Math.max(maxDirectLabelW, lw + iconExtra);
                    });
                    const neededClearance = metrics.TICK_EXTENT * s + 16 * s + maxDirectLabelW + 44 * s;
                    const maxCorridorX = stnPos.region?.startsWith('u-') ? 280 * s : 395 * s;
                    osiDistX = Math.min(maxCorridorX, Math.max(alignedDistX, neededClearance));
                }
                osiX = stnPos.x + dir * osiDistX;

                const linkY = hasCapsule ? botCapY : stnPos.y;
                osiCenterY = placeUp ? linkY - osiCapLen / 2 : linkY + osiCapLen / 2;
                osiTopY = osiCenterY - osiCapLen / 2;
                osiTickSide = dir > 0 ? 'right' : 'left';
                const mainSideR = hasCapsule ? capR : r;
                bx1 = paidArea ? stnPos.x : stnPos.x + dir * mainSideR;
                by1 = linkY;
                bx2 = paidArea ? osiX : osiX - dir * osiR;
                by2 = linkY;
            }

            const bridgeSpan = Math.hypot(bx2 - bx1, by2 - by1);
            const dashGap = 8 * s;
            const dashCount = Math.max(3, Math.round((bridgeSpan + dashGap) / (30 * s)));
            const dashLen = Math.max(12 * s, (bridgeSpan - (dashCount - 1) * dashGap) / dashCount);

            stnG.appendChild(
                el('line', {
                    x1: bx1,
                    y1: by1,
                    x2: bx2,
                    y2: by2,
                    stroke: osiStrokeInk,
                    'stroke-width': 10 * s,
                    ...(paidArea ? {} : { 'stroke-dasharray': `${dashLen.toFixed(2)} ${dashGap.toFixed(2)}` }),
                })
            );

            stnG.appendChild(
                renderTickGroup(
                    osiGroup.lines,
                    osiTickSide,
                    osiX,
                    osiTopY,
                    s,
                    isPassed,
                    param.layout.iconSideMode,
                    assets,
                    param.zhFont,
                    styleSystem
                )
            );

            if (osiCapLen > 0) {
                stnG.appendChild(
                    el('rect', {
                        x: osiX - osiR,
                        y: osiTopY - osiR,
                        width: 2 * osiR,
                        height: 2 * osiR + osiCapLen,
                        rx: osiR,
                        ry: osiR,
                        fill: COLORS.WHITE,
                        stroke: osiStrokeInk,
                        'stroke-width': osiStrokeW,
                        'data-osi-node': '1',
                    })
                );
            } else {
                stnG.appendChild(
                    el('circle', {
                        cx: osiX,
                        cy: osiCenterY,
                        r: osiR,
                        fill: COLORS.WHITE,
                        stroke: osiStrokeInk,
                        'stroke-width': osiStrokeW,
                        'data-osi-node': '1',
                    })
                );
            }

            if (osiZh || osiEn) {
                if (vertOsiDir !== 0) {
                    const nameDir = stnPos.nameSide === 'right' ? 1 : -1;
                    const osiAnchor = nameDir > 0 ? 'start' : 'end';
                    const osiNameX = osiX + nameDir * (osiROut + 28 * s);
                    const osiMaxW =
                        nameDir < 0 ? Math.max(120 * s, osiNameX - 28) : Math.max(120 * s, param.canvas.width - osiNameX - 28);
                    const zhSz = 54 * s;
                    const enSz = 34 * s;
                    const zhToEnGap = 44 * s;
                    const zhStartY = osiEn ? osiCenterY - zhToEnGap / 2 : osiCenterY;
                    const wrap = el('g', { class: 'vrmg-stn-name-wrap', 'data-target-cy': osiCenterY });
                    wrap.appendChild(
                        textNode(osiZh, {
                            x: osiNameX,
                            y: zhStartY,
                            fill: inkColor,
                            'font-size': zhSz,
                            'text-anchor': osiAnchor,
                            class: 'vrmg-zh vrmg-fit-text',
                            'data-fit-maxw': osiMaxW,
                            'data-fit-x': osiNameX,
                            'data-base-sx': osiBaseSx,
                        })
                    );
                    if (osiEn) {
                        wrap.appendChild(
                            textNode(osiEn, {
                                x: osiNameX,
                                y: zhStartY + zhToEnGap,
                                fill: inkColor,
                                'font-size': enSz,
                                'text-anchor': osiAnchor,
                                class: 'vrmg-en vrmg-fit-text',
                                'data-fit-maxw': osiMaxW,
                                'data-fit-x': osiNameX,
                            })
                        );
                    }
                    stnG.appendChild(wrap);
                } else {
                    const nameY = placeUp ? osiTopY - osiR - 66 * s : osiTopY + osiCapLen + osiROut + 28 * s;
                    const osiAnchor = dir < 0 ? 'end' : 'start';
                    const osiNameX = osiX - dir * osiROut;
                    const osiMaxW =
                        dir < 0 ? Math.max(120 * s, osiNameX - 28) : Math.max(120 * s, param.canvas.width - osiNameX - 28);
                    stnG.appendChild(
                        textNode(osiZh, {
                            x: osiNameX,
                            y: nameY,
                            fill: inkColor,
                            'font-size': 46 * s,
                            'text-anchor': osiAnchor,
                            class: 'vrmg-zh vrmg-osi-text vrmg-fit-text',
                            'data-fit-maxw': osiMaxW,
                            'data-fit-x': osiNameX,
                            'data-base-sx': osiBaseSx,
                        })
                    );
                    if (osiEn) {
                        stnG.appendChild(
                            textNode(osiEn, {
                                x: osiNameX,
                                y: nameY + 38 * s,
                                fill: inkColor,
                                'font-size': 26 * s,
                                'text-anchor': osiAnchor,
                                class: 'vrmg-en vrmg-osi-text vrmg-fit-text',
                                'data-fit-maxw': osiMaxW,
                                'data-fit-x': osiNameX,
                                'data-base-sx': osiBaseSx,
                            })
                        );
                    }
                }
            }
        }

        const isNr = Boolean(stnData.special?.intercityTerminal);
        const useCurrentKcr = isKcr && isCurrent;
        // No directional arrow inside the current station ring when travel direction is 'none' (無／全線亮色).
        const showKcrCurrentArrow = useCurrentKcr && param.direction !== 'none';
        if (stnPos.isHorizontalFork) {
            const forkSpan = stnPos.forkCapSpan ?? 52 * s;
            const forkStroke = useCurrentKcr ? KCR_COLORS.CURRENT_RING : circleStrokeInk;
            stnG.appendChild(
                el('rect', {
                    x: stnPos.x - r,
                    y: stnPos.y - r,
                    width: 2 * r + forkSpan,
                    height: 2 * r,
                    rx: r,
                    ry: r,
                    fill: COLORS.WHITE,
                    stroke: forkStroke,
                    'stroke-width': strokeW,
                    'data-stn-main': '1',
                })
            );
            if (showKcrCurrentArrow) {
                stnG.appendChild(createKcrChevronArrow(stnPos.x, stnPos.y, 44 * s, travelAngleDeg, KCR_COLORS.CURRENT_ARROW));
            }
        } else if (hasCapsule) {
            const activeStroke = useCurrentKcr ? KCR_COLORS.CURRENT_RING : circleStrokeInk;
            const nrSolid = isNr && !useCurrentKcr;
            stnG.appendChild(
                el('rect', {
                    x: stnPos.x - capR,
                    y: topCapY - capR,
                    width: 2 * capR,
                    height: 2 * capR + capLen,
                    rx: capR,
                    ry: capR,
                    fill: nrSolid ? circleStrokeInk : COLORS.WHITE,
                    stroke: activeStroke,
                    'stroke-width': capStrokeW,
                    'data-stn-main': '1',
                })
            );
            if (nrSolid) {
                stnG.appendChild(createNRLogo(stnPos.x, stnPos.y, (isKcr ? 44 : 50) * s, isKcr ? getContrastInk(circleStrokeInk) : COLORS.WHITE));
            } else if (showKcrCurrentArrow) {
                stnG.appendChild(createKcrChevronArrow(stnPos.x, stnPos.y, 54 * s, travelAngleDeg, KCR_COLORS.CURRENT_ARROW));
            }
        } else {
            const activeR = useCurrentKcr ? curR : r;
            const activeStrokeW = useCurrentKcr ? curStrokeW : strokeW;
            const activeStroke = useCurrentKcr ? KCR_COLORS.CURRENT_RING : circleStrokeInk;
            const nrSolid = isNr && !useCurrentKcr;
            stnG.appendChild(
                el('circle', {
                    cx: stnPos.x,
                    cy: stnPos.y,
                    r: activeR,
                    fill: nrSolid ? circleStrokeInk : COLORS.WHITE,
                    stroke: activeStroke,
                    'stroke-width': activeStrokeW,
                    'data-stn-main': '1',
                })
            );
            if (nrSolid) {
                stnG.appendChild(createNRLogo(stnPos.x, stnPos.y, (isKcr ? 46 : 48) * s, isKcr ? getContrastInk(circleStrokeInk) : COLORS.WHITE));
            } else if (showKcrCurrentArrow) {
                stnG.appendChild(createKcrChevronArrow(stnPos.x, stnPos.y, 72 * s, travelAngleDeg, KCR_COLORS.CURRENT_ARROW));
            }
        }

        const zhRaw = stnData.localisedName?.zh || '';
        const enRaw = stnData.localisedName?.en || '';
        const secZh = stnData.localisedSecondaryName?.zh || '';
        const secEn = stnData.localisedSecondaryName?.en || '';

        const zhParts = zhRaw.split('\\');
        const enParts = enRaw.split('\\');
        const enlargeCurrent = isKcr && isCurrent;
        const zhFontSize = (enlargeCurrent ? 76 : 65) * s;
        const enFontSize = (enlargeCurrent ? 54 : 46) * s;
        const secZhSize = (enlargeCurrent ? 42 : 36) * s;
        const secEnSize = (enlargeCurrent ? 31 : 26) * s;

        const nameSide = stnPos.nameSide;
        const pillMode = isKcr ? 'none' : param.layout?.currentPillRadius || '0';
        const showCurrentPill = !isKcr && isCurrent;
        const pillPushSide = showCurrentPill && pillMode === 'pill' && (nameSide === 'left' || nameSide === 'right') ? 44 * s : 0;
        const padX = pillMode === 'pill' ? 58 * s : 10 * s;
        const padY = pillMode === 'pill' ? 14 * s : 5 * s;
        const pillRx = pillMode === '0' ? 0 : pillMode === 'pill' ? 60 * s : 12 * s;

        const activeROut = (isKcr && isCurrent && !hasCapsule && !stnPos.isHorizontalFork)
            ? metrics.CUR_R_OUT
            : (hasCapsule ? metrics.CAPSULE_R_OUT : metrics.R_OUT);
        const forkRightExtra = stnPos.isHorizontalFork && nameSide === 'right' ? (stnPos.forkCapSpan ?? 52 * s) : 0;
        const horizGap = (activeROut + 28) * s + forkRightExtra + pillPushSide;

        let anchor = 'end';
        let nameX = stnPos.x - horizGap;
        let nameY = stnPos.y;

        if (nameSide === 'right') {
            anchor = 'start';
            nameX = stnPos.x + horizGap;
        } else if (nameSide === 'bottom') {
            anchor = 'middle';
            nameX = stnPos.x;
            const bottomOffset = showCurrentPill ? (pillMode === 'pill' ? 73 : 63) : (enlargeCurrent ? 72 : 59);
            nameY = stnPos.y + activeROut * s + bottomOffset * s;
        }

        const zhStep = (enlargeCurrent ? 74 : 64) * s;
        const enStep = (enlargeCurrent ? 55 : 48) * s;
        const zhToEnGap = (enlargeCurrent ? 64 : 56) * s;
        const zhHeight = (zhParts.length - 1) * zhStep;
        const enHeight = (enParts.length - 1) * enStep;
        const totalSpan = zhHeight + (enParts.length > 0 ? zhToEnGap + enHeight : 0);
        const startZhY = nameSide === 'bottom' ? nameY : nameY - totalSpan / 2;
        const startEnY = startZhY + zhHeight + zhToEnGap;

        const zhWidths = zhParts.map((p, idx) => {
            const baseW = approxTextWidth(p, zhFontSize);
            const extraSec = idx === zhParts.length - 1 && secZh ? approxTextWidth(secZh, secZhSize) + 10 * s : 0;
            return baseW + extraSec;
        });
        const enWidths = enParts.map((p, idx) => {
            const baseW = approxTextWidth(p, enFontSize);
            const extraSec = idx === enParts.length - 1 && secEn ? approxTextWidth(secEn, secEnSize) + 10 * s : 0;
            return baseW + extraSec;
        });
        const maxTextW = Math.max(...zhWidths, ...enWidths, 60 * s);

        const textColor = showCurrentPill ? COLORS.WHITE : (isKcr && isCurrent ? KCR_COLORS.TEXT_CURRENT : inkColor);
        if (showCurrentPill) {
            const topY = startZhY - zhFontSize * 0.52 - padY;
            const lastEnY =
                enParts.length > 0
                    ? startEnY + enHeight + enFontSize * 0.56
                    : startZhY + zhHeight + zhFontSize * 0.52;
            const botY = lastEnY + padY;
            const pillX =
                anchor === 'end' ? nameX - maxTextW - padX : anchor === 'start' ? nameX - padX : nameX - maxTextW / 2 - padX;
            const pillH = Math.max(40 * s, botY - topY);
            stnG.appendChild(
                el('rect', {
                    x: pillX,
                    y: topY,
                    width: maxTextW + padX * 2,
                    height: pillH,
                    rx: pillMode === 'pill' ? pillH / 2 : pillRx,
                    ry: pillMode === 'pill' ? pillH / 2 : pillRx,
                    fill: COLORS.DARK,
                    class: 'vrmg-current-pill',
                    ...(pillMode === 'pill' ? { 'data-rx-mode': 'pill' } : {}),
                })
            );
        }

        const stnFacility = stnData.facility || '';
        const stnIconInk = isKcr ? inkColor : isPassed ? COLORS.GREY : COLORS.DARK;
        const stnIconUrl = stnFacility ? resolveIconDataUrl(stnFacility, stnIconInk, assets?.icons) : null;
        const stnIconReserve =
            stnIconUrl && (nameSide === 'left' || nameSide === 'right') ? zhFontSize + enFontSize + 28 * s : 0;
        const edgePad = (showCurrentPill ? padX + 18 * s : 28) + stnIconReserve;
        const maxStationEdgeW =
            nameSide === 'left'
                ? Math.max(120 * s, nameX - edgePad)
                : nameSide === 'right'
                  ? Math.max(120 * s, param.canvas.width - nameX - edgePad)
                  : 9999;

        const nameWrapAttrs = {
            class: 'vrmg-stn-name-wrap',
            'data-main-name': '1',
            ...(nameSide !== 'bottom' ? { 'data-target-cy': nameY } : {}),
            ...(showCurrentPill ? { 'data-pad-x': padX, 'data-pad-y': padY } : {}),
        };
        const nameWrapG = el('g', nameWrapAttrs);
        const stnZhClass = enlargeCurrent ? 'vrmg-zh vrmg-zh-bold vrmg-fit-text' : 'vrmg-zh vrmg-fit-text';

        zhParts.forEach((txt, idx) => {
            const lineY = startZhY + idx * zhStep;
            const tEl = el('text', {
                x: nameX,
                y: lineY,
                fill: textColor,
                'font-size': zhFontSize,
                'text-anchor': anchor,
                class: stnZhClass,
                'data-fit-maxw': maxStationEdgeW,
                'data-fit-x': nameX,
            });
            tEl.appendChild(document.createTextNode(txt));
            if (idx === zhParts.length - 1 && secZh) {
                const tspan = el('tspan', { 'font-size': secZhSize, dx: 8 * s });
                tspan.textContent = secZh;
                tEl.appendChild(tspan);
            }
            nameWrapG.appendChild(tEl);
        });

        enParts.forEach((txt, idx) => {
            const lineY = startEnY + idx * enStep;
            const tEl = el('text', {
                x: nameX,
                y: lineY,
                fill: textColor,
                'font-size': enFontSize,
                'text-anchor': anchor,
                class: 'vrmg-en vrmg-fit-text',
                'data-fit-maxw': maxStationEdgeW,
                'data-fit-x': nameX,
            });
            tEl.appendChild(document.createTextNode(txt));
            if (idx === enParts.length - 1 && secEn) {
                const tspan = el('tspan', { 'font-size': secEnSize, dx: 10 * s });
                tspan.textContent = secEn;
                tEl.appendChild(tspan);
            }
            nameWrapG.appendChild(tEl);
        });

        stnG.appendChild(nameWrapG);

        if (stnIconUrl) {
            stnG.appendChild(
                el('image', {
                    href: stnIconUrl,
                    x: nameX,
                    y: nameY - 50 * s,
                    width: 100 * s,
                    height: 100 * s,
                    class: 'vrmg-stn-facility-icon',
                    'data-name-side': nameSide,
                    'data-icon-gap': (18 * s).toFixed(2),
                    'data-min-size': (48 * s).toFixed(2),
                    ...(!isKcr && isPassed ? { opacity: '0.55' } : {}),
                })
            );
        }

        return stnG;
    }

    function renderFooter(svgRoot, param) {
        const W = param.canvas.width;
        const H = param.canvas.height;
        const isKcr = param.styleSystem === 'kcrc';
        const footerInk = isKcr ? KCR_COLORS.DARK : COLORS.DARK;
        const lineColor = param.theme?.[2] || '#378abc';
        const legendCircleFill = isKcr ? lineColor : COLORS.DARK;
        const legendNrFill = isKcr ? getContrastInk(lineColor) : COLORS.WHITE;
        const footerG = el('g', { id: 'vrmg-footer' });

        const creditText = [param.meta?.illustrator, param.meta?.date].filter(Boolean).join('  ');
        if (creditText) {
            footerG.appendChild(
                textNode(creditText, {
                    x: 40,
                    y: H - 38,
                    fill: footerInk,
                    'font-size': 28,
                    'text-anchor': 'start',
                    class: 'vrmg-en',
                })
            );
        }

        if (param.meta?.showLegend) {
            const boxW = 316;
            const boxH = 104;
            const boxX = W - boxW - 38;
            const boxY = H - boxH - 30;
            const lgG = el('g');

            lgG.appendChild(
                el('rect', {
                    x: boxX,
                    y: boxY,
                    width: boxW,
                    height: boxH,
                    rx: 28,
                    ry: 28,
                    fill: COLORS.WHITE,
                    stroke: '#c8cfd6',
                    'stroke-width': 3,
                })
            );

            const circleCx = boxX + 52;
            const circleCy = boxY + boxH / 2;
            lgG.appendChild(el('circle', { cx: circleCx, cy: circleCy, r: 34, fill: legendCircleFill }));
            lgG.appendChild(createNRLogo(circleCx, circleCy, 44, legendNrFill));

            const lZh = param.meta.legendText?.zh || '城際鐵路站';
            const lEn = param.meta.legendText?.en || 'Intercity Rail Terminal';
            lgG.appendChild(
                textNode(lZh, {
                    x: boxX + 98,
                    y: boxY + 38,
                    fill: footerInk,
                    'font-size': 30,
                    'text-anchor': 'start',
                    class: 'vrmg-zh',
                })
            );
            lgG.appendChild(
                textNode(lEn, {
                    x: boxX + 98,
                    y: boxY + 72,
                    fill: footerInk,
                    'font-size': 18,
                    'text-anchor': 'start',
                    class: 'vrmg-en',
                })
            );
            footerG.appendChild(lgG);
        }

        svgRoot.appendChild(footerG);
    }

    /**
     * Post-mount exact glyph-width horizontal compression (runs after SVG is attached to DOM).
     * Ensures header white destination text and top-left line name NEVER overflow canvas boundaries.
     */
    function applyExactTextFits(svg) {
        fitMtrHeaderBox(svg);
        fitTopLeftLineNameCollision(svg);
        const nodes = svg.querySelectorAll('.vrmg-fit-text');
        nodes.forEach(t => {
            const maxW = Number(t.getAttribute('data-fit-maxw'));
            const anchorX = Number(t.getAttribute('data-fit-x'));
            const baseSx = Number(t.getAttribute('data-base-sx') || 1);
            if (!maxW || Number.isNaN(anchorX)) return;
            try {
                const fullTxt = t.getAttribute('data-full-text');
                const altTxt = t.getAttribute('data-alt-text');
                if (fullTxt && altTxt) {
                    t.textContent = fullTxt;
                    t.removeAttribute('transform');
                    const fullScaledW = t.getComputedTextLength() * baseSx;
                    t.textContent = fullScaledW > maxW ? altTxt : fullTxt;
                }
                const realW = t.getComputedTextLength();
                const scaledW = realW * baseSx;
                const sx = scaledW > maxW && realW > 0 ? maxW / realW : baseSx;
                if (sx !== 1) {
                    t.setAttribute('transform', `translate(${anchorX},0)scale(${sx.toFixed(4)},1)translate(${-anchorX},0)`);
                } else {
                    t.removeAttribute('transform');
                }
            } catch (_) {}
        });

        // Optically center MTRSung platform digits vertically inside each header circle
        svg.querySelectorAll('.vrmg-plat-num').forEach(t => {
            try {
                t.removeAttribute('transform');
                const targetCy = Number(t.getAttribute('data-target-cy'));
                const optDy = Number(t.getAttribute('data-opt-dy') || 0);
                if (!Number.isNaN(targetCy)) {
                    const b = t.getBBox();
                    const dy = targetCy - (b.y + b.height / 2) + optDy;
                    t.setAttribute('transform', `translate(0,${dy.toFixed(2)})`);
                }
            } catch (_) {}
        });

        // Center the entire header bar assembly (arrow + platform circles + destination text) inside the bar width
        const hc = svg.querySelector('#vrmg-header-content');
        if (hc) {
            try {
                hc.removeAttribute('transform');
                const hdrW = Number(hc.getAttribute('data-header-w'));
                const hb = hc.getBBox();
                if (hdrW > 0 && hb.width > 0) {
                    const dx = hdrW / 2 - (hb.x + hb.width / 2);
                    hc.setAttribute('transform', `translate(${dx.toFixed(2)},0)`);
                }
            } catch (_) {}
        }

        // Vertically center every station name group on its station circle/capsule using actual rendered getBBox()
        // and place any outer station facility icon flush with Chinese + English station name height.
        svg.querySelectorAll('.vrmg-stn-name-wrap').forEach(wrap => {
            try {
                wrap.removeAttribute('transform');
                const bbox = wrap.getBBox();
                let dy = 0;
                const targetAttr = wrap.getAttribute('data-target-cy');
                if (targetAttr !== null) {
                    const targetCy = Number(targetAttr);
                    dy = targetCy - (bbox.y + bbox.height / 2);
                    wrap.setAttribute('transform', `translate(0,${dy.toFixed(2)})`);
                }
                const stnGroup = wrap.parentElement;
                const isMainName = wrap.getAttribute('data-main-name') === '1';
                const stnIcon = isMainName ? stnGroup?.querySelector('.vrmg-stn-facility-icon') : null;
                let shiftX = 0;
                const padX = Number(wrap.getAttribute('data-pad-x') || 10);
                const padY = Number(wrap.getAttribute('data-pad-y') || 5);
                const pill = isMainName ? stnGroup?.querySelector('.vrmg-current-pill') : null;

                if (stnIcon && bbox.height > 0) {
                    const side = stnIcon.getAttribute('data-name-side') || 'left';
                    const gap = Number(stnIcon.getAttribute('data-icon-gap') || 18);
                    const minSz = Number(stnIcon.getAttribute('data-min-size') || 48);
                    const iconSz = Math.max(minSz, bbox.height);
                    const iconTopY = bbox.y + dy + (bbox.height - iconSz) / 2;
                    if (side === 'bottom') {
                        shiftX = (iconSz + gap) / 2;
                        wrap.setAttribute('transform', `translate(${shiftX.toFixed(2)},${dy.toFixed(2)})`);
                    }
                    const boxLeft = (pill ? bbox.x - padX : bbox.x) + shiftX;
                    const boxRight = (pill ? bbox.x + bbox.width + padX : bbox.x + bbox.width) + shiftX;
                    const iconX = side === 'right' ? boxRight + gap : boxLeft - gap - iconSz;
                    stnIcon.setAttribute('x', iconX.toFixed(2));
                    stnIcon.setAttribute('y', iconTopY.toFixed(2));
                    stnIcon.setAttribute('width', iconSz.toFixed(2));
                    stnIcon.setAttribute('height', iconSz.toFixed(2));
                }

                if (pill) {
                    const pillW = bbox.width + padX * 2;
                    const pillH = bbox.height + padY * 2;
                    pill.setAttribute('x', (bbox.x + shiftX - padX).toFixed(2));
                    pill.setAttribute('y', (bbox.y + dy - padY).toFixed(2));
                    pill.setAttribute('width', pillW.toFixed(2));
                    pill.setAttribute('height', pillH.toFixed(2));
                    if (pill.getAttribute('data-rx-mode') === 'pill') {
                        const rFull = (pillH / 2).toFixed(2);
                        pill.setAttribute('rx', rFull);
                        pill.setAttribute('ry', rFull);
                    }
                }
            } catch (_) {}
        });

        // Optional MTR transfer icons start at +20% (1.2x) and shrink down to 1.0x if overlapping nearby text/nodes
        fitOptionalTransferIcons(svg);
    }

    function getSvgRootBox(rootSvg, elNode, rootInv) {
        try {
            const b = elNode.getBBox();
            if (!b || (b.width === 0 && b.height === 0)) return null;
            const ctm = elNode.getCTM();
            if (!ctm || !rootInv) return { x1: b.x, y1: b.y, x2: b.x + b.width, y2: b.y + b.height };
            const m = rootInv.multiply(ctm);
            const p1 = new DOMPoint(b.x, b.y).matrixTransform(m);
            const p2 = new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(m);
            return {
                x1: Math.min(p1.x, p2.x),
                y1: Math.min(p1.y, p2.y),
                x2: Math.max(p1.x, p2.x),
                y2: Math.max(p1.y, p2.y),
            };
        } catch (_) {
            return null;
        }
    }

    function applyTransferItemScale(itemG, ratio) {
        const side = itemG.getAttribute('data-side');
        const dir = Number(itemG.getAttribute('data-dir') || 1);
        const mode = itemG.getAttribute('data-icon-mode') || 'between';
        const baseW = Number(itemG.getAttribute('data-base-w') || 50);
        const baseH = Number(itemG.getAttribute('data-base-h') || 50);
        const gap = Number(itemG.getAttribute('data-gap') || 14);
        const anchorX = Number(itemG.getAttribute('data-anchor-x') || 0);
        const ty = Number(itemG.getAttribute('data-ty') || 0);
        const labelW = Number(itemG.getAttribute('data-label-w') || 0);
        const isMtrSung = itemG.getAttribute('data-is-mtrsung') === '1';

        const iw = baseW * ratio;
        const ih = baseH * ratio;
        const img = itemG.querySelector('.vrmg-tr-opt-icon');
        const texts = itemG.querySelectorAll('.vrmg-tr-opt-text');

        if (side === 'top') {
            const labelY = Number(itemG.getAttribute('data-top-label-y') || 0);
            if (img) {
                img.setAttribute('y', (labelY - ih).toFixed(2));
                img.setAttribute('width', iw.toFixed(2));
                img.setAttribute('height', ih.toFixed(2));
            }
            const deltaH = ih - baseH * 1.2;
            texts.forEach(t => {
                const origY = Number(t.getAttribute('data-orig-y'));
                if (!Number.isNaN(origY)) t.setAttribute('y', (origY - deltaH).toFixed(2));
            });
            return;
        }

        if (mode === 'outer') {
            if (img) {
                const ix = dir > 0 ? anchorX + labelW + gap : anchorX - labelW - gap - iw;
                img.setAttribute('x', ix.toFixed(2));
                img.setAttribute('y', (ty - ih / 2).toFixed(2));
                img.setAttribute('width', iw.toFixed(2));
                img.setAttribute('height', ih.toFixed(2));
            }
        } else {
            if (img) {
                const ix = dir > 0 ? anchorX : anchorX - iw;
                img.setAttribute('x', ix.toFixed(2));
                img.setAttribute('y', (ty - ih / 2).toFixed(2));
                img.setAttribute('width', iw.toFixed(2));
                img.setAttribute('height', ih.toFixed(2));
            }
            const newTextX = anchorX + dir * (iw + gap);
            texts.forEach(t => {
                t.setAttribute('x', newTextX.toFixed(2));
                if (isMtrSung && t.classList.contains('vrmg-zh')) {
                    t.setAttribute(
                        'transform',
                        `translate(${newTextX.toFixed(2)},0)scale(0.9,1)translate(${(-newTextX).toFixed(2)},0)`
                    );
                }
            });
        }
    }

    function fitOptionalTransferIcons(svg) {
        const stacks = Array.from(svg.querySelectorAll('.vrmg-tr-stack')).filter(st =>
            st.querySelector('.vrmg-tr-item[data-opt-icon="1"]')
        );
        if (!stacks.length) return;
        const rootCtm = svg.getCTM?.();
        if (!rootCtm) return;
        const rootInv = rootCtm.inverse();
        const vb = svg.viewBox?.baseVal;
        const W = vb?.width || Number(svg.getAttribute('width')) || 1543;
        const headerH = 290;

        const collectObstacles = ownStack => {
            const ownStn = ownStack.closest('.vrmg-station');
            const boxes = [];
            svg.querySelectorAll(
                '.vrmg-stn-name-wrap, .vrmg-osi-text, .vrmg-stn-facility-icon, [data-osi-node="1"], [data-stn-main="1"], #vrmg-top-left-name text, .vrmg-tr-item'
            ).forEach(node => {
                if (ownStack.contains(node)) return;
                if (node.getAttribute('data-stn-main') === '1' && node.parentElement === ownStn) return;
                const bx = getSvgRootBox(svg, node, rootInv);
                if (bx) boxes.push(bx);
            });
            return boxes;
        };

        const overlapsAny = (itemBoxes, obsBoxes) => {
            const pad = 3;
            for (const b of itemBoxes) {
                if (b.x1 < 20 || b.x2 > W - 20 || b.y1 < headerH + 4) return true;
                for (const o of obsBoxes) {
                    if (b.x1 < o.x2 + pad && b.x2 > o.x1 - pad && b.y1 < o.y2 + pad && b.y2 > o.y1 - pad) {
                        return true;
                    }
                }
            }
            return false;
        };

        const steps = [1.2, 1.15, 1.1, 1.05, 1.0];
        stacks.forEach(stack => {
            const optItems = Array.from(stack.querySelectorAll('.vrmg-tr-item[data-opt-icon="1"]'));
            if (!optItems.length) return;
            const obstacles = collectObstacles(stack);
            let chosen = 1.0;
            for (const rTry of steps) {
                optItems.forEach(it => applyTransferItemScale(it, rTry));
                const curBoxes = optItems.map(it => getSvgRootBox(svg, it, rootInv)).filter(Boolean);
                if (!overlapsAny(curBoxes, obstacles)) {
                    chosen = rTry;
                    break;
                }
            }
            optItems.forEach(it => applyTransferItemScale(it, chosen));
        });
    }

    /**
     * Compute current-station arrow angle snapped cleanly to all 8 compass directions
     * (0, ±45, ±90, ±135, 180 deg) following exact track tangents (including KCR 45-deg fork legs & U-arch).
     */
    function computeStationTravelAngles(routes, layout, direction) {
        if (direction === 'none') return {};
        const angles = {};
        const step = direction === 'l' ? -1 : 1;
        const stations = layout.stations || {};
        const snap45 = (vx, vy) => {
            if (Math.hypot(vx, vy) < 1e-6) return -90;
            return Math.round(((Math.atan2(vy, vx) * 180) / Math.PI) / 45) * 45;
        };

        const resolveOutgoingVec = (fromId, toId) => {
            const pf = stations[fromId];
            const pt = stations[toId];
            if (!pf || !pt) return null;
            let tx = pt.x;
            let ty = pt.y;
            if (pf.forkRef && pf.forkRef.forkId === toId && Math.abs(pf.y - pf.forkRef.cornerY) > 1) {
                tx = pf.x;
                ty = pf.forkRef.cornerY;
            } else if (pt.forkRef && pt.forkRef.forkId === fromId) {
                ty = pt.forkRef.cornerY;
            }
            const dx = tx - pf.x;
            const dy = ty - pf.y;
            const len = Math.hypot(dx, dy);
            return len > 1e-6 ? [dx / len, dy / len] : null;
        };

        const resolveIncomingVec = (fromId, toId) => {
            const pf = stations[fromId];
            const pt = stations[toId];
            if (!pf || !pt) return null;
            let sx = pf.x;
            let sy = pf.y;
            if (pt.forkRef && pt.forkRef.forkId === fromId && Math.abs(pt.y - pt.forkRef.cornerY) > 1) {
                sx = pt.x;
                sy = pt.forkRef.cornerY;
            }
            const dx = pt.x - sx;
            const dy = pt.y - sy;
            const len = Math.hypot(dx, dy);
            return len > 1e-6 ? [dx / len, dy / len] : null;
        };

        Object.keys(stations).forEach(stnId => {
            const p = stations[stnId];
            if (!p) return;

            const nextIds = new Set();
            const prevIds = new Set();
            for (const rt of routes) {
                const idx = rt.indexOf(stnId);
                if (idx < 0) continue;
                const nId = rt[idx + step];
                const pId = rt[idx - step];
                if (nId && stations[nId]) nextIds.add(nId);
                if (pId && stations[pId]) prevIds.add(pId);
            }

            if (p.region === 'u-arch' && nextIds.size > 0 && prevIds.size > 0) {
                const nPos = stations[[...nextIds][0]];
                const pPos = stations[[...prevIds][0]];
                angles[stnId] = snap45(nPos.x - pPos.x, nPos.y - pPos.y);
                return;
            }

            let vx = 0;
            let vy = 0;
            if (nextIds.size > 0) {
                nextIds.forEach(nId => {
                    const v = resolveOutgoingVec(stnId, nId);
                    if (v) {
                        vx += v[0];
                        vy += v[1];
                    }
                });
            } else if (prevIds.size > 0) {
                prevIds.forEach(pId => {
                    const v = resolveIncomingVec(pId, stnId);
                    if (v) {
                        vx += v[0];
                        vy += v[1];
                    }
                });
            }
            angles[stnId] = Math.hypot(vx, vy) > 1e-6 ? snap45(vx, vy) : -90;
        });
        return angles;
    }

    function renderCanvas(param, options = {}) {
        const currentStationId = options.currentStationId !== undefined ? options.currentStationId : param.current_stn_idx;
        const stationSubsetIds = options.stationSubsetIds || null;
        const assets = options.assets || { icons: {}, arrows: {}, fonts: {} };

        const routes = global.VRMG_GRAPH.getRoutes(param.stn_list);
        const stnStates = global.VRMG_GRAPH.getStnState(currentStationId, routes, param.direction);
        const effectiveMap = global.VRMG_GRAPH.computeEffectiveTransfers(param.stn_list, currentStationId);
        const layout = global.VRMG_LAYOUT.computeLayout(param, stationSubsetIds, effectiveMap, stnStates);

        const W = param.canvas.width;
        const H = param.canvas.height;
        const s = layout.scale;
        const styleSystem = param.styleSystem || 'mtr';
        const isKcr = styleSystem === 'kcrc';
        const metrics = layout.metrics || global.VRMG_LAYOUT.getStyleMetrics(styleSystem);
        const lineColor = param.theme[2] || '#378abc';
        const strokeW = metrics.LINE_W * s;

        const svg = el('svg', {
            xmlns: SVG_NS,
            'xmlns:xlink': XLINK_NS,
            viewBox: `0 0 ${W} ${H}`,
            width: W,
            height: H,
            'data-style-system': styleSystem,
            'data-zh-font': param.zhFont || 'dfplisong',
            class: 'vrmg-canvas-svg',
        });

        const styleEl = document.createElementNS(SVG_NS, 'style');
        styleEl.textContent = buildFontCss(param, assets.fonts);
        svg.appendChild(styleEl);

        svg.appendChild(el('rect', { id: 'canvas-bg', x: 0, y: 0, width: W, height: H, fill: param.bgColor || '#ffffff' }));

        renderHeader(svg, param, routes, currentStationId, assets);
        renderTopLeftLineName(svg, param, layout);

        const osiPlaceMap = computeOsiPlacements(layout, effectiveMap, param.stn_list, param);
        const travelAngles = computeStationTravelAngles(routes, layout, param.direction);

        const appendSidingPath = (parentG, seg) => {
            parentG.appendChild(
                el('path', {
                    d: seg.d,
                    ...(seg.halfWidth ? { 'stroke-width': strokeW * 0.5 } : {}),
                    ...(seg.dashed
                        ? {
                              'stroke-dasharray': `${44 * s} ${16 * s}`,
                              'stroke-linecap': 'butt',
                          }
                        : { 'stroke-linecap': 'round' }),
                })
            );
        };

        const appendLinePaths = (parentG, filterFn) => {
            layout.segments.forEach(seg => {
                if (filterFn(seg)) parentG.appendChild(el('path', { d: seg.d }));
            });
            layout.sidingPaths.forEach(seg => {
                if (filterFn(seg)) appendSidingPath(parentG, seg);
            });
        };

        const appendStationNodes = (parentG, statePred) => {
            Object.keys(layout.stations).forEach(stnId => {
                if (!statePred(stnStates[stnId])) return;
                const stnPos = layout.stations[stnId];
                const stnData = param.stn_list[stnId];
                if (!stnData) return;
                parentG.appendChild(
                    renderStationNode(stnPos, stnData, effectiveMap[stnId], stnStates[stnId], param, assets, s, osiPlaceMap[stnId], travelAngles[stnId], stnId)
                );
            });
        };

        if (isKcr) {
            // Rule 10: ALL passed lines & passed stations share ONE isolated composite opacity="0.5" group (zero internal overlap seams)
            const passedCompositeG = el('g', { id: 'vrmg-kcrc-passed-layer', opacity: '0.5' });
            const passLinesG = el('g', {
                fill: 'none',
                stroke: lineColor,
                'stroke-width': strokeW,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'miter',
                'stroke-miterlimit': '10',
            });
            appendLinePaths(passLinesG, seg => seg.passed);
            passedCompositeG.appendChild(passLinesG);

            const passStationsG = el('g', { id: 'vrmg-stations-passed' });
            appendStationNodes(passStationsG, st => st === global.VRMG_GRAPH.StationState.PASSED);
            passedCompositeG.appendChild(passStationsG);
            svg.appendChild(passedCompositeG);

            const actLinesG = el('g', {
                id: 'vrmg-lines',
                fill: 'none',
                stroke: lineColor,
                'stroke-width': strokeW,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'miter',
                'stroke-miterlimit': '10',
            });
            appendLinePaths(actLinesG, seg => !seg.passed);
            svg.appendChild(actLinesG);

            const actStationsG = el('g', { id: 'vrmg-stations' });
            appendStationNodes(actStationsG, st => st !== global.VRMG_GRAPH.StationState.PASSED);
            svg.appendChild(actStationsG);
        } else {
            const linesG = el('g', {
                id: 'vrmg-lines',
                fill: 'none',
                'stroke-width': strokeW,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
            });

            const passG = el('g', { stroke: COLORS.GREY });
            const actG = el('g', { stroke: lineColor });
            appendLinePaths(passG, seg => seg.passed);
            appendLinePaths(actG, seg => !seg.passed);

            linesG.appendChild(passG);
            linesG.appendChild(actG);
            svg.appendChild(linesG);

            const stationsG = el('g', { id: 'vrmg-stations' });
            appendStationNodes(stationsG, () => true);
            svg.appendChild(stationsG);
        }

        renderFooter(svg, param);

        // If offscreen (like batch zip export), attach momentarily to run exact font fit measurement
        if (options.fitImmediately && document.body) {
            svg.style.position = 'fixed';
            svg.style.left = '-99999px';
            svg.style.top = '-99999px';
            document.body.appendChild(svg);
            applyExactTextFits(svg);
            document.body.removeChild(svg);
            svg.removeAttribute('style');
        }

        return { svg, layout, stnStates, effectiveMap };
    }

    global.VRMG_RENDERER = {
        renderCanvas,
        applyExactTextFits,
        COLORS,
    };
})(window);
