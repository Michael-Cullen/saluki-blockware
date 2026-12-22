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

  // Latex (mB) per rubber sheet. 125 makes one bucket enough for 8 Hydraulic Mechanisms.
  latexPerRubber: 125,

  // Extruder strokes per block. More strokes = slower.
  andesiteStrokes: 2,
  sandStrokes: 8,
  clayStrokes: 8,
  deepslateStrokes: 2,

  // Deepslate -> magma block in a blast furnace, in ticks. A fan uses Create's own time.
  magmaBlastTicks: 200,

  // How many of each item one machine makes
  crushingWheels: 2,
  fluidPipes: 32,
  fluidTanks: 8,
  pumps: 2,
  trainStations: 2,
  handles: 4
}
// ---------------------------------------------------------------------------

const ANDESITE = 'sbw:andesite_machine'
const COPPER = 'sbw:copper_machine'
const LOCOMOTIVE = 'sbw:locomotive_machine'
const SAWS = '#cb_microblock:tools/saw'

ServerEvents.recipes(event => {
  // Swaps a stock crafting recipe for ours, under an sbw id.
  const shaped = (oldIds, id, count, output, pattern, key) => {
    oldIds.forEach(old => event.remove({ id: old }))
    event.shaped(Item.of(output, count), pattern, key).id('sbw:' + id)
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
    { type: 'create:deploying', item: { tag: 'cb_microblock:tools/saw' }, keep: true }
  ])

  event.shapeless(Item.of('sbw:hydraulic_mechanism', CH1.hydraulicMade),
    ['sbw:axial_mechanism', 'tfmg:rubber_sheet']).id('sbw:hydraulic_mechanism_manual_only')
  assemblyLine('hydraulic_mechanism', { item: 'sbw:axial_mechanism' }, CH1.hydraulicMade, [
    { type: 'create:deploying', item: { item: 'tfmg:rubber_sheet' } },
    { type: 'create:pressing' }
  ])

  event.shapeless(Item.of('sbw:hardened_mechanism', CH1.hardenedMade),
    ['sbw:axial_mechanism', 'minecraft:obsidian']).id('sbw:hardened_mechanism_manual_only')
  assemblyLine('hardened_mechanism', { item: 'sbw:axial_mechanism' }, CH1.hardenedMade, [
    { type: 'create:deploying', item: { item: 'minecraft:obsidian' } },
    { type: 'create:pressing' }
  ])

  // ==== Machines ====
  machine(ANDESITE, 'create:andesite_casing', 'sbw:axial_mechanism')
  machine(COPPER, 'create:copper_casing', 'sbw:hydraulic_mechanism')
  machine(LOCOMOTIVE, 'create:railway_casing', 'sbw:hardened_mechanism')

  // ==== Unlocked by the Andesite Machine ====
  const kinetics = 'create:crafting/kinetics/'
  ;['mechanical_press', 'mechanical_mixer', 'mechanical_saw', 'mechanical_drill', 'encased_fan', 'millstone'].forEach(id =>
    event.replaceInput({ id: kinetics + id }, 'create:andesite_casing', ANDESITE))
  event.replaceInput({ id: 'create_mechanical_extruder:crafting/mechanical_extruder' }, 'create:andesite_casing', ANDESITE)

  // Stock needs brass (chapter 2) and Nether quartz.
  shaped([kinetics + 'deployer'], 'deployer', 1, 'create:deployer', ['C', 'M', 'P'],
    { C: 'create:cogwheel', M: ANDESITE, P: 'minecraft:piston' })
  // Stock needs Mechanical Crafters, which are brass.
  shaped(['create:mechanical_crafting/crushing_wheel'], 'crushing_wheel', CH1.crushingWheels, 'create:crushing_wheel',
    ['APA', 'SMS', 'APA'], { A: 'create:andesite_alloy', P: '#minecraft:planks', S: '#c:stones', M: ANDESITE })

  shaped(['industrialforegoing:fluid_extractor'], 'fluid_extractor', 1, 'industrialforegoing:fluid_extractor',
    ['IGI', 'CMC', 'IPI'], {
      I: '#c:ingots/iron', G: 'minecraft:light_weighted_pressure_plate',
      C: '#c:cobblestones', P: 'minecraft:piston', M: ANDESITE
    })
  shaped(['industrialforegoing:pitiful_generator'], 'pitiful_generator', 1, 'industrialforegoing:pitiful_generator',
    ['CGC', 'BMB', 'CFC'], {
      C: 'minecraft:cobblestone', G: '#c:ingots/gold', B: 'minecraft:iron_bars',
      F: 'minecraft:furnace', M: ANDESITE
    })

  shaped(['ae2:network/blocks/crystal_processing_charger'], 'charger', 1, 'ae2:charger',
    ['ICI', 'IM ', 'ICI'], { I: '#c:ingots/iron', C: '#c:ingots/copper', M: ANDESITE })
  // Stock charges a plain compass, which leaves no room for a machine.
  event.remove({ id: 'ae2:charger/meteorite_compass' })
  event.shapeless('ae2:meteorite_compass', ['minecraft:compass', ANDESITE]).id('sbw:meteorite_compass')

  // ==== Rubber ====
  event.custom({
    type: 'create:compacting',
    ingredients: [{ type: 'neoforge:single', fluid: 'industrialforegoing:latex', amount: CH1.latexPerRubber }],
    results: [{ id: 'tfmg:rubber_sheet' }]
  }).id('sbw:compacting/rubber_sheet')
  event.remove({ output: 'industrialforegoing:dryrubber' })
  event.remove({ id: 'industrialforegoing:latex_processing_unit' })
  event.remove({ id: 'industrialforegoing:plastic' })

  // ==== Unlocked by the Copper Machine ====
  shaped([kinetics + 'fluid_pipe', kinetics + 'fluid_pipe_vertical'], 'fluid_pipe', CH1.fluidPipes, 'create:fluid_pipe',
    ['SCS', 'CMC', 'SCS'], { S: '#c:plates/copper', C: '#c:ingots/copper', M: COPPER })
  shaped([kinetics + 'fluid_tank'], 'fluid_tank', CH1.fluidTanks, 'create:fluid_tank',
    ['SBS', 'BMB', 'SBS'], { S: '#c:plates/copper', B: '#c:barrels/wooden', M: COPPER })
  event.remove({ id: kinetics + 'mechanical_pump' })
  event.shapeless(Item.of('create:mechanical_pump', CH1.pumps), ['create:cogwheel', 'create:fluid_pipe', COPPER]).id('sbw:mechanical_pump')
  event.replaceInput({ id: kinetics + 'spout' }, 'create:copper_casing', COPPER)
  event.replaceInput({ id: kinetics + 'item_drain' }, 'create:copper_casing', COPPER)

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

  // ==== Unlocked by the Locomotive Machine ====
  event.remove({ id: kinetics + 'track_station' })
  event.shapeless(Item.of('create:track_station', CH1.trainStations), [LOCOMOTIVE, 'minecraft:compass']).id('sbw:track_station')
  // Stock needs a Precision Mechanism (chapter 2).
  shaped([kinetics + 'controls'], 'train_controls', 1, 'create:controls', ['L', 'M', 'A'],
    { L: 'minecraft:lever', M: LOCOMOTIVE, A: 'sbw:axial_mechanism' })
  ;['physics_assembler', 'steering_wheel', 'torsion_spring'].forEach(id =>
    event.replaceInput({ id: 'simulated:' + id }, 'create:andesite_casing', LOCOMOTIVE))
  shaped(['simulated:iron_handle'], 'handle', CH1.handles, 'simulated:iron_handle', ['N', 'M', 'A'],
    { N: '#c:nuggets/iron', M: LOCOMOTIVE, A: 'create:andesite_alloy' })
  shaped(['simulated:swivel_bearing'], 'swivel_bearing', 1, 'simulated:swivel_bearing', [' S ', 'IMI', ' C '],
    { S: '#minecraft:wooden_slabs', I: 'create:industrial_iron_block', M: LOCOMOTIVE, C: 'create:cogwheel' })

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
