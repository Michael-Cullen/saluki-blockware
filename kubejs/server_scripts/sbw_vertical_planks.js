// Quark has its vertical azalea and ancient planks the wrong way round: 3 azalea planks make the
// ancient ones, and each turns back into the other wood.
ServerEvents.recipes(event => {
  ['ancient', 'azalea'].forEach(wood => {
    const id = `quark:world/crafting/woodsets/${wood}/vertical_${wood}_planks`
    event.remove({ id: id })
    event.remove({ id: `${id}_revert` })
    event.shaped(`3x quark:vertical_${wood}_planks`, ['#', '#', '#'], { '#': `quark:${wood}_planks` }).id(`sbw:vertical_${wood}_planks`)
    event.shapeless(`quark:${wood}_planks`, [`quark:vertical_${wood}_planks`]).id(`sbw:${wood}_planks_from_vertical`)
  })
})
