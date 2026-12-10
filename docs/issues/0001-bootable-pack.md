# 0001 — Bootable pack

> Planned as GitHub issue #1 once the repo is pushed.

Build Saluki Blockware (SB), a NeoForge 1.21.1 modpack, in this folder, which is its pack repo.

## Goal

Get a pack that boots on NeoForge 1.21.1 and creates a test world. It needs the Core mods, the world-gen mods and the base performance stack, all distributed with packwiz. This is a test build. It isn't the official world, and nothing here is final.

## Fixed decisions (don't change these)

- **Namespace:** any KubeJS or asset namespace SB defines is `sbw`. Never `sb`, `cabin` or `forever`.
- **Commits:** Michael is the only author. No `Co-Authored-By` or "Generated with" lines in commits or PRs. This is set in a committed `.claude/settings.json` (the `attribution` setting) before the first commit.
- **Distribution:** packwiz. The repo holds `pack.toml`, `index.toml` and one `.pw.toml` per mod, and `index.toml` is the source of truth for the mod list. Players run a Prism instance whose pre-launch command is `"$INST_JAVA" -jar packwiz-installer-bootstrap.jar https://raw.githubusercontent.com/<owner>/saluki-blockware/main/pack.toml`, so every launch syncs to `main`. Use Modrinth sources where possible, and flag every CurseForge mod that blocks third-party downloads. Pin a NeoForge version, which can't auto-update for players.
- **Repo:** the public GitHub repo `Michael-Cullen/saluki-blockware`. Once pushed, `main` changes only by PR, merged after Michael playtests. Ask Michael before creating the GitHub repo or pushing anything. Until then, work locally with `git init` on `main`.

## Mods for this build

Add each mod with its required libraries. If a mod has no NeoForge 1.21.1 build, leave it out and report it. Don't swap in a substitute.

**Core:** Amendments, Rechiseled, Supplementaries, Controlling, Extreme Sound Muffler, Mouse Tweaks, Create, Create Aeronautics, Create: Enchantment Industry, Create: Rock & Stone (modrinth `create-rns`), Sable, Critters and Companions, Naturalist, Ribbits, Untitled Duck Mod, Aquaculture 2, Farmer's Delight, Iron's Arms 'n Artifice, Iron's Spells 'n Spellbooks, Jade, Jade Addons, KubeJS, KubeJS Create, LootJS, Neruina, spark, Distant Horizons, Sodium, Exposure, Exposure Polaroid, Field Guide, FTB Quests, FTB Teams, FTB XMod Compat, FTB Chunks, FTB Essentials (the FTB mods are on CurseForge, so confirm 1.21.1 builds and third-party download status), EMI, EMI Loot, EMI Ores, JEI (hidden, with its plugins showing in EMI), Not Enough Recipe Book, No Chat Reports, Simple Voice Chat, Sophisticated Backpacks, Sophisticated Storage, Sophisticated Storage Create Integration, Ad Astra, Applied Energistics 2, Friends For Life, Icy's Better Horses.

**World generation:** Biomes O' Plenty, Tectonic, Streams Reflowing, Geophilic (these four are the biome stack), TerraBlender, Biome Replacer, Lithostitched, Pufferfish's Biome Dither, Integrated Villages, Lootr, Structory: Towers, Dungeon Crawl, YUNG's Better Dungeons / Mineshafts / Strongholds / Desert Temples / Jungle Temples / Nether Fortresses / Ocean Monuments / Witch Huts / End Island, YUNG's Bridges, YUNG's Extras.

**Performance base:** Iris, Colorwheel, Lithium, ModernFix, Ferrite Core, ImmediatelyFast, EntityCulling. Don't add other performance mods yet.

Leave configs at their defaults. No world-gen tuning: that's a later design step.

## Steps

1. Set up the repo and packwiz (`pack.toml` for Minecraft 1.21.1 and a pinned NeoForge), then add the mods.
2. Write this brief as `docs/issues/0001-bootable-pack.md`.
3. Install the pack into a new, separate Prism instance named `SB dev`. Boot it, create a test world, and fly around enough to load terrain. Read `logs/latest.log` and fix any crashes or missing dependencies. Never touch other Prism instances.
4. Check the world gen: the overworld biomes come from BoP and Geophilic, the terrain is Tectonic's, rivers come from Streams Reflowing, and the structures spawn (`/locate structure` for a few of them). Record the seed.
5. Commit locally.

## Acceptance

- [ ] Pack installs through packwiz-installer with no manual downloads.
- [ ] `SB dev` boots to the title screen and creates a world with no crash.
- [ ] World-gen check done and the seed recorded.
- [ ] Local commit on `main`, authored by Michael only.
