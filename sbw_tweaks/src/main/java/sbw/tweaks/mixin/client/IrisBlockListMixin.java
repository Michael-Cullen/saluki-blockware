package sbw.tweaks.mixin.client;

import it.unimi.dsi.fastutil.objects.Object2IntMap;

import net.minecraft.world.level.block.state.BlockState;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import sbw.tweaks.OreGlow;

/** Lets {@link OreGlow} add to Iris's block list before Iris compares it with the old one and rebuilds chunks. */
@Pseudo
@Mixin(targets = "net.irisshaders.iris.shaderpack.materialmap.WorldRenderingSettings", remap = false)
abstract class IrisBlockListMixin {
    // require = 0: a changed Iris must not stop the game. OreGlow logs it instead.
    @Inject(
            method = "setBlockStateIds(Lit/unimi/dsi/fastutil/objects/Object2IntMap;)V",
            at = @At("HEAD"),
            require = 0)
    private void sbw_tweaks$addModdedOres(Object2IntMap<BlockState> materials, CallbackInfo ci) {
        OreGlow.apply(materials);
    }
}
