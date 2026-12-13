# Deadshift 6

A pixel-art survival game for keyboard, mouse and touch. Pick one of 15 heroes and fight through six maps. Clear waves to earn crates, spend trophies on permanent upgrades and reach wave 50 to unlock the toughest mode.

## Start playing

- **Solo** — Extract the ZIP and open `index.html`. Choose a name and press **Play**. Your first solo run starts with five safe practice steps. Skip any time. To do it again, choose **How to play → Play tutorial**.
- **Parties** — Everyone opens the same online game address. In **Parties**, one person creates a named room. Friends find that name, join, and wait for the host to start. Each person uses their own device or browser profile.
- **Rewards** — Look for **Heroes** and **Crates** on the main screen. Choose a hero to see their power. Open **Shop** to swap defenses or train. Open **Index** to equip the cosmetics you find. Trophies stay with you after a loss.

## Update an existing Render game

1. Keep your existing GitHub repository and Render web service so the web address stays the same. Extract the ZIP, replace the game files in the repository with the new contents and commit them. Include the new files such as `realtime.mjs`, `supabase.mjs`, `leaderboard.sql`, `package.json` and `package-lock.json`. Do not upload the ZIP itself, secrets, your database or `node_modules`.
2. In **Render → your service → Settings**, set the build command to `npm ci --omit=dev` and start command to `node server.mjs`. Use the Node runtime with environment variable `NODE_VERSION` set to `24`. Keep a single instance. The game and live connections use the same port.
3. In **Environment**, add **DEADSHIFT_ADMIN_CODE** as a private string. Use the owner code you chose, including any leading zeros. Never put it in GitHub. For shared scores that survive a restart, use the two private Supabase values below in **Environment**. Keep any existing working Supabase settings. Skip this step if you already use a persistent SQLite disk and want to keep it.
4. Save and deploy the latest commit. On your own browser, claim **jasem** first by entering the name and tapping **Admin**. Enter your private code. Let the deployment finish. Reload all players' tabs before starting a new party. Deploying ends active matches.

## Owner controls

The server reserves **jasem** regardless of capitalization. A correct code links the owner to the first browser that claims it. A crown appears automatically. Keep using the same browser profile and site address. The code is never part of this download. If no code is configured, the name stays reserved and the panel stays locked.

Use **Admin** to send a notice, search by exact nickname to give or remove trophies, set a balance, or ban for a number of minutes with a reason. **Unban** lifts a ban early. **Spectate** shows live matches with a short delay. It shows game objects only. Spectating and alerts can take a few seconds to start. The player sees an indicator while you watch.

For an existing Render site, add the code to that service. For a new Blueprint deployment enter it when prompted. Claim the owner before sharing the address. A four-digit code provides limited protection. For a public server use a long unpredictable code, protect your browser profile, and use a persistent database. Five failed attempts trigger a 15-minute cooldown. Changing the code requires the original owner browser to verify again.

## Keep scores in Supabase

1. Open [Supabase](https://supabase.com/dashboard). Create a project on the Free plan, preferably near your Render region. Save the new **database password** privately.
2. In the project, choose **Connect → Session pooler**. Copy the PostgreSQL URI for the IPv4-compatible session pooler on port **5432**. Keep the password placeholder in the URI. This is different from the project's web API address.
3. Enter these two values only in your Render service's private environment settings.

| Variable | What to enter |
| --- | --- |
| `SUPABASE_DB_URL` | The full session pooler URI, with the project-specific username and `[YOUR-PASSWORD]` placeholder left in it |
| `SUPABASE_DB_PASSWORD` | The project's database password exactly as created, without extra quotes or brackets |

Keep these values out of GitHub, browser code, screenshots and messages. No public key or SQL editor step is needed. The server creates a private leaderboard table on first connection and uses verified TLS. For projects that require a separate trusted certificate, put the Supabase CA certificate in `SUPABASE_CA_CERT` on Render.

**Check your setup.** After deploying, open your game address with `/health` at the end. Look for `{"leaderboard":"supabase","connected":true}`. If you see `temporary`, check the two variables. If you see `connected:false`, check your database password, session pooler URI and project status. Online registration and the leaderboard need the configured database. Use the extracted index.html for standalone play during an outage.

**Upgrading from version 5.** Each returning player should open the updated game at the same address in their original browser and play under an available name. Version 6 creates a separate profile table. It takes wave, kills and current balance from the browser, so past opt-in aliases and lifetime earnings do not create duplicate ranks. Existing collection items, purchased heroes and personal records remain in that browser. Old leaderboard tables are retained, without copying unverified names to the new board.

**What stays online.** Supabase stores usernames, three rankings, account limits, and owner balance changes across Render restarts. Your inventory, settings, device key and saved records stay in your browser. Purchases and unlocks do not transfer between devices. Active parties and matches end on server restart. Free Render can sleep while idle. A free Supabase project may pause with inactivity. Check each provider’s current limits and back up your database.

## New deployment from GitHub

1. Upload the **extracted files** to a GitHub repository. Put `render.yaml`, `server.mjs`, `index.html` and the other files at the root.
2. Open [Render](https://dashboard.render.com/) and select **New → Blueprint**. Connect the repository, check that the web service uses the Free plan and enter the two Supabase values and your private owner code when prompted. The blueprint sets the build, start and Node version for you.
3. Alternatively, use **New → Web Service**, select the Node runtime and enter the same settings listed in the update instructions. Choose one instance and use `/` as the health check path.
4. After deployment, use the HTTPS link on the service page. This one address runs the game, parties, chat and leaderboard. Anyone who can open your public link can see public rooms and posted names. Keep personal information out of usernames and chat.


## Try it at home

Install Node.js 24 LTS, open a terminal in the extracted folder and run `npm ci --omit=dev` followed by `npm start`. Open [localhost on port 3000](http://localhost:3000). Others on the same trusted Wi-Fi use the computer's local network address on port 3000. For example, a computer at `192.168.1.42` would use `http://192.168.1.42:3000`. The localhost address only works on the host machine.

For Docker, build with `docker build -t deadshift .` and run with `docker run --rm -p 3000:3000 -v deadshift-data:/data deadshift`. The container writes its database to the named volume.

The server honors `PORT` and defaults to 3000. By default it creates `deadshift.sqlite` in its working directory. Use a persistent writable path with `DEADSHIFT_DB` to change this. The server binds to all network interfaces. Run it on a trusted network or behind your chosen access controls. Do not commit the database.

## Publish the solo version on GitHub Pages

1. Extract the ZIP and upload the extracted files to a repository with `index.html` at the top level.
2. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, and save.
3. Open the address shown by Pages once it has deployed.

GitHub Pages only serves static files. The same repository can power a separate Node web service. Use the Node service's address for live gameplay, chat and shared scores.

## Playing together

- Pick a nickname, survivor and map in the main lobby. Choose **Parties** to see the current open parties on your server. Choose **Create party** and give yours a name. Public parties are open to anyone with access to that server. A private party's name is visible, and joining it requires the room password. Choose a new password just for the game.
- Two to four players can start a party run. Only the host can start it. Join before the host starts. Each player moves, aims, fires, dashes and casts their own special.
- Share HP, kills, run coins, weapon upgrades and perks. The host buys upgrades, places defenses, pauses and picks maps for the group. Each player receives the team's wave rewards on their own device.
- Press **/** or tap **Party chat** in the top right to read or write. Press **Enter** to send, **Esc** to close, or choose **Mute** in the open panel to hide incoming messages. Only current members can read recent messages. Use nicknames and keep personal information out of chat.
- Keep the host tab open and active. The host runs the simulation. If the host leaves, the team run ends. Start a new party for another run. Guests move locally while the host confirms their positions. The Node server uses WebSockets with HTTP fallback. Poor connections may still delay hits or cause corrections. A guest can leave using the pause button.

## Sound settings

Use the gear icon in the main lobby or **Pause → Settings** during a run. The sliders control the overall mix, lobby theme, shots and zombie voices. A click or tap starts audio. Set lobby music to zero to silence just the theme. **Zombie voices → OFF** silences groans while keeping the rest of the audio. Use **Test shot** and **Test groan** to preview the mix. The more zombies are nearby, the more groans you hear. Up to five voices overlap. Each player has their own settings.

## Controls

| Action | Keyboard or mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag on the left |
| Shoot | Aim and click or hold the left button | Drag FIRE toward enemies |
| Dash | Space or left Shift | Dash |
| Special | E or 5 once charged | Special |
| Shop | Left panel or B | Shop |
| Upgrade gun | 1 | Upgrade gun |
| Place mine, turret or barricade | 2, 3 or 4, then click a spot | Choose a defense and tap a spot |
| Rotate barricade | R | Rotate |
| Health, speed or armor | 6, 7 or 8 | Shop perks |
| Pause or leave | Esc or P | Pause |
| Chat | / and Enter | Party chat and Send |

## Modes and rewards

- **Normal** pays 1× trophies. Reach wave 20 for **Hard** at 1.3× and wave 50 for **Impossible** at 1.75×. Hard and Impossible also award an extra star every fifth clear. The party host chooses the mode.
- Clear all zombies to finish a wave. Set up your defenses before pressing **Start wave**. Enable **Auto-start** to run a six-second countdown after each clear. The timer pauses while you place a defense. Every fifth clear also gives you a map choice. Use **Lobby** during a match to return.
- Yellow run coins pay for gear during a run. The trophy icon shows permanent currency. **Shop** has three permanent defense slots. Select Trap, Tower or Wall, pick an upgrade and confirm. Equipping an owned item is free. In a run, pay the usual run coins to place that defense. **Training** adds up to 6% movement speed, 6% special charge from kills and 3 HP per wave.
- **Crates** are free wave rewards. Each opening awards one new cosmetic. The seven tiers show the odds for the remaining items. Once a rarity is complete, its weight is removed and the others are adjusted. The highest tiers come from boss waves or harder modes. Completing the collection stops new rewards. No trading, purchases, or cash value.
- **Index** holds 20 skins, 20 kill effects, 20 pets and 10 hats. Choose an unlocked item to equip or remove it. Pets hover nearby and help a little. Every pet deals the same damage at the same speed.
- The podium button opens the rankings. The three tabs show highest wave reached, total kills and current trophy balance after purchases or owner adjustments. Records and quests are on the same screen. No submission step is needed.
- On iPad, open the hosted game in Safari and use **Share → Add to Home Screen**. Landscape offers more space. Touch controls also work in portrait.

## Saves, data and hosting limits

Use an in-game nickname. Only letters A–Z, numbers and underscores are accepted, up to 14 characters. Online names are unique regardless of capitalization. Your first online play or party entry registers the name and makes your three totals visible. If you rename your regular profile, your existing row moves to the new name. A random key in browser storage identifies the player. It is not a cross-device login. Clearing site data can disconnect a player from the name and saved items. Timed bans apply to that profile. This version has no account recovery.

The server stores a hash of the key. SQLite handles party membership, salted room-password hashes, recent messages and short-lived game snapshots. The hosted ChatGPT copy uses its own database. With Supabase configured, the Node server uses PostgreSQL for accounts and scores. Without it, a local SQLite file is used. An ephemeral Render filesystem can lose usernames, balances and bans on restart. Use Supabase or a persistent disk for a lasting service. Chat displays up to 30 messages from the last ten minutes. The host simulates the match and browsers report progress. This is a casual game. Client-reported totals are not tamper-proof. There is no automatic chat moderation.

## Editing

The source is in `src/`. After editing it, run `python3 build.py` from this folder to regenerate `index.html`. Python 3 is needed only for rebuilding. The API logic is in `service.mjs`, the Node server in `server.mjs` and the database schema in `schema.sql`.

The game draws its art with Canvas and uses Web Audio for arcade effects and 24 recorded zombie sounds. See [audio credits](src/voices/CREDITS.md) for the three CC0 sound packs and the changes made. Jersey 10 is bundled under the SIL Open Font License in `src/OFL.txt`.
