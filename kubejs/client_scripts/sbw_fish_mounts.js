// Draws Naturalist's fish properly on Aquaculture's fish mounts.
// The mount expects a fish to be drawn lying on its side, as vanilla fish are out of water.
// Naturalist's aren't, so without this they would show from above.
const $FishQuaternion = Java.loadClass('org.joml.Quaternionf')
const $MountedBlobfish = Java.loadClass('com.crispytwig.naturalist.world.entity.animal.fish.Blobfish')

const mountedFishTurn = new $FishQuaternion().rotationZ(-Math.PI / 2)

// How far to move each fish so it sits centred on the mount, in blocks: down, out from the wall, towards its nose.
const mountedFish = [
  [$MountedBlobfish, 0.16, 0.36, -0.09],
  [Java.loadClass('com.crispytwig.naturalist.world.entity.animal.fish.Anglerfish'), 0.375, 0.3, -0.03],
  [Java.loadClass('com.crispytwig.naturalist.world.entity.animal.fish.Bass'), 0.1, 0.1, 0.03],
  [Java.loadClass('com.crispytwig.naturalist.world.entity.animal.fish.Catfish'), 0.22, 0.31, 0.1],
  [Java.loadClass('com.crispytwig.naturalist.world.entity.animal.fish.Piranha'), 0.25, 0.15, 0.12]
]

NativeEvents.onEvent('net.neoforged.neoforge.client.event.RenderLivingEvent$Pre', event => {
  const entity = event.getEntity()
  // A fish on a mount is only a model: its AI is off and it was never added to the world.
  if (entity.isAddedToLevel() || !(entity.isNoAi && entity.isNoAi())) return

  const fish = mountedFish.find(entry => entity instanceof entry[0])
  if (!fish) return

  // Blobfish are grey only in deep water. The model is already chosen for this frame, so skip it once.
  if (fish[0] == $MountedBlobfish && entity.isGray()) {
    entity.setGray(false)
    event.setCanceled(true)
    return
  }

  const pose = event.getPoseStack()
  pose['translate(double,double,double)'](-fish[1], fish[2], fish[3])
  pose['mulPose(org.joml.Quaternionf)'](mountedFishTurn)
})
