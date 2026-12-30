// Lootr drops a chest from its queue if the chunk goes out of range before the chunks around it
// have loaded, and only queues it again when that chunk reloads. Until then it looks like an
// ordinary chest: opening it still converts it, but breaking it could lose the loot.
// So every 5 seconds, offer Lootr the containers near each player again. It ignores anything
// without a loot table and anything it has already converted.
const $LootrQueue = Java.loadClass('noobanidus.mods.lootr.common.block.entity.BlockEntityTicker')
const $LootrContainer = Java.loadClass('net.minecraft.world.RandomizableContainer')
const LOOTR_RADIUS = 3 // chunks

ServerEvents.tick(event => {
  if (event.server.tickCount % 100 !== 0) return
  event.server.getPlayerList().getPlayers().forEach(player => {
    const level = player.serverLevel()
    const centre = player.chunkPosition()
    let chunk = null
    for (let x = centre.x - LOOTR_RADIUS; x <= centre.x + LOOTR_RADIUS; x++) {
      for (let z = centre.z - LOOTR_RADIUS; z <= centre.z + LOOTR_RADIUS; z++) {
        // Never loads a chunk: this is null if it isn't ready.
        chunk = level.getChunkSource().getChunkNow(x, z)
        if (chunk == null) continue
        chunk.getBlockEntities().values().forEach(entity => {
          if (entity instanceof $LootrContainer && entity.getLootTable() != null) {
            $LootrQueue.addEntity(entity, level, chunk.getPos())
          }
        })
      }
    }
  })
})
