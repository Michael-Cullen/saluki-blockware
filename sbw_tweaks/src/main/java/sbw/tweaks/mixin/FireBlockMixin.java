package sbw.tweaks.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;

import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.FireBlock;

import org.spongepowered.asm.mixin.Mixin;

/**
 * Mods call setFlammable during common setup, which NeoForge runs for many mods at once. It writes two plain hash maps,
 * so two calls at the same moment could break one and stop the game from loading. Now they take turns.
 */
@Mixin(FireBlock.class)
abstract class FireBlockMixin {
    @WrapMethod(method = "setFlammable")
    private void sbw_tweaks$takeTurns(Block block, int encouragement, int flammability, Operation<Void> original) {
        synchronized (this) {
            original.call(block, encouragement, flammability);
        }
    }
}
