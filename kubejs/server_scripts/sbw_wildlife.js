// Wildlife and Photography: ticks animals a player had already found.
// Field Guide only reports new finds, so without this, pages opened before the
// chapter existed would never count. Runs a few seconds after each login.
const $SbwGuideProgress = Java.loadClass('com.evandev.fieldguide.server.progress.FieldGuideProgressManager')

PlayerEvents.loggedIn(event => {
  const player = event.player
  const server = event.server
  server.scheduleInTicks(100, () => {
    const progress = $SbwGuideProgress.getInstance().getProgress(player)
    if (!progress) return
    progress.getUnlockedEntries().forEach(entry => {
      const id = String(entry)
      if (!id.startsWith('entity:') || id.includes('#')) return
      const animal = id.substring('entity:'.length)
      // Entries that aren't on the page are not criteria, so the command does nothing.
      server.runCommandSilent(`advancement grant ${player.username} only sbw:quests/wildlife ${animal}`)
      server.runCommandSilent(`advancement grant ${player.username} only sbw:quests/any_animal ${animal}`)
    })
  })
})
