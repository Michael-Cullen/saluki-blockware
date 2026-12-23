"""Checks chapter 1 against the recipes a server really loaded (see dump.js).

1. Every gated item is made only by cutting its machine or applying one part to it,
   and no two parts of a machine overlap.
2. All three machines, and everything they unlock, can be reached from raw
   materials with no loop, and the first Andesite Machine needs no gated item.
3. The Extruder makes only the five agreed outputs, and rubber and obsidian have one route.
"""
import json
import sys

dump = json.load(open(sys.argv[1], encoding='utf-8'))
recipes, tags = dump['recipes'], dump['tags']
A, C, L = 'sbw:andesite_machine', 'sbw:copper_machine', 'sbw:locomotive_machine'
GATED = {
    A: '''create:mechanical_press create:mechanical_mixer create:mechanical_saw create:mechanical_drill
          create:encased_fan create:deployer create:millstone create:crushing_wheel
          create_mechanical_extruder:mechanical_extruder industrialforegoing:fluid_extractor
          industrialforegoing:pitiful_generator ae2:charger ae2:meteorite_compass
          create:mechanical_harvester create:mechanical_plough create:portable_storage_interface
          create:andesite_funnel create:contraption_controls''',
    C: '''create:fluid_pipe create:mechanical_pump create:fluid_tank create:spout create:item_drain
          create:portable_fluid_interface create:smart_fluid_pipe create:hose_pulley''',
    L: '''create:track_station create:controls simulated:physics_assembler simulated:iron_handle
          simulated:steering_wheel simulated:swivel_bearing simulated:torsion_spring
          create:track_signal create:track_observer''',
}
HANDLES = set(tags['simulated:handle_variants']) | {'simulated:iron_handle'}
# Found or gathered in the Overworld with no Nether trip. Brass and quartz are deliberately absent.
RAW = set('''minecraft:andesite minecraft:diorite minecraft:clay_ball minecraft:clay minecraft:kelp minecraft:sand
    minecraft:gravel minecraft:flint minecraft:dirt minecraft:cobblestone minecraft:stone minecraft:deepslate
    minecraft:raw_iron minecraft:raw_copper minecraft:raw_gold minecraft:redstone minecraft:coal
    minecraft:string minecraft:mud'''.split())
RAW |= set(tags['minecraft:logs_that_burn'])
RAW_FLUIDS = {'minecraft:water', 'minecraft:lava'}
STATION = {  # what a recipe type needs before it can run; types not listed are ignored
    'minecraft:crafting_shaped': [], 'minecraft:crafting_shapeless': [], 'kubejs:shaped': [], 'kubejs:shapeless': [],
    'minecraft:smelting': ['minecraft:furnace'], 'minecraft:blasting': ['minecraft:blast_furnace'],
    'minecraft:stonecutting': ['minecraft:stonecutter'], 'create:item_application': [],
    'create:pressing': ['create:mechanical_press'], 'create:compacting': ['create:mechanical_press', 'create:basin'],
    'create:mixing': ['create:mechanical_mixer', 'create:basin'], 'create:splashing': ['create:encased_fan'],
    'create:deploying': ['create:deployer'], 'create:crushing': ['create:crushing_wheel'],
    'create:cutting': ['create:mechanical_saw'], 'create:filling': ['create:spout'],
    'create_mechanical_extruder:extruding': ['create_mechanical_extruder:mechanical_extruder'],
    'create:sequenced_assembly': [], 'create:mechanical_crafting': ['create:mechanical_crafter'],
}
problems = []


def ids(node):
    """Every id-like string below node."""
    if isinstance(node, dict):
        return set().union(*(ids(v) for v in node.values())) if node else set()
    if isinstance(node, list):
        return set().union(*(ids(v) for v in node)) if node else set()
    return {node} if isinstance(node, str) else set()


def outputs(recipe):
    return set().union(set(), *(ids(v) for k, v in recipe.items() if k.startswith(('result', 'output'))))


def as_list(x):
    return x if isinstance(x, list) else [x]


def options(ing):
    """An ingredient as (kind, acceptable ids)."""
    if isinstance(ing, list):
        return 'item', set().union(*(options(i)[1] for i in ing))
    if 'fluid' in ing:
        return 'fluid', set(as_list(ing['fluid']))
    if 'tag' in ing:
        return ('fluid', set()) if 'amount' in ing else ('item', set(tags.get(ing['tag'], [])))
    return 'item', {ing['item']} if 'item' in ing else set()


def needs(recipe):
    t = recipe['type']
    if t == 'create:sequenced_assembly':
        part = {recipe['transitional_item']['id']}
        out = [options(recipe['ingredient'])]
        for step in recipe['sequence']:
            out += [('item', {s}) for s in STATION.get(step['type'], ['?' + step['type']])]
            out += [options(i) for i in step.get('ingredients', []) if not part & options(i)[1]]
        return out
    out = [('item', {s}) for s in STATION[t]]
    if t.endswith(':extruding'):
        blocks = list(recipe['blockIngredients'].values()) + [recipe.get('catalyst', {})]
        for b in blocks:
            for x in as_list(b.get('blocks', [])):
                out.append(('fluid' if x in RAW_FLUIDS or x == 'create:honey' else 'item', {x}))
        return out
    used = recipe.get('key', {}).values() if 'key' in recipe else recipe.get('ingredients', [recipe.get('ingredient')])
    return out + [options(i) for i in used if i]


# ---- 1. gates
for machine, items in GATED.items():
    for item in items.split():
        made = [(k, r) for k, r in recipes.items() if item in outputs(r)]
        if not made:
            problems.append(f'{item} has no recipe')
        for k, r in made:
            inputs = set().union(*([n[1] for n in needs(r)] or [set()])) if r['type'] in STATION else set()
            ours = r['type'] in ('minecraft:stonecutting', 'create:item_application')
            if not (ours and machine in inputs) and not (item in HANDLES and inputs & HANDLES and k == 'simulated:handle_undye'):
                problems.append(f'{item}: {k} is not a one-step conversion of {machine}')
    parts = [(k, options(r['ingredients'][1])[1]) for k, r in recipes.items()
             if r['type'] == 'create:item_application' and machine in options(r['ingredients'][0])[1]]
    for n, (k, p) in enumerate(parts):
        if not p:
            problems.append(f'{k} applies a part that does not exist')
        problems += [f'{k} and {k2} share the part {sorted(p & p2)}' for k2, p2 in parts[:n] if p & p2]
print('gated items checked:', sum(len(v.split()) for v in GATED.values()))

# ---- 2. reachability, one round at a time, so a loop simply never resolves
usable = [(k, r, needs(r)) for k, r in recipes.items() if r['type'] in STATION]


def reach(banned=frozenset()):
    have, fluids, how, level = set(RAW), set(RAW_FLUIDS), {}, 0
    while True:
        level += 1
        new = {}
        for k, r, need in usable:
            if all((ok & (have if kind == 'item' else fluids)) for kind, ok in need):
                for o in outputs(r) - have - banned:
                    new.setdefault(o, k)
        if 'industrialforegoing:fluid_extractor' in have:
            fluids.add('industrialforegoing:latex')
        if not new:
            return have, fluids, how
        have |= new.keys()
        how.update({o: (level, k) for o, k in new.items()})


if A not in reach({i for v in GATED.values() for i in v.split()})[0]:
    problems.append(f'loop: the first {A} needs an item that only a machine can make')
have, fluids, how = reach()
targets = [A, C, L] + [i for v in GATED.values() for i in v.split()]
targets += ['sbw:axial_mechanism', 'sbw:hydraulic_mechanism', 'sbw:hardened_mechanism']
for t in targets:
    if t not in have:
        problems.append(f'{t} cannot be reached')
for k in [f'sbw:sequenced_assembly/{m}_mechanism' for m in ('axial', 'hydraulic', 'hardened')]:
    if not all(ok & (have if kind == 'item' else fluids) for kind, ok in needs(recipes[k])):
        problems.append(f'{k} cannot run')
order = [how.get(m, (999,))[0] for m in (A, C, L)]
print('rounds to reach Andesite, Copper, Locomotive:', order)
for m, items in GATED.items():
    for i in items.split():
        if how.get(i, (999,))[0] <= how.get(m, (0,))[0]:
            problems.append(f'{i} is reachable before {m}')

# ---- 3. extruder, alloy and obsidian
extruded = sorted(o for r in recipes.values() if r['type'].endswith(':extruding') for o in outputs(r))
print('extruder makes:', extruded)
if extruded != ['create:limestone', 'minecraft:andesite', 'minecraft:clay', 'minecraft:deepslate', 'minecraft:sand']:
    problems.append('extruder outputs are not the agreed five')
print('recipes that output obsidian:')
for k, r in recipes.items():
    if 'minecraft:obsidian' in outputs(r):
        print('  ', k)
        if k not in ('create:splashing/magma_block', 'create:crushing/obsidian', 'ae2:entropy/cool/lava_obsidian'):
            problems.append(f'new obsidian route: {k}')
rubber = [k for k, r in recipes.items() if 'tfmg:rubber_sheet' in outputs(r)]
if rubber != ['sbw:compacting/rubber_sheet']:
    problems.append(f'rubber is made by {rubber}')
unread = [k for k, r in recipes.items() if r['type'].startswith('FAILED')]
print('recipes this dump could not read:', unread)

print('\n'.join(['PROBLEMS:'] + problems) if problems else 'PASS')
sys.exit(bool(problems))
