// Chapter 1: Axial -> Andesite Machine, Hydraulic -> Copper Machine,
// Hardened -> Locomotive Machine.

// ---- Numbers to tune ------------------------------------------------------
const CH1 = {
  // Andesite alloy
  alloyByHand: 2,           // from 2 algal bricks + 2 andesite
  alloyFromMixer: 2,        // from 1 algal brick + 1 andesite

  // Mechanisms made per craft, by hand and on the line
  axialMade: 1,
  hydraulicMade: 1,
  hardenedMade: 1,

  // Latex (mB) per rubber sheet. At 125, a Copper Machine (16 sheets) takes two buckets.
  latexPerRubber: 125,

  // Extruder strokes per block. More strokes = slower.
  andesiteStrokes: 2,
  sandStrokes: 8,
  clayStrokes: 8,
  deepslateStrokes: 2,

  // Deepslate -> magma block in a blast furnace, in ticks. A fan uses Create's own time.
  magmaBlastTicks: 200
}

// What each machine turns into, in one step.
//   cut:   on a stonecutter or Mechanical Saw, { item: how many }
//   apply: right-click the placed machine with a part, or use a deployer, { item: part }
//          or { item: [part, how many] }. Within a machine every part must be different.
// Every other recipe for these items is removed. A later tier only needs its own entry here.
const CONVERSIONS = {
  'sbw:andesite_machine': {
    cut: {
      'create:millstone': 1,
      'create:crushing_wheel': 2,
      'create:mechanical_harvester': 2,
      'create:mechanical_plough': 2,
      'create:portable_storage_interface': 2,
      'create:andesite_funnel': 4,
      'create:contraption_controls': 1
    },
    apply: {
      'create:mechanical_press': '#c:storage_blocks/iron',
      'create:mechanical_mixer': 'create:whisk',
      'create:encased_fan': 'create:propeller',
      'create:mechanical_drill': '#c:ingots/iron',
      'create:mechanical_saw': '#c:plates/iron',
      'create:deployer': 'minecraft:piston',
      'create_mechanical_extruder:mechanical_extruder': '#c:glass_blocks',
      'industrialforegoing:fluid_extractor': 'minecraft:bucket',
      'industrialforegoing:pitiful_generator': 'minecraft:furnace',
      'ae2:charger': '#c:ingots/copper',
      'ae2:meteorite_compass': 'minecraft:compass'
    }
  },
  'sbw:copper_machine': {
    cut: {
      'create:fluid_pipe': 32,
      'create:fluid_tank': 8,
      'create:portable_fluid_interface': 2,
      'create:smart_fluid_pipe': 2,
      'create:hose_pulley': 1
    },
    apply: {
      'create:mechanical_pump': ['create:cogwheel', 2],
      'create:spout': 'minecraft:dried_kelp',
      'create:item_drain': 'minecraft:iron_bars'
    }
  },
  'sbw:locomotive_machine': {
    cut: {
      'create:track_station': 2,
      'simulated:iron_handle': 4,
      'create:track_signal': 4,
      'create:track_observer': 2
    },
    apply: {
      'create:controls': 'minecraft:lever',
      'simulated:physics_assembler': 'create:andesite_alloy',
      'simulated:steering_wheel': 'create:large_cogwheel',
      'simulated:swivel_bearing': 'create:cogwheel',
      'simulated:torsion_spring': 'simulated:spring'
    }
  }
}
// ---------------------------------------------------------------------------

const SAWS = '#cb_microblock:tools/saw'

ServerEvents.recipes(event => {
  const asIngredient = part => part.startsWith('#') ? { tag: part.slice(1) } : { item: part }

  // Turns one CONVERSIONS entry into recipes.
  const convert = (machine, table) => {
    Object.keys(table.cut).concat(Object.keys(table.apply)).forEach(item =>
      // Dyed handles can still be washed back to plain ones.
      event.remove({ output: item, not: { id: 'simulated:handle_undye' } }))

    Object.keys(table.cut).forEach(item =>
      event.stonecutting(Item.of(item, table.cut[item]), machine).id('sbw:cutting/' + item.split(':')[1]))

    Object.keys(table.apply).forEach(item => {
      const entry = table.apply[item]
      const part = Array.isArray(entry) ? entry[0] : entry
      const count = Array.isArray(entry) ? entry[1] : 1
      // Applied by hand, the first result becomes the block and its count is lost,
      // so extras are separate results, which drop.
      const results = []
      for (let i = 0; i < count; i++) results.push({ id: item })
      event.custom({
        type: 'create:item_application',
        ingredients: [{ item: machine }, asIngredient(part)],
        results: results
      }).id('sbw:applying/' + item.split(':')[1])
    })
  }

  const assemblyLine = (id, input, made, steps) => {
    const incomplete = { id: 'sbw:incomplete_' + id }
    event.custom({
      type: 'create:sequenced_assembly',
      ingredient: input,
      transitional_item: incomplete,
      loops: 1,
      sequence: steps.map(step => {
        const json = {
          type: step.type,
          ingredients: [{ item: incomplete.id }].concat(step.item ? [step.item] : []),
          results: [incomplete]
        }
        if (step.keep) json.keep_held_item = true
        return json
      }),
      results: [{ id: 'sbw:' + id, count: made }]
    }).id('sbw:sequenced_assembly/' + id)
  }

  const extrude = (id, output, first, second, strokes, under) => {
    const json = {
      type: 'create_mechanical_extruder:extruding',
      blockIngredients: { first: { blocks: first }, second: { blocks: second } },
      requiredBonks: strokes,
      result: { id: output }
    }
    if (under) json.catalyst = { blocks: under }
    event.custom(json).id('sbw:extruding/' + id)
  }

  // A machine is a ring of 8 mechanisms around the tier's casing.
  const machine = (id, casing, mechanism) =>
    event.shaped(id, ['MMM', 'MCM', 'MMM'], { M: mechanism, C: casing }).id(id)

  // Early travel. Four leather covers the maximum return from milling a saddle.
  event.shaped('minecraft:saddle', ['LLL', ' I ', ' L '], {
    L: 'minecraft:leather',
    I: 'minecraft:iron_ingot'
  }).id('sbw:saddle')

  // ==== Andesite alloy ====
  // By id, because the precision and gyroscopic mechanism lines also list alloy as scrap.
  event.remove({ id: 'create:crafting/materials/andesite_alloy' })
  event.remove({ id: 'create:crafting/materials/andesite_alloy_from_zinc' })
  event.remove({ id: 'create:mixing/andesite_alloy' })
  event.remove({ id: 'create:mixing/andesite_alloy_from_zinc' })
  event.shaped(Item.of('create:andesite_alloy', CH1.alloyByHand), ['BA', 'AB'], {
    A: 'minecraft:andesite',
    B: 'architects_palette:algal_brick'
  }).id('sbw:andesite_alloy')
  event.custom({
    type: 'create:mixing',
    ingredients: [{ item: 'minecraft:andesite' }, { item: 'architects_palette:algal_brick' }],
    results: [{ id: 'create:andesite_alloy', count: CH1.alloyFromMixer }]
  }).id('sbw:mixing/andesite_alloy')

  // ==== Mechanisms ====
  // Create's mixer copies shapeless recipes unless the id ends in _manual_only.
  event.shapeless(Item.of('sbw:axial_mechanism', CH1.axialMade),
    [SAWS, '#minecraft:planks', 'create:cogwheel', 'create:andesite_alloy']).id('sbw:axial_mechanism_manual_only')
  assemblyLine('axial_mechanism', { tag: 'minecraft:wooden_slabs' }, CH1.axialMade, [
    { type: 'create:deploying', item: { item: 'create:andesite_alloy' } },
    { type: 'create:deploying', item: { item: 'create:andesite_alloy' } },
    { type: 'create:deploying', item: { tag: 'cb_microblock:tools/saw' }, keep: true }
  ])

  event.shapeless(Item.of('sbw:hydraulic_mechanism', CH1.hydraulicMade),
    ['sbw:axial_mechanism', 'tfmg:rubber_sheet', 'tfmg:rubber_sheet']).id('sbw:hydraulic_mechanism_manual_only')
  assemblyLine('hydraulic_mechanism', { item: 'sbw:axial_mechanism' }, CH1.hydraulicMade, [
    { type: 'create:deploying', item: { item: 'tfmg:rubber_sheet' } },
    { type: 'create:deploying', item: { item: 'tfmg:rubber_sheet' } },
    { type: 'create:pressing' }
  ])

  event.shapeless(Item.of('sbw:hardened_mechanism', CH1.hardenedMade),
    ['sbw:axial_mechanism', 'minecraft:obsidian', 'minecraft:obsidian']).id('sbw:hardened_mechanism_manual_only')
  assemblyLine('hardened_mechanism', { item: 'sbw:axial_mechanism' }, CH1.hardenedMade, [
    { type: 'create:deploying', item: { item: 'minecraft:obsidian' } },
    { type: 'create:deploying', item: { item: 'minecraft:obsidian' } },
    { type: 'create:pressing' }
  ])

  // ==== Machines ====
  machine('sbw:andesite_machine', 'create:andesite_casing', 'sbw:axial_mechanism')
  machine('sbw:copper_machine', 'create:copper_casing', 'sbw:hydraulic_mechanism')
  machine('sbw:locomotive_machine', 'create:railway_casing', 'sbw:hardened_mechanism')

  Object.keys(CONVERSIONS).forEach(machine => convert(machine, CONVERSIONS[machine]))

  // ==== Rubber ====
  // One recipe: latex. TFMG's makes it from sulfur and heavy oil.
  event.remove({ id: 'tfmg:vat/rubber' })
  event.custom({
    type: 'create:compacting',
    ingredients: [{ type: 'neoforge:single', fluid: 'industrialforegoing:latex', amount: CH1.latexPerRubber }],
    results: [{ id: 'tfmg:rubber_sheet' }]
  }).id('sbw:compacting/rubber_sheet')
  event.remove({ output: 'industrialforegoing:dryrubber' })
  event.remove({ id: 'industrialforegoing:latex_processing_unit' })
  event.remove({ id: 'industrialforegoing:plastic' })

  // ==== Obsidian ====
  // Deepslate -> magma block -> (Create's stock washing) -> obsidian.
  event.blasting('minecraft:magma_block', 'minecraft:deepslate').cookingTime(CH1.magmaBlastTicks).xp(0.1).id('sbw:blasting/magma_block')
  // IF's Material StoneWork Factory would make it straight from water and lava.
  event.remove({ id: 'industrialforegoing:stonework_generate/obsidian' })

  // Stock starts from brass casing (chapter 2).
  event.remove({ id: 'create:item_application/railway_casing' })
  event.custom({
    type: 'create:item_application',
    ingredients: [{ item: 'create:andesite_casing' }, { item: 'minecraft:obsidian' }],
    results: [{ id: 'create:railway_casing' }]
  }).id('sbw:item_application/railway_casing')

  // ==== Mechanical Extruder ====
  // Everything goes except limestone, so a mod update can't slip a new recipe in.
  event.remove({
    type: 'create_mechanical_extruder:extruding',
    not: { id: 'create_mechanical_extruder:extruding/limestone' }
  })
  extrude('andesite', 'minecraft:andesite', 'minecraft:diorite', 'minecraft:lava', CH1.andesiteStrokes)
  extrude('sand', 'minecraft:sand', 'minecraft:water', 'minecraft:sandstone', CH1.sandStrokes)
  extrude('clay', 'minecraft:clay', 'minecraft:water', 'minecraft:mud', CH1.clayStrokes)
  extrude('deepslate', 'minecraft:deepslate', 'minecraft:water', 'minecraft:lava', CH1.deepslateStrokes, 'minecraft:magma_block')
})

// EMI and JEI both leave out anything in this tag.
ServerEvents.tags('item', event => {
  event.add('c:hidden_from_recipe_viewers', [
    'cb_microblock:microblock',
    'industrialforegoing:dryrubber',
    'industrialforegoing:latex_processing_unit',
    'sbw:incomplete_axial_mechanism',
    'sbw:incomplete_hydraulic_mechanism',
    'sbw:incomplete_hardened_mechanism'
  ])
})
