package sbw.tweaks;

import java.io.IOException;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.function.Consumer;

import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.logging.LogUtils;

import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.settings.KeyModifier;
import net.neoforged.neoforge.common.NeoForge;

import org.slf4j.Logger;

/**
 * Gives players who already have an {@code options.txt} the pack's key layout, once. KubeJS copies the same file for
 * players who don't have one yet.
 */
final class KeyLayout {
    private static final Logger LOGGER = LogUtils.getLogger();
    private static final String PREFIX = "key_";

    private static final Consumer<ClientTickEvent.Post> ON_FIRST_TICK = event -> onFirstTick();

    /**
     * Waits for the first tick because NeoForge reads modded keys from {@code options.txt} only after mods finish
     * loading. Any earlier, every modded key looks like its default, and saving would wipe the player's own choices.
     */
    static void register() {
        NeoForge.EVENT_BUS.addListener(ClientTickEvent.Post.class, ON_FIRST_TICK);
    }

    private static void onFirstTick() {
        NeoForge.EVENT_BUS.unregister(ON_FIRST_TICK);
        applyOnce();
    }

    /** Changes only keys still on their mod's own default, so a player's own choices stay. */
    private static void applyOnce() {
        if (SbwTweaksClient.KEY_LAYOUT_APPLIED.get()) {
            return;
        }
        var file = FMLPaths.GAMEDIR.get().resolve("kubejs/config/defaultoptions.txt");
        int changed = 0;
        try {
            for (var line : Files.readAllLines(file)) {
                int split = line.indexOf(':');
                if (line.startsWith(PREFIX) && split > 0
                        && apply(line.substring(PREFIX.length(), split), line.substring(split + 1).strip())) {
                    changed++;
                }
            }
        } catch (IOException e) {
            LOGGER.warn("Can't read the pack's key layout, so no keys were changed", e);
            return;
        }
        if (changed > 0) {
            KeyMapping.resetMapping();
            Minecraft.getInstance().options.save();
        }
        SbwTweaksClient.KEY_LAYOUT_APPLIED.set(true);
        SbwTweaksClient.KEY_LAYOUT_APPLIED.save();
        LOGGER.info("Applied the pack's key layout: {} keys changed", changed);
    }

    private static boolean apply(String name, String keyName) {
        var mapping = Arrays.stream(Minecraft.getInstance().options.keyMappings)
                .filter(candidate -> candidate.getName().equals(name))
                .findFirst();
        if (mapping.isEmpty()) {
            LOGGER.warn("The pack's key layout names {}, which no mod adds", name);
            return false;
        }
        if (!mapping.get().isDefault()) {
            return false;
        }
        try {
            mapping.get().setKeyModifierAndCode(KeyModifier.NONE, InputConstants.getKey(keyName));
            return true;
        } catch (IllegalArgumentException e) {
            LOGGER.warn("The pack's key layout gives {} an unknown key, {}", name, keyName);
            return false;
        }
    }

    private KeyLayout() {
    }
}
