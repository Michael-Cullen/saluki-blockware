// TFMG fireproof bricks come from ordinary brick blocks, because its fireclay doesn't generate
// (config/tfmg-common.toml). Whole blocks only: a recipe for single bricks would let clay in an
// automated line carry on past bricks to fireproof bricks.
ServerEvents.recipes(event => {
  // A blast furnace or a fan blowing through lava.
  event.blasting('tfmg:fireproof_bricks', 'minecraft:bricks').xp(0.1).id('sbw:blasting/fireproof_bricks')
  // The Casting Basin needs loose ones. TFMG already packs four back into a block.
  event.shapeless('4x tfmg:fireproof_brick', ['tfmg:fireproof_bricks']).id('sbw:fireproof_brick')
})
