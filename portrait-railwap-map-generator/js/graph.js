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

        return {
            localisedName: loc,
            ...(secLoc && (secLoc.zh || secLoc.en) ? { localisedSecondaryName: secLoc } : {}),
            parents: Array.isArray(raw.parents) ? raw.parents.slice() : [],
            children: Array.isArray(raw.children) ? raw.children.slice() : [],
            ...(raw.branch ? { branch: cloneDeep(raw.branch) } : {}),
            special: {
                intercityTerminal: isNr,
                noServiceType: raw.special?.noServiceType || raw.noServiceType || null,
            },
            facility: raw.facility && raw.facility !== 'nr' ? String(raw.facility) : '',
            transfer: {
                tick_direc: rawTransfer.tick_direc === 'l' ? 'l' : 'r',
                paid_area: rawTransfer.paid_area !== undefined ? Boolean(rawTransfer.paid_area) : true,
                groups,
            },
        };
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
            styleSystem: raw.styleSystem === 'kcrc' ? 'kcrc' : 'mtr',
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
                arrowSide: raw.platform?.arrowSide === 'right' ? 'right' : 'left',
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
                destScope: raw.platform?.destScope === 'all' ? 'all' : 'direction',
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
                // Sibling off-route branch: only passed if it branches off a station already behind current
                // (e.g. mid-line siding bypassed by current, or sibling terminal fork whose junction is already passed).
                const touchesPassed = routes.some(r => r.includes(id) && r.some(other => behindSet.has(other)));
                res[id] = touchesPassed ? StationState.PASSED : StationState.FUTURE;
            }
        });
        return res;
    }

    /**
     * Ported from RMG destination-mtr.tsx: derive terminal station(s) along travel direction or both ends.
     */
    function computeDestinations(stnList, routes, currentStationId, direction, destScope = 'direction') {
        const validRoutes = currentStationId ? routes.filter(r => r.includes(currentStationId)) : routes;
        let termIds = [];
        if (destScope === 'all' || direction === 'none') {
            const ends = new Set();
            routes.forEach(r => {
                const clean = r.filter(id => id !== 'linestart' && id !== 'lineend');
                if (clean.length > 0) {
                    ends.add(clean[0]);
                    ends.add(clean[clean.length - 1]);
                }
            });
            termIds = [...ends].filter(id => id && id !== currentStationId);
        } else {
            termIds = [
                ...new Set(
                    validRoutes
                        .map(r => r.filter(id => id !== 'linestart' && id !== 'lineend'))
                        .map(r => (direction === 'l' ? r[0] : r[r.length - 1]))
                        .filter(id => id && id !== currentStationId)
                ),
            ];
        }
        if (termIds.length === 0) {
            return { isTerminal: true, zh: '終點站', en: 'Terminal', ids: [] };
        }
        const zh = termIds.map(id => stnList[id]?.localisedName?.zh || id).join('/');
        const en = termIds
            .map(id => stnList[id]?.localisedName?.en || id)
            .join('/')
            .replaceAll('\\', ' ');
        return { isTerminal: false, zh: `往${zh}`, en: `to ${en}`, ids: termIds };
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

    global.VRMG_GRAPH = {
        StationState,
        normalizeParam,
        getBranches,
        getRoutes,
        getOrderedStations,
        getStnState,
        computeDestinations,
        computeEffectiveTransfers,
        cloneDeep,
    };
})(window);
