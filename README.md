# NetHack FPS II · The Hollow Crown

**[Play in your browser](https://nan3333.github.io/nethackfps2/)** · [Download v1.5.1 for offline play](https://github.com/nan3333/nethackfps2/releases/download/v1.5.1/NetHack-FPS-II-v1.5.1.html) · [Playtester changelog](CHANGELOG.md)

A browser-based roguelike with first- and third-person views built with Three.js and Web Audio. It follows [the original experiment](https://github.com/nan3333/nethackfps). The rules are an original implementation inspired by [NetHack's turn economy](https://github.com/NetHack/NetHack/blob/NetHack-5.0/src/allmain.c) and [Guidebook](https://github.com/NetHack/NetHack/blob/NetHack-5.0/doc/Guidebook.mn). This project is independent of the NetHack team and implements a subset of those concepts. It runs entirely in the browser.

## Screenshots

| The Hollow Crown · v1.5.1 | Character and spellbook |
| --- | --- |
| ![A Hollow Guard stands beside the title menu in the Frost Chapel](docs/screenshots/title.jpg) | ![The Warden in scale mail beside the backpack, spellbook and hotbar](docs/screenshots/character.jpg) |
| **The hound in the Pale Court** | **Lantern Trader in the Black Forge** |
| ![A Warden in Vault plate and a stray hound face an Ivory Masquer](docs/screenshots/hound.jpg) | ![The hooded trader holds a lantern in a torchlit forge](docs/screenshots/trader.jpg) |
| **Dodge roll · Frost Chapel** | **Lightning Bolt · Drowned Abbey** |
| ![A Warden rolls beneath a glowing dart fired by a rime moth](docs/screenshots/frost-chapel.jpg) | ![A Hexblade strikes a lantern maw with lightning while Aegis is active](docs/screenshots/lightning.jpg) |
| **Yew longbow · Clockwork Vault** | **Glass Aegis · Undercroft** |
| ![A Ranger aims a blue-tipped arrow at a brass sentinel between turning gears](docs/screenshots/clockwork.jpg) | ![A green shield of light surrounds the player’s hands as a frozen Hollow Guard blocks the way](docs/screenshots/aegis.jpg) |
| **Finding the Codex of embers** | **Learning Fireball** |
| ![A red spellbook floats in golden light above an open chest](docs/screenshots/treasure.jpg) | ![A flame rises from the pages of the open codex](docs/screenshots/reading.jpg) |

<details>
<summary>Show the final encounter and reward (spoilers)</summary>

| The Cinder King | The Hollow Crown |
| --- | --- |
| ![The Cinder King raises his serrated sword in the Throne of Ash](docs/screenshots/cinder-king.jpg) | ![Golden rays shine from the Crown under a red stone arch](docs/screenshots/crown.jpg) |

</details>

## Play locally

Open **play/NetHack FPS II.html** in a modern browser with WebGL 2. Double-clicking the project's **index.html** also opens this offline build. To generate or refresh it from a checkout, install Node 22.12 or newer and run `npm ci` followed by `npm run standalone`. Local saves depend on browser storage support for file URLs. Moving the file or switching to another browser or origin may start a different save.

For live source changes, run `npm run dev` and open the local URL it prints. The files in **dist/** require an HTTP server. Use `npm run preview` to serve them after a build.

The title screen fades to a different enemy and floor every 15 seconds. All nine enemies from the first four floors appear once in random order before the next shuffle. Move the pointer across the creature to shift the camera.

The title screen offers **Start playing** for a Warden run or **Choose character** to name a Warden, Hexblade, Ranger or Reaver and enter an optional numeric seed. With an existing save, **Continue** resumes the run and **New descent** opens character creation. Use the arrows around the class name or the left and right arrow keys to preview each class with its starting gear and stats. A new game opens with **The Buried Bells**, a short illustrated scroll explaining your mission. **Enter the Undercroft** begins the run and replaces any previous save. **Continue** skips the scroll. Press **P** in the dungeon to return to the title screen.

**Difficulty** is set in character creation. Start playing defaults to Normal. Continue keeps the saved difficulty. Saves from before the difficulty selector are labeled Classic. Their descent has fixed populations, and they get Normal-strength defenders on the return climb without extra patrols.

| Difficulty | Crown depth | Extra monsters at generation | Enemy HP | Patrol check | Maximum arrivals per floor |
| --- | --- | --- | --- | --- | --- |
| Normal | 8 | 0 | 100% | 45 turns | 2 |
| Veteran | 10 | 2 | 130% | 30 turns | 3 |
| Nightmare | 12 | 4 | 150% | 20 turns | 4 |

New enemies get 1 extra HP on depth 1, then 2 more per floor, with an additional point on entering the Black Forge and the Cinder Pits. The difficulty multiplier applies after these bonuses. Patrols and returning enemies follow the same curve. Already generated monsters keep their saved health.

The nine enemy types on depths 1–4 appear in their ordinary forms on the descent. Look for the Ember newt’s spotted, rust-colored back and amber eyes. From depth 5 onward, and on the climb home with the crown, these enemies take on more menacing forms. Backtracking before you take the crown keeps the ordinary forms on the first four floors.

On the descent, each floor tracks the turns you spend there, including return visits. A patrol check can send one enemy from an unoccupied tile four to seven squares away, out of sight and connected by an open route. When there's no suitable spot, the check is skipped. The first seven floors share the same layout and loot across difficulty levels for a given seed. Older runs that already generated the throne room keep it on depth 8. Other runs use the new route for their saved difficulty.

**High scores** lists the ten best finished runs in this browser. Earn 100 points per floor reached, 125 per character level gained, 40 per kill, one per gold held and 5,000 for returning the crown. Fewer turns win a tie.

**The descent.** Defeat the Cinder King on the final floor. The character selector and opening scroll show the Crown depth. Guards watch the exits from depth 4 until the final floor. The automap remembers visited tiles and opened doors. The journal records your seed and recent events.

**The Cinder King.** The King fights alone in an 11 × 11 throne room with four pillars. Each warning gives you one action. Step off the marked tile for Cinderfall to earn two free turns. If it hits you at range, the King can wind up Royal Charge on his next turn. Sidestep the gold line to send him crashing into a wall or pillar for a two-turn stun. Jump in place over Ash tide to gain one turn. At half health he casts more often. Hit him to break Soul tithe and stagger him for two turns before it drains health and mana.

The crown halves damage from the same spell on consecutive turns. Change attacks or spend a turn moving to restore full damage. While the King is stunned, repeated spells deal full damage. A freeze interrupts one turn, then he resists another freeze until the fourth turn. Look for the golden light of the dropped crown.

**Boss practice.** From the title screen, open **Choose character** or **New descent**. Select your class, difficulty and optional seed, then choose **Boss practice**. Start four tiles from the King at level 6, 7 or 8 depending on difficulty, with +2 starting gear and all spells learned. The exits are sealed. Claim the crown to finish. Press **P** and choose **Restart duel** to repeat the same fight. Practice leaves your saved descent and scores untouched. The title screen's **Changelog** also works offline.

**The escape.** Pick up the Hollow Crown and climb back to depth 1. Taking the crown starts the escape music at 128 BPM. Every floor you climb increases the tempo, reaching 172 BPM on depth 1. Take the up ladder there to win. Each upward trip with the crown replaces the enemies on the destination floor. Each climb adds one effective depth, reaching 15, 19 or 23 at the entrance. The first returning floor has nine defenders plus your difficulty bonus. Another defender joins every two floors, with more frequent patrols and one extra patrol slot per floor. Enemies start at least four tiles from the landing. Rooms, opened doors, loot, shops, spent altars and your hound carry over. Repeating a climb refreshes the enemies at the same strength.

**Homecoming.** The final ladder takes you to the town square, where the bells ring again. Your hero wears your armor, and any recruited hound comes home too. Press **Space**, **Enter**, **Escape** or the **Skip** button to jump to the results. The game records your score before the scene begins.

| Action | Control |
| --- | --- |
| Capture the mouse | Start or continue on desktop. Click the dungeon to recapture for free. |
| Look | Move the mouse without dragging or use the arrow keys |
| Zoom out to third person or in to first person | Mouse wheel down or up. Press V or tap the camera button in Character or Controls to toggle. |
| Orbit the hero in third person | Hold the right mouse button and move the mouse. Release to swing back behind your character. |
| Move and strafe | W A S D |
| Strike or fire a bow | Left click, 1 or walk into an enemy for a point-blank attack |
| Use slot 2 (lightning bolt or frost nova by default) | Right click or 2 |
| Cast lightning bolt even after learning frost nova | F |
| Jump in place for one turn | Space |
| Dodge in a direction | W, A, S or D + Space |
| Take, climb, open, trade, feed | E while standing on a tile or facing an adjacent one |
| Health, mana and bread by default | 3, 4, 5 |
| Five more hotbar slots, initially empty | 6, 7, 8, 9, 0 |
| Search for traps, wait | R, period |
| Character, map, journal, guide | I, M, J, H |
| Pause menu, sound, restart | Escape or P |
| Close a panel | Escape |

**Controls.** Tap the minimap at the bottom right or press **M** to see the full map. The **H** button below the zone name brightens on hover or focus. Press **H** or choose **Controls** to change any of the ten hotbar keys. The list excludes keys used by other commands. Choosing a key already on the bar swaps the two bindings. **Reset keys** restores 1 through 0 and leaves your items in place. You can also assign either mouse button to any slot, adjust sensitivity and turn off **Head bob**. These settings persist across runs in the same browser.

**Mouse look.** Escape releases the cursor and opens the pause menu. Resume requests mouse capture again if it was active. If the browser briefly blocks capture after Escape, the game retries once. If prompted, click the dungeon to recapture without using a turn. Browsers without pointer lock still allow camera movement within the window. Touch controls offer drag-to-look, turn buttons, stepping, attack, interaction and quick slots. Tap **H** to reach the pause menu on touchscreens.

**Character view.** Open **I** and drag the figure to see the back of your armor. The model wears your equipped weapon and armor. Equipping or removing gear takes one turn, and the sheet stays open unless you take damage. Scroll down for three third-person distances and up to return to first person. **V** toggles between first person and the last third-person distance. Hold the right mouse button to inspect your surroundings without turning your character. A quick right-click still activates its assigned slot. Zooming and orbiting cost no turns. The browser remembers your choice. The camera moves closer near walls and uses first person when space is too tight, while opening chests and during climbs.

**Backpack.** Press **I** and right-click an item for actions such as **Eat**, **Drink**, **Read** or **Equip**. Select an action with the mouse or use the arrow keys and Enter. Press **Escape** to dismiss the item menu and stay in the backpack. Opening the menu and inspecting items are free.

**Hotbar.** Drag an item or spell onto a slot, or select it and tap the slot. Equipping a weapon in the first slot costs one turn. Assigning spells, scrolls, wands, flasks or food to the other nine slots is free. For example, after reading the Codex of frost, assign Lightning bolt to **2** and Frost nova to **0** to keep both available. Press the displayed key, click the slot or use the bound mouse button. A count with × shows uses left. Spells show mana cost. Missing a target keeps your item. When you use, drop or sell the last one, its slots return to their defaults. On the live HUD, empty slots shrink to half size until filled. The character sheet always shows ten full-size slots. Assignments persist with your save. **Reset** on the character sheet restores the starting layout.

**Status effects.** Red edges warn at 30% health or less and pulse faster at 15%. Green edges indicate active poison damage. The label above the health bar shows turns remaining. With reduced motion enabled, the warnings stay steady and head bob defaults to off.

**Listening in the dark.** Stereo headphones help you locate creatures beside and behind you. Turn to follow the sound. Armor clanks, spiders skitter and bats beat their wings. Your ash hound growls when it spots an enemy within four tiles. Walls and shut doors muffle movement and calls. When a group advances, the mix favors nearby threats and enemies approaching from behind. Movement sounds follow turns. The wind, torch crackle and distant sounds of each floor continue while you stand still.

**Sound settings.** Choose **Sound** from the title screen or press **P** and choose **Sound** during a run. Adjust the master volume or use the nine individual sliders. **Music** controls the original score independently of **Ambience**. Each environment has its own instruments and melody, and tracks crossfade on the way between floors. Try lowering **Your steps** and **Ambience** to hear **Creature steps** more clearly. Each play button previews a category without spending a turn. **Mute all** keeps your mix, and **Reset** restores all sliders to 100%. Levels and mute are saved in this browser across runs.

**Combat cues.** Watch for a raised sword, a crouch before a bite, or a flier banking into a dive. A landed swing catches briefly as sparks fly and the creature recoils. Fast enemies can strike twice in one turn. These animations cost no extra turns.

**First encounter.** A Ranger can shoot the goblin immediately. With a melee weapon, step forward once, then strike until it falls. The entrance has gold to your right. The Glass saber is still a possible loot drop and the Hexblade’s starting weapon. Try ranged attacks before a fast enemy closes the gap.

**Travel.** Lanterns mark shafts with wooden or rope ladders. Stand on the opening or face it from the next tile and press **E**. The entire climb takes one turn.

**Dodge.** Press a movement key and Space together to roll up to two tiles in a single turn, or three as a Ranger. You can roll through enemies if there's an open tile beyond them within range. Walls and closed doors block your path. Stepping on a trap triggers it and stops you. A blocked dodge costs nothing. The four pips below your health refill over four turns. On touchscreens, use the bottom row of arrows to dodge left, forward, back or right.

**Incoming shots.** Salt revenants, forge automatons, rime moths and ash oracles can mark your tile. A glow and a warning signal that the shot arrives on the next turn. In a narrow hallway, face the shooter and press **W + Space** (⇡ on touchscreens) to roll forward under the shot. You can also move off the marked tile, kill the foe or freeze it. A jump in place leaves you exposed. Looking around or changing hotbar assignments is free.

**Learning spells.** Each newly generated floor has one codex in a room or a chest. Traders often stock a different one. Select **Read** in the backpack to learn the spell, gain two maximum mana and refill your mana. Watch the pages turn and the spell’s glowing symbol lift from the book. Reading takes one turn. Spare copies can be sold. Drag a learned spell onto any of slots 2 through 0. The Polar lens reduces all spell costs by one.

| Spell | Source | Base mana | Effect |
| --- | --- | ---: | --- |
| Lightning bolt | Starting spell | 4 | Strike one foe within six tiles. |
| Fireball | Codex of embers | 8 | Strike within six tiles and deal half damage to foes adjacent to the target. |
| Healing | Codex of life | 7 | Restore up to 10 HP. |
| Frost nova | Codex of frost, depth 2 onward | 7 | Freeze nearby foes for three turns. |
| Teleport | Codex of rifts, depth 3 onward | 6 | Blink up to five tiles forward, skipping enemies and traps. Walls and shut doors stop the blink. |
| Glass aegis | Codex of glass | 5 | Absorb up to nine damage from enemy attacks over four turns, including the casting turn. |
| Sun lance | Codex of dawn, depth 2 onward | 6 | Pierce up to three foes in a straight line within six tiles. |
| Siphon | Codex of thorns, depth 3 onward | 6 | Drain a foe within two tiles and recover up to five health. |

**Callings.** Wardens start with scale mail and recover three mana on their first melee hit after casting a spell. Hexblades hit hardest with magic and recover extra mana every four turns, but have the least health. Reavers have the most health and melee power. Every third melee hit with a weapon restores two health. Rangers start with a Briar bow, a leather coat, 22 health and 10 mana. Their arrows deal three extra damage when the target is at least two tiles away.

**Archery.** Aim at a visible enemy and use your weapon attack. Each shot costs one turn, even on a miss. Arrows are unlimited and cost no mana. The nearest foe in your aim takes the hit. Doors and walls block shots. Any class can wield a bow. Bows build their own weapon practice and benefit from shrine upgrades. Melee power and melee-only bonuses do not increase arrow damage.

| Bow | Range | Where to find it | Specialty |
| --- | ---: | --- | --- |
| Briar bow | 5 tiles | Ranger starting kit or any depth | Lightest bow at four weight |
| Yew longbow | 7 tiles | Depth 2 onward | Two extra damage at four tiles or more |
| Ember recurve | 4 tiles | Depth 4 onward | Four extra fire damage every third hit |

**Recovery.** A level gain restores up to five health and three mana per new character level. Rangers recover four health and three mana per level. Hexblades recover three health and five mana per level. Save a flask for longer fights. Altars still heal fully.

**Creatures.** Monsters can spot you up to 12 tiles away along a clear line of sight. Aim at a visible enemy within that distance to see its name and health. The reticle highlights only when your weapon can reach it. Beyond seven tiles, ducking around a corner breaks pursuit. Closer enemies can follow you around corners once alerted. Listen for the direction of growls, clicking and armor. Idle calls and motion cost no turns. The view dips slightly when facing a newt, spider or scorpion up close and eases off when you look up or down. The central room on each newly generated floor has a resident unique to that depth.

| Depth | Environment | Resident |
| --- | --- | --- |
| 1 | The Undercroft, with oak casks and garrison banners | Vault bat |
| 2 | Salt Catacombs, with shelves of skulls and salt veins | Salt revenant |
| 3 | The Black Forge, with glowing grilles and iron pipes | Forge automaton, resistant to physical damage |
| 4 | Frost Chapel, with blue glass, icicles and snow | Rime moth, vulnerable to embers |
| 5 | Drowned Abbey, with shallow water and hanging vines | Lantern maw, vulnerable to lightning |
| 6 | Cinder Pits, with fractured basalt and rising sparks | Brimstone scorpion, whose sting can poison you |
| 7 | The Pale Court, with marble floors and gilded mirrors | Ivory masquer, who steals gold you can recover on defeat |
| 8 on Veteran and Nightmare | Spore Gardens, with luminous mushroom clusters | Spore bloater, whose burst poisons its target |
| 9 on Veteran and Nightmare | Clockwork Vault, with brass gears and engraved dials | Brass sentinel, an owl that fires a sun lance |
| 10 on Nightmare | Amber Hive, with honeycomb walls and dripping wax | Amber hornet, a swift venomous flier |
| 11 on Nightmare | Starless Sea, with constellations and blue crystal spires | Abyssal ray, whose void pulse drains mana |
| 8 / 10 / 12 | Throne of Ash, with obsidian spires and burning crowns | Ash oracle, whose attacks drain mana |

**Ash hound.** The dungeon seed determines whether and where you meet the hound. Each floor from 3 through the throne room has a 25% chance until the first success. There is at most one encounter and some seeds have none. Bring bread or newt meat and press **E** to recruit it. For a test run, seed 16 puts the hound in the northwest of the Black Forge.

The first time you feed the hound, a scroll explains its orders. Choose **Give orders** or open **I** to set the hound to **Defensive** (recent attackers) or **Aggressive** (nearby foes). Changing orders is free. It wanders up to two tiles away while idle. It watches nearby enemies even on Defensive and turns to face its target when fighting. In combat it helps with a bite worth 2–4 damage at most once every two turns. Monsters still pursue you. The hound has no health bar and needs no care. Packing or releasing it takes a turn. It weighs zero and cannot attack while carried.

**Lantern trader.** Press **E** next to the trader. Choose **Buy** or **Sell**. Hover over an offer or focus it with Tab to preview the gold and weight change. Select an item to inspect it, then confirm the listed price to trade one item for one turn. Cancel or press Escape to go back for free. The amber diamond marks a specialty that does not appear in that floor’s original room loot. Traders also stock food, both flasks and a sanctuary scroll. The rest of their stock depends on the depth and seed. Unequip gear to sell it. The crown and the hound stay with you. A pearl is worth 15 gold.

**Time.** Looking and browsing are free. Hold **W** to walk continuously. Third person shows alternating footfalls, side steps, weapon-specific swings, thrusts and bow draws, spell gestures and the flask or meal in your free hand. Each tile still costs a turn. Movement, item use, trade and attacks give monsters time to act. Level-one carry limits are 46 for the Warden, 37 for the Hexblade, 43 for the Ranger and 52 for the Reaver. Each level adds one. Enemies act more often if you exceed your limit. The amber bread meter beneath mana shows hunger out of 350. At 40 or less, health regeneration stops. At zero, starvation costs one health each turn. Newt meat and bread restore hunger.

**Loot.** Face a chest and press **E** once. The latch releases, the lid opens and you collect the item in one turn. Open **I** to inspect a model, its weight and its effect. Aim at nearby gear to compare its main stat with the item you have equipped in that slot. Green **(+1)** means one point higher, red **(-1)** means one lower. This includes enchantments and excludes special abilities. A bonus on a ring adds melee damage. A bonus on a necklace restores that much extra mana every fourth turn. Found and purchased weapons go into your pack. Check for **Cursed** before choosing **Equip** or assigning a weapon to the first hotbar slot. You can drop a cursed weapon before equipping it. Use **Zap** for a one-use magical attack. Missing a target costs nothing.

**Special weapons.** Strike with the Gale pike to reach a foe two tiles away. The Sun crozier grants three armor for two turns on every third hit. The Moon hook deals four extra damage on the first hit after a mana spell.

Each newly generated depth has four signature finds. Three appear in rooms or chests and one is reserved for that floor’s trader. The longer routes mix earlier equipment into new sets. Saved levels retain their original items and unsold stock.

| Depth | Weapon | Armor | Ring | Magic |
| --- | --- | --- | --- | --- |
| 1 | Thief’s needle | Wayfarer coat | Coinkeeper | Seal of winds |
| 2 | Viper fang | Saltweave | Briar band | Grave bell |
| 3 | Kiln breaker | Boiler plate | Iron oath | Lodestone |
| 4 | Winter star | Rime mantle | Polar lens | Glacier spike |
| 5 | Tide fork | Pearl scales | Ebb ring | Storm coil |
| 6 | Cinder cleaver | Basalt cuirass | Ring of embers | Phoenix heart |
| 7 | Courtier’s foil | Masquerade | Watcher’s eye | Pale mirror |
| Spore Gardens | Viper fang | Masquerade | Briar band | Pale mirror |
| Clockwork Vault | Kiln breaker | Boiler plate | Iron oath | Storm coil |
| Amber Hive | Courtier’s foil | Rime mantle | Ring of embers | Seal of winds |
| Starless Sea | Tide fork | Pearl scales | Polar lens | Glacier spike |
| Throne of Ash | Dusk sickle | Eclipse harness | King’s pyre | Void star |

**Curses and blessings.** A cursed item can bind to its slot. A sanctuary scroll or altar removes the curse. A golden ward rises from the shrine as it restores health and mana, improves your equipped weapon and grants 15 turns of protection. The smoky vial has one effect per seed. Learn its identity by drinking one.

## Development

| Command | Result |
| --- | --- |
| `npm run dev` | Local Vite server |
| `npm test` | Engine, reachability and campaign tests |
| `npm run build` | Static site in `dist/` with relative URLs |
| `npm run preview` | Preview the static build |
| `npm run standalone` | Single offline HTML file in `play/` |
| `npm run smoke` | Rebuilds both versions and tests them in headless Edge. Pointer lock is simulated inside the test page so the desktop cursor stays free. Saves screenshots including a twelve-floor comparison in `test-output/depths.jpg`, plus rendered `sound-check.wav`, `creature-calls.wav`, stereo `approach.wav` and `dungeon-rooms.wav` previews under `test-output/`. |

The campaign simulation knows the map and uses the same action interface as the player. It tests 40 seeds per class. The Ranger favors bows at range and uses lightning at close quarters when mana allows. Its outcomes are useful for regression testing. Human play can differ considerably.

- `src/game.js` contains the serializable rules, procedural floors, visibility and monster decisions.
- `src/recordings.js`, `src/audio.js` and `src/music.js` load and mix the local [ElevenLabs sound effects and score](docs/audio-production.md). Both editions include the audio and need no API key.
- `src/view.js` translates events into scene changes and animations. The render loop interpolates movement without advancing turns.
- `src/art.js`, `src/themes.js`, `src/landmarks.js`, `src/locals.js`, `src/creatures.js`, `src/motion.js`, `src/models.js`, `src/relics.js`, `src/shaft.js`, `src/magic.js`, `src/dungeon.js`, `src/icons.js` and `src/audio.js` generate the textures, meshes, sprites, interface art and sound. The menus use [Jersey 15](https://github.com/scfried/soft-type-jersey), bundled locally under the [SIL Open Font License](public/Jersey-15-LICENSE.txt).
- `src/main.js`, `src/controls.js`, `src/ui.js` and `src/style.css` handle input, the HUD, menus and browser storage.

## Hosting

The [GitHub Pages workflow](.github/workflows/pages.yml) runs the tests, builds the game and publishes `dist/` to [GitHub Pages](https://nan3333.github.io/nethackfps2/) on each push to `main`. You can also run it manually from the Actions tab.
