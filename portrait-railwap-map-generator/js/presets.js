/**
 * Built-in presets, line palette, and fallback SVG facility/arrow icons.
 * Mirrors railmapgen/rmg's data conventions while supporting vertical MTR station display.
 */
(function (global) {
    'use strict';

    const DEFAULT_ICON_SVGS = {
        hsr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-29.339 0 58.678 58.678" fill="CURRENT_INK"><path d="M-29.339 0h58.678v58.678h-58.678z"/><path fill="#fff" d="M-28.657 40.339 24.74 9.309l.493.847-53.398 31.03z"/><path fill="#fff" d="M-23.568 48.99c-2.174-3.894 2.57-10.526 4.85-13.725l.173-.248a83.008 83.008 0 0 1 7.393-9.285A97.384 97.384 0 0 1-.07 15.774C6.981 9.73 15.762 9.898 16.377 9.88l11.785-.957.276 17.42L16.911 36.93c-.36.394-5.553 5.863-18.102 11.035-6.752 2.783-11.877 4.146-15.66 4.146-3.301 0-5.561-1.049-6.717-3.12m51.682-19.377L3.087 58.31l3.156.199 22.002-28.076-.131-.819z"/><path d="M19.708 11.63a.943.943 0 0 0-.175-.227c-.752-.937-2.988-1.259-5.933-.793a25.984 25.984 0 0 0-9.996 3.032 98.53 98.53 0 0 0-12.22 10.072c-3.176 3.487-4.646 6.388-3.623 7.584 1.84 2.166 13.753.716 22.007-6.066 9.035-7.42 10.718-11.577 9.94-13.602"/><path fill="#fff" d="M5.313 13.828c5.66-2.842 11.28-2.856 12.15-1.213.883 1.652-2.998 5.303-8.656 8.128-5.648 2.837-10.947 3.805-11.82 2.15-.873-1.64 2.668-6.237 8.326-9.065"/><path d="M28.77 25.051C11.938 45.759-11.96 51.089-11.96 51.089c11-6.73 12.769-8.111 18.968-18.01 8.364-13.351 21.778-21.549 21.912-21.63 0 0-.068 13.5-.15 13.602"/><path fill="#fff" d="m-2.152 26.712 9.705-2.814a6.228 6.228 0 0 1-1.994 2.759 25.573 25.573 0 0 1-6.697 3.405 11.782 11.782 0 0 1-5.5.783Zm-7.598-.719a18.377 18.377 0 0 1 3.891-3.976 6.665 6.665 0 0 0-.309 2.213l-4.39 4.83a6.182 6.182 0 0 1 .808-3.067m3.567 32.318 34.307-31.565-.067-.889-35.814 32.75 1.574-.296zm37-45.935a68.678 68.678 0 0 0-12.602 9.542c-8.15 7.745-12.11 15.26-9.855 16.091 2.248.816 10.678-4.782 18.836-12.543a94.322 94.322 0 0 0 4.926-5.024Z"/><path d="M33.737 11.843a40.87 40.87 0 0 0-10 7.096c-5.904 5.437-9.486 11.105-7.848 11.742 1.657.631 8.289-3.955 14.188-9.401a61.766 61.766 0 0 0 4.617-4.705ZM-16.66 42.956a9.87 9.87 0 0 0-5.754-1.895c-.113.22-.223.44-.33.662a9.45 9.45 0 0 1 5.695 1.75 6.279 6.279 0 0 1 2.61 6.304 10.165 10.165 0 0 1-.598 2.228c.238-.023.481-.053.725-.087.783-2.249 1.394-6.184-2.348-8.962"/></svg>`,
        railway: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="CURRENT_INK"/><path d="M20 12h24c4.4 0 8 3.6 8 8v19c0 4.4-3.6 8-8 8H20c-4.4 0-8-3.6-8-8V20c0-4.4 3.6-8 8-8zm-1 8v12h26V20H19zm5 17a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4zm16 0a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4z" fill="#fff"/><path d="M21 46l-6 10h6.5l4.5-10m12 0l4.5 10H49l-6-10" fill="#fff"/></svg>`,
        nr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="CURRENT_INK"/><path fill="#ffffff" fill-rule="evenodd" d="M 5,7 H 19 L 44,32 V 7 H 93 V 21 L 63,51 L 95,83 L 85,93 L 58,66 V 93 H 44 V 52 L 19,27 V 93 H 5 Z M 58,21 H 73 L 58,36 Z"/></svg>`,
        airport: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-29.339 0 58.678 58.678" fill="CURRENT_INK"><path d="M-29.35 0h58.7v58.7h-58.7z"/><path fill="#fff" d="M.007 6.745c1.711.013 3.111 2.532 3.111 4.24v10.338s17.106 15.435 17.358 15.666a1.145 1.145 0 0 1 .488 1.152v2.833c0 .65-.45.61-.695.467-.334-.12-17.15-8.863-17.15-8.863-.005 1.458-.798 9.006-1.327 13.304 0 0 4.61 2.457 4.7 2.52.333.269.351.36.351.853v2c0 .478-.352.429-.51.325L.64 49.659a2.56 2.56 0 0 0-.633-.127 2.317 2.317 0 0 0-.666.127s-5.477 1.859-5.672 1.92c-.185.105-.523.154-.523-.323v-2.001c0-.493.03-.584.367-.852.086-.064 4.678-2.521 4.678-2.521-.524-4.298-1.307-11.846-1.325-13.304 0 0-16.822 8.744-17.148 8.863-.217.143-.69.184-.69-.467V38.14a1.162 1.162 0 0 1 .473-1.152c.276-.231 17.365-15.666 17.365-15.666V10.986c0-1.71 1.403-4.228 3.141-4.241"/></svg>`,
        disney: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-29.339 0 58.678 58.678" fill="CURRENT_INK"><path d="M-29.35 0h58.7v58.7h-58.7z"/><path fill="#fff" d="M16.646 7.984a9.802 9.802 0 0 0-9.8 9.801 9.7 9.7 0 0 0 .342 2.582c.002.026.002.055.002.093a.318.318 0 0 1-.315.318.677.677 0 0 1-.128-.02 15.715 15.715 0 0 0-13.498 0 .61.61 0 0 1-.122.02.318.318 0 0 1-.322-.318v-.067a9.626 9.626 0 0 0 .357-2.608 9.803 9.803 0 1 0-9.797 9.8 10.104 10.104 0 0 0 2.308-.27h.054a.311.311 0 0 1 .315.317.324.324 0 0 1-.02.12 15.726 15.726 0 1 0 29.704 7.216 15.837 15.837 0 0 0-1.746-7.23.184.184 0 0 1-.028-.106.316.316 0 0 1 .32-.318h.058a10.16 10.16 0 0 0 2.316.271 9.8 9.8 0 0 0 0-19.6"/></svg>`,
        np360: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="270.1 270.4 58.678 58.678" fill="CURRENT_INK"><path d="M270.1 270.4h58.7v58.7h-58.7z"/><path fill="#FFF" d="m277.2 274.7 20.2 5.4v-1.5l-20.2-5.4zm24.2 6.5 20.3 5.4v-1.5l-20.3-5.4z"/><path fill="#FFF" d="M312.4 326c0 .1-.2.2-.3.2H311c-.2 0-.3-.1-.3-.3v-.1l.8-2.4h-23.9l.8 2.4v.1c0 .2-.1.3-.3.3H287c-.1 0-.3-.1-.3-.2l-3.8-13.9c-1-3.6-.3-8.2.4-10.5l4.7-14.9c.2-.8.5-.9.8-.9h1.2l-.4 1.2h8.7v-10.2c0-.2.2-.4.4-.4h1.8c.2 0 .4.2.4.4V287h8.7l-.4-1.2h1.2c.3 0 .6.1.8.9l4.7 14.9c.7 2.3 1.4 6.8.4 10.5l-3.9 13.9z"/><path d="M288.4 289.9v19c0 .3-.2.5-.5.5h-4c-.3-3.2.4-6 1-8.3l3.5-11.2zm22.1 0v19c0 .3.2.5.5.5h4c.3-3.2-.4-6-1-8.3l-3.5-11.2zm-20.1 0h7.7c.3 0 .5.2.5.5v18.5c0 .3-.2.5-.5.5h-7.7c-.3 0-.5-.2-.5-.5v-18.5c0-.2.3-.5.5-.5m10.3 0h7.8c.3 0 .5.2.5.5v18.5c0 .3-.2.5-.5.5h-7.8c-.3 0-.5-.2-.5-.5v-18.5c0-.2.2-.5.5-.5"/></svg>`,
        lightrail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><rect width="500" height="500" fill="CURRENT_INK"/><path fill="#ffffff" d="M322.9,448.6l18.4,36.3h24.9l-29.5-36.3H322.9z M203.3,437.6h-1.8c3.5,0,5.6,0,5.6,0l0,0h88.9v-15.6h-92.6 V437.6z M132.2,485h24.9l19.7-36.3h-13.8L132.2,485z M390.4,129.8c0-24.4-27.4-34.1-27.4-34.1l-7-18.3l-108-0.1l-0.3,0.3l-2-0.1 l-2,0.1l-0.3-0.3l-100.6-0.1l-6.3,18.4c0,0-15,9.3-27.2,34.2c0,0,0.3,252.7,0.3,265.4c0,1,0.2,2.2,0.5,3.4 c1.8,18.5,15.5,33.9,33.5,37.1c2.7,1.1,5.3,1.7,7.8,1.7c13.7,0,27,0,36,0.1v-30.7h125.3v30.3h16.3l0,0.7c0,0,1.1-0.4,21.8-0.4 c4.1,0,8.2-1.5,12-3.9c13.7-5.3,24.7-18.3,26.7-33.4c0.9-2.3,1.5-4,1.5-4.9C390.9,376.8,390.4,129.8,390.4,129.8z M132.6,313.3 c0,0-7.7-5.5-7.7-15.6l-0.1-124.8c0-13.7,7.9-15.7,7.9-15.7c8.6,0,7.8,7,7.8,15.6v132.7C140.5,314.1,141.2,313.3,132.6,313.3z M202.8,357.4v10.4c0,3.8-1.4,6.9-5.2,6.9h-23.2c-0.6,0.1-1.2,0.2-1.8,0.2c-0.6,0-1.1-0.1-1.7-0.2h-0.5c-0.1,0-0.2-0.1-0.3-0.1 c-0.4-0.1-0.7-0.2-1-0.3c-0.1,0-0.2,0-0.3-0.1c-5.6-1.7-13.3-10.7-13.3-16.9c0-0.2,0.1-6.5,0.1-6.7v6.8c0-3.8,1.6-13,5.4-13h7.6 c0.2,0,0.4-0.1,0.6-0.1c0.2,0,0.4,0.1,0.6,0.1H201C204.9,344.4,202.8,353.5,202.8,357.4z M331,374.2c-0.1,0-0.2,0-0.3,0.1 c-0.3,0.1-0.7,0.2-1,0.3c-0.1,0-0.2,0.1-0.3,0.1h-0.5c-0.6,0.1-1.1,0.2-1.7,0.2c-0.6,0-1.2-0.1-1.8-0.2h-23.2 c-3.8,0-5.2-3.1-5.2-6.9v-10.4c0-3.8-2.1-13,1.7-13h31.3c0.2,0,0.4-0.1,0.6-0.1c0.2,0,0.4,0.1,0.6,0.1h7.6c3.8,0,5.4,9.1,5.4,13 v-6.8c0,0.2,0.1,6.5,0.1,6.7C344.3,363.5,336.7,372.5,331,374.2z M344.7,155.8c0,0,0,0.1,0,0.2v140.6c0,0.1,0,0.1,0,0.2v7.8 c0,4.3-3.5,7.8-7.8,7.8h-15.6c0,0,0,0,0,0h-62.2c-0.6,0-1.1-0.1-1.7-0.2c-0.6,0.1-1.1,0.2-1.7,0.2h-91.9c-4.3,0-7.8-3.5-7.8-7.8 v-6.1c-0.1-0.6-0.2-1.1-0.2-1.7v-141c0-0.6,0.1-1.1,0.2-1.7v-6c0-4.3,3.5-7.8,7.8-7.8h6.5c0.4,0,0.7-0.1,1.1-0.1h84.3 c0.4,0,0.7,0.1,1.1,0.1h1.1c0.4,0,0.7-0.1,1.1-0.1h70c0.4,0,0.8,0.1,1.1,0.1h6.7c4.3,0,7.8,3.5,7.8,7.8L344.7,155.8L344.7,155.8z M374.9,297.7c0,10-8.2,15.6-8.2,15.6c-8.6,0-8,0.8-8-7.8V172.7c0-8.6-0.8-15.6,7.8-15.6c0,0,8.4,2,8.4,15.7L374.9,297.7z M297.2,30.4c0,0,12.2-1.1,18.3,7.5c6.2,8.6,2.5-22.9-11.1-22.9H189.2c-13.6,0-17.3,31.5-11.1,22.9c6.2-8.6,16.9-7.5,16.9-7.5 l48.2,46.9l4.8,0L297.2,30.4z M245.6,65.9l-0.8-0.9v0.2l-36.5-34.8l38.5,0l36.5,0l-37,34.8v-0.2L245.6,65.9z M314.7,126.3H185.3 V92.4h129.4V126.3z"/></svg>`,
        ferry: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="CURRENT_INK"/><path d="M21 13h22v12H21V13zm-9 16h40l-6 14H18l-6-14z" fill="#fff"/><path d="M9 51c4.5-3.5 9-3.5 13.5 0s9 3.5 13.5 0 9-3.5 19 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
        bus: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="CURRENT_INK"/><path d="M18 12h28c4.4 0 8 3.6 8 8v21c0 4.4-3.6 8-8 8v5h-6.5v-5h-15v5H18v-5c-4.4 0-8-3.6-8-8V20c0-4.4 3.6-8 8-8zm-1 9v12h30V21H17zm4 17a3 3 0 100 6 3 3 0 000-6zm22 0a3 3 0 100 6 3 3 0 000-6z" fill="#fff"/></svg>`,
    };

    const DEFAULT_ARROW_SVGS = {
        left: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path d="M60,120 L0,60 L60,0 H100 L55,45 H160 V75 H55 L100,120 Z" fill="#ffffff"/></svg>`,
        right: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path d="M100,120 L160,60 L100,0 H60 L105,45 H0 V75 H105 L60,120 Z" fill="#ffffff"/></svg>`,
        back: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><path d="M120,100 L60,160 L0,100 V60 L45,105 V0 H75 V105 L120,60 Z" fill="#ffffff"/></svg>`,
    };

    const LINE_PALETTE = [
        // 1. 香港（HK MTR & 跨境 / 接駁）
        { category: 'hk', id: 'ktl', abbr: 'KTL', zh: '觀塘綫', en: 'Kwun Tong Line', color: '#00af41', fg: '#ffffff' },
        { category: 'hk', id: 'twl', abbr: 'TWL', zh: '荃灣綫', en: 'Tsuen Wan Line', color: '#e2231a', fg: '#ffffff' },
        { category: 'hk', id: 'isl', abbr: 'ISL', zh: '港島綫', en: 'Island Line', color: '#007dc5', fg: '#ffffff' },
        { category: 'hk', id: 'sil', abbr: 'SIL', zh: '南港島綫', en: 'South Island Line', color: '#cbcd00', fg: '#132647' },
        { category: 'hk', id: 'silw', abbr: 'SIL(W)', zh: '南港島綫（西段）', en: 'South Island Line (West)', color: '#9181c2', fg: '#ffffff' },
        { category: 'hk', id: 'tkl', abbr: 'TKL', zh: '將軍澳綫', en: 'Tseung Kwan O Line', color: '#7d499d', fg: '#ffffff' },
        { category: 'hk', id: 'ekl', abbr: 'EKL', zh: '東九龍綫', en: 'East Kowloon Line', color: '#009759', fg: '#ffffff' },
        { category: 'hk', id: 'tcl', abbr: 'TCL', zh: '東涌綫', en: 'Tung Chung Line', color: '#f7943e', fg: '#ffffff' },
        { category: 'hk', id: 'drl', abbr: 'DRL', zh: '迪士尼綫', en: 'Disneyland Resort Line', color: '#f173ac', fg: '#ffffff', facility: 'disney' },
        { category: 'hk', id: 'ael', abbr: 'AEL', zh: '機場快綫', en: 'Airport Express', color: '#00888a', fg: '#ffffff', facility: 'airport' },
        { category: 'hk', id: 'eal', abbr: 'EAL', zh: '東鐵綫', en: 'East Rail Line', color: '#5aa1df', fg: '#ffffff' },
        { category: 'hk', id: 'tml', abbr: 'TML', zh: '屯馬綫', en: 'Tuen Ma Line', color: '#923011', fg: '#ffffff' },
        { category: 'hk', id: 'nol', abbr: 'NOL', zh: '北環綫', en: 'Northern Link', color: '#a3238f', fg: '#ffffff' },
        { category: 'hk', id: 'lrt', abbr: 'LRT', zh: '輕鐵', en: 'Light Rail', color: '#d3a809', fg: '#ffffff' },
        { category: 'hk', id: 'hsr', abbr: 'HSR', zh: '高速鐵路', en: 'High Speed Rail', color: '#9d968d', fg: '#ffffff', facility: 'hsr' },
        { category: 'hk', id: 'cr', abbr: 'CR', zh: '城際鐵路', en: 'Intercity Rail', color: '#123254', fg: '#ffffff', facility: 'nr' },
        { category: 'hk', id: 'np360', abbr: 'NP360', zh: '昂坪360', en: 'Ngong Ping 360', color: '#5b7285', fg: '#ffffff', facility: 'np360' },

        // 2. 虛擬嘅 Minecraft 伺服器（都城 To Shing Railway）— 已忽略都鐵XX綫
        { category: 'tosh', id: 'gol', abbr: 'GOL', zh: '金沙綫', en: 'Goldenshore Line', color: '#8C2B57', fg: '#ffffff' },
        { category: 'tosh', id: 'nsl', abbr: 'NSL', zh: '南北綫', en: 'North South Line', color: '#BE2D28', fg: '#ffffff' },
        { category: 'tosh', id: 'ewl', abbr: 'EWL', zh: '東西綫', en: 'East West Line', color: '#56AF43', fg: '#ffffff' },
        { category: 'tosh', id: 'nel', abbr: 'NEL', zh: '東北綫', en: 'North East Line', color: '#006400', fg: '#ffffff' },
        { category: 'tosh', id: 'sml', abbr: 'SML', zh: '城門綫', en: 'Shing Mun Line', color: '#6B4C7C', fg: '#ffffff' },
        { category: 'tosh', id: 'csl', abbr: 'CSL', zh: '中沙綫', en: 'Chung Sha Line', color: '#3C89BD', fg: '#ffffff' },
        { category: 'tosh', id: 'swl', abbr: 'SWL', zh: '星湖綫', en: 'Shing Wu Line', color: '#B5BD00', fg: '#ffffff' },
        { category: 'tosh', id: 'tol', abbr: 'TOL', zh: '都城綫', en: 'To Shing Line', color: '#F09937', fg: '#ffffff' },
        { category: 'tosh', id: 'aex', abbr: 'AEX', zh: '天際快綫', en: 'AeroExpress', color: '#355F65', fg: '#ffffff' },
        { category: 'tosh', id: 'tll', abbr: 'TLL', zh: '都環綫', en: 'To Shing Loop Line', color: '#2B5EBE', fg: '#ffffff' },
        { category: 'tosh', id: 'wcl', abbr: 'WCL', zh: '橫中綫', en: 'Wang Chung Line', color: '#CBA036', fg: '#ffffff' },
        { category: 'tosh', id: 'msl', abbr: 'MSL', zh: '文沙綫', en: 'Man Sha Line', color: '#A37B4B', fg: '#ffffff' },
        { category: 'tosh', id: 'crl', abbr: 'CRL', zh: '漠北綫', en: 'Mok Pak Line', color: '#9A3B26', fg: '#ffffff' },
        { category: 'tosh', id: 'til', abbr: 'TIL', zh: '天沙綫', en: 'Tin Sha Line', color: '#70C1B3', fg: '#132647' },
        { category: 'tosh', id: 'cwl', abbr: 'CWL', zh: '中西綫', en: 'Centwest Line', color: '#A9CFEF', fg: '#132647' },
        { category: 'tosh', id: 'frl', abbr: 'FRL', zh: '奇妙綫', en: 'Fairyland Resort Line', color: '#CA82AB', fg: '#ffffff' },
        { category: 'tosh', id: 'tsl', abbr: 'TSL', zh: '通城綫', en: 'Tung Shing Line', color: '#8546B9', fg: '#ffffff' },
        { category: 'tosh', id: 'ysl', abbr: 'YSL', zh: '旭新綫', en: 'Yuk San Line', color: '#F0837A', fg: '#ffffff' },
        { category: 'tosh', id: 'hol', abbr: 'HOL', zh: '星空綫', en: 'Shing Hung Line', color: '#F8AFC3', fg: '#132647' },
        { category: 'tosh', id: 'h-ktl', abbr: 'H-KTL', zh: '高速啟都綫', en: 'HSR Kai To Line', color: '#AC9DCC', fg: '#ffffff', facility: 'hsr' },
        { category: 'tosh', id: 'h-cyl', abbr: 'H-CYL', zh: '高速洲榕綫', en: 'HSR Chau Yung Line', color: '#92C9AB', fg: '#132647', facility: 'hsr' },
        { category: 'tosh', id: 'h-mtl', abbr: 'H-MTL', zh: '高速文塘綫', en: 'HSR Man Tong Line', color: '#B6ABA4', fg: '#ffffff', facility: 'hsr' },
        { category: 'tosh', id: 'h-hsl', abbr: 'H-HSL', zh: '高速虹沙綫', en: 'HSR Hung Sha Line', color: '#B67C91', fg: '#ffffff', facility: 'hsr' },
        { category: 'tosh', id: 'h-ocl', abbr: 'H-OCL', zh: '高速群海綫', en: 'HSR Ocean Line', color: '#77ABB6', fg: '#ffffff', facility: 'hsr' },
        { category: 'tosh', id: 'yht', abbr: 'YHT', zh: '圓坑電車系統', en: 'Yuen Hang Tramways', color: '#A4C2F4', fg: '#132647' },
        { category: 'tosh', id: 'mflr', abbr: 'MFLR', zh: '萬峯輕鐵', en: 'Man Fung LR', color: '#40B3AD', fg: '#ffffff' },
        { category: 'tosh', id: 'gslr', abbr: 'GSLR', zh: '金沙輕鐵', en: 'Goldenshore LR', color: '#FFD700', fg: '#132647' },
        { category: 'tosh', id: 'nwlr', abbr: 'NWLR', zh: '西北環輕鐵捷運', en: 'Northwestern LRT', color: '#10E563', fg: '#132647' },
        { category: 'tosh', id: 'psum', abbr: 'PSUM', zh: '北商都市單軌電車', en: 'Pak Sheung Urban Monorail', color: '#2843BA', fg: '#ffffff' },
        { category: 'tosh', id: 'wtlr', abbr: 'WTLR', zh: '湖店輕鐵', en: 'Wo Tin LRT', color: '#33AA66', fg: '#ffffff' },
        { category: 'tosh', id: 'wtnt', abbr: 'WTNT', zh: '湖店新交通', en: 'Wo Tin New Transit', color: '#FFA500', fg: '#132647' },
        { category: 'tosh', id: 'rdug', abbr: 'RDUG', zh: '科研捷運地鐵測試綫', en: 'RD Metro Underground Test Line', color: '#CC0000', fg: '#ffffff' },
        { category: 'tosh', id: 'rdbm', abbr: 'RDBM', zh: '科研捷運跨座式單軌測試綫', en: 'RD Metro Straddle-beam Monorail Test Line', color: '#4E4ED9', fg: '#ffffff' },
        { category: 'tosh', id: 'rdsm', abbr: 'RDSM', zh: '科研捷運懸掛式單軌測試綫', en: 'RD Metro Suspended Monorail Test Line', color: '#8497D8', fg: '#ffffff' },
        { category: 'tosh', id: 'rdlr', abbr: 'RDLR', zh: '科研捷運輕鐵測試綫', en: 'RD Metro Light Rail Test Line', color: '#E078C2', fg: '#ffffff' },
        { category: 'tosh', id: 'rdhs', abbr: 'RDHS', zh: '科研捷運高鐵測試綫', en: 'RD Metro High Speed Rail Test Line', color: '#BBEFB9', fg: '#132647', facility: 'hsr' },
    ];

    function buildLinearStnList(stations) {
        const list = {
            linestart: { parents: [], children: [] },
            lineend: { parents: [], children: [] },
        };
        if (!stations.length) {
            list.linestart.children = ['lineend'];
            list.lineend.parents = ['linestart'];
            return list;
        }
        stations.forEach((s, idx) => {
            const id = s.id || `stn_${String(idx + 1).padStart(2, '0')}`;
            const prevId = idx === 0 ? 'linestart' : stations[idx - 1].id || `stn_${String(idx).padStart(2, '0')}`;
            const nextId = idx === stations.length - 1 ? 'lineend' : stations[idx + 1].id || `stn_${String(idx + 2).padStart(2, '0')}`;
            list[id] = {
                localisedName: { zh: s.zh, en: s.en },
                ...(s.secZh || s.secEn ? { localisedSecondaryName: { zh: s.secZh || '', en: s.secEn || '' } } : {}),
                parents: [prevId],
                children: [nextId],
                special: {
                    intercityTerminal: Boolean(s.nr),
                    noServiceType: s.noServiceType || null,
                    ...(s.showInDest ? { showInDest: true } : {}),
                    ...(s.promptToCity ? { promptToCity: true } : {}),
                    ...(Array.isArray(s.toCityDirs) && s.toCityDirs.length ? { toCityDirs: s.toCityDirs.slice() } : {}),
                },
                facility: s.facility || '',
                transfer: {
                    tick_direc: s.tick_direc || 'r',
                    paid_area: s.paid_area !== undefined ? s.paid_area : true,
                    groups: s.groups || [{ lines: [] }],
                },
            };
        });
        const firstId = stations[0].id || 'stn_01';
        const lastId = stations[stations.length - 1].id || `stn_${String(stations.length).padStart(2, '0')}`;
        list.linestart.children = [firstId];
        list.lineend.parents = [lastId];
        return list;
    }

    function cropLinearPresetStnList(srcStnList, startZh, endZh, reverse = false) {
        const list = {
            linestart: { parents: [], children: [] },
            lineend: { parents: [], children: [] },
        };
        const entries = [];
        let started = !startZh;
        let cur = srcStnList.linestart?.children?.[0];
        while (cur && cur !== 'lineend' && srcStnList[cur]) {
            const orig = srcStnList[cur];
            if (!started && orig.localisedName?.zh === startZh) started = true;
            if (started) {
                entries.push([cur, JSON.parse(JSON.stringify(orig))]);
                if (orig.localisedName?.zh === endZh) break;
            }
            cur = orig.children?.[0];
        }
        if (reverse) entries.reverse();
        if (!entries.length) {
            list.linestart.children = ['lineend'];
            list.lineend.parents = ['linestart'];
            return list;
        }
        const orderedIds = entries.map(([id]) => id);
        list.linestart.children = [orderedIds[0]];
        entries.forEach(([id, clone], i) => {
            clone.parents = [i === 0 ? 'linestart' : orderedIds[i - 1]];
            clone.children = [i === orderedIds.length - 1 ? 'lineend' : orderedIds[i + 1]];
            list[id] = clone;
        });
        list.lineend.parents = [orderedIds[orderedIds.length - 1]];
        return list;
    }

    function makeCroppedTmlPreset({ lineName, theme, startZh, endZh, reverse = false, styleSystem, mutateStnList }) {
        const stnList = cropLinearPresetStnList(PRESET_MTR_DEMO.stn_list, startZh, endZh, reverse);
        if (mutateStnList) mutateStnList(stnList);
        return {
            ...PRESET_MTR_DEMO,
            meta: {
                ...PRESET_MTR_DEMO.meta,
                illustrator: '',
                date: '',
                showLegend: false,
            },
            line_name: lineName,
            theme,
            ...(styleSystem ? { styleSystem } : {}),
            headerMode: 'mtr',
            showTopLeftLineName: false,
            platform: {
                ...PRESET_MTR_DEMO.platform,
                nums: ['1'],
                arrowSide: 'left',
                arrowAngle: 180,
            },
            canvas: { ...PRESET_MTR_DEMO.canvas },
            layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
            direction: 'none',
            current_stn_idx: '',
            stn_list: stnList,
        };
    }

    const line = (id, zh, en, color, facility, noTick = false, showInDest = false) => ({
        theme: ['custom', id, color, '#ffffff'],
        name: [zh, en],
        ...(facility ? { facility } : {}),
        ...(noTick ? { noTick: true } : {}),
        ...(showInDest ? { showInDest: true } : {}),
    });

    const PRESET_SHING_WU = {
        version: '1.0',
        meta: {
            illustrator: 'Illustrator: pzmy258',
            date: '2026/11/22',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['星湖綫', 'Shing Wu Line'],
        theme: ['custom', 'swl', '#8ec007', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'title',
        showTopLeftLineName: false,
        platform: { num: '1', arrow: 'left', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'l',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            {
                zh: '圓坑', en: 'Yuen Hang', nr: true,
                groups: [{
                    lines: [
                        line('csl', '中沙綫', 'Chung Sha Line', '#378abc'),
                        line('tsl', '通城綫', 'Tung Shing Line', '#8549ad'),
                        line('ewl', '東西綫', 'East West Line', '#53bb30'),
                        line('cwl', '中西綫', 'Centwest Line', '#a8cff0'),
                    ],
                }],
            },
            { zh: '都城大學', en: 'University of TS' },
            { zh: '半沙村', en: 'Pun Sha Chuen' },
            { zh: '入海峽', en: 'New Horizons', groups: [{ lines: [line('lpl', '都環綫', 'Loop Line', '#1e5cc1')] }] },
            { zh: '花咲', en: 'Hanasaki', groups: [{ lines: [line('tns', '天沙綫', 'Tin Sha Line', '#66c7b4')] }] },
            { zh: '幸福', en: 'Han Fuk', groups: [{ lines: [line('hmt', '高速文塘綫', 'HSR Man Tong Line', '#b4aba6')] }] },
            { zh: '景文', en: 'Keng Man', groups: [{ lines: [line('msl', '文沙綫', 'Man Sha Line', '#b27443')] }] },
            { zh: '沙河頂', en: 'Sha Ho Teng' },
            {
                zh: '金沙島', en: 'Gilded Island',
                groups: [{
                    lines: [
                        line('crl', '中鐵綫', 'Central Rail Line', '#9b3b25'),
                        line('csl', '中沙綫', 'Chung Sha Line', '#378abc'),
                    ],
                }],
            },
            { zh: '金東', en: 'East Goldenshore', groups: [{ lines: [line('csl', '中沙綫', 'Chung Sha Line', '#378abc')] }] },
            {
                zh: '金沙', en: 'Goldenshore', nr: true, paid_area: true,
                groups: [
                    {
                        lines: [
                            line('gsl', '金沙綫', 'Goldenshore Line', '#842c54'),
                            line('nsl', '南北綫', 'North South Line', '#cc272e'),
                            line('csl', '中沙綫', 'Chung Sha Line', '#378abc'),
                        ],
                    },
                    {
                        name: ['都城', 'To Shing'],
                        nameAbove: true,
                        lines: [
                            line('aex', '天際快綫', 'AeroExpress', '#335e6e'),
                            line('tos', '都城綫', 'To Shing Line', '#ee9b33'),
                        ],
                    },
                ],
            },
            { zh: '會展', en: 'Central CEC', groups: [{ lines: [line('csl', '中沙綫', 'Chung Sha Line', '#378abc')] }] },
            { zh: '小樹林', en: 'Siu Shue Lam', groups: [{ lines: [line('crl', '中鐵綫', 'Central Rail Line', '#9b3b25')] }] },
            {
                zh: '安和', en: 'Harmony',
                groups: [{
                    lines: [
                        line('lpl', '都環綫', 'Loop Line', '#1e5cc1'),
                        line('crl', '中鐵綫', 'Central Rail Line', '#9b3b25'),
                        line('wcl', '橫中綫', 'Wang Chung Line', '#cfa424'),
                    ],
                }],
            },
            { zh: '桂湖', en: 'Kwai Wu', groups: [{ lines: [line('wcl', '橫中綫', 'Wang Chung Line', '#cfa424')] }] },
            { zh: '黃浥塘', en: 'Wong Yap Tong' },
            { zh: '科大·大寶冰室', en: "TSUST / Mrs Po's Café" },
            {
                zh: '都港', en: 'To Kong',
                groups: [{
                    lines: [
                        line('aex', '天際快綫', 'AeroExpress', '#335e6e'),
                        line('tos', '都城綫', 'To Shing Line', '#ee9b33'),
                        line('csl', '中沙綫', 'Chung Sha Line', '#378abc'),
                    ],
                }],
            },
        ]),
    };

    const PRESET_CHUNG_SHA = {
        version: '1.0',
        meta: {
            illustrator: 'Illustrator: pzmy258',
            date: '2026/11/22',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['中沙綫', 'Chung Sha Line'],
        theme: ['custom', 'csl', '#378abc', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'title',
        showTopLeftLineName: false,
        platform: { num: '1', arrow: 'left', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'r',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '富樂', en: 'Fortuna' },
            { zh: '棠礦', en: 'Tong Kwong' },
            { zh: '鶴仙', en: 'Hok Sin' },
            {
                zh: '西北環', en: 'Northwestern', nr: true,
                groups: [{
                    lines: [
                        line('sml', '城門綫', 'Shing Mun Line', '#7d4088'),
                        line('wcl', '橫中綫', 'Wang Chung Line', '#cfa424'),
                        line('cwl', '中西綫', 'Centwest Line', '#a8cff0'),
                    ],
                }],
            },
            { zh: '華神', en: 'Wah San' },
            { zh: '萬森', en: 'Mansion', groups: [{ lines: [line('nel', '東北綫', 'Northeast Line', '#036900')] }] },
            { zh: '槐葉', en: 'Wai Yip' },
            { zh: '鄭和', en: 'Tseng Wo' },
            {
                zh: '都港', en: 'To Kong',
                groups: [{
                    lines: [
                        line('swl', '星湖綫', 'Shing Wu Line', '#8ec007'),
                        line('tos', '都城綫', 'To Shing Line', '#ee9b33'),
                        line('aex', '天際快綫', 'AeroExpress', '#335e6e'),
                    ],
                }],
            },
            { zh: '科技樹', en: 'Cybertree' },
            { zh: '摩根', en: 'Mogen' },
            { zh: '書局中心', en: 'Bookshop Centre', groups: [{ lines: [line('hkt', '高速啟都綫', 'HSR Kai To Line', '#9681a9')] }] },
            { zh: '真光', en: 'True Light' },
            { zh: '離秋', en: 'Lei Chau', groups: [{ lines: [line('lpl', '都環綫', 'Loop Line', '#1e5cc1')] }] },
            { zh: '街市', en: 'Central Market' },
            { zh: '會展', en: 'Exhibition Centre', groups: [{ lines: [line('swl', '星湖綫', 'Shing Wu Line', '#8ec007')] }] },
            {
                zh: '金沙', en: 'Goldenshore', nr: true, paid_area: true,
                groups: [
                    {
                        lines: [
                            line('swl', '星湖綫', 'Shing Wu Line', '#8ec007'),
                            line('nsl', '南北綫', 'North South Line', '#cc272e'),
                            line('gsl', '金沙綫', 'Goldenshore Line', '#842c54'),
                        ],
                    },
                    {
                        name: ['都城', 'To Shing'],
                        lines: [
                            line('tos', '都城綫', 'To Shing Line', '#ee9b33'),
                            line('aex', '天際快綫', 'AeroExpress', '#335e6e'),
                        ],
                    },
                ],
            },
            { zh: '金東', en: 'East Goldenshore', groups: [{ lines: [line('swl', '星湖綫', 'Shing Wu Line', '#8ec007')] }] },
            {
                zh: '金沙島', en: 'Gilded Island',
                groups: [{
                    lines: [
                        line('crl', '中鐵綫', 'Central Rail Line', '#9b3b25'),
                        line('swl', '星湖綫', 'Shing Wu Line', '#8ec007'),
                    ],
                }],
            },
            { zh: '模範', en: 'Model Housing', groups: [{ lines: [line('wcl', '橫中綫', 'Wang Chung Line', '#cfa424')] }] },
            { zh: '景和', en: 'Keng Wo', groups: [{ lines: [line('tns', '天沙綫', 'Tin Sha Line', '#66c7b4')] }] },
            { zh: '碧生石', en: 'Pik Sang Shek', groups: [{ lines: [line('lpl', '都環綫', 'Loop Line', '#1e5cc1')] }] },
            { zh: '新維加斯', en: 'New Vegas' },
            { zh: '天楓', en: 'Maple' },
            {
                zh: '大安南', en: 'Tai On South', nr: true,
                groups: [{
                    lines: [
                        line('hcy', '高速洲榕綫', 'HSR Chau Yung Line', '#6a8ea6'),
                        line('hmt', '高速文塘綫', 'HSR Man Tong Line', '#b4aba6'),
                        line('hhs', '高速虹沙綫', 'HSR Hung Sha Line', '#b07d8e'),
                    ],
                }],
            },
            { zh: '東南通', en: 'Southeast Express', groups: [{ lines: [line('hcy', '高速洲榕綫', 'HSR Chau Yung Line', '#6a8ea6')] }] },
            { zh: '大安高專', en: 'Tai On THEi' },
            { zh: '南北湖', en: 'Nam Pak Wu' },
            { zh: '大安森林', en: 'Tai On Forest' },
            { zh: '新城', en: 'San Shing', groups: [{ lines: [line('hhs', '高速虹沙綫', 'HSR Hung Sha Line', '#b07d8e')] }] },
            {
                zh: '萬峯東', en: 'Man Fung East', paid_area: false,
                groups: [
                    { lines: [] },
                    {
                        name: ['萬峯', 'Man Fung'],
                        nameAbove: true,
                        lines: [
                            line('tsl', '通城綫', 'Tung Shing Line', '#8549ad'),
                            line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916'),
                        ],
                    },
                ],
            },
            { zh: '御靈', en: 'Yu Ling' },
            {
                zh: '圓坑', en: 'Yuen Hang', nr: true,
                groups: [{
                    lines: [
                        line('tsl', '通城綫', 'Tung Shing Line', '#8549ad'),
                        line('swl', '星湖綫', 'Shing Wu Line', '#8ec007'),
                        line('ewl', '東西綫', 'East West Line', '#53bb30'),
                        line('cwl', '中西綫', 'Centwest Line', '#a8cff0'),
                    ],
                }],
            },
        ]),
    };

    const PRESET_TUNG_SHING = {
        version: '1.0',
        meta: {
            illustrator: 'Illustrator: pzmy258',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['通城綫', 'Tung Shing Line'],
        theme: ['custom', 'tsl', '#6b3a8b', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'title',
        showTopLeftLineName: false,
        platform: { num: '1', arrow: 'left', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'l',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '湖店', en: 'Wo Tin' },
            { zh: '美麗島', en: 'Formosa' },
            {
                zh: '圓坑', en: 'Yuen Hang', nr: true,
                groups: [{
                    lines: [
                        line('csl', '中沙綫', 'Chung Sha Line', '#378abc'),
                        line('swl', '星湖綫', 'Shing Wu Line', '#8ec007'),
                        line('ewl', '東西綫', 'East West Line', '#53bb30'),
                        line('cwl', '中西綫', 'Centwest Line', '#a8cff0'),
                    ],
                }],
            },
            { zh: '萬旭', en: 'Man Yuk' },
            { zh: '萬峯', en: 'Man Fung', groups: [{ lines: [line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916')] }] },
            {
                zh: '萬峯下', en: 'Lower Man Fung',
                groups: [{
                    lines: [
                        line('shl', '星空綫', 'Shing Hung Line', '#f2a7c3'),
                        line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916'),
                    ],
                }],
            },
            { zh: '寶華', en: 'Po Wah', groups: [{ lines: [line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916')] }] },
            {
                zh: '通城', en: 'Tung Shing', paid_area: false,
                groups: [
                    { lines: [line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916')] },
                    {
                        name: ['都城東', 'To Shing East'],
                        lines: [line('cr', '城際鐵路', 'Intercity Rail', '#123254', 'nr')],
                    },
                ],
            },
            { zh: '樺村', en: 'Wah Chuen', groups: [{ lines: [line('mfl', '萬峯輕鐵', 'Man Fung Light Rail', '#f28916')] }] },
        ]),
    };

    const PRESET_EAST_RAIL = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['東鐵綫', 'East Rail Line'],
        theme: ['hongkong', 'eal', '#5aa1df', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#f1f1f1',
        zhFont: 'mtrsung',
        headerMode: 'platform',
        showTopLeftLineName: true,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 24, archCount: 3, strictArchNoCapsule: true },
        direction: 'r',
        current_stn_idx: 'fotan',
        stn_list: {
            linestart: { parents: [], children: ['adm'], branch: { right: ['nonthrough', ''] } },
            adm: {
                localisedName: { zh: '金鐘', en: 'Admiralty' },
                parents: ['linestart'], children: ['exh'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a'), line('isl', '港島綫', 'Island Line', '#007dc5'), line('sil', '南港島綫', 'South Island Line', '#cbcd00')] }] },
            },
            exh: {
                localisedName: { zh: '會展', en: 'Exhibition Centre' },
                parents: ['adm'], children: ['hunghom'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            hunghom: {
                localisedName: { zh: '紅磡', en: 'Hung Hom' },
                parents: ['exh'], children: ['mongkok_e'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            },
            mongkok_e: {
                localisedName: { zh: '旺角東', en: 'Mong Kok East' },
                parents: ['hunghom'], children: ['kowloontong'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            kowloontong: {
                localisedName: { zh: '九龍塘', en: 'Kowloon Tong' },
                parents: ['mongkok_e'], children: ['taiwai'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
            },
            taiwai: {
                localisedName: { zh: '大圍', en: 'Tai Wai' },
                parents: ['kowloontong'], children: ['shatin'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            },
            shatin: {
                localisedName: { zh: '沙田', en: 'Sha Tin' },
                parents: ['taiwai'], children: ['fotan', 'racecourse'],
                branch: { right: ['through', 'racecourse'] },
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            fotan: {
                localisedName: { zh: '火炭', en: 'Fo Tan' },
                parents: ['shatin'], children: ['university'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            racecourse: {
                localisedName: { zh: '馬場', en: 'Racecourse' },
                localisedSecondaryName: { zh: '（只限賽馬日）', en: '(Racing Day Only)' },
                parents: ['shatin'], children: ['university'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            university: {
                localisedName: { zh: '大學', en: 'University' },
                parents: ['fotan', 'racecourse'], children: ['taipomarket'],
                branch: { left: ['through', 'racecourse'] },
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            taipomarket: {
                localisedName: { zh: '大埔墟', en: 'Tai Po Market' },
                parents: ['university'], children: ['taiwo'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            taiwo: {
                localisedName: { zh: '太和', en: 'Tai Wo' },
                parents: ['taipomarket'], children: ['fanling'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            fanling: {
                localisedName: { zh: '粉嶺', en: 'Fanling' },
                parents: ['taiwo'], children: ['sheungshui'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            sheungshui: {
                localisedName: { zh: '上水', en: 'Sheung Shui' },
                parents: ['fanling'], children: ['lowu', 'kwutung'],
                branch: { right: ['through', 'kwutung'] },
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            lowu: {
                localisedName: { zh: '羅湖', en: 'Lo Wu' },
                parents: ['sheungshui'], children: ['lineend'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            kwutung: {
                localisedName: { zh: '古洞', en: 'Kwu Tung' },
                parents: ['sheungshui'], children: ['lokmachau'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('nol', '北環綫', 'Northern Link', '#a3238f')] }] },
            },
            lokmachau: {
                localisedName: { zh: '落馬洲', en: 'Lok Ma Chau' },
                parents: ['kwutung'], children: ['lineend'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            lineend: {
                parents: ['lowu', 'lokmachau'], children: [],
                branch: { left: ['through', 'lokmachau'] },
            },
        },
    };

    const TML_TAIL_STATIONS = [
        { zh: '荃灣西', en: 'Tsuen Wan West' },
        { zh: '美孚', en: 'Mei Foo', groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }] },
        {
            zh: '南昌', en: 'Nam Cheong',
            groups: [{
                lines: [
                    line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e'),
                ],
            }],
        },
        {
            zh: '柯士甸', en: 'Austin', paid_area: false,
            groups: [
                { lines: [] },
                { name: ['香港西九龍', 'Hong Kong West Kowloon'], lines: [line('hsr', '高速鐵路', 'High Speed Rail', '#9d968d', 'hsr')] },
            ],
        },
        {
            zh: '尖東', en: 'East Tsim Sha Tsui', paid_area: false,
            groups: [{ lines: [] }, { name: ['尖沙咀', 'Tsim Sha Tsui'], lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }],
        },
        {
            zh: '紅磡', en: 'Hung Hom',
            groups: [{ lines: [line('eal', '東鐵綫', 'East Rail Line', '#5aa1df')] }],
        },
        { zh: '何文田', en: 'Ho Man Tin', groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
        { zh: '土瓜灣', en: 'To Kwa Wan' },
        { zh: '宋皇臺', en: 'Sung Wong Toi' },
        { zh: '啟德', en: 'Kai Tak' },
        { zh: '鑽石山', en: 'Diamond Hill', groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
        { zh: '顯徑', en: 'Hin Keng' },
        { zh: '大圍', en: 'Tai Wai', groups: [{ lines: [line('eal', '東鐵綫', 'East Rail Line', '#5aa1df')] }] },
        { zh: '車公廟', en: 'Che Kung Temple' },
        { zh: '沙田圍', en: 'Sha Tin Wai' },
        { zh: '第一城', en: 'City One' },
        { zh: '石門', en: 'Shek Mun' },
        { zh: '大水坑', en: 'Tai Shui Hang' },
        { zh: '恒安', en: 'Heng On' },
        { zh: '馬鞍山', en: 'Ma On Shan' },
        { zh: '烏溪沙', en: 'Wu Kai Sha' },
    ];

    const PRESET_MTR_DEMO = {
        version: '1.0',
        meta: {
            illustrator: 'Vertical RMG Studio',
            date: '2026/11/30',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['屯馬綫', 'Tuen Ma Line'],
        theme: ['hongkong', 'tml', '#923011', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'platform',
        showTopLeftLineName: true,
        platform: { nums: ['2'], arrowSide: 'right', arrowType: 'angle', arrowAngle: 0, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'r',
        current_stn_idx: 'stn_09',
        stn_list: buildLinearStnList([
            { zh: '屯門', en: 'Tuen Mun', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '兆康', en: 'Siu Hong', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '天水圍', en: 'Tin Shui Wai', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '朗屏', en: 'Long Ping' },
            { zh: '元朗', en: 'Yuen Long', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '錦上路', en: 'Kam Sheung Road' },
            ...TML_TAIL_STATIONS,
        ]),
    };

    const PRESET_TML_2036 = {
        version: '1.0',
        meta: {
            illustrator: 'Vertical RMG Studio',
            date: '2026/11/30',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['屯馬綫', 'Tuen Ma Line'],
        theme: ['hongkong', 'tml', '#923011', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'platform',
        showTopLeftLineName: true,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'l',
        current_stn_idx: 'stn_12',
        stn_list: buildLinearStnList([
            { zh: '屯門南', en: 'Tuen Mun South', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '海皇路', en: 'Hoi Wong Road', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '屯門', en: 'Tuen Mun', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '兆康', en: 'Siu Hong', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '洪水橋', en: 'Hung Shui Kiu' },
            { zh: '天水圍', en: 'Tin Shui Wai', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '朗屏', en: 'Long Ping' },
            { zh: '元朗', en: 'Yuen Long', groups: [{ lines: [line('lrt', '輕鐵', 'Light Rail', '#d3a809')] }] },
            { zh: '錦上路', en: 'Kam Sheung Road', groups: [{ lines: [line('nol', '北環綫', 'Northern Link', '#a3238f')] }] },
            ...TML_TAIL_STATIONS,
        ]),
    };

    const PRESET_WEST_RAIL_2021 = makeCroppedTmlPreset({
        lineName: ['西鐵綫', 'West Rail Line'],
        theme: ['hongkong', 'wrl', '#a3238f', '#ffffff'],
        startZh: '屯門',
        endZh: '紅磡',
    });

    const PRESET_KCR_WEST_RAIL_2003 = makeCroppedTmlPreset({
        lineName: ['九廣西鐵', 'KCR West Rail'],
        theme: ['hongkong', 'kwr', '#a3238f', '#ffffff'],
        startZh: '屯門',
        endZh: '南昌',
        styleSystem: 'kcrc',
        mutateStnList: stnList => {
            Object.values(stnList).forEach(st => {
                if (!st?.localisedName) return;
                if (st.localisedName.zh === '美孚') {
                    st.transfer = {
                        tick_direc: 'r',
                        paid_area: true,
                        groups: [{ lines: [line('mtr_twl', '轉乘地鐵荃灣線', 'MTR Tsuen Wan Line', '#a2aaad')] }],
                    };
                } else if (st.localisedName.zh === '南昌') {
                    st.transfer = {
                        tick_direc: 'r',
                        paid_area: true,
                        groups: [{ lines: [line('mtr_tcl', '轉乘地鐵東涌線', 'MTR Tung Chung Line', '#a2aaad')] }],
                    };
                } else if (st.transfer?.groups?.[0]?.lines) {
                    st.transfer.groups[0].lines = st.transfer.groups[0].lines.map(ln =>
                        ln.name?.[0] === '輕鐵' ? { ...ln, facility: 'lightrail' } : ln
                    );
                }
            });
        },
    });

    const PRESET_TML_PHASE1_2020 = makeCroppedTmlPreset({
        lineName: ['屯馬綫一期', 'Tuen Ma Line Phase 1'],
        theme: ['hongkong', 'tml', '#923011', '#ffffff'],
        startZh: '啟德',
        endZh: '烏溪沙',
        reverse: true,
    });

    const PRESET_MOS_2019 = makeCroppedTmlPreset({
        lineName: ['馬鞍山綫', 'Ma On Shan Line'],
        theme: ['hongkong', 'mol', '#923011', '#ffffff'],
        startZh: '大圍',
        endZh: '烏溪沙',
        reverse: true,
    });

    function makeTklPreset(direction, platformCfg, currentId, transfersById, paidAreaById = {}, extended2046 = false) {
        const tr = id => {
            const spec = transfersById[id];
            const groups =
                Array.isArray(spec) && spec.length > 0 && spec[0] && 'lines' in spec[0]
                    ? spec
                    : [{ lines: spec || [] }];
            return {
                tick_direc: 'r',
                paid_area: paidAreaById[id] !== undefined ? paidAreaById[id] : true,
                groups,
            };
        };
        const westExtension = extended2046
            ? {
                  tamar: {
                      localisedName: { zh: '添馬', en: 'Tamar' },
                      parents: ['linestart'], children: ['exhibition'],
                      special: { intercityTerminal: false },
                      transfer: tr('tamar'),
                  },
                  exhibition: {
                      localisedName: { zh: '會展', en: 'Exhibition Centre' },
                      parents: ['tamar'], children: ['cwbnorth'],
                      special: { intercityTerminal: false },
                      transfer: tr('exhibition'),
                  },
                  cwbnorth: {
                      localisedName: { zh: '銅鑼灣北', en: 'Causeway Bay North' },
                      parents: ['exhibition'], children: ['northpoint'],
                      special: { intercityTerminal: false },
                      transfer: tr('cwbnorth'),
                  },
              }
            : {};
        const eastExtension = extended2046
            ? {
                  fattongo: {
                      localisedName: { zh: '佛堂澳', en: 'Fat Tong O' },
                      parents: ['lohaspark'], children: ['lineend'],
                      special: { intercityTerminal: false },
                      transfer: tr('fattongo'),
                  },
              }
            : {};
        return {
            version: '1.0',
            meta: {
                illustrator: '',
                date: '',
                legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
                showLegend: false,
            },
            line_name: ['將軍澳綫', 'Tseung Kwan O Line'],
            theme: ['hongkong', 'tkl', '#7d499d', '#ffffff'],
            headerColor: '#123254',
            bgColor: '#f1f1f1',
            zhFont: 'mtrsung',
            headerMode: 'platform',
            showTopLeftLineName: true,
            platform: platformCfg,
            canvas: { width: 1543, height: 3375, count: 1 },
            layout: { mode: 'straight', uThreshold: 24, archCount: 3, strictArchNoCapsule: true },
            direction,
            current_stn_idx: currentId,
            stn_list: {
                linestart: { parents: [], children: [extended2046 ? 'tamar' : 'northpoint'], branch: { right: ['nonthrough', ''] } },
                ...westExtension,
                northpoint: {
                    localisedName: { zh: '北角', en: 'North Point' },
                    parents: [extended2046 ? 'cwbnorth' : 'linestart'], children: ['quarrybay'],
                    special: { intercityTerminal: false },
                    transfer: tr('northpoint'),
                },
                quarrybay: {
                    localisedName: { zh: '鰂魚涌', en: 'Quarry Bay' },
                    parents: ['northpoint'], children: ['yautong'],
                    special: { intercityTerminal: false },
                    transfer: tr('quarrybay'),
                },
                yautong: {
                    localisedName: { zh: '油塘', en: 'Yau Tong' },
                    parents: ['quarrybay'], children: ['tiukengleng'],
                    special: { intercityTerminal: false },
                    transfer: tr('yautong'),
                },
                tiukengleng: {
                    localisedName: { zh: '調景嶺', en: 'Tiu Keng Leng' },
                    parents: ['yautong'], children: ['tseungkwano'],
                    special: { intercityTerminal: false },
                    transfer: tr('tiukengleng'),
                },
                tseungkwano: {
                    localisedName: { zh: '將軍澳', en: 'Tseung Kwan O' },
                    parents: ['tiukengleng'], children: ['hanghau', 'lohaspark'],
                    branch: { right: ['through', 'lohaspark'] },
                    special: { intercityTerminal: false },
                    transfer: tr('tseungkwano'),
                },
                hanghau: {
                    localisedName: { zh: '坑口', en: 'Hang Hau' },
                    parents: ['tseungkwano'], children: ['polam'],
                    special: { intercityTerminal: false },
                    transfer: tr('hanghau'),
                },
                polam: {
                    localisedName: { zh: '寶琳', en: 'Po Lam' },
                    parents: ['hanghau'], children: ['lineend'],
                    special: { intercityTerminal: false },
                    transfer: tr('polam'),
                },
                lohaspark: {
                    localisedName: { zh: '康城', en: 'LOHAS Park' },
                    parents: ['tseungkwano'], children: [extended2046 ? 'fattongo' : 'lineend'],
                    special: { intercityTerminal: false },
                    transfer: tr('lohaspark'),
                },
                ...eastExtension,
                lineend: {
                    parents: ['polam', extended2046 ? 'fattongo' : 'lohaspark'], children: [],
                    branch: { left: ['through', extended2046 ? 'fattongo' : 'lohaspark'] },
                },
            },
        };
    }

    const PRESET_TKL_POLAM = makeTklPreset(
        'r',
        { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        '',
        {
            yautong: [line('ktl', '觀塘綫往黃埔', 'Kwun Tong Line towards Whampoa', '#00af41')],
        }
    );

    const PRESET_TKL_NORTHPOINT = makeTklPreset(
        'l',
        { nums: ['2'], arrowSide: 'right', arrowType: 'angle', arrowAngle: 0, destScope: 'direction', customDest: '' },
        '',
        {
            northpoint: [line('isl', '港島綫往堅尼地城', 'Island Line towards Kennedy Town', '#007dc5')],
            quarrybay: [line('isl', '港島綫往柴灣', 'Island Line towards Chai Wan', '#007dc5')],
            tiukengleng: [line('ktl', '觀塘綫往黃埔', 'Kwun Tong Line towards Whampoa', '#00af41')],
        }
    );

    const TKL_2046_COMMON_TR = {
        tamar: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')],
        exhibition: [line('eal', '東鐵綫', 'East Rail Line', '#5aa1df')],
        northpoint: [line('isl', '港島綫往堅尼地城', 'Island Line towards Kennedy Town', '#007dc5')],
        quarrybay: [line('isl', '港島綫往柴灣', 'Island Line towards Chai Wan', '#007dc5')],
    };

    const PRESET_TKL_POLAM_2046 = makeTklPreset(
        'r',
        { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        '',
        {
            ...TKL_2046_COMMON_TR,
            yautong: [
                { lines: [line('ktl', '觀塘綫往黃埔', 'Kwun Tong Line towards Whampoa', '#00af41')] },
                { name: ['油塘東', 'Yau Tong East'], lines: [line('ekl', '東九龍綫', 'East Kowloon Line', '#009759')] },
            ],
        },
        { yautong: false },
        true
    );

    const PRESET_TKL_TAMAR_2046 = makeTklPreset(
        'l',
        { nums: ['2'], arrowSide: 'right', arrowType: 'angle', arrowAngle: 0, destScope: 'direction', customDest: '' },
        '',
        {
            ...TKL_2046_COMMON_TR,
            yautong: [
                { lines: [] },
                { name: ['油塘東', 'Yau Tong East'], lines: [line('ekl', '東九龍綫', 'East Kowloon Line', '#009759')] },
            ],
            tiukengleng: [line('ktl', '觀塘綫往黃埔', 'Kwun Tong Line towards Whampoa', '#00af41')],
        },
        { yautong: false },
        true
    );

    const PRESET_DISNEYLAND = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['迪士尼綫', 'Disneyland Resort Line'],
        theme: ['hongkong', 'drl', '#f173ac', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '迪士尼', en: 'Disneyland Resort', facility: 'disney' },
            {
                zh: '欣澳',
                en: 'Sunny Bay',
                groups: [{ lines: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')] }],
            },
        ]),
    };

    const TCL_SUNNY_TO_HK_STATIONS = [
        {
            zh: '欣澳',
            en: 'Sunny Bay',
            groups: [{ lines: [line('drl', '迪士尼綫', 'Disneyland Resort Line', '#f173ac', 'disney', false, true)] }],
        },
        {
            zh: '青衣',
            en: 'Tsing Yi',
            groups: [{ lines: [line('ael', '機場快綫', 'Airport Express', '#00888a')] }],
        },
        {
            zh: '荔景',
            en: 'Lai King',
            groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }],
        },
        {
            zh: '南昌',
            en: 'Nam Cheong',
            groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }],
        },
        { zh: '奧運', en: 'Olympic' },
        {
            zh: '九龍',
            en: 'Kowloon',
            paid_area: false,
            groups: [
                { lines: [line('ael', '機場快綫', 'Airport Express', '#00888a')] },
                {
                    name: ['香港西九龍', 'Hong Kong West Kowloon'],
                    lines: [line('hsr', '高速鐵路', 'High Speed Rail', '#9d968d', 'hsr')],
                },
            ],
        },
        {
            zh: '香港',
            en: 'Hong Kong',
            paid_area: true,
            groups: [
                { lines: [line('ael', '機場快綫', 'Airport Express', '#00888a')] },
                {
                    name: ['中環', 'Central'],
                    lines: [
                        line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a'),
                        line('isl', '港島綫', 'Island Line', '#007dc5'),
                    ],
                },
            ],
        },
    ];

    const TCL_TUNG_CHUNG_STN = {
        zh: '東涌',
        en: 'Tung Chung',
        groups: [{ lines: [line('np360', '昂坪360', 'Ngong Ping 360', '#5b7285', 'np360', true)] }],
    };

    const PRESET_TUNG_CHUNG = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['東涌綫', 'Tung Chung Line'],
        theme: ['hongkong', 'tcl', '#f7943e', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([TCL_TUNG_CHUNG_STN, ...TCL_SUNNY_TO_HK_STATIONS]),
    };

    const PRESET_TCL_2036 = {
        ...PRESET_TUNG_CHUNG,
        meta: { ...PRESET_TUNG_CHUNG.meta },
        platform: { ...PRESET_TUNG_CHUNG.platform, nums: [...PRESET_TUNG_CHUNG.platform.nums] },
        canvas: { ...PRESET_TUNG_CHUNG.canvas },
        layout: { ...PRESET_TUNG_CHUNG.layout },
        stn_list: buildLinearStnList([
            { zh: '東涌西', en: 'Tung Chung West' },
            TCL_TUNG_CHUNG_STN,
            { zh: '東涌東', en: 'Tung Chung East' },
            { zh: '小蠔灣', en: 'Oyster Bay' },
            ...TCL_SUNNY_TO_HK_STATIONS,
            { zh: '添馬', en: 'Tamar', groups: [{ lines: [line('tkl', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d')] }] },
        ]),
    };

    const PRESET_AIRPORT_EXPRESS = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['機場快綫', 'Airport Express'],
        theme: ['hongkong', 'ael', '#00888a', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            {
                id: 'stn_01',
                zh: '博覽館',
                en: 'AsiaWorld-Expo',
                promptToCity: true,
                toCityDirs: ['stn_05'],
            },
            {
                id: 'stn_02',
                zh: '機場',
                en: 'Airport',
                facility: 'airport',
                showInDest: true,
                promptToCity: true,
                toCityDirs: ['stn_05'],
            },
            {
                id: 'stn_03',
                zh: '青衣',
                en: 'Tsing Yi',
                promptToCity: true,
                toCityDirs: ['stn_05'],
                groups: [{ lines: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')] }],
            },
            {
                id: 'stn_04',
                zh: '九龍',
                en: 'Kowloon',
                paid_area: false,
                groups: [
                    { lines: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')] },
                    {
                        name: ['香港西九龍', 'Hong Kong West Kowloon'],
                        lines: [line('hsr', '高速鐵路', 'High Speed Rail', '#9d968d', 'hsr')],
                    },
                ],
            },
            {
                id: 'stn_05',
                zh: '香港',
                en: 'Hong Kong',
                paid_area: true,
                groups: [
                    { lines: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')] },
                    {
                        name: ['中環', 'Central'],
                        lines: [
                            line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a'),
                            line('isl', '港島綫', 'Island Line', '#007dc5'),
                        ],
                    },
                ],
            },
        ]),
    };

    const PRESET_TWL_2036 = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['荃灣綫', 'Tsuen Wan Line'],
        theme: ['hongkong', 'twl', '#e2231a', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '荃灣', en: 'Tsuen Wan' },
            { zh: '大窩口', en: 'Tai Wo Hau' },
            { zh: '葵興', en: 'Kwai Hing' },
            { zh: '葵芳', en: 'Kwai Fong' },
            { zh: '荔景', en: 'Lai King', groups: [{ lines: [line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e')] }] },
            { zh: '美孚', en: 'Mei Foo', groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            { zh: '荔枝角', en: 'Lai Chi Kok' },
            { zh: '長沙灣', en: 'Cheung Sha Wan' },
            { zh: '深水埗', en: 'Sham Shui Po' },
            { zh: '太子', en: 'Prince Edward', groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
            { zh: '旺角', en: 'Mong Kok', groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
            { zh: '油麻地', en: 'Yau Ma Tei', groups: [{ lines: [line('ktl', '觀塘綫', 'Kwun Tong Line', '#00af41')] }] },
            { zh: '佐敦', en: 'Jordan' },
            {
                zh: '尖沙咀', en: 'Tsim Sha Tsui', paid_area: false,
                groups: [{ lines: [] }, { name: ['尖東', 'East Tsim Sha Tsui'], nameAbove: true, lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }],
            },
            {
                zh: '金鐘', en: 'Admiralty',
                groups: [{
                    lines: [
                        line('isl', '港島綫', 'Island Line', '#007dc5'),
                        line('sil', '南港島綫', 'South Island Line', '#cbcd00'),
                        line('eal', '東鐵綫', 'East Rail Line', '#5aa1df'),
                    ],
                }],
            },
            {
                zh: '中環', en: 'Central', paid_area: true,
                groups: [
                    { lines: [line('isl', '港島綫', 'Island Line', '#007dc5')] },
                    {
                        name: ['香港', 'Hong Kong'],
                        lines: [
                            line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e'),
                            line('ael', '機場快綫', 'Airport Express', '#00888a'),
                        ],
                    },
                ],
            },
        ]),
    };

    const PRESET_KTL_2036 = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['觀塘綫', 'Kwun Tong Line'],
        theme: ['hongkong', 'ktl', '#00af41', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '調景嶺', en: 'Tiu Keng Leng', groups: [{ lines: [line('tkl', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d')] }] },
            {
                zh: '油塘', en: 'Yau Tong', paid_area: false,
                groups: [
                    { lines: [line('tkl', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d')] },
                    { name: ['油塘東', 'Yau Tong East'], lines: [line('ekl', '東九龍綫', 'East Kowloon Line', '#009759')] },
                ],
            },
            { zh: '藍田', en: 'Lam Tin' },
            { zh: '觀塘', en: 'Kwun Tong' },
            { zh: '牛頭角', en: 'Ngau Tau Kok' },
            { zh: '九龍灣', en: 'Kowloon Bay' },
            {
                zh: '彩虹', en: 'Choi Hung', paid_area: false,
                groups: [
                    { lines: [] },
                    { name: ['彩虹東', 'Choi Hung East'], lines: [line('ekl', '東九龍綫', 'East Kowloon Line', '#009759')] },
                ],
            },
            { zh: '鑽石山', en: 'Diamond Hill', groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            { zh: '黃大仙', en: 'Wong Tai Sin' },
            { zh: '樂富', en: 'Lok Fu' },
            { zh: '九龍塘', en: 'Kowloon Tong', groups: [{ lines: [line('eal', '東鐵綫', 'East Rail Line', '#5aa1df')] }] },
            { zh: '石硤尾', en: 'Shek Kip Mei' },
            { zh: '太子', en: 'Prince Edward', groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }] },
            { zh: '旺角', en: 'Mong Kok', groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }] },
            { zh: '油麻地', en: 'Yau Ma Tei', groups: [{ lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] }] },
            { zh: '何文田', en: 'Ho Man Tin', groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            { zh: '黃埔', en: 'Whampoa' },
        ]),
    };

    const PRESET_ISL_2036 = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['港島綫', 'Island Line'],
        theme: ['hongkong', 'isl', '#007dc5', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '柴灣', en: 'Chai Wan' },
            { zh: '杏花邨', en: 'Heng Fa Chuen' },
            { zh: '筲箕灣', en: 'Shau Kei Wan' },
            { zh: '西灣河', en: 'Sai Wan Ho' },
            { zh: '太古', en: 'Tai Koo' },
            { zh: '鰂魚涌', en: 'Quarry Bay', groups: [{ lines: [line('tkl', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d')] }] },
            { zh: '北角', en: 'North Point', groups: [{ lines: [line('tkl', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d')] }] },
            { zh: '炮台山', en: 'Fortress Hill' },
            { zh: '天后', en: 'Tin Hau' },
            { zh: '銅鑼灣', en: 'Causeway Bay' },
            { zh: '灣仔', en: 'Wan Chai' },
            {
                zh: '金鐘', en: 'Admiralty',
                groups: [{
                    lines: [
                        line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a'),
                        line('sil', '南港島綫', 'South Island Line', '#cbcd00'),
                        line('eal', '東鐵綫', 'East Rail Line', '#5aa1df'),
                    ],
                }],
            },
            {
                zh: '中環', en: 'Central', paid_area: true,
                groups: [
                    { lines: [line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a')] },
                    {
                        name: ['香港', 'Hong Kong'],
                        lines: [
                            line('tcl', '東涌綫', 'Tung Chung Line', '#f7943e'),
                            line('ael', '機場快綫', 'Airport Express', '#00888a'),
                        ],
                    },
                ],
            },
            { zh: '上環', en: 'Sheung Wan' },
            { zh: '西營盤', en: 'Sai Ying Pun' },
            { zh: '香港大學', en: 'HKU', groups: [{ lines: [line('silw', '南港島綫（西段）', 'South Island Line (West)', '#9181c2')] }] },
            { zh: '堅尼地城', en: 'Kennedy Town' },
        ]),
    };

    const PRESET_SIL_2036 = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['南港島綫', 'South Island Line'],
        theme: ['hongkong', 'sil', '#cbcd00', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '海怡半島', en: 'South Horizons' },
            { zh: '利東', en: 'Lei Tung' },
            { zh: '黃竹坑', en: 'Wong Chuk Hang', groups: [{ lines: [line('silw', '南港島綫（西段）', 'South Island Line (West)', '#9181c2')] }] },
            { zh: '海洋公園', en: 'Ocean Park' },
            {
                zh: '金鐘', en: 'Admiralty',
                groups: [{
                    lines: [
                        line('twl', '荃灣綫', 'Tsuen Wan Line', '#e2231a'),
                        line('isl', '港島綫', 'Island Line', '#007dc5'),
                        line('eal', '東鐵綫', 'East Rail Line', '#5aa1df'),
                    ],
                }],
            },
        ]),
    };

    const PRESET_SILW = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['南港島綫（西段）', 'South Island Line (West)'],
        theme: ['hongkong', 'silw', '#9181c2', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'none',
        current_stn_idx: '',
        stn_list: buildLinearStnList([
            { zh: '黃竹坑', en: 'Wong Chuk Hang', groups: [{ lines: [line('sil', '南港島綫', 'South Island Line', '#cbcd00')] }] },
            { zh: '香港仔', en: 'Aberdeen' },
            { zh: '田灣', en: 'Tin Wan' },
            { zh: '華貴', en: 'Wah Kwai' },
            { zh: '華富', en: 'Wah Fu' },
            { zh: '數碼港', en: 'Cyberport' },
            { zh: '瑪麗醫院', en: 'Queen Mary Hospital' },
            { zh: '香港大學', en: 'HKU', groups: [{ lines: [line('isl', '港島綫', 'Island Line', '#007dc5')] }] },
        ]),
    };

    const PRESET_NOL_2046 = {
        version: '1.0',
        meta: {
            illustrator: '',
            date: '',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: false,
        },
        line_name: ['北環綫', 'Northern Link'],
        theme: ['hongkong', 'nol', '#a3238f', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'mtr',
        showTopLeftLineName: false,
        platform: { nums: ['1'], arrowSide: 'left', arrowType: 'angle', arrowAngle: 180, destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
        direction: 'r',
        current_stn_idx: '',
        stn_list: {
            linestart: { parents: [], children: ['kamsheung'], branch: { right: ['nonthrough', ''] } },
            kamsheung: {
                localisedName: { zh: '錦上路', en: 'Kam Sheung Road' },
                parents: ['linestart'], children: ['autau'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('tml', '屯馬綫', 'Tuen Ma Line', '#923011')] }] },
            },
            autau: {
                localisedName: { zh: '凹頭', en: 'Au Tau' },
                parents: ['kamsheung'], children: ['ngautammei'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            ngautammei: {
                localisedName: { zh: '牛潭尾', en: 'Ngau Tam Mei' },
                parents: ['autau'], children: ['santin'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            santin: {
                localisedName: { zh: '新田', en: 'San Tin' },
                parents: ['ngautammei'], children: ['kwutung', 'chautau'],
                branch: { right: ['through', 'chautau'] },
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            kwutung: {
                localisedName: { zh: '古洞', en: 'Kwu Tung' },
                parents: ['santin'], children: ['lineend'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [line('eal', '東鐵綫', 'East Rail Line', '#5aa1df')] }] },
            },
            chautau: {
                localisedName: { zh: '洲頭', en: 'Chau Tau' },
                parents: ['santin'], children: ['theloop'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            theloop: {
                localisedName: { zh: '河套', en: 'The Loop' },
                parents: ['chautau'], children: ['huanggang'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            huanggang: {
                localisedName: { zh: '皇崗口岸', en: 'Huanggang Port' },
                parents: ['theloop'], children: ['lineend'],
                special: { intercityTerminal: false },
                transfer: { tick_direc: 'r', paid_area: true, groups: [{ lines: [] }] },
            },
            lineend: {
                parents: ['kwutung', 'huanggang'], children: [],
                branch: { left: ['through', 'huanggang'] },
            },
        },
    };

    const PRESET_CENTRAL_RAIL = {
        version: '1.0',
        meta: {
            illustrator: 'Vertical RMG Studio',
            date: '2026/12/01',
            legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
            showLegend: true,
        },
        line_name: ['中鐵綫', 'Central Rail Line'],
        theme: ['custom', 'crl', '#9a3b26', '#ffffff'],
        headerColor: '#123254',
        bgColor: '#ffffff',
        zhFont: 'dfplisong',
        headerMode: 'platform',
        showTopLeftLineName: true,
        platform: { nums: ['2'], arrowSide: 'right', arrowType: 'angle', arrowAngle: 0, customArrowKey: '', destScope: 'direction', customDest: '' },
        canvas: { width: 1543, height: 3375, count: 1 },
        layout: { mode: 'auto', uThreshold: 18, archCount: 3, strictArchNoCapsule: true, iconSideMode: 'between', upwardActive: false, currentPillRadius: '0' },
        direction: 'r',
        current_stn_idx: 'stn_01',
        stn_list: buildLinearStnList([
            { zh: '方漠關', en: 'Fong Mok Kwan' },
            { zh: '沿海村', en: 'Yuen Hoi Village' },
            { zh: '三和', en: 'Sam Wo' },
            { zh: '北環', en: 'Northern' },
            { zh: '豐田', en: 'Toyota', groups: [{ lines: [line('sml', '城門綫', 'Shing Mun Line', '#6b4c7c')] }] },
            { zh: '全北', en: 'Chuen Pak', groups: [{ lines: [line('sml', '城門綫', 'Shing Mun Line', '#6b4c7c')] }] },
            { zh: '興中', en: 'Hing Chung', groups: [{ lines: [line('cwl', '中西綫', 'Centwest Line', '#a9cfef')] }] },
            { zh: '月灣', en: 'Yuet Wan' },
            { zh: '國際', en: 'Metropolis', groups: [{ lines: [line('nel', '東北綫', 'Northeast Line', '#006400')] }] },
            { zh: '玉門關', en: 'Yuk Mun Kwan' },
            { zh: '萬宜', en: 'Man Yi', groups: [{ lines: [line('hktl', '高速啟都綫', 'HSR Kai To Line', '#ac9dcc', 'hsr'), line('gol', '金沙綫', 'Goldenshore Line', '#8c2b57'), line('wcl', '橫中綫', 'Wang Chung Line', '#cba036')] }] },
            { zh: '怡和', en: 'Yee Wo' },
            { zh: '有線', en: 'iCable' },
            { zh: '海新', en: 'Newphoria' },
            { zh: '安和', en: 'Harmony', groups: [{ lines: [line('wcl', '橫中綫', 'Wang Chung Line', '#cba036'), line('swl', '星湖綫', 'Shing Wu Line', '#b5bd00'), line('tll', '都環綫', 'Loop Line', '#2b5ebe')] }] },
            { zh: '小樹林', en: 'Siu Shue Lam', groups: [{ lines: [line('swl', '星湖綫', 'Shing Wu Line', '#b5bd00')] }] },
            { zh: '大會堂', en: 'Capital Hall', groups: [{ lines: [line('aex', '天際快綫', 'AeroExpress', '#355f65'), line('tol', '都城綫', 'To Shing Line', '#f09937')] }, { name: ['皇后道', "Queen's Road"], lines: [line('gol', '金沙綫', 'Goldenshore Line', '#8c2b57'), line('nsl', '南北綫', 'North South Line', '#be2d28')] }] },
            { zh: '拔萃', en: 'Diocesan' },
            { zh: '皇后道西', en: "Queen's Road West", groups: [{ lines: [line('tll', '都環綫', 'Loop Line', '#2b5ebe')] }] },
            { zh: '鹽埔', en: 'Yim Po' },
            { zh: '龍港西', en: 'Long Kong West' },
            { zh: '文山酒莊', en: 'Man Shan Winery' },
            { zh: '長生', en: 'Cheung Sang', groups: [{ lines: [line('frl', '奇妙綫', 'Fairyland Resort Line', '#ca82ab')] }] },
            { zh: '南北廣場', en: 'NS Plaza', groups: [{ lines: [line('til', '天沙綫', 'Tin Sha Line', '#70c1b3')] }] },
            { zh: '橫圍', en: 'Wang Wai', groups: [{ lines: [line('til', '天沙綫', 'Tin Sha Line', '#70c1b3')] }] },
            { zh: '爛泥湘', en: 'Lan Nai Seung', groups: [{ lines: [line('nsl', '南北綫', 'North South Line', '#be2d28'), line('tll', '都環綫', 'Loop Line', '#2b5ebe')] }] },
            { zh: '文和', en: 'Man Wo', groups: [{ lines: [line('til', '天沙綫', 'Tin Sha Line', '#70c1b3')] }] },
            { zh: '恆盛', en: 'Heng Shing', groups: [{ lines: [line('gol', '金沙綫', 'Goldenshore Line', '#8c2b57')] }] },
            { zh: '花園', en: 'Garden', groups: [{ lines: [line('wcl', '橫中綫', 'Wang Chung Line', '#cba036')] }] },
            { zh: '印刷行', en: 'Central Printing' },
            { zh: '金沙島', en: 'Gilded Island', groups: [{ lines: [line('swl', '星湖綫', 'Shing Wu Line', '#b5bd00'), line('csl', '中沙綫', 'Chung Sha Line', '#3c89bd')] }] },
            { zh: '銀沙', en: 'Silvershore', groups: [{ lines: [line('tol', '都城綫', 'To Shing Line', '#f09937'), line('msl', '文沙綫', 'Man Sha Line', '#a37b4b')] }] },
            { zh: '板橋門', en: 'Pan Kiu Mun', groups: [{ lines: [line('ewl', '東西綫', 'East West Line', '#56af43'), line('msl', '文沙綫', 'Man Sha Line', '#a37b4b')] }] },
            { zh: '東門', en: 'East Door' },
            { zh: '老蘭', en: 'Stout Club', groups: [{ lines: [line('wcl', '橫中綫', 'Wang Chung Line', '#cba036')] }] },
            { zh: '白樺', en: 'Pak Wah' },
            { zh: '銀翼', en: 'Silverwing' },
            { zh: '藍灣', en: 'Island Resort', groups: [{ lines: [line('sml', '城門綫', 'Shing Mun Line', '#6b4c7c')] }] },
            { zh: '科園', en: 'Techno Park', groups: [{ lines: [line('nel', '東北綫', 'Northeast Line', '#006400')] }] },
            { zh: '潮清', en: 'Chiu Tsing' },
            { zh: '粗坑', en: 'Cho Hang' },
            { zh: '石宜', en: 'Shek Yi', groups: [{ lines: [line('cwl', '中西綫', 'Centwest Line', '#a9cfef')] }] },
            { zh: '破墨關', en: 'Po Mak Kwan', groups: [{ lines: [line('tll', '都環綫', 'Loop Line', '#2b5ebe')] }] },
            { zh: '灣月', en: 'Wan Yuet' },
            { zh: '坑子口', en: 'Hang Tsz Hau' },
            { zh: '大門', en: 'Tai Mun' },
            { zh: '雞公嶺', en: 'Kai Kung Leng' },
            { zh: '雪山下', en: 'Lower Tai Suet Shan' },
            { zh: '大雪山', en: 'Tai Suet Shan', groups: [{ lines: [line('nel', '東北綫', 'Northeast Line', '#006400')] }] },
            { zh: '髻尾', en: 'Kai Mei' },
            { zh: '天涯', en: 'Summit' },
            { zh: '舊橋', en: 'Old Bridge' },
            { zh: '東北機場', en: 'Northeast Airport', facility: 'airport' },
            { zh: '桃花源', en: 'To Fa Yuen' },
            { zh: '北關', en: 'Pak Kwan' },
            { zh: '北關口岸', en: 'Pak Kwan Checkpoint' },
        ]),
    };

    // 100 authentic 2-character Book of Songs (《詩經》) Guofeng & chapter titles with Cantonese romanization
    const SHIJING_TITLES = [
        ['周南', 'Chau Nam'], ['召南', 'Shiu Nam'], ['邶風', 'Pui Fung'], ['鄘風', 'Yung Fung'], ['衛風', 'Wai Fung'],
        ['王風', 'Wong Fung'], ['鄭風', 'Cheng Fung'], ['齊風', 'Chai Fung'], ['魏風', 'Ngai Fung'], ['唐風', 'Tong Fung'],
        ['秦風', 'Chun Fung'], ['陳風', 'Chan Fung'], ['檜風', 'Kui Fung'], ['曹風', 'Cho Fung'], ['豳風', 'Pan Fung'],
        ['關雎', 'Kwan Chui'], ['葛覃', 'Kot Tam'], ['卷耳', 'Kuen Yi'], ['樛木', 'Kau Muk'], ['螽斯', 'Chung Sze'],
        ['桃夭', 'To Yiu'], ['兔罝', 'To Che'], ['芣苢', 'Fau Yi'], ['漢廣', 'Hon Kwong'], ['汝墳', 'Yu Fan'],
        ['鵲巢', 'Cheuk Chau'], ['采蘩', 'Choi Fan'], ['草蟲', 'Cho Chung'], ['采蘋', 'Choi Pan'], ['甘棠', 'Kam Tong'],
        ['行露', 'Hang Lo'], ['羔羊', 'Ko Yeung'], ['小星', 'Siu Sing'], ['騶虞', 'Chau Yu'], ['柏舟', 'Pak Chau'],
        ['綠衣', 'Luk Yi'], ['燕燕', 'Yin Yin'], ['日月', 'Yat Yuet'], ['終風', 'Chung Fung'], ['擊鼓', 'Kik Ku'],
        ['凱風', 'Hoi Fung'], ['雄雉', 'Hung Chi'], ['谷風', 'Kuk Fung'], ['式微', 'Sik Mei'], ['旄丘', 'Mo Yau'],
        ['簡兮', 'Kan Hai'], ['泉水', 'Chuen Shui'], ['北門', 'Pak Mun'], ['北風', 'Pak Fung'], ['靜女', 'Ching Nui'],
        ['新臺', 'San Toi'], ['桑中', 'Song Chung'], ['蝃蝀', 'Tai Tung'], ['相鼠', 'Seung Shu'], ['干旄', 'Kon Mo'],
        ['載馳', 'Choi Chi'], ['淇奧', 'Kei Yuk'], ['考槃', 'Hau Pun'], ['碩人', 'Sek Yan'], ['竹竿', 'Chuk Kon'],
        ['芃蘭', 'Pung Lan'], ['河廣', 'Ho Kwong'], ['伯兮', 'Pak Hai'], ['有狐', 'Yau Wu'], ['木瓜', 'Muk Kwa'],
        ['黍離', 'Shu Lei'], ['采薇', 'Choi Mei'], ['兔爰', 'To Yuen'], ['葛藟', 'Kot Lui'], ['采葛', 'Choi Kot'],
        ['大車', 'Tai Che'], ['緇衣', 'Chi Yi'], ['清人', 'Ching Yan'], ['羔裘', 'Ko Kau'], ['雞鳴', 'Kai Ming'],
        ['蘀兮', 'Tok Hai'], ['狡童', 'Kau Tung'], ['褰裳', 'Hin Sheung'], ['風雨', 'Fung Yu'], ['子衿', 'Chi Kam'],
        ['溱洧', 'Chun Wai'], ['盧令', 'Lo Ling'], ['敝笱', 'Pai Kau'], ['載驅', 'Choi Kui'], ['猗嗟', 'Yi Che'],
        ['葛屨', 'Kot Kui'], ['陟岵', 'Chik Wu'], ['伐檀', 'Fat Tan'], ['碩鼠', 'Sek Shu'], ['蟋蟀', 'Sik Sut'],
        ['椒聊', 'Chiu Liu'], ['綢繆', 'Chau Mau'], ['杕杜', 'Tai To'], ['蒹葭', 'Kim Ka'], ['終南', 'Chung Nam'],
        ['黃鳥', 'Wong Niu'], ['宛丘', 'Yuen Yau'], ['衡門', 'Hang Mun'], ['月出', 'Yuet Chut'], ['鹿鳴', 'Luk Ming'],
    ];

    const SHIJING_CHAR_POOL = (() => {
        const map = {};
        SHIJING_TITLES.forEach(([zh, en]) => {
            const parts = en.split(' ');
            for (let i = 0; i < 2; i++) {
                if (!map[zh[i]]) map[zh[i]] = parts[i];
            }
        });
        return Object.entries(map);
    })();

    function shuffleArr(arr) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [out[i], out[j]] = [out[j], out[i]];
        }
        return out;
    }

    function pickShijingName(threeChar, usedZh, baseCandidate) {
        const base = baseCandidate || SHIJING_TITLES[Math.floor(Math.random() * SHIJING_TITLES.length)];
        if (!threeChar) {
            if (!usedZh.has(base[0])) {
                usedZh.add(base[0]);
                return base;
            }
            for (const item of shuffleArr(SHIJING_TITLES)) {
                if (!usedZh.has(item[0])) {
                    usedZh.add(item[0]);
                    return item;
                }
            }
            return base;
        }
        const chars = shuffleArr(SHIJING_CHAR_POOL);
        for (const [ch, syl] of chars) {
            if (ch === base[0][1]) continue;
            const zh3 = base[0] + ch;
            if (!usedZh.has(zh3)) {
                usedZh.add(zh3);
                return [zh3, `${base[1]} ${syl}`];
            }
        }
        return [base[0] + chars[0][0], `${base[1]} ${chars[0][1]}`];
    }

    function randomHexTheme() {
        const h = Math.floor(Math.random() * 360);
        const s = 48 + Math.random() * 38;
        const l = 28 + Math.random() * 26;
        const c = (1 - Math.abs(2 * (l / 100) - 1)) * (s / 100);
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l / 100 - c / 2;
        let [r, g, b] = [0, 0, 0];
        if (h < 60) [r, g, b] = [c, x, 0];
        else if (h < 120) [r, g, b] = [x, c, 0];
        else if (h < 180) [r, g, b] = [0, c, x];
        else if (h < 240) [r, g, b] = [0, x, c];
        else if (h < 300) [r, g, b] = [x, 0, c];
        else [r, g, b] = [c, 0, x];
        const r8 = Math.round((r + m) * 255);
        const g8 = Math.round((g + m) * 255);
        const b8 = Math.round((b + m) * 255);
        const toHex = n => n.toString(16).padStart(2, '0').toUpperCase();
        const hex = `${toHex(r8)}${toHex(g8)}${toHex(b8)}`;
        const lum = 0.299 * r8 + 0.587 * g8 + 0.114 * b8;
        return { hex, color: `#${hex}`, fg: lum > 165 ? '#132647' : '#ffffff' };
    }

    /**
     * Generate a randomized 10-station showcase route using 《詩經》 names:
     * - 50/50 2-char or 3-char Shijing route stem + 綫/Line, random saturated HEX color
     * - 50/50 U-shape vs straight layout
     * - 10 stations: 5 with 2-char Shijing titles + 5 with 3-char (title + random Shijing char)
     * - 5 random positions strictly single-line plain; other 5 showcase direct, multi-line, OSI, combined, NR, Disney & Airport
     */
    function buildRandomShijingPreset() {
        const themeCol = randomHexTheme();
        const usedZh = new Set();

        const routeIsThreeChar = Math.random() < 0.5;
        const [routeStemZh, routeStemEn] = pickShijingName(routeIsThreeChar, usedZh);
        const lineName = [`${routeStemZh}綫`, `${routeStemEn} Line`];

        const baseTitles = shuffleArr(SHIJING_TITLES).slice(0, 12);
        const lenFlags = shuffleArr([false, false, false, false, false, true, true, true, true, true]);
        const stnNames = lenFlags.map((isThree, i) => pickShijingName(isThree, usedZh, baseTitles[i]));

        const useU = Math.random() < 0.5;
        // Strictly 5 random plain single-line positions + 5 rich visual showcase positions
        const slotRoles = shuffleArr(['plain', 'plain', 'plain', 'plain', 'plain', 'direct1', 'multi', 'osi', 'mixed', 'nr_special']);
        if (useU) {
            // Keep the two OSI stations staggered in height/side so U-shape interior OSIs never collide head-on
            const iOsi = slotRoles.indexOf('osi');
            const iMix = slotRoles.indexOf('mixed');
            const mirrorDist = Math.abs(iOsi - (9 - iMix));
            if (iOsi >= 0 && iMix >= 0 && mirrorDist <= 2) {
                const alt = slotRoles.findIndex((r, idx) => r !== 'plain' && idx !== iOsi && idx !== iMix && Math.abs(idx - (9 - iOsi)) >= 3);
                if (alt >= 0) [slotRoles[iMix], slotRoles[alt]] = [slotRoles[alt], slotRoles[iMix]];
            }
        }

        const showcaseIndices = slotRoles.map((r, i) => (r !== 'plain' ? i : -1)).filter(i => i >= 0);
        const facPair = shuffleArr(showcaseIndices).slice(0, 2);
        const facilityAt = { [facPair[0]]: 'airport', [facPair[1]]: 'disney' };

        const palettePool = shuffleArr(LINE_PALETTE.filter(p => p.id !== 'nr' && !p.id.startsWith('rd')));
        const iconLines = shuffleArr(palettePool.filter(p => Boolean(p.facility)));
        let pCursor = 0;
        const pickLines = (count, preferIconFirst = false) => {
            const picked = [];
            if (preferIconFirst && iconLines.length > 0 && Math.random() < 0.75) {
                const ic = iconLines[0];
                picked.push(line(ic.id, ic.zh, ic.en, ic.color, ic.facility));
            }
            while (picked.length < count) {
                const cand = palettePool[pCursor % palettePool.length];
                pCursor += 1;
                if (picked.some(x => x.name[0] === cand.zh)) continue;
                // Avoid stacking >= 2 74px facility icons vertically inside the same transfer capsule
                if (cand.facility && picked.some(x => Boolean(x.facility))) continue;
                picked.push(line(cand.id, cand.zh, cand.en, cand.color, cand.facility));
            }
            return picked;
        };

        const stations = stnNames.map(([zh, en], idx) => {
            const role = slotRoles[idx];
            if (role === 'plain') return { zh, en };

            const spec = { zh, en };
            if (facilityAt[idx]) spec.facility = facilityAt[idx];

            if (role === 'direct1') {
                spec.groups = [{ lines: pickLines(1, true) }];
            } else if (role === 'multi') {
                spec.groups = [{ lines: pickLines(Math.random() < 0.5 ? 2 : 3) }];
            } else if (role === 'osi') {
                const [osiZh, osiEn] = pickShijingName(Math.random() < 0.5, usedZh);
                spec.groups = [
                    { lines: [] },
                    { name: [osiZh, osiEn], paidArea: Math.random() < 0.5, nameAbove: Math.random() < 0.5, lines: pickLines(Math.random() < 0.5 ? 1 : 2, true) },
                ];
            } else if (role === 'mixed') {
                const [osiZh, osiEn] = pickShijingName(Math.random() < 0.5, usedZh);
                spec.groups = [
                    { lines: pickLines(Math.random() < 0.5 ? 2 : 3) },
                    { name: [osiZh, osiEn], paidArea: Math.random() < 0.5, nameAbove: Math.random() < 0.5, lines: pickLines(Math.random() < 0.5 ? 1 : 2) },
                ];
            } else if (role === 'nr_special') {
                spec.nr = true;
                spec.groups = [{ lines: pickLines(Math.random() < 0.5 ? 1 : 2, true) }];
            }
            return spec;
        });

        return {
            version: '1.0',
            meta: {
                illustrator: '',
                date: '',
                legendText: { zh: '城際鐵路站', en: 'Intercity Rail Terminal' },
                showLegend: true,
            },
            line_name: lineName,
            theme: ['custom', `rnd_${themeCol.hex.toLowerCase()}`, themeCol.color, themeCol.fg],
            headerColor: '#123254',
            bgColor: '#ffffff',
            zhFont: 'dfplisong',
            headerMode: Math.random() < 0.5 ? 'title' : 'mtr',
            showTopLeftLineName: false,
            platform: { nums: ['1'], arrowSide: 'right', arrowType: 'angle', arrowAngle: 0, destScope: 'direction', customDest: '' },
            canvas: { width: 1543, height: 3375, count: 1 },
            layout: { mode: useU ? 'u' : 'straight', uThreshold: 18, archCount: 3, strictArchNoCapsule: true },
            direction: 'none',
            current_stn_idx: '',
            stn_list: buildLinearStnList(stations),
        };
    }

    const PRESET_CATALOG = [
        { id: 'shingwu', category: 'tosh', code: 'SWL', zh: '星湖綫', en: 'Shing Wu Line', layoutTag: '直式', stnCount: 15, preset: PRESET_SHING_WU },
        { id: 'chungsha', category: 'tosh', code: 'CSL', zh: '中沙綫', en: 'Chung Sha Line', layoutTag: 'U 型', stnCount: 33, preset: PRESET_CHUNG_SHA },
        { id: 'tungshing', category: 'tosh', code: 'TSL', zh: '通城綫', en: 'Tung Shing Line', layoutTag: '直式', stnCount: 9, preset: PRESET_TUNG_SHING },
        { id: 'crl', category: 'tosh', code: 'CRL', zh: '中鐵綫', en: 'Central Rail Line', layoutTag: 'U 型', stnCount: 56, preset: PRESET_CENTRAL_RAIL },
        { id: 'eastrail', category: 'hk', code: 'EAL', zh: '東鐵綫', en: 'East Rail Line', layoutTag: '直式 + 分岔', stnCount: 16, preset: PRESET_EAST_RAIL },
        { id: 'mtrdemo', category: 'hk', code: 'TML', zh: '屯馬綫', en: 'Tuen Ma Line', layoutTag: 'U 型', stnCount: 27, preset: PRESET_MTR_DEMO },
        { id: 'tml_2036', category: 'hk', code: 'TML', zh: '屯馬綫', en: 'Tuen Ma Line', dirZh: '2036年', dirEn: '2036', layoutTag: 'U 型', stnCount: 30, preset: PRESET_TML_2036 },
        { id: 'wrl_2021', category: 'hk', code: 'WRL', zh: '西鐵綫', en: 'West Rail Line', dirZh: '2021年', dirEn: '2021', layoutTag: '直式', stnCount: 12, preset: PRESET_WEST_RAIL_2021 },
        { id: 'kwr_2003', category: 'hk', code: 'KWR', zh: '九廣西鐵', en: 'KCR West Rail', dirZh: '2003年 · 九鐵', dirEn: '2003, KCR', layoutTag: '直式', stnCount: 9, preset: PRESET_KCR_WEST_RAIL_2003 },
        { id: 'tml1_2020', category: 'hk', code: 'TML', zh: '屯馬綫一期', en: 'Tuen Ma Line Phase 1', dirZh: '2020年', dirEn: '2020', layoutTag: '直式', stnCount: 12, preset: PRESET_TML_PHASE1_2020 },
        { id: 'mos_2019', category: 'hk', code: 'MOL', zh: '馬鞍山綫', en: 'Ma On Shan Line', dirZh: '2019年', dirEn: '2019', layoutTag: '直式', stnCount: 9, preset: PRESET_MOS_2019 },
        { id: 'twl_2036', category: 'hk', code: 'TWL', zh: '荃灣綫', en: 'Tsuen Wan Line', dirZh: '2036年', dirEn: '2036', layoutTag: '直式', stnCount: 16, preset: PRESET_TWL_2036 },
        { id: 'ktl_2036', category: 'hk', code: 'KTL', zh: '觀塘綫', en: 'Kwun Tong Line', dirZh: '2036年', dirEn: '2036', layoutTag: '直式', stnCount: 17, preset: PRESET_KTL_2036 },
        { id: 'isl_2036', category: 'hk', code: 'ISL', zh: '港島綫', en: 'Island Line', dirZh: '2036年', dirEn: '2036', layoutTag: '直式', stnCount: 17, preset: PRESET_ISL_2036 },
        { id: 'tkl_polam', category: 'hk', code: 'TKL', zh: '將軍澳綫', en: 'Tseung Kwan O Line', dirZh: '往寶琳 / 康城', dirEn: 'to Po Lam / LOHAS Park', layoutTag: 'Y 型分岔', stnCount: 8, preset: PRESET_TKL_POLAM },
        { id: 'tkl_northpoint', category: 'hk', code: 'TKL', zh: '將軍澳綫', en: 'Tseung Kwan O Line', dirZh: '往北角', dirEn: 'to North Point', layoutTag: '直式匯聚', stnCount: 8, preset: PRESET_TKL_NORTHPOINT },
        { id: 'tkl_polam_2046', category: 'hk', code: 'TKL', zh: '將軍澳綫', en: 'Tseung Kwan O Line', dirZh: '往寶琳 / 佛堂澳 · 2046年', dirEn: 'to Po Lam / Fat Tong O, 2046', layoutTag: 'Y 型分岔', stnCount: 12, preset: PRESET_TKL_POLAM_2046 },
        { id: 'tkl_tamar_2046', category: 'hk', code: 'TKL', zh: '將軍澳綫', en: 'Tseung Kwan O Line', dirZh: '往添馬 · 2046年', dirEn: 'to Tamar, 2046', layoutTag: '直式匯聚', stnCount: 12, preset: PRESET_TKL_TAMAR_2046 },
        { id: 'sil_2036', category: 'hk', code: 'SIL', zh: '南港島綫', en: 'South Island Line', dirZh: '2036年', dirEn: '2036', layoutTag: '直式', stnCount: 5, preset: PRESET_SIL_2036 },
        { id: 'silw', category: 'hk', code: 'SIL(W)', zh: '南港島綫（西段）', en: 'South Island Line (West)', layoutTag: '直式', stnCount: 8, preset: PRESET_SILW },
        { id: 'nol_2046', category: 'hk', code: 'NOL', zh: '北環綫', en: 'Northern Link', dirZh: '2046年', dirEn: '2046', layoutTag: 'Y 型分岔', stnCount: 8, preset: PRESET_NOL_2046 },
        { id: 'disneyland', category: 'hk', code: 'DRL', zh: '迪士尼綫', en: 'Disneyland Resort Line', layoutTag: '直式', stnCount: 2, preset: PRESET_DISNEYLAND },
        { id: 'tungchung', category: 'hk', code: 'TCL', zh: '東涌綫', en: 'Tung Chung Line', layoutTag: '直式', stnCount: 8, preset: PRESET_TUNG_CHUNG },
        { id: 'tcl_2036', category: 'hk', code: 'TCL', zh: '東涌綫', en: 'Tung Chung Line', dirZh: '2036年', dirEn: '2036', layoutTag: '直式', stnCount: 12, preset: PRESET_TCL_2036 },
        { id: 'ael', category: 'hk', code: 'AEL', zh: '機場快綫', en: 'Airport Express', layoutTag: '直式', stnCount: 5, preset: PRESET_AIRPORT_EXPRESS },
    ];

    global.VRMG_PRESETS = {
        DEFAULT_ICON_SVGS,
        DEFAULT_ARROW_SVGS,
        LINE_PALETTE,
        SHIJING_TITLES,
        PRESET_CATALOG,
        PRESET_SHING_WU,
        PRESET_CHUNG_SHA,
        PRESET_TUNG_SHING,
        PRESET_CENTRAL_RAIL,
        PRESET_EAST_RAIL,
        PRESET_MTR_DEMO,
        PRESET_TML_2036,
        PRESET_WEST_RAIL_2021,
        PRESET_KCR_WEST_RAIL_2003,
        PRESET_TML_PHASE1_2020,
        PRESET_MOS_2019,
        PRESET_TWL_2036,
        PRESET_KTL_2036,
        PRESET_ISL_2036,
        PRESET_TKL_POLAM,
        PRESET_TKL_NORTHPOINT,
        PRESET_TKL_POLAM_2046,
        PRESET_TKL_TAMAR_2046,
        PRESET_SIL_2036,
        PRESET_SILW,
        PRESET_NOL_2046,
        PRESET_DISNEYLAND,
        PRESET_TUNG_CHUNG,
        PRESET_TCL_2036,
        PRESET_AIRPORT_EXPRESS,
        buildLinearStnList,
        buildRandomShijingPreset,
    };
})(window);
