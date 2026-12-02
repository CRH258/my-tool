/**
 * Main Application Controller, State Persistence, Interactive Station/JSON Editors,
 * Draggable 8-Direction Arrow Compass Dial, & Asset Loaders.
 */
(function (global) {
    'use strict';

    const STORAGE_KEY = 'vrmg_param_v2';
    const ASSET_KEY = 'vrmg_custom_assets_v1';

    const state = {
        param: null,
        lastUseU: null,
        selectedStnId: '',
        zoom: 'fit',
        assets: {
            icons: {},
            arrows: {},
            fonts: { zhDataUrl: '', enDataUrl: '', zhName: '', enName: '' },
        },
        lastRenderedSvgs: [],
    };

    const getPresetMap = () => ({
        shingwu: global.VRMG_PRESETS.PRESET_SHING_WU,
        chungsha: global.VRMG_PRESETS.PRESET_CHUNG_SHA,
        tungshing: global.VRMG_PRESETS.PRESET_TUNG_SHING,
        crl: global.VRMG_PRESETS.PRESET_CENTRAL_RAIL,
        eastrail: global.VRMG_PRESETS.PRESET_EAST_RAIL,
        mtrdemo: global.VRMG_PRESETS.PRESET_MTR_DEMO,
        tml_2036: global.VRMG_PRESETS.PRESET_TML_2036,
        wrl_2021: global.VRMG_PRESETS.PRESET_WEST_RAIL_2021,
        kwr_2003: global.VRMG_PRESETS.PRESET_KCR_WEST_RAIL_2003,
        tml1_2020: global.VRMG_PRESETS.PRESET_TML_PHASE1_2020,
        mos_2019: global.VRMG_PRESETS.PRESET_MOS_2019,
        twl_2036: global.VRMG_PRESETS.PRESET_TWL_2036,
        ktl_2036: global.VRMG_PRESETS.PRESET_KTL_2036,
        isl_2036: global.VRMG_PRESETS.PRESET_ISL_2036,
        tkl_polam: global.VRMG_PRESETS.PRESET_TKL_POLAM,
        tkl_northpoint: global.VRMG_PRESETS.PRESET_TKL_NORTHPOINT,
        tkl_polam_2046: global.VRMG_PRESETS.PRESET_TKL_POLAM_2046,
        tkl_tamar_2046: global.VRMG_PRESETS.PRESET_TKL_TAMAR_2046,
        sil_2036: global.VRMG_PRESETS.PRESET_SIL_2036,
        silw: global.VRMG_PRESETS.PRESET_SILW,
        nol_2046: global.VRMG_PRESETS.PRESET_NOL_2046,
        disneyland: global.VRMG_PRESETS.PRESET_DISNEYLAND,
        tungchung: global.VRMG_PRESETS.PRESET_TUNG_CHUNG,
        tcl_2036: global.VRMG_PRESETS.PRESET_TCL_2036,
        ael: global.VRMG_PRESETS.PRESET_AIRPORT_EXPRESS,
    });

    const $ = sel => document.querySelector(sel);
    const $$ = sel => Array.from(document.querySelectorAll(sel));

    function saveParam() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.param));
        } catch (e) {
            console.warn('localStorage save skipped:', e);
        }
    }

    function loadSavedAssets() {
        try {
            const raw = localStorage.getItem(ASSET_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                state.assets.icons = parsed.icons || {};
                state.assets.arrows = parsed.arrows || {};
            }
        } catch (e) {
            console.warn('asset load failed:', e);
        }
        loadFontsFromIDB();
    }

    function saveCustomIconsArrows() {
        try {
            localStorage.setItem(
                ASSET_KEY,
                JSON.stringify({ icons: state.assets.icons, arrows: state.assets.arrows })
            );
        } catch (e) {
            showToast('圖示檔案過大，僅保留於本次工作階段記憶體', true);
        }
    }

    function openFontDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open('vrmg_fonts_db', 1);
            req.onupgradeneeded = () => req.result.createObjectStore('fonts');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function saveFontToIDB(slot, dataUrl, name) {
        try {
            const db = await openFontDB();
            const tx = db.transaction('fonts', 'readwrite');
            tx.objectStore('fonts').put({ dataUrl, name }, slot);
            tx.oncomplete = () => db.close();
        } catch (_) {}
    }

    async function loadFontsFromIDB() {
        try {
            const db = await openFontDB();
            const tx = db.transaction('fonts', 'readonly');
            const store = tx.objectStore('fonts');
            const getSlot = key =>
                new Promise(res => {
                    const r = store.get(key);
                    r.onsuccess = () => res(r.result || null);
                    r.onerror = () => res(null);
                });
            const [zh, en] = await Promise.all([getSlot('zh'), getSlot('en')]);
            db.close();
            if (zh?.dataUrl) {
                state.assets.fonts.zhDataUrl = zh.dataUrl;
                state.assets.fonts.zhName = zh.name || '已載入';
            }
            if (en?.dataUrl) {
                state.assets.fonts.enDataUrl = en.dataUrl;
                state.assets.fonts.enName = en.name || '已載入';
            }
            updateAssetBadges();
            renderAll();
        } catch (_) {}
    }

    async function tryAutoloadFromHttpFolders() {
        if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
        if (typeof global.VRMG_ENSURE_FONTS_READY === 'function') {
            await global.VRMG_ENSURE_FONTS_READY();
            renderAll();
        }
        // Static web deployments (with VRMG_WEB_FONT_MANIFEST) use built-in SVGs;
        // skip drop-folder probing so Chrome DevTools has zero 404 requests.
        if (global.VRMG_WEB_FONT_MANIFEST) return;
        const iconNames = ['hsr', 'railway', 'nr', 'airport', 'disney', 'np360', 'lightrail', 'ferry', 'bus'];
        const exts = ['png', 'svg', 'jpg', 'webp'];
        for (const name of iconNames) {
            if (state.assets.icons[name]) continue;
            for (const ext of exts) {
                try {
                    const res = await fetch(`./icons/${name}.${ext}`);
                    if (res.ok) {
                        if (ext !== 'svg') state.assets.icons[name] = await blobToDataUrl(await res.blob());
                        break;
                    }
                } catch (_) {}
            }
        }
        const arrowNames = ['left', 'right', 'back'];
        for (const name of arrowNames) {
            if (state.assets.arrows[name]) continue;
            for (const ext of exts) {
                try {
                    const res = await fetch(`./arrows/${name}.${ext}`);
                    if (res.ok) {
                        if (ext !== 'svg') state.assets.arrows[name] = await blobToDataUrl(await res.blob());
                        break;
                    }
                } catch (_) {}
            }
        }
        renderAll();
    }

    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    function showToast(msg, isError = false) {
        const el = $('#toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'toast show' + (isError ? ' error' : '');
        clearTimeout(el._timer);
        el._timer = setTimeout(() => {
            el.className = 'toast';
        }, 3200);
    }

    function setParam(newParam, skipJsonSync = false, opts = {}) {
        const norm = global.VRMG_GRAPH.normalizeParam(newParam);
        const useU = global.VRMG_LAYOUT.detectUseU(norm);
        if (useU) {
            norm.layout.upwardActive = false;
        } else if (!opts.manualUpwardToggle && state.lastUseU !== false) {
            norm.layout.upwardActive = true;
        }
        state.lastUseU = useU;
        state.param = norm;
        const { all } = global.VRMG_GRAPH.getOrderedStations(state.param.stn_list);
        if (!state.selectedStnId || !state.param.stn_list[state.selectedStnId]) {
            state.selectedStnId = all[0] || '';
        }
        saveParam();
        syncControlsFromParam();
        if (!skipJsonSync) syncJsonTextarea();
        renderStationListAndEditor();
        renderAll();
    }

    function syncControlsFromParam() {
        const p = state.param;
        $('#inp-line-zh').value = p.line_name[0];
        $('#inp-line-en').value = p.line_name[1];
        $('#inp-line-color').value = p.theme[2];
        $('#inp-line-fg').value = p.theme[3];
        $('#inp-header-color').value = p.headerColor;
        $('#inp-bg-color').value = p.bgColor;

        const styleSys = p.styleSystem === 'kcrc' ? 'kcrc' : 'mtr';
        $$('#style-switch .style-opt').forEach(btn => {
            const on = btn.dataset.style === styleSys;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        document.title = `直式路線圖生成器 — ${styleSys === 'kcrc' ? '九鐵 Style' : '港鐵 Style'}`;

        const swatch = $('#preset-picker-swatch');
        const labelEl = $('#preset-picker-label');
        if (swatch) swatch.style.background = p.theme?.[2] || '#b5bd00';
        if (labelEl) {
            const cat = global.VRMG_PRESETS.PRESET_CATALOG || [];
            const selKey = $('#sel-preset')?.value || '';
            const hit = cat.find(c => c.id === selKey && c.zh === p.line_name[0]);
            labelEl.textContent = hit ? (hit.dirZh ? `${hit.zh}（${hit.dirZh}）` : hit.zh) : p.line_name[0] || '選擇範本';
        }

        const zhFontSel = $('#sel-zh-font');
        if (styleSys === 'kcrc') {
            zhFontSel.innerHTML = '<option value="mheihk">MHeiHK + Casey KCRC（九鐵專用）</option>';
            zhFontSel.value = 'mheihk';
            zhFontSel.disabled = true;
        } else {
            const bundled = global.VRMG_BUNDLED_FONTS || {};
            const webManifest = global.VRMG_WEB_FONT_MANIFEST || {};
            const hasDfp = Boolean(bundled.dfplisong || webManifest.dfplisong);
            const useSourceHan = Boolean(bundled.sourceHanSerif || webManifest.sourceHanSerif) && !hasDfp;
            const defaultLabel = webManifest.dfplisong?.label
                ? webManifest.dfplisong.label
                : useSourceHan
                  ? '思源宋體 Medium'
                  : '經典宋體（預設）';
            zhFontSel.innerHTML = `<option value="dfplisong">${defaultLabel}</option><option value="mtrsung">MTR 宋 (MTRSung)</option>`;
            zhFontSel.disabled = false;
            zhFontSel.value = p.zhFont;
        }

        $('#sel-header-mode').value = p.headerMode;
        const hdrGrid = $('#hdr-mode-grid');
        if (hdrGrid) {
            hdrGrid.style.setProperty('--hm-hdr-bg', p.headerColor || '#123254');
            hdrGrid.style.setProperty('--hm-line-bg', p.theme?.[2] || '#923011');
            hdrGrid.style.setProperty('--hm-line-fg', p.theme?.[3] || '#ffffff');
            hdrGrid.querySelectorAll('.hdr-mode-card').forEach(card => {
                const on = card.dataset.mode === p.headerMode;
                card.classList.toggle('active', on);
                card.setAttribute('aria-checked', on ? 'true' : 'false');
            });
        }
        $('#chk-topleft-name').checked = p.showTopLeftLineName;
        $('#platform-fields').style.display = p.headerMode === 'platform' ? 'block' : 'none';

        const plat = p.platform;
        $('#inp-plat-nums').value = (plat.nums || ['1']).join(', ');
        $$('.plat-quick-btn').forEach(btn => {
            btn.classList.toggle('active', (plat.nums || []).includes(btn.dataset.num));
        });
        $('#sel-arrow-side').value = plat.arrowSide;
        $('#sel-arrow-type').value = plat.arrowType;
        $('#inp-plat-dest').value = plat.customDest;

        updateDialUI(plat.arrowAngle, plat.arrowType);

        // Custom arrows list
        const customArrowSel = $('#sel-custom-arrow');
        const customKeys = Object.keys(state.assets.arrows);
        customArrowSel.style.display = plat.arrowType === 'custom' ? 'block' : 'none';
        customArrowSel.innerHTML = customKeys.length
            ? customKeys.map(k => `<option value="${escapeAttr(k)}">${escapeAttr(k)}</option>`).join('')
            : '<option value="">尚未載入自訂箭嘴（請往素材頁籤匯入）</option>';
        if (plat.customArrowKey && customKeys.includes(plat.customArrowKey)) {
            customArrowSel.value = plat.customArrowKey;
        }

        const isU = Boolean(state.lastUseU);
        const dirSel = $('#sel-direction');
        if (dirSel) {
            const routes = global.VRMG_GRAPH.getRoutes(p.stn_list);
            const formatDirOpt = dirKey => {
                const dest = global.VRMG_GRAPH.computeDestinations(p.stn_list, routes, '', dirKey, 'direction');
                const body = (dest?.zh || '').replace(/^往/, '').trim();
                if (!body || dest?.isTerminal) return dirKey === 'r' ? '正向行駛' : '反向行駛';
                return `往 ${body} 行駛`;
            };
            const optR = dirSel.querySelector('option[value="r"]');
            const optL = dirSel.querySelector('option[value="l"]');
            const optNone = dirSel.querySelector('option[value="none"]');
            if (optR) optR.textContent = formatDirOpt('r');
            if (optL) optL.textContent = formatDirOpt('l');
            if (optNone) optNone.textContent = '無（全線亮色 · 顯示全部終點站）';
            dirSel.value = p.direction;
        }
        const isKcr = p.styleSystem === 'kcrc';
        const pillSel = $('#sel-current-pill-radius');
        if (pillSel) {
            pillSel.value = p.layout.currentPillRadius || '0';
            pillSel.disabled = isKcr;
        }
        const chkUp = $('#chk-upward-active');
        const lblUp = $('#lbl-upward-active');
        chkUp.checked = isU ? false : Boolean(p.layout.upwardActive);
        chkUp.disabled = isU;
        if (lblUp) lblUp.textContent = isU ? '彩色部分永遠朝上（偵測到 U 型，已自動關閉）' : '彩色部分永遠朝上';

        const curSel = $('#sel-current-stn');
        const { all } = global.VRMG_GRAPH.getOrderedStations(p.stn_list);
        curSel.innerHTML = `<option value="">（無 — 全覽模式 / 顯示全部轉乘）</option>`;
        all.forEach((id, i) => {
            const st = p.stn_list[id];
            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = `${i + 1}. ${st.localisedName.zh} (${st.localisedName.en})`;
            curSel.appendChild(opt);
        });
        curSel.value = p.current_stn_idx || '';

        $('#inp-canvas-w').value = p.canvas.width;
        $('#inp-canvas-h').value = p.canvas.height;
        $('#inp-canvas-count').value = p.canvas.count;

        $('#sel-layout-mode').value = p.layout.mode;
        $('#inp-u-threshold').value = p.layout.uThreshold;
        $('#inp-arch-count').value = p.layout.archCount;
        $('#chk-strict-arch').checked = p.layout.strictArchNoCapsule;
        $('#sel-icon-side').value = p.layout.iconSideMode;

        $('#inp-illustrator').value = p.meta.illustrator;
        $('#inp-date').value = p.meta.date;
        $('#chk-show-legend').checked = p.meta.showLegend;
    }

    function updateDialUI(angleDeg, arrowType) {
        const needle = $('#dial-needle');
        const read = $('#dial-angle-read');
        const norm = ((Math.round(angleDeg) % 360) + 360) % 360;
        if (needle) needle.style.transform = `rotate(${norm}deg)`;
        if (read) read.textContent = arrowType === 'angle' ? `${norm}°` : arrowType;
        $$('.dial-snap-btn').forEach(b => {
            b.classList.toggle('active', arrowType === 'angle' && Number(b.dataset.angle) === norm);
        });
        $$('.arrow-pattern-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.ptype === arrowType);
        });
    }

    function syncJsonTextarea() {
        const ta = $('#json-editor');
        if (ta) ta.value = JSON.stringify(state.param, null, 2);
    }

    function renderAll() {
        const p = state.param;
        const viewport = $('#viewport');
        const prevScrollTop = viewport ? viewport.scrollTop : 0;
        const container = $('#canvas-stage');
        container.innerHTML = '';
        state.lastRenderedSvgs = [];

        const { main, all } = global.VRMG_GRAPH.getOrderedStations(p.stn_list);
        const count = p.canvas.count || 1;
        const infos = [];

        if (count === 1) {
            const { svg, layout } = global.VRMG_RENDERER.renderCanvas(p, {
                currentStationId: p.current_stn_idx,
                assets: state.assets,
            });
            mountCanvasCard(container, svg, '', layout);
            state.lastRenderedSvgs.push(svg);
            infos.push(formatLayoutInfo(layout, p));
        } else {
            const startIdx = p.current_stn_idx ? Math.max(0, all.indexOf(p.current_stn_idx)) : -1;
            for (let i = 0; i < count; i++) {
                const idx = startIdx + i;
                const stnId = idx < 0 ? '' : all[idx % all.length];
                const { svg, layout } = global.VRMG_RENDERER.renderCanvas(p, {
                    currentStationId: stnId,
                    assets: state.assets,
                });
                const title = stnId
                    ? `預覽 #${i + 1}：${p.stn_list[stnId]?.localisedName.zh || stnId}`
                    : `預覽 #${i + 1}：全覽模式`;
                mountCanvasCard(container, svg, title, layout);
                state.lastRenderedSvgs.push(svg);
                if (i === 0) infos.push(formatLayoutInfo(layout, p));
            }
        }

        const statusBar = $('#status-bar');
        statusBar.innerHTML = '';
        const metaWrap = document.createElement('div');
        metaWrap.className = 'status-meta';
        metaWrap.innerHTML = infos.join(' ｜ ');
        statusBar.appendChild(metaWrap);

        const rightPill = document.createElement('div');
        rightPill.className = 'status-cur-pill';
        rightPill.id = 'status-cur-pill';

        const textWrap = document.createElement('div');
        textWrap.className = 'status-cur-text';

        let curZh = '全覽圖';
        let curEn = 'Full View';
        if (count > 1) {
            curZh = `多畫布（${count} 張）`;
            curEn = `${count} Canvases`;
        } else if (p.current_stn_idx) {
            const st = p.stn_list[p.current_stn_idx];
            curZh = (st?.localisedName?.zh || p.current_stn_idx).replace(/\\/g, '');
            curEn = (st?.localisedName?.en || '').replace(/\\/g, ' ');
        }
        const zhSpan = document.createElement('span');
        zhSpan.className = 'cur-zh';
        zhSpan.textContent = curZh;
        textWrap.appendChild(zhSpan);
        if (curEn) {
            const enSpan = document.createElement('span');
            enSpan.className = 'cur-en';
            enSpan.textContent = curEn;
            textWrap.appendChild(enSpan);
        }
        rightPill.appendChild(textWrap);

        const lineStrip = document.createElement('div');
        lineStrip.className = 'status-cur-line';
        lineStrip.id = 'status-cur-line';
        lineStrip.style.background = p.theme?.[2] || '#378abc';
        rightPill.appendChild(lineStrip);

        statusBar.appendChild(rightPill);
        fitStatusCurIndicator();
        applyZoom();
        if (viewport) viewport.scrollTop = prevScrollTop;
    }

    function fitStatusCurIndicator() {
        const bar = $('#status-bar');
        const rightPill = $('#status-cur-pill');
        if (!bar || !rightPill) return;
        const textWrap = rightPill.querySelector('.status-cur-text');
        const zhSpan = rightPill.querySelector('.cur-zh');
        const enSpan = rightPill.querySelector('.cur-en');
        if (!textWrap || !zhSpan) return;

        // Chinese height is strictly 60% of status bar height; English is 80% of Chinese
        const barH = Math.max(28, bar.getBoundingClientRect().height || bar.clientHeight || 36);
        const zhPx = barH * 0.6;
        const enPx = zhPx * 0.8;
        zhSpan.style.fontSize = `${zhPx.toFixed(2)}px`;
        if (enSpan) enSpan.style.fontSize = `${enPx.toFixed(2)}px`;

        textWrap.style.transform = '';
        const availW = Math.max(40, rightPill.clientWidth - 16);
        const naturalW = textWrap.scrollWidth;
        if (naturalW > availW) {
            textWrap.style.transform = `scaleX(${(availW / naturalW).toFixed(4)})`;
        }
    }

    function formatLayoutInfo(layout, p) {
        const styleTxt = p.styleSystem === 'kcrc' ? '九鐵 Style' : '港鐵 Style';
        const modeTxt = layout.mode === 'u' ? 'U 型佈局' : '直式佈局';
        const scalePct = Math.round(layout.scale * 100);
        const gapPx = Math.round(layout.gap);
        let extra = '';
        if (layout.mode === 'u' && layout.partition) {
            extra = ` ｜ U型分布：左臂 ${layout.partition.leftIds.length} 站 / 底拱 ${layout.partition.archIds.length} 站 / 右臂 ${layout.partition.rightIds.length} 站`;
        }
        const warn = layout.warnings?.length ? ` <span class="warn-pill">${layout.warnings[0]}</span>` : '';
        return `<span><strong>${styleTxt} · ${modeTxt}</strong></span><span>畫布 ${p.canvas.width}×${p.canvas.height}px</span><span>比例 ${scalePct}%</span><span>站間距 ${gapPx}px</span>${extra ? `<span>${extra.replace(/^ ｜ /, '')}</span>` : ''}${warn}`;
    }

    function mountCanvasCard(container, svg, caption, layout) {
        const card = document.createElement('div');
        card.className = 'canvas-card';
        if (caption) {
            const head = document.createElement('div');
            head.className = 'canvas-card-head';
            head.textContent = caption;
            card.appendChild(head);
        }

        const wrap = document.createElement('div');
        wrap.className = 'canvas-svg-wrap';
        wrap.appendChild(svg);
        card.appendChild(wrap);
        container.appendChild(card);

        // Fit header & top-left line name using exact live SVG text metrics (after DOM attachment)
        global.VRMG_RENDERER.applyExactTextFits(svg);
        if (document.fonts?.ready) {
            document.fonts.ready.then(() => global.VRMG_RENDERER.applyExactTextFits(svg));
        }

        let pendingClickTimer = null;
        const clearPendingClick = () => {
            if (pendingClickTimer) {
                clearTimeout(pendingClickTimer);
                pendingClickTimer = null;
            }
        };
        svg.querySelectorAll('.vrmg-station').forEach(elNode => {
            const stnId = elNode.getAttribute('data-stn-id');
            if (!stnId) return;
            elNode.style.cursor = 'pointer';
            elNode.addEventListener('click', e => {
                if (e.detail >= 2) {
                    clearPendingClick();
                    return;
                }
                clearPendingClick();
                pendingClickTimer = setTimeout(() => {
                    pendingClickTimer = null;
                    state.selectedStnId = stnId;
                    state.param.current_stn_idx = stnId;
                    setParam(state.param);
                }, 220);
            });
            elNode.addEventListener('dblclick', e => {
                e.preventDefault();
                clearPendingClick();
                const curDir = state.param.direction || 'r';
                const nextDir = curDir === 'r' ? 'l' : curDir === 'l' ? 'none' : 'r';
                state.param.direction = nextDir;
                state.param.platform.destScope = nextDir === 'none' ? 'all' : 'direction';
                if (nextDir === 'none') {
                    state.param.headerMode = 'platform';
                    state.param.showTopLeftLineName = true;
                }
                setParam(state.param);
                if (nextDir === 'none') {
                    showToast('已切換為全線亮色 · 顯示全部終點站');
                } else {
                    const routes = global.VRMG_GRAPH.getRoutes(state.param.stn_list);
                    const dest = global.VRMG_GRAPH.computeDestinations(state.param.stn_list, routes, '', nextDir, 'direction');
                    const body = (dest?.zh || '').replace(/^往/, '').trim();
                    showToast(body ? `已切換為往 ${body} 行駛` : nextDir === 'l' ? '已倒轉為反向行駛' : '已切換為正向行駛');
                }
            });
        });
    }

    function applyZoom() {
        const viewport = $('#viewport');
        const cards = $$('.canvas-svg-wrap svg');
        const count = state.lastRenderedSvgs.length || 1;
        const p = state.param;
        const vertPad = count > 1 ? 72 : 36;

        cards.forEach(svg => {
            let targetW;
            if (state.zoom === 'fit') {
                // Reference baseline height (3375px) keeps visual width stable when the user increases canvas height.
                const availH = Math.max(320, viewport.clientHeight - vertPad);
                const availW = Math.max(260, (viewport.clientWidth - 60) / Math.min(count, 3) - 30);
                const refH = Math.min(p.canvas.height, 3375);
                const byRefH = (availH * p.canvas.width) / refH;
                targetW = Math.min(byRefH, availW, p.canvas.width);
            } else if (state.zoom === 'fit-all') {
                const availH = Math.max(320, viewport.clientHeight - vertPad);
                const availW = Math.max(260, (viewport.clientWidth - 60) / Math.min(count, 3) - 30);
                const byH = (availH * p.canvas.width) / p.canvas.height;
                targetW = Math.min(byH, availW, p.canvas.width);
            } else {
                targetW = p.canvas.width * Number(state.zoom);
            }
            svg.style.width = `${Math.round(targetW)}px`;
            svg.style.height = `${Math.round((targetW * p.canvas.height) / p.canvas.width)}px`;
        });
    }

    function renderStationListAndEditor() {
        const p = state.param;
        const { all } = global.VRMG_GRAPH.getOrderedStations(p.stn_list);
        const listEl = $('#stn-chip-list');
        listEl.innerHTML = '';

        all.forEach((id, idx) => {
            const st = p.stn_list[id];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className =
                'stn-chip' +
                (id === state.selectedStnId ? ' active' : '') +
                (id === p.current_stn_idx ? ' is-current' : '');
            const trCount = st.transfer?.groups?.[0]?.lines?.length || 0;
            btn.innerHTML = `<span class="num">${idx + 1}</span><span class="nm">${st.localisedName.zh}</span>${trCount >= 2 ? `<span class="badge">${trCount}線</span>` : ''}${st.special?.intercityTerminal ? '<span class="badge nr">NR</span>' : ''}`;
            btn.onclick = () => {
                state.selectedStnId = id;
                renderStationListAndEditor();
            };
            listEl.appendChild(btn);
        });

        renderSingleStationEditor();
    }

    function renderSingleStationEditor() {
        const ed = $('#stn-editor-body');
        const id = state.selectedStnId;
        const st = state.param.stn_list[id];
        if (!st) {
            ed.innerHTML = '<div class="muted">請選擇或新增車站</div>';
            return;
        }

        const direct = st.transfer?.groups?.[0]?.lines || [];
        const osi = st.transfer?.groups?.[1] || null;
        const isCurrent = state.param.current_stn_idx === id;
        const routes = global.VRMG_GRAPH.getRoutes(state.param.stn_list);
        const termStations = global.VRMG_GRAPH.getTerminalStations(state.param.stn_list, routes);
        const promptToCity = Boolean(st.special?.promptToCity);
        const toCityDirs = Array.isArray(st.special?.toCityDirs) ? st.special.toCityDirs : [];

        const iconOpts = buildIconOptionsHtml();
        const stnFacOpts = buildIconOptionsHtml();
        ed.innerHTML = `
            <div class="row-2">
                <label>中文站名<input type="text" id="ed-stn-zh" value="${escapeAttr(st.localisedName.zh)}" /></label>
                <label>英文站名<input type="text" id="ed-stn-en" value="${escapeAttr(st.localisedName.en)}" /></label>
            </div>
            <div class="row-2">
                <label>中文副名（可選）<input type="text" id="ed-stn-sec-zh" placeholder="如：（只限賽馬日）" value="${escapeAttr(st.localisedSecondaryName?.zh || '')}" /></label>
                <label>英文副名（可選）<input type="text" id="ed-stn-sec-en" placeholder="如：(Racing Day Only)" value="${escapeAttr(st.localisedSecondaryName?.en || '')}" /></label>
            </div>
            <div class="row-2">
                <label>車站圖示（顯示於站名外側）<select id="ed-stn-facility">${stnFacOpts}</select></label>
                <div style="display:flex;align-items:flex-end;">
                    <button type="button" id="btn-set-cur" class="btn-sm ${isCurrent ? 'btn-accent' : ''}" style="width:100%;">${isCurrent ? '已設為當前站' : '設為當前站'}</button>
                </div>
            </div>
            <div class="row-actions">
                <label class="inline-chk"><input type="checkbox" id="ed-stn-nr" ${st.special?.intercityTerminal ? 'checked' : ''} /> 城際鐵路站 (NR)</label>
                <label class="inline-chk"><input type="checkbox" id="ed-stn-show-dest" ${st.special?.showInDest ? 'checked' : ''} /> 方向指示獨立顯示</label>
                <label class="inline-chk"><input type="checkbox" id="ed-stn-prompt-city" ${promptToCity ? 'checked' : ''} /> 提示旅客前往市區</label>
            </div>
            ${promptToCity ? `
                <div class="sub-card" id="city-dirs-box">
                    <div class="sub-head">
                        <span>往邊個方向係「往市區」（可多選）</span>
                        ${termStations.length ? '<button type="button" id="btn-apply-city-dirs" class="btn-xs" title="同步套用至其他已剔選「提示前往市區」嘅車站">套用至同組站</button>' : ''}
                    </div>
                    <div class="stn-chips" style="max-height:none;margin-top:6px;">
                        ${termStations.map(t => {
                            const checked = toCityDirs.includes(t.id);
                            const isSelf = t.id === id;
                            return `<label class="inline-chk stn-chip ${checked ? 'active' : ''}" style="cursor:${isSelf ? 'not-allowed' : 'pointer'};${isSelf ? 'opacity:0.45;' : ''}">
                                <input type="checkbox" class="ed-city-dir" value="${escapeAttr(t.id)}" ${checked ? 'checked' : ''} ${isSelf ? 'disabled' : ''} />
                                <span>往 ${escapeAttr(t.zh)} 方向</span>
                            </label>`;
                        }).join('')}
                    </div>
                </div>
            ` : ''}
            <div class="row-actions">
                <button type="button" id="btn-stn-up" class="btn-sm">↑ 上移</button>
                <button type="button" id="btn-stn-down" class="btn-sm">↓ 下移</button>
                <button type="button" id="btn-stn-add-after" class="btn-sm">+ 後面加一站</button>
                <button type="button" id="btn-stn-del" class="btn-sm btn-danger">刪除車站</button>
            </div>

            <div class="sub-card">
                <div class="sub-head">
                    <span>同站轉乘路線 (${direct.length})</span>
                    <button type="button" id="btn-add-direct" class="btn-xs">+ 新增轉乘</button>
                </div>
                <div id="direct-lines-list"></div>
            </div>

            <div class="sub-card">
                <div class="sub-head">
                    <label class="inline-chk"><input type="checkbox" id="ed-osi-enable" ${osi ? 'checked' : ''} /> 站外／通道轉乘 (OSI)</label>
                </div>
                <div id="osi-body" style="display:${osi ? 'block' : 'none'}">
                    <div class="row-2" style="margin-top:6px;">
                        <label>轉乘站中文名<input type="text" id="ed-osi-zh" value="${escapeAttr(osi?.name?.[0] || '')}" /></label>
                        <label>轉乘站英文名<input type="text" id="ed-osi-en" value="${escapeAttr(osi?.name?.[1] || '')}" /></label>
                    </div>
                    <label class="inline-chk" style="margin:6px 0;">
                        <input type="checkbox" id="ed-osi-paid" ${st.transfer?.paid_area !== false ? 'checked' : ''} />
                        閘內通道（實線；未勾選為虛線）
                    </label>
                    <label class="inline-chk" style="margin:6px 0;">
                        <input type="checkbox" id="ed-osi-name-above" ${osi?.nameAbove ? 'checked' : ''} />
                        連接站名擺上面
                    </label>
                    <div class="sub-head" style="margin-top:4px;">
                        <span>通道轉乘路線 (${osi?.lines?.length || 0})</span>
                        <button type="button" id="btn-add-osi" class="btn-xs">+ 新增路線</button>
                    </div>
                    <div id="osi-lines-list"></div>
                </div>
            </div>
        `;

        $('#ed-stn-facility').value = st.facility || '';
        const commitStation = () => {
            st.localisedName.zh = $('#ed-stn-zh').value;
            st.localisedName.en = $('#ed-stn-en').value;
            const sz = $('#ed-stn-sec-zh').value.trim();
            const se = $('#ed-stn-sec-en').value.trim();
            if (sz || se) st.localisedSecondaryName = { zh: sz, en: se };
            else delete st.localisedSecondaryName;
            st.facility = $('#ed-stn-facility').value || '';
            st.special.intercityTerminal = $('#ed-stn-nr').checked;
            if ($('#ed-stn-show-dest').checked) st.special.showInDest = true;
            else delete st.special.showInDest;

            const wasPrompt = Boolean(st.special.promptToCity);
            const nowPrompt = $('#ed-stn-prompt-city').checked;
            if (nowPrompt) {
                st.special.promptToCity = true;
                if (!wasPrompt && (!Array.isArray(st.special.toCityDirs) || st.special.toCityDirs.length === 0)) {
                    const existing = Object.values(state.param.stn_list).find(
                        s => s?.special?.promptToCity && Array.isArray(s.special.toCityDirs) && s.special.toCityDirs.length > 0
                    );
                    const inherited = existing ? existing.special.toCityDirs.filter(tid => tid !== id) : [];
                    if (inherited.length) {
                        st.special.toCityDirs = inherited;
                    } else {
                        const nonSelfTerms = termStations.filter(t => t.id !== id);
                        if (nonSelfTerms.length) st.special.toCityDirs = [nonSelfTerms[nonSelfTerms.length - 1].id];
                    }
                }
            } else {
                delete st.special.promptToCity;
                delete st.special.toCityDirs;
            }
            setParam(state.param);
        };
        ['#ed-stn-zh', '#ed-stn-en', '#ed-stn-sec-zh', '#ed-stn-sec-en', '#ed-stn-facility', '#ed-stn-nr', '#ed-stn-show-dest', '#ed-stn-prompt-city'].forEach(sel => {
            $(sel).addEventListener('change', commitStation);
        });
        if (promptToCity) {
            $$('.ed-city-dir').forEach(cb => {
                cb.onchange = () => {
                    const nextDirs = $$('.ed-city-dir:checked').map(el => el.value);
                    if (nextDirs.length) st.special.toCityDirs = nextDirs;
                    else delete st.special.toCityDirs;
                    setParam(state.param);
                };
            });
            const btnSyncCity = $('#btn-apply-city-dirs');
            if (btnSyncCity) {
                btnSyncCity.onclick = () => {
                    const baseDirs = st.special.toCityDirs || [];
                    Object.keys(state.param.stn_list).forEach(sid => {
                        if (sid === 'linestart' || sid === 'lineend' || sid === id) return;
                        const s = state.param.stn_list[sid];
                        if (!s?.special?.promptToCity) return;
                        const filtered = baseDirs.filter(tid => tid !== sid);
                        if (filtered.length) s.special.toCityDirs = filtered;
                        else delete s.special.toCityDirs;
                    });
                    setParam(state.param);
                    showToast('已同步「往市區」方向至各相關車站');
                };
            }
        }

        $('#btn-set-cur').onclick = () => {
            state.param.current_stn_idx = isCurrent ? '' : id;
            setParam(state.param);
        };
        $('#btn-stn-up').onclick = () => moveLinearStation(id, -1);
        $('#btn-stn-down').onclick = () => moveLinearStation(id, 1);
        $('#btn-stn-add-after').onclick = () => insertStationAfter(id);
        $('#btn-stn-del').onclick = () => deleteLinearStation(id);

        renderTransferLinesEditor('#direct-lines-list', direct, false);
        $('#btn-add-direct').onclick = () => {
            direct.push({ theme: ['custom', 'swl', '#8ec007', '#ffffff'], name: ['星湖綫', 'Shing Wu Line'] });
            setParam(state.param);
        };

        $('#ed-osi-enable').onchange = e => {
            if (e.target.checked) {
                if (!st.transfer.groups[1]) {
                    st.transfer.groups[1] = {
                        name: ['轉乘站', 'Transfer Stn'],
                        lines: [{ theme: ['custom', 'tos', '#ee9b33', '#ffffff'], name: ['都城綫', 'To Shing Line'] }],
                    };
                }
            } else {
                st.transfer.groups = [st.transfer.groups[0]];
            }
            setParam(state.param);
        };
        if (osi) {
            $('#ed-osi-zh').onchange = () => {
                osi.name[0] = $('#ed-osi-zh').value;
                setParam(state.param);
            };
            $('#ed-osi-en').onchange = () => {
                osi.name[1] = $('#ed-osi-en').value;
                setParam(state.param);
            };
            $('#ed-osi-paid').onchange = () => {
                st.transfer.paid_area = $('#ed-osi-paid').checked;
                setParam(state.param);
            };
            $('#ed-osi-name-above').onchange = () => {
                if ($('#ed-osi-name-above').checked) osi.nameAbove = true;
                else delete osi.nameAbove;
                setParam(state.param);
            };
            $('#btn-add-osi').onclick = () => {
                osi.lines.push({ theme: ['custom', 'cr', '#123254', '#ffffff'], name: ['城際鐵路', 'Intercity Rail'], facility: 'nr' });
                setParam(state.param);
            };
            renderTransferLinesEditor('#osi-lines-list', osi.lines, true);
        }
    }

    function contrastInk(hex) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return '#ffffff';
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return r * 0.299 + g * 0.587 + b * 0.114 > 165 ? '#132647' : '#ffffff';
    }

    let linePickerCallback = null;
    let linePickerCat = 'hk';

    function renderLinePickerBody() {
        const modal = $('#line-picker-modal');
        if (!modal) return;
        const body = $('#lp-body');
        const q = ($('#lp-search')?.value || '').trim().toLowerCase();
        const all = global.VRMG_PRESETS.LINE_PALETTE || [];

        const matches = item => {
            if (!q) return true;
            return (
                item.zh.toLowerCase().includes(q) ||
                item.en.toLowerCase().includes(q) ||
                (item.abbr || item.id).toLowerCase().includes(q)
            );
        };

        const hkList = all.filter(x => x.category === 'hk' && matches(x));
        const toshList = all.filter(x => x.category === 'tosh' && matches(x));
        if ($('#lp-cnt-hk')) $('#lp-cnt-hk').textContent = `(${hkList.length})`;
        if ($('#lp-cnt-tosh')) $('#lp-cnt-tosh').textContent = `(${toshList.length})`;

        modal.querySelectorAll('.lp-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.cat === linePickerCat);
        });

        const buildGrid = items => {
            const grid = document.createElement('div');
            grid.className = 'lp-grid';
            items.forEach(item => {
                const abbr = item.abbr || item.id.toUpperCase();
                const ink = contrastInk(item.color);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lp-card';
                btn.style.borderLeftColor = item.color;
                btn.title = `${abbr} · ${item.zh} (${item.en})`;
                btn.innerHTML = `
                    <span class="lp-abbr" style="background:${item.color};color:${ink};">${escapeAttr(abbr)}</span>
                    <span class="lp-meta">
                        <span class="lp-zh">${escapeAttr(item.zh)}</span>
                        <span class="lp-en">${escapeAttr(item.en)}</span>
                    </span>
                `;
                btn.onclick = () => {
                    const cb = linePickerCallback;
                    closeLinePicker();
                    if (cb) cb(item);
                };
                grid.appendChild(btn);
            });
            return grid;
        };

        body.innerHTML = '';
        if (q) {
            const groups =
                linePickerCat === 'hk'
                    ? [
                          { title: '香港', items: hkList },
                          { title: '虛擬 Minecraft（都城）', items: toshList },
                      ]
                    : [
                          { title: '虛擬 Minecraft（都城）', items: toshList },
                          { title: '香港', items: hkList },
                      ];
            let shown = 0;
            groups.forEach(g => {
                if (!g.items.length) return;
                shown += g.items.length;
                const sec = document.createElement('div');
                sec.innerHTML = `<div class="lp-group-title">${g.title} (${g.items.length})</div>`;
                sec.appendChild(buildGrid(g.items));
                body.appendChild(sec);
            });
            if (!shown) {
                body.innerHTML = `<div class="lp-empty">找不到符合「${escapeAttr(q)}」嘅路線</div>`;
            }
        } else {
            const activeItems = linePickerCat === 'hk' ? hkList : toshList;
            if (!activeItems.length) {
                body.innerHTML = `<div class="lp-empty">暫無路線資料</div>`;
            } else {
                body.appendChild(buildGrid(activeItems));
            }
        }
    }

    function openLinePicker(currentIdOrName, onPick) {
        const modal = $('#line-picker-modal');
        if (!modal) return;
        linePickerCallback = onPick;
        const all = global.VRMG_PRESETS.LINE_PALETTE || [];
        const matched = all.find(
            x =>
                x.id === currentIdOrName ||
                (x.abbr && x.abbr.toLowerCase() === String(currentIdOrName || '').toLowerCase())
        );
        if (matched?.category) linePickerCat = matched.category;
        if ($('#lp-search')) $('#lp-search').value = '';
        renderLinePickerBody();
        modal.style.display = 'flex';
        setTimeout(() => $('#lp-search')?.focus(), 20);
    }

    function closeLinePicker() {
        const modal = $('#line-picker-modal');
        if (modal) modal.style.display = 'none';
        linePickerCallback = null;
    }

    function initLinePickerModal() {
        const modal = $('#line-picker-modal');
        if (!modal) return;
        modal.querySelectorAll('.lp-tab').forEach(btn => {
            btn.onclick = () => {
                linePickerCat = btn.dataset.cat;
                renderLinePickerBody();
            };
        });
        $('#lp-search')?.addEventListener('input', renderLinePickerBody);
        $('#lp-close')?.addEventListener('click', closeLinePicker);
        modal.addEventListener('click', e => {
            if (e.target === modal) closeLinePicker();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modal.style.display === 'flex') closeLinePicker();
        });
    }

    let presetPickerCat = 'all';

    function loadPresetByKey(key) {
        const target = getPresetMap()[key];
        if (!target) return false;
        if ($('#sel-preset')) $('#sel-preset').value = key;
        state.selectedStnId = '';
        state.lastUseU = null;
        const catEntry = (global.VRMG_PRESETS.PRESET_CATALOG || []).find(c => c.id === key);
        const nextStyle = target.styleSystem || (catEntry?.category === 'hk' ? 'mtr' : state.param.styleSystem);
        setParam({ ...target, styleSystem: nextStyle });
        showToast(`已載入範本：${target.line_name[0]}`);
        return true;
    }

    function loadRandomShijingRoute() {
        const rnd = global.VRMG_PRESETS.buildRandomShijingPreset();
        if (!rnd) return;
        if ($('#sel-preset')) $('#sel-preset').value = '';
        state.selectedStnId = '';
        state.lastUseU = null;
        setParam({ ...rnd, styleSystem: state.param.styleSystem || 'mtr' });
        showToast(`已創建新路線：${rnd.line_name[0]}（${rnd.layout.mode === 'u' ? 'U 型' : '直式'} · ${rnd.theme[2]}）`);
    }

    function renderPresetPickerBody() {
        const modal = $('#preset-picker-modal');
        if (!modal) return;
        const body = $('#pp-body');
        const q = ($('#pp-search')?.value || '').trim().toLowerCase();
        const catalog = global.VRMG_PRESETS.PRESET_CATALOG || [];

        const matches = item => {
            if (!q) return true;
            return (
                item.zh.toLowerCase().includes(q) ||
                item.en.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q) ||
                (item.dirZh && item.dirZh.toLowerCase().includes(q)) ||
                (item.dirEn && item.dirEn.toLowerCase().includes(q))
            );
        };

        const hkList = catalog.filter(x => x.category === 'hk' && matches(x));
        const toshList = catalog.filter(x => x.category === 'tosh' && matches(x));
        const allList = hkList.concat(toshList);
        if ($('#pp-cnt-all')) $('#pp-cnt-all').textContent = `(${allList.length})`;
        if ($('#pp-cnt-hk')) $('#pp-cnt-hk').textContent = `(${hkList.length})`;
        if ($('#pp-cnt-tosh')) $('#pp-cnt-tosh').textContent = `(${toshList.length})`;

        modal.querySelectorAll('.pp-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.cat === presetPickerCat);
        });

        const activeSelId = $('#sel-preset')?.value || '';
        const buildGrid = items => {
            const grid = document.createElement('div');
            grid.className = 'pp-grid';
            items.forEach(item => {
                const col = item.preset.theme?.[2] || '#378abc';
                const ink = contrastInk(col);
                const isActive = Boolean(activeSelId === item.id && state.param.line_name?.[0] === item.zh);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pp-card' + (isActive ? ' active' : '');
                btn.dataset.presetId = item.id;
                btn.style.borderLeftColor = col;
                btn.innerHTML = `
                    <span class="lp-abbr" style="background:${col};color:${ink};">${escapeAttr(item.code)}</span>
                    <span class="lp-meta">
                        <span class="pp-title-row">
                            <span class="lp-zh">${escapeAttr(item.zh)}</span>
                            ${item.dirZh ? `<span class="pp-dir-tag">${escapeAttr(item.dirZh)}</span>` : ''}
                        </span>
                        <span class="lp-en">${escapeAttr(item.en)}${item.dirEn ? ` (${escapeAttr(item.dirEn)})` : ''}</span>
                        <span class="pp-submeta">${item.stnCount} 站 · ${escapeAttr(item.layoutTag)}</span>
                    </span>
                `;
                btn.onclick = () => {
                    closePresetPicker();
                    loadPresetByKey(item.id);
                };
                grid.appendChild(btn);
            });
            return grid;
        };

        body.innerHTML = '';
        const sections =
            presetPickerCat === 'hk'
                ? [{ title: '香港路線範本', items: hkList }]
                : presetPickerCat === 'tosh'
                  ? [{ title: '都城 · 虛擬 Minecraft 路線範本', items: toshList }]
                  : [
                        { title: '香港路線範本', items: hkList },
                        { title: '都城 · 虛擬 Minecraft 路線範本', items: toshList },
                    ];

        let shown = 0;
        sections.forEach(sec => {
            if (!sec.items.length) return;
            shown += sec.items.length;
            const wrap = document.createElement('div');
            wrap.innerHTML = `<div class="lp-group-title">${sec.title} (${sec.items.length})</div>`;
            wrap.appendChild(buildGrid(sec.items));
            body.appendChild(wrap);
        });
        if (!shown) {
            body.innerHTML = `<div class="lp-empty">找不到符合「${escapeAttr(q)}」嘅範本路線</div>`;
        }
    }

    function openPresetPicker() {
        const modal = $('#preset-picker-modal');
        if (!modal) return;
        if ($('#pp-search')) $('#pp-search').value = '';
        renderPresetPickerBody();
        modal.style.display = 'flex';
        setTimeout(() => $('#pp-search')?.focus(), 20);
    }

    function closePresetPicker() {
        const modal = $('#preset-picker-modal');
        if (modal) modal.style.display = 'none';
    }

    function initPresetPickerModal() {
        const modal = $('#preset-picker-modal');
        if (!modal) return;
        $('#btn-preset-picker')?.addEventListener('click', openPresetPicker);
        modal.querySelectorAll('.pp-tab').forEach(btn => {
            btn.onclick = () => {
                presetPickerCat = btn.dataset.cat;
                renderPresetPickerBody();
            };
        });
        $('#pp-search')?.addEventListener('input', renderPresetPickerBody);
        $('#pp-close')?.addEventListener('click', closePresetPicker);
        $('#btn-create-random-route')?.addEventListener('click', () => {
            closePresetPicker();
            loadRandomShijingRoute();
        });
        modal.addEventListener('click', e => {
            if (e.target === modal) closePresetPicker();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modal.style.display === 'flex') closePresetPicker();
        });
    }

    function buildIconOptionsHtml() {
        return [
            ['', '無圖示'],
            ['hsr', '高鐵 (hsr)'],
            ['railway', '國鐵 (railway)'],
            ['nr', '城際 NR (nr)'],
            ['airport', '機場 (airport)'],
            ['lightrail', '輕鐵 (lightrail)'],
            ['disney', '迪士尼 (disney)'],
            ['np360', '纜車 (np360)'],
            ['ferry', '渡輪 (ferry)'],
            ['bus', '巴士 (bus)'],
            ...Object.keys(state.assets.icons)
                .filter(k => !['hsr', 'railway', 'nr', 'airport', 'lightrail', 'disney', 'np360', 'ferry', 'bus'].includes(k))
                .map(k => [k, `自訂: ${k}`]),
        ]
            .map(([v, l]) => `<option value="${v}">${l}</option>`)
            .join('');
    }

    function renderTransferLinesEditor(containerSel, linesArr, isOsi) {
        const box = $(containerSel);
        box.innerHTML = '';
        const iconOpts = buildIconOptionsHtml();

        linesArr.forEach((ln, idx) => {
            const row = document.createElement('div');
            row.className = 'tr-row';
            const curCode = ln.theme?.[1] ? String(ln.theme[1]).toUpperCase() : '';
            const curZh = ln.name?.[0] || '';
            row.innerHTML = `
                <div class="tr-top">
                    <button type="button" class="tr-preset-btn" title="開啟路線色碼庫視窗">
                        <span>快速套用預設路線${curZh ? `（${escapeAttr(curCode ? `${curCode} · ${curZh}` : curZh)}）` : ''}</span>
                        <span>▾</span>
                    </button>
                    <button type="button" class="btn-xs btn-danger tr-del">✕</button>
                </div>
                <div class="tr-fields">
                    <input type="color" class="tr-color" value="${ln.theme?.[2] || '#378abc'}" title="路線顏色" />
                    <input type="text" class="tr-zh" value="${escapeAttr(ln.name?.[0] || '')}" placeholder="中文線名" />
                    <input type="text" class="tr-en" value="${escapeAttr(ln.name?.[1] || '')}" placeholder="英文線名" />
                </div>
                <div class="tr-fields" style="margin-top:4px;">
                    <select class="tr-icon">${iconOpts}</select>
                </div>
                <div class="row-actions" style="margin-top:2px;">
                    <label class="inline-chk"><input type="checkbox" class="tr-notick" ${ln.noTick ? 'checked' : ''} /> 隱藏色條（僅圖示）</label>
                    <label class="inline-chk"><input type="checkbox" class="tr-show-dest" ${ln.showInDest ? 'checked' : ''} /> 須在方向指示單獨顯示</label>
                </div>
            `;
            row.querySelector('.tr-icon').value = ln.facility || '';
            row.querySelector('.tr-preset-btn').onclick = () => {
                openLinePicker(ln.theme?.[1], found => {
                    ln.theme = ['custom', found.id, found.color, found.fg];
                    ln.name = [found.zh, found.en];
                    if (found.facility) ln.facility = found.facility;
                    else delete ln.facility;
                    setParam(state.param);
                });
            };
            row.querySelector('.tr-color').onchange = e => {
                ln.theme[2] = e.target.value;
                setParam(state.param);
            };
            row.querySelector('.tr-zh').onchange = e => {
                ln.name[0] = e.target.value;
                setParam(state.param);
            };
            row.querySelector('.tr-en').onchange = e => {
                ln.name[1] = e.target.value;
                setParam(state.param);
            };
            row.querySelector('.tr-icon').onchange = e => {
                if (e.target.value) ln.facility = e.target.value;
                else delete ln.facility;
                setParam(state.param);
            };
            row.querySelector('.tr-notick').onchange = e => {
                if (e.target.checked) ln.noTick = true;
                else delete ln.noTick;
                setParam(state.param);
            };
            row.querySelector('.tr-show-dest').onchange = e => {
                if (e.target.checked) ln.showInDest = true;
                else delete ln.showInDest;
                setParam(state.param);
            };
            row.querySelector('.tr-del').onclick = () => {
                linesArr.splice(idx, 1);
                if (isOsi && linesArr.length === 0) {
                    const st = state.param.stn_list[state.selectedStnId];
                    st.transfer.groups = [st.transfer.groups[0]];
                }
                setParam(state.param);
            };
            box.appendChild(row);
        });
    }

    function moveLinearStation(stnId, delta) {
        const list = state.param.stn_list;
        const st = list[stnId];
        if (!st || st.parents.length !== 1 || st.children.length !== 1) {
            showToast('分叉節點請直接於 JSON 頁籤調整連接關係', true);
            return;
        }
        const prevId = st.parents[0];
        const nextId = st.children[0];
        if (delta < 0 && prevId !== 'linestart' && list[prevId].parents.length === 1 && list[prevId].children.length === 1) {
            const pprev = list[prevId].parents[0];
            list[pprev].children = list[pprev].children.map(c => (c === prevId ? stnId : c));
            st.parents = [pprev];
            st.children = [prevId];
            list[prevId].parents = [stnId];
            list[prevId].children = [nextId];
            list[nextId].parents = list[nextId].parents.map(p => (p === stnId ? prevId : p));
            setParam(state.param);
        } else if (delta > 0 && nextId !== 'lineend' && list[nextId].parents.length === 1 && list[nextId].children.length === 1) {
            const nnext = list[nextId].children[0];
            list[prevId].children = list[prevId].children.map(c => (c === stnId ? nextId : c));
            list[nextId].parents = [prevId];
            list[nextId].children = [stnId];
            st.parents = [nextId];
            st.children = [nnext];
            list[nnext].parents = list[nnext].parents.map(p => (p === nextId ? stnId : p));
            setParam(state.param);
        }
    }

    function insertStationAfter(stnId) {
        const list = state.param.stn_list;
        const st = list[stnId];
        if (!st || st.children.length !== 1) {
            showToast('分叉站後方請透過 JSON 新增', true);
            return;
        }
        const nextId = st.children[0];
        const newId = 'stn_' + Date.now().toString(36).slice(-5);
        list[newId] = {
            localisedName: { zh: '新車站', en: 'New Station' },
            parents: [stnId],
            children: [nextId],
            special: { intercityTerminal: false, noServiceType: null },
            facility: '',
            transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
        };
        st.children = [newId];
        list[nextId].parents = list[nextId].parents.map(p => (p === stnId ? newId : p));
        state.selectedStnId = newId;
        setParam(state.param);
    }

    function deleteLinearStation(stnId) {
        const list = state.param.stn_list;
        const st = list[stnId];
        if (!st || st.parents.length !== 1 || st.children.length !== 1) {
            showToast('無法直接刪除此分叉車站', true);
            return;
        }
        const prevId = st.parents[0];
        const nextId = st.children[0];
        if (prevId === 'linestart' && nextId === 'lineend') {
            showToast('至少需保留一個車站', true);
            return;
        }
        list[prevId].children = list[prevId].children.map(c => (c === stnId ? nextId : c));
        list[nextId].parents = list[nextId].parents.map(p => (p === stnId ? prevId : p));
        delete list[stnId];
        if (state.param.current_stn_idx === stnId) state.param.current_stn_idx = '';
        state.selectedStnId = prevId !== 'linestart' ? prevId : nextId;
        setParam(state.param);
    }

    function escapeAttr(str) {
        return String(str || '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
    }

    function switchTab(tabName) {
        $$('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
        $$('.tab-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tabName));
    }

    function updateAssetBadges() {
        const iconPreview = $('#icons-preview');
        if (iconPreview) {
            const allKeys = new Set([
                ...Object.keys(global.VRMG_PRESETS.DEFAULT_ICON_SVGS),
                ...Object.keys(state.assets.icons),
            ]);
            iconPreview.innerHTML = '';
            allKeys.forEach(k => {
                const src =
                    state.assets.icons[k] ||
                    'data:image/svg+xml;charset=utf-8,' +
                        encodeURIComponent(global.VRMG_PRESETS.DEFAULT_ICON_SVGS[k].replaceAll('CURRENT_INK', '#123254'));
                const item = document.createElement('div');
                item.className = 'asset-chip';
                item.innerHTML = `<img src="${src}" alt="${k}" /><span>${k}${state.assets.icons[k] ? ' (自訂)' : ''}</span>`;
                iconPreview.appendChild(item);
            });
        }
        const arrowPreview = $('#arrows-preview');
        if (arrowPreview) {
            const allKeys = new Set(['left', 'right', 'back', ...Object.keys(state.assets.arrows)]);
            arrowPreview.innerHTML = '';
            allKeys.forEach(k => {
                const src =
                    state.assets.arrows[k] ||
                    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(global.VRMG_PRESETS.DEFAULT_ARROW_SVGS[k]);
                const item = document.createElement('div');
                item.className = 'asset-chip dark';
                item.innerHTML = `<img src="${src}" alt="${k}" /><span>${k}${state.assets.arrows[k] ? ' (自訂)' : ''}</span>`;
                arrowPreview.appendChild(item);
            });
        }
        const bundled = global.VRMG_BUNDLED_FONTS || {};
        const webManifest = global.VRMG_WEB_FONT_MANIFEST || {};
        const hasDfp = Boolean(bundled.dfplisong || webManifest.dfplisong);
        const hasDefaultSerif = Boolean(hasDfp || bundled.sourceHanSerif || webManifest.sourceHanSerif);
        const hasMtrSung = Boolean(bundled.mtrsung || webManifest.mtrsung);
        const defaultName = webManifest.dfplisong?.shortLabel
            ? webManifest.dfplisong.shortLabel
            : Boolean(bundled.sourceHanSerif || webManifest.sourceHanSerif) && !hasDfp
              ? '思源宋體 Medium'
              : '經典宋體';
        const fz = $('#font-zh-status');
        const fe = $('#font-en-status');
        if (fz) {
            fz.textContent = state.assets.fonts.zhDataUrl
                ? `已自訂：${state.assets.fonts.zhName}`
                : hasDefaultSerif && hasMtrSung
                  ? `已內建（${defaultName} / MTRSung）`
                  : '使用系統字體';
        }
        if (fe) {
            fe.textContent = state.assets.fonts.enDataUrl
                ? `已自訂：${state.assets.fonts.enName}`
                : hasMtrSung
                  ? '已內建（MTRSung）'
                  : '使用系統字體';
        }
    }

    function autoSyncArrowSide(plat) {
        if (!plat) return;
        const type = plat.arrowType || 'angle';
        if (type === 'angle') {
            const deg = ((Number(plat.arrowAngle ?? 180) % 360) + 360) % 360;
            if (deg > 90 && deg < 270) plat.arrowSide = 'left';
            else if (deg < 90 || deg > 270) plat.arrowSide = 'right';
        } else if (type.endsWith('-left')) {
            plat.arrowSide = 'left';
        } else if (type.endsWith('-right')) {
            plat.arrowSide = 'right';
        }
    }

    function setupArrowDial() {
        const dial = $('#arrow-dial');
        if (!dial) return;
        let dragging = false;

        const updateFromPointer = clientX => e => {
            const rect = dial.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
            let deg = ((rad * 180) / Math.PI + 360) % 360;
            // Snap gently to multiples of 45 deg when within 9 deg
            const nearest45 = Math.round(deg / 45) * 45;
            if (Math.abs(deg - nearest45) < 9) deg = nearest45 % 360;
            state.param.platform.arrowType = 'angle';
            state.param.platform.arrowAngle = Math.round(deg);
            autoSyncArrowSide(state.param.platform);
            setParam(state.param);
        };

        dial.addEventListener('pointerdown', e => {
            dragging = true;
            dial.setPointerCapture(e.pointerId);
            updateFromPointer()(e);
        });
        dial.addEventListener('pointermove', e => {
            if (dragging) updateFromPointer()(e);
        });
        dial.addEventListener('pointerup', () => {
            dragging = false;
        });
    }

    function bindEvents() {
        $$('.tab-btn').forEach(btn => {
            btn.onclick = () => switchTab(btn.dataset.tab);
        });

        setupArrowDial();

        $$('.dial-snap-btn').forEach(btn => {
            btn.onclick = () => {
                state.param.platform.arrowType = 'angle';
                state.param.platform.arrowAngle = Number(btn.dataset.angle);
                autoSyncArrowSide(state.param.platform);
                setParam(state.param);
            };
        });

        $$('.arrow-pattern-btn').forEach(btn => {
            btn.onclick = () => {
                state.param.platform.arrowType = btn.dataset.ptype;
                autoSyncArrowSide(state.param.platform);
                setParam(state.param);
            };
        });

        const btnApp = $('#btn-toggle-appendix');
        if (btnApp) {
            btnApp.onclick = () => {
                const panel = $('#tech-appendix');
                if (!panel) return;
                const open = panel.style.display === 'none';
                panel.style.display = open ? 'block' : 'none';
                const chev = $('#appendix-chevron');
                if (chev) chev.textContent = open ? '收起 ▴' : '顯示 ▾';
            };
        }

        const mainBody = $('.main-body');
        const setSidebarCollapsed = collapsed => {
            if (!mainBody) return;
            mainBody.classList.toggle('sidebar-collapsed', collapsed);
            requestAnimationFrame(applyZoom);
        };
        const btnHideSidebar = $('#btn-hide-sidebar');
        const btnShowSidebar = $('#btn-show-sidebar');
        if (btnHideSidebar) btnHideSidebar.onclick = () => setSidebarCollapsed(true);
        if (btnShowSidebar) btnShowSidebar.onclick = () => setSidebarCollapsed(false);

        $$('.plat-quick-btn').forEach(btn => {
            btn.onclick = () => {
                const n = btn.dataset.num;
                const nums = state.param.platform.nums || [];
                const idx = nums.indexOf(n);
                if (idx >= 0) {
                    if (nums.length > 1) nums.splice(idx, 1);
                } else {
                    if (nums.length >= 4) nums.shift();
                    nums.push(n);
                }
                nums.sort((a, b) => Number(a) - Number(b));
                state.param.platform.nums = nums;
                setParam(state.param);
            };
        });

        $$('#style-switch .style-opt').forEach(btn => {
            btn.onclick = () => {
                const nextStyle = btn.dataset.style === 'kcrc' ? 'kcrc' : 'mtr';
                if (state.param.styleSystem === nextStyle) return;
                state.param.styleSystem = nextStyle;
                setParam(state.param);
                showToast(nextStyle === 'kcrc' ? '已切換至九廣鐵路 Style' : '已切換至港鐵 Style');
            };
        });

        $('#sel-preset').onchange = e => {
            loadPresetByKey(e.target.value);
        };

        $('#sel-zoom').onchange = e => {
            state.zoom = e.target.value;
            applyZoom();
        };
        window.addEventListener('resize', () => {
            fitStatusCurIndicator();
            if (state.zoom === 'fit' || state.zoom === 'fit-all') applyZoom();
        });

        const bind = (sel, fn, ev = 'change') => {
            const el = $(sel);
            if (el)
                el.addEventListener(ev, () => {
                    fn(el);
                    setParam(state.param);
                });
        };
        bind('#inp-line-zh', el => (state.param.line_name[0] = el.value));
        bind('#inp-line-en', el => (state.param.line_name[1] = el.value));
        bind('#inp-line-color', el => (state.param.theme[2] = el.value));
        bind('#inp-line-fg', el => (state.param.theme[3] = el.value));
        bind('#inp-header-color', el => (state.param.headerColor = el.value));
        bind('#inp-bg-color', el => (state.param.bgColor = el.value));

        bind('#sel-zh-font', el => {
            if (state.param.styleSystem !== 'kcrc') state.param.zhFont = el.value;
        });
        bind('#sel-header-mode', el => {
            state.param.headerMode = el.value;
            state.param.showTopLeftLineName = el.value === 'platform';
        });
        $$('#hdr-mode-grid .hdr-mode-card').forEach(card => {
            card.onclick = () => {
                const mode = card.dataset.mode;
                if (!mode || state.param.headerMode === mode) return;
                state.param.headerMode = mode;
                state.param.showTopLeftLineName = mode === 'platform';
                if ($('#sel-header-mode')) $('#sel-header-mode').value = mode;
                setParam(state.param);
            };
        });
        bind('#chk-topleft-name', el => (state.param.showTopLeftLineName = el.checked));

        bind('#inp-plat-nums', el => {
            const arr = el.value
                .split(/[,，/\s]+/)
                .map(s => s.trim())
                .filter(Boolean)
                .slice(0, 4);
            state.param.platform.nums = arr.length ? arr : ['1'];
        });
        bind('#sel-arrow-side', el => (state.param.platform.arrowSide = el.value));
        bind('#sel-arrow-type', el => {
            state.param.platform.arrowType = el.value;
            autoSyncArrowSide(state.param.platform);
        });
        bind('#sel-custom-arrow', el => (state.param.platform.customArrowKey = el.value));
        bind('#inp-plat-dest', el => (state.param.platform.customDest = el.value));

        bind('#sel-current-stn', el => (state.param.current_stn_idx = el.value));
        bind('#sel-direction', el => {
            state.param.direction = el.value;
            state.param.platform.destScope = el.value === 'none' ? 'all' : 'direction';
        });
        bind('#sel-current-pill-radius', el => (state.param.layout.currentPillRadius = el.value));
        const chkUpEl = $('#chk-upward-active');
        if (chkUpEl) {
            chkUpEl.addEventListener('change', () => {
                state.param.layout.upwardActive = chkUpEl.checked;
                setParam(state.param, false, { manualUpwardToggle: true });
            });
        }

        bind('#inp-canvas-w', el => (state.param.canvas.width = Number(el.value) || 1543));
        bind('#inp-canvas-h', el => (state.param.canvas.height = Number(el.value) || 3375));
        bind('#inp-canvas-count', el => (state.param.canvas.count = Number(el.value) || 1));

        bind('#sel-layout-mode', el => (state.param.layout.mode = el.value));
        bind('#inp-u-threshold', el => (state.param.layout.uThreshold = Number(el.value) || 18));
        bind('#inp-arch-count', el => (state.param.layout.archCount = Number(el.value) || 3));
        bind('#chk-strict-arch', el => (state.param.layout.strictArchNoCapsule = el.checked));
        bind('#sel-icon-side', el => (state.param.layout.iconSideMode = el.value));

        bind('#inp-illustrator', el => (state.param.meta.illustrator = el.value));
        bind('#inp-date', el => (state.param.meta.date = el.value));
        bind('#chk-show-legend', el => (state.param.meta.showLegend = el.checked));

        $('#btn-reset-canvas').onclick = () => {
            state.param.canvas.width = 1543;
            state.param.canvas.height = 3375;
            setParam(state.param);
        };

        $('#btn-apply-json').onclick = () => {
            try {
                const parsed = JSON.parse($('#json-editor').value);
                state.selectedStnId = '';
                state.lastUseU = null;
                setParam(parsed, true);
                $('#json-error').textContent = '';
                showToast('成功套用 JSON！');
            } catch (err) {
                $('#json-error').textContent = 'JSON 解析錯誤：' + err.message;
                showToast('JSON 格式有誤', true);
            }
        };
        $('#btn-format-json').onclick = () => {
            try {
                const parsed = JSON.parse($('#json-editor').value);
                $('#json-editor').value = JSON.stringify(parsed, null, 2);
                $('#json-error').textContent = '';
            } catch (err) {
                $('#json-error').textContent = 'JSON 解析錯誤：' + err.message;
            }
        };
        $('#btn-import-json-file').onclick = () => $('#file-json-import').click();
        $('#file-json-import').onchange = async e => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                const parsed = JSON.parse(await file.text());
                state.selectedStnId = '';
                state.lastUseU = null;
                setParam(parsed);
                showToast(`已匯入 ${file.name}`);
            } catch (err) {
                showToast('匯入失敗：' + err.message, true);
            }
            e.target.value = '';
        };
        $('#btn-export-json').onclick = () => {
            const name = global.VRMG_EXPORTER.sanitizeFilename(`${state.param.line_name[0]}_${state.param.line_name[1]}.json`);
            global.VRMG_EXPORTER.downloadBlob(name, new Blob([JSON.stringify(state.param, null, 2)], { type: 'application/json' }));
        };

        $('#btn-export-svg').onclick = async () => {
            const svg = state.lastRenderedSvgs[0];
            if (!svg) return;
            if (typeof global.VRMG_ENSURE_FONTS_READY === 'function') {
                await global.VRMG_ENSURE_FONTS_READY();
            }
            const name = global.VRMG_EXPORTER.sanitizeFilename(`${state.param.line_name[0]}_vertical.svg`);
            global.VRMG_EXPORTER.downloadBlob(name, new Blob([global.VRMG_EXPORTER.serializeSvg(svg)], { type: 'image/svg+xml' }));
        };
        $('#btn-export-png').onclick = async () => {
            const svg = state.lastRenderedSvgs[0];
            if (!svg) return;
            try {
                const blob = await global.VRMG_EXPORTER.svgToPngBlob(svg, 1);
                const name = global.VRMG_EXPORTER.sanitizeFilename(`${state.param.line_name[0]}_${state.param.canvas.width}x${state.param.canvas.height}.png`);
                global.VRMG_EXPORTER.downloadBlob(name, blob);
                showToast('PNG 匯出完成！');
            } catch (err) {
                showToast('PNG 匯出失敗：' + err.message, true);
            }
        };
        $('#btn-export-zip').onclick = async () => {
            const btn = $('#btn-export-zip');
            btn.disabled = true;
            try {
                await global.VRMG_EXPORTER.exportBatchAllStations(state.param, state.assets, 'png', 1, (cur, tot) => {
                    btn.textContent = `打包中 ${cur}/${tot}...`;
                });
                showToast('全站 PNG ZIP 下載完成！');
            } catch (err) {
                showToast('批次匯出失敗：' + err.message, true);
            } finally {
                btn.disabled = false;
                btn.textContent = '批次全站 ZIP';
            }
        };

        $('#btn-load-icons').onclick = () => $('#file-icons-input').click();
        $('#file-icons-input').onchange = async e => {
            const files = Array.from(e.target.files || []);
            let count = 0;
            for (const f of files) {
                if (!/\.(png|svg|jpe?g|webp)$/i.test(f.name)) continue;
                const dataUrl = await blobToDataUrl(f);
                const base = f.name.replace(/\.[^.]+$/, '').toLowerCase();
                state.assets.icons[f.name] = dataUrl;
                state.assets.icons[base] = dataUrl;
                count++;
            }
            saveCustomIconsArrows();
            updateAssetBadges();
            renderStationListAndEditor();
            renderAll();
            showToast(`已載入 ${count} 個圖示！`);
            e.target.value = '';
        };

        $('#btn-load-arrows').onclick = () => $('#file-arrows-input').click();
        $('#file-arrows-input').onchange = async e => {
            const files = Array.from(e.target.files || []);
            let count = 0;
            for (const f of files) {
                if (!/\.(png|svg|jpe?g|webp)$/i.test(f.name)) continue;
                const dataUrl = await blobToDataUrl(f);
                const base = f.name.replace(/\.[^.]+$/, '').toLowerCase();
                state.assets.arrows[base] = dataUrl;
                count++;
            }
            saveCustomIconsArrows();
            updateAssetBadges();
            syncControlsFromParam();
            renderAll();
            showToast(`已載入 ${count} 個箭嘴素材！`);
            e.target.value = '';
        };

        $('#btn-load-zh-font').onclick = () => $('#file-zh-font').click();
        $('#file-zh-font').onchange = async e => {
            const f = e.target.files?.[0];
            if (!f) return;
            const dataUrl = await blobToDataUrl(f);
            state.assets.fonts.zhDataUrl = dataUrl;
            state.assets.fonts.zhName = f.name;
            await saveFontToIDB('zh', dataUrl, f.name);
            updateAssetBadges();
            renderAll();
            showToast(`已內嵌中文字體：${f.name}`);
        };
        $('#btn-load-en-font').onclick = () => $('#file-en-font').click();
        $('#file-en-font').onchange = async e => {
            const f = e.target.files?.[0];
            if (!f) return;
            const dataUrl = await blobToDataUrl(f);
            state.assets.fonts.enDataUrl = dataUrl;
            state.assets.fonts.enName = f.name;
            await saveFontToIDB('en', dataUrl, f.name);
            updateAssetBadges();
            renderAll();
            showToast(`已內嵌英文字體：${f.name}`);
        };
    }

    function registerPageBundledFonts() {
        const bundled = global.VRMG_BUNDLED_FONTS || {};
        const webManifest = global.VRMG_WEB_FONT_MANIFEST || {};
        const specs = [
            { key: 'dfplisong', family: '華康儷中宋(P)', weight: '400', test: "400 40px '華康儷中宋(P)'" },
            { key: 'sourceHanSerif', family: 'Source Han Serif TC', weight: '500', test: "500 40px 'Source Han Serif TC'" },
            { key: 'mtrsung', family: 'MTRSung', weight: '400', test: "400 40px 'MTRSung'" },
            { key: 'mheihkMedium', family: 'MHeiHK', weight: '500', test: "500 40px 'MHeiHK'" },
            { key: 'mheihkBold', family: 'MHeiHK', weight: '700', test: "700 40px 'MHeiHK'" },
            { key: 'caseyKcrc', family: 'Casey KCRC', weight: '400', test: "400 40px 'Casey KCRC'" },
        ];

        const rules = [];
        const loads = [];
        specs.forEach(sp => {
            const src = bundled[sp.key] || webManifest[sp.key]?.path;
            if (!src) return;
            rules.push(`@font-face { font-family: '${sp.family}'; font-weight: ${sp.weight}; src: url('${src}'); font-display: swap; }`);
            if (document.fonts?.load) loads.push(document.fonts.load(sp.test));
        });
        if (!rules.length) return;

        let style = document.getElementById('vrmg-bundled-page-fonts');
        if (!style) {
            style = document.createElement('style');
            style.id = 'vrmg-bundled-page-fonts';
            document.head.appendChild(style);
        }
        style.textContent = rules.join('\n');

        const refit = () => state.lastRenderedSvgs.forEach(s => global.VRMG_RENDERER.applyExactTextFits(s));
        if (loads.length) {
            Promise.allSettled(loads).then(refit);
        } else if (document.fonts?.ready) {
            document.fonts.ready.then(refit);
        }

        // On HTTP(S) web deployments, fetch WOFF2s into Data URLs once so PNG/SVG/ZIP exports stay 100% self-contained
        if (!global.VRMG_ENSURE_FONTS_READY) {
            let readyPromise = null;
            global.VRMG_ENSURE_FONTS_READY = () => {
                if (readyPromise) return readyPromise;
                const keysToFetch = specs.map(s => s.key).filter(k => !bundled[k] && webManifest[k]?.path);
                if (!keysToFetch.length || (location.protocol !== 'http:' && location.protocol !== 'https:')) {
                    readyPromise = Promise.resolve();
                    return readyPromise;
                }
                readyPromise = Promise.allSettled(
                    keysToFetch.map(async k => {
                        const res = await fetch(webManifest[k].path);
                        if (!res.ok) return;
                        bundled[k] = await blobToDataUrl(await res.blob());
                    })
                ).then(() => {
                    updateAssetBadges();
                    refit();
                });
                return readyPromise;
            };
        }
    }

    function init() {
        registerPageBundledFonts();
        loadSavedAssets();
        let initial = global.VRMG_PRESETS.PRESET_SHING_WU;
        const qp = new URLSearchParams(location.search).get('preset');
        const map = getPresetMap();
        if (qp && map[qp]) {
            initial = map[qp];
        } else {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) initial = JSON.parse(saved);
            } catch (_) {}
        }
        bindEvents();
        initLinePickerModal();
        initPresetPickerModal();
        if (qp && $('#sel-preset')) $('#sel-preset').value = qp;
        updateAssetBadges();
        setParam(initial);
        tryAutoloadFromHttpFolders();
    }

    document.addEventListener('DOMContentLoaded', init);
})(window);
