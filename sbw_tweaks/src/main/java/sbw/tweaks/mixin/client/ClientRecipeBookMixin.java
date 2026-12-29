package sbw.tweaks.mixin.client;

import java.util.ArrayList;

import net.minecraft.client.ClientRecipeBook;
import net.minecraft.world.item.crafting.RecipeHolder;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

import vectorwing.farmersdelight.common.registry.ModRecipeTypes;

/** Sorts only Cooking Pot recipes into the book, so the thousands no book can show cost nothing at login. */
@Mixin(ClientRecipeBook.class)
abstract class ClientRecipeBookMixin {
    @ModifyVariable(method = "setupCollections", at = @At("HEAD"), argsOnly = true)
    private Iterable<RecipeHolder<?>> sbw_tweaks$onlyCookingPotRecipes(Iterable<RecipeHolder<?>> recipes) {
        var potRecipes = new ArrayList<RecipeHolder<?>>();
        for (var recipe : recipes) {
            if (recipe.value().getType() == ModRecipeTypes.COOKING.get()) {
                potRecipes.add(recipe);
            }
        }
        return potRecipes;
    }
}
