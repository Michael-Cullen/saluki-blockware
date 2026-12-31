// Lets Naturalist's fish go on Aquaculture's fish mounts.
// Aquaculture only accepts fish from its own list, and being on that list also sets a fish's weight.
// So this puts the fish on the mount directly and leaves the list alone.
// sbw_fish_mounts.js in client_scripts turns them to face the right way.
const $FishMountPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const $FishMount = Java.loadClass('com.teammetallurgy.aquaculture.entity.FishMountEntity')
const $FishMountResult = Java.loadClass('net.minecraft.world.InteractionResult')

// Each needs an entity with the same ID as the item, because the mount draws the entity.
const mountableFish = [
  'naturalist:anglerfish',
  'naturalist:bass',
  'naturalist:blobfish',
  'naturalist:catfish',
  'naturalist:piranha'
]

// Lowest priority, so a claim that blocks the click has already done so.
NativeEvents.onEvent($FishMountPriority.LOWEST, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
  const mount = event.getTarget()
  if (!(mount instanceof $FishMount) || event.getLevel().isClientSide()) return
  if (!mount.getDisplayedItem().isEmpty()) return

  const stack = event.getItemStack()
  if (!mountableFish.includes(String(stack.id))) return

  mount.setDisplayedItem(stack)
  if (!event.getEntity().getAbilities().instabuild) stack.shrink(1)
  event.setCancellationResult($FishMountResult.CONSUME)
  event.setCanceled(true)
})
