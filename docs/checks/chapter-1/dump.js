// Test only: adds /sbwdump, which writes every loaded recipe and item tag to kubejs/dump.json.
// Copy into a test server's kubejs/server_scripts, run /reload then /sbwdump, and check it with
//   python docs/checks/chapter-1/check_recipes.py <server>/kubejs/dump.json
ServerEvents.commandRegistry(ev => ev.register(ev.commands.literal('sbwdump').executes(ctx => { try { dump(ctx.source) } catch (e) { console.error('DUMPFAIL ' + e + ' ' + e.stack) } return 1 })))
function dump(event) {
  const Recipe = Java.loadClass('net.minecraft.world.item.crafting.Recipe')
  const JsonOps = Java.loadClass('com.mojang.serialization.JsonOps')
  const ops = event.server.registryAccess().createSerializationContext(JsonOps.INSTANCE)
  const JsonObject = Java.loadClass('com.google.gson.JsonObject')
  const out = new JsonObject(); let bad = 0; let n = 0
  event.server.getRecipeManager().getRecipes().forEach(h => {
    try { out.add(String(h.id()), Recipe.CODEC.encodeStart(ops, h.value()).getOrThrow()); n++ }
    catch (e) { bad++; const o = new JsonObject(); o.addProperty('type', 'FAILED ' + h.value()); try { o.addProperty('out', String(h.value().getResultItem(event.server.registryAccess()).toString())) } catch (e2) {}; out.add(String(h.id()), o) }
  })
  const tags = new JsonObject(); const JsonArray = Java.loadClass('com.google.gson.JsonArray')
  Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM.getTags().forEach(p => {
    const a = new JsonArray(); p.getSecond().forEach(h => a.add(String(h.getRegisteredName()))); tags.add(String(p.getFirst().location()), a) })
  const root = new JsonObject(); root.add('recipes', out); root.add('tags', tags)
  JsonIO.write('kubejs/dump.json', root)
  console.info('dumped ' + n + ' recipes, ' + bad + ' failed')
}
