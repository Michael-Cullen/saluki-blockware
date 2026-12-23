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
  const play = order => {
    const team = file.getOrCreateTeamData(UUID.randomUUID())
    const early = new JsonArray()
    order.forEach(quest => {
      const tasks = quest.getTasks().toArray()
      const needed = tasks.filter(t => !t.isOptionalForProgression(team))
      ;(needed.length ? needed : [tasks[tasks.length - 1]]).forEach(t => team.setProgress(t, t.getMaxProgress()))
      if (!team.isCompleted(quest)) early.add(String(quest.getCodeString()))
    })
    const stuck = new JsonArray()
    all.forEach(quest => { if (!team.isCompleted(quest)) stuck.add(String(quest.getCodeString())) })
    const o = new JsonObject()
    o.add('waiting_when_done', early)
    o.add('stuck', stuck)
    return o
  }
  const first = all.filter(q => !q.hasDependencies())
  root.add('in_order', play(all))
  root.add('ahead', play(all.filter(q => q.hasDependencies()).reverse().concat(first)))

  JsonIO.write('kubejs/quests.json', root)
  console.info('dumped ' + all.length + ' quests')
}
