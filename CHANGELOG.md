# The Hollow Crown · Playtester changelog

## v1.1.1 · Safer loot and a faster escape

[Play in your browser](https://nan3333.github.io/nethackfps2/) · [Download the offline game](https://github.com/nan3333/nethackfps2/releases/download/v1.1.1/NetHack-FPS-II-v1.1.1.html) · [Changes since v1.1.0](https://github.com/nan3333/nethackfps2/compare/v1.1.0...v1.1.1)

Look for **v1.1.1** on the title screen. To play offline, open the downloaded HTML file in a browser with WebGL 2. Your browser may keep separate saves for the website and each downloaded file.

### Loot and inventory

- **Picking up a weapon keeps your current weapon equipped.** Check for curses in your pack before choosing **Equip** or assigning a weapon to the first hotbar slot.
- Aim at gear on the ground to compare it with what you're wearing. Green **(+1)** and red **(-1)** show the difference in the main stat, including enchantments. Special abilities are separate.
- Press **I** and **right-click** an item to see its details and choose an action like **Eat**, **Drink**, **Read** or **Equip**. Use the arrow keys and Enter, or press **Escape** to dismiss the menu. The details stay visible and browsing costs no turns.

### Down in the dungeon

- Enemies can spot you up to **12 tiles** down an open hallway. Aim at a distant enemy to see its name and health. The reticle lights up when your weapon can reach it.
- Torchlight flickers across stone, shrines cast a golden glow and cool light filters down from above. Low mist drifts through the corridors. Walls and closed doors block the light.
- Claiming the crown starts the escape music at **128 BPM**. It speeds up with every floor you climb, reaching **172 BPM** at depth 1 on all three difficulties. Listen for extra drumbeats on the final stretch.

### A clearer view

- Empty hotbar slots shrink and fade during play, then expand as you fill them. The character screen keeps all ten slots full-size.
- Health and mana bars have new pixel-art frames. Status messages linger longer and fade more slowly.
- Enemy and boss labels have half-transparent backgrounds. Names and health bars stay fully visible.

### What to try

Can you spot a threat through the mist before it reaches you? Try comparing a weapon, picking it up and checking its details with a right-click. Your equipped weapon should stay put until you choose to switch.

For bug reports, include the title-screen version, browser, class, difficulty, seed and depth. The journal lists your seed.

## v1.1.0 · The Ranger and the Cinder King

[Play in your browser](https://nan3333.github.io/nethackfps2/) · [Changes since the previous published build](https://github.com/nan3333/nethackfps2/compare/cbad8ea...v1.1.0)

Look for **v1.1.0** at the bottom of the title screen. **Continue** keeps your run and your first five hotbar assignments. To try the Ranger, pick **Choose character** or **New descent**. Entering the Undercroft with a new character replaces your current run.

### Bows, blades and magic

- **The Ranger** starts with a Briar bow and has a hooded character model and new draw and release animations. Keep at least two tiles between you and your target for three extra damage per shot.
- **Any class can use bows.** Arrows are unlimited, but a miss still costs a turn. The Yew longbow rewards long shots and the Ember recurve ignites every third hit.
- **Three new weapons** give melee fighters more options. Reach across two tiles with the Gale pike, gain armor every third hit with the Sun crozier, or cast before striking with the Moon hook for bonus damage.
- **Three new spells** join the spellbook. Glass aegis absorbs damage, Sun lance pierces up to three enemies in a line, and Siphon steals health at close range.
- **Class balance** now rewards different rhythms. The Warden recovers mana by following a spell with a melee hit. The Hexblade trades health for stronger magic and faster mana recovery. The Reaver has the most health and heals every third melee weapon hit. Weapon damage, critical hits and spell power have also been retuned.

### The throne room and the escape

- **The Cinder King fights alone.** Watch for three new attacks. Each warning gives you one action to respond. At half health the King picks up the pace, and repeated freezes are less effective.
- **The fallen crown glows.** Pick it up to hear faster music and marching drums on every floor of the climb home.
- Spells have new casting and impact effects. A golden ward rises around you when a shrine grants its blessing.

### Controls and interface

- **Ten hotbar slots** replace five. Press **I** to equip a weapon in slot 1 and assign spells or items to slots 2 through 0. Press **H** to rebind keys. Reserved commands stay protected.
- **Escape** opens the pause menu and releases the cursor. **Resume** retries mouse capture if the browser blocks the first attempt. If prompted, click the dungeon to recapture without spending a turn.
- A slight walking bob can be switched off in **Controls**. Low health and poison now have distinct red and green warnings. Reduced motion keeps warnings steady and turns head bob off by default.
- The minimap moved to the lower right. A dim **H** sits below the zone name. Smaller health and zone panels, lighter borders, trimmed menu buttons and retro lettering leave more of the dungeon visible.

### What to try

Can you keep enemies at bow range without making melee feel unnecessary? Can you read the King's warnings in time? Does the first click on **Resume** restore mouse look?

For bug reports, include the title-screen version, browser, class, difficulty, seed and depth. The journal lists your seed.
