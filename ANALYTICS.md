# Owner reporting

## Activate

1. In Umami Cloud, add **Daily Dividend** with domain **mindlesstruffle.github.io**. Use a separate website for this game. Copy its public website ID from Settings → Websites → Tracking code.
2. In Google Search Console, add a **URL prefix** property for **https://mindlesstruffle.github.io/daily-dividend/**. Under HTML tag verification copy the content value. A verified parent property may already grant access.
3. In the daily-dividend GitHub repository, open Settings → Secrets and variables → Actions → Variables. Set `UMAMI_WEBSITE_ID` and `GOOGLE_SITE_VERIFICATION`. Run **Publish game** on main. The two settings work independently.
4. Click **Verify** in Search Console after deployment. Submit **https://mindlesstruffle.github.io/daily-dividend/sitemap.xml** under Sitemaps. Inspect the canonical homepage and request indexing once.

## Read the numbers

| Question | Report |
| --- | --- |
| How do players find us on Google? | Search Console → Performance → Search results. Use Queries for terms, then compare clicks, impressions, CTR and average position over the last 28 days. |
| Where does the tutorial lose players? | Umami events in order: `tutorial_start`, `tutorial_1y`, `tutorial_3m`, `tutorial_1m`, `tutorial_complete`. The range events record each range selection in practice. The practice call completes the tutorial before scored January begins. Older versions could emit `tutorial_skip` or `tutorial_timeout`. Practice is required once per browser across Daily and Endless. Returning players proceed directly to the game. |
| How many finish? | For the same mode and puzzle_day, divide `game_complete` event count by `game_start` count. For the drop at each month, use `month_01` through `month_12`. Counts are per game; a timeout advances the game and is labeled in the call property. Compare mature cohorts after players have had time to return. |
| How many bounce? | Use Umami’s Bounce rate for single-event visits. For this single-page game also compare Visits to visits containing `play_visit` to see how many visits never started gameplay. |
| How many players return? | Filter `player_day` by type=returning. One event per playing browser per Eastern calendar day if it previously played on an earlier observed date. Use daily totals; summing across days yields player-days. |
| How many are loyal Daily players? | Filter `daily_player` by loyalty=loyal. Counts browsers that reached January’s result on at least four of the last seven Daily puzzles, including today. Divide by all `daily_player` events for the share. |
| How long do people play? | Umami Visit duration is its own session estimate. For this one-page game, sum the numeric seconds in `visible_time` and divide by `play_visit` event count for mean foreground seconds per playing page visit. Refresh starts another page visit. Hidden tabs are excluded; idle foreground time is included. Closing abruptly can lose the final segment. |

Dedicated practice replays and completed-report revisits do not count as game starts. Resuming an enrolled game continues its funnel. Older in-progress games are excluded from the start-to-finish denominator. Returning counts begin when reporting is enabled. Shared devices, cleared storage, blockers, and changing browsers affect estimates.

## Privacy

The game uses cookieless Umami events, strips URL queries and fragments, and skips analytics when Global Privacy Control or Do Not Track is enabled. No player ID is assigned by the game. Returning and loyalty flags use local game history; only categories leave the browser. Umami processes network metadata to estimate visits. Search Console verification adds a static meta tag. No tracking popup, ads or replay recorder is included.

[Umami metrics](https://docs.umami.is/docs/metric-definitions) · [Google verification](https://support.google.com/webmasters/answer/9008080)
