# DEADSHIFT

A pixel-art survival game for mouse, keyboard and touch. Clear all the zombies in a wave, earn run coins for kills, and use your survivor's special to get out of a tight spot. Every fifth wave includes a boss. Win by clearing wave 20, then try Hard mode or continue in endless mode.

## Start playing

**Solo or computer teammates** — Extract the ZIP and open `index.html`. All artwork, audio and the font are included. No installation is needed. Pick a survivor, enter a nickname and choose Play. Use the map button in the bottom left to choose from six arenas and set up computer teammates.

**Online parties and leaderboards** — Everyone needs to open the same running server address. The server serves both the game and its API. No API keys or third-party packages are needed.

### Already using the hosted game?

If you opened a hosted link and **Parties** shows **Create party**, the server is running. No install is needed. On a private ChatGPT Site the owner must first give the other players access through **Share**. A public party is visible to everyone who can access that game. It does not change the site's sharing permissions.

1. Open **Parties → Create party**. Choose a name and whether joining needs a password.
2. Select **Copy game link** in the lobby. Give that game link to friends who have access. A party password stays out of the link.
3. Friends use their own devices, open the same address, pick their names and survivors, then join by party name under **Parties**.
4. The host selects **Start run** once everyone is present. Up to four people can play. Anyone can press **/** and **Enter** for party chat.

### Put the ZIP online from GitHub

This is a separate deployment. It will have its own address, leaderboard and save data. Everyone playing together needs to use that same address.

1. Extract the ZIP on your computer. Put the contents in a GitHub repository. Confirm you can see `index.html`, `server.mjs`, `service.mjs`, `schema.sql` and `package.json` at the top level.
2. Open [Render](https://render.com/) and choose **New → Web Service**. Connect your repository and select the branch that contains the game.
3. Choose the **Node** runtime and leave the root directory empty if the files are at the top level. Use the following settings.

| Setting | Value |
| --- | --- |
| Build command | `node --version` |
| Start command | `node server.mjs` |
| Environment variable `NODE_VERSION` | `24` |
| Instances | One |
| Health check path | `/` |

4. To keep shared scores between restarts, attach a persistent disk at `/data` and set `DEADSHIFT_DB` to `/data/deadshift.sqlite`. Without these two settings the server can still run, but ephemeral hosting may erase the leaderboard. Disks and always-on service may cost money. A sleeping host can take time to wake up.
5. Deploy the service and open its HTTPS address. Under **Parties** you should be able to select **Create party**. Check with a second device or another browser profile. Use **Invite friends** for in-game instructions.
6. Give friends the web service URL. Use a private party password for your group. Anyone who can open an unrestricted web service can see public rooms and their names.

### Try it at home

Install Node.js 24 LTS, open a terminal in the extracted folder and run `node server.mjs` or `npm start`. Open [localhost on port 3000](http://localhost:3000). Others on the same trusted Wi-Fi use the computer's local network address on port 3000. For example, a computer at `192.168.1.42` would use `http://192.168.1.42:3000`. The localhost address only works on the host machine.

For Docker, build with `docker build -t deadshift .` and run with `docker run --rm -p 3000:3000 -v deadshift-data:/data deadshift`. The container writes its database to the named volume.

The server honors `PORT` and defaults to 3000. By default it creates `deadshift.sqlite` in its working directory. Use a persistent writable path with `DEADSHIFT_DB` to change this. The server binds to all network interfaces. Run it on a trusted network or behind your chosen access controls. Do not commit the database.

### Publish the solo version on GitHub Pages

1. Extract the ZIP and upload the extracted files to a repository with `index.html` at the top level.
2. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, and save.
3. Open the address shown by Pages once it has deployed.

GitHub Pages only serves static files. The same repository can power a separate Node web service. Use the Node service's address for live gameplay, chat and shared scores.

## Playing together

- Pick a nickname, survivor and map in the main lobby. Choose **Parties** to see the current open parties on your server. Choose **Create party** and give yours a name. Public parties are open to anyone with access to that server. A private party's name is visible, and joining it requires the room password. Choose a new password just for the game.
- Two to four players can start a party run. Only the host can start it. Join before the host starts. Each player moves, aims, fires, dashes and casts their own special.
- Share HP, kills, run coins, weapon upgrades and perks. The host buys upgrades, places defenses, pauses and picks maps for the group. Each player receives the team's wave rewards on their own device.
- Press **/** or tap **Party chat** in the top right to read or write. Press **Enter** to send, **Esc** to close, or choose **Mute** in the open panel to hide incoming messages. Only current members can read recent messages. Use nicknames and keep personal information out of chat.
- Keep the host tab open and active. The host runs the simulation. If the host leaves, the team run ends. Start a new party for another run. Network lag affects guests. A guest can leave using the pause button.

## Sound settings

Use the gear icon in the main lobby or **Pause → Settings** during a run. The three sliders control the whole mix, shots and zombie voices. **Zombie voices → OFF** silences groans while keeping the rest of the audio. Use **Test shot** and **Test groan** to preview the mix. Each player has independent settings saved in their browser.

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

## Rewards and records

- The counter includes every zombie still to come. Reinforcements and splitters use that wave's fixed budget. A wave ends when the last enemy is defeated. Chain 12 quick kills for a burst that damages nearby enemies.
- Run coins buy defenses, stronger guns and perks. Prices increase with repeat purchases. Run coins and purchases reset on a new run.
- Every point on the trophy counter adds **one Win Coin** to your permanent balance. Kills, streaks and clearing waves all increase that counter. You keep the points earned before you were overrun or ended the run. Clearing wave 20 also adds a win.
- Select **Unlocks** in the lobby to preview new survivors, their specials and stats. The next unlock appears beside your progress. The results screen links straight to what you can afford.
- Choose **Unlocks → Cosmetic crates** to preview all seven crates. Each one includes the displayed gun skin, kill effect and pet. Choose any owned item to equip or remove it. Win Coins are earned exclusively through play.
- The upgrade from the old game checks up to five saved run scores once. It credits any difference above the Win Coins you already earned, including ones you spent. Older runs missing from the local record cannot be recovered this way.
- Open the podium icon for the highest wave, total kills, wins and total Win Coins earned. Choose **Join leaderboard** to share a nickname and these four totals with other players on this server. Choose **Remove my scores** to unlist. Personal records and star quests are under **Records & quests**.

## Saves, data and hosting limits

Win Coins, unlocks, settings, permanent star upgrades and records are saved in local browser storage for this game address and browser profile. Clearing browser storage, changing devices or using a different address can give you a different save. Keep using the same browser and address. Each trophy point is saved as you play. Spending Win Coins leaves your all-time leaderboard total unchanged. Runs do not resume after refreshing.

The server uses a random browser key to recognize players. It stores a hash of that key, opt-in scores, temporary room membership, salted party-password hashes, gameplay state and short party messages in SQLite. Chat shows up to 30 messages from the last 10 minutes. Stale rooms and old messages are purged when a party is created. This is a casual, host-simulated co-op game. Scores are client-reported. The included service has no account recovery, public chat moderation or competitive anti-cheat. For an open public community, add moderation, rate limits and server-side score verification first.

## Editing

The source is in `src/`. After editing it, run `python3 build.py` from this folder to regenerate `index.html`. Python 3 is needed only for rebuilding. The API logic is in `service.mjs`, the Node server in `server.mjs` and the database schema in `schema.sql`.

The game draws its art with Canvas and uses Web Audio for arcade effects and 24 recorded zombie sounds. See [audio credits](src/voices/CREDITS.md) for the three CC0 sound packs and the changes made. Jersey 10 is bundled under the SIL Open Font License in `src/OFL.txt`.
