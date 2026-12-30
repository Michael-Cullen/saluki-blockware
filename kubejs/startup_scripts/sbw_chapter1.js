// Chapter 1 items and blocks: a mechanism and a frame for each tier.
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
  // Ingredients with no function of their own. They drop themselves whatever breaks them.
  // Each is an open cage: a base and rails here, plus a rough outline of the parts inside.
  // The look is in assets/sbw/models/block/<name>_open.json. The boxes are only for walking and clicking.
  const frame = (id, label, sound) => {
    const parent = 'sbw:block/' + id + '_open'
    return event.create('sbw:' + id).displayName(label)
      .soundType(sound).hardness(1).resistance(6)
      .notSolid().opaque(false).fullBlock(false)
      // Without this, KubeJS draws the boxes below instead of the model. The item uses the same model.
      .modelGenerator(model => model.parent(parent))
      .box(0, 0, 0, 16, 2, 16)
      .box(0, 2, 0, 2, 16, 2).box(14, 2, 0, 16, 16, 2)
      .box(0, 2, 14, 2, 16, 16).box(14, 2, 14, 16, 16, 16)
      .box(0, 14, 2, 2, 16, 14).box(14, 14, 2, 16, 16, 14)
      .box(2, 15, 0, 14, 16, 2).box(2, 15, 14, 14, 16, 16)
  }

  // The parts inside. Players can still click blocks through the gaps.
  frame('andesite_frame', 'Andesite Frame', 'wood')
    .box(6.5, 2, 6.5, 9.5, 14, 9.5)
    .box(2.4, 6.5, 2.4, 13.6, 9.5, 13.6)
    .box(1.25, 6.875, 6.875, 14.75, 9.125, 9.125)
    .box(6.875, 6.875, 1.25, 9.125, 9.125, 14.75)
  frame('copper_frame', 'Copper Frame', 'copper')
    .box(2.5, 3, 4, 13.5, 11, 12)
    .box(0.5, 6, 7, 15.5, 8, 9)
    .box(5, 11, 6, 9, 13.5, 10)
    .box(4, 2, 5.5, 6, 3, 10.5).box(10, 2, 5.5, 12, 3, 10.5)
  frame('locomotive_frame', 'Locomotive Frame', 'metal')
    // Obsidian seats, the coil between them and the shaft end.
    .box(3.25, 2, 4.75, 12.75, 3.8, 11.25)
    .box(4.5, 2, 3.5, 11.5, 3.8, 12.5)
    .box(4.25, 3.8, 4.5, 11.75, 12.2, 11.5)
    .box(3.25, 12.2, 4.75, 12.75, 14, 11.25)
    .box(4.5, 12.2, 3.5, 11.5, 14, 12.5)
    .box(6.65, 14, 6.65, 9.35, 14.9, 9.35)
})
