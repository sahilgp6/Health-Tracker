# Apple Health sync

The app can't read Apple Health directly, because no web app on iPhone can. A Shortcut does the reading and writing, and your own Cloudflare Worker passes data between the Shortcut and the app like a mailbox. Each item is deleted once it has been collected, and anything left over expires after 14 days.

```
Apple Health ──Shortcut──▶ Worker /in  ──▶ app (collects, then deletes)
Apple Health ◀─Shortcut─── Worker /out ◀── app (water, caffeine, mindful minutes)
```

## 1. Deploy the Worker (about 5 minutes)

1. In the Cloudflare dashboard, go to **Storage & Databases → KV → Create**, and name the namespace `health-tracker`.
2. Go to **Workers & Pages → Create → Worker**, name it `health`, deploy the starter, then **Edit code**. Replace everything with the contents of `worker/worker.js` and deploy.
3. Open the Worker's **Settings**:
   - **Bindings → Add → KV namespace**: variable name `HT`, namespace `health-tracker`.
   - **Variables and Secrets → Add → Secret**: name `TOKEN`, value a long random string. Keep it private.
4. Copy the Worker URL, for example `https://health.<you>.workers.dev`.
5. In the app, open **⚙︎ → Sync setup**, paste the URL and the token, and tap **Save and sync now**.

## 2. The read Shortcut (Health → app)

Create a Shortcut named **Health Sync**. Each step reads one value for the last day:

| Step | Action | Settings | Save as |
|---|---|---|---|
| 1 | Find Health Samples | Type: Resting Heart Rate · Start Date is in the last 1 day · Sort: Start Date, latest first · Limit 1 | then **Get Details of Health Samples → Value**, set variable `rhr` |
| 2 | Find Health Samples | Type: Heart Rate Variability · last 1 day | **Calculate Statistics → Average**, set `hrv` |
| 3 | Find Health Samples | Type: Respiratory Rate · last 1 day | Average, set `resp` |
| 4 | Find Health Samples | Type: Sleep Analysis · last 1 day | **Get Details → Duration**, then **Calculate Statistics → Sum**. Divide by 60 if the result is in seconds, then set `sleep` (minutes) |
| 5 | (optional) repeat step 4 filtered to Value is Deep, then REM | | set `deep`, `rem` (minutes) |
| 6 | Find Health Samples | Type: Steps · Start Date is today | Sum, set `steps` |
| 7 | Find Health Samples | Type: Active Energy · today | Sum, set `energy` |
| 7b | Find Health Samples | Type: VO2 Max · last 30 days · latest first · Limit 1 | Get Details → Value, set `vo2` (leave out if empty) |
| 8 | Format Date | Current Date · Custom format `yyyy-MM-dd` | set `day` |

Then:

9. **Dictionary** with the keys `date` = `day`, `rhr`, `hrv`, `resp`, `sleep_min` = `sleep`, `deep_min`, `rem_min`, `steps`, `energy`, `vo2` (Number type for each value).
10. **Dictionary** with one key, `days` (Array), containing the dictionary from step 9.
11. **Get Contents of URL**: `https://health.<you>.workers.dev/in` · Method **POST** · Header `Authorization` = `Bearer YOUR_TOKEN` · Request Body **File** = the dictionary from step 10.

Shortcuts action names vary slightly between iOS versions. If one isn't available on yours, skip that value. The app works with whatever arrives.

## 3. The write Shortcut (app → Health)

Add these actions to the end of **Health Sync**:

1. **Get Contents of URL**: `…/out` · Method GET · same `Authorization` header.
2. **Get Dictionary Value** `items`, then **Repeat with Each**:
   - If `type` is `water`: **Log Health Sample**, Dietary Water, value `ml`, unit mL.
   - If `type` is `caffeine`: **Log Health Sample**, Caffeine, value `mg`, unit mg.
   - If `type` is `protein`: **Log Health Sample**, Protein, value `g`, unit g.
   - If `type` is `weight`: **Log Health Sample**, Body Mass, value `kg`, unit kg.
   - If `type` is `bp`: **Log Health Sample**, Blood Pressure, systolic `sys`, diastolic `dia`.
   - If `type` is `mindful`: log Mindful Minutes for `min` minutes, if your iOS version offers it. Otherwise skip it.

## 4. Make it automatic

**Shortcuts → Automation → New → App → "Is Opened"**, choose an app you open every morning (WhatsApp works well), and set it to **Run Immediately** with the Health Sync shortcut. Health data can only be read while the phone is unlocked, which is why an app-open trigger is more reliable than a fixed time. Add a second automation for **Charger → Is Connected** in the evening if you like.

## 5. Craving nudges (optional)

1. Paste the latest `worker/worker.js` into the Worker again and deploy.
2. Worker → **Settings → Triggers → Cron Triggers → Add**: `*/15 * * * *`.
3. In the app (opened from the Home Screen): **Settings → Craving nudges** on, allow notifications, then **Send a test**.

The app sends your danger hours each time it syncs, so the timing follows your phone's time zone when you fly.

## The simpler alternative: Health Auto Export

The paid **Health Auto Export** app can send Health data to `…/in` automatically in the background, using **REST API** automation with the same Authorization header. The app reads its JSON format directly, workouts included. Writes back to Health still use the write Shortcut above.

## What the scores use

- **Recovery:** HRV, resting heart rate, breathing rate and sleep, compared with your own last 30 days.
- **Load (0 to 21):** workout heart rate relative to your resting and maximum heart rate. It falls back to active energy when there are no workouts.
- **Sleep:** hours slept against an 8-hour need, plus the share of deep and REM sleep.

All three are trend tools, not medical measurements. Wear the Watch overnight for the best data.
