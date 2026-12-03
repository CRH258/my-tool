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
        lastDir: null,
        lastCurStn: null,
        lastStyleSystem: null,
        railCanvas: { width: 1543, height: 3375 },
        busSelectedVariant: 0,
        autoDualPlat: false,
        prevSinglePlatNums: null,
        selectedStnId: '',
        zoom: 'fit',
        nodeZoom: 'fit',
        nodeLastZoom: 1,
        nodeExpanded: false,
        sidingPick: null,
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
        citybus_85_north: global.VRMG_PRESETS.PRESET_CITYBUS_85_NORTH,
        citybus_85_south: global.VRMG_PRESETS.PRESET_CITYBUS_85_SOUTH,
        citybus_b14: global.VRMG_PRESETS.PRESET_CITYBUS_B14,
        citybus_50m: global.VRMG_PRESETS.PRESET_CITYBUS_50M,
        citybus_b13: global.VRMG_PRESETS.PRESET_CITYBUS_B13,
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
        if (opts.resetSmartPlat) {
            state.autoDualPlat = false;
            state.prevSinglePlatNums = null;
            state.lastDir = null;
            state.lastCurStn = null;
        }
        const prevDir = state.lastDir;
        const prevStn = state.lastCurStn;
        const prevStyle = state.lastStyleSystem;
        const norm = global.VRMG_GRAPH.normalizeParam(newParam);
        const isBus = norm.styleSystem === 'citybus';

        // Remember railway canvas dimensions when entering Citybus A4 mode, and restore on return
        if (isBus) {
            if (prevStyle && prevStyle !== 'citybus' && state.param?.canvas) {
                state.railCanvas = {
                    width: state.param.canvas.width || 1543,
                    height: state.param.canvas.height || 3375,
                };
            }
            norm.canvas.width = global.VRMG_CITYBUS?.A4_WIDTH || 1754;
            norm.canvas.height = global.VRMG_CITYBUS?.A4_HEIGHT || 2480;
            norm.canvas.count = 1;
        } else {
            if (prevStyle === 'citybus' && norm.canvas.width === 1754 && norm.canvas.height === 2480) {
                norm.canvas.width = state.railCanvas.width || 1543;
                norm.canvas.height = state.railCanvas.height || 3375;
            } else {
                state.railCanvas = {
                    width: norm.canvas.width || 1543,
                    height: norm.canvas.height || 3375,
                };
            }
            // Railway mode never activates highway / busOnly stops
            if (norm.current_stn_idx) {
                const curSt = norm.stn_list[norm.current_stn_idx];
                if (!curSt || curSt.bus?.isHighway || curSt.bus?.busOnly) {
                    norm.current_stn_idx = '';
                }
            }
        }
        state.lastStyleSystem = norm.styleSystem;

        // Smart dual platform numbering: selecting any station under 全線亮色 auto-sets platforms 1 & 2,
        // and restores previous single-direction platform(s) if switching back without manual override.
        if (!isBus && prevDir !== null && !opts.manualPlatEdit && !opts.resetSmartPlat) {
            const wasDual = Boolean(prevStn) && prevDir === 'none';
            const isDual = Boolean(norm.current_stn_idx) && norm.direction === 'none';
            if (!wasDual && isDual) {
                const curNums = norm.platform?.nums || ['1'];
                if (curNums.length !== 2 || curNums[0] !== '1' || curNums[1] !== '2') {
                    state.prevSinglePlatNums = curNums.slice();
                    norm.platform.nums = ['1', '2'];
                    state.autoDualPlat = true;
                }
            } else if (wasDual && !isDual && state.autoDualPlat) {
                norm.platform.nums =
                    state.prevSinglePlatNums && state.prevSinglePlatNums.length ? state.prevSinglePlatNums.slice() : ['1'];
                state.autoDualPlat = false;
                state.prevSinglePlatNums = null;
            }
        }
        state.lastDir = norm.direction;
        state.lastCurStn = norm.current_stn_idx;

        const useU = global.VRMG_LAYOUT.detectUseU(norm);
        if (useU) {
            norm.layout.upwardActive = false;
        } else if (!isBus && !opts.manualUpwardToggle && state.lastUseU !== false) {
            norm.layout.upwardActive = true;
        }
        state.lastUseU = useU;
        state.param = norm;
        const { all } = global.VRMG_GRAPH.getOrderedStations(state.param.stn_list);
        const selSt = state.selectedStnId ? state.param.stn_list[state.selectedStnId] : null;
        if (!selSt || (!isBus && (selSt.bus?.isHighway || selSt.bus?.busOnly))) {
            const firstValid = isBus
                ? all[0] || ''
                : all.find(id => !state.param.stn_list[id]?.bus?.isHighway && !state.param.stn_list[id]?.bus?.busOnly) || '';
            state.selectedStnId = firstValid;
        }
        if (isBus) {
            const varCount = Math.max(1, (state.param.bus?.variants || []).length);
            if (state.busSelectedVariant >= varCount) state.busSelectedVariant = 0;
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

        const styleSys = p.styleSystem === 'citybus' ? 'citybus' : p.styleSystem === 'kcrc' ? 'kcrc' : 'mtr';
        const isBus = styleSys === 'citybus';
        document.body.classList.toggle('mode-citybus', isBus);

        $$('#style-switch .style-opt').forEach(btn => {
            const on = btn.dataset.style === styleSys;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        document.title = `直式路線圖生成器 — ${isBus ? '城巴 Style' : styleSys === 'kcrc' ? '九鐵 Style' : '港鐵 Style'}`;

        const badgeCol = isBus && global.VRMG_CITYBUS ? global.VRMG_CITYBUS.resolveBadgeColors(p) : null;
        const swatch = $('#preset-picker-swatch');
        const labelEl = $('#preset-picker-label');
        if (swatch) swatch.style.background = (isBus ? badgeCol?.bg : p.theme?.[2]) || '#b5bd00';
        if (labelEl) {
            const cat = global.VRMG_PRESETS.PRESET_CATALOG || [];
            const selKey = $('#sel-preset')?.value || '';
            const hit = cat.find(c => c.id === selKey && c.zh === p.line_name[0]);
            if (hit) {
                labelEl.textContent = hit.dirZh ? `${hit.zh}（${hit.dirZh}）` : hit.zh;
            } else if (isBus && p.bus?.routeNumber) {
                labelEl.textContent = `城巴 ${p.bus.routeNumber}${p.bus.destZh ? `（往${p.bus.destZh}）` : ''}`;
            } else {
                labelEl.textContent = p.line_name[0] || '選擇範本';
            }
        }

        // Sync Citybus-only Tab 1 controls
        const bus = p.bus || {};
        if ($('#inp-bus-route-num')) $('#inp-bus-route-num').value = bus.routeNumber || '';
        if ($('#sel-bus-display-mode')) {
            $('#sel-bus-display-mode').value = bus.routeDisplayMode || 'name';
            syncSegSwitch('sel-bus-display-mode');
        }
        if ($('#sel-bus-tone')) {
            $('#sel-bus-tone').value = bus.themeTone === 'yellow' ? 'yellow' : 'blue';
            syncSegSwitch('sel-bus-tone');
        }
        $$('#bus-badge-presets .bus-preset-chip').forEach(chip => {
            const on = bus.badgeColorMode === chip.dataset.preset;
            chip.classList.toggle('active', on);
        });
        if ($('#inp-bus-dest-zh')) $('#inp-bus-dest-zh').value = bus.destZh || '';
        if ($('#inp-bus-dest-en')) $('#inp-bus-dest-en').value = bus.destEn || '';
        if ($('#inp-bus-via-zh')) $('#inp-bus-via-zh').value = bus.viaZh || '';
        if ($('#inp-bus-via-en')) $('#inp-bus-via-en').value = bus.viaEn || '';
        if ($('#inp-bus-slogan-zh')) $('#inp-bus-slogan-zh').value = bus.sloganZh || '';
        if ($('#inp-bus-slogan-en')) $('#inp-bus-slogan-en').value = bus.sloganEn || '';
        if ($('#inp-bus-split-threshold')) $('#inp-bus-split-threshold').value = bus.splitThreshold || 22;
        if ($('#inp-bus-tt-origin-zh')) $('#inp-bus-tt-origin-zh').value = bus.timetableOriginZh || '';
        if ($('#inp-bus-tt-origin-en')) $('#inp-bus-tt-origin-en').value = bus.timetableOriginEn || '';
        if ($('#inp-bus-tt-rem-zh')) $('#inp-bus-tt-rem-zh').value = bus.timetableRemarksZh || '';
        if ($('#inp-bus-tt-rem-en')) $('#inp-bus-tt-rem-en').value = bus.timetableRemarksEn || '';
        if ($('#chk-bus-show-bbi')) $('#chk-bus-show-bbi').checked = bus.showBbi !== false;
        if ($('#inp-bus-bbi-url')) $('#inp-bus-bbi-url').value = bus.bbiUrl ?? 'https://crystoria.24x7.hk';
        if ($('#sel-bus-logo-mode')) {
            const lm = ['citybus', 'custom', 'none'].includes(bus.logoMode) ? bus.logoMode : 'citybus';
            $('#sel-bus-logo-mode').value = lm;
            syncSegSwitch('sel-bus-logo-mode');
            if ($('#bus-custom-logo-row')) $('#bus-custom-logo-row').style.display = lm === 'custom' ? 'flex' : 'none';
            if ($('#bus-custom-logo-status')) $('#bus-custom-logo-status').textContent = bus.customLogoDataUrl ? '已載入自訂商標' : '尚未選擇圖片';
        }
        if ($('#inp-bus-eff-zh')) $('#inp-bus-eff-zh').value = bus.effectiveDateZh || '';
        if ($('#inp-bus-eff-en')) $('#inp-bus-eff-en').value = bus.effectiveDateEn || '';
        if ($('#inp-bus-website')) $('#inp-bus-website').value = bus.website || '';
        if ($('#inp-bus-hotline')) $('#inp-bus-hotline').value = bus.hotline || '';
        if (isBus) {
            renderBusTimetableEditor();
            renderBusOctopusEditor();
        }

        const zhFontSel = $('#sel-zh-font');
        if (styleSys === 'kcrc') {
            zhFontSel.innerHTML = '<option value="mheihk" data-seg="MHeiHK + Casey KCRC（九鐵專用）">MHeiHK + Casey KCRC（九鐵專用）</option>';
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
            const shortDefLabel = useSourceHan ? '思源宋體' : '經典宋體';
            zhFontSel.innerHTML = `<option value="dfplisong" data-seg="${shortDefLabel}">${defaultLabel}</option><option value="mtrsung" data-seg="MTR 宋 (MTRSung)">MTR 宋 (MTRSung)</option>`;
            zhFontSel.disabled = false;
            zhFontSel.value = p.zhFont;
        }
        syncSegSwitch('sel-zh-font');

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
        syncSegSwitch('sel-arrow-side');
        $('#sel-arrow-type').value = plat.arrowType;
        $('#inp-plat-dest').value = plat.customDest;
        const dialWrap = $('.dial-wrapper');
        if (dialWrap) dialWrap.style.opacity = plat.arrowSide === 'none' ? '0.45' : '1';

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
            if (optR) {
                const txt = formatDirOpt('r');
                optR.textContent = txt;
                optR.dataset.seg = txt.replace(/\s*行駛$/, '');
            }
            if (optL) {
                const txt = formatDirOpt('l');
                optL.textContent = txt;
                optL.dataset.seg = txt.replace(/\s*行駛$/, '');
            }
            if (optNone) {
                optNone.textContent = '無（全線亮色 · 顯示全部終點站）';
                optNone.dataset.seg = '全線亮色';
            }
            dirSel.value = p.direction;
            syncSegSwitch('sel-direction');
        }
        const isKcr = p.styleSystem === 'kcrc';
        const pillSel = $('#sel-current-pill-radius');
        if (pillSel) {
            pillSel.value = p.layout.currentPillRadius || '0';
            pillSel.disabled = isKcr;
            syncSegSwitch('sel-current-pill-radius');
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
            if (st?.bus?.isHighway || st?.bus?.busOnly) return;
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
        syncSegSwitch('sel-layout-mode');
        $('#inp-u-threshold').value = p.layout.uThreshold;
        $('#inp-arch-count').value = p.layout.archCount;
        $('#chk-strict-arch').checked = p.layout.strictArchNoCapsule;
        $('#sel-icon-side').value = p.layout.iconSideMode;
        syncSegSwitch('sel-icon-side');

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

    function renderBusTimetableEditor() {
        const box = $('#bus-tt-groups-list');
        if (!box || !state.param?.bus) return;
        const groups = state.param.bus.timetableGroups || [];
        box.innerHTML = '';
        if (!groups.length) {
            box.innerHTML = '<div class="muted">尚未加入時間表，按右上角「+ 新增時段組」建立。</div>';
            return;
        }
        groups.forEach((grp, gIdx) => {
            const card = document.createElement('div');
            card.className = 'bus-tt-group';
            card.innerHTML = `
                <div class="row-actions" style="justify-content:space-between;">
                    <span class="muted" style="font-weight:700;color:#e4e4e7;">時段組 #${gIdx + 1}</span>
                    <button type="button" class="btn-xs btn-danger tt-del-grp">刪除組</button>
                </div>
                <div class="row-2">
                    <input type="text" class="tt-title-zh" value="${escapeAttr(grp.titleZh)}" placeholder="如 每日 / 星期一至五" />
                    <input type="text" class="tt-title-en" value="${escapeAttr(grp.titleEn)}" placeholder="e.g. Daily / Mon - Fri" />
                </div>
                <div class="row-2">
                    <input type="text" class="tt-note-zh" value="${escapeAttr(grp.noteZh)}" placeholder="組頂說明中文（可選）" />
                    <input type="text" class="tt-note-en" value="${escapeAttr(grp.noteEn)}" placeholder="Group header note EN" />
                </div>
                <div class="tt-rows-list" style="display:flex;flex-direction:column;gap:4px;"></div>
                <button type="button" class="btn-xs tt-add-row" style="align-self:flex-start;">+ 新增班次行</button>
            `;
            card.querySelector('.tt-del-grp').onclick = () => {
                groups.splice(gIdx, 1);
                setParam(state.param);
            };
            card.querySelector('.tt-title-zh').onchange = e => { grp.titleZh = e.target.value; setParam(state.param); };
            card.querySelector('.tt-title-en').onchange = e => { grp.titleEn = e.target.value; setParam(state.param); };
            card.querySelector('.tt-note-zh').onchange = e => { grp.noteZh = e.target.value; setParam(state.param); };
            card.querySelector('.tt-note-en').onchange = e => { grp.noteEn = e.target.value; setParam(state.param); };

            const rowsBox = card.querySelector('.tt-rows-list');
            (grp.rows || []).forEach((row, rIdx) => {
                const rEl = document.createElement('div');
                rEl.className = 'bus-tt-row';
                rEl.innerHTML = `
                    <select class="tt-row-var" title="班次標記">
                        <option value="">無</option>
                        <option value="1">①</option>
                        <option value="2">②</option>
                        <option value="3">③</option>
                        <option value="4">④</option>
                        <option value="5">⑤</option>
                    </select>
                    <input type="text" class="tt-row-time" value="${escapeAttr(row.time)}" placeholder="0600 - 0900" />
                    <input type="text" class="tt-row-hw" value="${escapeAttr(row.headway)}" placeholder="15 - 20" ${row.noService ? 'disabled' : ''} />
                    <label class="inline-chk" style="font-size:10px;gap:2px;white-space:nowrap;" title="紅字「不設服務」"><input type="checkbox" class="tt-row-ns" ${row.noService ? 'checked' : ''} />停</label>
                    <button type="button" class="btn-xs btn-danger tt-del-row">✕</button>
                `;
                rEl.querySelector('.tt-row-var').value = row.variant || '';
                rEl.querySelector('.tt-row-var').onchange = e => { row.variant = e.target.value; setParam(state.param); };
                rEl.querySelector('.tt-row-time').onchange = e => { row.time = e.target.value; setParam(state.param); };
                rEl.querySelector('.tt-row-hw').onchange = e => { row.headway = e.target.value; setParam(state.param); };
                rEl.querySelector('.tt-row-ns').onchange = e => { row.noService = e.target.checked; setParam(state.param); };
                rEl.querySelector('.tt-del-row').onclick = () => { grp.rows.splice(rIdx, 1); setParam(state.param); };
                rowsBox.appendChild(rEl);
            });
            card.querySelector('.tt-add-row').onclick = () => {
                grp.rows.push({ variant: '', time: '0900 - 1800', headway: '20', noService: false });
                setParam(state.param);
            };
            box.appendChild(card);
        });
    }

    function renderBusOctopusEditor() {
        const box = $('#bus-oct-list');
        if (!box || !state.param?.bus) return;
        const list = state.param.bus.octopusFares || [];
        box.innerHTML = '';
        if (!list.length) {
            box.innerHTML = '<div class="muted">留空將自動隱藏八達通雙向分段收費表。</div>';
            return;
        }
        list.forEach((item, idx) => {
            const rEl = document.createElement('div');
            rEl.className = 'bus-oct-row';
            rEl.innerHTML = `
                <input type="text" class="oct-zh" value="${escapeAttr(item.labelZh)}" placeholder="中文路段說明" />
                <input type="text" class="oct-en" value="${escapeAttr(item.labelEn)}" placeholder="English section" />
                <input type="text" class="oct-fare" value="${escapeAttr(item.fare)}" placeholder="10.5" />
                <button type="button" class="btn-xs btn-danger oct-del">✕</button>
            `;
            rEl.querySelector('.oct-zh').onchange = e => { item.labelZh = e.target.value; setParam(state.param); };
            rEl.querySelector('.oct-en').onchange = e => { item.labelEn = e.target.value; setParam(state.param); };
            rEl.querySelector('.oct-fare').onchange = e => { item.fare = e.target.value; setParam(state.param); };
            rEl.querySelector('.oct-del').onclick = () => { list.splice(idx, 1); setParam(state.param); };
            box.appendChild(rEl);
        });
    }

    function renderAll() {
        const p = state.param;
        const isBus = p.styleSystem === 'citybus';
        const viewport = $('#viewport');
        const prevScrollTop = viewport ? viewport.scrollTop : 0;
        const container = $('#canvas-stage');
        container.innerHTML = '';
        state.lastRenderedSvgs = [];

        const { main, all } = global.VRMG_GRAPH.getOrderedStations(p.stn_list);
        const count = isBus ? 1 : p.canvas.count || 1;
        const infos = [];

        if (count === 1) {
            const { svg, layout } = global.VRMG_RENDERER.renderCanvas(p, {
                currentStationId: isBus ? '' : p.current_stn_idx,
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
        if (isBus) {
            const bNum = (p.bus?.routeNumber || '').trim();
            curZh = bNum ? `城巴 ${bNum}` : p.line_name[0] || '城巴乳豬紙';
            curEn = (p.bus?.destZh ? `往 ${p.bus.destZh}` : '') || p.line_name[1] || 'Citybus';
        } else if (count > 1) {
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
        lineStrip.style.background =
            (isBus && global.VRMG_CITYBUS ? global.VRMG_CITYBUS.resolveBadgeColors(p).bg : p.theme?.[2]) || '#378abc';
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
        if (p.styleSystem === 'citybus') {
            const colTxt = layout.mode === 'citybus-2col' ? 'A4 雙欄乳豬紙' : 'A4 單欄乳豬紙';
            const nStn = layout.orderedIds?.length || 0;
            const nVar = layout.variants?.length || 1;
            const varTxt = nVar >= 2 ? `<span>${nVar} 條平行班次</span>` : '';
            return `<span><strong>城巴 Style · ${colTxt}</strong></span><span>畫布 ${p.canvas.width}×${p.canvas.height}px</span><span>共 ${nStn} 站</span>${varTxt}`;
        }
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
                if (state.param.styleSystem === 'citybus') {
                    state.selectedStnId = stnId;
                    closeNodeEdgeMenu();
                    renderStationListAndEditor();
                    requestAnimationFrame(() => scrollNodeCardIntoView(stnId));
                    return;
                }
                if (e.detail >= 2) {
                    clearPendingClick();
                    return;
                }
                clearPendingClick();
                pendingClickTimer = setTimeout(() => {
                    pendingClickTimer = null;
                    state.selectedStnId = stnId;
                    state.param.current_stn_idx = stnId;
                    state.sidingPick = null;
                    closeNodeEdgeMenu();
                    setParam(state.param);
                    requestAnimationFrame(() => scrollNodeCardIntoView(stnId));
                }, 220);
            });
            elNode.addEventListener('dblclick', e => {
                if (state.param.styleSystem === 'citybus') return;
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

    const BUILTIN_FACILITIES = [
        { key: '', label: '無圖示' },
        { key: 'hsr', label: '高鐵' },
        { key: 'railway', label: '國鐵' },
        { key: 'nr', label: '城際 NR' },
        { key: 'airport', label: '機場' },
        { key: 'lightrail', label: '輕鐵' },
        { key: 'disney', label: '迪士尼' },
        { key: 'np360', label: '纜車' },
        { key: 'ferry', label: '渡輪' },
        { key: 'bus', label: '巴士' },
    ];

    function resolveFacilityPreviewUrl(key) {
        if (!key) return '';
        if (state.assets.icons[key]) return state.assets.icons[key];
        const raw = global.VRMG_PRESETS.DEFAULT_ICON_SVGS?.[key];
        if (!raw) return '';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw.replaceAll('CURRENT_INK', '#123254'));
    }

    function closeNodeEdgeMenu() {
        const menu = $('#node-edge-menu');
        if (menu) {
            menu.classList.remove('open');
            menu.innerHTML = '';
        }
    }

    function openNodeExpandModal(open) {
        const modal = $('#node-expand-modal');
        const dockHost = $('#node-dock-host');
        const modalBody = $('#node-modal-body');
        const dockHead = $('#node-editor-card .node-ed-head');
        const modalPickHost = $('#node-modal-pick-host');
        const banner = $('#node-pick-banner');
        const varBar = $('#bus-variant-bar');
        const vp = $('#node-graph-viewport');
        if (!modal || !dockHost || !modalBody || !vp) return;

        state.nodeExpanded = Boolean(open);
        closeNodeEdgeMenu();
        if (state.nodeExpanded) {
            if (varBar && modalPickHost) modalPickHost.appendChild(varBar);
            if (banner && modalPickHost) modalPickHost.appendChild(banner);
            modalBody.appendChild(vp);
            modal.style.display = 'flex';
        } else {
            if (banner && dockHead) dockHead.after(banner);
            if (varBar && dockHead) dockHead.after(varBar);
            dockHost.appendChild(vp);
            modal.style.display = 'none';
        }
        requestAnimationFrame(() => applyNodeZoom());
    }

    function computeNodeEditorGraph(param) {
        const G = global.VRMG_GRAPH;
        const stnList = param.stn_list;
        const { main, branches } = G.getOrderedStations(stnList);
        const useU = global.VRMG_LAYOUT.detectUseU(param);
        const displayReversed = !useU && param.layout?.upwardActive !== false && param.direction === 'r';
        const mainDisplay = displayReversed ? main.slice().reverse() : main.slice();
        const { openJaws, sidings } = G.analyzeBranches(branches, mainDisplay, stnList);

        const hasBranches = openJaws.length > 0 || sidings.length > 0;
        const cardW = hasBranches ? 132 : 186;
        const cardH = 44;
        const colPitch = hasBranches ? 152 : 200;
        const rowPitch = 76;

        const nM = mainDisplay.length;
        const stepRows = new Array(Math.max(0, nM - 1)).fill(1);
        sidings.forEach(sid => {
            const topI = mainDisplay.indexOf(sid.topAnchor);
            const botI = mainDisplay.indexOf(sid.botAnchor);
            if (topI < 0 || botI <= topI) return;
            const curSpan = stepRows.slice(topI, botI).reduce((a, b) => a + b, 0);
            const needSpan = sid.sidingStations.length + 1;
            if (needSpan > curSpan) {
                const extra = needSpan - curSpan;
                const steps = botI - topI;
                const q = Math.floor(extra / steps);
                const r = extra % steps;
                for (let k = topI; k < botI; k++) {
                    stepRows[k] += q + (k - topI < r ? 1 : 0);
                }
            }
        });

        const topJaw = openJaws.find(o => o.goUp);
        const botJaw = openJaws.find(o => !o.goUp);
        const extraTop = topJaw ? Math.max(0, topJaw.branchStations.length - topJaw.mainParallel.length) : 0;
        const rowY = [];
        let curRow = extraTop;
        for (let i = 0; i < nM; i++) {
            rowY[i] = curRow * rowPitch;
            if (i < nM - 1) curRow += stepRows[i];
        }

        const pos = {};
        mainDisplay.forEach((id, i) => {
            pos[id] = { id, x: 0, y: rowY[i], isSiding: false };
        });

        openJaws.forEach(oj => {
            const forkY = pos[oj.forkId]?.y ?? 0;
            const orderedPar = oj.goUp ? oj.mainParallel.slice().reverse() : oj.mainParallel.slice();
            const nPar = orderedPar.length;
            const nBr = oj.branchStations.length;
            const maxLen = Math.max(nPar, nBr);
            const dirY = oj.goUp ? -1 : 1;

            // Anchor terminus at outer row and distribute shorter arm smoothly
            const outerY = forkY + dirY * maxLen * rowPitch;
            orderedPar.forEach((id, k) => {
                pos[id].x = 0.52 * colPitch;
                if (nPar === maxLen) {
                    // keep rowY aligned cleanly from fork outward
                } else if (nPar === 1) {
                    pos[id].y = outerY;
                } else {
                    const innerY = forkY + dirY * rowPitch;
                    pos[id].y = innerY + ((outerY - innerY) * k) / (nPar - 1);
                }
            });
            oj.branchStations.forEach((id, k) => {
                const y =
                    nBr === 1
                        ? outerY
                        : forkY + dirY * rowPitch + ((outerY - (forkY + dirY * rowPitch)) * k) / (nBr - 1);
                pos[id] = { id, x: -0.52 * colPitch, y, isSiding: false };
            });
        });

        sidings.forEach(sid => {
            const topY = pos[sid.topAnchor]?.y ?? 0;
            const botY = pos[sid.botAnchor]?.y ?? topY + 2 * rowPitch;
            const nS = sid.sidingStations.length;
            sid.sidingStations.forEach((id, k) => {
                const y = topY + ((botY - topY) * (k + 1)) / (nS + 1);
                pos[id] = { id, x: 1.05 * colPitch, y, isSiding: true };
            });
        });

        // Build visual edges & terminal end-stubs
        const edges = [];
        const mainSet = new Set(main);
        Object.keys(pos).forEach(u => {
            const children = stnList[u]?.children || [];
            children.forEach(v => {
                if (v === 'lineend') {
                    const pu = pos[u];
                    const sign = displayReversed ? -1 : 1;
                    const y1 = pu.y + sign * (cardH / 2);
                    const y2 = y1 + sign * 28;
                    edges.push({
                        kind: 'stub',
                        fromId: u,
                        toId: 'lineend',
                        x1: pu.x,
                        y1,
                        x2: pu.x,
                        y2,
                        mx: pu.x,
                        my: y1 + sign * 22,
                        d: `M ${pu.x},${y1} L ${pu.x},${y2}`,
                        isSiding: pu.isSiding,
                    });
                    return;
                }
                const pu = pos[u];
                const pv = pos[v];
                if (!pv) return;
                const upFirst = pu.y <= pv.y;
                const upN = upFirst ? pu : pv;
                const dnN = upFirst ? pv : pu;
                const y1 = upN.y + cardH / 2;
                const y2 = dnN.y - cardH / 2;
                const my = (y1 + y2) / 2;
                const mx = (upN.x + dnN.x) / 2;
                const d =
                    Math.abs(upN.x - dnN.x) < 1
                        ? `M ${upN.x},${y1} L ${dnN.x},${y2}`
                        : `M ${upN.x},${y1} C ${upN.x},${my} ${dnN.x},${my} ${dnN.x},${y2}`;
                edges.push({
                    kind: 'link',
                    fromId: u,
                    toId: v,
                    key: `${u}->${v}`,
                    isMainEdge: mainSet.has(u) && mainSet.has(v) && main.findIndex((id, idx) => id === u && main[idx + 1] === v) >= 0,
                    isSiding: pu.isSiding || pv.isSiding,
                    d,
                    mx,
                    my,
                });
            });
        });

        (stnList.linestart?.children || []).forEach(v => {
            const pv = pos[v];
            if (!pv) return;
            const sign = displayReversed ? 1 : -1;
            const y1 = pv.y + sign * (cardH / 2);
            const y2 = y1 + sign * 28;
            edges.push({
                kind: 'stub',
                fromId: 'linestart',
                toId: v,
                x1: pv.x,
                y1,
                x2: pv.x,
                y2,
                mx: pv.x,
                my: y1 + sign * 22,
                d: `M ${pv.x},${y1} L ${pv.x},${y2}`,
                isSiding: pv.isSiding,
            });
        });

        // Compute tight bounding box and normalize to positive SVG/DOM coordinates
        const allNodes = Object.values(pos);
        let minX = -cardW / 2;
        let maxX = cardW / 2;
        let minY = 0;
        let maxY = cardH;
        if (allNodes.length) {
            minX = Math.min(...allNodes.map(n => n.x - cardW / 2));
            maxX = Math.max(...allNodes.map(n => n.x + cardW / 2));
            minY = Math.min(...allNodes.map(n => n.y - cardH / 2), ...edges.map(e => e.my - 14));
            maxY = Math.max(...allNodes.map(n => n.y + cardH / 2), ...edges.map(e => e.my + 14));
        }

        const padX = 16;
        const padY = 18;
        const offX = -minX + padX;
        const offY = -minY + padY;
        const stageW = Math.ceil(maxX - minX + padX * 2);
        const stageH = Math.ceil(maxY - minY + padY * 2);

        return { pos, edges, cardW, cardH, offX, offY, stageW, stageH, main };
    }

    function computeEffectiveNodeZoom(stageW) {
        const vp = $('#node-graph-viewport');
        const availW = (vp && vp.clientWidth > 40 ? vp.clientWidth : state.nodeExpanded ? 780 : 340) - 8;
        if (state.nodeZoom === 'fit') {
            return Math.min(1, Math.max(0.55, availW / Math.max(1, stageW)));
        }
        return state.nodeZoom;
    }

    function applyNodeZoom() {
        const vp = $('#node-graph-viewport');
        const sizer = $('#node-graph-sizer');
        const stage = $('#node-graph-stage');
        if (!vp || !sizer || !stage) return;
        const stageW = Number(stage.dataset.w || 320);
        const stageH = Number(stage.dataset.h || 240);
        const z = computeEffectiveNodeZoom(stageW);
        state.nodeLastZoom = z;

        stage.style.transform = `scale(${z})`;
        const scaledW = Math.ceil(stageW * z);
        const scaledH = Math.ceil(stageH * z);
        const centerX = vp.clientWidth > scaledW ? Math.floor((vp.clientWidth - scaledW) / 2) : 0;
        sizer.style.width = `${Math.max(vp.clientWidth || 0, scaledW)}px`;
        sizer.style.height = `${scaledH}px`;
        stage.style.left = `${centerX}px`;

        const pctText = `${Math.round(z * 100)}%`;
        if ($('#btn-node-zoom-reset')) $('#btn-node-zoom-reset').textContent = pctText;
        if ($('#btn-node-modal-zoom-reset')) $('#btn-node-modal-zoom-reset').textContent = pctText;
    }

    function scrollNodeCardIntoView(stnId) {
        const vp = $('#node-graph-viewport');
        const card = $(`#node-graph-nodes .stn-node-card[data-stn-id="${stnId}"]`);
        if (!vp || !card) return;
        const z = state.nodeLastZoom || 1;
        const left = parseFloat(card.style.left) * z + (parseFloat($('#node-graph-stage').style.left) || 0);
        const top = parseFloat(card.style.top) * z;
        const w = parseFloat(card.style.width) * z;
        const h = parseFloat(card.style.height) * z;
        if (top < vp.scrollTop + 12) vp.scrollTop = Math.max(0, top - 24);
        else if (top + h > vp.scrollTop + vp.clientHeight - 12) vp.scrollTop = top + h - vp.clientHeight + 24;
        if (left < vp.scrollLeft + 12) vp.scrollLeft = Math.max(0, left - 20);
        else if (left + w > vp.scrollLeft + vp.clientWidth - 12) vp.scrollLeft = left + w - vp.clientWidth + 20;
    }

    function openNodeEdgeMenu(edge, anchorEl) {
        const menu = $('#node-edge-menu');
        if (!menu) return;
        const G = global.VRMG_GRAPH;
        const list = state.param.stn_list;
        menu.innerHTML = '';

        const addItem = (icon, text, hint, handler) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'node-menu-item';
            btn.innerHTML = `<span>${icon}</span><span>${text}</span>${hint ? `<span class="node-menu-hint">${hint}</span>` : ''}`;
            btn.onclick = ev => {
                ev.stopPropagation();
                closeNodeEdgeMenu();
                handler();
            };
            menu.appendChild(btn);
        };

        if (edge.kind === 'stub') {
            const lbl = edge.fromId === 'linestart' ? '在此端新增起點站' : '在此端延伸新增車站';
            addItem('＋', lbl, '', () => {
                const newId = G.insertStationOnEdge(list, edge.fromId, edge.toId);
                if (!newId) return;
                state.selectedStnId = newId;
                setParam(state.param);
                requestAnimationFrame(() => scrollNodeCardIntoView(newId));
            });
        } else {
            const caps = G.getEdgeBranchCapabilities(list, edge.fromId, edge.toId);
            addItem('＋', '在此插入車站', '', () => {
                const newId = G.insertStationOnEdge(list, edge.fromId, edge.toId);
                if (!newId) return;
                state.selectedStnId = newId;
                setParam(state.param);
                requestAnimationFrame(() => scrollNodeCardIntoView(newId));
            });

            if (caps.terminalTargetEnd) {
                addItem('⑂', '新增末端支線', 'Y型分叉', () => {
                    const newId = G.addTerminalForkOnEdge(list, caps.mainIdx, caps.terminalTargetEnd);
                    if (!newId) return;
                    state.selectedStnId = newId;
                    setParam(state.param);
                    requestAnimationFrame(() => scrollNodeCardIntoView(newId));
                });
            }

            if (caps.legalSidingTargetIndices.length > 0) {
                addItem('⤵', '新增中途支線', '選匯合點', () => {
                    const legalByKey = new Map();
                    caps.legalSidingTargetIndices.forEach(j => {
                        const a = caps.main[j];
                        const b = caps.main[j + 1];
                        const minE = Math.min(caps.mainIdx, j);
                        const maxE = Math.max(caps.mainIdx, j);
                        const skippedNames = caps.main.slice(minE + 1, maxE + 1).map(sid => list[sid]?.localisedName?.zh || sid);
                        legalByKey.set(`${a}->${b}`, { mainIdx: j, skippedNames });
                    });
                    state.sidingPick = {
                        fromId: edge.fromId,
                        toId: edge.toId,
                        originKey: edge.key,
                        mainIdx: caps.mainIdx,
                        legalByKey,
                    };
                    renderNodeGraphOnly();
                });
            }
        }

        menu.classList.add('open');
        const rect = anchorEl.getBoundingClientRect();
        const mw = menu.offsetWidth || 185;
        const mh = menu.offsetHeight || 110;
        const x = Math.min(window.innerWidth - mw - 10, Math.max(10, rect.right + 6));
        const y = Math.min(window.innerHeight - mh - 10, Math.max(10, rect.top - 6));
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
    }

    function commitSidingTargetEdge(edgeKey) {
        const pick = state.sidingPick;
        const target = pick?.legalByKey?.get(edgeKey);
        if (!pick || !target) return;
        const newId = global.VRMG_GRAPH.addMidSidingBetweenEdges(state.param.stn_list, pick.mainIdx, target.mainIdx);
        state.sidingPick = null;
        if (!newId) return;
        state.selectedStnId = newId;
        setParam(state.param);
        showToast(`已新增繞道支線（跳過 ${target.skippedNames.join('、')}）`);
        requestAnimationFrame(() => scrollNodeCardIntoView(newId));
    }

    const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤'];

    function renderBusVariantBar() {
        const bar = $('#bus-variant-bar');
        const p = state.param;
        if (!bar || !p || p.styleSystem !== 'citybus' || !global.VRMG_CITYBUS) return;
        const { variants } = global.VRMG_CITYBUS.resolveBusTopology(p);
        if (state.busSelectedVariant >= variants.length) state.busSelectedVariant = 0;

        bar.innerHTML = '';
        variants.forEach((v, idx) => {
            const chip = document.createElement('span');
            chip.className = 'bus-var-chip' + (idx === state.busSelectedVariant ? ' active' : '');
            chip.dataset.vIdx = String(idx);
            const lbl = idx === 0 ? `${CIRCLED_NUMS[0]} 主線` : `${CIRCLED_NUMS[idx] || idx + 1} 班次`;
            chip.innerHTML = `<span>${lbl} (${v.stopIds.length}站)</span>`;
            chip.onclick = () => {
                state.busSelectedVariant = idx;
                renderBusVariantBar();
                renderCitybusNodeGraph();
                renderSingleStationEditor();
            };
            if (idx > 0) {
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'bus-var-del';
                del.title = `刪除班次 ${CIRCLED_NUMS[idx]}`;
                del.textContent = '✕';
                del.onclick = ev => {
                    ev.stopPropagation();
                    if (global.VRMG_CITYBUS.deleteBusVariant(state.param, idx)) {
                        if (state.busSelectedVariant >= idx) state.busSelectedVariant = Math.max(0, state.busSelectedVariant - 1);
                        setParam(state.param);
                        showToast(`已刪除班次 ${CIRCLED_NUMS[idx]}`);
                    }
                };
                chip.appendChild(del);
            }
            bar.appendChild(chip);
        });

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.id = 'btn-bus-clone-variant';
        addBtn.className = 'btn-xs btn-primary';
        addBtn.style.marginLeft = 'auto';
        addBtn.disabled = variants.length >= 5;
        addBtn.textContent = variants.length >= 5 ? '已達上限 (5)' : '＋ 複製 ① 新增特別班次';
        addBtn.onclick = () => {
            const newIdx = global.VRMG_CITYBUS.cloneMainVariant(state.param);
            if (newIdx !== null) {
                state.busSelectedVariant = newIdx;
                setParam(state.param);
                showToast(`已建立平行班次 ${CIRCLED_NUMS[newIdx]}（可獨立飛站或加站）`);
            }
        };
        bar.appendChild(addBtn);
    }

    function openBusEdgeMenu(vIdx, insertPos, anchorEl) {
        const menu = $('#node-edge-menu');
        if (!menu || !global.VRMG_CITYBUS) return;
        menu.innerHTML = '';

        const addItem = (icon, text, hint, handler) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'node-menu-item';
            btn.innerHTML = `<span>${icon}</span><span>${text}</span>${hint ? `<span class="node-menu-hint">${hint}</span>` : ''}`;
            btn.onclick = ev => {
                ev.stopPropagation();
                closeNodeEdgeMenu();
                handler();
            };
            menu.appendChild(btn);
        };

        const varHint = (state.param.bus?.variants?.length || 1) >= 2 ? `班次 ${CIRCLED_NUMS[vIdx]}` : '';
        addItem('＋', '在此插入巴士站', varHint, () => {
            const newId = global.VRMG_CITYBUS.insertStopInVariant(state.param, vIdx, insertPos, { isHighway: false });
            if (!newId) return;
            state.selectedStnId = newId;
            state.busSelectedVariant = vIdx;
            setParam(state.param);
            requestAnimationFrame(() => scrollNodeCardIntoView(newId));
        });
        addItem('🛣', '在此插入公路 / 隧道', '僅城巴顯示', () => {
            const newId = global.VRMG_CITYBUS.insertStopInVariant(state.param, vIdx, insertPos, { isHighway: true });
            if (!newId) return;
            state.selectedStnId = newId;
            state.busSelectedVariant = vIdx;
            setParam(state.param);
            requestAnimationFrame(() => scrollNodeCardIntoView(newId));
        });

        menu.classList.add('open');
        const rect = anchorEl.getBoundingClientRect();
        const mw = menu.offsetWidth || 195;
        const mh = menu.offsetHeight || 88;
        const x = Math.min(window.innerWidth - mw - 10, Math.max(10, rect.right + 6));
        const y = Math.min(window.innerHeight - mh - 10, Math.max(10, rect.top - 6));
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
    }

    function renderCitybusNodeGraph() {
        const p = state.param;
        const CB = global.VRMG_CITYBUS;
        const vp = $('#node-graph-viewport');
        const stage = $('#node-graph-stage');
        const svgEl = $('#node-graph-svg');
        const nodesEl = $('#node-graph-nodes');
        const banner = $('#node-pick-banner');
        if (!p || !CB || !vp || !stage || !svgEl || !nodesEl) return;

        renderBusVariantBar();
        if (banner) banner.classList.remove('active');

        const prevScrollTop = vp.scrollTop;
        const prevScrollLeft = vp.scrollLeft;

        const { unifiedIds, variants } = CB.resolveBusTopology(p);
        const tone = p.bus?.themeTone === 'yellow' ? 'yellow' : 'blue';
        const palette = CB.TONE_PALETTES[tone] || CB.TONE_PALETTES.blue;
        const lineColor = palette.line;
        const nCols = variants.length;
        const multiCol = nCols >= 2;
        const cardW = multiCol ? (nCols >= 4 ? 118 : 134) : 196;
        const cardH = 44;
        const colPitch = cardW + 22;
        const rowPitch = 76;
        const padX = 18;
        const headH = multiCol ? 28 : 0;
        const topStubH = 34;
        const botStubH = 34;

        const stageW = Math.ceil(padX * 2 + nCols * cardW + Math.max(0, nCols - 1) * 22);
        const stageH = Math.ceil(headH + topStubH + Math.max(1, unifiedIds.length) * rowPitch + botStubH + 14);

        if ($('#node-stn-count')) {
            $('#node-stn-count').textContent = multiCol
                ? `(${unifiedIds.length} 站 · ${nCols} 班次)`
                : `(${unifiedIds.length} 站)`;
        }

        stage.style.width = `${stageW}px`;
        stage.style.height = `${stageH}px`;
        stage.dataset.w = String(stageW);
        stage.dataset.h = String(stageH);
        svgEl.setAttribute('width', stageW);
        svgEl.setAttribute('height', stageH);
        svgEl.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
        svgEl.innerHTML = '';
        nodesEl.innerHTML = '';

        const rowIndexMap = new Map();
        unifiedIds.forEach((id, rIdx) => rowIndexMap.set(id, rIdx));
        const colCenterX = cIdx => padX + cardW / 2 + cIdx * colPitch;
        const rowCenterY = rIdx => headH + topStubH + cardH / 2 + rIdx * rowPitch;

        const addWire = (x1, y1, x2, y2, dashed = false) => {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', `M ${x1},${y1} L ${x2},${y2}`);
            path.setAttribute('class', `node-wire${dashed ? ' siding' : ''}`);
            path.setAttribute('stroke', lineColor);
            svgEl.appendChild(path);
        };

        const addPlusBtn = (cx, cy, vIdx, insertPos, title) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'node-edge-plus';
            btn.style.left = `${+cx.toFixed(1)}px`;
            btn.style.top = `${+cy.toFixed(1)}px`;
            btn.dataset.busVar = String(vIdx);
            btn.dataset.busInsertPos = String(insertPos);
            btn.textContent = '+';
            btn.title = title;
            btn.setAttribute('aria-label', title);
            btn.onclick = ev => {
                ev.stopPropagation();
                openBusEdgeMenu(vIdx, insertPos, btn);
            };
            nodesEl.appendChild(btn);
        };

        variants.forEach((v, vIdx) => {
            const cx = colCenterX(vIdx);
            if (multiCol) {
                const hd = document.createElement('div');
                hd.className = 'bus-col-head';
                hd.style.left = `${+cx.toFixed(1)}px`;
                hd.style.top = '4px';
                hd.textContent = vIdx === 0 ? `${CIRCLED_NUMS[0]} 主線` : `${CIRCLED_NUMS[vIdx] || vIdx + 1} 班次`;
                nodesEl.appendChild(hd);
            }

            const servedRows = v.stopIds
                .map((sid, posIdx) => ({ sid, posIdx, rIdx: rowIndexMap.get(sid) }))
                .filter(item => item.rIdx !== undefined);

            if (servedRows.length) {
                // Top stub
                const firstY = rowCenterY(servedRows[0].rIdx) - cardH / 2;
                addWire(cx, firstY - 26, cx, firstY);
                addPlusBtn(cx, firstY - 20, vIdx, 0, `於班次 ${CIRCLED_NUMS[vIdx]} 起點前插入站點或公路`);

                // Consecutive links
                for (let k = 0; k < servedRows.length - 1; k++) {
                    const y1 = rowCenterY(servedRows[k].rIdx) + cardH / 2;
                    const y2 = rowCenterY(servedRows[k + 1].rIdx) - cardH / 2;
                    addWire(cx, y1, cx, y2);
                    // Put plus button directly below upper card when spanning skipped rows so skip pills never collide
                    const spanRows = servedRows[k + 1].rIdx - servedRows[k].rIdx;
                    const plusY = spanRows > 1 ? y1 + (rowPitch - cardH) / 2 : (y1 + y2) / 2;
                    addPlusBtn(cx, plusY, vIdx, k + 1, `於此連線插入站點或公路`);
                }

                // Bottom stub
                const lastY = rowCenterY(servedRows[servedRows.length - 1].rIdx) + cardH / 2;
                addWire(cx, lastY, cx, lastY + 26);
                addPlusBtn(cx, lastY + 20, vIdx, v.stopIds.length, `於班次 ${CIRCLED_NUMS[vIdx]} 尾端延伸站點或公路`);
            } else {
                addPlusBtn(cx, headH + topStubH + 16, vIdx, 0, '新增巴士站或公路');
            }

            // Render cards and skipped-row restore pills aligned by unified row index
            unifiedIds.forEach((sid, rIdx) => {
                const st = p.stn_list[sid];
                if (!st) return;
                const cy = rowCenterY(rIdx);

                if (v.servedSet.has(sid)) {
                    const isHw = Boolean(st.bus?.isHighway);
                    const isActive = sid === state.selectedStnId && (!multiCol || vIdx === state.busSelectedVariant);
                    const isSameSelected = sid === state.selectedStnId;

                    const card = document.createElement('button');
                    card.type = 'button';
                    card.dataset.stnId = sid;
                    card.dataset.busVar = String(vIdx);
                    card.className =
                        'stn-node-card' +
                        (isHw ? ' is-highway' : '') +
                        (isActive || isSameSelected ? ' active' : '');
                    card.style.left = `${+(cx - cardW / 2).toFixed(1)}px`;
                    card.style.top = `${+(cy - cardH / 2).toFixed(1)}px`;
                    card.style.width = `${cardW}px`;
                    card.style.height = `${cardH}px`;
                    card.title = `${st.localisedName.zh} ${st.localisedName.en}`;

                    const icCount = st.bus?.interchanges?.length || 0;
                    const badgesHtml = [
                        isHw ? `<span class="node-badge hw">公路</span>` : '',
                        st.bus?.fare ? `<span class="node-badge fare">$${escapeAttr(st.bus.fare)}</span>` : '',
                        st.bus?.mtrIcon || st.bus?.railOperator === 'mtr' ? `<span class="node-badge mtr">MTR</span>` : '',
                        icCount > 0 ? `<span class="node-badge">轉乘</span>` : '',
                    ].join('');

                    card.innerHTML = `
                        <div class="node-title-row">
                            <span class="node-zh">${escapeAttr(st.localisedName.zh)}</span>
                            ${badgesHtml ? `<span class="node-badges">${badgesHtml}</span>` : ''}
                        </div>
                        <div class="node-en">${escapeAttr(st.localisedName.en)}</div>
                        <div class="node-color-bar" style="background:${escapeAttr(isHw ? '#eab308' : lineColor)};"></div>
                    `;
                    card.onclick = () => {
                        closeNodeEdgeMenu();
                        state.selectedStnId = sid;
                        state.busSelectedVariant = vIdx;
                        renderBusVariantBar();
                        renderCitybusNodeGraph();
                        renderSingleStationEditor();
                    };
                    nodesEl.appendChild(card);
                } else if (multiCol) {
                    const pill = document.createElement('button');
                    pill.type = 'button';
                    pill.className = 'bus-skip-pill';
                    pill.dataset.restoreStn = sid;
                    pill.dataset.busVar = String(vIdx);
                    pill.style.left = `${+cx.toFixed(1)}px`;
                    pill.style.top = `${+cy.toFixed(1)}px`;
                    pill.title = `令班次 ${CIRCLED_NUMS[vIdx]} 停靠「${st.localisedName.zh}」`;
                    pill.textContent = rIdx >= v.firstRow && rIdx <= v.lastRow ? '飛站 · +停靠' : '+ 加入此站';
                    pill.onclick = ev => {
                        ev.stopPropagation();
                        if (CB.restoreStopInVariant(state.param, vIdx, sid)) {
                            state.selectedStnId = sid;
                            state.busSelectedVariant = vIdx;
                            setParam(state.param);
                        }
                    };
                    nodesEl.appendChild(pill);
                }
            });
        });

        applyNodeZoom();
        vp.scrollTop = prevScrollTop;
        vp.scrollLeft = prevScrollLeft;
    }

    function renderNodeGraphOnly() {
        const p = state.param;
        if (p?.styleSystem === 'citybus') {
            renderCitybusNodeGraph();
            return;
        }
        const vp = $('#node-graph-viewport');
        const stage = $('#node-graph-stage');
        const svgEl = $('#node-graph-svg');
        const nodesEl = $('#node-graph-nodes');
        const banner = $('#node-pick-banner');
        if (!p || !vp || !stage || !svgEl || !nodesEl) return;

        const prevScrollTop = vp.scrollTop;
        const prevScrollLeft = vp.scrollLeft;

        const g = computeNodeEditorGraph(p);
        const lineColor = p.theme?.[2] || '#378abc';
        const pick = state.sidingPick;
        if (banner) banner.classList.toggle('active', Boolean(pick));

        const totalCount = Object.keys(g.pos).length;
        if ($('#node-stn-count')) $('#node-stn-count').textContent = `(${totalCount} 站)`;

        stage.style.width = `${g.stageW}px`;
        stage.style.height = `${g.stageH}px`;
        stage.dataset.w = String(g.stageW);
        stage.dataset.h = String(g.stageH);
        svgEl.setAttribute('width', g.stageW);
        svgEl.setAttribute('height', g.stageH);
        svgEl.setAttribute('viewBox', `0 0 ${g.stageW} ${g.stageH}`);
        svgEl.innerHTML = '';
        nodesEl.innerHTML = '';

        const shiftPath = (d, ox, oy) =>
            d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${+(Number(x) + ox).toFixed(2)},${+(Number(y) + oy).toFixed(2)}`);

        g.edges.forEach(edge => {
            const shiftedD = shiftPath(edge.d, g.offX, g.offY);
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', shiftedD);
            path.setAttribute('class', `node-wire${edge.isSiding ? ' siding' : ''}`);
            path.setAttribute('stroke', lineColor);
            svgEl.appendChild(path);

            if (pick && edge.key === pick.originKey) {
                const org = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                org.setAttribute('d', shiftedD);
                org.setAttribute('class', 'node-wire-origin');
                svgEl.appendChild(org);
            } else if (pick && edge.key && pick.legalByKey.has(edge.key)) {
                const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                hit.setAttribute('d', shiftedD);
                hit.setAttribute('class', 'node-wire-hit');
                hit.addEventListener('click', e => {
                    e.stopPropagation();
                    commitSidingTargetEdge(edge.key);
                });
                svgEl.appendChild(hit);
            }
        });

        Object.values(g.pos).forEach(n => {
            const st = p.stn_list[n.id];
            if (!st) return;
            const isBusHidden = Boolean(st.bus?.isHighway || st.bus?.busOnly);
            const trCount = st.transfer?.groups?.[0]?.lines?.length || 0;
            const hasOsi = (st.transfer?.groups?.[1]?.lines?.length || 0) > 0;
            const isCur = !isBusHidden && p.current_stn_idx === n.id;

            const card = document.createElement('button');
            card.type = 'button';
            card.dataset.stnId = n.id;
            card.className =
                'stn-node-card' +
                (isBusHidden ? ' is-bus-hidden' : '') +
                (!isBusHidden && n.id === state.selectedStnId ? ' active' : '') +
                (isCur ? ' is-current' : '');
            card.style.left = `${+(n.x - g.cardW / 2 + g.offX).toFixed(1)}px`;
            card.style.top = `${+(n.y - g.cardH / 2 + g.offY).toFixed(1)}px`;
            card.style.width = `${g.cardW}px`;
            card.style.height = `${g.cardH}px`;
            if (isBusHidden) {
                card.disabled = true;
                card.setAttribute('aria-disabled', 'true');
                card.title = `${st.localisedName.zh}（僅限城巴模式顯示，鐵路模式隱藏且不可編輯）`;
            } else {
                card.title = `${st.localisedName.zh} ${st.localisedName.en}${isCur ? '（當前站）' : ''}`;
            }

            const badgesHtml = isBusHidden
                ? `<span class="node-badge">${st.bus?.isHighway ? '公路·隱藏' : '巴士限定'}</span>`
                : [
                      trCount > 0 ? `<span class="node-badge">${trCount}線</span>` : '',
                      hasOsi ? `<span class="node-badge">通道</span>` : '',
                      st.special?.intercityTerminal ? `<span class="node-badge nr">NR</span>` : '',
                      isCur ? `<span class="node-cur-dot" title="當前站"></span>` : '',
                  ].join('');

            card.innerHTML = `
                <div class="node-title-row">
                    <span class="node-zh">${escapeAttr(st.localisedName.zh)}</span>
                    ${badgesHtml ? `<span class="node-badges">${badgesHtml}</span>` : ''}
                </div>
                <div class="node-en">${escapeAttr(st.localisedName.en)}</div>
                <div class="node-color-bar" style="background:${escapeAttr(isBusHidden ? '#52525b' : lineColor)};"></div>
            `;
            if (!isBusHidden) {
                card.onclick = () => {
                    if (state.sidingPick) return;
                    closeNodeEdgeMenu();
                    state.selectedStnId = n.id;
                    renderNodeGraphOnly();
                    renderSingleStationEditor();
                };
            }
            nodesEl.appendChild(card);
        });

        g.edges.forEach(edge => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'node-edge-plus';
            btn.style.left = `${+(edge.mx + g.offX).toFixed(1)}px`;
            btn.style.top = `${+(edge.my + g.offY).toFixed(1)}px`;
            if (edge.key) btn.dataset.edgeKey = edge.key;
            else btn.dataset.stubKey = `${edge.fromId}->${edge.toId}`;

            if (pick) {
                if (edge.key === pick.originKey) {
                    btn.classList.add('is-origin');
                    btn.textContent = '起';
                    btn.title = '支線起點線段';
                    btn.disabled = true;
                } else if (edge.key && pick.legalByKey.has(edge.key)) {
                    const target = pick.legalByKey.get(edge.key);
                    btn.classList.add('is-merge-target');
                    btn.textContent = '+ 匯合';
                    btn.title = `匯合至此（繞過 ${target.skippedNames.join('、')}）`;
                    btn.onclick = ev => {
                        ev.stopPropagation();
                        commitSidingTargetEdge(edge.key);
                    };
                } else {
                    btn.style.display = 'none';
                }
            } else {
                btn.textContent = '+';
                btn.title = edge.kind === 'stub' ? '於此端延伸新增車站' : '於此連線新增車站或支線';
                btn.setAttribute('aria-label', btn.title);
                btn.onclick = ev => {
                    ev.stopPropagation();
                    openNodeEdgeMenu(edge, btn);
                };
            }
            nodesEl.appendChild(btn);
        });

        applyNodeZoom();
        vp.scrollTop = prevScrollTop;
        vp.scrollLeft = prevScrollLeft;
    }

    function renderStationListAndEditor() {
        renderNodeGraphOnly();
        renderSingleStationEditor();
    }

    function renderCitybusStationEditor(ed, id, st) {
        const CB = global.VRMG_CITYBUS;
        const b = st.bus || {};
        const isHw = Boolean(b.isHighway);
        const railOp = b.railOperator || (b.mtrIcon ? 'mtr' : '');
        const topo = CB ? CB.resolveBusTopology(state.param) : { variants: [] };
        const multiVar = topo.variants.length >= 2;
        const vIdx = Math.min(state.busSelectedVariant, Math.max(0, topo.variants.length - 1));
        const inCurVar = multiVar && topo.variants[vIdx]?.servedSet?.has(id);
        const interchanges = Array.isArray(b.interchanges) ? b.interchanges : [];

        const ensureBusMeta = () => {
            if (!st.bus) st.bus = {};
            return st.bus;
        };
        const cleanupBusMeta = () => {
            if (st.bus && Object.keys(st.bus).length === 0) delete st.bus;
        };

        ed.innerHTML = `
            <div class="row-2">
                <label>中文站名 / 公路名<input type="text" id="ed-bus-zh" value="${escapeAttr(st.localisedName.zh)}" /></label>
                <label>英文站名 / Highway<input type="text" id="ed-bus-en" value="${escapeAttr(st.localisedName.en)}" /></label>
            </div>
            <label>節點類型
                <select id="ed-bus-kind" style="display:none;">
                    <option value="stop" data-seg="一般巴士站">一般巴士站</option>
                    <option value="highway" data-seg="公路 / 隧道（鐵路模式隱藏）">公路 / 隧道（鐵路模式隱藏）</option>
                </select>
                <div class="seg-switch" data-for="ed-bus-kind" role="radiogroup" aria-label="節點類型"></div>
            </label>
            ${isHw ? `
                <div class="muted" style="padding:4px 6px;background:rgba(234,179,8,0.12);border:1px solid rgba(234,179,8,0.3);border-radius:6px;color:#fef08a;">
                    公路 / 隧道虛擬節點：於城巴圖以圓角公路圖示顯示；切換至港鐵／九鐵模式時會自動隱藏且於節點圖灰顯鎖定。
                </div>
            ` : `
                <div class="row-2">
                    <label>分段收費（可選，如 5.40）<input type="text" id="ed-bus-fare" value="${escapeAttr(b.fare || '')}" placeholder="留空延續上一段" /></label>
                    <label>鐵路轉乘圖示
                        <select id="ed-bus-rail-op">
                            <option value="">無鐵路圖示</option>
                            <option value="mtr">港鐵 Logo (MTR)</option>
                            <option value="hsr">高鐵 (HSR)</option>
                            <option value="airport">機場 (Airport)</option>
                            <option value="lightrail">輕鐵 (Light Rail)</option>
                        </select>
                    </label>
                </div>
                <div class="row-2">
                    <label>附站名／鄰近地標（中文）<input type="text" id="ed-bus-lm-zh" value="${escapeAttr(b.landmarkZh || '')}" placeholder="右側灰色方塊" /></label>
                    <label>附站名（英文）<input type="text" id="ed-bus-lm-en" value="${escapeAttr(b.landmarkEn || '')}" placeholder="Nearby landmark" /></label>
                </div>
                <div class="row-2">
                    <label>地區分界標題（中文）<input type="text" id="ed-bus-dist-zh" value="${escapeAttr(b.districtZh || '')}" placeholder="如 北角 / 柴灣" /></label>
                    <label>地區分界（英文）<input type="text" id="ed-bus-dist-en" value="${escapeAttr(b.districtEn || '')}" placeholder="e.g. North Point" /></label>
                </div>
                <div class="row-2">
                    <label>站下備註（中文，可選）<input type="text" id="ed-bus-note-zh" value="${escapeAttr(b.noteZh || '')}" placeholder="如 *特別班次以此為總站" /></label>
                    <label>站下備註（英文，可選）<input type="text" id="ed-bus-note-en" value="${escapeAttr(b.noteEn || '')}" placeholder="Optional footnote" /></label>
                </div>
                <div class="sub-card">
                    <div class="row-actions" style="justify-content:space-between;flex-wrap:nowrap;">
                        <label class="inline-chk" style="font-weight:600;">
                            <input type="checkbox" id="ed-bus-direct-chk" ${b.directMins ? 'checked' : ''} />
                            站頂顯示「約 XX 分鐘直達」
                        </label>
                        <input type="text" id="ed-bus-direct-mins" value="${escapeAttr(b.directMins || '')}" placeholder="18" style="width:58px;text-align:center;" ${b.directMins ? '' : 'disabled'} title="預計分鐘數（如 18）" />
                    </div>
                </div>
                <div class="sub-card">
                    <div class="sub-head">
                        <span>站下轉乘路線板 (${interchanges.length} 排)</span>
                        <button type="button" id="btn-bus-add-ic" class="btn-xs">+ 新增轉乘排</button>
                    </div>
                    <div id="bus-ic-list" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;"></div>
                </div>
            `}
            <div class="row-actions">
                ${!multiVar ? `
                    <button type="button" id="btn-bus-stn-up" class="btn-sm">↑ 上移</button>
                    <button type="button" id="btn-bus-stn-down" class="btn-sm">↓ 下移</button>
                ` : ''}
                ${inCurVar ? `<button type="button" id="btn-bus-stn-skip" class="btn-sm">↷ 班次 ${CIRCLED_NUMS[vIdx]} 飛站</button>` : ''}
                <button type="button" id="btn-bus-stn-del" class="btn-sm btn-danger">刪除站點</button>
            </div>
        `;

        // Bind segmented switch for node kind
        const kindSel = $('#ed-bus-kind');
        if (kindSel) {
            kindSel.value = isHw ? 'highway' : 'stop';
            syncSegSwitch('ed-bus-kind');
            const kindSw = ed.querySelector('.seg-switch[data-for="ed-bus-kind"]');
            if (kindSw) {
                attachHorizontalSwipe(
                    kindSw,
                    () => Array.from(kindSw.querySelectorAll('.seg-opt')),
                    val => {
                        const bm = ensureBusMeta();
                        if (val === 'highway') bm.isHighway = true;
                        else delete bm.isHighway;
                        cleanupBusMeta();
                        setParam(state.param);
                    }
                );
            }
        }

        const commitBusBasic = () => {
            st.localisedName.zh = $('#ed-bus-zh').value;
            st.localisedName.en = $('#ed-bus-en').value;
            if (!isHw) {
                const bm = ensureBusMeta();
                const setOrDel = (k, v) => {
                    const t = String(v || '').trim();
                    if (t) bm[k] = t;
                    else delete bm[k];
                };
                setOrDel('fare', $('#ed-bus-fare').value);
                setOrDel('landmarkZh', $('#ed-bus-lm-zh').value);
                setOrDel('landmarkEn', $('#ed-bus-lm-en').value);
                setOrDel('districtZh', $('#ed-bus-dist-zh').value);
                setOrDel('districtEn', $('#ed-bus-dist-en').value);
                setOrDel('noteZh', $('#ed-bus-note-zh').value);
                setOrDel('noteEn', $('#ed-bus-note-en').value);
                const dirOn = $('#ed-bus-direct-chk')?.checked;
                if (dirOn) {
                    const mVal = ($('#ed-bus-direct-mins')?.value || '').trim() || '15';
                    bm.directMins = mVal;
                } else {
                    delete bm.directMins;
                }
                const rop = $('#ed-bus-rail-op').value;
                if (rop) {
                    bm.railOperator = rop;
                    if (rop === 'mtr') bm.mtrIcon = true;
                    else delete bm.mtrIcon;
                } else {
                    delete bm.railOperator;
                    delete bm.mtrIcon;
                }
                cleanupBusMeta();
            }
            setParam(state.param);
        };

        $('#ed-bus-zh').onchange = commitBusBasic;
        $('#ed-bus-en').onchange = commitBusBasic;
        if (!isHw) {
            $('#ed-bus-rail-op').value = railOp;
            ['#ed-bus-fare', '#ed-bus-rail-op', '#ed-bus-lm-zh', '#ed-bus-lm-en', '#ed-bus-dist-zh', '#ed-bus-dist-en', '#ed-bus-note-zh', '#ed-bus-note-en', '#ed-bus-direct-chk', '#ed-bus-direct-mins'].forEach(sel => {
                $(sel).addEventListener('change', commitBusBasic);
            });

            // Inline B14-style bus interchange editor
            const icBox = $('#bus-ic-list');
            const icColorPresets = [
                { k: '', lbl: '配色...', bg: '', fg: '' },
                { k: 'normal', lbl: '黃黑', bg: '#ffdf1c', fg: '#111111' },
                { k: 'blue', lbl: '藍白', bg: '#005bac', fg: '#ffffff' },
                { k: 'red', lbl: '紅白', bg: '#e20010', fg: '#ffffff' },
                { k: 'green', lbl: '西隧綠', bg: '#2b6e3f', fg: '#ffffff' },
                { k: 'night', lbl: '通宵黑黃', bg: '#111111', fg: '#ffde00' },
                { k: 'airport', lbl: '機場棗紅', bg: '#8e1b22', fg: '#ffffff' },
            ];
            if (!interchanges.length) {
                icBox.innerHTML = '<div class="muted">可加入多排轉乘路線板（如 B14 大欖隧道轉乘 967 / 967X / 969 往天水圍）。</div>';
            } else {
                interchanges.forEach((icRow, icIdx) => {
                    const gEl = document.createElement('div');
                    gEl.className = 'bus-ic-group';
                    gEl.innerHTML = `
                        <div class="row-actions" style="justify-content:space-between;">
                            <span class="muted" style="font-weight:700;color:#e4e4e7;">轉乘排 #${icIdx + 1}</span>
                            <button type="button" class="btn-xs btn-danger ic-del-row">刪除排</button>
                        </div>
                        <div class="row-2">
                            <input type="text" class="ic-dest-zh" value="${escapeAttr(icRow.destZh)}" placeholder="目的地中文（如 天水圍）" />
                            <input type="text" class="ic-dest-en" value="${escapeAttr(icRow.destEn)}" placeholder="Destination EN" />
                        </div>
                        <div class="bus-ic-routes"></div>
                        <button type="button" class="btn-xs ic-add-rt" style="align-self:flex-start;">+ 新增轉乘路線</button>
                    `;
                    gEl.querySelector('.ic-del-row').onclick = () => {
                        st.bus.interchanges.splice(icIdx, 1);
                        if (!st.bus.interchanges.length) delete st.bus.interchanges;
                        cleanupBusMeta();
                        setParam(state.param);
                    };
                    gEl.querySelector('.ic-dest-zh').onchange = e => { icRow.destZh = e.target.value; setParam(state.param); };
                    gEl.querySelector('.ic-dest-en').onchange = e => { icRow.destEn = e.target.value; setParam(state.param); };

                    const rtBox = gEl.querySelector('.bus-ic-routes');
                    (icRow.routes || []).forEach((rt, rtIdx) => {
                        const rRow = document.createElement('div');
                        rRow.className = 'bus-ic-rt-row';
                        rRow.innerHTML = `
                            <input type="text" class="ic-rt-num" value="${escapeAttr(rt.num)}" placeholder="967" />
                            <input type="color" class="ic-rt-bg" value="${escapeAttr(rt.bg || '#ffdf1c')}" title="牌面底色" />
                            <input type="color" class="ic-rt-fg" value="${escapeAttr(rt.fg || '#111111')}" title="牌面字色" />
                            <select class="ic-rt-pre">${icColorPresets.map(c => `<option value="${c.k}">${c.lbl}</option>`).join('')}</select>
                            <button type="button" class="btn-xs btn-danger ic-rt-del">✕</button>
                        `;
                        rRow.querySelector('.ic-rt-num').onchange = e => { rt.num = e.target.value.trim(); setParam(state.param); };
                        rRow.querySelector('.ic-rt-bg').onchange = e => { rt.bg = e.target.value; setParam(state.param); };
                        rRow.querySelector('.ic-rt-fg').onchange = e => { rt.fg = e.target.value; setParam(state.param); };
                        rRow.querySelector('.ic-rt-pre').onchange = e => {
                            const hit = icColorPresets.find(c => c.k === e.target.value);
                            if (hit && hit.bg) {
                                rt.bg = hit.bg;
                                rt.fg = hit.fg;
                                setParam(state.param);
                            }
                        };
                        rRow.querySelector('.ic-rt-del').onclick = () => {
                            icRow.routes.splice(rtIdx, 1);
                            setParam(state.param);
                        };
                        rtBox.appendChild(rRow);
                    });

                    gEl.querySelector('.ic-add-rt').onclick = () => {
                        if (!Array.isArray(icRow.routes)) icRow.routes = [];
                        icRow.routes.push({ num: '969', bg: '#2b6e3f', fg: '#ffffff' });
                        setParam(state.param);
                    };
                    icBox.appendChild(gEl);
                });
            }

            $('#btn-bus-add-ic').onclick = () => {
                const bm = ensureBusMeta();
                if (!Array.isArray(bm.interchanges)) bm.interchanges = [];
                bm.interchanges.push({
                    destZh: '轉乘方向',
                    destEn: 'Interchange',
                    routes: [{ num: '967', bg: '#2b6e3f', fg: '#ffffff' }],
                });
                setParam(state.param);
            };
        }

        if ($('#btn-bus-stn-up')) $('#btn-bus-stn-up').onclick = () => moveLinearStation(id, -1);
        if ($('#btn-bus-stn-down')) $('#btn-bus-stn-down').onclick = () => moveLinearStation(id, 1);
        if ($('#btn-bus-stn-skip')) {
            $('#btn-bus-stn-skip').onclick = () => {
                if (CB.skipStopInVariant(state.param, vIdx, id)) {
                    setParam(state.param);
                    showToast(`班次 ${CIRCLED_NUMS[vIdx]} 已設為飛站`);
                } else {
                    showToast('每條班次至少需保留 2 個站點', true);
                }
            };
        }
        $('#btn-bus-stn-del').onclick = () => {
            if (Array.isArray(state.param.bus?.variants) && state.param.bus.variants.length) {
                const canDelete = state.param.bus.variants.every(
                    v => !v.stopIds.includes(id) || v.stopIds.length > 2
                );
                if (!canDelete) {
                    showToast('至少需保留 2 個站點，若僅單一班次不停靠請按「飛站」', true);
                    return;
                }
                state.param.bus.variants.forEach(v => {
                    v.stopIds = v.stopIds.filter(sid => sid !== id);
                });
            }
            deleteLinearStation(id);
        };
    }

    function renderSingleStationEditor() {
        const ed = $('#stn-editor-body');
        const id = state.selectedStnId;
        const st = state.param.stn_list[id];
        if (!st) {
            ed.innerHTML = '<div class="muted">請選擇或新增車站</div>';
            return;
        }
        if (state.param.styleSystem === 'citybus') {
            renderCitybusStationEditor(ed, id, st);
            return;
        }
        if (st.bus?.isHighway || st.bus?.busOnly) {
            ed.innerHTML = '<div class="muted">此節點為巴士模式專用（公路／特別班次），於鐵路模式下已自動隱藏且不可編輯。</div>';
            return;
        }

        const direct = st.transfer?.groups?.[0]?.lines || [];
        const osi = st.transfer?.groups?.[1] || null;
        const isCurrent = state.param.current_stn_idx === id;
        const routes = global.VRMG_GRAPH.getRoutes(state.param.stn_list);
        const termStations = global.VRMG_GRAPH.getTerminalStations(state.param.stn_list, routes);
        const promptToCity = Boolean(st.special?.promptToCity);
        const toCityDirs = Array.isArray(st.special?.toCityDirs) ? st.special.toCityDirs : [];

        const customFacKeys = Object.keys(state.assets.icons).filter(
            k => !BUILTIN_FACILITIES.some(f => f.key === k)
        );
        const allFacItems = [...BUILTIN_FACILITIES, ...customFacKeys.map(k => ({ key: k, label: k }))];
        const curFac = st.facility || '';
        const facGridHtml = allFacItems
            .map(item => {
                const active = curFac === item.key;
                const url = resolveFacilityPreviewUrl(item.key);
                const iconBox = url
                    ? `<span class="fac-icon-box"><img src="${escapeAttr(url)}" alt="" /></span>`
                    : `<span class="fac-icon-box none"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="5"/><line x1="4.5" y1="11.5" x2="11.5" y2="4.5"/></svg></span>`;
                return `<button type="button" class="fac-tile${active ? ' active' : ''}" data-facility="${escapeAttr(item.key)}" role="radio" aria-checked="${active ? 'true' : 'false'}" title="${escapeAttr(item.label)}">${iconBox}<span class="fac-lbl">${escapeAttr(item.label)}</span></button>`;
            })
            .join('');

        ed.innerHTML = `
            <div class="row-2">
                <label>中文站名<input type="text" id="ed-stn-zh" value="${escapeAttr(st.localisedName.zh)}" /></label>
                <label>英文站名<input type="text" id="ed-stn-en" value="${escapeAttr(st.localisedName.en)}" /></label>
            </div>
            <div class="row-2">
                <label>中文副名（可選）<input type="text" id="ed-stn-sec-zh" placeholder="如：（只限賽馬日）" value="${escapeAttr(st.localisedSecondaryName?.zh || '')}" /></label>
                <label>英文副名（可選）<input type="text" id="ed-stn-sec-en" placeholder="如：(Racing Day Only)" value="${escapeAttr(st.localisedSecondaryName?.en || '')}" /></label>
            </div>
            <div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:2px;">
                    <span class="muted">車站圖示（顯示於站名外側）</span>
                    <button type="button" id="btn-set-cur" class="btn-sm ${isCurrent ? 'btn-accent' : ''}">${isCurrent ? '已設為當前站' : '設為當前站'}</button>
                </div>
                <div id="ed-stn-facility-grid" class="fac-grid" role="radiogroup" aria-label="車站圖示">${facGridHtml}</div>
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

        const commitStation = () => {
            st.localisedName.zh = $('#ed-stn-zh').value;
            st.localisedName.en = $('#ed-stn-en').value;
            const sz = $('#ed-stn-sec-zh').value.trim();
            const se = $('#ed-stn-sec-en').value.trim();
            if (sz || se) st.localisedSecondaryName = { zh: sz, en: se };
            else delete st.localisedSecondaryName;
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
        ['#ed-stn-zh', '#ed-stn-en', '#ed-stn-sec-zh', '#ed-stn-sec-en', '#ed-stn-nr', '#ed-stn-show-dest', '#ed-stn-prompt-city'].forEach(sel => {
            $(sel).addEventListener('change', commitStation);
        });
        $$('#ed-stn-facility-grid .fac-tile').forEach(tile => {
            tile.onclick = () => {
                st.facility = tile.dataset.facility || '';
                setParam(state.param);
            };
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

    let presetPickerKind = 'rail';
    let presetPickerCat = 'all';

    function loadPresetByKey(key) {
        const target = getPresetMap()[key];
        if (!target) return false;
        if ($('#sel-preset')) $('#sel-preset').value = key;
        state.selectedStnId = '';
        state.busSelectedVariant = 0;
        state.lastUseU = null;
        state.sidingPick = null;
        closeNodeEdgeMenu();
        const catEntry = (global.VRMG_PRESETS.PRESET_CATALOG || []).find(c => c.id === key);
        const nextStyle =
            target.styleSystem ||
            (catEntry?.category === 'bus'
                ? 'citybus'
                : catEntry?.category === 'hk'
                  ? 'mtr'
                  : state.param.styleSystem === 'citybus'
                    ? 'mtr'
                    : state.param.styleSystem);
        setParam({ ...target, styleSystem: nextStyle }, false, { resetSmartPlat: true });
        showToast(`已載入範本：${target.line_name[0]}`);
        return true;
    }

    function loadRandomShijingRoute() {
        const rnd = global.VRMG_PRESETS.buildRandomShijingPreset();
        if (!rnd) return;
        if ($('#sel-preset')) $('#sel-preset').value = '';
        state.selectedStnId = '';
        state.lastUseU = null;
        state.sidingPick = null;
        closeNodeEdgeMenu();
        const railStyle = state.param.styleSystem === 'kcrc' ? 'kcrc' : 'mtr';
        setParam({ ...rnd, styleSystem: railStyle }, false, { resetSmartPlat: true });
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
        const railAllList = hkList.concat(toshList);
        const busList = catalog.filter(x => x.category === 'bus' && matches(x));

        if ($('#pp-kind-cnt-rail')) $('#pp-kind-cnt-rail').textContent = `(${railAllList.length})`;
        if ($('#pp-kind-cnt-bus')) $('#pp-kind-cnt-bus').textContent = `(${busList.length})`;
        if ($('#pp-cnt-all')) $('#pp-cnt-all').textContent = `(${railAllList.length})`;
        if ($('#pp-cnt-hk')) $('#pp-cnt-hk').textContent = `(${hkList.length})`;
        if ($('#pp-cnt-tosh')) $('#pp-cnt-tosh').textContent = `(${toshList.length})`;

        modal.querySelectorAll('.pp-kind-btn').forEach(btn => {
            const on = btn.dataset.kind === presetPickerKind;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        const railTabs = $('#pp-rail-tabs');
        const createBtn = $('#btn-create-random-route');
        if (railTabs) railTabs.style.display = presetPickerKind === 'bus' ? 'none' : 'flex';
        if (createBtn) createBtn.style.display = presetPickerKind === 'bus' ? 'none' : '';

        modal.querySelectorAll('.pp-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.cat === presetPickerCat);
        });

        const activeSelId = $('#sel-preset')?.value || '';
        const buildGrid = items => {
            const grid = document.createElement('div');
            grid.className = 'pp-grid';
            items.forEach(item => {
                const isBusItem = item.category === 'bus';
                const badgeCols =
                    isBusItem && global.VRMG_CITYBUS
                        ? global.VRMG_CITYBUS.resolveBadgeColors(item.preset)
                        : { bg: item.preset.theme?.[2] || '#378abc', fg: contrastInk(item.preset.theme?.[2] || '#378abc') };
                const col = badgeCols.bg;
                const ink = badgeCols.fg;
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
            presetPickerKind === 'bus'
                ? [{ title: '城巴乳豬紙路線範本', items: busList }]
                : presetPickerCat === 'hk'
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
        presetPickerKind = state.param?.styleSystem === 'citybus' ? 'bus' : 'rail';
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
        modal.querySelectorAll('.pp-kind-btn').forEach(btn => {
            btn.onclick = () => {
                presetPickerKind = btn.dataset.kind === 'bus' ? 'bus' : 'rail';
                renderPresetPickerBody();
            };
        });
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

    function deleteLinearStation(stnId) {
        const res = global.VRMG_GRAPH.deleteStationSafe(state.param.stn_list, stnId);
        if (!res.ok) {
            if (res.reason === 'last') showToast('至少需保留一個車站', true);
            else if (res.reason === 'junction') showToast('分叉或匯合節點請先移除支線車站', true);
            return;
        }
        if (state.param.current_stn_idx === stnId) state.param.current_stn_idx = '';
        state.selectedStnId = res.nextSelected;
        state.sidingPick = null;
        setParam(state.param);
    }

    function escapeAttr(str) {
        return String(str || '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
    }

    function switchTab(tabName) {
        $$('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
        $$('.tab-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === tabName));
        closeNodeEdgeMenu();
        if (tabName === 'stations') requestAnimationFrame(() => applyNodeZoom());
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

    function syncSegSwitch(selectId) {
        const sw = document.querySelector(`.seg-switch[data-for="${selectId}"]`);
        const sel = document.getElementById(selectId);
        if (!sw || !sel) return;
        const opts = Array.from(sel.options || []);
        const curVal = sel.value;
        const isSingle = opts.length <= 1;
        sw.classList.toggle('is-single', isSingle);
        sw.classList.toggle('is-disabled', Boolean(sel.disabled) && !isSingle);

        sw.innerHTML = '';
        opts.forEach(opt => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const on = opt.value === curVal;
            btn.className = 'seg-opt' + (on ? ' active' : '');
            btn.dataset.val = opt.value;
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
            btn.title = opt.textContent || '';
            btn.textContent = opt.dataset.seg || opt.textContent || '';
            sw.appendChild(btn);
        });
    }

    function attachHorizontalSwipe(container, getItems, onSelectVal) {
        if (!container) return;
        let downX = 0;
        let downY = 0;
        let startIdx = -1;
        let swiping = false;
        let suppressClick = false;

        container.addEventListener('pointerdown', e => {
            const items = getItems();
            if (!items || items.length <= 1) return;
            if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
            downX = e.clientX;
            downY = e.clientY;
            startIdx = items.findIndex(b => b.classList.contains('active'));
            swiping = false;
        });

        container.addEventListener('pointermove', e => {
            if (startIdx < 0) return;
            const items = getItems();
            if (!items || items.length <= 1) return;
            const dx = e.clientX - downX;
            const dy = e.clientY - downY;
            if (!swiping) {
                if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return;
                swiping = true;
                try { container.setPointerCapture(e.pointerId); } catch (_) {}
            }
            const rect = container.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / Math.max(1, rect.width)));
            let targetIdx = Math.floor(ratio * items.length);
            if (targetIdx === startIdx && Math.abs(dx) >= 18) {
                targetIdx = dx > 0 ? Math.min(items.length - 1, startIdx + 1) : Math.max(0, startIdx - 1);
            }
            const targetVal = items[targetIdx].dataset.val ?? items[targetIdx].dataset.style;
            items.forEach(b => {
                const v = b.dataset.val ?? b.dataset.style;
                const on = v === targetVal;
                b.classList.toggle('active', on);
                b.setAttribute('aria-checked', on ? 'true' : 'false');
            });
        });

        const finishSwipe = e => {
            if (startIdx < 0) return;
            const wasSwiping = swiping;
            const items = getItems();
            const activeItem = items.find(b => b.classList.contains('active'));
            const targetVal = activeItem ? (activeItem.dataset.val ?? activeItem.dataset.style) : null;
            startIdx = -1;
            swiping = false;
            if (wasSwiping) {
                suppressClick = true;
                setTimeout(() => { suppressClick = false; }, 60);
                if (targetVal !== null) onSelectVal(targetVal);
                try { container.releasePointerCapture(e.pointerId); } catch (_) {}
            }
        };

        container.addEventListener('pointerup', finishSwipe);
        container.addEventListener('pointercancel', finishSwipe);
        container.addEventListener('click', e => {
            if (suppressClick) return;
            const item = e.target.closest('button');
            if (!item || !container.contains(item)) return;
            const val = item.dataset.val ?? item.dataset.style;
            if (val !== undefined) onSelectVal(val);
        });
    }

    function setupSegSwitches() {
        $$('.seg-switch[data-for]').forEach(sw => {
            const selId = sw.dataset.for;
            attachHorizontalSwipe(
                sw,
                () => {
                    const sel = document.getElementById(selId);
                    if (!sel || sel.disabled || sel.options.length <= 1) return [];
                    return Array.from(sw.querySelectorAll('.seg-opt'));
                },
                val => {
                    const sel = document.getElementById(selId);
                    if (!sel || sel.disabled || sel.options.length <= 1) return;
                    if (sel.value === val) {
                        syncSegSwitch(selId);
                        return;
                    }
                    sel.value = val;
                    sel.dispatchEvent(new Event('change'));
                }
            );
        });

        const styleSw = $('#style-switch');
        if (styleSw) {
            attachHorizontalSwipe(
                styleSw,
                () => Array.from(styleSw.querySelectorAll('.style-opt')),
                nextStyle => {
                    const normalized = nextStyle === 'citybus' ? 'citybus' : nextStyle === 'kcrc' ? 'kcrc' : 'mtr';
                    if (state.param.styleSystem === normalized) {
                        syncControlsFromParam();
                        return;
                    }
                    state.param.styleSystem = normalized;
                    if (normalized === 'citybus' && state.param.bus) {
                        // When entering Citybus mode from a railway line, default to showing route number if one exists, else zh/en route name
                        if (!state.param.bus.routeNumber) {
                            state.param.bus.routeDisplayMode = 'name';
                        }
                    }
                    setParam(state.param);
                    showToast(
                        normalized === 'citybus'
                            ? '已切換至城巴乳豬紙 Style (A4)'
                            : normalized === 'kcrc'
                              ? '已切換至九廣鐵路 Style'
                              : '已切換至港鐵 Style'
                    );
                }
            );
        }
    }

    function autoSyncArrowSide(plat) {
        if (!plat || plat.arrowSide === 'none') return;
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
        setupSegSwitches();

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

        const bindNodeZoomTools = () => {
            const stepZoom = mult => {
                const base = state.nodeLastZoom || 1;
                state.nodeZoom = Math.min(1.6, Math.max(0.45, Math.round(base * mult * 100) / 100));
                applyNodeZoom();
            };
            ['#btn-node-zoom-in', '#btn-node-modal-zoom-in'].forEach(sel => {
                if ($(sel)) $(sel).onclick = () => stepZoom(1.18);
            });
            ['#btn-node-zoom-out', '#btn-node-modal-zoom-out'].forEach(sel => {
                if ($(sel)) $(sel).onclick = () => stepZoom(1 / 1.18);
            });
            ['#btn-node-zoom-reset', '#btn-node-modal-zoom-reset'].forEach(sel => {
                if ($(sel)) {
                    $(sel).onclick = () => {
                        state.nodeZoom = 1;
                        applyNodeZoom();
                    };
                }
            });
            ['#btn-node-zoom-fit', '#btn-node-modal-zoom-fit'].forEach(sel => {
                if ($(sel)) {
                    $(sel).onclick = () => {
                        state.nodeZoom = 'fit';
                        applyNodeZoom();
                    };
                }
            });
            if ($('#btn-node-expand')) $('#btn-node-expand').onclick = () => openNodeExpandModal(true);
            if ($('#node-expand-close')) $('#node-expand-close').onclick = () => openNodeExpandModal(false);
            if ($('#node-expand-modal')) {
                $('#node-expand-modal').addEventListener('click', e => {
                    if (e.target === $('#node-expand-modal')) openNodeExpandModal(false);
                });
            }
            if ($('#btn-cancel-siding-pick')) {
                $('#btn-cancel-siding-pick').onclick = () => {
                    state.sidingPick = null;
                    renderNodeGraphOnly();
                };
            }

            const vp = $('#node-graph-viewport');
            if (vp) {
                let drag = null;
                vp.addEventListener('pointerdown', e => {
                    closeNodeEdgeMenu();
                    if (e.pointerType !== 'mouse' || e.button !== 0) return;
                    if (e.target.closest('button, .stn-node-card, .node-wire-hit')) return;
                    drag = { x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
                    vp.classList.add('dragging');
                    vp.setPointerCapture(e.pointerId);
                });
                vp.addEventListener('pointermove', e => {
                    if (!drag) return;
                    vp.scrollLeft = drag.sl - (e.clientX - drag.x);
                    vp.scrollTop = drag.st - (e.clientY - drag.y);
                });
                const endDrag = () => {
                    drag = null;
                    vp.classList.remove('dragging');
                };
                vp.addEventListener('pointerup', endDrag);
                vp.addEventListener('pointercancel', endDrag);
                vp.addEventListener('wheel', e => {
                    if (!(e.ctrlKey || e.metaKey)) return;
                    e.preventDefault();
                    stepZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12);
                }, { passive: false });
            }

            document.addEventListener('pointerdown', e => {
                if (!e.target.closest('#node-edge-menu, .node-edge-plus')) closeNodeEdgeMenu();
            });
            document.addEventListener('keydown', e => {
                if (e.key !== 'Escape') return;
                if ($('#node-edge-menu')?.classList.contains('open')) {
                    closeNodeEdgeMenu();
                } else if (state.sidingPick) {
                    state.sidingPick = null;
                    renderNodeGraphOnly();
                } else if (state.nodeExpanded) {
                    openNodeExpandModal(false);
                }
            });
        };
        bindNodeZoomTools();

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
                state.autoDualPlat = false;
                state.prevSinglePlatNums = null;
                setParam(state.param, false, { manualPlatEdit: true });
            };
        });

        $$('#style-switch .style-opt').forEach(btn => {
            btn.title =
                btn.dataset.style === 'citybus'
                    ? '城巴乳豬紙 Style (A4)'
                    : btn.dataset.style === 'kcrc'
                      ? '九廣鐵路 Style'
                      : '港鐵 Style';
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
        bind('#inp-line-color', el => {
            state.param.theme[2] = el.value;
            if (state.param.styleSystem === 'citybus' && state.param.bus) {
                state.param.bus.badgeColorMode = 'theme';
            }
        });
        bind('#inp-line-fg', el => {
            state.param.theme[3] = el.value;
            if (state.param.styleSystem === 'citybus' && state.param.bus) {
                state.param.bus.badgeColorMode = 'theme';
            }
        });
        bind('#inp-header-color', el => (state.param.headerColor = el.value));
        bind('#inp-bg-color', el => (state.param.bgColor = el.value));

        // Citybus Tab 1 bindings
        bind('#inp-bus-route-num', el => {
            if (!state.param.bus) state.param.bus = {};
            const prev = (state.param.bus.routeNumber || '').trim();
            const next = el.value.trim();
            state.param.bus.routeNumber = next;
            if (!prev && next) state.param.bus.routeDisplayMode = 'number';
        });
        bind('#sel-bus-display-mode', el => {
            if (state.param.bus) state.param.bus.routeDisplayMode = el.value;
        });
        bind('#sel-bus-tone', el => {
            if (state.param.bus) state.param.bus.themeTone = el.value === 'yellow' ? 'yellow' : 'blue';
        });
        $$('#bus-badge-presets .bus-preset-chip').forEach(chip => {
            chip.onclick = () => {
                if (!state.param.bus) state.param.bus = {};
                state.param.bus.badgeColorMode = chip.dataset.preset;
                if (chip.dataset.bg) state.param.theme[2] = chip.dataset.bg;
                if (chip.dataset.fg) state.param.theme[3] = chip.dataset.fg;
                setParam(state.param);
            };
        });
        bind('#inp-bus-dest-zh', el => (state.param.bus.destZh = el.value));
        bind('#inp-bus-dest-en', el => (state.param.bus.destEn = el.value));
        bind('#inp-bus-via-zh', el => (state.param.bus.viaZh = el.value));
        bind('#inp-bus-via-en', el => (state.param.bus.viaEn = el.value));
        bind('#inp-bus-slogan-zh', el => (state.param.bus.sloganZh = el.value));
        bind('#inp-bus-slogan-en', el => (state.param.bus.sloganEn = el.value));
        bind('#inp-bus-split-threshold', el => (state.param.bus.splitThreshold = Math.max(8, Math.min(40, Number(el.value) || 22))));
        bind('#inp-bus-tt-origin-zh', el => (state.param.bus.timetableOriginZh = el.value));
        bind('#inp-bus-tt-origin-en', el => (state.param.bus.timetableOriginEn = el.value));
        bind('#inp-bus-tt-rem-zh', el => (state.param.bus.timetableRemarksZh = el.value));
        bind('#inp-bus-tt-rem-en', el => (state.param.bus.timetableRemarksEn = el.value));
        if ($('#chk-bus-show-bbi')) {
            $('#chk-bus-show-bbi').onchange = () => {
                if (!state.param.bus) state.param.bus = {};
                state.param.bus.showBbi = $('#chk-bus-show-bbi').checked;
                setParam(state.param);
            };
        }
        bind('#inp-bus-bbi-url', el => {
            if (!state.param.bus) state.param.bus = {};
            state.param.bus.bbiUrl = el.value;
        });
        bind('#sel-bus-logo-mode', el => {
            if (!state.param.bus) state.param.bus = {};
            state.param.bus.logoMode = el.value;
        });
        if ($('#btn-bus-upload-logo') && $('#file-bus-logo')) {
            $('#btn-bus-upload-logo').onclick = () => $('#file-bus-logo').click();
            $('#file-bus-logo').onchange = e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    if (!state.param.bus) state.param.bus = {};
                    state.param.bus.customLogoDataUrl = String(reader.result || '');
                    state.param.bus.logoMode = 'custom';
                    setParam(state.param);
                };
                reader.readAsDataURL(file);
                e.target.value = '';
            };
        }
        bind('#inp-bus-eff-zh', el => (state.param.bus.effectiveDateZh = el.value));
        bind('#inp-bus-eff-en', el => (state.param.bus.effectiveDateEn = el.value));
        bind('#inp-bus-website', el => (state.param.bus.website = el.value));
        bind('#inp-bus-hotline', el => (state.param.bus.hotline = el.value));
        if ($('#btn-bus-add-tt-group')) {
            $('#btn-bus-add-tt-group').onclick = () => {
                if (!Array.isArray(state.param.bus.timetableGroups)) state.param.bus.timetableGroups = [];
                state.param.bus.timetableGroups.push({
                    titleZh: '星期六、日及公眾假期',
                    titleEn: 'Sat, Sun & Public Holiday',
                    noteZh: '',
                    noteEn: '',
                    rows: [{ variant: '', time: '0600 - 2330', headway: '20', noService: false }],
                });
                setParam(state.param);
            };
        }
        if ($('#btn-bus-add-oct')) {
            $('#btn-bus-add-oct').onclick = () => {
                if (!Array.isArray(state.param.bus.octopusFares)) state.param.bus.octopusFares = [];
                state.param.bus.octopusFares.push({ labelZh: '起點往指定分段站', labelEn: 'Origin to Section Stop', fare: '4.5' });
                setParam(state.param);
            };
        }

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

        const inpPlat = $('#inp-plat-nums');
        if (inpPlat) {
            inpPlat.addEventListener('change', () => {
                const arr = inpPlat.value
                    .split(/[,，/\s]+/)
                    .map(s => s.trim())
                    .filter(Boolean)
                    .slice(0, 4);
                state.param.platform.nums = arr.length ? arr : ['1'];
                state.autoDualPlat = false;
                state.prevSinglePlatNums = null;
                setParam(state.param, false, { manualPlatEdit: true });
            });
        }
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
                state.sidingPick = null;
                closeNodeEdgeMenu();
                setParam(parsed, true, { resetSmartPlat: true });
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
                state.sidingPick = null;
                closeNodeEdgeMenu();
                setParam(parsed, false, { resetSmartPlat: true });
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
            { key: 'liheiPro', family: 'LiHei Pro', weight: '400', test: "400 40px 'LiHei Pro'" },
            { key: 'gillSansRegular', family: 'Gill Sans Citybus', weight: '400', test: "400 40px 'Gill Sans Citybus'" },
            { key: 'gillSansBold', family: 'Gill Sans Citybus', weight: '700', test: "700 40px 'Gill Sans Citybus'" },
            { key: 'robotoCondensedMedium', family: 'Roboto Condensed Citybus', weight: '400', test: "400 40px 'Roboto Condensed Citybus'" },
            { key: 'sfProExpandedHeavy', family: 'SF Pro Expanded Citybus', weight: '400', test: "400 40px 'SF Pro Expanded Citybus'" },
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
