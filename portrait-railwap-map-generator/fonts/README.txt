【字體設定說明 fonts/】

本資料夾保存了生成器所使用的網頁字體檔案（已轉為合規瀏覽器 OTS 驗證之 WOFF2 格式）：
- DFT_N5.woff2：華康儷中宋(P)（本地版港鐵模式預設中文字體）
- SourceHanSerifTCMedium.woff2：思源宋體 Medium（線上版港鐵模式預設中文字體，已裁切保留標準繁簡日漢字 41,043 字形並通過 Chrome OTS 驗證）
- MTRSungBold.woff2：MTRSung（已從原始 MTRSungBold.otf 經 FontForge 轉為相容 TrueType 再壓縮 WOFF2，修復瀏覽器 CFF OTS 驗證錯誤並保持字形一致；另已為大楷 `T / W / V / Y / K / F` 接續英文／數字時補充 +7%（+70 units）GPOS/kern 字距）
- MHeiHKMedium.woff2 / MHeiHKBold.woff2：MHeiHK（九鐵模式專用中文字體 Medium 500 與 Bold 700，已由 CID OpenType 經 FontForge flatten 及轉 TrueType 壓縮 WOFF2 通過 OTS 驗證）
- CaseyKCRC.woff2：Casey KCRC（九鐵模式專用英文字體）

封裝說明（可免安裝跨電腦／直接上架）：
- 以上五套 WOFF2 字體已經以 Base64 Data URL 形式直接封裝於 `index.html` 內的 `<script id="vrmg-bundled-fonts">` 區塊。
- 無論是在沒有安裝字體的其他電腦／手機開啟、雙擊 `file://` 離線開啟、部署至網站伺服器，或是匯出獨立的 PNG / SVG / ZIP 圖檔，均會自動套用及嵌入此兩套字體。
- 介面左側「圖示/箭嘴/字體」分頁亦保留了臨時匯入自訂字體檔功能，如日後想更換或增加新內建字體，直接替換/擴充 `index.html` 的 `window.VRMG_BUNDLED_FONTS` 即可。
