package sbw.tweaks;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.mojang.logging.LogUtils;

import it.unimi.dsi.fastutil.objects.Object2IntMap;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModList;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;

import org.slf4j.Logger;

/**
 * Makes modded ores glow with Complementary Shaders patched by Euphoria Patches. The shader decides how a block glows
 * from the number its block list gives it. Iris holds that list in memory, and this gives each ore below the same
 * number as a vanilla ore. No shader file is read or changed.
 */
public final class OreGlow {
    private static final Logger LOGGER = LogUtils.getLogger();
    private static final String IRIS = "net.irisshaders.iris.Iris";
    private static final String IRIS_SETTINGS = "net.irisshaders.iris.shaderpack.materialmap.WorldRenderingSettings";

    /**
     * Ore to the vanilla ore it glows like. Each vanilla rule picks the pixels to light by their colour, so these were
     * chosen by running the rules on the ores' own textures. Coal is missing because no rule lights it.
     */
    private static final Map<String, Block> GLOWS_LIKE = new LinkedHashMap<>();

    static {
        GLOWS_LIKE.put("tfmg:nickel_ore", Blocks.COPPER_ORE);
        GLOWS_LIKE.put("tfmg:deepslate_nickel_ore", Blocks.DEEPSLATE_COPPER_ORE);
        GLOWS_LIKE.put("tfmg:lead_ore", Blocks.NETHER_QUARTZ_ORE);
        GLOWS_LIKE.put("tfmg:deepslate_lead_ore", Blocks.NETHER_QUARTZ_ORE);
        GLOWS_LIKE.put("tfmg:sulfur", Blocks.IRON_ORE);
        GLOWS_LIKE.put("irons_spellbooks:mithril_ore", Blocks.EMERALD_ORE);
        GLOWS_LIKE.put("irons_spellbooks:deepslate_mithril_ore", Blocks.DEEPSLATE_EMERALD_ORE);
        GLOWS_LIKE.put("create_rns:iron_deposit_block", Blocks.IRON_ORE);
        GLOWS_LIKE.put("create_rns:copper_deposit_block", Blocks.COPPER_ORE);
        GLOWS_LIKE.put("create_rns:gold_deposit_block", Blocks.GOLD_ORE);
        GLOWS_LIKE.put("create_rns:zinc_deposit_block", Blocks.NETHER_QUARTZ_ORE);
        GLOWS_LIKE.put("create_rns:lead_deposit_block", Blocks.NETHER_QUARTZ_ORE);
        GLOWS_LIKE.put("create_rns:nickel_deposit_block", Blocks.IRON_ORE);
        GLOWS_LIKE.put("create_rns:lapis_deposit_block", Blocks.LAPIS_ORE);
        GLOWS_LIKE.put("create_rns:redstone_deposit_block", Blocks.IRON_ORE);
        GLOWS_LIKE.put("sbw:sulfur_deposit_block", Blocks.IRON_ORE);
    }

    private static boolean warned;

    static void register(IEventBus modBus) {
        modBus.addListener(FMLClientSetupEvent.class, event -> checkIris());
    }

    /** The mixin skips quietly when Iris has changed, so this says so in the log. */
    private static void checkIris() {
        if (!ModList.get().isLoaded("iris")) {
            return;
        }
        try {
            Class.forName(IRIS_SETTINGS).getMethod("setBlockStateIds", Object2IntMap.class);
            currentShader();
        } catch (ReflectiveOperationException | LinkageError e) {
            warnOnce(e.toString());
        }
    }

    /** Called with Iris's list each time a shader loads, before Iris uses it. */
    public static void apply(Object2IntMap<BlockState> materials) {
        try {
            var shader = currentShader();
            // The numbers mean something else, or nothing, in any other shader.
            if (materials == null || shader == null
                    || !shader.contains("Complementary") || !shader.contains("EuphoriaPatches")) {
                return;
            }
            int count = 0;
            List<String> unmatched = new ArrayList<>();
            for (var entry : GLOWS_LIKE.entrySet()) {
                var ore = BuiltInRegistries.BLOCK.getOptional(ResourceLocation.parse(entry.getKey()));
                if (ore.isEmpty()) {
                    continue;
                }
                var like = entry.getValue().defaultBlockState();
                if (!materials.containsKey(like)) {
                    unmatched.add(entry.getKey());
                    continue;
                }
                int material = materials.getInt(like);
                for (var state : ore.get().getStateDefinition().getPossibleStates()) {
                    materials.put(state, material);
                }
                count++;
            }
            LOGGER.info("Made {} modded ores glow in {}", count, shader);
            if (!unmatched.isEmpty()) {
                warnOnce("the shader doesn't list the vanilla ores for " + unmatched);
            }
        } catch (ReflectiveOperationException | RuntimeException | LinkageError e) {
            warnOnce(e.toString());
        }
    }

    private static String currentShader() throws ReflectiveOperationException {
        return (String) Class.forName(IRIS).getMethod("getCurrentPackName").invoke(null);
    }

    private static void warnOnce(String reason) {
        if (!warned) {
            warned = true;
            LOGGER.warn("Some modded ores won't glow with shaders on: {}", reason);
        }
    }

    private OreGlow() {
    }
}
