// The block for the Nether sulfur deposit, found with Rock & Stone's scanner.
// Where it generates is in data/sbw/worldgen and data/create_rns/worldgen/structure_set.
// Those are plain data files on purpose: Rock & Stone's rnsEnableDeposits event replaces
// its whole deposit list, so using it for the Nether also changes the Overworld.

StartupEvents.registry('block', event => {
  // Borrows the look of TFMG's sulfur until it has its own texture.
  event.create('sbw:sulfur_deposit_block', 'create_rns:deposit').displayName('Sulfur Deposit').texture('tfmg:block/sulfur')
})
