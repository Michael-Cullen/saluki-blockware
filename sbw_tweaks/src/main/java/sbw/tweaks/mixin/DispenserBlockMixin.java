package sbw.tweaks.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;

import net.minecraft.core.dispenser.DispenseItemBehavior;
import net.minecraft.world.level.ItemLike;
import net.minecraft.world.level.block.DispenserBlock;

import org.spongepowered.asm.mixin.Mixin;

/** The same problem as {@link FireBlockMixin}, for the list of what dispensers do with each item. */
@Mixin(DispenserBlock.class)
abstract class DispenserBlockMixin {
    @WrapMethod(method = "registerBehavior")
    private static void sbw_tweaks$takeTurns(ItemLike item, DispenseItemBehavior behavior, Operation<Void> original) {
        synchronized (DispenserBlock.DISPENSER_REGISTRY) {
            original.call(item, behavior);
        }
    }

    @WrapMethod(method = "registerProjectileBehavior")
    private static void sbw_tweaks$takeTurns(ItemLike item, Operation<Void> original) {
        synchronized (DispenserBlock.DISPENSER_REGISTRY) {
            original.call(item);
        }
    }
}
