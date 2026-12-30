package sbw.tweaks;

import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.config.ModConfig;
import net.neoforged.neoforge.common.ModConfigSpec;

/** Client settings, in {@code config/sbw_tweaks-client.toml}. */
@Mod(value = "sbw_tweaks", dist = Dist.CLIENT)
public final class SbwTweaksClient {
    public static final ModConfigSpec.DoubleValue WATERFALL_SOUND_RANGE;
    static final ModConfigSpec.BooleanValue KEY_LAYOUT_APPLIED;
    private static final ModConfigSpec SPEC;

    static {
        var builder = new ModConfigSpec.Builder();
        WATERFALL_SOUND_RANGE = builder
                .comment("How many blocks away Streams Reflowing's waterfalls fade to silence.")
                .defineInRange("waterfallSoundRange", 4.0, 1.0, 256.0);
        KEY_LAYOUT_APPLIED = builder
                .comment("Whether the pack's key layout has been applied to this install. Set to false to apply it again at the",
                        "next launch. It only changes keys that are still on their mod's own default.")
                .define("keyLayoutApplied", false);
        SPEC = builder.build();
    }

    public SbwTweaksClient(IEventBus modBus, ModContainer container) {
        container.registerConfig(ModConfig.Type.CLIENT, SPEC);
        KeyLayout.register();
        OreGlow.register(modBus);
    }
}
