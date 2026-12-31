// Any 8 planks make the ordinary chest. Quark would make a wood-coloured one from 8 of a kind,
// so those become decoration instead. Its Variant Chests switch stays on (config/quark-common.toml):
// turning it off would remove coloured chests that are already placed.
ServerEvents.recipes(event => {
  const quarkWoods = ['ancient', 'blossom'] // the pack turns Quark's azalea wood off
  const vanillaWoods = [
    'acacia', 'bamboo', 'birch', 'cherry', 'crimson', 'dark_oak',
    'jungle', 'mangrove', 'oak', 'spruce', 'warped'
  ]

  // Quark's recipes for 8 matching planks and 8 matching logs.
  vanillaWoods.forEach(wood => {
    event.remove({ id: `quark:building/crafting/chests/${wood}_chest` })
    event.remove({ id: `quark:building/chests/${wood}_chest_wood` })
  })
  quarkWoods.forEach(wood => {
    event.remove({ id: `quark:world/crafting/woodsets/${wood}/${wood}_chest` })
    event.remove({ id: `quark:world/crafting/woodsets/${wood}/${wood}_chest_wood` })
  })
  // And for mixed ones, which skip 8 of a kind. The recipes below cover both.
  event.remove({ id: 'quark:building/crafting/chests/mixed_chest' })
  event.remove({ id: 'quark:building/crafting/chests/mixed_chest_wood' })

  // Quark blocks the vanilla recipe while Variant Chests is on, so the pack needs its own.
  // TFMG's hardened planks lack the usual tag.
  event.shaped('minecraft:chest', ['###', '# #', '###'], { '#': ['#minecraft:planks', 'tfmg:hardened_planks'] }).id('sbw:chest_from_planks')

  // Ad Astra leaves some of its logs out of the usual tag.
  const logs = [
    '#minecraft:logs', 'ad_astra:aeronos_stem', 'ad_astra:strophar_stem', 'ad_astra:stripped_glacian_log'
  ]
  event.shaped('4x minecraft:chest', ['###', '# #', '###'], { '#': logs }).id('sbw:chest_from_logs')
  // A block of bamboo only holds 2 planks, so 8 make half as many.
  event.shaped('2x minecraft:chest', ['###', '# #', '###'], { '#': '#minecraft:bamboo_blocks' }).id('sbw:chest_from_bamboo_blocks')

  // With a tripwire hook, a coloured chest matches both its own trapped chest and this recipe.
  // Quark's vanilla_trapped_chest still makes the ordinary one, from the ordinary chest only.
  event.remove({ id: 'minecraft:trapped_chest' })

  // Coloured chests are for decoration: a chest and one matching plank. Quark turns them back.
  vanillaWoods.forEach(wood => {
    event.shapeless(`quark:${wood}_chest`, ['minecraft:chest', `minecraft:${wood}_planks`]).id(`sbw:${wood}_chest`)
  })
  quarkWoods.forEach(wood => {
    event.shapeless(`quark:${wood}_chest`, ['minecraft:chest', `quark:${wood}_planks`]).id(`sbw:${wood}_chest`)
  })
})
