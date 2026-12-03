/**
 * Vertical & U-Shape Adaptive Layout Engine.
 * Supports:
 * - Reference max element scale (<= 1.0 on 1543x3375 canonical metrics)
 * - Spacious equal edge-to-edge colored line gaps (expands gracefully when stations are few)
 * - Strict capsule exclusion (>= 2 transfers) from U-arch
 * - Symmetric U-arch placement for configurable archCount (default 3)
 * - Y-fork open-jaw branches with horizontal fork capsule & dashed siding bypasses (RMG style)
 * - Upward active-section orientation (destination at top, passed stations at bottom)
 */
(function (global) {
    'use strict';

    const REF = {
        WIDTH: 1543,
        HEIGHT: 3375,
        HEADER_H: 290,
        FOOTER_H: 110,
        TOP_PAD: 120,
        BOT_PAD: 120,
        LINE_W: 42,
        STN_R: 32,       // diameter = 64px
        STN_STROKE: 10,  // stroke = 10px
        CAPSULE_R: 32,
        CAPSULE_STROKE: 10,
        CUR_R: 32,
        CUR_STROKE: 10,
        CUR_R_OUT: 37,
        TICK_STEP: 68,
        TICK_W: 30,      // capsule tick height = 30px
        TICK_EXTENT: 90, // extends 90px from circle center
        ICON_SIZE: 74,   // matches single-line station circle outer diameter (2 * R_OUT = 74px)
        ICON_W: 74,
        ICON_H: 74,
        GAP_MAX: 260,
        GAP_MIN: 44,
    };
    REF.R_OUT = REF.STN_R + REF.STN_STROKE / 2; // 37px outer radius
    REF.CAPSULE_R_OUT = REF.R_OUT;

    const KCRC_METRICS = {
        ...REF,
        styleSystem: 'kcrc',
        LINE_W: 44,          // Rule 1: 44px trunk thickness
        STN_R: 30,           // Rule 2: r=30 + stroke/2 (6.5) = 36.5 -> 73px outer diameter
        STN_STROKE: 13,      // Rule 2: 13px line-colored stroke
        R_OUT: 36.5,         // 73px diameter
        CAPSULE_R: 26.5,     // Rule 7: slimmer multi-transfer white capsule (65px outer width)
        CAPSULE_STROKE: 12,
        CAPSULE_R_OUT: 32.5,
        CUR_R: 45,           // Rule 4: r=45 + stroke/2 (7) = 52 -> 104px outer diameter (clearly larger!)
        CUR_STROKE: 14,
        CUR_R_OUT: 52,
        TICK_STEP: 84,       // cleanly clears 74px tall 57x74 route icons
        TICK_W: 18,          // Rule 7: slimmer horizontal transfer capsule tick
        TICK_EXTENT: 86,
        ICON_SIZE: 74,
        ICON_W: 57,          // +20% bigger 57x74 route badge
        ICON_H: 74,
    };

    function getStyleMetrics(styleSystem) {
        return styleSystem === 'kcrc' ? KCRC_METRICS : REF;
    }

    function stationCapsuleLength(directCount, scale = 1, hasOsi = false, metrics = REF) {
        if (directCount === 0) return 0;
        if (directCount === 1 && !hasOsi) return 0;
        // If station has >= 1 direct transfers AND an OSI, add 1 dedicated bottom slot for the OSI link
        const slotCount = directCount + (hasOsi ? 1 : 0);
        return (slotCount - 1) * (metrics.TICK_STEP || REF.TICK_STEP) * scale;
    }

    function stationTotalHeight(directCount, scale = 1, hasOsi = false, metrics = REF) {
        const capLen = stationCapsuleLength(directCount, scale, hasOsi, metrics);
        const rOut = capLen > 0 ? (metrics.CAPSULE_R_OUT || metrics.R_OUT || REF.R_OUT) : (metrics.R_OUT || REF.R_OUT);
        return 2 * rOut * scale + capLen;
    }

    function getArchAngles(archCount) {
        if (archCount === 1) return [Math.PI / 2];
        if (archCount === 2) return [Math.PI * 0.72, Math.PI * 0.28];
        if (archCount === 3) return [(158 * Math.PI) / 180, Math.PI / 2, (22 * Math.PI) / 180];
        const start = (162 * Math.PI) / 180;
        const end = (18 * Math.PI) / 180;
        const res = [];
        for (let i = 0; i < archCount; i++) {
            res.push(start - ((start - end) * i) / (archCount - 1));
        }
        return res;
    }

    function partitionUShape(orderedIds, effectiveMap, stnList, layoutCfg) {
        const n = orderedIds.length;
        const archCount = Math.min(layoutCfg.archCount || 3, Math.max(1, n - 2));
        const strict = layoutCfg.strictArchNoCapsule !== false;

        const isCapsule = id => {
            const eff = effectiveMap[id];
            const count = eff ? eff.intrinsicDirectCount : stnList[id]?.transfer?.groups?.[0]?.lines?.length || 0;
            const hasOsi = Boolean(stnList[id]?.transfer?.groups?.[1]?.lines?.length);
            return count >= 2 || (count >= 1 && hasOsi);
        };

        const capsuleWeight = id => {
            const eff = effectiveMap[id];
            const c = eff ? eff.directLines.length : 0;
            return 1 + Math.max(0, c - 1) * 0.85;
        };

        if (n <= archCount + 1) {
            const leftLen = Math.max(0, Math.floor((n - archCount) / 2));
            return {
                leftIds: orderedIds.slice(0, leftLen),
                archIds: orderedIds.slice(leftLen, leftLen + archCount),
                rightIds: orderedIds.slice(leftLen + archCount),
                forcedCapsuleInArch: false,
            };
        }

        let best = null;
        for (let a = 1; a <= n - archCount - 1; a++) {
            const leftIds = orderedIds.slice(0, a);
            const archIds = orderedIds.slice(a, a + archCount);
            const rightIds = orderedIds.slice(a + archCount);

            const capsulesInArch = archIds.filter(isCapsule).length;
            const imbalance = Math.abs(leftIds.length - rightIds.length);
            const wL = leftIds.reduce((s, id) => s + capsuleWeight(id), 0);
            const wR = rightIds.reduce((s, id) => s + capsuleWeight(id), 0);
            const weightImbalance = Math.abs(wL - wR);

            const score = (strict ? capsulesInArch * 1e6 : 0) + imbalance * 100 + weightImbalance;
            if (!best || score < best.score) {
                best = { leftIds, archIds, rightIds, capsulesInArch, score };
            }
        }

        return {
            leftIds: best.leftIds,
            archIds: best.archIds,
            rightIds: best.rightIds,
            forcedCapsuleInArch: best.capsulesInArch > 0,
        };
    }

    function placeVerticalArm(ids, startY, endY, directCountFn, hasOsiFn, scale, reverseOrder = false, metrics = REF) {
        const list = reverseOrder ? ids.slice().reverse() : ids.slice();
        const placements = [];
        if (list.length === 0) return { placements, gap: 0 };

        const heights = list.map(id => stationTotalHeight(directCountFn(id), scale, hasOsiFn(id), metrics));
        const totalStnH = heights.reduce((a, b) => a + b, 0);
        const span = endY - startY;
        const gap = list.length > 1 ? Math.max(8 * scale, (span - totalStnH) / (list.length - 1)) : 0;

        let cursorY = startY;
        list.forEach((id, idx) => {
            const h = heights[idx];
            placements.push({ id, cy: cursorY + h / 2, h, directCount: directCountFn(id), hasOsi: hasOsiFn(id) });
            cursorY += h + gap;
        });

        return { placements, gap };
    }

    /**
     * Build authentic MTR 45-degree Y-fork path ALWAYS starting from `fork` (xFrom, yFrom) toward `branch` (xTo, yTo).
     * Enforces exact C1 circular-arc tangency (`p3x + signX * tr2 * k === xTo`) with clean vertical straight stems
     * clearing the target station border so there is NEVER a bump/kink below/above a branch station circle.
     */
    function buildVerticalForkPath(xFrom, yFrom, xTo, yTo, scale, metrics = REF) {
        const dyTotal = yTo - yFrom;
        const dxTotal = xTo - xFrom;
        if (Math.abs(dxTotal) < 1) return `M ${xFrom},${yFrom} L ${xTo},${yTo}`;

        const signY = dyTotal >= 0 ? 1 : -1;
        const signX = dxTotal >= 0 ? 1 : -1;
        const absDx = Math.abs(dxTotal);
        const absDy = Math.abs(dyTotal);

        const tr1 = Math.min(44 * scale, absDx * 0.42);
        const tr2 = Math.min(72 * scale, absDx * 0.65);
        const k = 1 - Math.SQRT1_2; // 1 - cos(45deg)
        const s45 = Math.SQRT1_2;   // sin(45deg)

        const arc1Dx = tr1 * k;
        const arc1Dy = tr1 * s45;
        const arc2Dx = tr2 * k;
        const arc2Dy = tr2 * s45;

        // Exact 45-degree diagonal horizontal budget: MUST equal vertical diagonal span so arcs remain true tangent circles
        const diagSpan = Math.max(8 * scale, absDx - arc1Dx - arc2Dx);
        const lead1Min = 26 * scale;
        const lead2Min = (metrics.R_OUT + 14) * scale; // exit cleanly past the station circle border
        const needVert = lead1Min + arc1Dy + diagSpan + arc2Dy + lead2Min;

        // Fallback to exact C1 vertical-tangent cubic S-curve if available vertical space is extremely compressed
        if (absDy < needVert - 0.5) {
            const cLead1 = Math.min(20 * scale, absDy * 0.14);
            const cLead2 = Math.min(metrics.R_OUT * scale + 10 * scale, absDy * 0.3);
            const sy1 = yFrom + signY * cLead1;
            const sy2 = yTo - signY * cLead2;
            const yMid = (sy1 + sy2) / 2;
            return [
                `M ${xFrom},${yFrom}`,
                `L ${xFrom},${sy1}`,
                `C ${xFrom},${yMid} ${xTo},${yMid} ${xTo},${sy2}`,
                `L ${xTo},${yTo}`,
            ].join(' ');
        }

        const lead1 = lead1Min;
        const p1x = xFrom;
        const p1y = yFrom + signY * lead1;
        const p2x = p1x + signX * arc1Dx;
        const p2y = p1y + signY * arc1Dy;
        const p3x = p2x + signX * diagSpan;
        const p3y = p2y + signY * diagSpan;
        const p4x = xTo; // Guaranteed === p3x + signX * arc2Dx
        const p4y = p3y + signY * arc2Dy;

        const sweep1 = signX * signY < 0 ? 1 : 0;
        const sweep2 = 1 - sweep1;

        return [
            `M ${xFrom},${yFrom}`,
            `L ${p1x},${p1y}`,
            `A ${tr1},${tr1} 0 0,${sweep1} ${p2x},${p2y}`,
            `L ${p3x},${p3y}`,
            `A ${tr2},${tr2} 0 0,${sweep2} ${p4x},${p4y}`,
            `L ${xTo},${yTo}`,
        ].join(' ');
    }

    function approxTextWidth(str, fontSize) {
        if (!str) return 0;
        let w = 0;
        for (const ch of str) {
            w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? fontSize * 1.02 : fontSize * 0.56;
        }
        return w;
    }

    /**
     * Estimate right-side transfer tick/icon/label/OSI horizontal reach and vertical overhang (at scale = 1)
     * for stations on a vertical stem (`tickSide === 'right'`) so mid-line sidings clear transfer badges.
     */
    function computeStationRightTransferBox(eff, metrics = REF, zhFont = 'dfplisong', isVertOsi = false, osiNameAbove = false) {
        if (!eff) return { reach: 0, botExtra: 0, topExtra: 0 };
        const m = metrics || REF;
        const isKcr = m.styleSystem === 'kcrc';
        const directLines = eff.directLines || [];
        const osiGroup = !isVertOsi && eff.osiGroup?.lines?.length ? eff.osiGroup : null;
        if (directLines.length === 0 && !osiGroup) {
            return { reach: 0, botExtra: 0, topExtra: 0 };
        }

        const zhScaleX = !isKcr && zhFont === 'mtrsung' ? 0.9 : 1;
        const iconW = m.ICON_W || m.ICON_SIZE || 74;
        const iconH = m.ICON_H || m.ICON_SIZE || 74;
        const rOut = m.R_OUT || 37;
        const capLen = stationCapsuleLength(directLines.length, 1, Boolean(osiGroup), m);
        const capOuterR = capLen > 0 ? (m.CAPSULE_R_OUT || rOut) : rOut;
        const baseOuterHalf = capLen / 2 + capOuterR;

        const measureDirectReach = (lines, baseOffset) => {
            let maxReach = 0;
            lines.forEach(ln => {
                const noTick = Boolean(ln.noTick);
                const tickOuter = noTick ? rOut + 12 : m.TICK_EXTENT;
                const gapAfterTick = noTick ? 10 : 16;
                const iconExtra = isKcr || ln.facility ? iconW + 14 : 0;
                const zhParts = (ln.name?.[0] || '').split('\\');
                const enParts = (ln.name?.[1] || '').split('\\');
                const zhMaxW = Math.max(0, ...zhParts.map(p => approxTextWidth(p, 35))) * zhScaleX;
                const enMaxW = Math.max(0, ...enParts.map(p => approxTextWidth(p, 20)));
                maxReach = Math.max(maxReach, baseOffset + tickOuter + gapAfterTick + iconExtra + Math.max(zhMaxW, enMaxW));
            });
            return maxReach;
        };

        let reach = measureDirectReach(directLines, 0);
        let topReachY = baseOuterHalf;
        let botReachY = baseOuterHalf;

        if (directLines.length > 0) {
            const firstTickY = capLen > 0 ? -capLen / 2 : 0;
            const lastTickY = firstTickY + (directLines.length - 1) * (m.TICK_STEP || REF.TICK_STEP);
            const hasIcon = directLines.some(l => isKcr || Boolean(l.facility));
            const halfTickSpan = Math.max(28, hasIcon ? iconH / 2 : 28);
            topReachY = Math.max(topReachY, -firstTickY + halfTickSpan);
            botReachY = Math.max(botReachY, lastTickY + halfTickSpan);
        }

        if (osiGroup) {
            const osiLines = osiGroup.lines || [];
            const osiCapLen = osiLines.length > 1 ? (osiLines.length - 1) * (m.TICK_STEP || REF.TICK_STEP) : 0;
            const osiROut = osiLines.length > 1 ? (m.CAPSULE_R_OUT || rOut) : rOut;
            const hasInnerDirectIcon = directLines.some(l => isKcr || Boolean(l.facility));
            const alignOffset = m.TICK_EXTENT + 16 + (hasInnerDirectIcon ? iconW + 14 : 0);
            let osiDistX = alignOffset + osiROut;
            if (osiNameAbove && directLines.length > 0) {
                osiDistX = Math.min(395, Math.max(osiDistX, reach + 44));
            }
            const osiLineReach = measureDirectReach(osiLines, osiDistX);
            const osiTitleZh = (osiGroup.stationName?.[0] || '').replaceAll('\\', '');
            const osiTitleEn = (osiGroup.stationName?.[1] || '').replaceAll('\\', ' ');
            const osiTitleHalf = Math.max(approxTextWidth(osiTitleZh, 36), approxTextWidth(osiTitleEn, 24)) * 0.5;
            reach = Math.max(reach, osiDistX + osiROut, osiDistX + osiTitleHalf, osiLineReach);

            const linkY = capLen > 0 ? capLen / 2 : 0;
            if (osiNameAbove) {
                topReachY = Math.max(topReachY, -(linkY - osiCapLen - osiROut - 84));
            } else {
                botReachY = Math.max(botReachY, linkY + osiCapLen + osiROut + 84);
            }
        }

        return {
            reach,
            topExtra: Math.max(0, topReachY - baseOuterHalf),
            botExtra: Math.max(0, botReachY - baseOuterHalf),
        };
    }

    /**
     * Layout straight vertical route with open-jaw Y-fork branches and sidings.
     */
    function computeStraightLayout(
        mainOrdered,
        branches,
        stnList,
        stnStates,
        directCountFn,
        hasOsiFn,
        canvasW,
        canvasH,
        showTopLeftLineName,
        hasFooter = true,
        osiCountFn = () => 0,
        metrics = REF,
        rightTransferFn = () => ({ reach: 0, botExtra: 0, topExtra: 0 })
    ) {
        const m = metrics || REF;
        const { openJaws, sidings } = global.VRMG_GRAPH.analyzeBranches(branches, mainOrdered, stnList);
        const hasOpenJaw = openJaws.length > 0;
        const forkIds = new Set(openJaws.map(o => o.forkId));
        const topJaw = openJaws.find(o => o.goUp);
        const botJaw = openJaws.find(o => !o.goUp);

        const firstId = mainOrdered[0];
        const lastId = mainOrdered[mainOrdered.length - 1];
        const canTopVertOsi = Boolean(firstId && mainOrdered.length >= 2 && !topJaw && !forkIds.has(firstId) && hasOsiFn(firstId));
        const canBotVertOsi = Boolean(lastId && mainOrdered.length >= 2 && !botJaw && !forkIds.has(lastId) && hasOsiFn(lastId));
        const VERT_OSI_GAP = 88;
        const topOsiSpan = canTopVertOsi ? VERT_OSI_GAP + stationTotalHeight(Math.max(1, osiCountFn(firstId)), 1, false, m) : 0;
        const botOsiSpan = canBotVertOsi ? VERT_OSI_GAP + stationTotalHeight(Math.max(1, osiCountFn(lastId)), 1, false, m) : 0;

        // Utilize top white-space evenly across all straight lines (top-left route title sits safely left of center stem)
        const topMargin = m.TOP_PAD;
        const botMargin = hasFooter ? m.FOOTER_H + 100 : m.TOP_PAD;
        const availH = canvasH - m.HEADER_H - topMargin - botMargin;

        // Every station slot (including horizontal fork capsule) uses real vertical capsule/circle height
        // so all stations share IDENTICAL edge-to-edge vertical gaps (multi-line capsules accounted for individually).
        const rowSlots = mainOrdered.map((id, idx) => {
            const isVertOsi = (idx === 0 && canTopVertOsi) || (idx === mainOrdered.length - 1 && canBotVertOsi);
            return {
                id,
                idx,
                h1: stationTotalHeight(directCountFn(id), 1, !isVertOsi && hasOsiFn(id), m),
            };
        });

        // Extra vertical rows if any open-jaw secondary branch has more stations than mainParallel
        let extraJawRows = 0;
        openJaws.forEach(oj => {
            if (oj.branchStations.length > oj.mainParallel.length) {
                extraJawRows += oj.branchStations.length - oj.mainParallel.length;
            }
        });

        const isKcr = m.styleSystem === 'kcrc';
        const canTopVertOsiFn = id => id === firstId && canTopVertOsi;
        const canBotVertOsiFn = id => id === lastId && canBotVertOsi;
        const getTrBox = id => rightTransferFn(id, canTopVertOsiFn(id) || canBotVertOsiFn(id));

        // Extra vertical slots/height for mid-line sidings whose station count or anchor transfer overhang exceeds bypassed trunk
        const sidingSlotMeta = [];
        let extraSidingSlots = 0;
        let extraSidingHAt1 = 0;
        sidings.forEach(sid => {
            const topIdx = mainOrdered.indexOf(sid.topAnchor);
            const botIdx = mainOrdered.indexOf(sid.botAnchor);
            if (topIdx < 0 || botIdx <= topIdx) return;
            const trunkMidCount = botIdx - topIdx - 1;
            const nS = sid.sidingStations.length;
            const sumSidH1 = sid.sidingStations.reduce(
                (sum, id) => sum + stationTotalHeight(directCountFn(id), 1, hasOsiFn(id), m),
                0
            );
            let sumTrunkH1 = 0;
            for (let k = topIdx + 1; k < botIdx; k++) sumTrunkH1 += rowSlots[k].h1;

            const topTr = getTrBox(sid.topAnchor);
            const botTr = getTrBox(sid.botAnchor);
            const topExtraBend = (topTr.botExtra || 0) > 4 ? topTr.botExtra : 0;
            const botExtraBend = (botTr.topExtra || 0) > 4 ? botTr.topExtra : 0;
            const needsExtraH = nS >= 2 || trunkMidCount === 0 || sumSidH1 > sumTrunkH1 || topExtraBend > 0 || botExtraBend > 0;

            let sidSlots = 0;
            let sidH1 = 0;
            if (needsExtraH) {
                sidSlots = Math.max(0, nS - trunkMidCount + (nS >= 2 ? 1 : 0));
                const turnClear1 = nS >= 2 || topExtraBend > 0 || botExtraBend > 0 ? (isKcr ? 64 : 120) : 0;
                sidH1 = Math.max(0, sumSidH1 - sumTrunkH1) + turnClear1 + topExtraBend + botExtraBend;
            }
            extraSidingSlots += sidSlots;
            extraSidingHAt1 += sidH1;
            sidingSlotMeta.push({ sid, topIdx, botIdx, trunkMidCount, sidSlots, sidH1, topTr, botTr });
        });

        const FORK_GAP_MIN = 216; // guarantees >=290px center-to-center at fork for silky C1 45deg S-bend + clear vertical entry
        const nSlots = rowSlots.length + extraJawRows + extraSidingSlots;
        const nJaws = openJaws.length;
        const nRegGaps = Math.max(0, nSlots - 1 - nJaws);

        const sumHAt1 =
            rowSlots.reduce((s, r) => s + r.h1, 0) +
            extraJawRows * 2 * m.R_OUT +
            extraSidingHAt1 +
            topOsiSpan +
            botOsiSpan;
        const minTotalAt1 = sumHAt1 + nRegGaps * m.GAP_MIN + nJaws * FORK_GAP_MIN;

        let scale = 1.0;
        if (minTotalAt1 > availH && minTotalAt1 > 0) {
            scale = Math.max(0.42, availH / minTotalAt1);
        }

        const baseMaxGap = hasOpenJaw ? 420 : nSlots <= 2 ? 720 : nSlots <= 4 ? 480 : nSlots <= 6 ? 320 : m.GAP_MAX;
        const maxGap = baseMaxGap * scale;
        const sumH = sumHAt1 * scale;
        const gapAllEqual = nSlots > 1 ? (availH - sumH) / (nSlots - 1) : 0;
        let gap;
        let forkGap;
        if (nJaws === 0 || gapAllEqual >= FORK_GAP_MIN * scale) {
            gap = nSlots > 1 ? Math.max(12 * scale, Math.min(maxGap, gapAllEqual)) : 0;
            forkGap = gap;
        } else {
            forkGap = FORK_GAP_MIN * scale;
            const availReg = availH - sumH - nJaws * forkGap;
            gap = nRegGaps > 0 ? Math.max(12 * scale, Math.min(maxGap, availReg / nRegGaps)) : forkGap;
        }

        const actualSpan = sumH + nRegGaps * gap + nJaws * forkGap;
        const topStartY = m.HEADER_H + topMargin + Math.max(0, (availH - actualSpan) / 2);

        // Main trunk MUST ALWAYS be horizontally centered on the canvas
        const centerX = canvasW * 0.5;
        const stations = {};
        let cursorY = topStartY + topOsiSpan * scale;

        // Shift top down if upward branch exceeds mainParallel count so both fit centered inside [topStartY .. actualSpan]
        const stepY = 2 * m.R_OUT * scale + gap;
        if (topJaw && topJaw.branchStations.length > topJaw.mainParallel.length) {
            cursorY += (topJaw.branchStations.length - topJaw.mainParallel.length) * stepY;
        }

        // Helper checking if adjacent mainOrdered pair crosses into/out of a fork arm
        const isForkTransition = (a, b) =>
            openJaws.some(
                oj =>
                    (a === oj.forkId && oj.mainParallel.includes(b)) ||
                    (b === oj.forkId && oj.mainParallel.includes(a))
            );

        // Distribute extra vertical budget evenly across bypassed main trunk intervals so trunk stays centered opposite siding
        const extraEdgePx = new Array(Math.max(0, mainOrdered.length - 1)).fill(0);
        sidingSlotMeta.forEach(({ topIdx, botIdx, sidSlots, sidH1 }) => {
            const totalExtra = sidSlots * gap + sidH1 * scale;
            const steps = botIdx - topIdx;
            if (steps > 0 && totalExtra > 0) {
                const perStep = totalExtra / steps;
                for (let k = topIdx; k < botIdx; k++) {
                    extraEdgePx[k] += perStep;
                }
            }
        });

        mainOrdered.forEach((id, idx) => {
            const isFork = forkIds.has(id);
            const vertOsiDir = idx === 0 && canTopVertOsi ? -1 : idx === mainOrdered.length - 1 && canBotVertOsi ? 1 : 0;
            const dc = isFork && !isKcr ? 0 : directCountFn(id);
            const osi = isFork && !isKcr ? false : vertOsiDir === 0 && hasOsiFn(id);
            const h = stationTotalHeight(dc, 1, osi, m) * scale;
            const cy = cursorY + h / 2;
            stations[id] = {
                x: centerX,
                y: cy,
                capsuleLen: isFork && !isKcr ? 0 : stationCapsuleLength(dc, scale, osi, m),
                directCount: dc,
                isHorizontalFork: isKcr ? false : isFork,
                osiVerticalDir: vertOsiDir,
                osiBridgeGap: VERT_OSI_GAP * scale,
                nameSide: 'left',
                tickSide: 'right',
                angleRad: null,
                region: 'straight',
            };
            const nextId = idx < mainOrdered.length - 1 ? mainOrdered[idx + 1] : null;
            cursorY += h + (nextId && isForkTransition(id, nextId) ? forkGap : gap) + (extraEdgePx[idx] || 0);
        });

        // Adjust & split open-jaw branches left and right around forkId
        const segments = []; // { d, state }
        const jawPaths = [];
        const jawStationSet = new Set();

        const buildKcrForkPath = (xFrom, yFrom, xTo, yTo, cornerY) => {
            if (cornerY !== undefined && cornerY !== null && Math.abs(cornerY - yTo) > 0.5 && Math.abs(cornerY - yFrom) > 0.5) {
                return `M ${xFrom},${yFrom} L ${xTo},${cornerY} L ${xTo},${yTo}`;
            }
            return `M ${xFrom},${yFrom} L ${xTo},${yTo}`;
        };

        openJaws.forEach(oj => {
            const forkStn = stations[oj.forkId];
            const orderedMainPar = oj.goUp ? oj.mainParallel.slice().reverse() : oj.mainParallel.slice();
            const nMain = orderedMainPar.length;
            const nBranch = oj.branchStations.length;

            // Place secondary branchStations initially along vertical column to measure intermediate step height
            let bCursor = forkStn.y + (oj.goUp ? -m.R_OUT * scale : m.R_OUT * scale);
            oj.branchStations.forEach((id, bIdx) => {
                jawStationSet.add(id);
                const dc = directCountFn(id);
                const h = stationTotalHeight(dc, 1, false, m) * scale;
                const segGap = bIdx === 0 ? forkGap : gap;
                const cy = oj.goUp ? bCursor - segGap - h / 2 : bCursor + segGap + h / 2;
                bCursor = oj.goUp ? bCursor - segGap - h : bCursor + segGap + h;
                stations[id] = {
                    x: centerX,
                    y: cy,
                    capsuleLen: stationCapsuleLength(dc, scale, false, m),
                    directCount: dc,
                    isHorizontalFork: false,
                    nameSide: 'left',
                    tickSide: 'right',
                    angleRad: null,
                    region: 'fork-left',
                };
            });

            orderedMainPar.forEach(id => {
                jawStationSet.add(id);
                stations[id].nameSide = 'right';
                stations[id].tickSide = 'left';
            });

            // Symmetric terminal alignment: shorter arm always stretches its terminus flush with the longer arm's terminus
            if (nMain > 0 && nBranch > 0 && nMain !== nBranch) {
                const alignShortArm = (shortIds, longIds) => {
                    const innerY = stations[longIds[0]].y;
                    const outerY = stations[longIds[longIds.length - 1]].y;
                    if (shortIds.length === 1) {
                        stations[shortIds[0]].y = outerY;
                    } else {
                        shortIds.forEach((id, idx) => {
                            stations[id].y = innerY + ((outerY - innerY) * idx) / (shortIds.length - 1);
                        });
                    }
                };
                if (nMain < nBranch) {
                    alignShortArm(orderedMainPar, oj.branchStations);
                } else {
                    alignShortArm(oj.branchStations, orderedMainPar);
                }
            }

            // Compute strict 45-degree fork spread in KCRC mode so |dx| === |dy| to corner station (e.g. 古洞)
            const forkDirY = oj.goUp ? -1 : 1;
            let forkCapSpan = 52 * scale;
            let forkArmSpread = 150 * scale;
            let leftOriginX = centerX + 10 * scale;
            let rightOriginX = centerX + forkCapSpan - 10 * scale;
            let kcrCornerY = null;

            if (isKcr) {
                forkCapSpan = 0;
                leftOriginX = centerX;
                rightOriginX = centerX;
                const candY =
                    nBranch >= 2
                        ? Math.abs(stations[oj.branchStations[0]].y - forkStn.y)
                        : nMain >= 2
                          ? Math.abs(stations[orderedMainPar[0]].y - forkStn.y)
                          : Math.abs((stations[oj.branchStations[0]] || stations[orderedMainPar[0]]).y - forkStn.y) * 0.5;
                forkArmSpread = Math.max(150 * scale, Math.min(230 * scale, candY));
                kcrCornerY = forkStn.y + forkDirY * forkArmSpread;

                // Snap intermediate corner stations (e.g. 古洞) directly onto the strict 45-deg vertex
                if (nBranch >= 2) {
                    const b0 = stations[oj.branchStations[0]];
                    if (Math.abs(b0.y - kcrCornerY) > 0.5) {
                        const bLastY = stations[oj.branchStations[nBranch - 1]].y;
                        oj.branchStations.forEach((id, i) => {
                            stations[id].y =
                                nBranch === 1 ? kcrCornerY : kcrCornerY + ((bLastY - kcrCornerY) * i) / (nBranch - 1);
                        });
                    }
                }
                if (nMain >= 2) {
                    const m0 = stations[orderedMainPar[0]];
                    if (Math.abs(m0.y - kcrCornerY) > 0.5) {
                        const mLastY = stations[orderedMainPar[nMain - 1]].y;
                        orderedMainPar.forEach((id, i) => {
                            stations[id].y =
                                nMain === 1 ? kcrCornerY : kcrCornerY + ((mLastY - kcrCornerY) * i) / (nMain - 1);
                        });
                    }
                }
            }

            const xLeft = centerX - forkArmSpread;
            const xRight = centerX + forkCapSpan + forkArmSpread;

            orderedMainPar.forEach(id => {
                stations[id].x = xRight;
                if (isKcr && kcrCornerY !== null) stations[id].forkRef = { forkId: oj.forkId, cornerY: kcrCornerY };
            });
            oj.branchStations.forEach(id => {
                stations[id].x = xLeft;
                if (isKcr && kcrCornerY !== null) stations[id].forkRef = { forkId: oj.forkId, cornerY: kcrCornerY };
            });

            // Record fork capsule span & strict 45-deg corner height on forkStn
            forkStn.forkCapSpan = forkCapSpan;
            const leftCornerY = isKcr ? kcrCornerY : null;
            const rightCornerY = isKcr ? kcrCornerY : null;
            const branchSeq = [oj.forkId, ...oj.branchStations];
            for (let i = 0; i < branchSeq.length - 1; i++) {
                const a = branchSeq[i];
                const b = branchSeq[i + 1];
                const pa = stations[a];
                const pb = stations[b];
                const isPassed = (stnStates[a] === -1 && stnStates[b] === -1) || (stnStates[a] === -1 && stnStates[b] === 0) || (stnStates[b] === -1 && stnStates[a] === 0);
                const d =
                    a === oj.forkId
                        ? isKcr
                            ? buildKcrForkPath(leftOriginX, pa.y, pb.x, pb.y, leftCornerY)
                            : buildVerticalForkPath(leftOriginX, pa.y, pb.x, pb.y, scale, m)
                        : `M ${pa.x},${pa.y} L ${pb.x},${pb.y}`;
                jawPaths.push({ d, passed: isPassed });
            }

            // Store right origin & sharp corner height for main-trunk fork connection
            forkStn._rightOriginX = rightOriginX;
            forkStn._rightCornerY = rightCornerY;
        });

        // Precompute mid-line siding geometry so active siding stations split bypassed trunk spans cleanly
        const lineW = (m.LINE_W || 42) * scale;
        const cutGapH = 16 * scale;
        const stationOuterEdgeY = (pos, isBottom) => {
            const rOut = (pos.capsuleLen > 0 ? (m.CAPSULE_R_OUT || m.R_OUT) : m.R_OUT) * scale;
            const halfCap = (pos.capsuleLen || 0) / 2;
            return isBottom ? pos.y + halfCap + rOut : pos.y - halfCap - rOut;
        };

        const turnR = (isKcr ? 24 : 54) * scale;
        const bendHalf = lineW * (isKcr ? 0.25 : 0.5);
        const sidingMetaBySid = new Map(sidingSlotMeta.map(info => [info.sid, info]));

        const sidingPlans = sidings.map(sid => {
            const topStn = stations[sid.topAnchor];
            const botStn = stations[sid.botAnchor];
            const span = botStn.y - topStn.y;
            const meta = sidingMetaBySid.get(sid);
            const topIdx = meta ? meta.topIdx : mainOrdered.indexOf(sid.topAnchor);
            const botIdx = meta ? meta.botIdx : mainOrdered.indexOf(sid.botAnchor);
            const trunkMidCount = meta ? meta.trunkMidCount : Math.max(0, botIdx - topIdx - 1);
            const nS = sid.sidingStations.length;
            const topTr = meta ? meta.topTr : getTrBox(sid.topAnchor);
            const botTr = meta ? meta.botTr : getTrBox(sid.botAnchor);

            // Shift siding right whenever any anchor or bypassed trunk station renders right-side transfers/OSI
            const zoneIds = topIdx >= 0 && botIdx > topIdx ? mainOrdered.slice(topIdx, botIdx + 1) : [sid.topAnchor, sid.botAnchor];
            const maxZoneReach = Math.max(0, ...zoneIds.map(id => getTrBox(id).reach || 0));
            const xSiding =
                maxZoneReach > 0
                    ? Math.max(centerX + 166 * scale, Math.min(canvasW - 240 * scale, centerX + (maxZoneReach + 44) * scale))
                    : centerX + 166 * scale;

            const topAnchorHalf1 =
                stationTotalHeight(directCountFn(sid.topAnchor), 1, !canTopVertOsiFn(sid.topAnchor) && hasOsiFn(sid.topAnchor), m) * 0.5;
            const botAnchorHalf1 =
                stationTotalHeight(directCountFn(sid.botAnchor), 1, !canBotVertOsiFn(sid.botAnchor) && hasOsiFn(sid.botAnchor), m) * 0.5;
            const topTrBotClear = Math.max(
                stationOuterEdgeY(topStn, true),
                topTr.reach > 0 ? topStn.y + (topAnchorHalf1 + (topTr.botExtra || 0)) * scale : 0
            );
            const botTrTopClear = Math.min(
                stationOuterEdgeY(botStn, false),
                botTr.reach > 0 ? botStn.y - (botAnchorHalf1 + (botTr.topExtra || 0)) * scale : botStn.y
            );

            let midTopY = topStn.y + span * 0.23;
            let midBotY = botStn.y - span * 0.23;
            const useLegacySimple =
                nS === 1 &&
                trunkMidCount === 1 &&
                !(topTr.botExtra > 4) &&
                !(botTr.topExtra > 4) &&
                !(meta?.sidH1 > 0);
            if (!useLegacySimple) {
                const firstMidPos = topIdx >= 0 && topIdx + 1 < botIdx ? stations[mainOrdered[topIdx + 1]] : botStn;
                const lastMidPos = topIdx >= 0 && topIdx + 1 < botIdx ? stations[mainOrdered[botIdx - 1]] : topStn;
                const firstMidTop = stationOuterEdgeY(firstMidPos, false);
                const lastMidBot = stationOuterEdgeY(lastMidPos, true);
                const topAvail = Math.max(0, firstMidTop - topTrBotClear);
                const botAvail = Math.max(0, botTrTopClear - lastMidBot);
                midTopY = topTrBotClear + Math.min(48 * scale, Math.max(18 * scale, topAvail * 0.34));
                midBotY = botTrTopClear - Math.min(48 * scale, Math.max(18 * scale, botAvail * 0.34));
                const minLoopSpan = 2 * turnR + 24 * scale;
                if (midBotY - midTopY < minLoopSpan) {
                    const midCenter = (midTopY + midBotY) / 2;
                    midTopY = midCenter - minLoopSpan / 2;
                    midBotY = midCenter + minLoopSpan / 2;
                }
            } else {
                if (topTr.reach > 0) midTopY = Math.max(midTopY, topTrBotClear + bendHalf + 8 * scale);
                if (botTr.reach > 0) midBotY = Math.min(midBotY, botTrTopClear - bendHalf - 8 * scale);
            }

            return {
                sid,
                topStn,
                botStn,
                span,
                xSiding,
                midTopY,
                midBotY,
                useLegacySimple,
                topIdx,
                botIdx,
                sidingHasCurrent: sid.sidingStations.some(id => stnStates[id] === 0),
            };
        });

        const bypassedEdgeMap = new Map();
        sidingPlans.forEach(plan => {
            if (!plan.sidingHasCurrent || plan.topIdx < 0 || plan.botIdx <= plan.topIdx) return;
            for (let i = plan.topIdx; i < plan.botIdx; i++) {
                bypassedEdgeMap.set(i, plan);
            }
        });

        // Build main trunk segments using RMG's exact active/passed split rule:
        // Any segment between two stations is passed unless BOTH endpoints are in `lineMainStns` (>= 0),
        // so when `current` is on a siding branch (disjoint from main), the bypassed segment to the next main station is ALSO passed (grey)!
        for (let i = 0; i < mainOrdered.length - 1; i++) {
            const a = mainOrdered[i];
            const b = mainOrdered[i + 1];
            const pa = stations[a];
            const pb = stations[b];
            const bothActive = stnStates[a] >= 0 && stnStates[b] >= 0;
            const isPassed = !bothActive;

            if (bypassedEdgeMap.has(i) && !(forkIds.has(a) && jawStationSet.has(b)) && !(forkIds.has(b) && jawStationSet.has(a))) {
                const plan = bypassedEdgeMap.get(i);
                const bendHalf = lineW * (isKcr ? 0.25 : 0.5);
                const topClear = i === plan.topIdx ? Math.max(plan.midTopY + bendHalf, stationOuterEdgeY(pa, true)) : stationOuterEdgeY(pa, true);
                const botClear = i === plan.botIdx - 1 ? Math.min(plan.midBotY - bendHalf, stationOuterEdgeY(pb, false)) : stationOuterEdgeY(pb, false);
                const availH = botClear - topClear;
                const cutH = Math.min(cutGapH, availH * 0.48);
                if (availH > 4 * scale && cutH >= 4 * scale) {
                    const cutMid = (topClear + botClear) / 2;
                    if (isKcr && i === plan.topIdx) {
                        const anchorEndY = plan.midTopY + bendHalf;
                        segments.push({ d: `M ${pa.x},${pa.y} L ${pa.x},${anchorEndY}`, passed: stnStates[a] < 0, butt: true });
                        segments.push({ d: `M ${pa.x},${anchorEndY} L ${pa.x},${cutMid - cutH / 2}`, passed: isPassed, butt: true });
                    } else {
                        segments.push({ d: `M ${pa.x},${pa.y} L ${pa.x},${cutMid - cutH / 2}`, passed: isPassed, butt: true });
                    }
                    if (isKcr && i === plan.botIdx - 1) {
                        const anchorStartY = plan.midBotY - bendHalf;
                        segments.push({ d: `M ${pb.x},${cutMid + cutH / 2} L ${pb.x},${anchorStartY}`, passed: isPassed, butt: true });
                        segments.push({ d: `M ${pb.x},${anchorStartY} L ${pb.x},${pb.y}`, passed: stnStates[b] < 0, butt: true });
                    } else {
                        segments.push({ d: `M ${pb.x},${cutMid + cutH / 2} L ${pb.x},${pb.y}`, passed: isPassed, butt: true });
                    }
                    continue;
                }
            }

            let d;
            if (forkIds.has(a) && jawStationSet.has(b)) {
                d = isKcr
                    ? buildKcrForkPath(pa._rightOriginX ?? pa.x, pa.y, pb.x, pb.y, pa._rightCornerY)
                    : buildVerticalForkPath(pa._rightOriginX ?? pa.x, pa.y, pb.x, pb.y, scale, m);
            } else if (forkIds.has(b) && jawStationSet.has(a)) {
                d = isKcr
                    ? buildKcrForkPath(pb._rightOriginX ?? pb.x, pb.y, pa.x, pa.y, pb._rightCornerY)
                    : buildVerticalForkPath(pb._rightOriginX ?? pb.x, pb.y, pa.x, pa.y, scale, m);
            } else {
                d = `M ${pa.x},${pa.y} L ${pb.x},${pb.y}`;
            }
            segments.push({ d, passed: isPassed });
        }

        // Build mid-line sidings (e.g. Racecourse): MTR dashed 54px radius vs KCR solid half-width small 24px rounded corners
        const sidingPaths = [];
        sidingPlans.forEach(({ sid, topStn, botStn, xSiding, midTopY, midBotY, useLegacySimple, sidingHasCurrent }) => {
            const nS = sid.sidingStations.length;
            const sidHeights = sid.sidingStations.map(id => stationTotalHeight(directCountFn(id), 1, hasOsiFn(id), m) * scale);
            const sTopBound = midTopY + turnR + 12 * scale;
            const sBotBound = midBotY - turnR - 12 * scale;
            const availS = Math.max(20 * scale, sBotBound - sTopBound);

            const makeSidingStnPos = (id, sy) => {
                const dc = directCountFn(id);
                return {
                    x: xSiding,
                    y: sy,
                    capsuleLen: stationCapsuleLength(dc, scale, hasOsiFn(id), m),
                    directCount: dc,
                    isHorizontalFork: false,
                    nameSide: 'right',
                    tickSide: 'right',
                    angleRad: null,
                    region: 'siding',
                };
            };

            if (nS === 1) {
                const id = sid.sidingStations[0];
                const defaultY = (topStn.y + botStn.y) / 2;
                const h0 = sidHeights[0];
                const sy = useLegacySimple
                    ? defaultY
                    : Math.max(sTopBound + h0 / 2, Math.min(sBotBound - h0 / 2, defaultY));
                stations[id] = makeSidingStnPos(id, sy);
            } else {
                const totalSH = sidHeights.reduce((a, b) => a + b, 0);
                const rawSGap = (availS - totalSH) / (nS - 1);
                const maxSGap = Math.max(gap * 1.45, 220 * scale);
                const sGap = Math.max(12 * scale, Math.min(maxSGap, rawSGap));
                const usedSpanS = totalSH + (nS - 1) * sGap;
                let sCursor = sTopBound + (availS - usedSpanS) / 2;
                sid.sidingStations.forEach((id, sIdx) => {
                    const h = sidHeights[sIdx];
                    const sy = sCursor + h / 2;
                    sCursor += h + sGap;
                    stations[id] = makeSidingStnPos(id, sy);
                });
            }

            const sidChain = [sid.topAnchor, ...sid.sidingStations, sid.botAnchor];
            const nEdges = sidChain.length - 1;
            const edgePassed = [];
            for (let k = 0; k < nEdges; k++) {
                const a = sidChain[k];
                const b = sidChain[k + 1];
                edgePassed.push(!(stnStates[a] >= 0 && stnStates[b] >= 0));
            }
            const allSameState = edgePassed.every(p => p === edgePassed[0]);

            if (allSameState) {
                const d = [
                    `M ${centerX},${midTopY}`,
                    `H ${xSiding - turnR}`,
                    `A ${turnR},${turnR} 0 0,1 ${xSiding},${midTopY + turnR}`,
                    `V ${midBotY - turnR}`,
                    `A ${turnR},${turnR} 0 0,1 ${xSiding - turnR},${midBotY}`,
                    `H ${centerX}`,
                ].join(' ');
                sidingPaths.push({ d, passed: edgePassed[0], dashed: !isKcr && !sidingHasCurrent, halfWidth: isKcr });
            } else {
                // Emit every maximal contiguous run of active / passed edges so multi-station sidings render every inner link
                const emitEdgeRun = (k0, k1, isPassedRun) => {
                    const parts = [];
                    if (k0 === 0) {
                        if (!isKcr) parts.push(`M ${centerX},${topStn.y}`, `V ${midTopY}`);
                        else parts.push(`M ${centerX},${midTopY}`);
                        parts.push(`H ${xSiding - turnR}`, `A ${turnR},${turnR} 0 0,1 ${xSiding},${midTopY + turnR}`);
                    } else {
                        parts.push(`M ${xSiding},${stations[sidChain[k0]].y}`);
                    }
                    for (let k = k0; k <= k1; k++) {
                        if (k < nEdges - 1) {
                            parts.push(`V ${stations[sidChain[k + 1]].y}`);
                        } else {
                            parts.push(
                                `V ${midBotY - turnR}`,
                                `A ${turnR},${turnR} 0 0,1 ${xSiding - turnR},${midBotY}`,
                                `H ${centerX}`
                            );
                            if (!isKcr) parts.push(`V ${botStn.y}`);
                        }
                    }
                    sidingPaths.push({ d: parts.join(' '), passed: isPassedRun, dashed: false, halfWidth: isKcr });
                };

                const runs = [];
                let rStart = 0;
                while (rStart < nEdges) {
                    let rEnd = rStart;
                    while (rEnd + 1 < nEdges && edgePassed[rEnd + 1] === edgePassed[rStart]) rEnd++;
                    runs.push({ k0: rStart, k1: rEnd, passed: edgePassed[rStart] });
                    rStart = rEnd + 1;
                }
                runs.filter(r => r.passed).forEach(r => emitEdgeRun(r.k0, r.k1, true));
                runs.filter(r => !r.passed).forEach(r => emitEdgeRun(r.k0, r.k1, false));
            }
        });

        return {
            mode: 'straight',
            scale,
            gap,
            stations,
            segments: [...segments, ...jawPaths],
            sidingPaths,
            archInfo: null,
            partition: null,
            warnings: [],
        };
    }

    function computeULayout(orderedIds, effectiveMap, stnList, stnStates, layoutCfg, directCountFn, hasOsiFn, canvasW, canvasH, showTopLeftLineName, metrics = REF) {
        const m = metrics || REF;
        const partition = partitionUShape(orderedIds, effectiveMap, stnList, layoutCfg);
        const { leftIds, archIds, rightIds, forcedCapsuleInArch } = partition;
        const warnings = [];
        if (forcedCapsuleInArch) {
            warnings.push('部分區段連續出現多線轉乘膠囊，無法完全避開 U 型底拱。');
        }

        const xLeft = canvasW * 0.242;
        const xRight = canvasW * 0.758;
        const cx = canvasW * 0.5;
        const rArch = (xRight - xLeft) / 2;
        const topMargin = m.TOP_PAD + (showTopLeftLineName ? 118 : 0);
        // Arch bottom-center label sits cleanly between bottom-left credit & bottom-right legend,
        // so U-shape needs much less bottom reservation than HEADER+FOOTER_H+BOT_PAD, giving arms maximum height.
        const uBotMargin = 62;
        const availTotalH = canvasH - m.HEADER_H - topMargin - uBotMargin;

        const archAngles = getArchAngles(archIds.length);
        const firstAngle = archAngles[0] ?? Math.PI / 2;
        const arcLeadDist = rArch * Math.max(0, Math.PI - firstAngle);

        const armNeed = (ids, s, g) => {
            if (ids.length === 0) return 0;
            const stnSum = ids.reduce((acc, id) => acc + stationTotalHeight(directCountFn(id), s, hasOsiFn(id), m), 0);
            const innerGaps = Math.max(0, ids.length - 1) * g;
            const tailToCurve = Math.max(10 * s, g - Math.max(0, arcLeadDist - m.R_OUT * s));
            return stnSum + innerGaps + tailToCurve;
        };

        let scale = 1.0;
        for (let iter = 0; iter < 40; iter++) {
            const sTry = 1.0 - iter * 0.015;
            if (sTry < 0.42) {
                scale = 0.42;
                break;
            }
            const archReserve = rArch + (m.R_OUT + 148) * sTry;
            const availArmH = availTotalH - archReserve;
            if (Math.max(armNeed(leftIds, sTry, m.GAP_MIN * sTry), armNeed(rightIds, sTry, m.GAP_MIN * sTry)) <= availArmH) {
                scale = sTry;
                break;
            }
        }

        const archReserve = rArch + (m.R_OUT + 148) * scale;
        const availArmH = Math.max(240, availTotalH - archReserve);

        const calcArmGap = ids => {
            if (ids.length <= 1) return m.GAP_MAX * scale;
            const stnSum = ids.reduce((acc, id) => acc + stationTotalHeight(directCountFn(id), scale, hasOsiFn(id), m), 0);
            const arcBonus = Math.max(0, arcLeadDist - m.R_OUT * scale);
            const gEst = (availArmH - stnSum + arcBonus) / ids.length;
            return Math.max(m.GAP_MIN * scale, Math.min(m.GAP_MAX * scale, gEst));
        };

        const gDense = Math.min(calcArmGap(leftIds), calcArmGap(rightIds));
        const denseNeed = Math.max(armNeed(leftIds, scale, gDense), armNeed(rightIds, scale, gDense));
        const actualArmH = Math.min(availArmH, Math.max(denseNeed, 180));

        const totalUsedH = actualArmH + archReserve;
        const topEdgeY = m.HEADER_H + topMargin + Math.max(0, (availTotalH - totalUsedH) / 2);
        const archCenterY = topEdgeY + actualArmH;

        const tailOffset = Math.max(10 * scale, gDense - Math.max(0, arcLeadDist - m.R_OUT * scale));
        const armEndEdgeY = archCenterY - tailOffset;

        const leftPlace = placeVerticalArm(leftIds, topEdgeY, armEndEdgeY, directCountFn, hasOsiFn, scale, false, m);
        const rightPlace = placeVerticalArm(rightIds, topEdgeY, armEndEdgeY, directCountFn, hasOsiFn, scale, true, m);

        const stations = {};

        leftPlace.placements.forEach(p => {
            stations[p.id] = {
                x: xLeft,
                y: p.cy,
                capsuleLen: stationCapsuleLength(p.directCount, scale, p.hasOsi, m),
                directCount: p.directCount,
                nameSide: 'left',
                tickSide: 'right',
                angleRad: null,
                region: 'u-left',
            };
        });

        rightPlace.placements.forEach(p => {
            stations[p.id] = {
                x: xRight,
                y: p.cy,
                capsuleLen: stationCapsuleLength(p.directCount, scale, p.hasOsi, m),
                directCount: p.directCount,
                nameSide: 'right',
                tickSide: 'left',
                angleRad: null,
                region: 'u-right',
            };
        });

        archIds.forEach((id, idx) => {
            const ang = archAngles[idx];
            const ax = cx + rArch * Math.cos(ang);
            const ay = archCenterY + rArch * Math.sin(ang);
            const deg = (ang * 180) / Math.PI;
            let nameSide = 'bottom';
            let tickSide = 'top';
            if (deg > 108) {
                nameSide = 'left';
                tickSide = 'right';
            } else if (deg < 72) {
                nameSide = 'right';
                tickSide = 'left';
            }
            stations[id] = {
                x: ax,
                y: ay,
                capsuleLen: stationCapsuleLength(directCountFn(id), scale, false, m),
                directCount: directCountFn(id),
                nameSide,
                tickSide,
                angleRad: ang,
                region: 'u-arch',
            };
        });

        // Build per-segment colored vs grey paths along the U-shape
        const segments = [];
        const addVertSegs = list => {
            for (let i = 0; i < list.length - 1; i++) {
                const a = list[i];
                const b = list[i + 1];
                const isPassed = (stnStates[a] === -1 && stnStates[b] <= 0) || (stnStates[b] === -1 && stnStates[a] <= 0);
                segments.push({ d: `M ${stations[a].x},${stations[a].y} L ${stations[b].x},${stations[b].y}`, passed: isPassed });
            }
        };
        addVertSegs(leftIds);
        addVertSegs(rightIds);

        // Curve connectors: leftIds.last -> arch[0] -> ... -> rightIds[0]
        const curveChain = [leftIds[leftIds.length - 1], ...archIds, rightIds[0]].filter(Boolean);
        for (let i = 0; i < curveChain.length - 1; i++) {
            const a = curveChain[i];
            const b = curveChain[i + 1];
            const pa = stations[a];
            const pb = stations[b];
            const isPassed = (stnStates[a] === -1 && stnStates[b] <= 0) || (stnStates[b] === -1 && stnStates[a] <= 0);
            let d;
            if (a === leftIds[leftIds.length - 1] && b === archIds[0]) {
                d = `M ${pa.x},${pa.y} L ${xLeft},${archCenterY} A ${rArch},${rArch} 0 0,0 ${pb.x},${pb.y}`;
            } else if (a === archIds[archIds.length - 1] && b === rightIds[0]) {
                d = `M ${pa.x},${pa.y} A ${rArch},${rArch} 0 0,0 ${xRight},${archCenterY} L ${pb.x},${pb.y}`;
            } else {
                d = `M ${pa.x},${pa.y} A ${rArch},${rArch} 0 0,0 ${pb.x},${pb.y}`;
            }
            segments.push({ d, passed: isPassed });
        }

        return {
            mode: 'u',
            scale,
            gap: gDense,
            leftGap: leftPlace.gap,
            rightGap: rightPlace.gap,
            stations,
            segments,
            sidingPaths: [],
            archInfo: { xLeft, xRight, cx, archCenterY, rArch },
            partition,
            warnings,
        };
    }

    function resolveUseU(param, baseIds, branches, stnStates, directCountFn, hasOsiFn, metrics = REF) {
        const modeCfg = param.layout.mode;
        if (modeCfg === 'u') {
            return baseIds.length >= (param.layout.archCount || 3) + 2;
        }
        if (modeCfg === 'auto' && branches.length <= 1) {
            if (baseIds.length > (param.layout.uThreshold || 18)) {
                return true;
            }
            const probe = computeStraightLayout(
                baseIds,
                [[]],
                param.stn_list,
                stnStates,
                directCountFn,
                hasOsiFn,
                param.canvas.width,
                param.canvas.height,
                param.showTopLeftLineName,
                true,
                () => 0,
                metrics
            );
            if (probe.scale < 0.72 && baseIds.length >= (param.layout.archCount || 3) + 4) {
                return true;
            }
        }
        return false;
    }

    function detectUseU(param, stationSubsetIds) {
        if (param.styleSystem === 'citybus') return false;
        const railStnList = global.VRMG_GRAPH.buildRailwayViewStnList(param.stn_list);
        const { main: mainRaw, branches } = global.VRMG_GRAPH.getOrderedStations(railStnList);
        const baseIds = stationSubsetIds || mainRaw;
        const routes = global.VRMG_GRAPH.getRoutes(railStnList);
        const stnStates = global.VRMG_GRAPH.getStnState(param.current_stn_idx, routes, param.direction);
        const effectiveMap = global.VRMG_GRAPH.computeEffectiveTransfers(railStnList, param.current_stn_idx);
        const directCountFn = id => effectiveMap[id]?.directLines.length ?? 0;
        const hasOsiFn = id => Boolean(effectiveMap[id]?.osiGroup?.lines?.length);
        const metrics = getStyleMetrics(param.styleSystem);
        return resolveUseU({ ...param, stn_list: railStnList }, baseIds, branches, stnStates, directCountFn, hasOsiFn, metrics);
    }

    function computeLayout(param, stationSubsetIds, effectiveMap, stnStates) {
        const { main: mainRaw, branches } = global.VRMG_GRAPH.getOrderedStations(param.stn_list);
        const baseIds = stationSubsetIds || mainRaw;
        const directCountFn = id => effectiveMap[id]?.directLines.length ?? 0;
        const hasOsiFn = id => Boolean(effectiveMap[id]?.osiGroup?.lines?.length);
        const osiCountFn = id => effectiveMap[id]?.osiGroup?.lines?.length ?? 0;
        const metrics = getStyleMetrics(param.styleSystem);
        const rightTransferFn = (id, isVertOsi = false) =>
            computeStationRightTransferBox(
                effectiveMap[id],
                metrics,
                param.zhFont,
                isVertOsi,
                Boolean(effectiveMap[id]?.osiGroup?.nameAbove)
            );

        const canvasW = param.canvas.width;
        const canvasH = param.canvas.height;

        const useU = resolveUseU(param, baseIds, branches, stnStates, directCountFn, hasOsiFn, metrics);

        // Upward-active direction only applies to straight layout (disabled automatically when U-shape is active):
        let orderedIds = baseIds.slice();
        if (!useU && param.layout.upwardActive !== false && param.direction === 'r') {
            orderedIds.reverse();
        }

        const hasFooter = Boolean(param.meta?.illustrator || param.meta?.date || param.meta?.showLegend);
        const result = useU
            ? computeULayout(
                  orderedIds,
                  effectiveMap,
                  param.stn_list,
                  stnStates,
                  param.layout,
                  directCountFn,
                  hasOsiFn,
                  canvasW,
                  canvasH,
                  param.showTopLeftLineName,
                  metrics
              )
            : computeStraightLayout(
                  orderedIds,
                  stationSubsetIds ? [orderedIds] : branches,
                  param.stn_list,
                  stnStates,
                  directCountFn,
                  hasOsiFn,
                  canvasW,
                  canvasH,
                  param.showTopLeftLineName,
                  hasFooter,
                  osiCountFn,
                  metrics,
                  rightTransferFn
              );

        return {
            ...result,
            metrics,
            orderedIds,
            branches,
        };
    }

    global.VRMG_LAYOUT = {
        REF,
        getStyleMetrics,
        computeLayout,
        detectUseU,
        stationCapsuleLength,
        stationTotalHeight,
    };
})(window);
