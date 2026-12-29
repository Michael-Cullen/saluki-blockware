// What Rock & Stone miners get from the deposits it has no recipe for.
const SULFUR_CHANCE = 1 // guess: one sulfur every time. Crushing it gives about 0.3 dust.

ServerEvents.recipes(event => {
  event.custom({
    type: 'create_rns:mining',
    dimension: 'minecraft:the_nether',
    deposit_block: 'sbw:sulfur_deposit_block',
    // How much each block holds, the same as quartz. Unused while deposits are infinite.
    durability: { core: 200000, edge: 75000, random_spread: 0.2 },
    replace_when_depleted: 'create_rns:depleted_deposit_block',
    yields: [{ chance: SULFUR_CHANCE, items: [{ item: 'tfmg:sulfur' }], catalysts: ['create_rns:overclock'] }]
  }).id('sbw:mining/nether_sulfur')

  // Rock & Stone ships a lapis deposit without a recipe. Same chances as its coal: guess.
  event.custom({
    type: 'create_rns:mining',
    deposit_block: 'create_rns:lapis_deposit_block',
    durability: { core: 200000, edge: 75000, random_spread: 0.2 },
    replace_when_depleted: 'create_rns:depleted_deposit_block',
    yields: [
      { items: [{ item: 'minecraft:cobblestone' }] },
      { chance: 0.5, items: [{ item: 'minecraft:lapis_lazuli' }], catalysts: ['create_rns:overclock'] },
      { chance: 0.5, items: [{ item: 'minecraft:lapis_lazuli' }], catalysts: ['create_rns:faint_resonance', 'create_rns:overclock'] },
      { chance: 0.05, items: [{ item: 'minecraft:lapis_block' }], catalysts: ['create_rns:resonance', 'create_rns:overclock'] }
    ]
  }).id('sbw:mining/lapis')
})
