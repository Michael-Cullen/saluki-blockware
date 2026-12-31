// Lets the Tarnished Crown go in the Curios head slot as well as the helmet slot.
// The curios:head item tag allows it there. This makes it work there, and stops two crowns being worn at once.
// It's a startup script so that players see the right bonuses and slots too, not just the server.
const $CrownTriState = Java.loadClass('net.neoforged.neoforge.common.util.TriState')
const $CrownModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $CrownEquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
const $CrownPlayer = Java.loadClass('net.minecraft.world.entity.player.Player')
const $CrownItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const $CrownCurios = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')

const isCrown = stack => String(stack.id) == 'irons_spellbooks:tarnished_helmet'

// Armour bonuses normally count only in the armour slot, so copy them, including the damage penalty and any upgrades.
// They need their own names: Iron's helmets share theirs, and one would replace the other.
NativeEvents.onEvent('top.theillusivec4.curios.api.event.CurioAttributeModifierEvent', event => {
  const slot = event.getSlotContext()
  if (slot.identifier() != 'head' || slot.cosmetic() || !isCrown(event.getItemStack())) return

  event.getItemStack().getAttributeModifiers().modifiers().forEach(entry => {
    const modifier = entry.modifier()
    if (modifier.amount() == 0 || !entry.slot().test($CrownEquipmentSlot.HEAD)) return
    event.addModifier(entry.attribute(), new $CrownModifier(modifier.id().withSuffix('_curio'), modifier.amount(), modifier.operation()))
  })
})

// Only the real head slot takes it, not the general or cosmetic ones, and not while another crown is worn as a helmet.
NativeEvents.onEvent('top.theillusivec4.curios.api.event.CurioCanEquipEvent', event => {
  if (!isCrown(event.getStack())) return
  const slot = event.getSlotContext()
  const worn = slot.entity() != null && isCrown(slot.entity().getItemBySlot($CrownEquipmentSlot.HEAD))
  if (slot.identifier() != 'head' || slot.cosmetic() || worn) event.setEquipResult($CrownTriState.FALSE)
})

// Putting a crown on as a helmet sends one in the head slot back to the inventory.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingEquipmentChangeEvent', event => {
  const player = event.getEntity()
  if (event.getSlot() != $CrownEquipmentSlot.HEAD || !(player instanceof $CrownPlayer) || !isCrown(event.getTo())) return

  $CrownCurios.getCuriosInventory(player).ifPresent(curios => curios.getStacksHandler('head').ifPresent(handler => {
    const stacks = handler.getStacks()
    for (let i = 0; i < stacks.getSlots(); i++) {
      let stack = stacks.getStackInSlot(i)
      if (!isCrown(stack)) continue
      stacks.setStackInSlot(i, $CrownItemStack.EMPTY)
      player.getInventory().placeItemBackInInventory(stack)
    }
  }))
})
