// Test only: adds /sbwquests, which writes what FTB Quests really loaded to kubejs/quests.json,
// and plays the whole book with a made-up team to prove it can be finished.
// Copy into a test server's kubejs/server_scripts, run /reload then /sbwquests.
ServerEvents.commandRegistry(ev => ev.register(ev.commands.literal('sbwquests').executes(ctx => {
  try { sbwQuests() } catch (e) { console.error('QUESTDUMPFAIL ' + e + ' ' + e.stack) }
  return 1
})))

function sbwQuests() {
  const JsonObject = Java.loadClass('com.google.gson.JsonObject')
  const JsonArray = Java.loadClass('com.google.gson.JsonArray')
  const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  const UUID = Java.loadClass('java.util.UUID')
  const Items = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM
  const file = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE
  const CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const root = new JsonObject()

  const items = new JsonArray()
  Items.keySet().forEach(id => items.add(String(id)))
  root.add('items', items)

  // Everything the mod loaded. A missing item shows up here as ftbquests:missing_item.
  const quests = new JsonObject()
  const all = []
  file.forAllQuests(quest => {
    all.push(quest)
    const q = new JsonObject()
    q.addProperty('title', String(quest.getTitle().getString()))
    const saved = new CompoundTag()
    quest.writeData(saved, file.server.registryAccess())
    q.addProperty('icon', String(saved.getCompound('icon').getString('id')))
    q.addProperty('dependencies', quest.streamDependencies().count())
    q.addProperty('x', quest.getX())
    q.addProperty('y', quest.getY())
    q.addProperty('shape', String(quest.getShape()))
    q.addProperty('hides_lines', quest.shouldHideDependencyLines())
    const tasks = new JsonArray()
    quest.getTasks().forEach(t => {
      const o = new JsonObject()
      const type = String(t.getType().getTypeId())
      o.addProperty('type', type)
      o.addProperty('title', String(t.getTitle().getString()))
      if (type == 'ftbquests:item') {
        o.addProperty('item', String(Items.getKey(t.getItemStack().getItem())))
        o.addProperty('consumes', t.consumesResources())
      }
      tasks.add(o)
    })
    q.add('tasks', tasks)
    const rewards = new JsonArray()
    quest.getRewards().forEach(r => {
      const o = new JsonObject()
      o.addProperty('item', String(Items.getKey(r.getItem().getItem())))
      o.addProperty('count', r.getCount())
      rewards.add(o)
    })
    q.add('rewards', rewards)
    quests.add(String(quest.getCodeString()), q)
  })
  root.add('quests', quests)

  // Two playthroughs. "ahead" does every task before the first quest, then the first quest.
  // Quests with only optional tasks get just their last one, to prove any one is enough.
  const play = (order, mustFinish) => {
    const team = file.getOrCreateTeamData(UUID.randomUUID())
    const early = new JsonArray()
    order.forEach(quest => {
      const tasks = quest.getTasks().toArray()
      const needed = tasks.filter(t => !t.isOptionalForProgression(team))
      ;(needed.length ? needed : [tasks[tasks.length - 1]]).forEach(t => team.setProgress(t, t.getMaxProgress()))
      if (!team.isCompleted(quest)) early.add(String(quest.getCodeString()))
    })
    const stuck = new JsonArray()
    ;(mustFinish || all).forEach(quest => { if (!team.isCompleted(quest)) stuck.add(String(quest.getCodeString())) })
    const o = new JsonObject()
    o.add('waiting_when_done', early)
    o.add('stuck', stuck)
    return o
  }
  const first = all.filter(q => !q.hasDependencies())
  const named = names => names.map(n => all.find(q => String(q.getTitle().getString()) == n))
  root.add('in_order', play(all))
  root.add('ahead', play(all.filter(q => q.hasDependencies()).reverse().concat(first)))

  // The main path alone, without Welcome or any machinery help. Only quests on it must finish.
  const path = named(['Find Andesite', 'Find Clay', 'Find Kelp', 'Find Wood', 'Algal Brick', 'Andesite Alloy', 'A Saw',
    'Axial Mechanism', 'Andesite Casing', 'Andesite Machine', 'Kelp Farm', 'Endless Andesite', 'Endless Clay',
    'Tree Farm and Slabs', 'Algal Brick Line', 'Mixed Andesite Alloy', 'The Axial Line'])
  root.add('main_path', play(path, path))
  // Each branch alone: up to its machine before the Axial line exists, then its own lines at the end.
  const branch = (start, end) => {
    const run = path.slice(0, 10).concat(named(start), path.slice(10), named(end))
    return play(run, run)
  }
  root.add('copper_path', branch(['Fluid Extractor', 'A Bucket of Latex', 'Rubber', 'Hydraulic Mechanism',
    'Copper Machine', 'Rubber Line'], ['The Hydraulic Line']))
  root.add('locomotive_path', branch(['A Magma Block', 'Extruded Deepslate', 'Fresh Magma', 'Washed Obsidian',
    'Hardened Mechanism', 'Train Casing', 'Locomotive Machine'], ['The Hardened Line']))

  // The four finds in all 24 orders: each finishes by itself, and the alloy follows.
  const orders = new JsonObject()
  const permute = (left, done) => {
    if (left.length) return left.forEach(q => permute(left.filter(o => o != q), done.concat([q])))
    const run = play(done.concat(named(['Algal Brick', 'Andesite Alloy'])), done)
    const ok = run.get('waiting_when_done').size() == 0 && run.get('stuck').size() == 0
    orders.addProperty(done.map(q => String(q.getTitle().getString())).join(', '), ok)
  }
  permute(path.slice(0, 4), [])
  root.add('find_orders', orders)

  // What the hidden "any log" and "any slab" advancements really accept.
  const samples = new JsonObject()
  ;['any_log', 'any_wooden_slab'].forEach(name => {
    const accepted = new JsonArray()
    const holder = file.server.getAdvancements().get(ResourceLocation.parse('sbw:quests/' + name))
    const rule = holder.value().criteria().get('has_item').triggerInstance().items().get(0)
    Items.forEach(item => { if (rule.test(item.getDefaultInstance())) accepted.add(String(Items.getKey(item))) })
    samples.add('sbw:quests/' + name, accepted)
  })
  root.add('samples', samples)

  JsonIO.write('kubejs/quests.json', root)
  console.info('dumped ' + all.length + ' quests')
}
