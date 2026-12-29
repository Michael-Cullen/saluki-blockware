package sbw.tweaks.mixin.client;

import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.ImageButton;
import net.minecraft.client.gui.components.WidgetSprites;
import net.minecraft.client.gui.screens.recipebook.RecipeBookComponent;
import net.minecraft.network.chat.Component;

import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Hides the ordinary recipe book button on every screen. The Cooking Pot's button has its own sprite set, so it stays.
 */
@Mixin(ImageButton.class)
abstract class ImageButtonMixin extends AbstractWidget {
    @Shadow
    @Final
    protected WidgetSprites sprites;

    private ImageButtonMixin(int x, int y, int width, int height, Component message) {
        super(x, y, width, height, message);
    }

    /** The other two constructors call this one. */
    @Inject(
            method = "<init>(IIIILnet/minecraft/client/gui/components/WidgetSprites;Lnet/minecraft/client/gui/components/Button$OnPress;Lnet/minecraft/network/chat/Component;)V",
            at = @At("RETURN"))
    private void sbw_tweaks$hideRecipeBookButton(CallbackInfo ci) {
        if (RecipeBookComponent.RECIPE_BUTTON_SPRITES.equals(sprites)) {
            visible = false;
            active = false;
        }
    }
}
