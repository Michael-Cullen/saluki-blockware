package sbw.tweaks.mixin.client;

import net.minecraft.client.gui.screens.recipebook.RecipeBookComponent;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

import vectorwing.farmersdelight.client.gui.CookingPotRecipeBookComponent;

/** Only the Cooking Pot's recipe book can open. */
@Mixin(RecipeBookComponent.class)
abstract class RecipeBookComponentMixin {
    @Inject(method = "setVisible", at = @At("HEAD"), cancellable = true)
    private void sbw_tweaks$keepOtherBooksClosed(boolean visible, CallbackInfo ci) {
        if (visible && !sbw_tweaks$isCookingPot()) {
            ci.cancel();
        }
    }

    /**
     * Saves remember which books were left open. Screens read that when they open and again every tick, so a book left
     * open before this mod was added would otherwise come back with no button to close it.
     */
    @Inject(method = "isVisibleAccordingToBookData", at = @At("HEAD"), cancellable = true)
    private void sbw_tweaks$ignoreSavedOpenState(CallbackInfoReturnable<Boolean> cir) {
        if (!sbw_tweaks$isCookingPot()) {
            cir.setReturnValue(false);
        }
    }

    private boolean sbw_tweaks$isCookingPot() {
        return (Object) this instanceof CookingPotRecipeBookComponent;
    }
}
