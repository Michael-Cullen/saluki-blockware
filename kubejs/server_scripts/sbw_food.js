// Makes food from different mods work together: one fried egg, fish on the
// cutting board, and wild meat in the recipes that want chicken, beef or fish.

// Fillets from each fish on a cutting board. Aquaculture's own knife recipes give
// the same amounts. Vanilla cod and salmon keep Farmer's Delight's slices.
const FILLETS = {
  'aquaculture:arapaima': 10,
  'aquaculture:atlantic_cod': 6,
  'aquaculture:atlantic_halibut': 14,
  'aquaculture:atlantic_herring': 1,
  'aquaculture:bayad': 4,
  'aquaculture:blackfish': 2,
  'aquaculture:bluegill': 1,
  'aquaculture:boulti': 1,
  'aquaculture:brown_trout': 2,
  'aquaculture:capitaine': 10,
  'aquaculture:carp': 2,
  'aquaculture:catfish': 6,
  'aquaculture:gar': 4,
  'aquaculture:muskellunge': 3,
  'aquaculture:pacific_halibut': 12,
  'aquaculture:perch': 1,
  'aquaculture:pink_salmon': 2,
  'aquaculture:piranha': 1,
  'aquaculture:pollock': 2,
  'aquaculture:rainbow_trout': 2,
  'aquaculture:red_grouper': 3,
  'aquaculture:smallmouth_bass': 2,
  'aquaculture:synodontis': 1,
  'aquaculture:tambaqui': 3,
  'aquaculture:tuna': 10,

  'naturalist:anglerfish': 2,
  'naturalist:bass': 2,
  'naturalist:blobfish': 2,
  'naturalist:catfish': 2,
  'naturalist:piranha': 2
}

ServerEvents.recipes(event => {
  // Naturalist and Farmer's Delight both cook a chicken egg. Keep Farmer's Delight's, for every egg.
  ;['', '_from_smoking', '_from_campfire_cooking'].forEach(way => {
    event.remove({ id: 'naturalist:cooked_egg' + way })
    event.replaceInput({ id: 'farmersdelight:fried_egg' + way }, 'minecraft:egg', '#c:eggs')
  })

  Object.keys(FILLETS).forEach(fish => {
    event.custom({
      type: 'farmersdelight:cutting',
      ingredients: [{ item: fish }],
      tool: [{ type: 'farmersdelight:item_ability', action: 'knife_dig' }, { tag: 'c:tools/knife' }],
      result: [{ item: { id: 'aquaculture:fish_fillet_raw', count: FILLETS[fish] } }]
    }).id('sbw:cutting_board/' + fish.replace(':', '/'))
  })
})

ServerEvents.tags('item', event => {
  // Fried eggs from before Naturalist's recipes were removed.
  event.add('c:foods/cooked_egg', 'naturalist:cooked_egg')

  event.add('c:foods/raw_fish', [
    'aquaculture:fish_fillet_raw', 'naturalist:crab_meat', 'naturalist:clam_meat', 'crittersandcompanions:koi_fish'
  ])
  event.add('c:foods/cooked_fish', ['naturalist:cooked_crab_meat', 'naturalist:cooked_clam_meat'])

  // Duck, goose and turkey
  event.add('c:foods/raw_chicken', ['#c:foods/raw_duck', 'naturalist:duck', 'naturalist:drumstick'])
  event.add('c:foods/cooked_chicken', ['#c:foods/cooked_duck', 'naturalist:cooked_duck', 'naturalist:cooked_drumstick'])

  event.add('c:foods/raw_beef', ['naturalist:venison', 'naturalist:bushmeat', 'naturalist:mammoth_meat'])
  event.add('c:foods/cooked_beef', ['naturalist:cooked_venison', 'naturalist:cooked_bushmeat', 'naturalist:cooked_mammoth_meat'])
})
