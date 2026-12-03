/**
 * Graph normalization, branch/route traversal, station state, destination resolver, and dynamic transfer filtering.
 * Architecture derived from railmapgen/rmg (graph-theory-util.ts, methods/share.ts, destination-mtr.tsx).
 */
(function (global) {
    'use strict';

    const StationState = Object.freeze({
        PASSED: -1,
        CURRENT: 0,
        FUTURE: 1,
    });

    const GENERIC_IDS = new Set(['', 'custom', 'other', 'line', 'unknown']);

    function cloneDeep(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function normalizeNameTuple(name, fallbackZh = '', fallbackEn = '') {
        if (Array.isArray(name)) {
            return [String(name[0] ?? fallbackZh), String(name[1] ?? fallbackEn)];
        }
        if (name && typeof name === 'object') {
            return [String(name.zh ?? name['zh-Hant'] ?? fallbackZh), String(name.en ?? fallbackEn)];
        }
        return [String(fallbackZh), String(fallbackEn)];
    }

    function normalizeLineItem(raw) {
        if (!raw) return null;
        const [zh, en] = normalizeNameTuple(raw.name || raw.localisedName, raw.zh || '', raw.en || '');
        let theme = raw.theme;
        if (!Array.isArray(theme) || theme.length < 3) {
            const color = raw.color || raw.colour || '#378abc';
            const fg = raw.fg || '#ffffff';
            const id = raw.id || raw.lineId || 'custom';
            theme = ['custom', id, color, fg];
        }
        const facility = raw.facility || raw.icon || '';
        return {
            theme: [
                String(theme[0] || 'custom'),
                String(theme[1] || 'custom'),
                String(theme[2] || '#378abc'),
                String(theme[3] || '#ffffff'),
            ],
            name: [zh, en],
            ...(facility ? { facility: String(facility) } : {}),
            ...(raw.noTick ? { noTick: true } : {}),
            ...(raw.showInDest ? { showInDest: true } : {}),
        };
    }

    function normalizeStation(rawId, raw) {
        const loc = raw.localisedName
            ? {
                  zh: String(raw.localisedName.zh ?? raw.localisedName['zh-Hant'] ?? raw.localisedName['zh-Hans'] ?? ''),
                  en: String(raw.localisedName.en ?? ''),
              }
            : {
                  zh: String(Array.isArray(raw.name) ? raw.name[0] ?? '' : raw.zh ?? ''),
                  en: String(Array.isArray(raw.name) ? raw.name[1] ?? '' : raw.en ?? ''),
              };

        const secLoc = raw.localisedSecondaryName
            ? {
                  zh: String(raw.localisedSecondaryName.zh ?? ''),
                  en: String(raw.localisedSecondaryName.en ?? ''),
              }
            : raw.secondaryName
              ? {
                    zh: String(raw.secondaryName[0] ?? ''),
                    en: String(raw.secondaryName[1] ?? ''),
                }
              : raw.secZh || raw.secEn
                ? { zh: String(raw.secZh ?? ''), en: String(raw.secEn ?? '') }
                : undefined;

        const rawTransfer = raw.transfer || {};
        const rawGroups = Array.isArray(rawTransfer.groups) ? rawTransfer.groups : [];
        const g0Lines = (rawGroups[0]?.lines || []).map(normalizeLineItem).filter(Boolean);
        const groups = [{ lines: g0Lines }];

        if (rawGroups[1] && Array.isArray(rawGroups[1].lines) && rawGroups[1].lines.length > 0) {
            const osiName = normalizeNameTuple(rawGroups[1].name, '', '');
            groups.push({
                name: osiName,
                ...(rawGroups[1].nameAbove || rawGroups[1].name_above ? { nameAbove: true } : {}),
                lines: rawGroups[1].lines.map(normalizeLineItem).filter(Boolean),
            });
        }

        const isNr = Boolean(
            raw.special?.intercityTerminal ||
                raw.nr ||
                raw.isIntercityTerminal ||
                raw.facility === 'nr' ||
                raw.facility === 'intercity'
        );

        const toCityDirs = Array.isArray(raw.special?.toCityDirs)
            ? [...new Set(raw.special.toCityDirs.map(String).filter(Boolean))]
            : [];

        const rawBus = raw.bus || {};
        const busMeta = {};
        if (rawBus.isHighway || raw.isHighway) busMeta.isHighway = true;
        if (rawBus.busOnly || raw.busOnly) busMeta.busOnly = true;
        const railOp = String(rawBus.railOperator || (rawBus.mtrIcon || raw.mtrIcon ? 'mtr' : '')).trim();
        if (railOp) {
            busMeta.railOperator = railOp;
            if (railOp === 'mtr') busMeta.mtrIcon = true;
        }
        if (rawBus.landmarkZh) busMeta.landmarkZh = String(rawBus.landmarkZh);
        if (rawBus.landmarkEn) busMeta.landmarkEn = String(rawBus.landmarkEn);
        if (rawBus.fare !== undefined && String(rawBus.fare).trim() !== '') busMeta.fare = String(rawBus.fare).trim();
        if (rawBus.districtZh) busMeta.districtZh = String(rawBus.districtZh);
        if (rawBus.districtEn) busMeta.districtEn = String(rawBus.districtEn);
        if (rawBus.noteZh) busMeta.noteZh = String(rawBus.noteZh);
        if (rawBus.noteEn) busMeta.noteEn = String(rawBus.noteEn);
        if (rawBus.directMins !== undefined && String(rawBus.directMins).trim() !== '') {
            busMeta.directMins = String(rawBus.directMins).trim();
        }
        if (Array.isArray(rawBus.interchanges) && rawBus.interchanges.length) {
            const cleaned = rawBus.interchanges
                .map(row => ({
                    destZh: String(row?.destZh ?? ''),
                    destEn: String(row?.destEn ?? ''),
                    routes: Array.isArray(row?.routes)
                        ? row.routes
                              .map(rt => ({
                                  num: String(rt?.num ?? '').trim(),
                                  bg: String(rt?.bg || '#ffdf1c'),
                                  fg: String(rt?.fg || '#111111'),
                              }))
                              .filter(rt => rt.num)
                        : [],
                }))
                .filter(row => row.routes.length > 0 || row.destZh || row.destEn);
            if (cleaned.length) busMeta.interchanges = cleaned;
        }

        return {
            localisedName: loc,
            ...(secLoc && (secLoc.zh || secLoc.en) ? { localisedSecondaryName: secLoc } : {}),
            parents: Array.isArray(raw.parents) ? raw.parents.slice() : [],
            children: Array.isArray(raw.children) ? raw.children.slice() : [],
            ...(raw.branch ? { branch: cloneDeep(raw.branch) } : {}),
            special: {
                intercityTerminal: isNr,
                noServiceType: raw.special?.noServiceType || raw.noServiceType || null,
                ...(raw.special?.showInDest ? { showInDest: true } : {}),
                ...(raw.special?.promptToCity ? { promptToCity: true } : {}),
                ...(toCityDirs.length ? { toCityDirs } : {}),
            },
            facility: raw.facility && raw.facility !== 'nr' ? String(raw.facility) : '',
            transfer: {
                tick_direc: rawTransfer.tick_direc === 'l' ? 'l' : 'r',
                paid_area: rawTransfer.paid_area !== undefined ? Boolean(rawTransfer.paid_area) : true,
                groups,
            },
            ...(Object.keys(busMeta).length ? { bus: busMeta } : {}),
        };
    }

    function normalizeBusConfig(rawBus, styleSystem, stnList) {
        const b = rawBus && typeof rawBus === 'object' ? rawBus : {};
        const badgeColorMode = ['theme', 'normal', 'normal_blue', 'cross_red', 'cross_green', 'overnight', 'airport', 'custom'].includes(b.badgeColorMode)
            ? b.badgeColorMode
            : 'theme';
        const routeDisplayMode =
            b.routeDisplayMode === 'number' || b.routeDisplayMode === 'name'
                ? b.routeDisplayMode
                : b.routeNumber && styleSystem === 'citybus'
                  ? 'number'
                  : 'name';

        const timetableGroups = Array.isArray(b.timetableGroups)
            ? b.timetableGroups.map(g => ({
                  titleZh: String(g?.titleZh ?? ''),
                  titleEn: String(g?.titleEn ?? ''),
                  noteZh: String(g?.noteZh ?? ''),
                  noteEn: String(g?.noteEn ?? ''),
                  rows: Array.isArray(g?.rows)
                      ? g.rows.map(r => ({
                            variant: String(r?.variant ?? ''),
                            time: String(r?.time ?? ''),
                            headway: String(r?.headway ?? ''),
                            noService: Boolean(r?.noService),
                        }))
                      : [],
              }))
            : [
                  {
                      titleZh: '每日',
                      titleEn: 'Daily',
                      noteZh: '',
                      noteEn: '',
                      rows: [{ variant: '', time: '0600 - 0000', headway: '15 - 20', noService: false }],
                  },
              ];

        const octopusFares = Array.isArray(b.octopusFares)
            ? b.octopusFares
                  .map(item => ({
                      labelZh: String(item?.labelZh ?? ''),
                      labelEn: String(item?.labelEn ?? ''),
                      fare: String(item?.fare ?? ''),
                  }))
                  .filter(item => item.labelZh || item.labelEn || item.fare)
            : [];

        const validId = id => Boolean(id && stnList[id] && id !== 'linestart' && id !== 'lineend');
        const variants = Array.isArray(b.variants)
            ? b.variants
                  .slice(0, 5)
                  .map((v, idx) => ({
                      id: String(v?.id || idx + 1),
                      stopIds: Array.isArray(v?.stopIds) ? v.stopIds.filter(validId) : [],
                  }))
                  .filter(v => v.stopIds.length > 0)
            : [];

        return {
            routeNumber: String(b.routeNumber ?? ''),
            routeDisplayMode,
            badgeColorMode,
            badgeBg: String(b.badgeBg || '#005bac'),
            badgeFg: String(b.badgeFg || '#ffffff'),
            themeTone: b.themeTone === 'yellow' ? 'yellow' : 'blue',
            destZh: String(b.destZh ?? ''),
            destEn: String(b.destEn ?? ''),
            viaZh: String(b.viaZh ?? ''),
            viaEn: String(b.viaEn ?? ''),
            sloganZh: String(b.sloganZh ?? ''),
            sloganEn: String(b.sloganEn ?? ''),
            splitThreshold: Math.max(8, Math.min(40, Number(b.splitThreshold ?? 22))),
            timetableOriginZh: String(b.timetableOriginZh ?? ''),
            timetableOriginEn: String(b.timetableOriginEn ?? ''),
            timetableGroups,
            timetableRemarksZh: String(b.timetableRemarksZh ?? ''),
            timetableRemarksEn: String(b.timetableRemarksEn ?? ''),
            octopusFares,
            effectiveDateZh:
                b.effectiveDateZh !== undefined ? String(b.effectiveDateZh) : '二零二六年十月十二日起生效，直至另行通告',
            effectiveDateEn:
                b.effectiveDateEn !== undefined
                    ? String(b.effectiveDateEn)
                    : 'Effective from 12 October 2026 until further notice',
            website: b.website !== undefined ? String(b.website) : 'crystoria.24x7.hk',
            hotline: b.hotline !== undefined ? String(b.hotline) : '0258 0258',
            showBbi: b.showBbi !== undefined ? Boolean(b.showBbi) : true,
            bbiUrl: b.bbiUrl !== undefined ? String(b.bbiUrl) : 'https://crystoria.24x7.hk',
            logoMode: ['citybus', 'custom', 'none'].includes(b.logoMode) ? b.logoMode : 'citybus',
            customLogoDataUrl: String(b.customLogoDataUrl || ''),
            variants,
        };
    }

    /**
     * Build a non-destructive railway-only view of stn_list with Citybus highway fake stops
     * and bus-only variant stops spliced out so MTR/KCRC layouts & maps ignore them cleanly.
     */
    function buildRailwayViewStnList(stnList) {
        if (!stnList) return stnList;
        const hiddenIds = new Set(
            Object.keys(stnList).filter(
                id => id !== 'linestart' && id !== 'lineend' && (stnList[id]?.bus?.isHighway || stnList[id]?.bus?.busOnly)
            )
        );
        if (hiddenIds.size === 0) return stnList;

        const out = cloneDeep(stnList);
        hiddenIds.forEach(hid => {
            const node = out[hid];
            if (!node) return;
            const parents = (node.parents || []).filter(p => p && p !== hid && out[p]);
            const children = (node.children || []).filter(c => c && c !== hid && out[c]);
            parents.forEach(pId => {
                const p = out[pId];
                if (!p) return;
                const idx = p.children.indexOf(hid);
                const toInsert = children.filter(cId => !p.children.includes(cId) && cId !== pId);
                if (idx >= 0) p.children.splice(idx, 1, ...toInsert);
                else toInsert.forEach(cId => p.children.push(cId));
                if (p.branch?.right?.[1] === hid) {
                    if (children[0]) p.branch.right = [p.branch.right[0], children[0]];
                    else delete p.branch.right;
                }
            });
            children.forEach(cId => {
                const c = out[cId];
                if (!c) return;
                const idx = c.parents.indexOf(hid);
                const toInsert = parents.filter(pId => !c.parents.includes(pId) && pId !== cId);
                if (idx >= 0) c.parents.splice(idx, 1, ...toInsert);
                else toInsert.forEach(pId => c.parents.push(pId));
                if (c.branch?.left?.[1] === hid) {
                    if (parents[0]) c.branch.left = [c.branch.left[0], parents[0]];
                    else delete c.branch.left;
                }
            });
            delete out[hid];
        });
        return out;
    }

    function normalizeParam(rawInput) {
        const raw = cloneDeep(rawInput || {});
        const lineName = normalizeNameTuple(raw.line_name || raw.lineName, '自訂路綫', 'Custom Line');
        let theme = raw.theme;
        if (!Array.isArray(theme) || theme.length < 3) {
            theme = ['custom', raw.lineId || 'custom', raw.color || '#378abc', raw.fg || '#ffffff'];
        }

        let stnList = {};
        if (raw.stn_list && typeof raw.stn_list === 'object') {
            Object.keys(raw.stn_list).forEach(id => {
                if (id === 'linestart' || id === 'lineend') {
                    stnList[id] = {
                        parents: Array.isArray(raw.stn_list[id].parents) ? raw.stn_list[id].parents.slice() : [],
                        children: Array.isArray(raw.stn_list[id].children) ? raw.stn_list[id].children.slice() : [],
                        ...(raw.stn_list[id].branch ? { branch: cloneDeep(raw.stn_list[id].branch) } : {}),
                    };
                } else {
                    stnList[id] = normalizeStation(id, raw.stn_list[id]);
                }
            });
            if (!stnList.linestart || !stnList.lineend) {
                throw new Error('JSON 的 stn_list 必須包含 linestart 與 lineend 節點');
            }
        } else if (Array.isArray(raw.stations)) {
            stnList = {
                linestart: { parents: [], children: [] },
                lineend: { parents: [], children: [] },
            };
            const items = raw.stations;
            items.forEach((s, idx) => {
                const id = s.id || `stn_${String(idx + 1).padStart(2, '0')}`;
                const prevId = idx === 0 ? 'linestart' : items[idx - 1].id || `stn_${String(idx).padStart(2, '0')}`;
                const nextId =
                    idx === items.length - 1 ? 'lineend' : items[idx + 1].id || `stn_${String(idx + 2).padStart(2, '0')}`;

                let groups = s.transfer?.groups;
                let paidArea = s.transfer?.paid_area ?? s.paid_area ?? true;
                if (!groups) {
                    const direct = (s.transfers || s.interchanges || []).map(normalizeLineItem).filter(Boolean);
                    groups = [{ lines: direct }];
                    if (s.osi && Array.isArray(s.osi.lines) && s.osi.lines.length > 0) {
                        if (s.osi.paid_area !== undefined) paidArea = s.osi.paid_area;
                        groups.push({
                            name: normalizeNameTuple(s.osi.name, s.osi.zh || '', s.osi.en || ''),
                            lines: s.osi.lines.map(normalizeLineItem).filter(Boolean),
                        });
                    }
                }
                stnList[id] = normalizeStation(id, {
                    ...s,
                    parents: [prevId],
                    children: [nextId],
                    transfer: {
                        tick_direc: s.transfer?.tick_direc || 'r',
                        paid_area: paidArea,
                        groups,
                    },
                });
            });
            if (items.length === 0) {
                stnList.linestart.children = ['lineend'];
                stnList.lineend.parents = ['linestart'];
            } else {
                const firstId = items[0].id || 'stn_01';
                const lastId = items[items.length - 1].id || `stn_${String(items.length).padStart(2, '0')}`;
                stnList.linestart.children = [firstId];
                stnList.lineend.parents = [lastId];
            }
        } else {
            throw new Error('無法識別的 JSON 格式：請提供 stn_list（RMG 格式）或 stations 陣列');
        }

        const currentStnIdx =
            raw.current_stn_idx && stnList[raw.current_stn_idx] && !['linestart', 'lineend'].includes(raw.current_stn_idx)
                ? raw.current_stn_idx
                : '';

        const headerMode =
            raw.headerMode === 'platform'
                ? 'platform'
                : raw.headerMode === 'mtr' || raw.headerMode === 'title-mtr'
                  ? 'mtr'
                  : 'title';

        return {
            version: raw.version || '1.0',
            meta: {
                illustrator: raw.meta?.illustrator ?? 'Illustrator: pzmy258',
                date: raw.meta?.date ?? '',
                legendText: {
                    zh: raw.meta?.legendText?.zh ?? '城際鐵路站',
                    en: raw.meta?.legendText?.en ?? 'Intercity Rail Terminal',
                },
                showLegend: raw.meta?.showLegend !== undefined ? Boolean(raw.meta.showLegend) : true,
            },
            line_name: lineName,
            theme: [
                String(theme[0] || 'custom'),
                String(theme[1] || 'custom'),
                String(theme[2] || '#378abc'),
                String(theme[3] || '#ffffff'),
            ],
            headerColor: raw.headerColor || '#123254',
            bgColor: raw.bgColor || '#ffffff',
            styleSystem: ['mtr', 'kcrc', 'citybus'].includes(raw.styleSystem) ? raw.styleSystem : 'mtr',
            zhFont: raw.zhFont === 'mtrsung' ? 'mtrsung' : 'dfplisong',
            headerMode,
            showTopLeftLineName:
                raw.showTopLeftLineName !== undefined ? Boolean(raw.showTopLeftLineName) : headerMode === 'platform',
            platform: {
                nums: Array.isArray(raw.platform?.nums)
                    ? raw.platform.nums.map(String)
                    : String(raw.platform?.num ?? raw.platform_num ?? '1')
                          .split(/[,，/\s]+/)
                          .filter(Boolean),
                arrowSide: ['left', 'right', 'none'].includes(raw.platform?.arrowSide) ? raw.platform.arrowSide : 'left',
                arrowType: raw.platform?.arrowType || (raw.platform?.arrow === 'back' ? 'angle' : raw.platform?.arrow ? 'angle' : 'angle'),
                arrowAngle:
                    raw.platform?.arrowAngle !== undefined
                        ? Number(raw.platform.arrowAngle)
                        : raw.platform?.arrow === 'right'
                          ? 0
                          : raw.platform?.arrow === 'back'
                            ? 90
                            : 180,
                customArrowKey: raw.platform?.customArrowKey || '',
                destScope: raw.direction === 'none' ? 'all' : 'direction',
                customDest: String(raw.platform?.customDest ?? ''),
            },
            canvas: {
                width: Math.max(800, Number(raw.canvas?.width || raw.svgWidth?.railmap || 1543)),
                height: Math.max(1200, Number(raw.canvas?.height || raw.svg_height || 3375)),
                count: Math.max(1, Math.min(20, Number(raw.canvas?.count || 1))),
            },
            layout: {
                mode: ['auto', 'straight', 'u'].includes(raw.layout?.mode) ? raw.layout.mode : 'auto',
                uThreshold: Math.max(6, Math.min(40, Number(raw.layout?.uThreshold ?? 18))),
                archCount: Math.max(1, Math.min(7, Number(raw.layout?.archCount ?? 3))),
                strictArchNoCapsule:
                    raw.layout?.strictArchNoCapsule !== undefined ? Boolean(raw.layout.strictArchNoCapsule) : true,
                iconSideMode: raw.layout?.iconSideMode === 'outer' ? 'outer' : 'between',
                upwardActive: raw.layout?.upwardActive !== undefined ? Boolean(raw.layout.upwardActive) : true,
                currentPillRadius: ['0', '12', 'pill'].includes(String(raw.layout?.currentPillRadius))
                    ? String(raw.layout.currentPillRadius)
                    : '0',
            },
            direction: ['r', 'l', 'none'].includes(raw.direction) ? raw.direction : 'r',
            current_stn_idx: currentStnIdx,
            stn_list: stnList,
            bus: normalizeBusConfig(raw.bus, raw.styleSystem, stnList),
        };
    }

    function getBranches(stnList) {
        const stack = ['linestart'];
        const branches = [['linestart']];
        let branchCount = 0;

        while (stack.length) {
            let curId = stack.shift();
            const prevLast = branches[branchCount][branches[branchCount].length - 1] || null;
            if (prevLast && curId !== 'linestart') {
                branches[branchCount].push(curId);
            } else {
                branches[branchCount] = [curId];
            }
            let guard = 0;
            while (curId !== 'lineend' && guard++ < 500) {
                const prevId = curId;
                const children = stnList[prevId]?.children || [];
                if (children.length === 0) break;
                if (children.length === 1) {
                    curId = children[0];
                } else {
                    const rightBranchInfo = stnList[prevId].branch?.right;
                    const branchNextId = rightBranchInfo?.[1] || children[1];
                    const branchType = rightBranchInfo?.[0] || 'through';
                    if (branchType === 'through') {
                        branches.push([curId]);
                        stack.push(branchNextId);
                    } else if (branchCount === 0) {
                        branches.push([prevId]);
                        stack.push(branchNextId);
                    }
                    curId = children.find(id => id !== branchNextId) || children[0];
                }
                branches[branchCount].push(curId);
                if (prevId === stnList[curId]?.branch?.left?.[1]) {
                    break;
                }
            }
            branchCount++;
        }
        return branches;
    }

    function getRoutes(stnList) {
        const stack = ['linestart'];
        const routes = [['linestart']];
        let count = 0;

        while (stack.length) {
            let curId = stack.shift();
            const prevLast = routes[count][routes[count].length - 1] || null;
            if (prevLast && curId !== 'linestart') {
                routes[count].push(curId);
            } else {
                routes[count] = [curId];
            }
            let guard = 0;
            while (curId !== 'lineend' && guard++ < 500) {
                const prevId = curId;
                const children = stnList[prevId]?.children || [];
                if (children.length === 0) break;
                if (children.length === 1) {
                    curId = children[0];
                } else {
                    const rightBranchInfo = stnList[prevId].branch?.right;
                    const branchNextId = rightBranchInfo?.[1] || children[1];
                    const branchType = rightBranchInfo?.[0] || 'through';
                    if (branchType === 'through') {
                        routes.push(routes[count].slice());
                        stack.push(branchNextId);
                    } else if (count === 0) {
                        routes.push([prevId]);
                        stack.push(branchNextId);
                    }
                    curId = children.find(id => id !== branchNextId) || children[0];
                }
                routes[count].push(curId);
                if (prevId === stnList[curId]?.branch?.left?.[1] && stnList[curId]?.branch?.left?.[0] === 'nonthrough') {
                    break;
                }
            }
            count++;
        }
        return routes;
    }

    function getOrderedStations(stnList) {
        const branches = getBranches(stnList);
        const main = (branches[0] || []).filter(id => id !== 'linestart' && id !== 'lineend');
        const seen = new Set(main);
        const extra = [];
        branches.slice(1).forEach(b => {
            b.forEach(id => {
                if (id !== 'linestart' && id !== 'lineend' && !seen.has(id)) {
                    seen.add(id);
                    extra.push(id);
                }
            });
        });
        return { main, all: [...main, ...extra], branches };
    }

    function isPredecessor(stn1, stn2, routes) {
        for (const r of routes) {
            const i1 = r.indexOf(stn1);
            const i2 = r.indexOf(stn2);
            if (i2 !== -1 && i2 < i1) return true;
        }
        return false;
    }

    function isSuccessor(stn1, stn2, routes) {
        for (const r of routes) {
            const i1 = r.indexOf(stn1);
            const i2 = r.indexOf(stn2);
            if (i1 !== -1 && i1 < i2) return true;
        }
        return false;
    }

    function getStnState(currentId, routes, direction) {
        const allIds = [...new Set([].concat(...routes))];
        const res = {};
        if (!currentId || direction === 'none') {
            allIds.forEach(id => {
                res[id] = id === currentId ? StationState.CURRENT : StationState.FUTURE;
            });
            return res;
        }

        const aheadFn = direction === 'r' ? isSuccessor : isPredecessor;
        const behindFn = direction === 'r' ? isPredecessor : isSuccessor;
        const isSentinel = id => id === 'linestart' || id === 'lineend';
        const aheadSet = new Set(
            allIds.filter(id => !isSentinel(id) && id !== currentId && aheadFn(currentId, id, routes))
        );
        const behindSet = new Set(
            allIds.filter(id => !isSentinel(id) && id !== currentId && behindFn(currentId, id, routes))
        );

        allIds.forEach(id => {
            if (id === currentId) {
                res[id] = StationState.CURRENT;
            } else if (aheadFn(currentId, id, routes)) {
                res[id] = StationState.FUTURE;
            } else if (behindSet.has(id)) {
                res[id] = StationState.PASSED;
            } else {
                // Sibling off-route branch: reachable via transfer at an upcoming junction (`aheadSet`)
                // iff a route through `id` shares a future junction in `aheadSet` without traversing any passed station (`behindSet`).
                const reachableViaFutureJunction = routes.some(
                    r =>
                        r.includes(id) &&
                        r.some(other => aheadSet.has(other)) &&
                        !r.some(other => behindSet.has(other))
                );
                res[id] = reachableViaFutureJunction ? StationState.FUTURE : StationState.PASSED;
            }
        });
        return res;
    }

    function getTerminalStations(stnList, routes) {
        const termIds = [];
        const seen = new Set();
        (routes || []).forEach(r => {
            const clean = r.filter(id => id !== 'linestart' && id !== 'lineend');
            if (!clean.length) return;
            [clean[0], clean[clean.length - 1]].forEach(id => {
                if (id && stnList[id] && !seen.has(id)) {
                    seen.add(id);
                    termIds.push(id);
                }
            });
        });
        return termIds.map(id => ({
            id,
            zh: (stnList[id].localisedName?.zh || id).replaceAll('\\', ''),
            en: (stnList[id].localisedName?.en || id).replaceAll('\\', ' '),
        }));
    }

    /**
     * Ported from RMG destination-mtr.tsx & extended for:
     * - Per-station "to City" directional range overrides (multi-terminal)
     * - Per-station "show in destination" important waypoints (e.g. Airport, strictly excluding current & terminals)
     * - Per-transfer-line "show in destination" special spurs (always appended last with 及 / and / &)
     */
    function computeDestinations(stnList, routes, currentStationId, direction, destScope = 'direction') {
        const validRoutes = currentStationId ? routes.filter(r => r.includes(currentStationId)) : routes;
        const termIds = [];
        const termSet = new Set();
        const viaIds = [];
        const seenViaIds = new Set();
        const specialLines = [];
        const seenLineKeys = new Set();

        const collectRay = rayIds => {
            rayIds.forEach(sid => {
                if (!sid || sid === currentStationId) return;
                const st = stnList[sid];
                if (!st) return;
                if (st.special?.showInDest && !seenViaIds.has(sid)) {
                    seenViaIds.add(sid);
                    viaIds.push(sid);
                }
                const groups = st.transfer?.groups || [];
                groups.forEach(g => {
                    (g.lines || []).forEach(ln => {
                        if (!ln?.showInDest) return;
                        const lZh = (ln.name?.[0] || '').replaceAll('\\', '').trim();
                        const lEn = (ln.name?.[1] || '').replaceAll('\\', ' ').trim();
                        if (!lZh && !lEn) return;
                        const key = `${lZh}|${lEn}`.toLowerCase();
                        if (!seenLineKeys.has(key)) {
                            seenLineKeys.add(key);
                            specialLines.push({ zh: lZh || lEn, en: lEn || lZh });
                        }
                    });
                });
            });
        };

        if (destScope === 'all' || direction === 'none') {
            (destScope === 'all' ? routes : validRoutes).forEach(r => {
                const clean = r.filter(id => id !== 'linestart' && id !== 'lineend');
                if (!clean.length) return;
                [clean[0], clean[clean.length - 1]].forEach(tid => {
                    if (tid && tid !== currentStationId && !termSet.has(tid)) {
                        termSet.add(tid);
                        termIds.push(tid);
                    }
                });
                const idxC = currentStationId ? clean.indexOf(currentStationId) : -1;
                if (idxC >= 0) {
                    collectRay(clean.slice(0, idxC).reverse());
                    collectRay(clean.slice(idxC + 1));
                } else {
                    collectRay(clean);
                }
            });
        } else {
            validRoutes.forEach(r => {
                const clean = r.filter(id => id !== 'linestart' && id !== 'lineend');
                if (!clean.length) return;
                const idxC = currentStationId ? clean.indexOf(currentStationId) : -1;
                const ray =
                    idxC >= 0
                        ? direction === 'l'
                            ? clean.slice(0, idxC).reverse()
                            : clean.slice(idxC + 1)
                        : direction === 'l'
                          ? clean.slice().reverse()
                          : clean.slice();
                if (!ray.length) return;
                const tid = ray[ray.length - 1];
                if (tid && tid !== currentStationId && !termSet.has(tid)) {
                    termSet.add(tid);
                    termIds.push(tid);
                }
                collectRay(ray);
            });
        }

        if (termIds.length === 0) {
            return { isTerminal: true, zh: '終點站', en: 'Terminal', enShort: 'Terminal', ids: [] };
        }

        const curSt = currentStationId ? stnList[currentStationId] : null;
        const toCitySet =
            curSt?.special?.promptToCity && Array.isArray(curSt.special.toCityDirs)
                ? new Set(curSt.special.toCityDirs)
                : null;

        const termParts = [];
        const seenTermKeys = new Set();
        termIds.forEach(tid => {
            const isCity = Boolean(toCitySet && toCitySet.has(tid));
            const key = isCity ? '__CITY__' : `id:${tid}`;
            if (seenTermKeys.has(key)) return;
            seenTermKeys.add(key);
            if (isCity) {
                termParts.push({ zh: '市區', en: 'City' });
            } else {
                const st = stnList[tid];
                termParts.push({
                    zh: (st?.localisedName?.zh || tid).replaceAll('\\', ''),
                    en: (st?.localisedName?.en || tid).replaceAll('\\', ' '),
                });
            }
        });

        // Dedupe important intermediate waypoints against terminals & current station
        const viaParts = [];
        const seenNameKeys = new Set(termParts.map(t => `${t.zh}|${t.en}`.toLowerCase()));
        viaIds.forEach(sid => {
            if (sid === currentStationId || termSet.has(sid)) return;
            const st = stnList[sid];
            const vZh = (st?.localisedName?.zh || sid).replaceAll('\\', '');
            const vEn = (st?.localisedName?.en || sid).replaceAll('\\', ' ');
            const nKey = `${vZh}|${vEn}`.toLowerCase();
            if (seenNameKeys.has(nKey)) return;
            seenNameKeys.add(nKey);
            viaParts.push({ zh: vZh, en: vEn });
        });

        const uniqueSpecials = specialLines.filter(sp => {
            const key = `${sp.zh}|${sp.en}`.toLowerCase();
            if (seenNameKeys.has(key)) return false;
            seenNameKeys.add(key);
            return true;
        });

        const termGroup = termParts.length
            ? { zh: termParts.map(t => t.zh).join('/'), en: termParts.map(t => t.en).join('/') }
            : null;
        const items = [...viaParts, ...(termGroup ? [termGroup] : []), ...uniqueSpecials];

        const formatList = (arr, zhSep, enSep) => {
            if (arr.length === 1) return { zh: arr[0].zh, en: arr[0].en };
            const headZh = arr.slice(0, -1).map(x => x.zh).join('、');
            const headEn = arr.slice(0, -1).map(x => x.en).join(', ');
            const tail = arr[arr.length - 1];
            return {
                zh: `${headZh}${zhSep}${tail.zh}`,
                en: `${headEn}${enSep}${tail.en}`,
            };
        };

        const longFmt = formatList(items, '及', ' and ');
        const shortFmt = formatList(items, '及', ' & ');
        return {
            isTerminal: false,
            zh: `往${longFmt.zh}`,
            en: `to ${longFmt.en}`,
            enShort: `to ${shortFmt.en}`,
            ids: termIds,
        };
    }

    function normalizeHexColor(c) {
        let s = String(c || '').trim().toLowerCase();
        if (/^#[0-9a-f]{3}$/.test(s)) {
            s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
        }
        return s;
    }

    function lineSignatures(lineItem) {
        // Match identical transferable lines by exact normalized line color (theme[2])
        // so directional recommended-transfer labels (e.g. "港島綫\往柴灣" vs "港島綫\往堅尼地城") still match.
        const col = normalizeHexColor(lineItem.theme?.[2]);
        if (col) return [`color:${col}`];
        const sigs = [];
        const id = (lineItem.theme?.[1] || '').trim().toLowerCase();
        if (id && !GENERIC_IDS.has(id)) sigs.push(`id:${id}`);
        const zh = (lineItem.name?.[0] || '').trim();
        if (zh) sigs.push(`zh:${zh}`);
        const en = (lineItem.name?.[1] || '').trim().toLowerCase();
        if (en) sigs.push(`en:${en}`);
        return sigs;
    }

    function computeEffectiveTransfers(stnList, currentStationId) {
        const hiddenSigs = new Set();
        if (currentStationId && stnList[currentStationId]) {
            const curGroups = stnList[currentStationId].transfer?.groups || [];
            curGroups.forEach(g => {
                (g.lines || []).forEach(l => {
                    lineSignatures(l).forEach(sig => hiddenSigs.add(sig));
                });
            });
        }

        const effective = {};
        Object.keys(stnList).forEach(stnId => {
            if (stnId === 'linestart' || stnId === 'lineend') return;
            const stn = stnList[stnId];
            const groups = stn.transfer?.groups || [{ lines: [] }];

            if (currentStationId && stnId === currentStationId) {
                effective[stnId] = {
                    directLines: [],
                    osiGroup: null,
                    intrinsicDirectCount: (groups[0]?.lines || []).length,
                    isHiddenBecauseCurrent: true,
                };
                return;
            }

            const filterLines = arr =>
                (arr || []).filter(item => {
                    if (hiddenSigs.size === 0) return true;
                    const sigs = lineSignatures(item);
                    return !sigs.some(s => hiddenSigs.has(s));
                });

            const directLines = filterLines(groups[0]?.lines);
            const osiLines = groups[1] ? filterLines(groups[1].lines) : [];
            const osiGroup =
                osiLines.length > 0
                    ? {
                          name: groups[1].name || ['', ''],
                          ...(groups[1].nameAbove ? { nameAbove: true } : {}),
                          lines: osiLines,
                      }
                    : null;

            effective[stnId] = {
                directLines,
                osiGroup,
                intrinsicDirectCount: (groups[0]?.lines || []).length,
                isHiddenBecauseCurrent: false,
            };
        });

        return effective;
    }

    /**
     * Detect open-jaw fork branches and mid-line siding branches from RMG branch list.
     */
    function analyzeBranches(branches, mainDisplayOrder, stnList) {
        const openJaws = [];
        const sidings = [];
        const mainSet = new Set(mainDisplayOrder);

        branches.slice(1).forEach(rawB => {
            const isLeftOpen = rawB[0] === 'linestart';
            const isRightOpen = rawB[rawB.length - 1] === 'lineend';
            const clean = rawB.filter(id => id !== 'linestart' && id !== 'lineend');
            if (clean.length === 0) return;

            if (isLeftOpen || isRightOpen) {
                const forkId = isLeftOpen ? clean[clean.length - 1] : clean[0];
                const branchStations = clean.filter(id => id !== forkId);
                const forkIdx = mainDisplayOrder.indexOf(forkId);
                if (forkIdx === -1 || branchStations.length === 0) return;

                const mainSiblingCandidate = isLeftOpen
                    ? stnList.linestart.children.find(id => mainSet.has(id))
                    : stnList.lineend.parents.find(id => mainSet.has(id));

                const firstMainSibling = mainDisplayOrder[0];
                const distToTop = forkIdx;
                const distToBot = mainDisplayOrder.length - 1 - forkIdx;

                let goUp = distToTop <= distToBot;
                if (mainSiblingCandidate) {
                    const sibIdx = mainDisplayOrder.indexOf(mainSiblingCandidate);
                    if (sibIdx !== -1 && sibIdx !== forkIdx) {
                        goUp = sibIdx < forkIdx;
                    }
                } else {
                    goUp = firstMainSibling !== forkId ? distToTop < distToBot : true;
                }

                const mainParallel = goUp ? mainDisplayOrder.slice(0, forkIdx) : mainDisplayOrder.slice(forkIdx + 1);
                const outwardBranch = isLeftOpen ? branchStations.slice().reverse() : branchStations.slice();

                openJaws.push({ forkId, goUp, mainParallel, branchStations: outwardBranch });
            } else {
                const anchorA = clean[0];
                const anchorB = clean[clean.length - 1];
                const sidingStations = clean.slice(1, -1);
                if (sidingStations.length === 0) return;
                const idxA = mainDisplayOrder.indexOf(anchorA);
                const idxB = mainDisplayOrder.indexOf(anchorB);
                if (idxA === -1 || idxB === -1) return;
                const topAnchor = idxA < idxB ? anchorA : anchorB;
                const botAnchor = idxA < idxB ? anchorB : anchorA;
                const orderedSiding = idxA < idxB ? sidingStations.slice() : sidingStations.slice().reverse();
                sidings.push({ topAnchor, botAnchor, sidingStations: orderedSiding });
            }
        });

        return { openJaws, sidings };
    }

    function createBlankStation(parents, children, zh = '新車站', en = 'New Station') {
        return {
            localisedName: { zh, en },
            parents: parents.slice(),
            children: children.slice(),
            special: { intercityTerminal: false, noServiceType: null },
            facility: '',
            transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
        };
    }

    function makeUniqueStationId(stnList) {
        let num = Object.keys(stnList).filter(k => k !== 'linestart' && k !== 'lineend').length + 1;
        while (num < 10000) {
            const cand = 'stn_' + String(num).padStart(2, '0');
            if (!stnList[cand]) return cand;
            num++;
        }
        let stamp = Date.now().toString(36).slice(-4);
        while (stnList['stn_' + stamp]) stamp += 'x';
        return 'stn_' + stamp;
    }

    function cleanupEmptyBranch(node) {
        if (!node?.branch) return;
        if (node.branch.right && (!node.children || node.children.length <= 1)) delete node.branch.right;
        if (node.branch.left && (!node.parents || node.parents.length <= 1)) delete node.branch.left;
        if (!node.branch.left && !node.branch.right) delete node.branch;
    }

    /**
     * Insert a new station strictly along directed edge fromId -> toId.
     */
    function insertStationOnEdge(stnList, fromId, toId) {
        const fromStn = stnList[fromId];
        const toStn = stnList[toId];
        if (!fromStn || !toStn || !fromStn.children.includes(toId)) return null;

        const newId = makeUniqueStationId(stnList);
        stnList[newId] = createBlankStation([fromId], [toId], '新車站', 'New Station');
        fromStn.children = fromStn.children.map(c => (c === toId ? newId : c));
        toStn.parents = toStn.parents.map(p => (p === fromId ? newId : p));
        if (fromStn.branch?.right?.[1] === toId) fromStn.branch.right[1] = newId;
        if (toStn.branch?.left?.[1] === fromId) toStn.branch.left[1] = newId;
        return newId;
    }

    /**
     * Safely remove a linear or single-arm branch/siding station without dangling branch metadata.
     */
    function deleteStationSafe(stnList, stnId) {
        const st = stnList[stnId];
        if (!st || stnId === 'linestart' || stnId === 'lineend') return { ok: false, reason: 'invalid' };
        if (st.parents.length !== 1 || st.children.length !== 1) return { ok: false, reason: 'junction' };

        const prevId = st.parents[0];
        const nextId = st.children[0];
        if (prevId === 'linestart' && nextId === 'lineend') return { ok: false, reason: 'last' };

        const prevStn = stnList[prevId];
        const nextStn = stnList[nextId];
        const collapsingSoloForkArm = prevStn.children.length >= 2 && nextStn.parents.length >= 2;

        if (collapsingSoloForkArm) {
            prevStn.children = prevStn.children.filter(c => c !== stnId);
            nextStn.parents = nextStn.parents.filter(p => p !== stnId);
            if (prevStn.branch?.right?.[1] === stnId) delete prevStn.branch.right;
            if (nextStn.branch?.left?.[1] === stnId) delete nextStn.branch.left;
            cleanupEmptyBranch(prevStn);
            cleanupEmptyBranch(nextStn);
        } else {
            prevStn.children = prevStn.children.map(c => (c === stnId ? nextId : c));
            nextStn.parents = nextStn.parents.map(p => (p === stnId ? prevId : p));
            if (prevStn.branch?.right?.[1] === stnId) prevStn.branch.right[1] = nextId;
            if (nextStn.branch?.left?.[1] === stnId) nextStn.branch.left[1] = prevId;
        }

        delete stnList[stnId];
        const nextSelected = prevId !== 'linestart' ? prevId : nextId !== 'lineend' ? nextId : '';
        return { ok: true, nextSelected };
    }

    /**
     * Describe valid topology mutation actions on directed edge fromId -> toId.
     */
    function getEdgeBranchCapabilities(stnList, fromId, toId) {
        const branches = getBranches(stnList);
        const main = (branches[0] || []).filter(id => id !== 'linestart' && id !== 'lineend');
        const { openJaws, sidings } = analyzeBranches(branches, main, stnList);
        const mainIdx = main.findIndex((id, i) => id === fromId && main[i + 1] === toId);
        const isMainEdge = mainIdx >= 0;

        let terminalTargetEnd = null;
        if (isMainEdge) {
            const distToStart = mainIdx;
            const distToEnd = main.length - 2 - mainIdx;
            const wantEnd = distToEnd <= distToStart ? 'end' : 'start';
            const endFree = stnList.lineend.parents.length === 1 && !openJaws.some(o => !o.goUp);
            const startFree = stnList.linestart.children.length === 1 && !openJaws.some(o => o.goUp);
            if (wantEnd === 'end' && endFree && stnList[fromId].children.length === 1) {
                const blockedBySiding = sidings.some(s => main.indexOf(s.botAnchor) > mainIdx);
                if (!blockedBySiding) terminalTargetEnd = 'end';
            } else if (wantEnd === 'start' && startFree && stnList[toId].parents.length === 1) {
                const blockedBySiding = sidings.some(s => main.indexOf(s.topAnchor) < mainIdx + 1);
                if (!blockedBySiding) terminalTargetEnd = 'start';
            }
        }

        const isInteriorMainEdge = isMainEdge && mainIdx > 0 && mainIdx < main.length - 2;
        const jawParallelSet = new Set(openJaws.flatMap(oj => oj.mainParallel));
        const edgeTouchesJawZone = idx => jawParallelSet.has(main[idx]) || jawParallelSet.has(main[idx + 1]);
        const legalSidingTargetIndices = [];
        if (isInteriorMainEdge && !edgeTouchesJawZone(mainIdx)) {
            for (let j = 0; j < main.length - 1; j++) {
                if (j === mainIdx || edgeTouchesJawZone(j)) continue;
                const minE = Math.min(mainIdx, j);
                const maxE = Math.max(mainIdx, j);
                const forkId = main[minE];
                const mergeId = main[maxE + 1];
                if (stnList[forkId].children.length !== 1 || stnList[forkId].branch?.right) continue;
                if (stnList[mergeId].parents.length !== 1 || stnList[mergeId].branch?.left) continue;
                let crossesJaw = false;
                for (let k = minE; k <= maxE; k++) {
                    if (edgeTouchesJawZone(k)) {
                        crossesJaw = true;
                        break;
                    }
                }
                if (crossesJaw) continue;
                const overlapsSiding = sidings.some(s => {
                    const st = main.indexOf(s.topAnchor);
                    const sb = main.indexOf(s.botAnchor);
                    return !(maxE + 1 <= st || minE >= sb);
                });
                if (overlapsSiding) continue;
                legalSidingTargetIndices.push(j);
            }
        }

        return {
            isMainEdge,
            mainIdx,
            main,
            terminalTargetEnd,
            legalSidingTargetIndices,
        };
    }

    function addTerminalForkOnEdge(stnList, mainFromIdx, targetEnd) {
        const branches = getBranches(stnList);
        const main = (branches[0] || []).filter(id => id !== 'linestart' && id !== 'lineend');
        const newId = makeUniqueStationId(stnList);
        if (targetEnd === 'end') {
            const forkId = main[mainFromIdx];
            if (!forkId || stnList[forkId].children.length !== 1) return null;
            stnList[newId] = createBlankStation([forkId], ['lineend'], '新支線站', 'New Branch Stn');
            stnList[forkId].children.push(newId);
            stnList[forkId].branch = { ...(stnList[forkId].branch || {}), right: ['through', newId] };
            stnList.lineend.parents.push(newId);
            stnList.lineend.branch = { ...(stnList.lineend.branch || {}), left: ['through', newId] };
            return newId;
        }
        if (targetEnd === 'start') {
            const mergeId = main[mainFromIdx + 1];
            if (!mergeId || stnList[mergeId].parents.length !== 1) return null;
            stnList[newId] = createBlankStation(['linestart'], [mergeId], '新支線站', 'New Branch Stn');
            stnList.linestart.children.push(newId);
            stnList.linestart.branch = { ...(stnList.linestart.branch || {}), right: ['through', newId] };
            stnList[mergeId].parents.push(newId);
            stnList[mergeId].branch = { ...(stnList[mergeId].branch || {}), left: ['through', newId] };
            return newId;
        }
        return null;
    }

    function addMidSidingBetweenEdges(stnList, edgeIdxA, edgeIdxB) {
        const branches = getBranches(stnList);
        const main = (branches[0] || []).filter(id => id !== 'linestart' && id !== 'lineend');
        const minE = Math.min(edgeIdxA, edgeIdxB);
        const maxE = Math.max(edgeIdxA, edgeIdxB);
        const forkId = main[minE];
        const mergeId = main[maxE + 1];
        if (!forkId || !mergeId || forkId === mergeId) return null;
        if (stnList[forkId].children.length !== 1 || stnList[mergeId].parents.length !== 1) return null;

        const newId = makeUniqueStationId(stnList);
        stnList[newId] = createBlankStation([forkId], [mergeId], '新支線站', 'New Siding Stn');
        stnList[forkId].children.push(newId);
        stnList[forkId].branch = { ...(stnList[forkId].branch || {}), right: ['through', newId] };
        stnList[mergeId].parents.push(newId);
        stnList[mergeId].branch = { ...(stnList[mergeId].branch || {}), left: ['through', newId] };
        return newId;
    }

    global.VRMG_GRAPH = {
        StationState,
        normalizeParam,
        buildRailwayViewStnList,
        getBranches,
        analyzeBranches,
        getRoutes,
        getOrderedStations,
        getStnState,
        getTerminalStations,
        computeDestinations,
        computeEffectiveTransfers,
        insertStationOnEdge,
        deleteStationSafe,
        getEdgeBranchCapabilities,
        addTerminalForkOnEdge,
        addMidSidingBetweenEdges,
        createBlankStation,
        makeUniqueStationId,
        cloneDeep,
    };
})(window);
