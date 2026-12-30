// Two kinds of allowed block still have to stay put with Carry On:
// - a structure chest that hasn't been opened, because it still has to become a Lootr chest
// - anything on an assembled ship or other moving structure (Sable)
// This runs before Carry On sees the click, and makes it treat the carry key as not held.
// The click then does what it normally would, such as opening the chest.
const $CarryPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const $CarryData = Java.loadClass('tschipp.carryon.common.carry.CarryOnDataManager')
const $CarryLootContainer = Java.loadClass('net.minecraft.world.RandomizableContainer')
const $CarrySable = Java.loadClass('dev.ryanhcode.sable.Sable')

NativeEvents.onEvent($CarryPriority.HIGHEST, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', event => {
  const level = event.getLevel()
  if (level.isClientSide()) return
  const carry = $CarryData.getCarryData(event.getEntity())
  if (carry.isCarrying() || !carry.isKeyPressed()) return

  const entity = level.getBlockEntity(event.getPos())
  if (entity == null) return
  const unopened = entity instanceof $CarryLootContainer && entity.getLootTable() != null
  const onShip = $CarrySable.HELPER['getContaining(net.minecraft.world.level.block.entity.BlockEntity)'](entity) != null
  if (unopened || onShip) carry.setKeyPressed(false)
})
