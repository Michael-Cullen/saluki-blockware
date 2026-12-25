"""Checks the chapter 1 quest book against a real server.

  python docs/checks/chapter-1-quests/check_quests.py <server>/kubejs/dump.json <server>/kubejs/quests.json

dump.json comes from docs/checks/chapter-1/dump.js, quests.json from dump_quests.js next to this file.

1. Every item, icon, dependency and text key resolves, and the server loaded the same book.
2. No dependency loops, nothing consumed, item tasks ask for one.
3. Every quest can be done using only what earlier quests unlock. Machinery help quests sit off
   the main path, so their items count as soon as the help quest itself could be started.
4. The main path has its agreed shape, and no quest or dependency line covers another quest.
5. The simulated playthroughs finished: in order, by a player who is far ahead, with the four
   finds in every order, and without ever touching Welcome, the machinery help or the other branch.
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

# Samples where any item in a tag will do. FTB Quests can't ask for a tag, so a hidden advancement does.
SAMPLES = {'sbw:quests/any_log': 'minecraft:logs', 'sbw:quests/any_wooden_slab': 'minecraft:wooden_slabs'}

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
for i, q in quests.items():
    check_id(i)
    check_item(q['icon']['id'], title[i])
    check_text(f'quest.{i}.title')
    check_text(f'quest.{i}.quest_desc')
    sentences = len(re.findall(r'[.!?](?:\s|$)', ' '.join(lang.get(f'quest.{i}.quest_desc', []))))
    if not 2 <= sentences <= 4:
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
            if t['advancement'] not in SAMPLES:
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
            [(r['item']['id'], r.get('count', 1)) for r in q.get('rewards', [])])
    theirs = (l['title'], l['icon'], l['dependencies'], [t.get('item', t['title']) for t in l['tasks']],
              [(r['item'], r['count']) for r in l['rewards']])
    if mine != theirs:
        problems.append(f'server disagrees about {title[i]}: {mine} / {theirs}')
    if any(t.get('consumes') for t in l['tasks']):
        problems.append(f'{title[i]} uses items up')

for a, tag in SAMPLES.items():
    missed = set(tags[tag]) - set(live['samples'].get(a, []))
    if missed:
        problems.append(f'{a} ignores {sorted(missed)}')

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
    minecraft:string minecraft:mud minecraft:magma_block'''.split()) | set(tags['minecraft:logs_that_burn'])
STATION = {  # what a recipe type needs before it can run; types not listed are ignored
    'minecraft:crafting_shaped': [], 'minecraft:crafting_shapeless': [], 'kubejs:shaped': [], 'kubejs:shapeless': [],
    'minecraft:smelting': ['minecraft:furnace'], 'minecraft:blasting': ['minecraft:blast_furnace'],
    'minecraft:stonecutting': ['minecraft:stonecutter'], 'create:item_application': [],
    'create:pressing': ['create:mechanical_press'], 'create:compacting': ['create:mechanical_press', 'create:basin'],
    'create:mixing': ['create:mechanical_mixer', 'create:basin'], 'create:splashing': ['create:encased_fan'],
    'create:deploying': ['create:deployer'], 'create:crushing': ['create:crushing_wheel'],
    'create:cutting': ['create:mechanical_saw'], 'create:milling': ['create:millstone'],
    'create_mechanical_extruder:extruding': ['create_mechanical_extruder:mechanical_extruder'],
    'create:sequenced_assembly': [],
}
# What each checkmark claims you've built: recipes that must run, and items it needs.
LINES = {
    'Tree Farm and Slabs': (['create:cutting/runtime_generated/compat/minecraft/oak_log_to_stripped_oak_log',
                             'create:cutting/runtime_generated/compat/minecraft/stripped_oak_log_to_oak_planks',
                             'create:cutting/runtime_generated/compat/minecraft/oak_planks_to_oak_slab'],
                            ['create:mechanical_bearing']),
    'Kelp Farm': ([], ['create:mechanical_harvester', 'create:mechanical_bearing']),
    'Endless Andesite': (['sbw:extruding/andesite'], []),
    'Endless Clay': (['sbw:extruding/clay', 'create:milling/clay', 'sbw:extruding/sand'], []),
    'Algal Brick Line': (['architects_palette:algal_blend', 'architects_palette:smelting/algal_brick_from_algal_blend_smelting'],
                         ['create:mechanical_mixer', 'create:basin']),
    'Mixed Andesite Alloy': (['sbw:mixing/andesite_alloy'], []),
    'The Axial Line': (['sbw:sequenced_assembly/axial_mechanism'], ['create:belt_connector']),
    'Rubber Line': (['sbw:compacting/rubber_sheet'], ['create:fluid_pipe', 'create:mechanical_pump']),
    'The Hydraulic Line': (['sbw:sequenced_assembly/hydraulic_mechanism'], ['create:belt_connector']),
    'Extruded Deepslate': (['sbw:extruding/deepslate'], []),
    'Fresh Magma': (['sbw:blasting/magma_block'], []),
    'Washed Obsidian': (['create:splashing/magma_block'], []),
    'The Hardened Line': (['sbw:sequenced_assembly/hardened_mechanism'], ['create:belt_connector']),
    'Welcome': ([], []),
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
HELP = {'First Power', 'Put It to Work', 'Mechanical Press', 'Mechanical Mixer', 'Deployer', 'Encased Fan',
        'Mechanical Extruder', 'Pipes, Pump and Tank'}
help_ids = {i for i in quests if title[i] in HELP}


def with_help(done):
    while True:
        more = {h for h in help_ids - done if set(quests[h].get('dependencies', [])) <= done}
        if not more:
            return done
        done = done | more


for i in quests:
    done = with_help(ancestors.get(i, set()) | {i})
    have = reachable({item for item, where in own_quest.items() if not where & done})
    for item in asked(i, False) - have:
        problems.append(f'{title[i]}: {item} needs something from a later quest')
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
FINDS = {'Find Wood', 'Find Kelp', 'Find Clay', 'Find Andesite'}
GOALS = {'Tree Farm and Slabs', 'Kelp Farm', 'Endless Clay', 'Endless Andesite'}
SHAPE = {
    **{f: set() for f in FINDS}, 'Welcome': set(),
    'Algal Brick': {'Find Kelp', 'Find Clay'}, 'Andesite Alloy': {'Algal Brick', 'Find Andesite'},
    'A Saw': {'Find Wood'}, 'Axial Mechanism': {'A Saw', 'Andesite Alloy'},
    'Andesite Casing': {'Find Wood', 'Andesite Alloy'}, 'Andesite Machine': {'Axial Mechanism', 'Andesite Casing'},
    **{g: {'Andesite Machine'} for g in GOALS},
    'Algal Brick Line': {'Kelp Farm', 'Endless Clay'}, 'Mixed Andesite Alloy': {'Algal Brick Line', 'Endless Andesite'},
    'The Axial Line': {'Mixed Andesite Alloy', 'Tree Farm and Slabs'},
    'Fluid Extractor': {'Andesite Machine'}, 'A Bucket of Latex': {'Fluid Extractor'}, 'Rubber': {'A Bucket of Latex'},
    'Hydraulic Mechanism': {'Rubber'}, 'Copper Machine': {'Hydraulic Mechanism'}, 'Rubber Line': {'Copper Machine'},
    'The Hydraulic Line': {'Rubber Line', 'The Axial Line'},
    'A Magma Block': {'Andesite Machine'}, 'Extruded Deepslate': {'A Magma Block'}, 'Fresh Magma': {'Extruded Deepslate'},
    'Washed Obsidian': {'Fresh Magma'}, 'Hardened Mechanism': {'Washed Obsidian'}, 'Train Casing': {'Washed Obsidian'},
    'Locomotive Machine': {'Hardened Mechanism', 'Train Casing'},
    'The Hardened Line': {'Washed Obsidian', 'The Axial Line'},
    'Looking Ahead': {'The Axial Line'},  # the way to chapter 2 needs neither branch
}
by_title = {t: i for i, t in title.items()}
for t, want in SHAPE.items():
    got = {title.get(d, d) for d in quests[by_title[t]].get('dependencies', [])} if t in by_title else None
    if got != want:
        problems.append(f'{t} should depend on {sorted(want)}, not {got}')
LINE_QUESTS = {'Algal Brick Line', 'Mixed Andesite Alloy', 'The Axial Line', 'Rubber Line', 'The Hydraulic Line',
               'Extruded Deepslate', 'Fresh Magma', 'Washed Obsidian', 'The Hardened Line'}
for t in GOALS | LINE_QUESTS:
    required = {x['type'] for x in quests.get(by_title.get(t), {}).get('tasks', []) if not x.get('optional_task')}
    if 'checkmark' not in required or not required & {'item', 'advancement'}:
        problems.append(f'{t} needs both a sample and a build checkmark')
for t in ('Welcome', 'Pipes, Pump and Tank', 'Rails or Sky'):
    if t not in by_title or not quests[by_title[t]].get('optional'):
        problems.append(f'{t} should be optional')
for t, prize in {'Andesite Machine': 'axial', 'Copper Machine': 'hydraulic', 'Locomotive Machine': 'hardened'}.items():
    if [(r['item']['id'], r.get('count')) for r in quests.get(by_title.get(t), {}).get('rewards', [])] \
            != [(f'sbw:{prize}_mechanism', 16)]:
        problems.append(f'the {t} should give 16 {prize} mechanisms')

spot = {i: (q['x'], q['y'], q.get('size', 1) / 2) for i, q in quests.items()}
for i, (x, y, r) in spot.items():
    for j, (x2, y2, r2) in spot.items():
        if i < j and math.hypot(x - x2, y - y2) < r + r2:
            problems.append(f'{title[i]} overlaps {title[j]}')
    for d in quests[i].get('dependencies', []):
        ax, ay, _ = spot.get(d, (x, y, 0))
        length = (x - ax) ** 2 + (y - ay) ** 2 or 1
        for j, (px, py, r2) in spot.items():
            if j not in (i, d):
                f = max(0, min(1, ((px - ax) * (x - ax) + (py - ay) * (y - ay)) / length))
                if math.hypot(px - ax - f * (x - ax), py - ay - f * (y - ay)) < r2:
                    problems.append(f'the line from {title.get(d, d)} to {title[i]} runs through {title[j]}')

# ---- 5. simulated playthroughs
if len(live['find_orders']) != 24 or not all(live['find_orders'].values()):
    problems.append('the first quests do not work in every order: ' + str(live['find_orders']))
for run in ('in_order', 'ahead', 'main_path', 'copper_path', 'locomotive_path'):
    if live[run]['stuck']:
        problems.append(f'playthrough {run}: never finished ' + ', '.join(title.get(i, i) for i in live[run]['stuck']))
for run in ('in_order', 'main_path', 'copper_path', 'locomotive_path'):
    if live[run]['waiting_when_done']:
        problems.append(f'playthrough {run}: not finished on time ' + str(live[run]['waiting_when_done']))

print(f'{len(quests)} quests, {len(seen)} ids, {len(lang)} texts, {len(own_quest)} items with a quest of their own')
print('\n'.join(['PROBLEMS:'] + problems) if problems else 'PASS')
sys.exit(bool(problems))
