package sbw.tweaks.mixin.client;

import com.llamalad7.mixinextras.injector.ModifyReturnValue;
import com.mojang.blaze3d.audio.Listener;

import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.client.sounds.SoundEngine;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.tags.FluidTags;

import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;

import sbw.tweaks.SbwTweaksClient;

/**
 * Fades Streams Reflowing's waterfall sounds with distance. They play with attenuation off, so the range in a
 * {@code sounds.json} has no effect on them.
 */
@Mixin(SoundEngine.class)
abstract class SoundEngineMixin {
    /** Too quiet to hear. At exactly zero, moving the Ambient slider would stop the sound for good. */
    private static final float SBW_TWEAKS$INAUDIBLE = 0.0001F;

    @Shadow
    @Final
    private Listener listener;

    /** The engine asks for this every tick for sounds that can change while they play. */
    @ModifyReturnValue(
            method = "calculateVolume(Lnet/minecraft/client/resources/sounds/SoundInstance;)F",
            at = @At("RETURN"))
    private float sbw_tweaks$fadeWaterfalls(float volume, SoundInstance sound) {
        var id = sound.getLocation();
        if (volume <= SBW_TWEAKS$INAUDIBLE
                || !id.getNamespace().equals("streamsreflowing")
                || !id.getPath().startsWith("waterfall_")) {
            return volume;
        }
        double range = SbwTweaksClient.WATERFALL_SOUND_RANGE.get();
        double fade = 1.0 - sbw_tweaks$distanceToFall(sound, range) / range;
        return Math.max((float) (volume * fade), SBW_TWEAKS$INAUDIBLE);
    }

    /**
     * The sound sits at the foot of the fall, which would leave a tall one silent from halfway up. So this follows the
     * water straight up from there, as far as the listener's height, and measures to the nearest point.
     */
    private double sbw_tweaks$distanceToFall(SoundInstance sound, double range) {
        var ear = listener.getTransform().position();
        double sideways = Math.hypot(ear.x - sound.getX(), ear.z - sound.getZ());
        double y = sound.getY();
        var level = Minecraft.getInstance().level;
        if (level != null && sideways < range) {
            var pos = BlockPos.containing(sound.getX(), y, sound.getZ()).mutable();
            while (y < ear.y && level.getFluidState(pos).is(FluidTags.WATER)) {
                y = Math.min(pos.getY() + 1.0, ear.y);
                pos.move(Direction.UP);
            }
        }
        return Math.hypot(sideways, ear.y - y);
    }
}
