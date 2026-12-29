// Chapter 1 items and blocks: a mechanism and a machine for each tier.
// Recipes are in server_scripts/sbw_chapter1.js.

StartupEvents.registry('item', event => {
  event.create('sbw:axial_mechanism').displayName('Axial Mechanism')
  event.create('sbw:hydraulic_mechanism').displayName('Hydraulic Mechanism')
  event.create('sbw:hardened_mechanism').displayName('Hardened Mechanism')

  // Only exist part-way along an assembly line.
  event.create('sbw:incomplete_axial_mechanism', 'create:sequenced_assembly').displayName('Incomplete Axial Mechanism')
  event.create('sbw:incomplete_hydraulic_mechanism', 'create:sequenced_assembly').displayName('Incomplete Hydraulic Mechanism')
  event.create('sbw:incomplete_hardened_mechanism', 'create:sequenced_assembly').displayName('Incomplete Hardened Mechanism')
})

StartupEvents.registry('block', event => {
  // Plain ingredients with no function. They drop themselves whatever breaks them.
  event.create('sbw:andesite_machine').displayName('Andesite Machine').soundType('wood').hardness(1).resistance(6)
  event.create('sbw:copper_machine').displayName('Copper Machine').soundType('copper').hardness(1).resistance(6)
  event.create('sbw:locomotive_machine').displayName('Locomotive Machine').soundType('metal').hardness(1).resistance(6)
})
