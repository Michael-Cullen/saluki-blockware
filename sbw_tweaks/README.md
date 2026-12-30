# sbw_tweaks

Saluki Blockware's own small mod. It is source for the pack, not part of it: `.packwizignore` keeps this folder from players, who only get the built jar in `mods/`.

**What it does:**

- Applied Energistics 2 meteorites hold plain certus quartz blocks where AE2 would place budding certus quartz. Only newly generated chunks are affected.
- The Farmer's Delight Cooking Pot is the only screen with a recipe book. This needs both files in `config/nerb/`: `client.yaml` lets recipe books work at all, and `server.yaml` lists the recipes players can unlock. A Cooking Pot recipe added with an ID outside `farmersdelight:cooking/` must be added to that list, and needs an advancement that unlocks it.
- Streams Reflowing's waterfalls fade to silence 4 blocks away. Its `sounds.json` can't do this, because the sounds play with attenuation off. Players can change `waterfallSoundRange` in `config/sbw_tweaks-client.toml`. Its other stream sounds are left alone.
- Players who already have an `options.txt` get the pack's key layout once, at launch. Only keys still on their mod's own default change, and `keyLayoutApplied` in `config/sbw_tweaks-client.toml` records that it ran. The layout itself is `kubejs/config/defaultoptions.txt`, which KubeJS copies for players with no `options.txt`. That file takes no comments.
- Mods can safely mark blocks as flammable, or say what a dispenser does with an item, at the same time while the game loads. Without this, two mods doing it at once could stop the game or server from starting.

## Build

From this folder, with any JDK 17 or newer (Gradle downloads the JDK 21 it compiles with):

```
./gradlew installToPack
cd .. && packwiz refresh
```

`installToPack` replaces the old `mods/sbw_tweaks-*.jar`. Raise `mod_version` in `gradle.properties` for each change. When the pack's AE2 or NeoForge version changes, update it there too, and check that `MeteoritePlacer.getQuartzBudList` still exists in AE2's source. Do the same for Farmer's Delight and `CookingPotRecipeBookComponent`. After a Streams Reflowing update, check that its waterfall sound names still start with `waterfall_`.
