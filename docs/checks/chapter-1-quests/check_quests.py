"""Checks the quest book, from Getting Settled to the end of chapter 1, against a real server.

  python docs/checks/chapter-1-quests/check_quests.py <server>/kubejs/dump.json <server>/kubejs/quests.json

dump.json comes from docs/checks/chapter-1/dump.js, quests.json from dump_quests.js next to this file.

1. Every item, icon, dependency and text key resolves, and the server loaded the same book.
2. No dependency loops, nothing consumed, item tasks ask for one.
3. Every quest in the plan can be done using only what earlier quests unlock. Getting Settled,
   The Kitchen, Workshop Guides and First Iron Sheet are always open, so what they make counts
   from the start.
4. The chapters are in order, and any that opens on a quest opens on one of its own. The plan has
   its agreed dependencies. Getting Settled, The Kitchen and the guides have none, and the guides
   are optional. A chapter that announces itself only does so when its last required quest is done.
   Every line is drawn, and none points up, crosses another or touches another quest or a heading.
5. The three running lines give a reward, under the ids those rewards have always had. It opens
   after every upstream quest, the sample and the checkmark. Five quests in Getting Settled and
   every quest in The Kitchen give a small starter reward, and nothing else gives any. Each player can claim each one once.
6. The simulated playthroughs finished: in order, by a player who is far ahead, with the four
   supplies in every order, and without ever touching How This Chapter Works,
   First Iron Sheet, Getting Settled, The Kitchen, the guides or the other branch.
"""
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
dump = json.load(open(sys.argv[1], encoding='utf-8'))
live = json.load(open(sys.argv[2], encoding='utf-8'))
BOOK = sys.argv[3] if len(sys.argv) > 3 else os.path.join(HERE, '../../../config/ftbquests/quests')
recipes, tags = dump['recipes'], dump['tags']
problems = []


# ---- reading the files
def snbt(path):
    """FTB's SNBT: like JSON, but commas are optional, keys are bare and numbers have a type letter."""
    text = open(path, encoding='utf-8').read()
    tokens = re.findall(r'"(?:[^"\\]|\\.)*"|[{}\[\]:]|[^\s{}\[\]:,"]+', text)
    pos = 0

    def value():
        nonlocal pos
        t = tokens[pos]
        pos += 1
        if t == '{':
            out = {}
            while tokens[pos] != '}':
                key = tokens[pos]
                key = json.loads(key) if key[0] == '"' else key
                if tokens[pos + 1] != ':':
                    raise SyntaxError(f'{path}: expected ":" after {key}')
                pos += 2
                if key in out:
                    problems.append(f'{path}: {key} appears twice')
                out[key] = value()
            pos += 1
            return out
        if t == '[':
            out = []
            while tokens[pos] != ']':
                out.append(value())
            pos += 1
            return out
        if t[0] == '"':
            return json.loads(t)
        if t in ('true', 'false'):
            return t == 'true'
        return float(re.sub(r'[a-zA-Z]$', '', t))

    result = value()
    if pos != len(tokens):
        raise SyntaxError(f'{path}: text after the end')
    return result


data = snbt(f'{BOOK}/data.snbt')
lang = snbt(f'{BOOK}/lang/en_us.snbt')
chapters = [snbt(f'{BOOK}/chapters/{f}') for f in sorted(os.listdir(f'{BOOK}/chapters'))]
quests = {q['id']: q for c in chapters for q in c['quests']}
items = set(live['items'])
title = {i: lang.get(f'quest.{i}.title', i) for i in quests}

GUIDES = {q['id'] for c in chapters if c['filename'] == 'workshop_guides' for q in c['quests']}
SETTLED = {q['id'] for c in chapters if c['filename'] == 'getting_settled' for q in c['quests']}
KITCHEN = {q['id'] for c in chapters if c['filename'] == 'the_kitchen' for q in c['quests']}
TIPS = GUIDES | SETTLED | KITCHEN  # no dependencies
# Quests nothing waits for. What they make counts from the start.
OPEN = TIPS | {i for i, t in title.items() if t == 'First Iron Sheet'}

# Samples where any item in a tag will do. FTB Quests can't ask for a tag, so a hidden advancement does.
SAMPLES = {'sbw:quests/any_wooden_slab': 'minecraft:wooden_slabs', 'sbw:quests/any_bed': 'minecraft:beds',
           'sbw:quests/any_simple_meal': 'sbw:simple_meals', 'sbw:quests/any_raw_fish': 'c:foods/raw_fish',
           'sbw:quests/any_foraged_food': 'sbw:foraged_foods'}
# Advancements for something you do, and what you need to be able to make first.
ACTIONS = {'sbw:quests/first_scan': [],
           'farmersdelight:main/craft_knife': ['farmersdelight:flint_knife', 'farmersdelight:iron_knife'],
           'farmersdelight:main/use_cutting_board': ['farmersdelight:cutting_board', 'farmersdelight:bacon'],
           'farmersdelight:main/place_cooking_pot': ['farmersdelight:cooking_pot'],
           'farmersdelight:main/place_feast': ['farmersdelight:shepherds_pie_block']}
# The knives that count for The Right Blade. Aquaculture's don't, as they give no extra drops.
KNIVES = {f'farmersdelight:{m}_knife' for m in ('flint', 'iron', 'diamond', 'golden', 'netherite')}

# ---- 1. everything resolves
seen, wanted_text = set(), set()


def check_id(i):
    if not re.fullmatch('[0-7][0-9A-F]{15}', i) or i in seen:
        problems.append(f'id {i} is malformed or used twice')
    seen.add(i)


def check_item(i, where):
    if i not in items:
        problems.append(f'{where}: no such item {i}')


def check_text(key):
    wanted_text.add(key)
    if not lang.get(key):
        problems.append(f'missing text {key}')


for c in chapters:
    check_id(c['id'])
    check_item(c['icon']['id'], 'chapter icon')
    check_text(f'chapter.{c["id"]}.title')
    wanted_text.add(f'chapter.{c["id"]}.chapter_subtitle')
    for image in c['images']:  # the headings
        check_id(image['id'])
        check_text(f'image.{image["id"]}.title')
for i, q in quests.items():
    check_id(i)
    check_item(q['icon']['id'], title[i])
    check_text(f'quest.{i}.title')
    check_text(f'quest.{i}.quest_desc')
    sentences = len(re.findall(r'[.!?](?:\s|$)', ' '.join(lang.get(f'quest.{i}.quest_desc', []))))
    if not 2 <= sentences <= (8 if i in SETTLED | KITCHEN else 4):
        problems.append(f'{title[i]}: {sentences} sentences')
    for d in q.get('dependencies', []):
        if d not in quests:
            problems.append(f'{title[i]}: no such dependency {d}')
    if not q.get('tasks'):
        problems.append(f'{title[i]}: no tasks')
    for t in q.get('tasks', []):
        check_id(t['id'])
        if t['type'] == 'item':
            check_item(t['item']['id'], title[i])
            if t.get('count', 1) != 1 or t.get('consume_items'):
                problems.append(f'{title[i]}: asks for a stack, or uses the item up')
        elif t['type'] == 'advancement':
            check_item(t['icon']['id'], title[i])
            check_text(f'task.{t["id"]}.title')
            if t['advancement'] not in SAMPLES.keys() | ACTIONS.keys():
                problems.append(f'{title[i]}: unknown advancement {t["advancement"]}')
        elif t['type'] == 'checkmark':
            check_text(f'task.{t["id"]}.title')
        else:
            problems.append(f'{title[i]}: unexpected task type {t["type"]}')
    for r in q.get('rewards', []):
        check_id(r['id'])
        check_item(r['item']['id'], title[i])
problems += [f'text for something that does not exist: {k}' for k in sorted(set(lang) - wanted_text)]
if data['default_consume_items'] or data['progression_mode'] != 'flexible':
    problems.append('the book consumes items, or does not count progress made early')

if set(live['quests']) != set(quests):
    problems.append('the server loaded different quests: ' + str(set(live['quests']) ^ set(quests)))
for i, l in live['quests'].items():
    q = quests.get(i)
    if not q:
        continue
    mine = (title[i], q['icon']['id'], len(q.get('dependencies', [])),
            [t['item']['id'] if t['type'] == 'item' else lang.get(f'task.{t["id"]}.title') for t in q['tasks']],
            [(r['id'], r['item']['id'], r.get('count', 1)) for r in q.get('rewards', [])])
    theirs = (l['title'], l['icon'], l['dependencies'], [t.get('item', t['title']) for t in l['tasks']],
              [(r['id'], r['item'], r['count']) for r in l['rewards']])
    if mine != theirs:
        problems.append(f'server disagrees about {title[i]}: {mine} / {theirs}')
    if any(t.get('consumes') for t in l['tasks']):
        problems.append(f'{title[i]} uses items up')

for a, tag in SAMPLES.items():
    wrong = set(tags.get(tag, [])) ^ set(live['samples'].get(a, []))
    if wrong or not tags.get(tag):
        problems.append(f'{a} and the tag {tag} disagree about {sorted(wrong)}, or the tag is empty')
for a in SAMPLES.keys() | ACTIONS.keys():
    if a not in live['advancements']:
        problems.append(f'the server has no advancement {a}')
if set(live['knives']) != KNIVES:
    problems.append(f'The Right Blade accepts the wrong knives: {sorted(set(live["knives"]) ^ KNIVES)}')
headings = {i['id']: (lang.get(f'image.{i["id"]}.title'), i['x'], i['y']) for c in chapters for i in c['images']}
if headings != {i: (h['title'], h['x'], h['y']) for i, h in live['headings'].items()}:
    problems.append(f'server disagrees about the headings: {live["headings"]}')

# ---- 2. no loops
ancestors = {}


def walk(i, path=()):
    if i in path:
        problems.append('dependency loop: ' + ' > '.join(title[p] for p in path[path.index(i):] + (i,)))
        return set()
    if i not in ancestors:
        found = set()
        for d in quests[i].get('dependencies', []):
            if d in quests:
                found |= {d} | walk(d, path + (i,))
        ancestors[i] = found
    return ancestors[i]


for i in quests:
    walk(i)

# ---- 3. each quest can be done with what came before it
RAW = set('''minecraft:andesite minecraft:diorite minecraft:clay_ball minecraft:clay minecraft:kelp minecraft:sand
    minecraft:gravel minecraft:flint minecraft:dirt minecraft:cobblestone minecraft:stone minecraft:deepslate
    minecraft:raw_iron minecraft:raw_copper minecraft:raw_gold minecraft:redstone minecraft:coal minecraft:diamond
    minecraft:string minecraft:mud minecraft:magma_block
    minecraft:water_bucket minecraft:milk_bucket minecraft:beef minecraft:porkchop minecraft:mutton minecraft:egg
    minecraft:bone minecraft:brown_mushroom minecraft:carrot minecraft:potato minecraft:wheat
    farmersdelight:cabbage farmersdelight:onion'''.split()) | set(tags['minecraft:logs_that_burn'])
STATION = {  # what a recipe type needs before it can run; types not listed are ignored
    'minecraft:crafting_shaped': [], 'minecraft:crafting_shapeless': [], 'kubejs:shaped': [], 'kubejs:shapeless': [],
    'minecraft:smelting': ['minecraft:furnace'], 'minecraft:blasting': ['minecraft:blast_furnace'],
    'minecraft:stonecutting': ['minecraft:stonecutter'], 'create:item_application': [],
    'create:pressing': ['create:mechanical_press'], 'create:compacting': ['create:mechanical_press', 'create:basin'],
    'create:mixing': ['create:mechanical_mixer', 'create:basin'], 'create:splashing': ['create:encased_fan'],
    'create:deploying': ['create:deployer'], 'create:crushing': ['create:crushing_wheel'],
    'create:cutting': ['create:mechanical_saw'], 'create:milling': ['create:millstone'],
    'create_mechanical_extruder:extruding': ['create_mechanical_extruder:mechanical_extruder'],
    'create:sequenced_assembly': [], 'farmersdelight:cutting': ['farmersdelight:cutting_board'],
    'farmersdelight:cooking': ['farmersdelight:cooking_pot', 'minecraft:campfire'],
}
# What each checkmark claims you've built: recipes that must run, and items it needs.
LINES = {
    'Tree Farm and Slabs': (['create:cutting/runtime_generated/compat/minecraft/oak_log_to_stripped_oak_log',
                             'create:cutting/runtime_generated/compat/minecraft/stripped_oak_log_to_oak_planks',
                             'create:cutting/runtime_generated/compat/minecraft/oak_planks_to_oak_slab'],
                            ['create:mechanical_bearing']),
    'Kelp Farm': ([], ['create:mechanical_harvester', 'create:mechanical_bearing']),
    'Endless Andesite': (['sbw:extruding/andesite'], []),
    'Endless Clay': (['sbw:extruding/clay', 'create:milling/clay'], []),
    'Latex': ([], ['industrialforegoing:fluid_extractor']),
    'Algal Brick Line': (['architects_palette:algal_blend', 'architects_palette:smelting/algal_brick_from_algal_blend_smelting'],
                         ['create:mechanical_mixer', 'create:basin']),
    'Mixed Andesite Alloy': (['sbw:mixing/andesite_alloy'], []),
    'The Axial Line': (['sbw:sequenced_assembly/axial_mechanism'], ['create:belt_connector']),
    'Rubber Line': (['sbw:compacting/rubber_sheet'], ['create:fluid_pipe', 'create:mechanical_pump', 'create:andesite_funnel']),
    'The Hydraulic Line': (['sbw:sequenced_assembly/hydraulic_mechanism'], ['create:belt_connector']),
    'Extruded Deepslate': (['sbw:extruding/deepslate'], []),
    'Fresh Magma': (['sbw:blasting/magma_block'], []),
    'Washed Obsidian': (['create:splashing/magma_block'], []),
    'The Hardened Line': (['sbw:sequenced_assembly/hardened_mechanism'], ['create:belt_connector']),
    'Welcome': ([], []), 'How This Chapter Works': ([], []),
}


def strings(node):
    if isinstance(node, dict):
        return set().union(set(), *map(strings, node.values()))
    if isinstance(node, list):
        return set().union(set(), *map(strings, node))
    return {node} if isinstance(node, str) else set()


def options(ing):
    """The ids that satisfy an ingredient. A tag nobody fills gives an empty set, which never matches."""
    if isinstance(ing, list):
        return set().union(set(), *map(options, ing))
    if 'fluid' in ing:
        f = ing['fluid']
        return set(f if isinstance(f, list) else [f])
    if 'children' in ing:  # any of these
        return options(ing['children'])
    if 'subtracted' in ing:  # the first, except the second
        return options(ing['base']) - options(ing['subtracted'])
    if 'tag' in ing:
        return set() if 'amount' in ing else set(tags.get(ing['tag'], []))
    return {ing['item']} if 'item' in ing else set()


def needs(r):
    t = r['type']
    out = [{s} for s in STATION[t]]
    if t == 'create:sequenced_assembly':
        part = r['transitional_item']['id']
        out.append(options(r['ingredient']))
        for step in r['sequence']:
            out += [{s} for s in STATION.get(step['type'], ['?' + step['type']])]
            out += [options(i) for i in step.get('ingredients', []) if part not in options(i)]
        return out
    if t.endswith(':extruding'):
        return out + [{b['blocks']} for b in [*r['blockIngredients'].values(), r.get('catalyst')] if b]
    if t == 'farmersdelight:cutting':
        out.append(options(r['tool']))  # empty for axes and other tools with no tag, so those never run
    used = r['key'].values() if 'key' in r else r.get('ingredients', [r.get('ingredient')])
    return out + [options(i) for i in used if i]


usable = {k: (needs(r), {o for f, v in r.items() if f.startswith('result') for o in strings(v)})
          for k, r in recipes.items() if r['type'] in STATION}


def reachable(banned):
    have = RAW | {'minecraft:water', 'minecraft:lava'}
    while True:
        if 'industrialforegoing:fluid_extractor' in have:
            have |= {'industrialforegoing:latex'} | {'industrialforegoing:latex_bucket'} - banned
        new = {o for need, out in usable.values() if not out <= have and all(n & have for n in need) for o in out}
        new -= banned | have
        if not new:
            return have
        have |= new


def asked(i, optional):
    return {t['item']['id'] for t in quests[i]['tasks'] if t['type'] == 'item' and bool(t.get('optional_task')) == optional}


# An item with a quest of its own is off limits until that quest is done.
own_quest = {}
for i in quests:
    for item in asked(i, False) - RAW:
        own_quest.setdefault(item, set()).add(i)
for i in quests:
    if i in TIPS:  # open from the start, so all that matters is that they can be done at some point
        done = set(quests)
    else:
        done = ancestors.get(i, set()) | {i} | OPEN
    have = reachable({item for item, where in own_quest.items() if not where & done})
    for item in asked(i, False) - have:
        problems.append(f'{title[i]}: {item} needs something from a later quest')
    problems += [f'{title[i]}: {item} can never be made' for t in quests[i]['tasks'] if t['type'] == 'advancement'
                 for item in ACTIONS.get(t['advancement'], []) if item not in have]
    choices = asked(i, True)
    if choices and not choices & have:
        problems.append(f'{title[i]}: none of its choices can be made yet')
    # The rest of the choices may need later quests, but must all be possible.
    problems += [f'{title[i]}: {item} can never be made' for item in choices - reachable(set())]
    if any(t['type'] == 'checkmark' for t in quests[i]['tasks']):
        if title[i] not in LINES:
            print(f'  note: {title[i]} has a checkmark this script knows nothing about')
        lines, extra = LINES.get(title[i], ([], []))
        for k in lines:
            if k not in usable or not all(n & have for n in usable[k][0]):
                problems.append(f'{title[i]}: {k} cannot run yet')
        problems += [f'{title[i]}: {item} cannot be made yet' for item in extra if item not in have]

# ---- 4. the agreed shape, and a readable layout
SUPPLIES = {'Tree Farm and Slabs', 'Kelp Farm', 'Endless Clay', 'Endless Andesite'}
PLAN = {
    'How This Chapter Works': set(), 'First Iron Sheet': set(), 'A Saw': set(), **{s: set() for s in SUPPLIES},
    'Algal Brick Line': {'Kelp Farm', 'Endless Clay'}, 'Mixed Andesite Alloy': {'Algal Brick Line', 'Endless Andesite'},
    'The Axial Line': {'Mixed Andesite Alloy', 'Tree Farm and Slabs', 'A Saw'},
    'Latex': set(), 'Rubber Line': {'Latex'}, 'The Hydraulic Line': {'Rubber Line', 'The Axial Line'},
    'Extruded Deepslate': set(), 'Fresh Magma': {'Extruded Deepslate'}, 'Washed Obsidian': {'Fresh Magma'},
    'The Hardened Line': {'Washed Obsidian', 'The Axial Line'},
    'Looking Ahead': {'The Axial Line'},  # the way to chapter 2 needs neither branch
}
order = [c['filename'] for c in sorted(chapters, key=lambda c: c['order_index'])]
if order != ['getting_settled', 'the_kitchen', 'chapter_1', 'workshop_guides']:
    problems.append(f'the chapters are in the wrong order: {order}')
for c in chapters:
    if 'autofocus_id' in c and c['autofocus_id'] not in {q['id'] for q in c['quests']}:
        problems.append(f'{c["filename"]} opens on a quest it does not have')
    # FTB Quests calls a chapter complete once any quest is done and only optional ones are left.
    if not c.get('disable_toast') and live['chapters_done_early'][c['id']]:
        problems.append(f'{lang[f"chapter.{c["id"]}.title"]} is announced too soon: {live["chapters_done_early"][c["id"]]}')
by_title = {t: i for i, t in title.items()}
if len(by_title) != len(quests) or set(PLAN) != {title[i] for i in quests if i not in TIPS}:
    problems.append(f'the plan has the wrong quests: {sorted(set(PLAN) ^ {title[i] for i in quests if i not in TIPS})}')
for i, q in quests.items():
    got = {title.get(d, d) for d in q.get('dependencies', [])}
    want = set() if i in TIPS else PLAN.get(title[i], got)
    if got != want:
        problems.append(f'{title[i]} should depend on {sorted(want)}, not {sorted(got)}')
    optional = i in GUIDES or title[i] in ('Welcome', 'How This Chapter Works')
    if bool(q.get('optional')) != optional:
        problems.append(f'{title[i]} should {"" if optional else "not "}be optional')
    if i not in TIPS and title[i] not in ('How This Chapter Works', 'First Iron Sheet', 'A Saw', 'Looking Ahead'):
        kinds = sorted(t['type'] == 'checkmark' for t in q['tasks'])
        if kinds != [False, True] or any(t.get('optional_task') for t in q['tasks']):
            problems.append(f'{title[i]} needs exactly one sample and one build checkmark')
if by_title.get('A Saw') and quests[by_title['A Saw']].get('shape') != 'circle':
    problems.append('A Saw should be a circle')

# The ids these rewards had on the first machines. A claim is stored under the reward's id, so keeping
# the id is what stops someone who claimed it there from claiming it again on the line.
REWARDS = {'The Axial Line': ('107039188CFCF005', 'sbw:axial_mechanism'),
           'The Hydraulic Line': ('11807ED3F7AE8B90', 'sbw:hydraulic_mechanism'),
           'The Hardened Line': ('12103B38CA551A3B', 'sbw:hardened_mechanism')}
STARTERS = {'Light and Shelter': [('minecraft:torch', 4)], 'Something to Eat': [('minecraft:flint', 1)],
            'A Place to Wake Up': [('minecraft:bread', 2)], 'Make Camp': [('minecraft:spyglass', 1)],
            'Your First Workshop': [('create:shaft', 2)],
            'The Right Blade': [('minecraft:iron_ingot', 1)], 'Gone Fishing': [('minecraft:campfire', 1)],
            'Off the Land': [('minecraft:bone_meal', 4)], 'Cutting Board': [('minecraft:brick', 1)],
            'Skillet': [('minecraft:brick', 2)], 'Cooking Pot': [('minecraft:bowl', 4)],
            'Hunted: Bacon and Eggs': [('minecraft:brown_mushroom', 1)],
            'Caught: Cabbage Rolls': [('minecraft:dried_kelp', 4)],
            'Foraged: Bone Broth': [('minecraft:carrot', 1), ('minecraft:potato', 1)],
            'Grown: Beef Stew': [('minecraft:wheat', 3)], 'Noodle Soup': [('farmersdelight:onion', 2)],
            'Feed a Crowd': [('minecraft:glow_berries', 2)]}
for i, q in quests.items():
    got = [(r['id'], r['item']['id'], r.get('count', 1)) for r in q.get('rewards', [])]
    if i in SETTLED | KITCHEN:
        got = [r[1:] for r in got]
        want = STARTERS.get(title[i], [])
    else:
        want = [(*REWARDS[title[i]], 16)] if title[i] in REWARDS else []
    if got != want:
        problems.append(f'{title[i]} should reward {want}, not {got}')
    if title[i] in REWARDS and (q.get('shape') != 'hexagon' or REWARDS[title[i]][1] not in asked(i, False)):
        problems.append(f'{title[i]} should be a hexagon and ask for the mechanism it makes')
if set(live['reward_gates']) != REWARDS.keys() | STARTERS.keys():
    problems.append(f'the server gives rewards for {sorted(live["reward_gates"])}')
for t, gate in live['reward_gates'].items():
    if gate['problems'] or (gate['ways'] < 2 if t in REWARDS else gate['ways'] != 1):
        problems.append(f'reward of {t}: {gate}')
if any(r['team'] for l in live['quests'].values() for r in l['rewards']):
    problems.append('a reward is once per team, not once per player')

CLEARANCE = 0.2  # how far a line stays from quests it doesn't belong to; a normal quest is 1 across
page = {q['id']: c['id'] for c in chapters for q in c['quests']}
spot = {i: (q['x'], q['y'], q.get('size', 1) / 2) for i, q in quests.items()}
hidden_by_default = {q['id']: c.get('default_hide_dependency_lines', False) for c in chapters for q in c['quests']}


def drawn(d, i):
    """Whether FTB Quests draws the line from d to i. A setting for one line beats the one for the quest."""
    q = quests[i]
    hide = q.get('hide_dependency_lines', hidden_by_default[i])
    return not quests[d].get('hide_dependent_lines') and q.get('dep_line_visibility', {}).get(d, not hide)


edges = [(d, i) for i in quests for d in quests[i].get('dependencies', []) if d in quests]
lines = [e for e in edges if drawn(*e)]
for d, i in edges:
    if (d, i) not in lines or page[d] != page[i]:
        problems.append(f'the line from {title[d]} to {title[i]} is not drawn')


def side(a, b, p):
    """Which side of the line a-b the point p is on: positive, negative, or 0 when it's on the line."""
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])


def cross(a, b, c, d):
    """Whether the lines a-b and c-d meet. Two in the same straight row only do if they overlap."""
    return (side(a, b, c) * side(a, b, d) <= 0 and side(c, d, a) * side(c, d, b) <= 0
            and all(max(min(a[k], b[k]), min(c[k], d[k])) <= min(max(a[k], b[k]), max(c[k], d[k])) for k in (0, 1)))


def distance(p, a, b):
    length = math.dist(a, b) ** 2 or 1
    f = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / length))
    return math.dist(p, (a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])))


ids = list(quests)
for n, i in enumerate(ids):
    for j in ids[:n]:
        if page[i] == page[j] and math.dist(spot[i][:2], spot[j][:2]) < spot[i][2] + spot[j][2]:
            problems.append(f'{title[i]} overlaps {title[j]}')
for c in chapters:
    for h in c['images']:
        for q in c['quests']:
            x, y, r = spot[q['id']]
            if abs(h['x'] - x) < h['width'] / 2 + r and abs(h['y'] - y) < h['height'] / 2 + r:
                problems.append(f'the heading {headings[h["id"]][0]} overlaps {title[q["id"]]}')
for n, (d, i) in enumerate(lines):
    a, b = spot[d][:2], spot[i][:2]
    name = f'the line from {title[d]} to {title[i]}'
    if b[1] < a[1]:
        problems.append(f'{name} points up')
    for j, (x, y, r) in spot.items():
        if page[j] == page[i] and j not in (d, i) and distance((x, y), a, b) < r + CLEARANCE:
            problems.append(f'{name} touches {title[j]}')
    for d2, i2 in lines[:n]:
        # Lines that share a quest can only meet there, unless one lies on the other: caught above.
        if page[i] == page[i2] and not {d, i} & {d2, i2} and cross(a, b, spot[d2][:2], spot[i2][:2]):
            problems.append(f'{name} crosses the line from {title[d2]} to {title[i2]}')
for i, l in live['quests'].items():
    if i in quests:
        q = quests[i]
        mine = (q['x'], q['y'], q.get('shape') or data['default_quest_shape'],
                q.get('hide_dependency_lines', hidden_by_default[i]), page[i])
        if mine != (l['x'], l['y'], l['shape'], l['hides_lines'], l['chapter']):
            problems.append(f'server disagrees about where or how {title[i]} is drawn')

# ---- 6. simulated playthroughs
if len(live['supply_orders']) != 24 or not all(live['supply_orders'].values()):
    problems.append('the four supplies do not work in every order: ' + str(live['supply_orders']))
for run in ('in_order', 'ahead', 'main_path', 'copper_path', 'locomotive_path', 'guides_alone'):
    if live[run]['stuck']:
        problems.append(f'playthrough {run}: never finished ' + ', '.join(title.get(i, i) for i in live[run]['stuck']))
for run in ('in_order', 'main_path', 'copper_path', 'locomotive_path', 'guides_alone'):
    if live[run]['waiting_when_done']:
        problems.append(f'playthrough {run}: not finished on time ' + str(live[run]['waiting_when_done']))

print(f'{len(lines)} lines drawn, {len(edges) - len(lines)} hidden')
print(f'{len(quests)} quests ({len(SETTLED)} in Getting Settled, {len(KITCHEN)} in The Kitchen, {len(GUIDES)} guides), {len(seen)} ids, {len(lang)} texts, {len(own_quest)} items with a quest of their own')
print('\n'.join(['PROBLEMS:'] + problems) if problems else 'PASS')
sys.exit(bool(problems))
