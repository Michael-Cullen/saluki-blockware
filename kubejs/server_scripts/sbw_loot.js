// Structure loot. Loot is rolled when a player first opens a chest, so this changes chests in
// worlds that already exist. Lootr gives every player their own roll.
//
// Tables live in kubejs/data/sbw/loot_table:
//   finds     the good find in the last chest of a hard place
//   homes     artifacts with a small chance in an easy place
//   bundles   small sets that start a branch
//   kits      bigger sets, used by the finds
//   themes    small pools, each about one part of the pack. The rest is built from these
//   supplies  what filler turns into: a mix of themes
// To add a coin, put it in themes/currency.json. Every chest below already rolls that table.

// ---- Numbers to tune ------------------------------------------------------
const LOOT = {
  // Share of filler stacks that become supplies. Metal, gear and food are never touched.
  swapChance: 0.5,

  // Food in village chests, for each player and village. Their total is picked between least and
  // most at the first chest. Chests then hold no more food once it is reached.
  //   perChest: chests are topped up to this until the player has had `least`
  //   biggest:  most food in one chest
  //   share:    instead of those two, each chest holds up to 1/share of what is left, rounded up.
  //             A total of 40 comes as 5, 5, 4, 4, 3, 3, 2, 2, 2, 2 and then single items
  small: { least: 16, most: 32, perChest: 4, biggest: 5 },
  large: { least: 32, most: 48, share: 8 },

  // Chance that a village chest which lost food to that limit gets seeds instead.
  seeds: 0.4,

  // Chance for each village chest of something from the village's own themes.
  smallTheme: 0.25, largeTheme: 0.12,

  // Chance for each village chest. A player gets each at most once per village.
  smallHat: 0.015, smallBundle: 0.03,
  largeHat: 0.005, largeBundle: 0.01
}

// ---- Filler ---------------------------------------------------------------
const FILLER = {}
;['bone', 'rotten_flesh', 'dead_bush', 'egg', 'stick', 'feather', 'flint', 'clay_ball', 'glass_bottle', 'brick',
  'spider_eye', 'cobweb', 'bowl', 'brown_mushroom', 'red_mushroom', 'paper', 'string', 'bone_meal',
  'charcoal', 'soul_sand', 'crimson_nylium', 'crimson_roots', 'crimson_fungus', 'bone_block',
  'soul_torch', 'candle', 'snowball'
].forEach(name => { FILLER['minecraft:' + name] = true })

const SWAPS = [
  { tables: /^dungeoncrawl:chests\/(stage_\d|supply|treasure)$/, into: 'sbw:supplies/dungeon' },
  { tables: /^betterstrongholds:chests\/(grand_library|library_md)$/, into: 'sbw:supplies/magic' },
  { tables: /^betterstrongholds:chests\//, into: 'sbw:supplies/dungeon' },
  { tables: /^irons_spellbooks:chests\/(catacombs\/|citadel\/rampart|filler_storage_loot$)/, into: 'sbw:supplies/magic' },
  { tables: /^betterfortresses:chests\/|^minecraft:chests\/(nether_bridge|bastion_)/, into: 'sbw:supplies/nether' },
  { tables: /^minecraft:chests\/ancient_city/, into: 'sbw:supplies/deep' }
]

// ---- Finds ----------------------------------------------------------------
// Each player gets one find per structure.
//   last:  the chests that hold it
//   after: for places where those can be missing, or that have no last chest:
//          the find is in this many-th chest instead, whichever comes first
const FINDS = [
  { at: ['dungeoncrawl:dungeon'], find: 'dungeon_crawl', last: ['dungeoncrawl:chests/treasure'], after: 30 },
  { at: ['betterstrongholds:stronghold'], find: 'stronghold', last: ['betterstrongholds:chests/treasure'], after: 30 },
  { at: ['irons_spellbooks:catacombs'], find: 'catacombs', last: ['irons_spellbooks:chests/catacombs/dead_king_vault'] },
  { at: ['betterfortresses:fortress'], find: 'nether_fortress', last: ['betterfortresses:chests/puzzle', 'betterfortresses:chests/worship'], after: 15 },
  { at: ['minecraft:bastion_remnant'], find: 'bastion', last: ['minecraft:chests/bastion_treasure'], after: 4 },
  { at: ['minecraft:ancient_city'], find: 'ancient_city', last: [], after: 6 },
  { at: ['irons_spellbooks:citadel'], find: 'citadel', last: ['irons_spellbooks:chests/citadel/citadel_vault'] },
  { at: ['minecraft:trial_chambers'], find: 'trial_chambers', last: ['minecraft:chests/trial_chambers/reward', 'minecraft:chests/trial_chambers/reward_ominous'] },
  { at: ['minecraft:end_city'], find: 'end_city', last: ['minecraft:chests/end_city_treasure'] },
  { at: ['betterdeserttemples:desert_temple'], find: 'desert_temple', last: ['betterdeserttemples:chests/pharaoh_hidden'] },
  { at: ['betterjungletemples:jungle_temple'], find: 'jungle_temple', last: ['betterjungletemples:chests/treasure'] },
  { at: ['betteroceanmonuments:ocean_monument'], find: 'ocean_monument', last: ['betteroceanmonuments:chests/upper_side_chamber'] },
  { at: ['betterdungeons:skeleton_dungeon'], find: 'skeleton_dungeon', last: ['betterdungeons:skeleton_dungeon/chests/middle'], after: 12 },
  { at: ['betterdungeons:zombie_dungeon'], find: 'zombie_dungeon', last: ['betterdungeons:zombie_dungeon/chests/special'], after: 20 },
  { at: ['betterdungeons:spider_dungeon'], find: 'spider_dungeon', last: ['betterdungeons:spider_dungeon/chests/egg_room'] },
  { at: ['irons_spellbooks:ice_spider_den'], find: 'ice_spider_den', last: ['irons_spellbooks:chests/ice_spider_den/basement'] },
  { at: ['irons_spellbooks:mountain_tower'], find: 'mountain_tower', last: ['irons_spellbooks:chests/mountain_tower/mountain_tower'] },
  { at: ['irons_spellbooks:impaled_icebreaker'], find: 'icebreaker', last: ['irons_spellbooks:chests/impaled_icebreaker/captain_quarters'] },
  { at: ['irons_spellbooks:pyromancer_tower'], find: 'pyromancer_tower', last: ['irons_spellbooks:chests/pyromancer_tower/burnt_chest', 'irons_spellbooks:chests/pyromancer_tower/fire_ale_trove'] },
  { at: ['irons_spellbooks:evoker_fort'], find: 'evoker_fort', last: ['irons_spellbooks:chests/evoker_fort'] },
  { at: ['irons_spellbooks:ancient_battleground'], find: 'battleground', last: ['irons_spellbooks:chests/battleground/burial_loot'], after: 3 },
  { at: ['structory_towers:nether/warped_outpost'], find: 'warped_outpost', last: ['structory_towers:top/warped_top'] },
  { at: ['structory_towers:nether/strange_outpost'], find: 'strange_outpost', last: ['structory_towers:top/strange_top'] },
  { at: ['structory_towers:sacred_relic_temple'], find: 'sacred_relic_temple', last: ['structory_towers:top/sacred_temple_top'] },
  { at: ['minecraft:pillager_outpost'], find: 'pillager_outpost', last: ['minecraft:chests/pillager_outpost'] },
  { at: ['supplementaries:galleon'], find: 'galleon', last: ['supplementaries:loot/galleon/safe'] },
  { at: ['minecraft:mansion'], find: 'mansion', last: [], after: 1 }
]

// ---- Places ---------------------------------------------------------------
// in:     only these chests. All of the structure's chests if left out.
// once:   table and chance for each chest, at most once per player and structure
// themes: theme and chance for each chest
const TOWER = 'structory_towers:'
const PLACES = [
  { at: ['minecraft:igloo'], once: { 'homes/igloo': 0.35, 'bundles/photography': 0.2 }, themes: { photography: 0.3, light: 0.3 } },
  { at: ['minecraft:buried_treasure'], once: { 'homes/buried_treasure': 0.35 }, themes: { decoration: 0.25 } },
  { at: ['minecraft:shipwreck', 'minecraft:shipwreck_beached'], in: ['minecraft:chests/shipwreck_treasure'], once: { 'homes/shipwreck': 0.25 } },
  { at: ['minecraft:shipwreck', 'minecraft:shipwreck_beached'], in: ['minecraft:chests/shipwreck_supply'], once: { 'bundles/fishing': 0.15 }, themes: { fishing: 0.35, military: 0.15 } },
  { at: ['minecraft:shipwreck', 'minecraft:shipwreck_beached'], in: ['minecraft:chests/shipwreck_map'], themes: { decoration: 0.3, explorer: 0.2 } },
  { at: ['betterwitchhuts:witch_hut', 'betterwitchhuts:witch_circle', 'irons_spellbooks:mangrove_hut'], once: { 'homes/witch_hut': 0.3, 'bundles/magic': 0.3 }, themes: { magic: 0.3, light: 0.2 } },
  { at: ['minecraft:ruined_portal', 'minecraft:ruined_portal_desert', 'minecraft:ruined_portal_jungle', 'minecraft:ruined_portal_mountain', 'minecraft:ruined_portal_nether', 'minecraft:ruined_portal_ocean', 'minecraft:ruined_portal_swamp'], once: { 'homes/ruined_portal': 0.2 }, themes: { military: 0.1, nether: 0.15 } },
  { at: ['minecraft:ocean_ruin_warm'], in: ['minecraft:chests/underwater_ruin_big'], once: { 'homes/ocean_ruin': 0.2 } },
  { at: ['minecraft:ocean_ruin_warm', 'minecraft:ocean_ruin_cold'], themes: { fishing: 0.25 } },

  { at: [TOWER + 'engineer_tower'], in: [TOWER + 'top/workshop_top'], once: { 'homes/engineer_tower': 0.35, 'bundles/flight': 0.2 } },
  { at: [TOWER + 'farmer_outpost'], in: [TOWER + 'top/farm_top'], once: { 'homes/farmer_outpost': 0.35, 'bundles/farming': 0.3 } },
  { at: [TOWER + 'foraging_outpost'], in: [TOWER + 'top/forager_top'], once: { 'bundles/wildlife': 0.4 } },
  { at: [TOWER + 'lighthouse'], in: [TOWER + 'top/lighthouse_top'], once: { 'bundles/photography': 0.25 } },
  { at: [TOWER + 'nomad_outpost'], in: [TOWER + 'top/nomad_top'], once: { 'bundles/travel': 0.4 } },
  { at: [TOWER + 'wizard_tower'], in: [TOWER + 'top/wizard_top'], once: { 'bundles/magic': 0.4 } },
  { at: [TOWER + 'ancient_temple'], in: [TOWER + 'top/dark_top'], once: { 'homes/ancient_temple': 0.35 } },
  { at: [TOWER + 'engineer_tower'], themes: { contraptions: 0.35, airships: 0.2 } },
  { at: [TOWER + 'farmer_outpost'], themes: { seeds: 0.4 } },
  { at: [TOWER + 'foraging_outpost'], themes: { seeds: 0.15, wildlife: 0.2 } },
  { at: [TOWER + 'lighthouse'], themes: { light: 0.3, photography: 0.2 } },
  { at: [TOWER + 'nomad_outpost'], themes: { backpacks: 0.15, horses: 0.15, explorer: 0.15 } },
  { at: [TOWER + 'quarter_outpost'], themes: { backpacks: 0.15, decoration: 0.2 } },
  { at: [TOWER + 'wizard_tower', TOWER + 'ancient_temple'], themes: { magic: 0.3 } },
  { at: [TOWER + 'mirage_outpost', TOWER + 'small_firetower', TOWER + 'taiga_outpost'], themes: { photography: 0.2, light: 0.2 } },
  { at: [TOWER + 'ocean_pillar', TOWER + 'overgrown_mangrove'], themes: { fishing: 0.3 } },
  { at: [TOWER + 'pillager_lookout'], themes: { military: 0.35, photography: 0.15 } },

  { at: ['minecraft:pillager_outpost'], themes: { military: 0.6, horses: 0.35 } },
  { at: ['minecraft:mansion'], themes: { decoration: 0.25, light: 0.25 } },
  { at: ['supplementaries:galleon'], themes: { military: 0.4, decoration: 0.2 } },
  { at: ['irons_spellbooks:impaled_icebreaker'], themes: { fishing: 0.3 } },
  { at: ['irons_spellbooks:mountain_tower'], themes: { airships: 0.4 } },
  { at: ['betterdungeons:skeleton_dungeon'], themes: { military: 0.12 } },
  { at: ['betterdungeons:zombie_dungeon'], themes: { kitchen: 0.08, light: 0.08 } },
  { at: ['dungeoncrawl:dungeon'], in: ['dungeoncrawl:chests/stage_1', 'dungeoncrawl:chests/stage_2'], once: { 'bundles/dungeon': 0.02 } },
  { at: ['ribbits:ribbit_village'], in: ['ribbits:chests/fisherman_main', 'ribbits:chests/fisherman_storage'], once: { 'homes/ribbit_village': 0.02, 'bundles/fishing': 0.03 } }
]
;['acacia', 'desert', 'dripstone', 'ice', 'jungle', 'lush', 'mesa', 'mushroom', 'oak', 'overgrown', 'red_desert', 'spruce', 'spruce_snowy'].forEach(wood => {
  PLACES.push({ at: ['bettermineshafts:mineshaft_' + wood], in: ['minecraft:chests/abandoned_mineshaft'], once: { 'homes/mineshaft': 0.1, 'bundles/any': 0.05 }, themes: { contraptions: 0.2, light: 0.15 } })
})

// Dig sites. The find replaces what the block held.
const DIGS = {
  'minecraft:archaeology/desert_well': { table: 'homes/desert_well', chance: 0.15 },
  'minecraft:archaeology/ocean_ruin_warm': { table: 'homes/ocean_ruin', chance: 0.05 }
}

// ---- Villages -------------------------------------------------------------
// themes: what its chests may have a little of. bundle: its starter set, or any of them if left out.
const VILLAGES = {
  'integrated_villages:airship_village': { size: 'large', bundle: 'flight', themes: ['airships', 'airships', 'explorer', 'photography'] },
  'integrated_villages:mangrove_village': { size: 'large', bundle: 'fishing', themes: ['fishing', 'light', 'wildlife'] },
  'integrated_villages:mediterranean_village': { size: 'large', bundle: 'farming', themes: ['decoration', 'kitchen', 'photography'] },
  'integrated_villages:mossy_mounds': { size: 'large', bundle: 'wildlife', themes: ['light', 'decoration', 'wildlife'] },
  'integrated_villages:oasis_village': { size: 'large', bundle: 'travel', themes: ['explorer', 'backpacks', 'light'] },
  'integrated_villages:pirate_village': { size: 'large', bundle: 'guns', themes: ['military', 'fishing', 'explorer'] },
  'integrated_villages:sunken_village': { size: 'large', bundle: 'magic', themes: ['magic', 'fishing', 'light'] },
  'integrated_villages:cabin_village': { size: 'small', bundle: 'wildlife', themes: ['wildlife', 'light', 'horses'] },
  'integrated_villages:clockwork_village': { size: 'small', bundle: 'photography', themes: ['contraptions', 'airships', 'decoration'] },
  'integrated_villages:kutcha_village': { size: 'small', bundle: 'travel', themes: ['explorer', 'decoration', 'horses'] },
  'integrated_villages:marketstead_village': { size: 'small', themes: ['kitchen', 'backpacks', 'decoration'] },
  'integrated_villages:quark/minka_village': { size: 'small', bundle: 'photography', themes: ['decoration', 'light', 'photography'] },
  'integrated_villages:tavern_village': { size: 'small', hat: 'tavern', themes: ['kitchen', 'decoration', 'horses'] },
  'ribbits:ribbit_village': { size: 'small', topUp: 'minecraft:dried_kelp', ownFinds: true, themes: ['fishing', 'light'] }
}

// Not counted as village food: things nobody wants to eat, and golden apples, which are treasure.
const NOT_FOOD = {
  'minecraft:rotten_flesh': true, 'minecraft:spider_eye': true, 'minecraft:poisonous_potato': true,
  'minecraft:golden_apple': true, 'minecraft:enchanted_golden_apple': true
}

// ---- How it works ---------------------------------------------------------
const $LootFood = Java.loadClass('net.minecraft.core.component.DataComponents').FOOD
const $LootRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
const $LootSectionPos = Java.loadClass('net.minecraft.core.SectionPos')
const $LootBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

const SITES = {}
const addSite = (id, kind, rule) => {
  if (!SITES[id]) SITES[id] = { finds: [], places: [], village: null }
  if (kind == 'village') SITES[id].village = rule
  else SITES[id][kind].push(rule)
}
FINDS.forEach(rule => rule.at.forEach(id => addSite(id, 'finds', rule)))
PLACES.forEach(rule => rule.at.forEach(id => addSite(id, 'places', rule)))
Object.keys(VILLAGES).forEach(id => addSite(id, 'village', VILLAGES[id]))

const isVillageFood = stack => {
  const id = String(stack.id)
  return !NOT_FOOD[id] && (id == 'minecraft:cake' || stack.has($LootFood))
}

const give = (bucket, table) => bucket.addEntry(LootEntry.reference('sbw:' + table))

// These are recorded at one height and then built at another, so only their sides are checked.
const ANY_HEIGHT = ['minecraft:igloo', 'minecraft:buried_treasure', 'minecraft:shipwreck', 'minecraft:shipwreck_beached', 'minecraft:ocean_ruin_warm', 'minecraft:ocean_ruin_cold']
const startOver = (manager, pos, structure) => {
  let found = null
  manager['startsForStructure(net.minecraft.core.SectionPos,net.minecraft.world.level.levelgen.structure.Structure)']($LootSectionPos.of(pos), structure).forEach(start => {
    const box = start.getBoundingBox()
    if (pos.x >= box.minX() && pos.x <= box.maxX() && pos.z >= box.minZ() && pos.z <= box.maxZ()) found = start
  })
  return found
}

// The structures with a rule that this position is inside: [{ rules, key }]. The key is the same
// for every chest of one structure and different for the next one of its kind.
const sitesAt = context => {
  const found = []
  if (!context.position) return found
  const pos = $LootBlockPos.containing(context.position)
  const manager = context.level.structureManager()
  const registry = context.level.registryAccess().registryOrThrow($LootRegistries.STRUCTURE)
  const structures = manager.getAllStructuresAt(pos).keySet().iterator()
  // KubeJS stops with an error on a const inside a loop, so these are declared outside.
  let structure, id, start
  while (structures.hasNext()) {
    structure = structures.next()
    id = String(registry.getKey(structure))
    if (!SITES[id]) continue
    start = ANY_HEIGHT.includes(id) ? startOver(manager, pos, structure) : manager.getStructureAt(pos, structure)
    if (start && start.isValid()) found.push({ rules: SITES[id], key: id + '@' + start.chunkPos.x + ',' + start.chunkPos.z })
  }
  return found
}

// What this player has had from this structure. Without a player nothing is remembered.
const memoryOf = (context, key) => {
  const entity = context.entity
  if (!entity || !entity.isPlayer()) return null
  const saved = context.level.server.persistentData
  if (!saved.contains('sbwLoot')) saved.put('sbwLoot', NBT.compoundTag())
  const all = saved.getCompound('sbwLoot')
  const name = String(entity.uuid) + '/' + key
  if (!all.contains(name)) all.put(name, NBT.compoundTag())
  return all.getCompound(name)
}

const swapFiller = (context, bucket, table) => {
  const swap = SWAPS.find(rule => rule.tables.test(table))
  if (!swap) return
  let swapped = 0
  const stacks = bucket.iterator()
  while (stacks.hasNext()) {
    if (FILLER[String(stacks.next().id)] && context.random.nextFloat() < LOOT.swapChance) {
      stacks.remove()
      swapped++
    }
  }
  for (let i = 0; i < swapped; i++) bucket.addEntry(LootEntry.reference(swap.into))
}

const giveFind = (bucket, table, rule, memory) => {
  if (!memory) {
    if (rule.last.includes(table)) give(bucket, 'finds/' + rule.find)
    return
  }
  if (memory.getBoolean('find')) return
  const opened = memory.getInt('chests') + 1
  memory.putInt('chests', opened)
  if (!rule.last.includes(table) && !(rule.after && opened >= rule.after)) return
  memory.putBoolean('find', true)
  give(bucket, 'finds/' + rule.find)
}

const giveByChance = (context, bucket, table, chance, memory) => {
  if (memory && memory.getBoolean(table)) return
  if (context.random.nextFloat() >= chance) return
  if (memory) memory.putBoolean(table, true)
  give(bucket, table)
}

const limitFood = (context, bucket, village, memory) => {
  const limit = LOOT[village.size]
  if (memory && !memory.contains('total')) {
    memory.putInt('total', limit.least + Math.floor(context.random.nextFloat() * (limit.most - limit.least + 1)))
  }
  const had = memory ? memory.getInt('food') : limit.least
  const left = (memory ? memory.getInt('total') : limit.most) - had
  const room = limit.share ? Math.ceil(left / limit.share) : Math.min(limit.biggest, left)
  const topUp = limit.share ? room : Math.min(limit.perChest, room)
  let kept = 0
  let lost = false
  const stacks = bucket.iterator()
  let stack, keep
  while (stacks.hasNext()) {
    stack = stacks.next()
    if (!isVillageFood(stack)) continue
    keep = Math.min(stack.count, room - kept)
    if (keep <= 0) {
      stacks.remove()
      lost = true
      continue
    }
    stack.count = keep
    kept += keep
  }
  if (had < limit.least && kept < topUp) {
    const extra = topUp - kept
    if (extra > 0) {
      bucket.addItem(Item.of(village.topUp || 'minecraft:bread', extra))
      kept += extra
    }
  }
  if (memory) memory.putInt('food', had + kept)
  // The odd potato, bean or berry in here is for planting, so they don't count.
  if (lost && context.random.nextFloat() < LOOT.seeds) give(bucket, 'themes/seeds')
}

const visitVillage = (context, bucket, village, memory) => {
  if (context.random.nextFloat() < LOOT[village.size + 'Theme']) {
    give(bucket, 'themes/' + village.themes[Math.floor(context.random.nextFloat() * village.themes.length)])
  }
  if (!village.ownFinds) {
    giveByChance(context, bucket, 'homes/' + (village.hat || 'village'), LOOT[village.size + 'Hat'], memory)
    giveByChance(context, bucket, 'bundles/' + (village.bundle || 'any'), LOOT[village.size + 'Bundle'], memory)
  }
}

LootJS.modifiers(event => {
  // Artifacts adds its items to vanilla chests, dig sites and cows. Every home is listed here instead.
  event.removeGlobalModifiers(/artifacts:inject\/.*/)

  event.addTableModifier(/.*:(.*\/)?chests\/.*/, /structory_towers:(top|basic)\/.*/, /supplementaries:loot\/galleon\/.*/).customAction((context, bucket) => {
    const table = String(context.id)
    swapFiller(context, bucket, table)
    sitesAt(context).forEach(site => {
      const memory = memoryOf(context, site.key)
      const village = site.rules.village
      if (village) limitFood(context, bucket, village, memory)
      if (village) visitVillage(context, bucket, village, memory)
      site.rules.finds.forEach(rule => giveFind(bucket, table, rule, memory))
      site.rules.places.forEach(rule => {
        if (rule.in && !rule.in.includes(table)) return
        if (rule.once) Object.keys(rule.once).forEach(name => giveByChance(context, bucket, name, rule.once[name], memory))
        if (rule.themes) Object.keys(rule.themes).forEach(name => giveByChance(context, bucket, 'themes/' + name, rule.themes[name], null))
      })
      give(bucket, 'themes/currency')
    })
  })

  Object.keys(DIGS).forEach(table => {
    event.addTableModifier(table).customAction((context, bucket) => {
      if (context.random.nextFloat() >= DIGS[table].chance) return
      bucket.clear()
      give(bucket, DIGS[table].table)
    })
  })
})

// ---- Artifacts left out ---------------------------------------------------
// Endless food, and copies of what diving gear, a spell ring and a backpack magnet do.
// config/artifacts/items.toml keeps them out of every loot table.
const CUT_ARTIFACTS = ['everlasting_beef', 'eternal_steak', 'snorkel', 'charm_of_sinking', 'scarf_of_invisibility', 'universal_attractor']

ServerEvents.recipes(event => {
  CUT_ARTIFACTS.forEach(name => event.remove({ output: 'artifacts:' + name }))
})

ServerEvents.tags('item', event => {
  event.add('c:hidden_from_recipe_viewers', CUT_ARTIFACTS.map(name => 'artifacts:' + name))
})
