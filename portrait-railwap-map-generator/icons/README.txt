【自訂轉乘正方形圖示資料夾 icons/】

使用方法：
1. 你可以將任何自訂正方形圖示圖片（支援 .png、.svg、.jpg、.webp）直接放入本資料夾。
2. 系統已內建預設圖示代號：
   - hsr       (高鐵)
   - railway   (國鐵 / 城際)
   - airport   (機場)
   - disney    (迪士尼)
   - np360     (昂坪360 / 纜車)
   - lightrail (輕鐵)
   - ferry     (渡輪)
   - bus       (巴士轉乘)
3. 如想覆蓋預設圖示或新增自訂圖示（例如：放入「hsr.png」或「my_rail.png」）：
   - 方法 A（直接雙擊打開 index.html）：
     喺生成器左側「自訂圖示與字體」按「載入 icons 資料夾」，揀選本資料夾或圖片檔案，瀏覽器會自動快取成 Base64，匯出 PNG / SVG 時亦不會走樣。
   - 方法 B（執行「啟動本地伺服器.command」）：
     系統會自動透過 HTTP 讀取 ./icons/<facility>.svg 或 ./icons/<facility>.png！

4. 喺 JSON 入面使用時，只需要喺轉乘線物件加入 "facility": "hsr" 或 "facility": "my_rail.png" 即可。
   顯示規則：正方形圖示會顯示喺轉乘色條與路線文字之間（直式／U型左臂喺膠囊右邊；U型右臂向左展開時喺色條外側與文字之間）。
