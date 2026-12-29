package sbw.tweaks.mixin;

import java.util.List;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;

import net.minecraft.world.level.block.state.BlockState;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;

import appeng.core.definitions.AEBlocks;
import appeng.decorative.solid.BuddingCertusQuartzBlock;
import appeng.worldgen.meteorite.MeteoritePlacer;

/**
 * Meteorites hold plain certus quartz blocks where AE2 would place budding ones, so renewable certus has to be
 * automated.
 */
@Mixin(MeteoritePlacer.class)
abstract class MeteoritePlacerMixin {
    /**
     * AE2 picks each floor block from this list by random index, and uses the index to decide whether a bud goes on
     * top. Swapping entries without changing the list's length or order keeps every random roll, and so the rest of the
     * meteorite, the same as without this mod.
     */
    @ModifyReturnValue(method = "getQuartzBudList", at = @At("RETURN"))
    private List<BlockState> sbw_tweaks$replaceBuddingQuartz(List<BlockState> floorBlocks) {
        var plainQuartz = AEBlocks.QUARTZ_BLOCK.block().defaultBlockState();
        return floorBlocks.stream()
                .map(state -> state.getBlock() instanceof BuddingCertusQuartzBlock ? plainQuartz : state)
                .toList();
    }
}
