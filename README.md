# Daily Dividend · The Closing Call
One historical company, one year, twelve calls. Read the dated market wire and visible daily candles. Call UP or DOWN for the final 14 calendar days of each month. The tutorial explains the two-week forecast window. Each chart displays the starting price. After the call, the trading sessions in that window print on the chart. Each correct call earns 100 points. A flat close credits either direction. A stock-year opens with a year replay that pans into the first call. Four colored pixel-glass panes fill as the year progresses. At the opening, two headlines stamp onto the floor and fly into the Paper button. Later editions arrive after four seconds of active play. Open the newspaper to browse this month's headlines and earlier editions, then fold it to return to the chart. The one-minute clock pauses while reading. Drag in either axis, scroll or pinch to zoom, and use the visible drawing tools to annotate prices live. Daily calls are timed. The No timer setting is available in Endless. Arrow keys or W/S call up/down. Escape or P pauses and resumes. The last visible candle can be panned to the center of the plot. Ticker opens practice from the home screen.

Krillion Studio supplies the fullscreen stage, pixel character, sonar, score pods, camera, effects and receipt layout. This edition adds a red/green chart world, a real OHLC chart and animated month-end reveals.

First-time players complete a required practice popup after the cinematic year reveal. The practice tape uses historical candles and a simulated finish that rewards either choice. Tap 1Y to open the practice chart, then 3M and 1M to inspect it. After the practice call settles, Play opens the trading floor. The closing report shows all twelve outcomes, total points and best streak on one screen. Select any month for the detailed price and news review.

## Historical archive
Thirty-two stock-years across Amazon, Apple, Microsoft, Nvidia, Netflix and Disney cover 384 playable months. The Daily changes at midnight in America/New_York, including daylight-saving transitions. Endless shuffles the archive and carries correct calls across years. Progress saves in this browser. Share squares report correctness without revealing directions.

Daily OHLC bars come from Yahoo Finance's historical chart feed for the six companies and the S&P 500. Values are split-adjusted USD per share. Full-precision cutoff and final closes determine the outcome. Each cutoff is the last trading close before the final 14 calendar days of the month. Weekends and market holidays have no candles. Pre-call charts scale to visible bars only. The dashed line separates known sessions from unrevealed ones. The pixel-art Wall Street follows the puzzle month: four three-month game seasons. The home screen follows the current Eastern month.

Headlines come from Amazon Press Center and Apple Newsroom releases. Each month also has an S&P 500 five-session market brief calculated at the cutoff. When coverage uses stock tape, it reports the company's five-session price move. Select any month on the closing report for prices and sources. The archive is bundled and requires no API keys.

## Owner studio
Run preview.cmd or **node server.cjs**. Play at http://127.0.0.1:8789/ and open http://127.0.0.1:8789/owner to edit daily assignments, daily rotation, endless pool and sourced monthly headlines. A date override takes priority. Existing runs retain their case and headlines. Commit dist/schedule.json and push to main to publish.

Pages ships only dist/. The owner editor and write endpoint run on loopback. Repository permissions control published edits.

## Credits
Adapted from [Krillion Studio](https://github.com/MindlessTruffle/krillion-studio), which credits Krillion for original stage artwork, sprites, descent rendering and game-screen styles. VT323 ships under the included SIL Open Font License.

## Daily Dividend artwork
Original brass ticker mascot, illustrated news vignettes and exchange skyline generated with built-in ImageGen. Art direction for the atlas: a six-cell 16-bit sprite sheet with a ticker printer, warehouse parcels, portable devices, financial broadsheet and rising/falling CRT market charts. Environment: a graphite Art Deco financial district at dusk with mint, amber and coral lights. The finished game assets live in dist/assets/dividend. Articles and opening headline clippings use locally bundled company, market and world-news file photographs. Individual source and license records are in dist/assets/press/files/credits.txt. Monthly editions include credited NASA archive imagery, sourced world briefs and the historical market tape.

Seasonal Wall Street art uses a single built-in ImageGen atlas, cropped into four full-resolution game textures. Generation prompt:

> Create a single production-ready pixel-art BACKGROUND SPRITE ATLAS. Exactly four equal panoramic strips stacked vertically edge to edge, no gaps, text or borders. Square overall canvas, each strip 4:1 ratio. All four strips depict exactly the same flat 8-bit side-view Wall Street block from the same camera: stock exchange with broad triangular pediment and columns in center, two trees, tall stepped towers on sides and street lamps. Top strip snowy blue winter at dusk; second strip muted pink spring blossoms; third strip leafy green summer evening with warm windows; bottom strip amber autumn leaves. Super low-res chunky square pixels, silhouettes, large simple shapes, sparse windows, restrained shadowy navy palettes with seasonal highlights. Each strip: upper third quiet sky, street along bottom edge. Designed as atmospheric scenery behind a trading game. No candlesticks, no UI, no lettering, no frames or dividers.

Night homepage and portrait seasonal scenery use built-in ImageGen. Portrait brief: four matching tall pixel-art Wall Street scenes, winter through autumn, with the entire exchange visible. Homepage brief: midnight Manhattan rooftops, a crescent moon, navy silhouettes and amber windows beneath a quiet title area. Pixel company badges use Simple Icons silhouettes and a pixel HTC wordmark.

The stationary tutorial mascot and eight chart tools use one transparent built-in ImageGen sprite sheet. Art brief: a smiling brass ticker printer with mint glass, coral cheeks and a receipt, alongside a pan glove, trend line, level, pencil, undo, zoom out, zoom in and latest-candle arrow. All share chunky square pixels, navy outlines and mint/brass highlights.
The remaining control sprites use a second transparent ImageGen sheet with Ticker as the visual reference. The brief specified isolated 8-bit silhouettes, navy outlines, mint, brass, cream and coral, matching mailbox and speaker states, an infinity loop, menu bars, a single-shaft pencil, rolled newspaper and play triangle. The exported icons use solid palette colors at their display dimensions.

[Owner analytics and Search Console setup](ANALYTICS.md)
