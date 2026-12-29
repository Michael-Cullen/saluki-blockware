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
    q.addProperty('chapter', String(quest.getChapter().getCodeString()))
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
      o.addProperty('id', String(r.getCodeString()))
      o.addProperty('item', String(Items.getKey(r.getItem().getItem())))
      o.addProperty('count', r.getCount())
      o.addProperty('team', r.isTeamReward())
      rewards.add(o)
    })
    q.add('rewards', rewards)
    quests.add(String(quest.getCodeString()), q)
  })
  root.add('quests', quests)

  // The headings: images whose title is drawn on them.
  const headings = new JsonObject()
  file.getAllChapters().forEach(chapter => chapter.getImages().forEach(image => {
    if (!image.shouldDrawTextOnImage()) return
    const h = new JsonObject()
    h.addProperty('title', String(image.getTitle().getString()))
    h.addProperty('x', image.getX())
    h.addProperty('y', image.getY())
    headings.add(String(image.getCodeString()), h)
  }))
  root.add('headings', headings)

  // Playthroughs. "ahead" does every task before the first quest, then the first quest.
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

  // Each plan alone, without How This Chapter Works, First Iron Sheet, Getting Settled,
  // The Kitchen, the other branch or any Workshop Guide.
  const supplies = named(['Endless Andesite', 'Endless Clay', 'Kelp Farm', 'Tree Farm and Slabs'])
  const axial = supplies.concat(named(['Algal Brick Line', 'Mixed Andesite Alloy', 'A Saw', 'The Axial Line']))
  const copper = named(['Latex', 'Rubber Line']), hydraulic = named(['The Hydraulic Line'])
  const locomotive = named(['Extruded Deepslate', 'Fresh Magma', 'Washed Obsidian']), hardened = named(['The Hardened Line'])
  const alone = run => play(run, run)
  root.add('main_path', alone(axial.concat(named(['Looking Ahead']))))
  root.add('copper_path', alone(copper.concat(axial, hydraulic)))
  root.add('locomotive_path', alone(locomotive.concat(axial, hardened)))
  // Getting Settled, The Kitchen and every Workshop Guide can be done first, in any order.
  root.add('guides_alone', alone(all.filter(q => String(q.getChapter().getTitle().getString()) != 'Chapter 1').reverse()))

  // A chapter should count as complete after its last required quest, whichever that is, and not
  // after any one quest.
  const doneEarly = new JsonObject()
  file.getAllChapters().forEach(chapter => {
    const wrong = new JsonArray()
    const mine = all.filter(q => q.getChapter() == chapter)
    const finish = (team, quest) => quest.getTasks().forEach(t => team.setProgress(t, t.getMaxProgress()))
    mine.forEach(quest => {
      const name = String(quest.getTitle().getString())
      const single = file.getOrCreateTeamData(UUID.randomUUID())
      finish(single, quest)
      if (single.isCompleted(chapter)) wrong.add('after only ' + name)
      if (quest.isOptional()) return
      const team = file.getOrCreateTeamData(UUID.randomUUID())
      all.forEach(q => { if (q != quest) finish(team, q) })
      if (team.isCompleted(chapter)) wrong.add('without ' + name)
      finish(team, quest)
      if (!team.isCompleted(chapter)) wrong.add('not even after ' + name)
    })
    doneEarly.add(String(chapter.getCodeString()), wrong)
  })
  root.add('chapters_done_early', doneEarly)

  // The four supplies in all 24 orders: each finishes by itself, and the alloy follows.
  const orders = new JsonObject()
  const permute = (left, done) => {
    if (left.length) return left.forEach(q => permute(left.filter(o => o != q), done.concat([q])))
    const run = alone(done.concat(named(['Algal Brick Line', 'Mixed Andesite Alloy'])))
    const ok = run.get('waiting_when_done').size() == 0 && run.get('stuck').size() == 0
    orders.addProperty(done.map(q => String(q.getTitle().getString())).join(', '), ok)
  }
  permute(supplies, [])
  root.add('supply_orders', orders)

  // A reward opens only once every upstream quest and all of its own tasks are done,
  // whichever comes last. Each player on the team then claims it once.
  const player = UUID.randomUUID(), teammate = UUID.randomUUID()
  const rewards = new JsonObject()
  all.filter(q => q.getRewards().size() > 0).forEach(line => {
    const problems = new JsonArray()
    const parts = []
    all.forEach(q => { if (q == line || line.hasDependency(q)) q.getTasks().forEach(t => { if (q == line || !t.isOptionalForProgression(null)) parts.push(t) }) })
    line.getRewards().toArray().forEach(reward => parts.forEach(last => {
      const team = file.getOrCreateTeamData(UUID.randomUUID())
      const state = () => String(team.getClaimType(player, reward))
      all.forEach(q => q.getTasks().forEach(t => { if (t != last) team.setProgress(t, t.getMaxProgress()) }))
      const name = String(last.getTitle().getString())
      if (state() != 'CANT_CLAIM') problems.add('open without ' + name)
      team.setProgress(last, last.getMaxProgress())
      if (state() != 'CAN_CLAIM') problems.add('still closed after ' + name)
      if (!team.markRewardAsClaimed(player, reward, 1)) problems.add('could not claim')
      if (state() != 'CLAIMED' || team.markRewardAsClaimed(player, reward, 2)) problems.add('claimed twice')
      if (String(team.getClaimType(teammate, reward)) != 'CAN_CLAIM') problems.add('a teammate could not claim')
    }))
    const o = new JsonObject()
    o.addProperty('ways', parts.length)
    o.add('problems', problems)
    rewards.add(String(line.getTitle().getString()), o)
  })
  root.add('reward_gates', rewards)

  // Which advancements the book can use loaded, and what the ones that ask for an item really accept.
  const advancements = new JsonArray()
  file.server.getAdvancements().getAllAdvancements().forEach(a => {
    const id = String(a.id())
    if (id.startsWith('sbw:quests/') || id.startsWith('farmersdelight:main/')) advancements.add(id)
  })
  root.add('advancements', advancements)
  const samples = new JsonObject()
  ;['any_wooden_slab', 'any_bed', 'any_simple_meal', 'any_raw_fish', 'any_foraged_food'].forEach(name => {
    const accepted = new JsonArray()
    const holder = file.server.getAdvancements().get(ResourceLocation.parse('sbw:quests/' + name))
    const rule = holder.value().criteria().get('has_item').triggerInstance().items().get(0)
    Items.forEach(item => { if (rule.test(item.getDefaultInstance())) accepted.add(String(Items.getKey(item))) })
    samples.add('sbw:quests/' + name, accepted)
  })
  root.add('samples', samples)

  // Farmer's Delight lists its knives one by one, each as a way to earn the advancement.
  const knives = new JsonArray()
  const ways = file.server.getAdvancements().get(ResourceLocation.parse('farmersdelight:main/craft_knife')).value().criteria()
  ways.values().forEach(way => {
    const rule = way.triggerInstance().items().get(0)
    Items.forEach(item => { if (rule.test(item.getDefaultInstance())) knives.add(String(Items.getKey(item))) })
  })
  root.add('knives', knives)

  JsonIO.write('kubejs/quests.json', root)
  console.info('dumped ' + all.length + ' quests')
}
