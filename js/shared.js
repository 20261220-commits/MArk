// Shared engine core. Everything inside SHARED must be self-contained: the
// function is stringified into the Web Worker, so it may not touch outer scope.
const SHARED = function () {
'use strict';
const CW = 16, CH0 = 256, SEA = 62, CVOL0 = CW * CW * CH0; // the generators build 1.17-style columns 0..255 (genTall lifts them into the 1.18 world)
const MINY = -64, CH = 384, MAXY = MINY + CH, CVOL = CW * CW * CH; // 1.18 world height: y -64..319, kept in arrays at index y - MINY
const ATL = 512, TPR = 32; // texture atlas: 32x32 tiles of 16px
const RT = { AIR: 0, CUBE: 1, CUTOUT: 2, CROSS: 3, FLUID: 4, TORCH: 5, BOX: 6, TRANS: 7, CROP: 8, WIRE: 9, TBOX: 10 };
const TOOL = { NONE: 0, PICK: 1, AXE: 2, SHOVEL: 3, HOE: 4, SWORD: 5, SHEARS: 6 };

// ---------- texture tiles (16x16 atlas, painted on the main thread) ----------
const TILES = ('stone grass_top grass_side grass_side_snowed dirt cobblestone oak_planks spruce_planks birch_planks bedrock sand gravel ' +
  'gold_ore iron_ore coal_ore copper_ore diamond_ore redstone_ore lapis_ore emerald_ore oak_log oak_log_top spruce_log spruce_log_top ' +
  'birch_log birch_log_top oak_leaves spruce_leaves birch_leaves oak_leaves_o spruce_leaves_o birch_leaves_o glass sandstone sandstone_top ' +
  'sandstone_bottom water lava short_grass fern dandelion poppy cornflower oxeye_daisy dead_bush sugar_cane cactus_side cactus_top ' +
  'cactus_bottom oak_sapling spruce_sapling birch_sapling crafting_table_top crafting_table_side crafting_table_front furnace_front ' +
  'furnace_front_on furnace_side furnace_top chest_front chest_side chest_top torch bricks bookshelf mossy_cobblestone obsidian snow ice clay ' +
  'pumpkin_side pumpkin_top jack_o_lantern pumpkin_face melon_side melon_top farmland farmland_wet wheat0 wheat1 wheat2 wheat3 wheat4 wheat5 ' +
  'wheat6 wheat7 white_wool iron_block gold_block diamond_block copper_block exposed_copper weathered_copper oxidized_copper cut_copper ' +
  'raw_iron_block raw_gold_block raw_copper_block amethyst_block budding_amethyst amethyst_cluster calcite tuff deepslate deepslate_top ' +
  'cobbled_deepslate deepslate_coal_ore deepslate_iron_ore deepslate_copper_ore deepslate_gold_ore deepslate_redstone_ore deepslate_lapis_ore ' +
  'deepslate_diamond_ore dripstone_block pointed_dripstone moss_block tinted_glass smooth_stone smooth_stone_slab_side stone_bricks granite ' +
  'diorite andesite tnt_side tnt_top tnt_bottom bed_head bed_foot bed_side oak_door_top oak_door_bottom ladder powder_snow lantern cobweb ' +
  'coal_block lapis_block emerald_block redstone_block smooth_basalt brown_mushroom red_mushroom spawner hay_side hay_top melon_stem glow_lichen enchanting_table_top enchanting_table_side ' +
  'redstone_dust_dot redstone_dust_line0 redstone_dust_line1 redstone_torch redstone_torch_off redstone_lamp redstone_lamp_on lever repeater repeater_on piston_side piston_top piston_top_sticky piston_bottom piston_inner anvil anvil_top smithing_table_top smithing_table_side smithing_table_front smithing_table_bottom dirt_path_top dirt_path_side netherrack nether_quartz_ore nether_gold_ore soul_sand soul_soil glowstone magma basalt_side basalt_top blackstone blackstone_top nether_bricks crimson_nylium crimson_nylium_side warped_nylium warped_nylium_side crimson_stem crimson_stem_top warped_stem warped_stem_top nether_wart_block warped_wart_block shroomlight crimson_fungus warped_fungus crimson_roots warped_roots nether_portal ancient_debris_side ancient_debris_top netherite_block quartz_block_side quartz_block_top crying_obsidian nether_wart0 nether_wart1 nether_wart2 fire crimson_planks warped_planks end_stone end_portal_frame_top end_portal_frame_side end_portal_frame_eye end_portal end_stone_bricks dragon_egg mossy_stone_bricks cracked_stone_bricks iron_bars slime_block' + ' jungle_log jungle_log_top jungle_planks jungle_leaves jungle_sapling acacia_log acacia_log_top acacia_planks acacia_leaves acacia_sapling dark_oak_log dark_oak_log_top dark_oak_planks dark_oak_leaves dark_oak_sapling stripped_oak_log stripped_oak_log_top stripped_spruce_log stripped_spruce_log_top stripped_birch_log stripped_birch_log_top stripped_jungle_log stripped_jungle_log_top stripped_acacia_log stripped_acacia_log_top stripped_dark_oak_log stripped_dark_oak_log_top terracotta allium azure_bluet red_tulip orange_tulip white_tulip pink_tulip lily_of_the_valley blue_orchid wither_rose red_sand red_sandstone red_sandstone_top red_sandstone_bottom podzol_side podzol_top mycelium_side mycelium_top coarse_dirt packed_ice blue_ice bone_block_side bone_block_top prismarine sea_lantern sponge wet_sponge purpur_block purpur_pillar purpur_pillar_top end_rod chorus_plant chorus_flower brown_mushroom_block red_mushroom_block mushroom_stem lily_pad vine observer_side observer_top observer_front hopper_outside hopper_top comparator dispenser_front dropper_front daylight_detector_side daylight_detector_top target_side target_top note_block iron_door_bottom iron_door_top oak_trapdoor composter_side composter_top composter_bottom barrel_side barrel_top barrel_bottom blast_furnace_side blast_furnace_top blast_furnace_front smoker_side smoker_top smoker_bottom smoker_front cartography_table_side1 cartography_table_top cartography_table_side3 fletching_table_side fletching_table_top fletching_table_front loom_side loom_top loom_bottom loom_front stonecutter_side stonecutter_top stonecutter_bottom grindstone_side grindstone_round lectern_sides lectern_top lectern_front soul_torch soul_lantern soul_fire chain gilded_blackstone lodestone_side lodestone_top nether_sprouts carrots_stage0 orange_wool magenta_wool light_blue_wool yellow_wool lime_wool pink_wool gray_wool light_gray_wool cyan_wool purple_wool blue_wool brown_wool green_wool red_wool black_wool white_concrete orange_concrete magenta_concrete light_blue_concrete yellow_concrete lime_concrete pink_concrete gray_concrete light_gray_concrete cyan_concrete purple_concrete blue_concrete brown_concrete green_concrete red_concrete black_concrete white_concrete_powder orange_concrete_powder magenta_concrete_powder light_blue_concrete_powder yellow_concrete_powder lime_concrete_powder pink_concrete_powder gray_concrete_powder light_gray_concrete_powder cyan_concrete_powder purple_concrete_powder blue_concrete_powder brown_concrete_powder green_concrete_powder red_concrete_powder black_concrete_powder white_terracotta orange_terracotta magenta_terracotta light_blue_terracotta yellow_terracotta lime_terracotta pink_terracotta gray_terracotta light_gray_terracotta cyan_terracotta purple_terracotta blue_terracotta brown_terracotta green_terracotta red_terracotta black_terracotta white_stained_glass orange_stained_glass magenta_stained_glass light_blue_stained_glass yellow_stained_glass lime_stained_glass pink_stained_glass gray_stained_glass light_gray_stained_glass cyan_stained_glass purple_stained_glass blue_stained_glass brown_stained_glass green_stained_glass red_stained_glass black_stained_glass polished_granite polished_diorite polished_andesite chiseled_stone_bricks cut_sandstone chiseled_sandstone quartz_bricks chiseled_quartz_block red_nether_bricks chiseled_nether_bricks cracked_nether_bricks prismarine_bricks dark_prismarine polished_blackstone polished_blackstone_bricks cut_red_sandstone observer_back observer_back_on dispenser_front_vertical dropper_front_vertical blast_furnace_front_on smoker_front_on composter_compost composter_ready comparator_on carrots_stage1 carrots_stage2 carrots_stage3 potatoes_stage0 potatoes_stage1 potatoes_stage2 potatoes_stage3 beetroots_stage0 beetroots_stage1 beetroots_stage2 beetroots_stage3 jungle_leaves_o acacia_leaves_o dark_oak_leaves_o pointed_dripstone_up_tip pointed_dripstone_up_tip_merge pointed_dripstone_up_frustum pointed_dripstone_up_middle pointed_dripstone_up_base pointed_dripstone_down_tip pointed_dripstone_down_tip_merge pointed_dripstone_down_frustum pointed_dripstone_down_middle pointed_dripstone_down_base').split(' ')
  .concat(['lightning_rod', 'candle', 'candle_wick', 'candle_flame', 'small_amethyst_bud', 'medium_amethyst_bud', 'large_amethyst_bud', 'cauldron_side', 'cauldron_top', 'cauldron_inner', 'cauldron_bottom', 'exposed_cut_copper', 'weathered_cut_copper', 'oxidized_cut_copper', 'azalea_top', 'azalea_side', 'azalea_plant', 'flowering_azalea_top', 'flowering_azalea_side', 'azalea_leaves', 'azalea_leaves_o', 'flowering_azalea_leaves', 'flowering_azalea_leaves_o', 'cave_vines', 'cave_vines_lit', 'spore_blossom', 'big_dripleaf_top', 'big_dripleaf_stem', 'small_dripleaf', 'small_dripleaf_top', 'rooted_dirt', 'hanging_roots', 'sculk_sensor_top', 'sculk_sensor_side', 'sculk_sensor_bottom', 'sculk_sensor_tendril', 'sculk_sensor_tendril_active', 'brewing_stand', 'brewing_stand_base', 'brewing_bottle', 'beacon', 'campfire_log', 'campfire_log_lit', 'soul_campfire_log_lit', 'bell_body', 'jukebox_side', 'jukebox_top', 'rail', 'rail_corner', 'powered_rail', 'powered_rail_on', 'detector_rail', 'detector_rail_on', 'activator_rail', 'activator_rail_on', 'turtle_egg', 'bee_nest_side', 'bee_nest_top', 'bee_nest_bottom', 'bee_nest_front', 'bee_nest_front_honey', 'beehive_side', 'beehive_end', 'beehive_front', 'beehive_front_honey', 'honey_block_side', 'honey_block_top', 'honeycomb_block', 'sweet_berry_bush_stage0', 'sweet_berry_bush_stage1', 'sweet_berry_bush_stage2', 'sweet_berry_bush_stage3', 'wither_skull_side', 'wither_skull_top', 'wither_skull_front', 'kelp', 'kelp_plant', 'seagrass', 'tall_seagrass_bottom', 'tall_seagrass_top', 'sea_pickle', 'conduit', 'dried_kelp_side', 'dried_kelp_top', 'flower_pot', 'tripwire', 'tripwire_hook', 'skeleton_skull_side', 'skeleton_skull_front', 'zombie_head_side', 'zombie_head_front', 'creeper_head_side', 'creeper_head_front', 'dragon_head_side', 'dragon_head_front', 'bamboo_stalk', 'bamboo_leaves', 'bamboo_small_leaves', 'sunflower_bottom', 'sunflower_top', 'lilac_bottom', 'lilac_top', 'rose_bush_bottom', 'rose_bush_top', 'peony_bottom', 'peony_top', 'carved_pumpkin_face', 'tube_coral', 'brain_coral', 'bubble_coral', 'fire_coral', 'horn_coral', 'dead_tube_coral', 'dead_brain_coral', 'dead_bubble_coral', 'dead_fire_coral', 'dead_horn_coral', 'tube_coral_fan', 'brain_coral_fan', 'bubble_coral_fan', 'fire_coral_fan', 'horn_coral_fan', 'dead_tube_coral_fan', 'dead_brain_coral_fan', 'dead_bubble_coral_fan', 'dead_fire_coral_fan', 'dead_horn_coral_fan', 'tube_coral_block', 'brain_coral_block', 'bubble_coral_block', 'fire_coral_block', 'horn_coral_block', 'dead_tube_coral_block', 'dead_brain_coral_block', 'dead_bubble_coral_block', 'dead_fire_coral_block', 'dead_horn_coral_block', 'player_head_side', 'player_head_front', 'pumpkin_stem', 'attached_melon_stem', 'attached_pumpkin_stem'], ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'].map(c => c + '_candle'))
  // doors, trapdoors, beds in every wood / colour, and the other blocks added with them
  .concat(['spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'crimson', 'warped'].flatMap(w => [w + '_door_bottom', w + '_door_top', w + '_trapdoor']), ['iron_trapdoor'],
    ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'black'].flatMap(c => ['bed_side_' + c, 'bed_head_' + c, 'bed_foot_' + c]),
    ['trapped_chest_side', 'trapped_chest_top', 'trapped_chest_front', 'chipped_anvil_top', 'damaged_anvil_top', 'quartz_pillar', 'quartz_pillar_top', 'polished_basalt_side', 'polished_basalt_top',
     'stripped_crimson_stem', 'stripped_crimson_stem_top', 'stripped_warped_stem', 'stripped_warped_stem_top', 'deepslate_emerald_ore', 'tall_grass_bottom', 'tall_grass_top', 'large_fern_bottom', 'large_fern_top',
     'deepslate_bricks', 'deepslate_tiles', 'polished_deepslate', 'chiseled_deepslate', 'cracked_deepslate_bricks', 'cracked_deepslate_tiles', 'chiseled_polished_blackstone', 'cracked_polished_blackstone_bricks', 'chiseled_red_sandstone', 'quartz_block_bottom'])
  .concat(['lectern_base', 'grindstone_pivot', 'stonecutter_saw', 'weeping_vines', 'weeping_vines_plant', 'twisting_vines', 'twisting_vines_plant', 'frosted_ice', 'cake_top', 'cake_side', 'cake_bottom', 'cake_inner', 'ender_chest_side', 'ender_chest_top', 'ender_chest_front', 'shulker_box', 'respawn_anchor_side', 'respawn_anchor_top', 'respawn_anchor_top_off', 'respawn_anchor_bottom', 'scaffolding_side', 'scaffolding_top', 'scaffolding_bottom', 'lectern_book'], ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'].flatMap(c => [c + '_glazed_terracotta', c + '_shulker_box']))
  // beds from the jar's entity textures: the foot half's long side and each half's outer end (bed_side is the head half's side)
  .concat(['', '_white', '_orange', '_magenta', '_light_blue', '_yellow', '_lime', '_pink', '_gray', '_light_gray', '_cyan', '_purple', '_blue', '_brown', '_green', '_black'].flatMap(c => ['bed_sidef' + c, 'bed_endh' + c, 'bed_endf' + c]))
  .concat(['water_flow', 'lava_flow']); // (Java's flowing water and lava: down the sides of a fall and along a slope)
const T = {}; TILES.forEach((n, i) => T[n] = i);

// ---------- blocks ----------
// [id, key, name, renderType, textures, hardness, tool, harvestTier(0 = any tool or hand), extra]
// textures: 'all' | [side, top, bottom] | [side, top, bottom, front]
const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
const COLKO = ['하얀색', '주황색', '자홍색', '하늘색', '노란색', '연두색', '분홍색', '회색', '회백색', '청록색', '보라색', '파란색', '갈색', '초록색', '빨간색', '검은색'];
const COLV = s => COLORS.map(c => c + '_' + s), COLK = COLV, COLN = n => COLKO.map(c => c + ' ' + n);
// [tile, item key, name] for the decorative stone family
const DECO = [['polished_granite', 'polished_granite', '윤나는 화강암'], ['polished_diorite', 'polished_diorite', '윤나는 섬록암'], ['polished_andesite', 'polished_andesite', '윤나는 안산암'],
  ['chiseled_stone_bricks', 'chiseled_stone_bricks', '조각된 석재 벽돌'], ['cut_sandstone', 'cut_sandstone', '깎은 사암'], ['chiseled_sandstone', 'chiseled_sandstone', '조각된 사암'],
  ['quartz_bricks', 'quartz_bricks', '석영 벽돌'], ['chiseled_quartz_block', 'chiseled_quartz_block', '조각된 석영 블록'], ['red_nether_bricks', 'red_nether_bricks', '붉은 네더 벽돌'],
  ['chiseled_nether_bricks', 'chiseled_nether_bricks', '조각된 네더 벽돌'], ['cracked_nether_bricks', 'cracked_nether_bricks', '금 간 네더 벽돌'], ['prismarine_bricks', 'prismarine_bricks', '프리즈머린 벽돌'],
  ['dark_prismarine', 'dark_prismarine', '짙은 프리즈머린'], ['polished_blackstone', 'polished_blackstone', '윤나는 흑암'], ['polished_blackstone_bricks', 'polished_blackstone_bricks', '윤나는 흑암 벽돌'],
  ['cut_red_sandstone', 'cut_red_sandstone', '깎은 붉은 사암']];
// [tile, key prefix, name, full block id] for slabs; stairs/fences/walls likewise
const SLABS = [['stone', 'stone', '돌', 1], ['sandstone', 'sandstone', '사암', 26], ['bricks', 'brick', '벽돌', 46], ['stone_bricks', 'stone_brick', '석재 벽돌', 90], ['nether_bricks', 'nether_brick', '네더 벽돌', 144],
  ['quartz_block_side', 'quartz', '석영', 159], ['spruce_planks', 'spruce', '가문비나무', 6], ['birch_planks', 'birch', '자작나무', 7], ['jungle_planks', 'jungle', '정글나무', 176], ['acacia_planks', 'acacia', '아카시아나무', 180],
  ['dark_oak_planks', 'dark_oak', '짙은 참나무', 184], ['crimson_planks', 'crimson', '진홍빛', 163], ['warped_planks', 'warped', '뒤틀린', 164], ['red_sandstone', 'red_sandstone', '붉은 사암', 202], ['purpur_block', 'purpur', '퍼퍼', 213], ['prismarine', 'prismarine', '프리즈머린', 209]];
const STAIRS = [['stone', 'stone', '돌'], ['sandstone', 'sandstone', '사암'], ['bricks', 'brick', '벽돌'], ['nether_bricks', 'nether_brick', '네더 벽돌'], ['quartz_block_side', 'quartz', '석영'], ['spruce_planks', 'spruce', '가문비나무'],
  ['birch_planks', 'birch', '자작나무'], ['jungle_planks', 'jungle', '정글나무'], ['acacia_planks', 'acacia', '아카시아나무'], ['dark_oak_planks', 'dark_oak', '짙은 참나무'], ['crimson_planks', 'crimson', '진홍빛'], ['warped_planks', 'warped', '뒤틀린'],
  ['red_sandstone', 'red_sandstone', '붉은 사암'], ['purpur_block', 'purpur', '퍼퍼'], ['prismarine', 'prismarine', '프리즈머린'], ['mossy_cobblestone', 'mossy_cobblestone', '이끼 낀 조약돌']];
const FENCES = [['spruce_planks', 'spruce', '가문비나무'], ['birch_planks', 'birch', '자작나무'], ['jungle_planks', 'jungle', '정글나무'], ['acacia_planks', 'acacia', '아카시아나무'], ['dark_oak_planks', 'dark_oak', '짙은 참나무'], ['crimson_planks', 'crimson', '진홍빛'], ['warped_planks', 'warped', '뒤틀린']];
const WALLS = [['cobblestone', 'cobblestone', '조약돌'], ['mossy_cobblestone', 'mossy_cobblestone', '이끼 낀 조약돌'], ['stone_bricks', 'stone_brick', '석재 벽돌'], ['mossy_stone_bricks', 'mossy_stone_brick', '이끼 낀 석재 벽돌'],
  ['bricks', 'brick', '벽돌'], ['sandstone', 'sandstone', '사암'], ['red_sandstone', 'red_sandstone', '붉은 사암'], ['nether_bricks', 'nether_brick', '네더 벽돌'], ['red_nether_bricks', 'red_nether_brick', '붉은 네더 벽돌'],
  ['blackstone', 'blackstone', '흑암'], ['polished_blackstone', 'polished_blackstone', '윤나는 흑암'], ['end_stone_bricks', 'end_stone_brick', '엔드 돌 벽돌'], ['prismarine', 'prismarine', '프리즈머린'], ['granite', 'granite', '화강암'], ['diorite', 'diorite', '섬록암'], ['andesite', 'andesite', '안산암']];
// wood kinds for doors, trapdoors, buttons and pressure plates (oak first: the original block keeps variant 0)
const WOOD8 = [['oak', '참나무'], ['spruce', '가문비나무'], ['birch', '자작나무'], ['jungle', '정글나무'], ['acacia', '아카시아나무'], ['dark_oak', '짙은 참나무'], ['crimson', '진홍빛'], ['warped', '뒤틀린']];
// more slabs / stairs / walls: [tile, key prefix, name, full block key]
const SLABS3 = [['cobbled_deepslate', 'cobbled_deepslate', '심층암 조약돌', 'cobbled_deepslate'], ['polished_deepslate', 'polished_deepslate', '윤나는 심층암', 'polished_deepslate'], ['deepslate_bricks', 'deepslate_brick', '심층암 벽돌', 'deepslate_bricks'],
  ['deepslate_tiles', 'deepslate_tile', '심층암 타일', 'deepslate_tiles'], ['blackstone', 'blackstone', '흑암', 'blackstone'], ['polished_blackstone', 'polished_blackstone', '윤나는 흑암', 'polished_blackstone'],
  ['polished_blackstone_bricks', 'polished_blackstone_brick', '윤나는 흑암 벽돌', 'polished_blackstone_bricks'], ['andesite', 'andesite', '안산암', 'andesite'], ['polished_andesite', 'polished_andesite', '윤나는 안산암', 'polished_andesite'],
  ['diorite', 'diorite', '섬록암', 'diorite'], ['polished_diorite', 'polished_diorite', '윤나는 섬록암', 'polished_diorite'], ['granite', 'granite', '화강암', 'granite'], ['polished_granite', 'polished_granite', '윤나는 화강암', 'polished_granite'],
  ['mossy_cobblestone', 'mossy_cobblestone', '이끼 낀 조약돌', 'mossy_cobblestone'], ['mossy_stone_bricks', 'mossy_stone_brick', '이끼 낀 석재 벽돌', 'mossy_stone_bricks'], ['end_stone_bricks', 'end_stone_brick', '엔드 돌 벽돌', 'end_stone_bricks']];
const SLABS4 = [['cut_sandstone', 'cut_sandstone', '깎은 사암', 'cut_sandstone'], ['cut_red_sandstone', 'cut_red_sandstone', '깎은 붉은 사암', 'cut_red_sandstone'], ['sandstone_top', 'smooth_sandstone', '매끄러운 사암', 'smooth_sandstone'],
  ['red_sandstone_top', 'smooth_red_sandstone', '매끄러운 붉은 사암', 'smooth_red_sandstone'], ['quartz_block_bottom', 'smooth_quartz', '매끄러운 석영', 'smooth_quartz'], ['red_nether_bricks', 'red_nether_brick', '붉은 네더 벽돌', 'red_nether_bricks'],
  ['prismarine_bricks', 'prismarine_brick', '프리즈머린 벽돌', 'prismarine_bricks'], ['dark_prismarine', 'dark_prismarine', '짙은 프리즈머린', 'dark_prismarine']];
const STAIRS34 = [...SLABS3.filter(s => s[1] !== 'mossy_cobblestone'), ...SLABS4.filter(s => !s[1].startsWith('cut_'))];
const WALLS2 = [['cobbled_deepslate', 'cobbled_deepslate', '심층암 조약돌'], ['polished_deepslate', 'polished_deepslate', '윤나는 심층암'], ['deepslate_bricks', 'deepslate_brick', '심층암 벽돌'], ['deepslate_tiles', 'deepslate_tile', '심층암 타일'], ['polished_blackstone_bricks', 'polished_blackstone_brick', '윤나는 흑암 벽돌']];
const DECO2 = [['deepslate_bricks', '심층암 벽돌'], ['deepslate_tiles', '심층암 타일'], ['polished_deepslate', '윤나는 심층암'], ['chiseled_deepslate', '조각된 심층암'], ['cracked_deepslate_bricks', '금 간 심층암 벽돌'],
  ['cracked_deepslate_tiles', '금 간 심층암 타일'], ['chiseled_polished_blackstone', '조각된 윤나는 흑암'], ['cracked_polished_blackstone_bricks', '금 간 윤나는 흑암 벽돌'], ['chiseled_red_sandstone', '조각된 붉은 사암'],
  ['sandstone_top', '매끄러운 사암', 'smooth_sandstone'], ['red_sandstone_top', '매끄러운 붉은 사암', 'smooth_red_sandstone'], ['quartz_block_bottom', '매끄러운 석영', 'smooth_quartz']];
const INFESTED = [['stone', '돌'], ['cobblestone', '조약돌'], ['stone_bricks', '석재 벽돌'], ['mossy_stone_bricks', '이끼 낀 석재 벽돌'], ['cracked_stone_bricks', '금 간 석재 벽돌'], ['chiseled_stone_bricks', '조각된 석재 벽돌'], ['deepslate', '심층암']];
const BED_COLORS = ['red', 'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'black']; // red keeps variant 0
const C = RT.CUBE, X = RT.CROSS, P = TOOL.PICK, A = TOOL.AXE, S = TOOL.SHOVEL, H = TOOL.HOE, N = TOOL.NONE;
const BLOCK_ROWS = [
  [0, 'air', '공기', RT.AIR, null, 0, N, 0],
  [1, 'stone', '돌', C, 'stone', 1.5, P, 1],
  [2, 'grass_block', '잔디 블록', C, ['grass_side', 'grass_top', 'dirt'], 0.6, S, 0, { tint: 1 }],
  [3, 'dirt', '흙', C, 'dirt', 0.5, S, 0],
  [4, 'cobblestone', '조약돌', C, 'cobblestone', 2, P, 1],
  [5, 'oak_planks', '참나무 판자', C, 'oak_planks', 2, A, 0],
  [6, 'spruce_planks', '가문비나무 판자', C, 'spruce_planks', 2, A, 0],
  [7, 'birch_planks', '자작나무 판자', C, 'birch_planks', 2, A, 0],
  [8, 'bedrock', '기반암', C, 'bedrock', -1, N, 0],
  [9, 'sand', '모래', C, 'sand', 0.5, S, 0, { fall: 1 }],
  [10, 'gravel', '자갈', C, 'gravel', 0.6, S, 0, { fall: 1 }],
  [11, 'gold_ore', '금 광석', C, 'gold_ore', 3, P, 3],
  [12, 'iron_ore', '철 광석', C, 'iron_ore', 3, P, 2],
  [13, 'coal_ore', '석탄 광석', C, 'coal_ore', 3, P, 1],
  [14, 'copper_ore', '구리 광석', C, 'copper_ore', 3, P, 2],
  [15, 'diamond_ore', '다이아몬드 광석', C, 'diamond_ore', 3, P, 3],
  [16, 'redstone_ore', '레드스톤 광석', C, 'redstone_ore', 3, P, 3],
  [17, 'lapis_ore', '청금석 광석', C, 'lapis_ore', 3, P, 2],
  [18, 'emerald_ore', '에메랄드 광석', C, 'emerald_ore', 3, P, 3],
  [19, 'oak_log', '참나무 원목', C, ['oak_log', 'oak_log_top', 'oak_log_top'], 2, A, 0, { log: 1 }],
  [20, 'spruce_log', '가문비나무 원목', C, ['spruce_log', 'spruce_log_top', 'spruce_log_top'], 2, A, 0, { log: 1 }],
  [21, 'birch_log', '자작나무 원목', C, ['birch_log', 'birch_log_top', 'birch_log_top'], 2, A, 0, { log: 1 }],
  [22, 'oak_leaves', '참나무 잎', RT.CUTOUT, 'oak_leaves', 0.2, H, 0, { tint: 2, lop: 1, leaves: 1 }],
  [23, 'spruce_leaves', '가문비나무 잎', RT.CUTOUT, 'spruce_leaves', 0.2, H, 0, { tint: 5, lop: 1, leaves: 1 }],
  [24, 'birch_leaves', '자작나무 잎', RT.CUTOUT, 'birch_leaves', 0.2, H, 0, { tint: 4, lop: 1, leaves: 1 }],
  [25, 'glass', '유리', RT.CUTOUT, 'glass', 0.3, N, 0, { selfcull: 1 }],
  [26, 'sandstone', '사암', C, ['sandstone', 'sandstone_top', 'sandstone_bottom'], 0.8, P, 1],
  [27, 'water', '물', RT.FLUID, 'water', 100, N, 0, { lop: 2, fluid: 1, tint: 3, nosolid: 1, repl: 1 }],
  [28, 'lava', '용암', RT.FLUID, 'lava', 100, N, 0, { lop: 1, fluid: 2, light: 15, nosolid: 1, repl: 1 }],
  [29, 'short_grass', '풀', X, 'short_grass', 0, N, 0, { tint: 1, repl: 1, plant: 1 }],
  [30, 'fern', '고사리', X, 'fern', 0, N, 0, { tint: 1, repl: 1, plant: 1 }],
  [31, 'dandelion', '민들레', X, 'dandelion', 0, N, 0, { plant: 1 }],
  [32, 'poppy', '양귀비', X, 'poppy', 0, N, 0, { plant: 1 }],
  [33, 'cornflower', '수레국화', X, 'cornflower', 0, N, 0, { plant: 1 }],
  [34, 'oxeye_daisy', '옥스아이 데이지', X, 'oxeye_daisy', 0, N, 0, { plant: 1 }],
  [35, 'dead_bush', '마른 덤불', X, 'dead_bush', 0, N, 0, { repl: 1, plant: 2 }],
  [36, 'sugar_cane', '사탕수수', X, 'sugar_cane', 0, N, 0, { tint: 1, plant: 3 }],
  [37, 'cactus', '선인장', RT.BOX, ['cactus_side', 'cactus_top', 'cactus_bottom'], 0.4, N, 0, { plant: 4 }],
  [38, 'oak_sapling', '참나무 묘목', X, 'oak_sapling', 0, N, 0, { plant: 1 }],
  [39, 'spruce_sapling', '가문비나무 묘목', X, 'spruce_sapling', 0, N, 0, { plant: 1 }],
  [40, 'birch_sapling', '자작나무 묘목', X, 'birch_sapling', 0, N, 0, { plant: 1 }],
  [41, 'crafting_table', '제작대', C, ['crafting_table_side', 'crafting_table_top', 'oak_planks', 'crafting_table_front'], 2.5, A, 0],
  [42, 'furnace', '화로', C, ['furnace_side', 'furnace_top', 'furnace_top', 'furnace_front'], 3.5, P, 1, { facing: 1 }],
  [43, 'lit_furnace', '화로', C, ['furnace_side', 'furnace_top', 'furnace_top', 'furnace_front_on'], 3.5, P, 1, { facing: 1, light: 13 }],
  [44, 'chest', '상자', RT.BOX, ['chest_side', 'chest_top', 'chest_top', 'chest_front'], 2.5, A, 0, { facing: 1 }],
  [45, 'torch', '횃불', RT.TORCH, 'torch', 0, N, 0, { light: 14, nosolid: 1 }],
  [46, 'bricks', '벽돌', C, 'bricks', 2, P, 1],
  [47, 'bookshelf', '책장', C, ['bookshelf', 'oak_planks', 'oak_planks'], 1.5, A, 0],
  [48, 'mossy_cobblestone', '이끼 낀 조약돌', C, 'mossy_cobblestone', 2, P, 1],
  [49, 'obsidian', '흑요석', C, 'obsidian', 50, P, 4],
  [50, 'snow_block', '눈 블록', C, 'snow', 0.2, S, 1],
  [51, 'snow', '눈', RT.BOX, 'snow', 0.1, S, 1, { repl: 2 }],
  [52, 'ice', '얼음', RT.TRANS, 'ice', 0.5, P, 0, { lop: 2, selfcull: 1, slip: 1 }],
  [53, 'clay', '점토', C, 'clay', 0.6, S, 0],
  [54, 'pumpkin', '호박', C, ['pumpkin_side', 'pumpkin_top', 'pumpkin_top', 'pumpkin_face'], 1, A, 0, { facing: 1 }],
  [55, 'jack_o_lantern', '잭 오 랜턴', C, ['pumpkin_side', 'pumpkin_top', 'pumpkin_top', 'jack_o_lantern'], 1, A, 0, { facing: 1, light: 15 }],
  [56, 'melon', '수박', C, ['melon_side', 'melon_top', 'melon_top'], 1, A, 0],
  [57, 'farmland', '경작지', RT.BOX, ['dirt', 'farmland', 'dirt'], 0.6, S, 0],
  [58, 'wheat', '밀', RT.CROP, 'wheat0', 0, N, 0, { plant: 5 }],
  [59, 'white_wool', '하얀색 양털', C, null, 0.8, TOOL.SHEARS, 0, { vars: COLV('wool'), vk: COLK('wool'), vn: COLN('양털') }],
  [60, 'iron_block', '철 블록', C, 'iron_block', 5, P, 2],
  [61, 'gold_block', '금 블록', C, 'gold_block', 3, P, 3],
  [62, 'diamond_block', '다이아몬드 블록', C, 'diamond_block', 5, P, 3],
  [63, 'copper_block', '구리 블록', C, 'copper_block', 3, P, 2, { oxid: 64, wax: 1, vars: ['copper_block', 'copper_block'], vk: ['copper_block', 'waxed_copper_block'], vn: ['구리 블록', '밀랍칠한 구리 블록'], late: 1 }],
  [64, 'exposed_copper', '약간 녹슨 구리', C, 'exposed_copper', 3, P, 2, { oxid: 65, scrape: 63, wax: 1, vars: ['exposed_copper', 'exposed_copper'], vk: ['exposed_copper', 'waxed_exposed_copper'], vn: ['약간 녹슨 구리', '밀랍칠한 약간 녹슨 구리'], late: 1 }],
  [65, 'weathered_copper', '녹슨 구리', C, 'weathered_copper', 3, P, 2, { oxid: 66, scrape: 64, wax: 1, vars: ['weathered_copper', 'weathered_copper'], vk: ['weathered_copper', 'waxed_weathered_copper'], vn: ['녹슨 구리', '밀랍칠한 녹슨 구리'], late: 1 }],
  [66, 'oxidized_copper', '산화된 구리', C, 'oxidized_copper', 3, P, 2, { scrape: 65, wax: 1, vars: ['oxidized_copper', 'oxidized_copper'], vk: ['oxidized_copper', 'waxed_oxidized_copper'], vn: ['산화된 구리', '밀랍칠한 산화된 구리'], late: 1 }],
  [67, 'cut_copper', '깎인 구리', C, 'cut_copper', 3, P, 2, { oxid: 1028, wax: 1, vars: ['cut_copper', 'cut_copper'], vk: ['cut_copper', 'waxed_cut_copper'], vn: ['깎인 구리', '밀랍칠한 깎인 구리'], late: 1 }],
  [68, 'raw_iron_block', '철 원석 블록', C, 'raw_iron_block', 5, P, 2],
  [69, 'raw_gold_block', '금 원석 블록', C, 'raw_gold_block', 5, P, 3],
  [70, 'raw_copper_block', '구리 원석 블록', C, 'raw_copper_block', 5, P, 2],
  [71, 'amethyst_block', '자수정 블록', C, 'amethyst_block', 1.5, P, 0],
  [72, 'budding_amethyst', '싹트는 자수정', C, 'budding_amethyst', 1.5, P, 99],
  [73, 'amethyst_cluster', '자수정 군집', X, 'amethyst_cluster', 1.5, P, 0, { light: 5, nosolid: 1, bud: 4 }], // meta: 1 + DIR6 index it points to (0: old saves, upright)
  [74, 'calcite', '방해석', C, 'calcite', 0.75, P, 1],
  [75, 'tuff', '응회암', C, 'tuff', 1.5, P, 1],
  [76, 'deepslate', '심층암', C, ['deepslate', 'deepslate_top', 'deepslate_top'], 3, P, 1],
  [77, 'cobbled_deepslate', '심층암 조약돌', C, 'cobbled_deepslate', 3.5, P, 1],
  [78, 'deepslate_coal_ore', '심층암 석탄 광석', C, 'deepslate_coal_ore', 4.5, P, 1],
  [79, 'deepslate_iron_ore', '심층암 철 광석', C, 'deepslate_iron_ore', 4.5, P, 2],
  [80, 'deepslate_copper_ore', '심층암 구리 광석', C, 'deepslate_copper_ore', 4.5, P, 2],
  [81, 'deepslate_gold_ore', '심층암 금 광석', C, 'deepslate_gold_ore', 4.5, P, 3],
  [82, 'deepslate_redstone_ore', '심층암 레드스톤 광석', C, 'deepslate_redstone_ore', 4.5, P, 3],
  [83, 'deepslate_lapis_ore', '심층암 청금석 광석', C, 'deepslate_lapis_ore', 4.5, P, 2],
  [84, 'deepslate_diamond_ore', '심층암 다이아몬드 광석', C, 'deepslate_diamond_ore', 4.5, P, 3],
  [85, 'dripstone_block', '점적석 블록', C, 'dripstone_block', 1.5, P, 1],
  [86, 'pointed_dripstone', '뾰족한 점적석', X, 'pointed_dripstone', 1.5, P, 0, { nosolid: 1 }],
  [87, 'moss_block', '이끼 블록', C, 'moss_block', 0.1, H, 0],
  [88, 'tinted_glass', '색유리', RT.TRANS, 'tinted_glass', 0.3, N, 0, { lop: 15, selfcull: 1 }],
  [89, 'smooth_stone', '매끄러운 돌', C, 'smooth_stone', 2, P, 1],
  [90, 'stone_bricks', '석재 벽돌', C, 'stone_bricks', 1.5, P, 1],
  [91, 'granite', '화강암', C, 'granite', 1.5, P, 1],
  [92, 'diorite', '섬록암', C, 'diorite', 1.5, P, 1],
  [93, 'andesite', '안산암', C, 'andesite', 1.5, P, 1],
  [94, 'tnt', 'TNT', C, ['tnt_side', 'tnt_top', 'tnt_bottom'], 0, N, 0],
  [95, 'red_bed', '빨간색 침대', RT.BOX, 'bed_side', 0.2, N, 0, { vshift: 4, vars: BED_COLORS.map(c => c === 'red' ? 'bed_side' : 'bed_side_' + c), vk: BED_COLORS.map(c => c + '_bed'), vn: BED_COLORS.map((c, i) => COLKO[COLORS.indexOf(c)] + ' 침대') }], // meta: facing | head << 2 | colour << 4
  [96, 'oak_door', '참나무 문', RT.BOX, 'oak_door_bottom', 3, A, 0, { vshift: 4, vars: WOOD8.map(w => w[0] + '_door_bottom'), vk: WOOD8.map(w => w[0] + '_door'), vn: WOOD8.map(w => w[1] + ' 문') }], // meta: facing | open << 2 | upper << 3 | wood << 4
  [97, 'ladder', '사다리', RT.BOX, 'ladder', 0.4, A, 0, { nosolid: 1, climb: 1 }],
  [98, 'powder_snow', '가루눈', C, 'powder_snow', 0.25, N, 99, { nosolid: 1, lop: 1 }],
  [99, 'lantern', '랜턴', RT.BOX, 'lantern', 3.5, P, 0, { light: 15 }],
  [100, 'cobweb', '거미줄', X, 'cobweb', 4, TOOL.SWORD, 99, { lop: 1, nosolid: 1, web: 1 }],
  [101, 'coal_block', '석탄 블록', C, 'coal_block', 5, P, 1],
  [102, 'lapis_block', '청금석 블록', C, 'lapis_block', 3, P, 2],
  [103, 'emerald_block', '에메랄드 블록', C, 'emerald_block', 5, P, 3],
  [104, 'redstone_block', '레드스톤 블록', C, 'redstone_block', 5, P, 1],
  [105, 'smooth_basalt', '매끄러운 현무암', C, 'smooth_basalt', 1.25, P, 1],
  [106, 'brown_mushroom', '갈색 버섯', X, 'brown_mushroom', 0, N, 0, { plant: 6 }],
  [107, 'red_mushroom', '빨간색 버섯', X, 'red_mushroom', 0, N, 0, { plant: 6 }],
  [108, 'spawner', '생성기', RT.CUTOUT, 'spawner', 5, P, 99],
  [109, 'oak_slab', '참나무 반 블록', RT.BOX, 'oak_planks', 2, A, 0, { slab: 5 }],
  [110, 'cobblestone_slab', '조약돌 반 블록', RT.BOX, 'cobblestone', 2, P, 1, { slab: 4 }],
  [111, 'smooth_stone_slab', '매끄러운 돌 반 블록', RT.BOX, ['smooth_stone_slab_side', 'smooth_stone', 'smooth_stone'], 2, P, 1, { slab: 89 }],
  [112, 'hay_block', '건초 더미', C, ['hay_side', 'hay_top', 'hay_top'], 0.5, H, 0, { log: 1 }],
  [113, 'oak_stairs', '참나무 계단', RT.BOX, 'oak_planks', 2, A, 0, { stairs: 1 }],
  [114, 'cobblestone_stairs', '조약돌 계단', RT.BOX, 'cobblestone', 2, P, 1, { stairs: 1 }],
  [115, 'stone_brick_stairs', '석재 벽돌 계단', RT.BOX, 'stone_bricks', 1.5, P, 1, { stairs: 1 }],
  [116, 'oak_fence', '참나무 울타리', RT.BOX, 'oak_planks', 2, A, 0, { connect: 1 }],
  [117, 'glass_pane', '유리판', RT.BOX, 'glass', 0.3, N, 0, { connect: 2 }],
  [119, 'enchanting_table', '마법 부여대', RT.BOX, ['enchanting_table_side', 'enchanting_table_top', 'obsidian'], 5, P, 1, { light: 7 }],
  // ---- redstone ----
  [120, 'redstone_wire', '레드스톤 가루', RT.WIRE, 'redstone_dust_dot', 0, N, 0, { nosolid: 1, rs: 'wire', tint: 6 }],
  [121, 'redstone_torch', '레드스톤 횃불', RT.TORCH, 'redstone_torch', 0, N, 0, { light: 7, nosolid: 1, rs: 'torch' }],
  [122, 'unlit_redstone_torch', '레드스톤 횃불', RT.TORCH, 'redstone_torch_off', 0, N, 0, { nosolid: 1, rs: 'torch' }],
  [123, 'redstone_lamp', '레드스톤 램프', C, 'redstone_lamp', 0.3, N, 0, { rs: 'lamp' }],
  [124, 'lit_redstone_lamp', '레드스톤 램프', C, 'redstone_lamp_on', 0.3, N, 0, { rs: 'lamp', light: 15 }],
  [125, 'lever', '레버', RT.BOX, 'cobblestone', 0.5, N, 0, { nosolid: 1, rs: 'lever' }],
  [126, 'stone_button', '돌 버튼', RT.BOX, 'stone', 0.5, P, 0, { nosolid: 1, rs: 'button', vshift: 4, vars: ['stone', ...WOOD8.map(w => w[0] + '_planks'), 'polished_blackstone'], vk: ['stone_button', ...WOOD8.map(w => w[0] + '_button'), 'polished_blackstone_button'], vn: ['돌 버튼', ...WOOD8.map(w => w[1] + ' 버튼'), '윤나는 흑암 버튼'] }], // meta: face | pressed << 3 | kind << 4 (1-8 wood)
  [127, 'stone_pressure_plate', '돌 압력판', RT.BOX, 'stone', 0.5, P, 1, { nosolid: 1, rs: 'plate', vshift: 4, vars: ['stone', ...WOOD8.map(w => w[0] + '_planks'), 'polished_blackstone', 'gold_block', 'iron_block'], vk: ['stone_pressure_plate', ...WOOD8.map(w => w[0] + '_pressure_plate'), 'polished_blackstone_pressure_plate', 'light_weighted_pressure_plate', 'heavy_weighted_pressure_plate'], vn: ['돌 압력판', ...WOOD8.map(w => w[1] + ' 압력판'), '윤나는 흑암 압력판', '가벼운 무게 압력판', '무거운 무게 압력판'] }], // meta: pressed | kind << 4 (1-8 wood, 9 blackstone, 10 light, 11 heavy)
  [128, 'repeater', '레드스톤 중계기', RT.BOX, ['smooth_stone', 'repeater', 'smooth_stone'], 0, N, 0, { rs: 'repeater' }],
  [129, 'piston', '피스톤', RT.BOX, ['piston_side', 'piston_top', 'piston_bottom'], 1.5, P, 0, { rs: 'piston' }],
  [130, 'sticky_piston', '끈끈이 피스톤', RT.BOX, ['piston_side', 'piston_top_sticky', 'piston_bottom'], 1.5, P, 0, { rs: 'piston' }],
  [131, 'piston_head', '피스톤 머리', RT.BOX, ['piston_side', 'piston_top', 'piston_top'], 1.5, P, 0, { rs: 'head' }],
  // ---- utility & village ----
  [132, 'anvil', '모루', RT.BOX, ['anvil', 'anvil_top', 'anvil'], 5, P, 1, { fall: 1, facing: 1, vshift: 2, vars: ['anvil_top', 'chipped_anvil_top', 'damaged_anvil_top'], vk: ['anvil', 'chipped_anvil', 'damaged_anvil'], vn: ['모루', '금 간 모루', '깨진 모루'] }], // meta: facing | damage << 2
  [133, 'smithing_table', '대장장이 작업대', C, ['smithing_table_side', 'smithing_table_top', 'smithing_table_bottom', 'smithing_table_front'], 2.5, A, 0],
  [134, 'dirt_path', '흙길', RT.BOX, ['dirt_path_side', 'dirt_path_top', 'dirt'], 0.65, S, 0],
  // ---- nether ----
  [135, 'netherrack', '네더랙', C, 'netherrack', 0.4, P, 1],
  [136, 'nether_quartz_ore', '네더 석영 광석', C, 'nether_quartz_ore', 3, P, 1],
  [137, 'nether_gold_ore', '네더 금 광석', C, 'nether_gold_ore', 3, P, 1],
  [138, 'soul_sand', '영혼 모래', C, 'soul_sand', 0.5, S, 0],
  [139, 'soul_soil', '영혼 흙', C, 'soul_soil', 0.5, S, 0],
  [140, 'glowstone', '발광석', C, 'glowstone', 0.3, N, 0, { light: 15 }],
  [141, 'magma_block', '마그마 블록', C, 'magma', 0.5, P, 1, { light: 3 }],
  [142, 'basalt', '현무암', C, ['basalt_side', 'basalt_top', 'basalt_top'], 1.25, P, 1, { log: 1 }],
  [143, 'blackstone', '흑암', C, ['blackstone', 'blackstone_top', 'blackstone_top'], 1.5, P, 1],
  [144, 'nether_bricks', '네더 벽돌', C, 'nether_bricks', 2, P, 1],
  [145, 'crimson_nylium', '진홍빛 나일리움', C, ['crimson_nylium_side', 'crimson_nylium', 'netherrack'], 0.4, P, 1],
  [146, 'warped_nylium', '뒤틀린 나일리움', C, ['warped_nylium_side', 'warped_nylium', 'netherrack'], 0.4, P, 1],
  [147, 'crimson_stem', '진홍빛 자루', C, ['crimson_stem', 'crimson_stem_top', 'crimson_stem_top'], 2, A, 0, { log: 1 }],
  [148, 'warped_stem', '뒤틀린 자루', C, ['warped_stem', 'warped_stem_top', 'warped_stem_top'], 2, A, 0, { log: 1 }],
  [149, 'nether_wart_block', '네더 사마귀 블록', C, 'nether_wart_block', 1, H, 0],
  [150, 'warped_wart_block', '뒤틀린 사마귀 블록', C, 'warped_wart_block', 1, H, 0],
  [151, 'shroomlight', '버섯불', C, 'shroomlight', 1, H, 0, { light: 15 }],
  [152, 'crimson_fungus', '진홍빛 균', X, 'crimson_fungus', 0, N, 0, { plant: 7 }],
  [153, 'warped_fungus', '뒤틀린 균', X, 'warped_fungus', 0, N, 0, { plant: 7 }],
  [154, 'crimson_roots', '진홍빛 뿌리', X, 'crimson_roots', 0, N, 0, { plant: 7, repl: 1 }],
  [155, 'warped_roots', '뒤틀린 뿌리', X, 'warped_roots', 0, N, 0, { plant: 7, repl: 1 }],
  [156, 'nether_portal', '네더 차원문', RT.TBOX, 'nether_portal', -1, N, 0, { light: 11, nosolid: 1 }],
  [157, 'ancient_debris', '고대 잔해', C, ['ancient_debris_side', 'ancient_debris_top', 'ancient_debris_top'], 30, P, 4],
  [158, 'netherite_block', '네더라이트 블록', C, 'netherite_block', 50, P, 4],
  [159, 'quartz_block', '석영 블록', C, ['quartz_block_side', 'quartz_block_top', 'quartz_block_top'], 0.8, P, 1],
  [160, 'crying_obsidian', '우는 흑요석', C, 'crying_obsidian', 50, P, 4, { light: 10 }],
  [161, 'nether_wart', '네더 사마귀', RT.CROP, 'nether_wart0', 0, N, 0, { plant: 8 }],
  [162, 'fire', '불', RT.CROP, 'fire', 0, N, 0, { light: 15, nosolid: 1, repl: 1 }],
  [163, 'crimson_planks', '진홍빛 판자', C, 'crimson_planks', 2, A, 0],
  [164, 'warped_planks', '뒤틀린 판자', C, 'warped_planks', 2, A, 0],
  [165, 'nether_brick_fence', '네더 벽돌 울타리', RT.BOX, 'nether_bricks', 2, P, 1, { connect: 3 }],
  // ---- end & strongholds ----
  [166, 'end_stone', '엔드 돌', C, 'end_stone', 3, P, 1],
  [167, 'end_portal_frame', '엔드 차원문 틀', RT.BOX, ['end_portal_frame_side', 'end_portal_frame_top', 'end_stone'], -1, N, 0, { light: 1 }],
  [168, 'end_portal', '엔드 차원문', RT.BOX, 'end_portal', -1, N, 0, { light: 15, nosolid: 1 }],
  [169, 'end_stone_bricks', '엔드 돌 벽돌', C, 'end_stone_bricks', 3, P, 1],
  [170, 'dragon_egg', '드래곤 알', RT.BOX, 'dragon_egg', 3, N, 0, { light: 1, fall: 1 }],
  [171, 'mossy_stone_bricks', '이끼 낀 석재 벽돌', C, 'mossy_stone_bricks', 1.5, P, 1],
  [172, 'cracked_stone_bricks', '금 간 석재 벽돌', C, 'cracked_stone_bricks', 1.5, P, 1],
  [173, 'iron_bars', '철창', RT.BOX, 'iron_bars', 5, P, 1, { connect: 2 }],
  [174, 'slime_block', '슬라임 블록', RT.TRANS, 'slime_block', 0, N, 0, { lop: 1, selfcull: 1, bounce: 1 }],
  // ---- more woods ----
  [175, 'jungle_log', '정글나무 원목', C, ['jungle_log', 'jungle_log_top', 'jungle_log_top'], 2, A, 0, { log: 1, scrape: 190 }],
  [176, 'jungle_planks', '정글나무 판자', C, 'jungle_planks', 2, A, 0],
  [177, 'jungle_leaves', '정글나무 잎', RT.CUTOUT, 'jungle_leaves', 0.2, H, 0, { tint: 2, lop: 1, leaves: 1 }],
  [178, 'jungle_sapling', '정글나무 묘목', X, 'jungle_sapling', 0, N, 0, { plant: 1 }],
  [179, 'acacia_log', '아카시아나무 원목', C, ['acacia_log', 'acacia_log_top', 'acacia_log_top'], 2, A, 0, { log: 1, scrape: 191 }],
  [180, 'acacia_planks', '아카시아나무 판자', C, 'acacia_planks', 2, A, 0],
  [181, 'acacia_leaves', '아카시아나무 잎', RT.CUTOUT, 'acacia_leaves', 0.2, H, 0, { tint: 2, lop: 1, leaves: 1 }],
  [182, 'acacia_sapling', '아카시아나무 묘목', X, 'acacia_sapling', 0, N, 0, { plant: 1 }],
  [183, 'dark_oak_log', '짙은 참나무 원목', C, ['dark_oak_log', 'dark_oak_log_top', 'dark_oak_log_top'], 2, A, 0, { log: 1, scrape: 192 }],
  [184, 'dark_oak_planks', '짙은 참나무 판자', C, 'dark_oak_planks', 2, A, 0],
  [185, 'dark_oak_leaves', '짙은 참나무 잎', RT.CUTOUT, 'dark_oak_leaves', 0.2, H, 0, { tint: 2, lop: 1, leaves: 1 }],
  [186, 'dark_oak_sapling', '짙은 참나무 묘목', X, 'dark_oak_sapling', 0, N, 0, { plant: 1 }],
  [187, 'stripped_oak_log', '껍질 벗긴 참나무 원목', C, ['stripped_oak_log', 'stripped_oak_log_top', 'stripped_oak_log_top'], 2, A, 0, { log: 1 }],
  [188, 'stripped_spruce_log', '껍질 벗긴 가문비나무 원목', C, ['stripped_spruce_log', 'stripped_spruce_log_top', 'stripped_spruce_log_top'], 2, A, 0, { log: 1 }],
  [189, 'stripped_birch_log', '껍질 벗긴 자작나무 원목', C, ['stripped_birch_log', 'stripped_birch_log_top', 'stripped_birch_log_top'], 2, A, 0, { log: 1 }],
  [190, 'stripped_jungle_log', '껍질 벗긴 정글나무 원목', C, ['stripped_jungle_log', 'stripped_jungle_log_top', 'stripped_jungle_log_top'], 2, A, 0, { log: 1 }],
  [191, 'stripped_acacia_log', '껍질 벗긴 아카시아나무 원목', C, ['stripped_acacia_log', 'stripped_acacia_log_top', 'stripped_acacia_log_top'], 2, A, 0, { log: 1 }],
  [192, 'stripped_dark_oak_log', '껍질 벗긴 짙은 참나무 원목', C, ['stripped_dark_oak_log', 'stripped_dark_oak_log_top', 'stripped_dark_oak_log_top'], 2, A, 0, { log: 1 }],
  // ---- 16-colour families (colour in meta) ----
  [193, 'concrete', '콘크리트', C, null, 1.8, P, 1, { vars: COLV('concrete'), vk: COLK('concrete'), vn: COLN('콘크리트') }],
  [194, 'concrete_powder', '콘크리트 가루', C, null, 0.5, S, 0, { vars: COLV('concrete_powder'), vk: COLK('concrete_powder'), vn: COLN('콘크리트 가루'), fall: 1, hardens: 193 }],
  [195, 'terracotta', '테라코타', C, 'terracotta', 1.25, P, 1],
  [196, 'stained_terracotta', '염색된 테라코타', C, null, 1.25, P, 1, { vars: COLV('terracotta'), vk: COLK('terracotta'), vn: COLN('테라코타') }],
  [197, 'stained_glass', '색유리', RT.TRANS, null, 0.3, N, 0, { vars: COLV('stained_glass'), vk: COLK('stained_glass'), vn: COLN('색유리'), selfcull: 1, lop: 0 }],
  [198, 'carpet', '카펫', RT.BOX, null, 0.1, N, 0, { vars: COLV('wool'), vk: COLK('carpet'), vn: COLN('카펫') }],
  [199, 'flowers2', '꽃', X, null, 0, N, 0, { plant: 1, vars: ['allium', 'azure_bluet', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip', 'lily_of_the_valley', 'blue_orchid', 'wither_rose'],
    vk: ['allium', 'azure_bluet', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip', 'lily_of_the_valley', 'blue_orchid', 'wither_rose'], vn: ['파꽃', '선애기별꽃', '빨간색 튤립', '주황색 튤립', '하얀색 튤립', '분홍색 튤립', '은방울꽃', '파란색 난초', '위더 장미'] }],
  [200, 'deco_stone', '장식용 돌', C, null, 1.5, P, 1, { vars: DECO.map(d => d[0]), vk: DECO.map(d => d[1]), vn: DECO.map(d => d[2]) }],
  // ---- natural ----
  [201, 'red_sand', '붉은 모래', C, 'red_sand', 0.5, S, 0, { fall: 1 }],
  [202, 'red_sandstone', '붉은 사암', C, ['red_sandstone', 'red_sandstone_top', 'red_sandstone_bottom'], 0.8, P, 1],
  [203, 'podzol', '회백토', C, ['podzol_side', 'podzol_top', 'dirt'], 0.5, S, 0],
  [204, 'mycelium', '균사체', C, ['mycelium_side', 'mycelium_top', 'dirt'], 0.6, S, 0],
  [205, 'coarse_dirt', '거친 흙', C, 'coarse_dirt', 0.5, S, 0],
  [206, 'packed_ice', '꽁꽁 언 얼음', C, 'packed_ice', 0.5, P, 0, { slip: 1 }],
  [207, 'blue_ice', '푸른 얼음', C, 'blue_ice', 2.8, P, 0, { slip: 2 }],
  [208, 'bone_block', '뼈 블록', C, ['bone_block_side', 'bone_block_top', 'bone_block_top'], 2, P, 1, { log: 1 }],
  [209, 'prismarine', '프리즈머린', C, 'prismarine', 1.5, P, 1],
  [210, 'sea_lantern', '바다 랜턴', C, 'sea_lantern', 0.3, N, 0, { light: 15 }],
  [211, 'sponge', '스펀지', C, 'sponge', 0.6, H, 0],
  [212, 'wet_sponge', '젖은 스펀지', C, 'wet_sponge', 0.6, H, 0],
  [213, 'purpur_block', '퍼퍼 블록', C, 'purpur_block', 1.5, P, 1],
  [214, 'purpur_pillar', '퍼퍼 기둥', C, ['purpur_pillar', 'purpur_pillar_top', 'purpur_pillar_top'], 1.5, P, 1, { log: 1 }],
  [215, 'end_rod', '엔드 막대', RT.BOX, 'end_rod', 0, N, 0, { light: 14, nosolid: 1 }],
  [216, 'chorus_plant', '후렴 식물', RT.BOX, 'chorus_plant', 0.4, A, 0, { chorus: 1 }],
  [217, 'chorus_flower', '후렴 꽃', RT.CUTOUT, 'chorus_flower', 0.4, A, 0, { chorus: 1 }],
  [218, 'brown_mushroom_block', '갈색 버섯 블록', C, 'brown_mushroom_block', 0.2, A, 0],
  [219, 'red_mushroom_block', '빨간색 버섯 블록', C, 'red_mushroom_block', 0.2, A, 0],
  [220, 'mushroom_stem', '버섯 자루', C, 'mushroom_stem', 0.2, A, 0],
  [221, 'lily_pad', '수련잎', RT.BOX, 'lily_pad', 0, N, 0, { tint: 2 }],
  [222, 'vine', '덩굴', RT.BOX, 'vine', 0.2, TOOL.SHEARS, 99, { tint: 2, nosolid: 1, repl: 1, climb: 1 }],
  // ---- redstone & mechanisms ----
  [223, 'observer', '관측기', C, ['observer_side', 'observer_top', 'observer_side', 'observer_front'], 3, P, 1, { rs: 'observer' }],
  [224, 'hopper', '호퍼', RT.BOX, ['hopper_outside', 'hopper_top', 'hopper_outside'], 3, P, 1, { rs: 'hopper' }],
  [225, 'comparator', '레드스톤 비교기', RT.BOX, ['smooth_stone', 'comparator', 'smooth_stone'], 0, N, 0, { rs: 'comparator' }],
  [226, 'dispenser', '발사기', C, ['furnace_side', 'furnace_top', 'furnace_top', 'dispenser_front'], 3.5, P, 1, { rs: 'dispenser' }],
  [227, 'dropper', '공급기', C, ['furnace_side', 'furnace_top', 'furnace_top', 'dropper_front'], 3.5, P, 1, { rs: 'dropper' }],
  [228, 'daylight_detector', '햇빛 감지기', RT.BOX, ['daylight_detector_side', 'daylight_detector_top', 'daylight_detector_side'], 0.2, A, 0, { rs: 'daylight' }],
  [229, 'target', '과녁', C, ['target_side', 'target_top', 'target_top'], 0.5, H, 0, { rs: 'target' }],
  [230, 'note_block', '소리 블록', C, 'note_block', 0.8, A, 0, { rs: 'note' }],
  [231, 'iron_door', '철문', RT.BOX, ['iron_door_bottom', 'iron_door_top', 'iron_door_bottom'], 5, P, 1, { door: 1, iron: 1 }],
  [232, 'oak_trapdoor', '참나무 다락문', RT.BOX, 'oak_trapdoor', 3, A, 0, { trapdoor: 1, vshift: 4, vars: [...WOOD8.map(w => w[0] + '_trapdoor'), 'iron_trapdoor'], vk: [...WOOD8.map(w => w[0] + '_trapdoor'), 'iron_trapdoor'], vn: [...WOOD8.map(w => w[1] + ' 다락문'), '철 다락문'] }], // meta: facing | open << 2 | top << 3 | kind << 4 (8 iron)
  // ---- villager workstations & utility ----
  [233, 'composter', '퇴비통', RT.BOX, ['composter_side', 'composter_top', 'composter_bottom'], 0.6, A, 0],
  [234, 'barrel', '통', C, ['barrel_side', 'barrel_top', 'barrel_bottom'], 2.5, A, 0],
  [235, 'blast_furnace', '용광로', C, ['blast_furnace_side', 'blast_furnace_top', 'blast_furnace_top', 'blast_furnace_front'], 3.5, P, 1, { facing: 1, furnace: 'blast' }],
  [236, 'smoker', '훈연기', C, ['smoker_side', 'smoker_top', 'smoker_bottom', 'smoker_front'], 3.5, P, 1, { facing: 1, furnace: 'smoker' }],
  [237, 'cartography_table', '지도 제작대', C, ['cartography_table_side1', 'cartography_table_top', 'dark_oak_planks', 'cartography_table_side3'], 2.5, A, 0, { facing: 1 }],
  [238, 'fletching_table', '화살 제작대', C, ['fletching_table_side', 'fletching_table_top', 'birch_planks', 'fletching_table_front'], 2.5, A, 0, { facing: 1 }],
  [239, 'loom', '베틀', C, ['loom_side', 'loom_top', 'loom_bottom', 'loom_front'], 2.5, A, 0, { facing: 1 }],
  [240, 'stonecutter', '석재 절단기', RT.BOX, ['stonecutter_side', 'stonecutter_top', 'stonecutter_bottom'], 3.5, P, 1],
  [241, 'grindstone', '숫돌', RT.BOX, ['grindstone_side', 'grindstone_round', 'grindstone_round'], 2, P, 1, { facing: 1 }],
  [242, 'lectern', '독서대', RT.BOX, ['lectern_sides', 'lectern_top', 'oak_planks', 'lectern_front'], 2.5, A, 0, { facing: 1 }],
  // ---- nether extras ----
  [243, 'soul_torch', '영혼 횃불', RT.TORCH, 'soul_torch', 0, N, 0, { light: 10, nosolid: 1 }],
  [244, 'soul_lantern', '영혼 랜턴', RT.BOX, 'soul_lantern', 3.5, P, 0, { light: 10, lantern: 1 }],
  [245, 'soul_fire', '영혼 불', RT.CROP, 'soul_fire', 0, N, 0, { light: 10, nosolid: 1, repl: 1 }],
  [246, 'chain', '사슬', RT.BOX, 'chain', 5, P, 0, { vars: ['chain', 'lightning_rod', 'candle'], vshift: 3, vk: ['chain', 'lightning_rod', 'candle'], vn: ['사슬', '피뢰침', '양초'], late: 1 }], // 1.17 blocks ride on chain variants (no block ids left)
  [247, 'gilded_blackstone', '금박 흑암', C, 'gilded_blackstone', 1.5, P, 1],
  [248, 'lodestone', '자석석', C, ['lodestone_side', 'lodestone_top', 'lodestone_top'], 3.5, P, 0],
  [249, 'nether_sprouts', '네더 새싹', X, 'nether_sprouts', 0, N, 0, { plant: 7, repl: 1 }],
  // ---- shape families (material in the high meta bits) ----
  [250, 'slab2', '반 블록', RT.BOX, null, 2, P, 1, { slabv: 1, vshift: 1, vars: SLABS.map(s => s[0]), vk: SLABS.map(s => s[1] + '_slab'), vn: SLABS.map(s => s[2] + ' 반 블록'), full: SLABS.map(s => s[3]) }],
  [251, 'stairs2', '계단', RT.BOX, null, 2, P, 1, { stairs: 1, vshift: 3, vars: STAIRS.map(s => s[0]), vk: STAIRS.map(s => s[1] + '_stairs'), vn: STAIRS.map(s => s[2] + ' 계단') }],
  [252, 'fence2', '울타리', RT.BOX, null, 2, A, 0, { connect: 1, vshift: 4, vars: FENCES.map(s => s[0]), vk: FENCES.map(s => s[1] + '_fence'), vn: FENCES.map(s => s[2] + ' 울타리') }],
  [253, 'wall', '담장', RT.BOX, null, 2, P, 1, { connect: 4, vshift: 4, vars: WALLS.map(s => s[0]), vk: WALLS.map(s => s[1] + '_wall'), vn: WALLS.map(s => s[2] + ' 담장') }],
  [254, 'stained_glass_pane', '색유리판', RT.TBOX, null, 0.3, N, 0, { connect: 2, vshift: 4, vars: COLV('stained_glass'), vk: COLK('stained_glass_pane'), vn: COLN('색유리판') }],
  [255, 'crops2', '작물', RT.CROP, 'carrots_stage0', 0, N, 0, { plant: 5, crops2: 1 }],
  // ---- 1.17, part 2 (16-bit ids, see NEWB) ----
  [1024, 'small_amethyst_bud', '작은 자수정 싹', X, 'small_amethyst_bud', 1.5, P, 0, { light: 1, nosolid: 1, bud: 1 }],
  [1025, 'medium_amethyst_bud', '중간 자수정 싹', X, 'medium_amethyst_bud', 1.5, P, 0, { light: 2, nosolid: 1, bud: 2 }],
  [1026, 'large_amethyst_bud', '큰 자수정 싹', X, 'large_amethyst_bud', 1.5, P, 0, { light: 4, nosolid: 1, bud: 3 }],
  [1027, 'cauldron', '가마솥', RT.BOX, ['cauldron_side', 'cauldron_top', 'cauldron_bottom'], 2, P, 1, { tint: 3 }], // meta: level (0-3) | contents << 2 (0 water, 1 lava, 2 powder snow)
  // copper keeps its stage chain in oxid/scrape and its waxed flag in the meta bit `wax`
  [1028, 'exposed_cut_copper', '약간 녹슨 깎인 구리', C, 'exposed_cut_copper', 3, P, 2, { oxid: 1029, scrape: 67, wax: 1, vars: ['exposed_cut_copper', 'exposed_cut_copper'], vk: ['exposed_cut_copper', 'waxed_exposed_cut_copper'], vn: ['약간 녹슨 깎인 구리', '밀랍칠한 약간 녹슨 깎인 구리'] }],
  [1029, 'weathered_cut_copper', '녹슨 깎인 구리', C, 'weathered_cut_copper', 3, P, 2, { oxid: 1030, scrape: 1028, wax: 1, vars: ['weathered_cut_copper', 'weathered_cut_copper'], vk: ['weathered_cut_copper', 'waxed_weathered_cut_copper'], vn: ['녹슨 깎인 구리', '밀랍칠한 녹슨 깎인 구리'] }],
  [1030, 'oxidized_cut_copper', '산화된 깎인 구리', C, 'oxidized_cut_copper', 3, P, 2, { scrape: 1029, wax: 1, vars: ['oxidized_cut_copper', 'oxidized_cut_copper'], vk: ['oxidized_cut_copper', 'waxed_oxidized_cut_copper'], vn: ['산화된 깎인 구리', '밀랍칠한 산화된 깎인 구리'] }],
  [1031, 'cut_copper_slab', '깎인 구리 반 블록', RT.BOX, 'cut_copper', 3, P, 2, { oxid: 1032, slab: 67, wax: 2, vshift: 1, vars: ['cut_copper', 'cut_copper'], vk: ['cut_copper_slab', 'waxed_cut_copper_slab'], vn: ['깎인 구리 반 블록', '밀랍칠한 깎인 구리 반 블록'] }],
  [1032, 'exposed_cut_copper_slab', '약간 녹슨 깎인 구리 반 블록', RT.BOX, 'exposed_cut_copper', 3, P, 2, { oxid: 1033, scrape: 1031, slab: 1028, wax: 2, vshift: 1, vars: ['exposed_cut_copper', 'exposed_cut_copper'], vk: ['exposed_cut_copper_slab', 'waxed_exposed_cut_copper_slab'], vn: ['약간 녹슨 깎인 구리 반 블록', '밀랍칠한 약간 녹슨 깎인 구리 반 블록'] }],
  [1033, 'weathered_cut_copper_slab', '녹슨 깎인 구리 반 블록', RT.BOX, 'weathered_cut_copper', 3, P, 2, { oxid: 1034, scrape: 1032, slab: 1029, wax: 2, vshift: 1, vars: ['weathered_cut_copper', 'weathered_cut_copper'], vk: ['weathered_cut_copper_slab', 'waxed_weathered_cut_copper_slab'], vn: ['녹슨 깎인 구리 반 블록', '밀랍칠한 녹슨 깎인 구리 반 블록'] }],
  [1034, 'oxidized_cut_copper_slab', '산화된 깎인 구리 반 블록', RT.BOX, 'oxidized_cut_copper', 3, P, 2, { scrape: 1033, slab: 1030, wax: 2, vshift: 1, vars: ['oxidized_cut_copper', 'oxidized_cut_copper'], vk: ['oxidized_cut_copper_slab', 'waxed_oxidized_cut_copper_slab'], vn: ['산화된 깎인 구리 반 블록', '밀랍칠한 산화된 깎인 구리 반 블록'] }],
  [1035, 'cut_copper_stairs', '깎인 구리 계단', RT.BOX, 'cut_copper', 3, P, 2, { oxid: 1036, stairs: 1, wax: 8, vshift: 3, vars: ['cut_copper', 'cut_copper'], vk: ['cut_copper_stairs', 'waxed_cut_copper_stairs'], vn: ['깎인 구리 계단', '밀랍칠한 깎인 구리 계단'] }],
  [1036, 'exposed_cut_copper_stairs', '약간 녹슨 깎인 구리 계단', RT.BOX, 'exposed_cut_copper', 3, P, 2, { oxid: 1037, scrape: 1035, stairs: 1, wax: 8, vshift: 3, vars: ['exposed_cut_copper', 'exposed_cut_copper'], vk: ['exposed_cut_copper_stairs', 'waxed_exposed_cut_copper_stairs'], vn: ['약간 녹슨 깎인 구리 계단', '밀랍칠한 약간 녹슨 깎인 구리 계단'] }],
  [1037, 'weathered_cut_copper_stairs', '녹슨 깎인 구리 계단', RT.BOX, 'weathered_cut_copper', 3, P, 2, { oxid: 1038, scrape: 1036, stairs: 1, wax: 8, vshift: 3, vars: ['weathered_cut_copper', 'weathered_cut_copper'], vk: ['weathered_cut_copper_stairs', 'waxed_weathered_cut_copper_stairs'], vn: ['녹슨 깎인 구리 계단', '밀랍칠한 녹슨 깎인 구리 계단'] }],
  [1038, 'oxidized_cut_copper_stairs', '산화된 깎인 구리 계단', RT.BOX, 'oxidized_cut_copper', 3, P, 2, { scrape: 1037, stairs: 1, wax: 8, vshift: 3, vars: ['oxidized_cut_copper', 'oxidized_cut_copper'], vk: ['oxidized_cut_copper_stairs', 'waxed_oxidized_cut_copper_stairs'], vn: ['산화된 깎인 구리 계단', '밀랍칠한 산화된 깎인 구리 계단'] }],
  // lush caves (1.17): plant codes 10+ are checked by plantOK in world.js
  [1039, 'azalea', '진달래', RT.BOX, ['azalea_side', 'azalea_top', 'azalea_side'], 0, N, 0, { plant: 10 }],
  [1040, 'flowering_azalea', '꽃 핀 진달래', RT.BOX, ['flowering_azalea_side', 'flowering_azalea_top', 'flowering_azalea_side'], 0, N, 0, { plant: 10 }],
  [1041, 'azalea_leaves', '진달래 잎', RT.CUTOUT, 'azalea_leaves', 0.2, H, 0, { lop: 1, leaves: 1 }],
  [1042, 'flowering_azalea_leaves', '꽃 핀 진달래 잎', RT.CUTOUT, 'flowering_azalea_leaves', 0.2, H, 0, { lop: 1, leaves: 1 }],
  [1043, 'moss_carpet', '이끼 카펫', RT.BOX, 'moss_block', 0.1, H, 0, { plant: 14 }],
  [1044, 'cave_vines', '동굴 덩굴', X, 'cave_vines', 0, N, 0, { plant: 11, climb: 1 }], // meta 1: glow berries
  [1045, 'spore_blossom', '포자 꽃', RT.BOX, 'spore_blossom', 0, N, 0, { plant: 11, nosolid: 1 }],
  [1046, 'big_dripleaf', '큰 흘림잎', RT.BOX, ['big_dripleaf_top', 'big_dripleaf_top', 'big_dripleaf_top'], 0.1, A, 0, { plant: 12 }], // meta: facing | tilt << 2 (0 none, 1 unstable, 2 partial, 3 full)
  [1047, 'big_dripleaf_stem', '큰 흘림잎 줄기', X, 'big_dripleaf_stem', 0.1, A, 0, { plant: 12 }],
  [1048, 'small_dripleaf', '작은 흘림잎', X, 'small_dripleaf', 0, N, 0, { plant: 13 }], // meta 8: upper half
  [1049, 'rooted_dirt', '뿌리 내린 흙', C, 'rooted_dirt', 0.5, S, 0],
  [1050, 'hanging_roots', '매달린 뿌리', X, 'hanging_roots', 0, N, 0, { plant: 11, repl: 1 }],
  [1051, 'sculk_sensor', '스컬크 감지기', RT.BOX, ['sculk_sensor_side', 'sculk_sensor_top', 'sculk_sensor_bottom'], 1.5, H, 0, { rs: 'sculk' }], // meta: phase (0 idle, 1 active, 2 cooldown) | power << 4
  [1052, 'brewing_stand', '양조기', RT.BOX, ['brewing_stand', 'brewing_stand_base', 'brewing_stand_base'], 0.5, P, 1, { light: 1 }], // meta bits 0-2: bottles shown
  [1053, 'beacon', '신호기', RT.BOX, 'glass', 3, N, 0, { light: 15 }],
  [1054, 'campfire', '모닥불', RT.BOX, 'campfire_log', 2, A, 0, {}], // meta: facing | lit << 2
  [1055, 'soul_campfire', '영혼 모닥불', RT.BOX, 'campfire_log', 2, A, 0, {}],
  [1056, 'bell', '종', RT.BOX, 'bell_body', 5, P, 0, {}], // meta: attach (0 floor, 1 ceiling, 2 wall) | facing << 2 | powered << 4
  [1057, 'jukebox', '주크박스', C, ['jukebox_side', 'jukebox_top', 'jukebox_side'], 2, A, 0],
  [1058, 'banner', '현수막', RT.BOX, null, 1, A, 0, { nosolid: 1, vars: COLV('wool'), vk: COLV('banner'), vn: COLN('현수막') }], // meta: colour | rotation << 4; the cloth is drawn by decor.js
  [1059, 'wall_banner', '벽걸이 현수막', RT.BOX, null, 1, A, 0, { nosolid: 1, vars: COLV('wool'), vk: COLV('wall_banner'), vn: COLN('현수막') }], // meta: colour | facing << 4
  // rails: drawn flat by rail() in the mesher. meta & 15 (plain) or & 7 (others) is the shape (see RAIL_ENDS), bit 8 = powered
  [1060, 'rail', '레일', RT.WIRE, 'rail', 0.7, P, 0, { nosolid: 1, rail: 1 }],
  [1061, 'powered_rail', '전동 레일', RT.WIRE, 'powered_rail', 0.7, P, 0, { nosolid: 1, rail: 2, rs: 'rail' }],
  [1062, 'detector_rail', '감지 레일', RT.WIRE, 'detector_rail', 0.7, P, 0, { nosolid: 1, rail: 2, rs: 'rail' }],
  [1063, 'activator_rail', '활성화 레일', RT.WIRE, 'activator_rail', 0.7, P, 0, { nosolid: 1, rail: 2, rs: 'rail' }],
  // turtles and bees: egg meta = count - 1 | hatch stage << 2; nest/hive meta = facing | honey level (0-5) << 2, bees are kept in a 'hive' tile
  [1064, 'turtle_egg', '거북 알', RT.BOX, 'turtle_egg', 0.5, N, 0, { nosolid: 1 }],
  [1065, 'bee_nest', '벌집', C, ['bee_nest_side', 'bee_nest_top', 'bee_nest_bottom', 'bee_nest_front'], 0.3, A, 0, { facing: 1 }],
  [1066, 'beehive', '양봉장', C, ['beehive_side', 'beehive_end', 'beehive_end', 'beehive_front'], 0.6, A, 0, { facing: 1 }],
  [1067, 'honey_block', '꿀 블록', RT.BOX, ['honey_block_side', 'honey_block_top', 'honey_block_top'], 0, N, 0, {}],
  [1068, 'honeycomb_block', '벌집 블록', C, 'honeycomb_block', 0.6, N, 0],
  [1070, 'wither_skeleton_skull', '위더 스켈레톤 해골', RT.BOX, ['wither_skull_side', 'wither_skull_top', 'wither_skull_top', 'wither_skull_front'], 1, N, 0, { facing: 1 }],
  // the sea: kelp, seagrass, corals and sea pickles are waterlogged (see WLOG); coral meta = variant (5 dead) | wet << 4
  [1071, 'kelp', '켈프', X, 'kelp', 0, N, 0, { plant: 15, lop: 1 }], // meta: age
  [1072, 'kelp_plant', '켈프 줄기', X, 'kelp_plant', 0, N, 0, { plant: 15, lop: 1 }],
  [1073, 'seagrass', '해초', X, 'seagrass', 0, TOOL.SHEARS, 99, { plant: 16, repl: 1, lop: 1 }],
  [1074, 'tall_seagrass', '큰 해초', X, 'tall_seagrass_bottom', 0, TOOL.SHEARS, 99, { plant: 17, repl: 1, lop: 1 }], // meta 8: upper half
  [1075, 'coral', '산호', X, null, 0, N, 0, { plant: 18, vars: ['tube_coral', 'brain_coral', 'bubble_coral', 'fire_coral', 'horn_coral', 'dead_tube_coral', 'dead_brain_coral', 'dead_bubble_coral', 'dead_fire_coral', 'dead_horn_coral'], vk: ['tube_coral', 'brain_coral', 'bubble_coral', 'fire_coral', 'horn_coral', 'dead_tube_coral', 'dead_brain_coral', 'dead_bubble_coral', 'dead_fire_coral', 'dead_horn_coral'], vn: ['관 산호', '뇌 산호', '거품 산호', '불 산호', '뿔 산호', '죽은 관 산호', '죽은 뇌 산호', '죽은 거품 산호', '죽은 불 산호', '죽은 뿔 산호'] }],
  [1076, 'coral_fan', '부채 산호', X, null, 0, N, 0, { plant: 18, vars: ['tube_coral_fan', 'brain_coral_fan', 'bubble_coral_fan', 'fire_coral_fan', 'horn_coral_fan', 'dead_tube_coral_fan', 'dead_brain_coral_fan', 'dead_bubble_coral_fan', 'dead_fire_coral_fan', 'dead_horn_coral_fan'], vk: ['tube_coral_fan', 'brain_coral_fan', 'bubble_coral_fan', 'fire_coral_fan', 'horn_coral_fan', 'dead_tube_coral_fan', 'dead_brain_coral_fan', 'dead_bubble_coral_fan', 'dead_fire_coral_fan', 'dead_horn_coral_fan'], vn: ['관 산호 부채', '뇌 산호 부채', '거품 산호 부채', '불 산호 부채', '뿔 산호 부채', '죽은 관 산호 부채', '죽은 뇌 산호 부채', '죽은 거품 산호 부채', '죽은 불 산호 부채', '죽은 뿔 산호 부채'] }],
  [1077, 'coral_block', '산호 블록', C, null, 1.5, P, 1, { vars: ['tube_coral_block', 'brain_coral_block', 'bubble_coral_block', 'fire_coral_block', 'horn_coral_block', 'dead_tube_coral_block', 'dead_brain_coral_block', 'dead_bubble_coral_block', 'dead_fire_coral_block', 'dead_horn_coral_block'], vk: ['tube_coral_block', 'brain_coral_block', 'bubble_coral_block', 'fire_coral_block', 'horn_coral_block', 'dead_tube_coral_block', 'dead_brain_coral_block', 'dead_bubble_coral_block', 'dead_fire_coral_block', 'dead_horn_coral_block'], vn: ['관 산호 블록', '뇌 산호 블록', '거품 산호 블록', '불 산호 블록', '뿔 산호 블록', '죽은 관 산호 블록', '죽은 뇌 산호 블록', '죽은 거품 산호 블록', '죽은 불 산호 블록', '죽은 뿔 산호 블록'] }],
  [1078, 'sea_pickle', '바다 피클', RT.BOX, 'sea_pickle', 0, N, 0, { plant: 18 }], // meta: count - 1 | wet << 4
  [1079, 'conduit', '전달체', RT.BOX, 'conduit', 3, P, 0, { light: 15 }], // meta: wet << 4
  [1080, 'dried_kelp_block', '말린 켈프 블록', C, ['dried_kelp_side', 'dried_kelp_top', 'dried_kelp_top'], 0.5, H, 0],
  // flower pot: meta = potted plant (POT_PLANTS, 0 empty); tripwire string (meta: axis | powered << 1) and hooks (meta: facing away from the wall | attached << 2 | powered << 3)
  [1081, 'flower_pot', '화분', RT.BOX, 'flower_pot', 0, N, 0, {}],
  [1082, 'tripwire', '철사', RT.WIRE, 'tripwire', 0, N, 0, { nosolid: 1, rs: 'trip' }],
  [1083, 'tripwire_hook_block', '철사 덫 갈고리', RT.BOX, ['tripwire_hook', 'oak_planks', 'oak_planks'], 0, N, 0, { nosolid: 1, rs: 'hook' }],
  // mob heads (meta: facing | kind << 2), carved pumpkins, bamboo (meta: leaves 0-2), tall flowers (meta: kind | upper half << 3)
  [1084, 'mob_head', '머리', RT.BOX, null, 1, N, 0, { facing: 1, vshift: 2, vars: ['skeleton_skull_side', 'zombie_head_side', 'creeper_head_side', 'dragon_head_side', 'player_head_side'], vk: ['skeleton_skull', 'zombie_head', 'creeper_head', 'dragon_head', 'player_head'], vn: ['스켈레톤 해골', '좀비 머리', '크리퍼 머리', '드래곤 머리', '플레이어 머리'] }],
  [1085, 'carved_pumpkin', '조각된 호박', C, ['pumpkin_side', 'pumpkin_top', 'pumpkin_top', 'carved_pumpkin_face'], 1, A, 0, { facing: 1 }],
  [1086, 'bamboo', '대나무', RT.BOX, 'bamboo_stalk', 1, A, 0, { plant: 19 }],
  [1087, 'tall_flower', '큰 꽃', X, null, 0, N, 0, { plant: 20, vars: ['sunflower_bottom', 'lilac_bottom', 'rose_bush_bottom', 'peony_bottom'], vk: ['sunflower', 'lilac', 'rose_bush', 'peony'], vn: ['해바라기', '라일락', '장미 덤불', '모란'] }],
  // 1.17 blocks still missing (S6): gates, glazed terracotta, nether vines, frosted ice, cake, ender chests, shulker boxes, respawn anchors, scaffolding
  [1088, 'oak_fence_gate', '참나무 울타리 문', RT.BOX, null, 2, A, 0, { vshift: 3, gate: 1, vars: ['oak_planks', 'spruce_planks', 'birch_planks', 'jungle_planks', 'acacia_planks', 'dark_oak_planks', 'crimson_planks', 'warped_planks'], vk: ['oak_fence_gate', 'spruce_fence_gate', 'birch_fence_gate', 'jungle_fence_gate', 'acacia_fence_gate', 'dark_oak_fence_gate', 'crimson_fence_gate', 'warped_fence_gate'], vn: ['참나무 울타리 문', '가문비나무 울타리 문', '자작나무 울타리 문', '정글 나무 울타리 문', '아카시아 나무 울타리 문', '짙은 참나무 울타리 문', '진홍빛 울타리 문', '뒤틀린 울타리 문'] }], // meta: facing | open << 2 | wood << 3
  [1089, 'glazed_terracotta', '유약 바른 테라코타', C, null, 1.4, P, 1, { vars: COLV('glazed_terracotta'), vk: COLK('glazed_terracotta'), vn: COLN('유약 바른 테라코타') }],
  [1090, 'weeping_vines', '우는 덩굴', X, 'weeping_vines', 0, N, 0, { plant: 21, climb: 1 }], // meta 1: the tip
  [1091, 'twisting_vines', '뒤틀린 덩굴', X, 'twisting_vines', 0, N, 0, { plant: 22, climb: 1 }],
  [1092, 'frosted_ice', '서리 얼음', RT.TRANS, 'frosted_ice', 0.5, P, 99, { lop: 2, selfcull: 1, slip: 1 }], // meta: age 0-3
  [1093, 'cake', '케이크', RT.BOX, ['cake_side', 'cake_top', 'cake_bottom'], 0.5, N, 99, { plant: 23 }], // meta: slices eaten 0-6
  [1094, 'ender_chest', '엔더 상자', RT.BOX, ['ender_chest_side', 'ender_chest_top', 'ender_chest_top', 'ender_chest_front'], 22.5, P, 1, { facing: 1, light: 7 }],
  [1095, 'shulker_box', '셜커 상자', RT.BOX, null, 2, P, 0, { vars: ['shulker_box', 'white_shulker_box', 'orange_shulker_box', 'magenta_shulker_box', 'light_blue_shulker_box', 'yellow_shulker_box', 'lime_shulker_box', 'pink_shulker_box', 'gray_shulker_box', 'light_gray_shulker_box', 'cyan_shulker_box', 'blue_shulker_box', 'brown_shulker_box', 'green_shulker_box', 'red_shulker_box', 'black_shulker_box'], vk: ['shulker_box', 'white_shulker_box', 'orange_shulker_box', 'magenta_shulker_box', 'light_blue_shulker_box', 'yellow_shulker_box', 'lime_shulker_box', 'pink_shulker_box', 'gray_shulker_box', 'light_gray_shulker_box', 'cyan_shulker_box', 'blue_shulker_box', 'brown_shulker_box', 'green_shulker_box', 'red_shulker_box', 'black_shulker_box'], vn: ['셜커 상자', '하얀색 셜커 상자', '주황색 셜커 상자', '자홍색 셜커 상자', '하늘색 셜커 상자', '노란색 셜커 상자', '연두색 셜커 상자', '분홍색 셜커 상자', '회색 셜커 상자', '회백색 셜커 상자', '청록색 셜커 상자', '파란색 셜커 상자', '갈색 셜커 상자', '초록색 셜커 상자', '빨간색 셜커 상자', '검은색 셜커 상자'] }],
  [1099, 'purple_shulker_box', '보라색 셜커 상자', RT.BOX, 'purple_shulker_box', 2, P, 0], // the shulker box variants are full, so purple has its own id
  [1102, 'trapped_chest', '덫 상자', RT.BOX, ['trapped_chest_side', 'trapped_chest_top', 'trapped_chest_top', 'trapped_chest_front'], 2.5, A, 0, { facing: 1, rs: 'trapped' }],
  [1105, 'quartz_pillar', '석영 기둥', C, ['quartz_pillar', 'quartz_pillar_top', 'quartz_pillar_top'], 0.8, P, 1, { log: 1 }],
  [1106, 'polished_basalt', '윤나는 현무암', C, ['polished_basalt_side', 'polished_basalt_top', 'polished_basalt_top'], 1.25, P, 1, { log: 1 }],
  [1107, 'stripped_crimson_stem', '껍질 벗긴 진홍빛 자루', C, ['stripped_crimson_stem', 'stripped_crimson_stem_top', 'stripped_crimson_stem_top'], 2, A, 0, { log: 1 }],
  [1108, 'stripped_warped_stem', '껍질 벗긴 뒤틀린 자루', C, ['stripped_warped_stem', 'stripped_warped_stem_top', 'stripped_warped_stem_top'], 2, A, 0, { log: 1 }],
  [1109, 'deepslate_emerald_ore', '심층암 에메랄드 광석', C, 'deepslate_emerald_ore', 4.5, P, 3],
  [1110, 'tall_grass', '큰 풀', X, 'tall_grass_bottom', 0, N, 0, { tint: 1, repl: 1, plant: 20 }], // meta 8: upper half
  [1111, 'large_fern', '큰 고사리', X, 'large_fern_bottom', 0, N, 0, { tint: 1, repl: 1, plant: 20 }],
  [1112, 'wood', '나무', C, null, 2, A, 0, { vars: [...WOOD8.slice(0, 6).map(w => w[0] + '_log'), 'crimson_stem', 'warped_stem'], vk: [...WOOD8.slice(0, 6).map(w => w[0] + '_wood'), 'crimson_hyphae', 'warped_hyphae'], vn: [...WOOD8.slice(0, 6).map(w => w[1] + ' 나무'), '진홍빛 균사', '뒤틀린 균사'] }],
  [1113, 'stripped_wood', '껍질 벗긴 나무', C, null, 2, A, 0, { vars: [...WOOD8.slice(0, 6).map(w => 'stripped_' + w[0] + '_log'), 'stripped_crimson_stem', 'stripped_warped_stem'], vk: [...WOOD8.slice(0, 6).map(w => 'stripped_' + w[0] + '_wood'), 'stripped_crimson_hyphae', 'stripped_warped_hyphae'], vn: [...WOOD8.slice(0, 6).map(w => '껍질 벗긴 ' + w[1] + ' 나무'), '껍질 벗긴 진홍빛 균사', '껍질 벗긴 뒤틀린 균사'] }],
  [1114, 'deco_stone2', '장식용 돌', C, null, 1.5, P, 1, { vars: DECO2.map(d => d[0]), vk: DECO2.map(d => d[2] || d[0]), vn: DECO2.map(d => d[1]) }],
  [1115, 'infested', '좀벌레 든 돌', C, null, 0.75, P, 0, { infested: 1, vars: INFESTED.map(d => d[0]), vk: INFESTED.map(d => 'infested_' + d[0]), vn: INFESTED.map(d => '좀벌레 든 ' + d[1]) }],
  [1116, 'slab3', '반 블록', RT.BOX, null, 2, P, 1, { slabv: 1, vshift: 1, vars: SLABS3.map(s => s[0]), vk: SLABS3.map(s => s[1] + '_slab'), vn: SLABS3.map(s => s[2] + ' 반 블록'), full: SLABS3.map(s => s[3]) }],
  [1117, 'slab4', '반 블록', RT.BOX, null, 2, P, 1, { slabv: 1, vshift: 1, vars: SLABS4.map(s => s[0]), vk: SLABS4.map(s => s[1] + '_slab'), vn: SLABS4.map(s => s[2] + ' 반 블록'), full: SLABS4.map(s => s[3]) }],
  [1118, 'stairs3', '계단', RT.BOX, null, 2, P, 1, { stairs: 1, vshift: 3, vars: STAIRS34.slice(0, 16).map(s => s[0]), vk: STAIRS34.slice(0, 16).map(s => s[1] + '_stairs'), vn: STAIRS34.slice(0, 16).map(s => s[2] + ' 계단') }],
  [1119, 'stairs4', '계단', RT.BOX, null, 2, P, 1, { stairs: 1, vshift: 3, vars: STAIRS34.slice(16).map(s => s[0]), vk: STAIRS34.slice(16).map(s => s[1] + '_stairs'), vn: STAIRS34.slice(16).map(s => s[2] + ' 계단') }],
  [1120, 'wall2', '담장', RT.BOX, null, 2, P, 1, { connect: 4, vshift: 4, vars: WALLS2.map(s => s[0]), vk: WALLS2.map(s => s[1] + '_wall'), vn: WALLS2.map(s => s[2] + ' 담장') }],
  [1101, 'stem', '줄기', X, 'pumpkin_stem', 0, N, 0, { plant: 5, tint: 7 }], // pumpkin / melon stem — meta: age 0-7 | melon << 3 | attached << 4 | facing << 5
  [1100, 'candle_cake', '양초 케이크', RT.BOX, ['cake_side', 'cake_top', 'cake_bottom'], 0.5, N, 99, { plant: 23 }], // meta: candle colour + 1 (0: plain) | lit << 5
  [1096, 'respawn_anchor', '리스폰 정박기', C, ['respawn_anchor_side', 'respawn_anchor_top_off', 'respawn_anchor_bottom'], 50, P, 4], // meta: charges 0-4
  [1097, 'scaffolding', '비계', RT.BOX, ['scaffolding_side', 'scaffolding_top', 'scaffolding_bottom'], 0, N, 0, { nosolid: 1, climb: 1, plant: 24 }], // meta: distance 0-7
  [1098, 'oak_sign', '참나무 표지판', RT.BOX, null, 1, A, 0, { nosolid: 1, plant: 25, vshift: 5, vars: ['oak_planks', 'spruce_planks', 'birch_planks', 'jungle_planks', 'acacia_planks', 'dark_oak_planks', 'crimson_planks', 'warped_planks'], vk: ['oak_sign', 'spruce_sign', 'birch_sign', 'jungle_sign', 'acacia_sign', 'dark_oak_sign', 'crimson_sign', 'warped_sign'], vn: ['참나무 표지판', '가문비나무 표지판', '자작나무 표지판', '정글 나무 표지판', '아카시아 나무 표지판', '짙은 참나무 표지판', '진홍빛 표지판', '뒤틀린 표지판'] }], // meta: facing | wall << 4 | wood << 5; the text is a tile ('sign')
  [1069, 'sweet_berry_bush', '달콤한 열매 덤불', X, 'sweet_berry_bush_stage0', 0, N, 0, { plant: 1 }], // meta: age 0-3
  [118, 'glow_lichen', '발광 이끼', RT.BOX, 'glow_lichen', 0.2, TOOL.SHEARS, 99, { light: 7, nosolid: 1, repl: 1, lichen: 1 }],
];
// block ids are 16 bit: 0..255 are the original blocks, newer ones start at 1024 so their block items
// (item id = block id) never collide with plain items, which are numbered from 256 upwards
const NB = 1536, NEWB = 1024;
const BLOCKS = new Array(NB).fill(null);
const BID = {};
const RTYPE = new Uint8Array(NB), OPQ = new Uint8Array(NB), LOP = new Uint8Array(NB), LEM = new Uint8Array(NB);
const SOLID = new Uint8Array(NB), TINT = new Uint8Array(NB), FLUID = new Uint8Array(NB), REPL = new Uint8Array(NB);
const SELFCULL = new Uint8Array(NB), FACING = new Uint8Array(NB), LOGAX = new Uint8Array(NB);
const FT = new Int16Array(NB * 4); // side, top, bottom, front
// variant blocks (colours, materials): tile = VT[id * 16 + ((meta >> VSH[id]) & 15)]
const VT = new Int16Array(NB * 16), VSH = new Uint8Array(NB), HASV = new Uint8Array(NB), LEAF = new Uint8Array(NB), DOOR = new Uint8Array(NB), BUD = new Uint8Array(NB);
for (const r of BLOCK_ROWS) {
  const [id, key, name, rt, tx, hard, tool, tier, ex = {}] = r;
  const d = { id, key, name, rt, hard, tool, tier, ...ex };
  BLOCKS[id] = d; BID[key] = id;
  RTYPE[id] = rt;
  OPQ[id] = (rt === RT.CUBE && !ex.nosolid) || id === BID.powder_snow ? 1 : 0;
  LOP[id] = ex.lop != null ? ex.lop : (OPQ[id] ? 15 : 0);
  LEM[id] = ex.light || 0;
  SOLID[id] = rt === RT.AIR || ex.nosolid || rt === RT.CROSS || rt === RT.CROP || rt === RT.TORCH ? 0 : 1;
  TINT[id] = ex.tint || 0; FLUID[id] = ex.fluid || 0;
  REPL[id] = rt === RT.AIR ? 1 : (ex.repl || 0);
  SELFCULL[id] = ex.selfcull || 0; FACING[id] = ex.facing || 0; LOGAX[id] = ex.log || 0; LEAF[id] = ex.leaves || 0; DOOR[id] = id === 96 || ex.door ? 1 : 0; BUD[id] = ex.bud || 0;
  if (ex.vars) {
    HASV[id] = 1; VSH[id] = ex.vshift || 0;
    ex.vars.forEach((t, k) => { if (T[t] == null) throw new Error('tile ' + t); VT[id * 16 + k] = T[t]; });
    for (let k = ex.vars.length; k < 16; k++) VT[id * 16 + k] = VT[id * 16];
    if (!tx) for (let k = 0; k < 4; k++) FT[id * 4 + k] = T[ex.vars[0]];
  }
  if (tx) {
    const a = typeof tx === 'string' ? [tx, tx, tx, tx] : [tx[0], tx[1], tx[2], tx[3] || tx[0]];
    for (let k = 0; k < 4; k++) { if (T[a[k]] == null) throw new Error('tile ' + a[k]); FT[id * 4 + k] = T[a[k]]; }
  }
}
OPQ[BID.powder_snow] = 1;
// waterlogged blocks: water fills the rest of their cell (1 always, 2 when meta bit 16 is set)
const WLOG = new Uint8Array(NB);
for (const id of [1071, 1072, 1073, 1074]) WLOG[id] = 1;
for (const id of [1075, 1076, 1078, 1079, 44]) WLOG[id] = 2; // 44: chests sunk in shipwrecks and ruins
const isWet = (id, m) => WLOG[id] === 1 || (WLOG[id] === 2 && (m & 16) !== 0);
// candles (1.17): every block id is taken, so they live in spare meta of two hosts. Coloured candles sit on carpet
// (198: colour | (1 + (count - 1) + lit * 4) << 4), the plain one is chain variant 2 (246: 2 << 3 | (count - 1) | lit << 2).
function candleOf(id, m) {
  if (id === 198) { const h = m >> 4; return h && h <= 8 ? { c: m & 15, n: ((h - 1) & 3) + 1, lit: (h - 1) >> 2 } : null; }
  if (id === 246 && ((m >> 3) & 15) === 2) return { c: -1, n: (m & 3) + 1, lit: (m >> 2) & 1 };
  return null;
}
function candleBlock(c, n, lit) { return c < 0 ? [246, 16 | (n - 1) | (lit ? 4 : 0)] : [198, c | ((1 + n - 1 + (lit ? 4 : 0)) << 4)]; }
// rail shapes: 0 N-S, 1 E-W, 2-5 ascending east/west/north/south, 6 S-E, 7 S-W, 8 N-W, 9 N-E; the two ends as [dx, dy, dz]
const RAIL_ENDS = [[[0, 0, -1], [0, 0, 1]], [[-1, 0, 0], [1, 0, 0]], [[-1, 0, 0], [1, 1, 0]], [[1, 0, 0], [-1, 1, 0]], [[0, 0, 1], [0, 1, -1]], [[0, 0, -1], [0, 1, 1]],
  [[0, 0, 1], [1, 0, 0]], [[0, 0, 1], [-1, 0, 0]], [[0, 0, -1], [-1, 0, 0]], [[0, 0, -1], [1, 0, 0]]];
// potted plants: [item key, tile]
const POT_PLANTS = [null, ['poppy', 'poppy'], ['dandelion', 'dandelion'], ['cornflower', 'cornflower'], ['oxeye_daisy', 'oxeye_daisy'], ['red_mushroom', 'red_mushroom'], ['brown_mushroom', 'brown_mushroom'],
  ['oak_sapling', 'oak_sapling'], ['spruce_sapling', 'spruce_sapling'], ['birch_sapling', 'birch_sapling'], ['fern', 'fern'], ['dead_bush', 'dead_bush'], ['cactus', 'cactus_side'], ['azalea', 'azalea_plant']];
const isRail = id => id >= 1060 && id <= 1063;
const railShape = (id, m) => id === 1060 ? Math.min(9, m & 15) : m & 7;
const isRod = (id, m) => id === 246 && ((m >> 3) & 15) === 1;
// block light emitted by a block, including the meta-dependent ones (lit candles give 3 per candle)
function emitOf(id, m) { if (id === 1100) return m & 32 ? 3 : 0; if (id === 1096) return [0, 3, 7, 11, 15][Math.min(4, m & 7)]; if (id === 1078) return m & 16 ? 6 + (m & 3) * 3 : 0; if (id === 1054 || id === 1055) return m & 4 ? (id === 1054 ? 15 : 10) : 0; if (id === 1051) return (m & 3) === 1 ? 1 : 0; if (id === 1044) return m & 1 ? 14 : 0; if (id === 1027) return ((m >> 2) & 3) === 1 && (m & 3) ? 15 : 0; if (id === 198 || id === 246) { const cd = candleOf(id, m); return cd && cd.lit ? cd.n * 3 : 0; } return LEM[id]; }
const CANDLE_POS = [[[7, 7]], [[5, 6], [9, 7]], [[7, 5], [5, 9], [9, 8]], [[6, 5], [9, 5], [5, 8], [8, 8]]], CANDLE_H = [[6], [6, 5], [6, 5, 4], [6, 5, 4, 5]];
function candleBoxes(cd) { // bodies first, then one wick (or flame) per candle
  const pos = CANDLE_POS[cd.n - 1], hs = CANDLE_H[cd.n - 1], b = pos.map(([x, z], k) => [x, 0, z, x + 2, hs[k], z + 2]);
  pos.forEach(([x, z], k) => b.push([x + 0.5, hs[k], z + 0.5, x + 1.5, hs[k] + (cd.lit ? 2 : 1), z + 1.5]));
  return b;
}

// ---------- biomes ----------
// name, grass, foliage, water, temperature, trees per chunk, tree type
const BIOMES = [
  ['바다', 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  ['평원', 0x91bd59, 0x77ab2f, 0x3f76e4, 0.8, 0.15, 0],
  ['숲', 0x79c05a, 0x59ae30, 0x3f76e4, 0.7, 8, 1],
  ['자작나무 숲', 0x88bb67, 0x6ba941, 0x3f76e4, 0.6, 8, 2],
  ['타이가', 0x86b783, 0x68a464, 0x3f76e4, 0.25, 8, 3],
  ['눈 덮인 툰드라', 0x80b497, 0x60a17b, 0x3d57d6, 0.0, 0.1, 3],
  ['사막', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['산', 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 1, 3],
  ['해변', 0x91bd59, 0x77ab2f, 0x3f76e4, 0.8, 0, 0],
  ['강', 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  ['늪', 0x6a7039, 0x6a7039, 0x617b64, 0.8, 2, 0],
  ['눈 덮인 타이가', 0x80b497, 0x60a17b, 0x3d57d6, -0.5, 6, 3],
  ['얼어붙은 바다', 0x80b497, 0x60a17b, 0x3938c9, 0.0, 0, 0],
  ['네더 황무지', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['진홍빛 숲', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['뒤틀린 숲', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['영혼 모래 골짜기', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['현무암 삼각주', 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['디 엔드', 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  ['정글', 0x59c93c, 0x30bb0b, 0x3f76e4, 0.95, 10, 4],
  ['사바나', 0xbfb755, 0xaea42a, 0x3f76e4, 1.2, 0.8, 5],
  ['어두운 숲', 0x507a32, 0x59ae30, 0x3f76e4, 0.7, 12, 6],
  ['악지', 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 0, 0],
  ['따뜻한 바다', 0x8eb971, 0x71a74d, 0x43d5ee, 0.5, 0, 0],
  ['미지근한 바다', 0x8eb971, 0x71a74d, 0x45adf2, 0.5, 0, 0],
  ['차가운 바다', 0x8eb971, 0x71a74d, 0x3d57d6, 0.5, 0, 0],
  ['버섯 들판', 0x55c93f, 0x2bbb0f, 0x3f76e4, 0.9, 0.6, 7],
  ['얼음 가시 평원', 0x80b497, 0x60a17b, 0x3d57d6, 0.0, 0, 0],
  ['대나무 정글', 0x59c93c, 0x30bb0b, 0x3f76e4, 0.95, 3, 4],
  ['꽃 숲', 0x79c05a, 0x59ae30, 0x3f76e4, 0.7, 5, 1],
];
const BIO = { OCEAN: 0, PLAINS: 1, FOREST: 2, BIRCH: 3, TAIGA: 4, TUNDRA: 5, DESERT: 6, MOUNTAINS: 7, BEACH: 8, RIVER: 9, SWAMP: 10, SNOWY_TAIGA: 11, FROZEN_OCEAN: 12, JUNGLE: 19, SAVANNA: 20, DARK_FOREST: 21, BADLANDS: 22, WARM_OCEAN: 23, LUKEWARM_OCEAN: 24, COLD_OCEAN: 25, MUSHROOM: 26, ICE_SPIKES: 27, BAMBOO_JUNGLE: 28, FLOWER_FOREST: 29 };
// the 1.17 variants (hills, mutated "M" biomes, deep oceans, edges, plateaus, shores, cave and End biomes):
// [key, name, base biome, grass, foliage, water, temperature, trees per chunk, tree type]
// tree types: 0 oak, 1 oak+birch, 2 birch, 3 spruce, 4 jungle, 5 acacia, 6 dark oak, 7/8 huge mushrooms, 9 mega pine, 10 mega spruce, 11 tall birch, 12 jungle bush
const BIO_KEYS = 'ocean plains forest birch_forest taiga snowy_tundra desert mountains beach river swamp snowy_taiga frozen_ocean nether_wastes crimson_forest warped_forest soul_sand_valley basalt_deltas the_end jungle savanna dark_forest badlands warm_ocean lukewarm_ocean cold_ocean mushroom_fields ice_spikes bamboo_jungle flower_forest'.split(' ');
BIOMES.forEach((r, i) => { r[7] = i; r[8] = BIO_KEYS[i]; });
for (const [key, name, base, g, f, w, t, n, ty] of [
  ['deep_ocean', '깊은 바다', 0, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0], ['deep_frozen_ocean', '깊고 얼어붙은 바다', 12, 0x80b497, 0x60a17b, 0x3938c9, 0.0, 0, 0],
  ['deep_cold_ocean', '깊고 차가운 바다', 25, 0x8eb971, 0x71a74d, 0x3d57d6, 0.5, 0, 0], ['deep_lukewarm_ocean', '깊고 미지근한 바다', 24, 0x8eb971, 0x71a74d, 0x45adf2, 0.5, 0, 0],
  ['deep_warm_ocean', '깊고 따뜻한 바다', 23, 0x8eb971, 0x71a74d, 0x43d5ee, 0.5, 0, 0], ['frozen_river', '얼어붙은 강', 9, 0x80b497, 0x60a17b, 0x3938c9, 0.0, 0, 0],
  ['snowy_beach', '눈 덮인 해변', 8, 0x83b593, 0x64a278, 0x3d57d6, 0.05, 0, 0], ['stone_shore', '돌 해안', 8, 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 0, 0],
  ['sunflower_plains', '해바라기 평원', 1, 0x91bd59, 0x77ab2f, 0x3f76e4, 0.8, 0.15, 0], ['desert_hills', '사막 언덕', 6, 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0],
  ['desert_lakes', '사막 호수', 6, 0xbfb755, 0xaea42a, 0x3f76e4, 2.0, 0, 0], ['wooded_mountains', '나무가 우거진 산', 7, 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 3, 3],
  ['gravelly_mountains', '자갈이 많은 산', 7, 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 0.5, 3], ['modified_gravelly_mountains', '자갈이 많은 산+', 7, 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 0.5, 3],
  ['mountain_edge', '산 가장자리', 7, 0x8ab689, 0x6da36b, 0x3f76e4, 0.2, 1, 3], ['snowy_mountains', '눈 덮인 산', 5, 0x80b497, 0x60a17b, 0x3d57d6, 0.0, 0.1, 3],
  ['snowy_taiga_hills', '눈 덮인 타이가 언덕', 11, 0x80b497, 0x60a17b, 0x3d57d6, -0.5, 6, 3], ['snowy_taiga_mountains', '눈 덮인 타이가 산', 11, 0x80b497, 0x60a17b, 0x3d57d6, -0.5, 6, 3],
  ['taiga_hills', '타이가 언덕', 4, 0x86b783, 0x68a464, 0x3f76e4, 0.25, 8, 3], ['taiga_mountains', '타이가 산', 4, 0x86b783, 0x68a464, 0x3f76e4, 0.25, 8, 3],
  ['giant_tree_taiga', '거대 나무 타이가', 4, 0x86b87f, 0x68a55f, 0x3f76e4, 0.3, 10, 9], ['giant_tree_taiga_hills', '거대 나무 타이가 언덕', 4, 0x86b87f, 0x68a55f, 0x3f76e4, 0.3, 10, 9],
  ['giant_spruce_taiga', '거대 가문비나무 타이가', 4, 0x86b783, 0x68a464, 0x3f76e4, 0.25, 10, 10], ['giant_spruce_taiga_hills', '거대 가문비나무 타이가 언덕', 4, 0x86b783, 0x68a464, 0x3f76e4, 0.25, 10, 10],
  ['wooded_hills', '나무가 우거진 언덕', 2, 0x79c05a, 0x59ae30, 0x3f76e4, 0.7, 8, 1], ['birch_forest_hills', '자작나무 숲 언덕', 3, 0x88bb67, 0x6ba941, 0x3f76e4, 0.6, 8, 2],
  ['tall_birch_forest', '키 큰 자작나무 숲', 3, 0x88bb67, 0x6ba941, 0x3f76e4, 0.6, 10, 11], ['tall_birch_hills', '키 큰 자작나무 언덕', 3, 0x88bb67, 0x6ba941, 0x3f76e4, 0.6, 10, 11],
  ['dark_forest_hills', '어두운 숲 언덕', 21, 0x507a32, 0x59ae30, 0x3f76e4, 0.7, 12, 6], ['swamp_hills', '늪 언덕', 10, 0x6a7039, 0x6a7039, 0x617b64, 0.8, 2, 0],
  ['jungle_hills', '정글 언덕', 19, 0x59c93c, 0x30bb0b, 0x3f76e4, 0.95, 10, 4], ['modified_jungle', '변형된 정글', 19, 0x59c93c, 0x30bb0b, 0x3f76e4, 0.95, 10, 4],
  ['jungle_edge', '정글 가장자리', 19, 0x64c73f, 0x3eb80f, 0x3f76e4, 0.95, 2, 12], ['modified_jungle_edge', '변형된 정글 가장자리', 19, 0x64c73f, 0x3eb80f, 0x3f76e4, 0.95, 2, 12],
  ['bamboo_jungle_hills', '대나무 정글 언덕', 28, 0x59c93c, 0x30bb0b, 0x3f76e4, 0.95, 3, 4], ['savanna_plateau', '사바나 고원', 20, 0xbfb755, 0xaea42a, 0x3f76e4, 1.0, 0.8, 5],
  ['shattered_savanna', '산산조각 난 사바나', 20, 0xbfb755, 0xaea42a, 0x3f76e4, 1.1, 0.5, 5], ['shattered_savanna_plateau', '산산조각 난 사바나 고원', 20, 0xbfb755, 0xaea42a, 0x3f76e4, 1.0, 0.5, 5],
  ['badlands_plateau', '악지 고원', 22, 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 0, 0], ['wooded_badlands_plateau', '나무가 우거진 악지 고원', 22, 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 5, 0],
  ['eroded_badlands', '침식된 악지', 22, 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 0, 0], ['modified_badlands_plateau', '변형된 악지 고원', 22, 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 0, 0],
  ['modified_wooded_badlands_plateau', '변형된 나무가 우거진 악지 고원', 22, 0x90814d, 0x9e814d, 0x3f76e4, 2.0, 5, 0], ['mushroom_field_shore', '버섯 들판 해안', 26, 0x55c93f, 0x2bbb0f, 0x3f76e4, 0.9, 0, 7],
  ['dripstone_caves', '점적석 동굴', 1, 0x91bd59, 0x77ab2f, 0x3f76e4, 0.8, 0, 0], ['lush_caves', '무성한 동굴', 1, 0x91bd59, 0x77ab2f, 0x3f76e4, 0.5, 0, 0],
  ['small_end_islands', '작은 엔드 섬', 18, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0], ['end_midlands', '엔드 중지대', 18, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  ['end_highlands', '엔드 고지대', 18, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0], ['end_barrens', '엔드 불모지', 18, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  ['the_void', '공허', 18, 0x8eb971, 0x71a74d, 0x3f76e4, 0.5, 0, 0],
  // 1.18: the mountain biomes of the new terrain
  ['meadow', '목초지', 1, 0x83bb6d, 0x63a948, 0x0e4ecf, 0.5, 0.15, 1], ['grove', '작은 숲', 11, 0x80b497, 0x60a17b, 0x3d57d6, -0.2, 6, 3],
  ['snowy_slopes', '눈 덮인 비탈', 5, 0x80b497, 0x60a17b, 0x3d57d6, -0.3, 0, 0], ['frozen_peaks', '얼어붙은 봉우리', 7, 0x80b497, 0x60a17b, 0x3d57d6, -0.7, 0, 0],
  ['jagged_peaks', '뾰족한 봉우리', 7, 0x80b497, 0x60a17b, 0x3d57d6, -0.7, 0, 0], ['stony_peaks', '돌 봉우리', 7, 0x9abe4b, 0x82ac1e, 0x3f76e4, 1.0, 0, 0]]) BIOMES.push([name, g, f, w, t, n, ty, base, key]);
// 1.18 renamed these (the old keys stay, so saved worlds keep their biomes)
for (const [k, n] of [['snowy_tundra', '눈 덮인 평원'], ['mountains', '바람이 세찬 언덕'], ['wooded_mountains', '바람이 세찬 숲'], ['gravelly_mountains', '바람이 세찬 자갈 언덕'], ['shattered_savanna', '바람이 세찬 사바나'],
  ['giant_tree_taiga', '오래된 소나무 타이가'], ['giant_spruce_taiga', '오래된 가문비나무 타이가'], ['tall_birch_forest', '오래된 자작나무 숲'], ['jungle_edge', '듬성듬성한 정글'], ['wooded_badlands_plateau', '나무가 우거진 악지'], ['stone_shore', '돌 해안']]) { const i = BIOMES.findIndex(r => r[8] === k); if (i >= 0) BIOMES[i][0] = n; }
const BIOK = {}; BIOMES.forEach((r, i) => { BIOK[r[8]] = i; });
const BB = new Uint8Array(256); BIOMES.forEach((r, i) => { BB[i] = r[7]; }); // variant -> the base biome the older code knows
const isOceanBio = b => { b = BB[b]; return b === 0 || b === 12 || (b >= 23 && b <= 25); };

// ---------- shapes (pixel boxes) ----------
const DIRS = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; // facing 0 north,1 east,2 south,3 west
const DIR6 = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]]; // down, up, north, south, west, east
// rotate a pixel box about the block centre for horizontal facing f (boxes are authored facing north)
function rotBox(b, f) { const [x0, y0, z0, x1, y1, z1] = b; return f === 0 ? b : f === 1 ? [16 - z1, y0, x0, 16 - z0, y1, x1] : f === 2 ? [16 - x1, y0, 16 - z1, 16 - x0, y1, 16 - z0] : [z0, y0, 16 - x1, z1, y1, 16 - x0]; }
// blocks facing in six directions keep the DIR6 index in meta & 7: clamp the two impossible values so a bad save cannot break meshing
const DIR6_IDS = new Set([125, 126, 129, 130, 131]), fix6 = (id, m) => DIR6_IDS.has(id) && (m & 7) > 5 ? (m & ~7) | 5 : m;
// blocks that take another block's shape (trapped chests, damaged anvils, the extra slab / stair / wall sets)
const SHAPE_AS = { 1102: 44, 1116: 250, 1117: 250, 1118: 251, 1119: 251, 1120: 253 };
// Java's model elements for blocks whose shapes plain boxes can't draw: [from, to, rotation [axis, degrees, origin] | null,
// faces {e,w,u,d,s,n: [tile, u0, v0, u1, v1, uv rotation]}] (block/lectern.json, block/grindstone.json)
const LECTERN_TOP = ['x', -22.5, [8, 8, 8]], FN = { e: 0, w: 1, u: 2, d: 3, s: 4, n: 5 }, NV = [0, 0, 0], PV = [0, 0, 0];
const MODEL_ELS = {
  242: meta => [
    [[0, 0, 0], [16, 2, 16], null, { n: ['lectern_base', 0, 14, 16, 16], e: ['lectern_base', 0, 6, 16, 8], s: ['lectern_base', 0, 6, 16, 8], w: ['lectern_base', 0, 6, 16, 8], u: ['lectern_base', 0, 0, 16, 16, 180], d: ['oak_planks', 0, 0, 16, 16] }],
    [[4, 2, 4], [12, 15, 12], null, { n: ['lectern_front', 0, 0, 8, 13], e: ['lectern_sides', 2, 16, 15, 8, 90], s: ['lectern_front', 8, 3, 16, 16], w: ['lectern_sides', 2, 8, 15, 16, 90] }],
    [[0.0125, 12, 3], [15.9875, 16, 16], LECTERN_TOP, { n: ['lectern_sides', 0, 0, 16, 4], e: ['lectern_sides', 0, 4, 13, 8], s: ['lectern_sides', 0, 4, 16, 8], w: ['lectern_sides', 0, 4, 13, 8], u: ['lectern_top', 0, 1, 16, 14, 180], d: ['oak_planks', 0, 0, 16, 13] }],
    ...(meta & 4 ? [[[1, 16, 4], [15, 17, 15], LECTERN_TOP, { u: ['lectern_book', 0, 0, 16, 16], n: ['lectern_book', 0, 15, 16, 16], s: ['lectern_book', 0, 15, 16, 16], e: ['lectern_book', 0, 15, 16, 16], w: ['lectern_book', 0, 15, 16, 16] }]] : [])],
  241: () => [
    [[12, 0, 6], [14, 7, 10], null, { n: ['dark_oak_log', 2, 9, 4, 16], e: ['dark_oak_log', 10, 16, 6, 9], s: ['dark_oak_log', 12, 9, 14, 16], w: ['dark_oak_log', 6, 9, 10, 16], d: ['dark_oak_log', 12, 6, 14, 10] }],
    [[2, 0, 6], [4, 7, 10], null, { n: ['dark_oak_log', 12, 9, 14, 16], e: ['dark_oak_log', 10, 16, 6, 9], s: ['dark_oak_log', 2, 9, 4, 16], w: ['dark_oak_log', 6, 9, 10, 16], d: ['dark_oak_log', 2, 6, 4, 10] }],
    [[12, 7, 5], [14, 13, 11], null, { n: ['grindstone_pivot', 6, 0, 8, 6], e: ['grindstone_pivot', 0, 0, 6, 6], s: ['grindstone_pivot', 6, 0, 8, 6], u: ['grindstone_pivot', 8, 0, 10, 6], d: ['grindstone_pivot', 8, 0, 10, 6] }],
    [[2, 7, 5], [4, 13, 11], null, { n: ['grindstone_pivot', 6, 0, 8, 6], s: ['grindstone_pivot', 6, 0, 8, 6], w: ['grindstone_pivot', 0, 0, 6, 6], u: ['grindstone_pivot', 8, 0, 10, 6], d: ['grindstone_pivot', 8, 0, 10, 6] }],
    [[4, 4, 2], [12, 16, 14], null, { n: ['grindstone_round', 0, 0, 8, 12], e: ['grindstone_side', 0, 0, 12, 12], s: ['grindstone_round', 0, 0, 8, 12], w: ['grindstone_side', 0, 0, 12, 12], u: ['grindstone_round', 0, 0, 8, 12], d: ['grindstone_round', 0, 0, 8, 12] }]],
};
// room for a generated cactus block: nothing solid on its four sides (a 1.17-style 256-row column, x and z inside the chunk)
function cactusRoom(blocks, x, y, z) { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = blocks[(y << 8) | ((z + dz) << 4) | (x + dx)]; if (n && SOLID[n]) return false; } return true; }
function shapes(id, meta) {
  meta = fix6(id, meta); id = SHAPE_AS[id] || id;
  switch (id) {
    case 37: return [[1, 0, 1, 15, 16, 15]];
    case 44: return [[1, 0, 1, 15, 14, 15]];
    case 57: return [[0, 0, 0, 16, 15, 16]];
    case 51: return [[0, 0, 0, 16, ((meta & 7) + 1) * 2, 16]];
    case 95: return [[0, 3, 0, 16, 9, 16], [0, 0, 0, 3, 3, 3], [13, 0, 0, 16, 3, 3], [0, 0, 13, 3, 3, 16], [13, 0, 13, 16, 3, 16]];
    case 96: case 231: { const f = (meta & 3), open = meta & 4; return [doorBox(open ? (f + 1) & 3 : f)]; }
    case 1039: case 1040: return [[0, 8, 0, 16, 16, 16], [7, 0, 7, 9, 8, 9]]; // azalea: leafy top on a short stem
    case 1043: return [[0, 0, 0, 16, 1, 16]];
    case 1070: case 1084: return [[4, 0, 4, 12, 8, 12]];
    case 1086: return [[6.5, 0, 6.5, 9.5, 16, 9.5]];
    case 1081: return [[5, 0, 5, 11, 6, 11]];
    case 1083: { const f = meta & 3, lo = meta & 4 ? 1 : 0; return [rotBox([6, 1, 14, 10, 9, 16], f), rotBox([7.5, 4 - lo, 8, 8.5, 5 - lo, 14], f), rotBox([6.5, 3.5 - lo, 7, 9.5, 5.5 - lo, 8], f)]; }
    case 1079: return [[5, 5, 5, 11, 11, 11]];
    case 1078: return [[6, 0, 6, 10, 6, 10], [2, 0, 2, 6, 4, 6], [10, 0, 9, 14, 5, 13], [3, 0, 10, 7, 6, 14]].slice(0, (meta & 3) + 1);
    case 1064: return [[5, 0, 4, 9, 7, 8], [1, 0, 7, 5, 5, 11], [10, 0, 9, 14, 6, 13], [6, 0, 10, 10, 5, 14]].slice(0, (meta & 3) + 1); // up to four eggs
    case 1067: return [[0, 0, 0, 16, 16, 16]];
    case 1058: case 1059: return [];
    case 1054: case 1055: { // campfire: two logs each way, embers, and two crossed flame planes when lit
      const f = meta & 3, b = [[1, 0, 0, 5, 4, 16], [11, 0, 0, 15, 4, 16], [0, 3, 11, 16, 7, 15], [0, 3, 1, 16, 7, 5], [5, 0, 5, 11, 1, 11]].map(x => rotBox(x, f));
      if (meta & 4) b.push([2, 1, 8, 14, 15, 8], [8, 1, 2, 8, 15, 14]);
      return b;
    }
    case 1056: { // bell: the bell itself, then its support
      const a = meta & 3, f = (meta >> 2) & 3, b = [[5, 6, 5, 11, 13, 11], [4, 4, 4, 12, 6, 12]];
      if (a === 0) b.push(rotBox([0, 0, 6, 2, 16, 10], f), rotBox([14, 0, 6, 16, 16, 10], f), rotBox([2, 13, 7, 14, 15, 9], f));
      else if (a === 1) b.push([7, 13, 7, 9, 16, 9]);
      else b.push(rotBox([7, 13, 0, 9, 15, 9], f));
      return b;
    }
    case 1053: return [[2, 0.1, 2, 14, 3, 14], [3, 3, 3, 13, 13, 13], [0, 0, 0, 16, 16, 16]]; // obsidian base, core, glass shell
    case 1052: { const b = [[1, 0, 1, 15, 2, 15], [7, 2, 7, 9, 14, 9]]; [[10, 2, 6], [3, 2, 1], [3, 2, 11]].forEach(([x, y, z], i) => { if (meta & (1 << i)) b.push([x, y, z, x + 4, y + 7, z + 4]); }); return b; } // base, rod, bottles
    case 1051: return [[0, 0, 0, 16, 8, 16], [2, 8, 3, 5, 16, 3], [11, 8, 13, 14, 16, 13], [3, 8, 11, 3, 16, 14], [13, 8, 2, 13, 16, 5]]; // body and four tendrils
    case 1045: return [[1, 15, 1, 15, 16, 15]];
    case 1046: { // big dripleaf: the leaf droops toward its facing as it tilts; stem underneath
      const f = meta & 3, t = (meta >> 2) & 3, stem = [7, 0, 7, 9, t === 3 ? 13 : 14, 9];
      if (t <= 1) return [[0, 14, 0, 16, 15, 16], stem];
      if (t === 2) return [rotBox([0, 12, 0, 16, 13, 8], f), rotBox([0, 13, 8, 16, 14, 16], f), stem];
      return [rotBox([0, 3, 0, 16, 13, 1], f), rotBox([0, 13, 1, 16, 14, 6], f), stem];
    }
    case 1027: { // cauldron: walls, floor, legs, then the contents
      const b = [[0, 3, 0, 2, 16, 16], [14, 3, 0, 16, 16, 16], [2, 3, 0, 14, 16, 2], [2, 3, 14, 14, 16, 16], [2, 3, 2, 14, 4, 14], [0, 0, 0, 4, 3, 4], [12, 0, 0, 16, 3, 4], [0, 0, 12, 4, 3, 16], [12, 0, 12, 16, 3, 16]];
      const lv = meta & 3; if (lv) b.push([2, 4, 2, 14, ((meta >> 2) & 3) === 1 ? 15 : 6 + lv * 3, 14]);
      return b;
    }
    case 198: { const cd = candleOf(198, meta); return cd ? candleBoxes(cd) : [[0, 0, 0, 16, 1, 16]]; }
    case 215: { const a = meta & 7; return a < 2 ? [[6, 0, 6, 10, 1, 10], [7, 1, 7, 9, 16, 9]] : a < 4 ? [[6, 6, 0, 10, 10, 1], [7, 7, 1, 9, 9, 16]] : [[0, 6, 6, 1, 10, 10], [1, 7, 7, 16, 9, 9]]; }
    case 216: return [[3, 0, 3, 13, 16, 13]];
    case 221: return [[0, 0, 0, 16, 0.5, 16]];
    case 222: return [[[0, 0, 0, 16, 1, 16], [0, 15, 0, 16, 16, 16], [0, 0, 0, 16, 16, 1], [0, 0, 15, 16, 16, 16], [0, 0, 0, 1, 16, 16], [15, 0, 0, 16, 16, 16]][meta % 6]];
    case 224: return [[0, 10, 0, 16, 16, 16], [4, 4, 4, 12, 10, 12], [6, 0, 6, 10, 4, 10]];
    case 225: { const f = meta & 3; return [[0, 0, 0, 16, 2, 16], rotBox([4, 2, 11, 6, 7, 13], f), rotBox([10, 2, 11, 12, 7, 13], f), rotBox([7, 2, 2, 9, 6, 4], f)]; }
    case 228: return [[0, 0, 0, 16, 6, 16]];
    case 232: { const f = meta & 3; if (meta & 4) return [rotBox([0, 0, 13, 16, 16, 16], f)]; return [meta & 8 ? [0, 13, 0, 16, 16, 16] : [0, 0, 0, 16, 3, 16]]; }
    case 233: { const lv = Math.min(8, meta & 15), b = [[0, 0, 0, 16, 2, 16], [0, 2, 0, 2, 16, 16], [14, 2, 0, 16, 16, 16], [2, 2, 0, 14, 16, 2], [2, 2, 14, 14, 16, 16]]; if (lv) b.push([2, 2, 2, 14, 2 + Math.ceil(lv * 13 / 8), 14]); return b; }
    case 240: return [[0, 0, 0, 16, 9, 16], rotBox([1, 9, 8, 15, 16, 8], meta & 3)]; // the base and its saw blade (block/stonecutter.json)
    case 241: return [[4, 4, 2, 12, 16, 14], [2, 0, 6, 4, 13, 10], [12, 0, 6, 14, 13, 10]];
    case 242: return meta & 4 ? [[0, 0, 0, 16, 2, 16], [4, 2, 4, 12, 13, 12], [0, 13, 0, 16, 16, 16], [2, 16, 3, 14, 17, 13]] : [[0, 0, 0, 16, 2, 16], [4, 2, 4, 12, 13, 12], [0, 13, 0, 16, 16, 16]]; // meta 4: a book lies open on it
    case 246: { // chain | lightning rod (facing = DIR6 index of the tip) | plain candle
      const v = (meta >> 3) & 15;
      if (v === 2) return candleBoxes(candleOf(246, meta));
      if (v !== 1) return [[6.5, 0, 6.5, 9.5, 16, 9.5]];
      return [[[6, 0, 6, 10, 4, 10], [7, 4, 7, 9, 16, 9]], [[6, 12, 6, 10, 16, 10], [7, 0, 7, 9, 12, 9]], [[6, 6, 0, 10, 10, 4], [7, 7, 4, 9, 9, 16]],
        [[6, 6, 12, 10, 10, 16], [7, 7, 0, 9, 9, 12]], [[0, 6, 6, 4, 10, 10], [4, 7, 7, 16, 9, 9]], [[12, 6, 6, 16, 10, 10], [0, 7, 7, 12, 9, 9]]][Math.min(5, meta & 7)];
    }
    case 253: { // walls: post + arms toward N,E,S,W
      const b = [[4, 0, 4, 12, 16, 12]];
      if (meta & 1) b.push([5, 0, 0, 11, 14, 4]); if (meta & 2) b.push([12, 0, 5, 16, 14, 11]); if (meta & 4) b.push([5, 0, 12, 11, 14, 16]); if (meta & 8) b.push([0, 0, 5, 4, 14, 11]);
      return b;
    }
    case 1088: { // fence gates: posts at both ends, closed bars between them or open bars swung inward
      const ax = meta & 1, open = meta & 4, R = b => ax ? [b[2], b[1], b[0], b[5], b[4], b[3]] : b;
      const out = [R([0, 5, 7, 2, 16, 9]), R([14, 5, 7, 16, 16, 9])];
      if (!open) out.push(R([2, 6, 7, 14, 9, 9]), R([2, 12, 7, 14, 15, 9]), R([6, 9, 7, 10, 12, 9]));
      else { const s = (meta & 2) ? -1 : 1, z0 = s > 0 ? 9 : 1, z1 = s > 0 ? 15 : 7; out.push(R([0, 6, z0, 2, 9, z1]), R([0, 12, z0, 2, 15, z1]), R([14, 6, z0, 16, 9, z1]), R([14, 12, z0, 16, 15, z1])); }
      return out;
    }
    case 1093: return [[1 + (meta & 7) * 2, 0, 1, 15, 8, 15]];
    case 1098: { const f = meta & 3, d = DIRS[f];
      if (meta & 16) return [d[2] ? [0, 4, d[2] > 0 ? 0 : 14, 16, 12, d[2] > 0 ? 2 : 16] : [d[0] > 0 ? 0 : 14, 4, 0, d[0] > 0 ? 2 : 16, 12, 16]]; // on a wall, against the block behind
      return [[4, 0, 4, 12, 16, 12]]; } // standing (16 rotations in meta & 15): only the selection box, the sign itself is a mesh
    case 1094: return [[1, 0, 1, 15, 14, 15]];
    case 1095: case 1099: return [[0, 0, 0, 16, 16, 16]];
    case 1100: return [[1, 0, 1, 15, 8, 15], [7, 8, 7, 9, 14, 9], [7.5, 14, 7.5, 8.5, meta & 32 ? 16 : 15, 8.5]];
    case 1097: return [[0, 14, 0, 16, 16, 16], [0, 0, 0, 2, 14, 2], [14, 0, 0, 16, 14, 2], [0, 0, 14, 2, 14, 16], [14, 0, 14, 16, 14, 16]];
    case 97: return [ladderBox(meta & 3)];
    case 99: case 244: return meta & 1 ? [[5, 1, 5, 11, 8, 11], [6, 8, 6, 10, 10, 10], [7, 10, 7, 9, 16, 9]] : [[5, 0, 5, 11, 7, 11], [6, 7, 6, 10, 9, 10]];
    case 109: case 110: case 111: case 250: case 1031: case 1032: case 1033: case 1034: return (meta & 1) ? [[0, 8, 0, 16, 16, 16]] : [[0, 0, 0, 16, 8, 16]];
    case 113: case 114: case 115: case 251: case 1035: case 1036: case 1037: case 1038: { // stairs: meta = facing | top<<2
      const f = meta & 3, top = meta & 4, ylo = top ? 0 : 8, yhi = top ? 8 : 16;
      const back = f === 0 ? [0, ylo, 0, 16, yhi, 8] : f === 1 ? [8, ylo, 0, 16, yhi, 16] : f === 2 ? [0, ylo, 8, 16, yhi, 16] : [0, ylo, 0, 8, yhi, 16];
      return [top ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16], back];
    }
    case 119: return [[0, 0, 0, 16, 12, 16]];
    case 116: case 165: case 252: { // fences: meta bits N,E,S,W connections
      const b = [[6, 0, 6, 10, 16, 10]];
      for (const y0 of [6, 12]) {
        if (meta & 1) b.push([7, y0, 0, 9, y0 + 3, 6]); if (meta & 2) b.push([10, y0, 7, 16, y0 + 3, 9]);
        if (meta & 4) b.push([7, y0, 10, 9, y0 + 3, 16]); if (meta & 8) b.push([0, y0, 7, 6, y0 + 3, 9]);
      }
      return b;
    }
    case 117: case 173: case 254: { // glass pane / iron bars
      const b = [[7, 0, 7, 9, 16, 9]];
      if (meta & 1) b.push([7, 0, 0, 9, 16, 7]); if (meta & 2) b.push([9, 0, 7, 16, 16, 9]);
      if (meta & 4) b.push([7, 0, 9, 9, 16, 16]); if (meta & 8) b.push([0, 0, 7, 7, 16, 9]);
      return b;
    }
    case 125: { // lever: meta = attached side (DIR6 index) | on<<3
      const a = meta & 7, on = meta & 8;
      const base = [[4, 0, 5, 12, 3, 11], [4, 13, 5, 12, 16, 11], [4, 5, 0, 12, 11, 3], [4, 5, 13, 12, 11, 16], [0, 5, 4, 3, 11, 12], [13, 5, 4, 16, 11, 12]][a];
      const h = on ? [[9, 3, 7, 11, 10, 9], [9, 6, 7, 11, 13, 9], [7, 2, 3, 9, 8, 5], [7, 2, 11, 9, 8, 13], [3, 2, 7, 5, 8, 9], [11, 2, 7, 13, 8, 9]][a]
        : [[5, 3, 7, 7, 10, 9], [5, 6, 7, 7, 13, 9], [7, 8, 3, 9, 14, 5], [7, 8, 11, 9, 14, 13], [3, 8, 7, 5, 14, 9], [11, 8, 7, 13, 14, 9]][a];
      return [base, h];
    }
    case 126: { const a = meta & 7, t = meta & 8 ? 1 : 2; return [[[5, 0, 6, 11, t, 10], [5, 16 - t, 6, 11, 16, 10], [5, 6, 0, 11, 10, t], [5, 6, 16 - t, 11, 10, 16], [0, 6, 5, t, 10, 11], [16 - t, 6, 5, 16, 10, 11]][a]]; }
    case 127: return [[1, 0, 1, 15, meta & 1 ? 1 : 2, 15]];
    case 128: { // repeater: facing | delay<<2 | powered<<4; torches drawn as extra boxes
      const f = meta & 3, d = (meta >> 2) & 3;
      return [[0, 0, 0, 16, 2, 16], rotBox([7, 2, 2, 9, 7, 4], f), rotBox([7, 2, 6 + d * 2, 9, 7, 8 + d * 2], f)];
    }
    case 129: case 130: { // piston base: facing (DIR6) | extended<<3
      if (!(meta & 8)) return [[0, 0, 0, 16, 16, 16]];
      return [[[0, 4, 0, 16, 16, 16], [0, 0, 0, 16, 12, 16], [0, 0, 4, 16, 16, 16], [0, 0, 0, 16, 16, 12], [4, 0, 0, 16, 16, 16], [0, 0, 0, 12, 16, 16]][meta & 7]];
    }
    case 131: { const f = meta & 7; return [[[0, 0, 0, 16, 4, 16], [0, 12, 0, 16, 16, 16], [0, 0, 0, 16, 16, 4], [0, 0, 12, 16, 16, 16], [0, 0, 0, 4, 16, 16], [12, 0, 0, 16, 16, 16]][f],
      [[6, 4, 6, 10, 20, 10], [6, -4, 6, 10, 12, 10], [6, 6, 4, 10, 10, 20], [6, 6, -4, 10, 10, 12], [4, 6, 6, 20, 10, 10], [-4, 6, 6, 12, 10, 10]][f]]; } // the arm reaches 4px into the base
    case 132: { const f = meta & 3; return [rotBox([2, 0, 2, 14, 4, 14], f), rotBox([4, 4, 3, 12, 5, 13], f), rotBox([6, 5, 4, 10, 10, 12], f), rotBox([3, 10, 0, 13, 16, 16], f)]; }
    case 134: return [[0, 0, 0, 16, 15, 16]];
    case 156: return [(meta & 1) ? [6, 0, 0, 10, 16, 16] : [0, 0, 6, 16, 16, 10]];
    case 167: return meta & 4 ? [[0, 0, 0, 16, 13, 16], [4, 13, 4, 12, 16, 12]] : [[0, 0, 0, 16, 13, 16]];
    case 168: return meta & 1 ? [[0, 0, 0, 16, 16, 16]] : [[0, 0, 0, 16, 12, 16]]; // meta 1: end gateway
    case 170: return [[6, 15, 6, 10, 16, 10], [4, 14, 4, 12, 15, 12], [3, 13, 3, 13, 14, 13], [2, 11, 2, 14, 13, 14], [1, 8, 1, 15, 11, 15], [2, 3, 2, 14, 8, 14], [3, 1, 3, 13, 3, 13], [5, 0, 5, 11, 1, 11]];
    case 118: return [[[0, 0, 0, 16, 1, 16], [0, 15, 0, 16, 16, 16], [0, 0, 0, 16, 16, 1], [0, 0, 15, 16, 16, 16], [0, 0, 0, 1, 16, 16], [15, 0, 0, 16, 16, 16]][meta % 6]]; // glow lichen: attached face
  }
  return null;
}
function doorBox(f) { return f === 0 ? [0, 0, 0, 16, 16, 3] : f === 1 ? [13, 0, 0, 16, 16, 16] : f === 2 ? [0, 0, 13, 16, 16, 16] : [0, 0, 0, 3, 16, 16]; }
function ladderBox(f) { return f === 0 ? [0, 0, 0, 16, 16, 1] : f === 1 ? [15, 0, 0, 16, 16, 16] : f === 2 ? [0, 0, 15, 16, 16, 16] : [0, 0, 0, 1, 16, 16]; }
// collision boxes (null => full cube when SOLID)
function collide(id, meta) {
  id = SHAPE_AS[id] || id;
  if (id === 51) { const l = meta & 7; return l === 0 ? [] : [[0, 0, 0, 16, l * 2, 16]]; }
  if (id === 1046) { const t = (meta >> 2) & 3; return t === 3 ? [] : t === 2 ? [[0, 11, 0, 16, 13, 16]] : [[0, 11, 0, 16, 15, 16]]; } // a fully tilted dripleaf drops you
  if (id === 1039 || id === 1040) return [[0, 0, 0, 16, 16, 16]];
  if (id === 1051) return [[0, 0, 0, 16, 8, 16]];
  if (id === 1088) return meta & 4 ? [] : meta & 1 ? [[6, 0, 0, 10, 24, 16]] : [[0, 0, 6, 16, 24, 10]]; // closed gates are fence height
  if (id === 95) return [[0, 0, 0, 16, 9, 16]];
  if (id === 37) return [[1, 0, 1, 15, 15, 15]]; // cactus: a sixteenth in on every side, so what touches it gets pricked
  if (id === 138) return [[0, 0, 0, 16, 14, 16]]; // soul sand slows by sinking you slightly
  if (id === 128) return [[0, 0, 0, 16, 2, 16]];
  if (id === 221) return [[0, 0, 0, 16, 1.5, 16]];
  if (id === 116 || id === 165 || id === 252 || id === 253) { // fences and walls are 1.5 blocks tall for collision
    const b = [[6, 0, 6, 10, 24, 10]];
    if (meta & 1) b.push([6, 0, 0, 10, 24, 6]); if (meta & 2) b.push([10, 0, 6, 16, 24, 10]);
    if (meta & 4) b.push([6, 0, 10, 10, 24, 16]); if (meta & 8) b.push([0, 0, 6, 6, 24, 10]);
    return b;
  }
  return shapes(id, meta);
}

// ---------- RNG & noise ----------
function hash32(a, b, c, d) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1) ^ Math.imul(d | 0, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0;
}
function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = n => Math.floor(f() * n); return f; }
function makeNoise(seed) {
  const r = rng(seed), perm = new Uint8Array(512), p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = r.int(i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const G3 = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  function n2(xin, yin) {
    const s = (xin + yin) * F2, i = Math.floor(xin + s), j = Math.floor(yin + s), t = (i + j) * G2;
    const x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0, tt, g;
    tt = 0.5 - x0 * x0 - y0 * y0; if (tt > 0) { g = (perm[ii + perm[jj]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x0 + G3[g + 1] * y0); }
    tt = 0.5 - x1 * x1 - y1 * y1; if (tt > 0) { g = (perm[ii + i1 + perm[jj + j1]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x1 + G3[g + 1] * y1); }
    tt = 0.5 - x2 * x2 - y2 * y2; if (tt > 0) { g = (perm[ii + 1 + perm[jj + 1]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x2 + G3[g + 1] * y2); }
    return 70 * n;
  }
  function n3(x, y, z) {
    const F3 = 1 / 3, G = 1 / 6;
    const s = (x + y + z) * F3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) * G;
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
    else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const x1 = x0 - i1 + G, y1 = y0 - j1 + G, z1 = z0 - k1 + G, x2 = x0 - i2 + 2 * G, y2 = y0 - j2 + 2 * G, z2 = z0 - k2 + 2 * G, x3 = x0 - 1 + 0.5, y3 = y0 - 1 + 0.5, z3 = z0 - 1 + 0.5;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = 0, tt, g;
    tt = 0.6 - x0 * x0 - y0 * y0 - z0 * z0; if (tt > 0) { g = (perm[ii + perm[jj + perm[kk]]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x0 + G3[g + 1] * y0 + G3[g + 2] * z0); }
    tt = 0.6 - x1 * x1 - y1 * y1 - z1 * z1; if (tt > 0) { g = (perm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x1 + G3[g + 1] * y1 + G3[g + 2] * z1); }
    tt = 0.6 - x2 * x2 - y2 * y2 - z2 * z2; if (tt > 0) { g = (perm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x2 + G3[g + 1] * y2 + G3[g + 2] * z2); }
    tt = 0.6 - x3 * x3 - y3 * y3 - z3 * z3; if (tt > 0) { g = (perm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] % 12) * 3; tt *= tt; n += tt * tt * (G3[g] * x3 + G3[g + 1] * y3 + G3[g + 2] * z3); }
    return 32 * n;
  }
  function fbm(x, z, oct) { let t = 0, a = 1, f = 1, s = 0; for (let o = 0; o < oct; o++) { t += n2(x * f + o * 17.3, z * f - o * 9.1) * a; s += a; a *= 0.5; f *= 2; } return t / s; }
  return { n2, n3, fbm };
}

// ---------- cave biomes (1.17): regions of the underground ----------
const CAVE_N = new Map();
const caveNoise = (seed, k) => { const key = seed * 4 + k; let n = CAVE_N.get(key); if (!n) { n = makeNoise(seed + 311 + k); CAVE_N.set(key, n); } return n; };
const isDripstoneCaves = (seed, x, z) => caveNoise(seed, 0).n2(x / 420, z / 420) > 0.5;
const isLushCaves = (seed, x, z) => caveNoise(seed, 1).n2(x / 380, z / 380) > 0.55;
// the cave biome at a spot well below the surface, or -1 (lush caves only with the experimental option, as in 1.17)
function caveBiomeAt(seed, x, y, z, surface, exp) { if (y > Math.min(56, surface - 10)) return -1; if ((exp || GENV >= 3) && isLushCaves(seed, x, z)) return BIOK.lush_caves; /* (1.18: lush caves are part of every world) */ return isDripstoneCaves(seed, x, z) ? BIOK.dripstone_caves : -1; }
// ---------- the 1.17 biome layout: Java's layer stack (net.minecraft.world.level.newbiome.layer), with the same rules
// and the same random numbers, so a seed gets the original's climates, biomes, hills, rare biomes, rivers and shores:
// continents at 1:4096 are zoomed and given islands, then a climate (warm / temperate / cold / icy, never warm beside
// cold), then a biome from that climate's list, edges (no desert beside snow, swamp beside jungle...), hills and
// mutated variants in the middle of a biome, shores, rivers, and ocean temperatures, ending at one value per 4x4 blocks.
// Numbers are Java's 64-bit longs (BigInt here); biome ids are Java's numeric ids ----------
const JBN = [];
'ocean plains desert mountains forest taiga swamp river - - frozen_ocean frozen_river snowy_tundra snowy_mountains mushroom_fields mushroom_field_shore beach desert_hills wooded_hills taiga_hills mountain_edge jungle jungle_hills jungle_edge deep_ocean stone_shore snowy_beach birch_forest birch_forest_hills dark_forest snowy_taiga snowy_taiga_hills giant_tree_taiga giant_tree_taiga_hills wooded_mountains savanna savanna_plateau badlands wooded_badlands_plateau badlands_plateau - - - - warm_ocean lukewarm_ocean cold_ocean deep_warm_ocean deep_lukewarm_ocean deep_cold_ocean deep_frozen_ocean'.split(' ').forEach((k, i) => { if (k !== '-') JBN[i] = k; });
for (const [i, k] of [[129, 'sunflower_plains'], [130, 'desert_lakes'], [131, 'gravelly_mountains'], [132, 'flower_forest'], [133, 'taiga_mountains'], [134, 'swamp_hills'], [140, 'ice_spikes'], [149, 'modified_jungle'], [151, 'modified_jungle_edge'], [155, 'tall_birch_forest'], [156, 'tall_birch_hills'], [157, 'dark_forest_hills'], [158, 'snowy_taiga_mountains'], [160, 'giant_spruce_taiga'], [161, 'giant_spruce_taiga_hills'], [162, 'modified_gravelly_mountains'], [163, 'shattered_savanna'], [164, 'shattered_savanna_plateau'], [165, 'eroded_badlands'], [166, 'modified_wooded_badlands_plateau'], [167, 'modified_badlands_plateau'], [168, 'bamboo_jungle'], [169, 'bamboo_jungle_hills']]) JBN[i] = k;
const JMUT = { 1: 129, 2: 130, 3: 131, 4: 132, 5: 133, 6: 134, 12: 140, 21: 149, 23: 151, 27: 155, 28: 156, 29: 157, 30: 158, 32: 160, 33: 161, 34: 162, 35: 163, 36: 164, 37: 165, 38: 166, 39: 167 };
// Biome.BiomeCategory, for Layers.isSame (0: none, as the stone shore)
const JCAT = new Uint8Array(256);
for (const [c, ids] of [[1, [0, 10, 24, 44, 45, 46, 47, 48, 49, 50]], [2, [1, 129]], [3, [2, 17, 130]], [4, [3, 20, 34, 131, 162]], [5, [4, 18, 27, 28, 29, 132, 155, 156, 157]], [6, [5, 19, 30, 31, 32, 33, 133, 158, 160, 161]],
  [7, [6, 134]], [8, [7, 11]], [9, [12, 13, 140]], [10, [14, 15]], [11, [16, 26]], [12, [21, 22, 23, 149, 151, 168, 169]], [13, [35, 36, 163, 164]], [14, [37, 38, 39, 165, 166, 167]]]) for (const i of ids) JCAT[i] = c;
const JSNOW = new Set([10, 11, 12, 13, 26, 30, 31, 140, 158]); // precipitation: snow
// [depth, scale] of each biome: how high the ground lies and how much it varies (Biome.depth / Biome.scale)
const JDS = {};
for (const [ids, d, s] of [[[0, 10, 44, 45, 46], -1, 0.1], [[24, 47, 48, 49, 50], -1.8, 0.1], [[1, 2, 12, 35, 129], 0.125, 0.05], [[3, 34, 131, 162], 1, 0.5], [[4, 21, 23, 27, 29, 37, 165, 168], 0.1, 0.2],
  [[5, 30, 32, 160, 161], 0.2, 0.2], [[6], -0.2, 0.1], [[7, 11], -0.5, 0], [[13, 17, 18, 19, 22, 28, 31, 33, 166, 167, 169], 0.45, 0.3], [[14], 0.2, 0.3], [[15, 16, 26], 0, 0.025], [[20], 0.8, 0.3],
  [[25], 0.1, 0.8], [[36, 38, 39], 1.5, 0.025], [[130], 0.225, 0.25], [[132, 149, 151, 155, 157], 0.2, 0.4], [[133, 158], 0.3, 0.4], [[134], -0.1, 0.3], [[140], 0.425, 0.45], [[156], 0.55, 0.5],
  [[163], 0.3625, 1.225], [[164], 1.05, 1.2125]]) for (const i of ids) JDS[i] = [d, s];
const jShallow = b => b === 0 || b === 10 || b === 44 || b === 45 || b === 46, jOcean = b => JCAT[b] === 1, jSame = (a, b) => a === b || (JCAT[a] !== 0 && JCAT[a] === JCAT[b]);
const jMesa = b => b === 37 || b === 38 || b === 39 || b === 165 || b === 166 || b === 167;
const LCG_A = 6364136223846793005n, LCG_C = 1442695040888963407n;
const lnext = (a, b) => BigInt.asIntN(64, a * (a * LCG_A + LCG_C) + b); // LinearCongruentialGenerator.next
function jMix(seed, salt) { let l = lnext(salt, salt); l = lnext(l, salt); l = lnext(l, salt); let m = lnext(seed, l); m = lnext(m, l); m = lnext(m, l); return m; }
// LazyAreaContext: one per layer, reseeded at every cell
function JCtx(seed, salt) { this.s = jMix(seed, BigInt(salt)); this.r = 0n; }
JCtx.prototype.init = function (x, z) { const X = BigInt(x), Z = BigInt(z); let l = lnext(this.s, X); l = lnext(l, Z); l = lnext(l, X); this.r = lnext(l, Z); };
JCtx.prototype.next = function (b) { const B = BigInt(b); let i = (this.r >> 24n) % B; if (i < 0n) i += B; this.r = lnext(this.r, this.s); return Number(i); };
JCtx.prototype.pick2 = function (a, b) { return this.next(2) === 0 ? a : b; };
JCtx.prototype.pick4 = function (a, b, c, d) { const i = this.next(4); return i === 0 ? a : i === 1 ? b : i === 2 ? c : d; };
// java.util.Random and ImprovedNoise, for the ocean temperature layer
function JRandom(seed) { this.s = (BigInt(seed) ^ 0x5DEECE66Dn) & ((1n << 48n) - 1n); }
JRandom.prototype.bits = function (n) { this.s = (this.s * 0x5DEECE66Dn + 0xBn) & ((1n << 48n) - 1n); return Number(BigInt.asIntN(32, this.s >> BigInt(48 - n))); };
JRandom.prototype.nextDouble = function () { return (this.bits(26) * 134217728 + this.bits(27)) / 9007199254740992; };
JRandom.prototype.nextInt = function (bound) { let r = this.bits(31); const m = bound - 1; if ((bound & m) === 0) return Number((BigInt(bound) * BigInt(r)) >> 31n); for (let u = r; u - (r = u % bound) + m > 2147483647 || u - r + m < 0; u = this.bits(31)); return r; };
const JGRAD = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [0, -1, 1], [-1, 1, 0], [0, -1, -1]];
function JNoise(rand) {
  this.xo = rand.nextDouble() * 256; this.yo = rand.nextDouble() * 256; this.zo = rand.nextDouble() * 256; const p = this.p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 0; i < 256; i++) { const j = rand.nextInt(256 - i), b = p[i]; p[i] = p[i + j]; p[i + j] = b; }
}
JNoise.prototype.noise = function (x, y, z) {
  const P = i => this.p[i & 255], gd = (h, a, b, c) => { const g = JGRAD[h & 15]; return g[0] * a + g[1] * b + g[2] * c; }, sm = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (t, a, b) => a + t * (b - a);
  const d = x + this.xo, e = y + this.yo, f = z + this.zo, i = Math.floor(d), j = Math.floor(e), k = Math.floor(f), g = d - i, h = e - j, l = f - k;
  const a0 = P(i), a1 = P(i + 1), n = P(a0 + j), o = P(a0 + j + 1), q = P(a1 + j), r = P(a1 + j + 1);
  const s = gd(P(n + k), g, h, l), t = gd(P(q + k), g - 1, h, l), u = gd(P(o + k), g, h - 1, l), v = gd(P(r + k), g - 1, h - 1, l);
  const w = gd(P(n + k + 1), g, h, l - 1), X = gd(P(q + k + 1), g - 1, h, l - 1), Y = gd(P(o + k + 1), g, h - 1, l - 1), Z = gd(P(r + k + 1), g - 1, h - 1, l - 1);
  const aa = sm(g), ab = sm(h), ac = sm(l);
  return lerp(ac, lerp(ab, lerp(aa, s, t), lerp(aa, u, v)), lerp(ab, lerp(aa, w, X), lerp(aa, Y, Z)));
};
// layer kinds: each makes the values of an area (x, z, w, h) from its parent's
function jl0(seed, salt, f) { const c = new JCtx(seed, salt); return { gen(x, z, w, h) { const o = new Int32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { c.init(x + i, z + j); o[j * w + i] = f(c, x + i, z + j); } return o; } }; }
function jl1(seed, salt, P, f) { const c = new JCtx(seed, salt); return { gen(x, z, w, h) { const p = P.gen(x, z, w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { c.init(x + i, z + j); p[j * w + i] = f(c, p[j * w + i]); } return p; } }; }
function jlCross(seed, salt, P, f) { // CastleTransformer: north, east, south, west, centre
  const c = new JCtx(seed, salt); return { gen(x, z, w, h) { const pw = w + 2, p = P.gen(x - 1, z - 1, pw, h + 2), o = new Int32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j + 1) * pw + i + 1; c.init(x + i, z + j); o[j * w + i] = f(c, p[k - pw], p[k + 1], p[k + pw], p[k - 1], p[k]); } return o; } };
}
function jlDiag(seed, salt, P, f) { // BishopTransformer: south-west, south-east, north-east, north-west, centre
  const c = new JCtx(seed, salt); return { gen(x, z, w, h) { const pw = w + 2, p = P.gen(x - 1, z - 1, pw, h + 2), o = new Int32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j + 1) * pw + i + 1; c.init(x + i, z + j); o[j * w + i] = f(c, p[k + pw - 1], p[k + pw + 1], p[k - pw + 1], p[k - pw - 1], p[k]); } return o; } };
}
function jlZoom(seed, salt, P, fuzzy) {
  const c = new JCtx(seed, salt);
  const mode = (a, b, cc, d) => {
    if (b === cc && cc === d) return b; if (a === b && a === cc) return a; if (a === b && a === d) return a; if (a === cc && a === d) return a;
    if (a === b && cc !== d) return a; if (a === cc && b !== d) return a; if (a === d && b !== cc) return a;
    if (b === cc && a !== d) return b; if (b === d && a !== cc) return b; if (cc === d && a !== b) return cc; return c.pick4(a, b, cc, d);
  };
  return { gen(x, z, w, h) {
    const px = x >> 1, pz = z >> 1, pw = ((x + w) >> 1) - px + 2, p = P.gen(px, pz, pw, ((z + h) >> 1) - pz + 2), o = new Int32Array(w * h), g = (X, Z) => p[(Z - pz) * pw + X - px];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x + i, Z = z + j, a = g(X >> 1, Z >> 1); c.init(X >> 1 << 1, Z >> 1 << 1); const dx = X & 1, dz = Z & 1;
      if (!dx && !dz) { o[j * w + i] = a; continue; }
      const b = g(X >> 1, (Z + 1) >> 1), cc = c.pick2(a, b); if (!dx) { o[j * w + i] = cc; continue; }
      const d = g((X + 1) >> 1, Z >> 1), e = c.pick2(a, d); if (!dz) { o[j * w + i] = e; continue; }
      const f = g((X + 1) >> 1, (Z + 1) >> 1); o[j * w + i] = fuzzy ? c.pick4(a, d, b, f) : mode(a, d, b, f);
    }
    return o; } };
}
const jZooms = (seed, salt, P, n) => { for (let i = 0; i < n; i++) P = jlZoom(seed, salt + i, P, false); return P; };
const JWARM = [2, 2, 2, 35, 35, 1], JMED = [4, 29, 3, 1, 27, 6], JCOLD = [4, 3, 5, 1], JICE = [12, 12, 12, 30];
function addIsland(c, sw, se, ne, nw, m) {
  if (!jShallow(m) || (jShallow(nw) && jShallow(ne) && jShallow(sw) && jShallow(se))) {
    if (!jShallow(m) && (jShallow(nw) || jShallow(sw) || jShallow(ne) || jShallow(se)) && c.next(5) === 0) {
      if (jShallow(nw)) return m === 4 ? 4 : nw; if (jShallow(sw)) return m === 4 ? 4 : sw; if (jShallow(ne)) return m === 4 ? 4 : ne; if (jShallow(se)) return m === 4 ? 4 : se;
    }
    return m;
  }
  let n = 1, o = 1;
  if (!jShallow(nw) && c.next(n++) === 0) o = nw; if (!jShallow(ne) && c.next(n++) === 0) o = ne; if (!jShallow(sw) && c.next(n++) === 0) o = sw; if (!jShallow(se) && c.next(n++) === 0) o = se;
  if (c.next(3) === 0) return o; return o === 4 ? 4 : m;
}
function makeLayers(worldSeed) {
  const S = BigInt(worldSeed), ins = (salt, P) => jlDiag(S, salt, P, addIsland);
  let L = jl0(S, 1, (c, x, z) => x === 0 && z === 0 ? 1 : c.next(10) === 0 ? 1 : 0);
  L = jlZoom(S, 2000, L, true); L = ins(1, L); L = jlZoom(S, 2001, L, false); L = ins(2, L); L = ins(50, L); L = ins(70, L);
  L = jlCross(S, 2, L, (c, n, e, s, w, m) => jShallow(m) && jShallow(n) && jShallow(e) && jShallow(w) && jShallow(s) && c.next(2) === 0 ? 1 : m); // remove too much ocean
  const noise = new JNoise(new JRandom(S));
  let O = jl0(S, 2, (c, x, z) => { const d = noise.noise(x / 8, z / 8, 0); return d > 0.4 ? 44 : d > 0.2 ? 45 : d < -0.4 ? 10 : d < -0.2 ? 46 : 0; });
  O = jZooms(S, 2001, O, 6);
  L = jl1(S, 2, L, (c, v) => { if (jShallow(v)) return v; const i = c.next(6); return i === 0 ? 4 : i === 1 ? 3 : 1; }); // climates: 1 warm, 2 temperate, 3 cold, 4 icy
  L = ins(3, L);
  L = jlCross(S, 2, L, (c, n, e, s, w, m) => m === 1 && (n === 3 || e === 3 || w === 3 || s === 3 || n === 4 || e === 4 || w === 4 || s === 4) ? 2 : m); // warm beside cold becomes temperate
  L = jlCross(S, 2, L, (c, n, e, s, w, m) => m === 4 && (n === 2 || e === 2 || w === 2 || s === 2 || n === 1 || e === 1 || w === 1 || s === 1) ? 3 : m); // icy beside warm becomes cold
  L = jl1(S, 3, L, (c, v) => { if (!jShallow(v) && c.next(13) === 0) v |= ((1 + c.next(15)) << 8) & 3840; return v; }); // special: jungles, giant taiga, badlands plateaus
  L = jlZoom(S, 2002, L, false); L = jlZoom(S, 2003, L, false); L = ins(4, L);
  L = jlDiag(S, 5, L, (c, sw, se, ne, nw, m) => jShallow(m) && jShallow(nw) && jShallow(ne) && jShallow(sw) && jShallow(se) && c.next(100) === 0 ? 14 : m); // mushroom islands
  L = jlCross(S, 4, L, (c, n, e, s, w, m) => { if (!jShallow(m)) return m; const k = jShallow(n) + jShallow(e) + jShallow(w) + jShallow(s); if (k <= 3) return m; return m === 44 ? 47 : m === 45 ? 48 : m === 46 ? 49 : m === 10 ? 50 : 24; }); // deep ocean
  let R = jl1(S, 100, L, (c, v) => jShallow(v) ? v : c.next(299999) + 2); // river noise
  let B = jl1(S, 200, L, (c, v) => {
    const sp = (v & 3840) >> 8; v &= -3841; if (jOcean(v) || v === 14) return v;
    switch (v) { case 1: return sp > 0 ? (c.next(3) === 0 ? 39 : 38) : JWARM[c.next(6)]; case 2: return sp > 0 ? 21 : JMED[c.next(6)]; case 3: return sp > 0 ? 32 : JCOLD[c.next(4)]; case 4: return JICE[c.next(4)]; default: return 14; }
  });
  B = jl1(S, 1001, B, (c, v) => c.next(10) === 0 && v === 21 ? 168 : v); // bamboo jungle
  B = jZooms(S, 1000, B, 2);
  B = jlCross(S, 1000, B, (c, n, e, s, w, m) => { // biome edges
    if (JCAT[m] === 4) return m; // mountains: every neighbour is a fit (all temperate)
    const strict = (base, edge) => m !== base ? -1 : jSame(n, base) && jSame(e, base) && jSame(w, base) && jSame(s, base) ? m : edge;
    let r = strict(38, 37); if (r < 0) r = strict(39, 37); if (r < 0) r = strict(32, 5); if (r >= 0) return r;
    if (m === 2 && (n === 12 || e === 12 || w === 12 || s === 12)) return 34; // desert beside snow: wooded mountains between
    if (m === 6) {
      if (n === 2 || e === 2 || w === 2 || s === 2 || n === 30 || e === 30 || w === 30 || s === 30 || n === 12 || e === 12 || w === 12 || s === 12) return 1;
      if (n === 21 || s === 21 || e === 21 || w === 21 || n === 168 || s === 168 || e === 168 || w === 168) return 23;
    }
    return m;
  });
  const R2 = jZooms(S, 1000, R, 2), Bp = B, hills = new JCtx(S, 1000);
  B = { gen(x, z, w, h) { // RegionHillsLayer: hills and mutated variants inside a biome
    const pw = w + 2, p = Bp.gen(x - 1, z - 1, pw, h + 2), r = R2.gen(x - 1, z - 1, pw, h + 2), o = new Int32Array(w * h), c = hills;
    for (let j = 0; j < h; j++) for (let ii = 0; ii < w; ii++) {
      const k0 = (j + 1) * pw + ii + 1, i = p[k0], jr = r[k0]; c.init(x + ii, z + j); const k = (jr - 2) % 29;
      if (!jShallow(i) && jr >= 2 && k === 1) { o[j * w + ii] = JMUT[i] != null ? JMUT[i] : i; continue; }
      let out = i;
      if (c.next(3) === 0 || k === 0) {
        let l = i;
        if (i === 2) l = 17; else if (i === 4) l = 18; else if (i === 27) l = 28; else if (i === 29) l = 1; else if (i === 5) l = 19; else if (i === 32) l = 33; else if (i === 30) l = 31;
        else if (i === 1) l = c.next(3) === 0 ? 18 : 4; else if (i === 12) l = 13; else if (i === 21) l = 22; else if (i === 168) l = 169; else if (i === 0) l = 24; else if (i === 45) l = 48;
        else if (i === 46) l = 49; else if (i === 10) l = 50; else if (i === 3) l = 34; else if (i === 35) l = 36; else if (jSame(i, 38)) l = 37;
        else if ((i === 24 || i === 48 || i === 49 || i === 50) && c.next(3) === 0) l = c.next(2) === 0 ? 1 : 4;
        if (k === 0 && l !== i) l = JMUT[l] != null ? JMUT[l] : i;
        if (l !== i) { const m = jSame(p[k0 - pw], i) + jSame(p[k0 + 1], i) + jSame(p[k0 - 1], i) + jSame(p[k0 + pw], i); if (m >= 3) out = l; }
      }
      o[j * w + ii] = out;
    }
    return o; } };
  R = jZooms(S, 1000, R, 2); R = jZooms(S, 1000, R, 4);
  const rf = v => v >= 2 ? 2 + (v & 1) : v;
  R = jlCross(S, 1, R, (c, n, e, s, w, m) => { const i = rf(m); return i === rf(w) && i === rf(n) && i === rf(e) && i === rf(s) ? -1 : 7; });
  const smooth = (c, n, e, s, w, m) => { const a = e === w, b = n === s; if (a === b) return a ? c.pick2(w, n) : m; return a ? w : n; };
  R = jlCross(S, 1000, R, smooth);
  B = jl1(S, 1001, B, (c, v) => c.next(57) === 0 && v === 1 ? 129 : v); // sunflower plains
  const jungleOk = v => JCAT[v] === 12 || v === 4 || v === 5 || jOcean(v);
  for (let i = 0; i < 4; i++) {
    B = jlZoom(S, 1000 + i, B, false);
    if (i === 0) B = ins(3, B);
    if (i === 1) B = jlCross(S, 1000, B, (c, n, e, s, w, m) => { // shores
      const anyO = jOcean(n) || jOcean(e) || jOcean(s) || jOcean(w);
      if (m === 14) return jShallow(n) || jShallow(e) || jShallow(s) || jShallow(w) ? 15 : m;
      if (JCAT[m] === 12) { if (!jungleOk(n) || !jungleOk(e) || !jungleOk(s) || !jungleOk(w)) return 23; return anyO ? 16 : m; }
      if (m !== 3 && m !== 34 && m !== 20) {
        if (JSNOW.has(m)) return !jOcean(m) && anyO ? 26 : m;
        if (m !== 37 && m !== 38) return !jOcean(m) && m !== 7 && m !== 6 && anyO ? 16 : m;
        return !anyO && (!jMesa(n) || !jMesa(e) || !jMesa(s) || !jMesa(w)) ? 2 : m;
      }
      return !jOcean(m) && anyO ? 25 : m;
    });
  }
  B = jlCross(S, 1000, B, smooth);
  const Bm = B, Rm = R, Om = O;
  return { gen(x, z, w, h) { // rivers and ocean temperatures mixed in
    const b = Bm.gen(x - 8, z - 8, w + 16, h + 16), r = Rm.gen(x, z, w, h), oc = Om.gen(x, z, w, h), o = new Int32Array(w * h), bw = w + 16;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let v = b[(j + 8) * bw + i + 8]; const rv = r[j * w + i];
      if (!jOcean(v)) { if (rv === 7) v = v === 12 ? 11 : v === 14 || v === 15 ? 15 : 7; o[j * w + i] = v; continue; }
      const t = oc[j * w + i]; let res = -1;
      for (let dz = -8; dz <= 8 && res < 0; dz += 4) for (let dx = -8; dx <= 8; dx += 4) { const m = b[(j + 8 + dz) * bw + i + 8 + dx]; if (jOcean(m)) continue; if (t === 44) { res = 45; break; } if (t === 10) { res = 46; break; } }
      if (res < 0) res = v === 24 ? (t === 45 ? 48 : t === 0 ? 24 : t === 46 ? 49 : t === 10 ? 50 : t) : t;
      o[j * w + i] = res;
    }
    return o; } };
}
// BiomeManager's fuzzy zoom from 4x4 cells to blocks: each block takes the nearest of the 8 surrounding cell corners,
// each corner nudged by a hash of the seed (SHA-256, as Java's obfuscateSeed)
function sha256Long(seed) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const msg = new Uint8Array(64), v = BigInt.asUintN(64, BigInt(seed)); for (let i = 0; i < 8; i++) msg[i] = Number((v >> BigInt(8 * i)) & 255n); // Guava hashLong: little-endian
  msg[8] = 0x80; msg[63] = 64; // one block: 8 bytes, the 1 bit, the length in bits
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], Wd = new Array(64), ror = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < 16; i++) Wd[i] = (msg[i * 4] << 24) | (msg[i * 4 + 1] << 16) | (msg[i * 4 + 2] << 8) | msg[i * 4 + 3];
  for (let i = 16; i < 64; i++) { const s0 = ror(Wd[i - 15], 7) ^ ror(Wd[i - 15], 18) ^ (Wd[i - 15] >>> 3), s1 = ror(Wd[i - 2], 17) ^ ror(Wd[i - 2], 19) ^ (Wd[i - 2] >>> 10); Wd[i] = (Wd[i - 16] + s0 + Wd[i - 7] + s1) | 0; }
  let [a, b, c, d, e, f, g, h] = H;
  for (let i = 0; i < 64; i++) { const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + Wd[i]) | 0, S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
  const out = [a, b, c, d, e, f, g, h].map((x, i) => (x + H[i]) >>> 0), bytes = []; for (const x of out) bytes.push(x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
  let r = 0n; for (let i = 7; i >= 0; i--) r = (r << 8n) | BigInt(bytes[i]); return BigInt.asIntN(64, r); // asLong: the first 8 bytes, little-endian
}
const JREG = 32; // biome regions of 32x32 cells (128x128 blocks), cached
function makeBiomeMap(worldSeed) {
  const lay = makeLayers(worldSeed), zs = sha256Long(worldSeed), regs = new Map(), fid = new Map();
  const region = (rx, rz) => {
    const key = rx * 65536 + rz; let r = regs.get(key); if (r) return r;
    const x0 = rx * JREG - 3, z0 = rz * JREG - 3, n = JREG + 7, b = lay.gen(x0, z0, n, n);
    // Java's biome depth and scale, blended over 5x5 cells (NoiseBasedChunkGenerator), at every cell corner of the region
    const m = JREG + 1, D = new Float32Array(m * m), Sc = new Float32Array(m * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const c = JDS[b[(j + 3) * n + i + 3]] || [0.1, 0.2], k = c[0]; let f = 0, g = 0, hh = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const q = JDS[b[(j + 3 + dz) * n + i + 3 + dx]] || [0.1, 0.2], wgt = (q[0] > k ? 0.5 : 1) * 10 / Math.sqrt(dx * dx + dz * dz + 0.2) / (q[0] + 2);
        f += q[1] * wgt; g += q[0] * wgt; hh += wgt;
      }
      D[j * m + i] = g / hh; Sc[j * m + i] = f / hh;
    }
    r = { b, x0, z0, n, D, Sc, m }; regs.set(key, r); if (regs.size > 40) regs.delete(regs.keys().next().value); return r;
  };
  const cellBiome = (qx, qz) => { const r = region(Math.floor(qx / JREG), Math.floor(qz / JREG)); return r.b[(qz - r.z0) * r.n + qx - r.x0]; };
  const fiddle = (x, y, z) => {
    const key = ((x + 2097152) * 4194304 + z + 2097152) * 2 + (y & 1); let f = fid.get(key); if (f) return f;
    const X = BigInt(x), Y = BigInt(y), Z = BigInt(z), g = l => (Number(((l >> 24n) % 1024n + 1024n) % 1024n) / 1024 - 0.5) * 0.9;
    let l = lnext(zs, X); l = lnext(l, Y); l = lnext(l, Z); l = lnext(l, X); l = lnext(l, Y); l = lnext(l, Z); const a = g(l); l = lnext(l, zs); const b = g(l); l = lnext(l, zs);
    f = [a, b, g(l)]; fid.set(key, f); if (fid.size > 40000) fid.clear(); return f;
  };
  return {
    // the biome (Java id) at a block, its surface taken as y 64
    biome(x, z) {
      const i = x - 2, j = 62, k = z - 2, l = i >> 2, mm = j >> 2, nn = k >> 2, d = (i & 3) / 4, e = (j & 3) / 4, f = (k & 3) / 4;
      let best = 0, bd = Infinity;
      for (let p = 0; p < 8; p++) {
        const bx = (p & 4) === 0, by = (p & 2) === 0, bz = (p & 1) === 0, q = bx ? l : l + 1, rr = by ? mm : mm + 1, s = bz ? nn : nn + 1, fd = fiddle(q, rr, s);
        const h = (bx ? d : d - 1) + fd[0], t = (by ? e : e - 1) + fd[1], u = (bz ? f : f - 1) + fd[2], v = h * h + t * t + u * u;
        if (bd > v) { best = p; bd = v; }
      }
      return cellBiome((best & 4) === 0 ? l : l + 1, (best & 1) === 0 ? nn : nn + 1);
    },
    // the blended depth and scale at a block (between the corners of its 4x4 cell)
    depthScale(x, z) {
      const qx = x >> 2, qz = z >> 2, r = region(Math.floor(qx / JREG), Math.floor(qz / JREG)), i = qx - (r.x0 + 3), j = qz - (r.z0 + 3), fx = (x & 3) / 4, fz = (z & 3) / 4, m = r.m;
      const at = (A, a, b) => A[b * m + a], bl = A => (at(A, i, j) * (1 - fx) + at(A, i + 1, j) * fx) * (1 - fz) + (at(A, i, j + 1) * (1 - fx) + at(A, i + 1, j + 1) * fx) * fz;
      return [bl(r.D), bl(r.Sc)];
    },
    cell: cellBiome,
  };
}
// which world generator: 1 for worlds made before the Java biome layers (their new chunks must match the old ones), 2 after
let GENV = 2; const setGenVersion = v => { GENV = v || 1; };
const BMAPS = new Map();
const biomeMapFor = seed => { let m = BMAPS.get(seed); if (!m) { m = makeBiomeMap(seed); BMAPS.set(seed, m); if (BMAPS.size > 2) BMAPS.delete(BMAPS.keys().next().value); } return m; };
// ---------- Java 1.18 climate noise (world generator 4) ----------
// The random numbers and noise of Java's world generator, so the climate - and with it the biomes - is laid out by the
// same rules and at the same scales: Xoroshiro128++ seeded as RandomSupport does, positional randoms from the MD5 of a
// name, ImprovedNoise / PerlinNoise / NormalNoise, and the noise parameters of the overworld (temperature, vegetation,
// continentalness, erosion, ridges and the offset that shifts where they are read)
const J64 = (1n << 64n) - 1n;
const jRotl = (x, k) => ((x << k) | (x >> (64n - k))) & J64;
const jMix13 = z => { z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & J64; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & J64; return z ^ (z >> 31n); };
function jMd5(str) { // the 16 bytes of MD5 of an ASCII string
  const K = [], s = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
  const bytes = []; for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i) & 255);
  const len = bytes.length; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0); const bits = len * 8; for (let i = 0; i < 8; i++) bytes.push(i < 4 ? (bits >>> (8 * i)) & 255 : 0);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let o = 0; o < bytes.length; o += 64) {
    const M = []; for (let i = 0; i < 16; i++) M[i] = bytes[o + i * 4] | (bytes[o + i * 4 + 1] << 8) | (bytes[o + i * 4 + 2] << 16) | (bytes[o + i * 4 + 3] << 24);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) { let F, g; if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) | 0; A = D; D = C; C = B; B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) | 0; }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = []; for (const w of [a0, b0, c0, d0]) for (let i = 0; i < 4; i++) out.push((w >>> (8 * i)) & 255); return out;
}
class JXoro {
  constructor(lo, hi) { this.lo = lo & J64; this.hi = hi & J64; if (!this.lo && !this.hi) { this.lo = 0x9E3779B97F4A7C15n; this.hi = 0x6A09E667F3BCC909n; } }
  static ofSeed(seed) { const s = BigInt.asUintN(64, BigInt(seed)), l = s ^ 0x6A09E667F3BCC909n, l1 = (l + 0x9E3779B97F4A7C15n) & J64; return new JXoro(jMix13(l), jMix13(l1)); }
  nextLong() { const s0 = this.lo; let s1 = this.hi; const r = (jRotl((s0 + s1) & J64, 17n) + s0) & J64; s1 ^= s0; this.lo = jRotl(s0, 49n) ^ s1 ^ ((s1 << 21n) & J64); this.hi = jRotl(s1, 28n); return r; }
  nextU32() { return Number(this.nextLong() & 0xFFFFFFFFn); }
  nextInt(bound) { let l = this.nextU32(), l1 = l * bound, l2 = l1 % 4294967296; if (l2 < bound) { const i = (4294967296 - bound) % bound; while (l2 < i) { l = this.nextU32(); l1 = l * bound; l2 = l1 % 4294967296; } } return Math.floor(l1 / 4294967296); }
  nextDouble() { return Number(this.nextLong() >> 11n) * 1.1102230246251565e-16; }
  forkPositional() { return { lo: this.nextLong(), hi: this.nextLong() }; }
}
const jFromHash = (pf, name) => { const b = jMd5(name); let l = 0n, l1 = 0n; for (let i = 0; i < 8; i++) { l = (l << 8n) | BigInt(b[i]); l1 = (l1 << 8n) | BigInt(b[8 + i]); } return new JXoro(l ^ pf.lo, l1 ^ pf.hi); };
function jImproved(r) {
  const xo = r.nextDouble() * 256, yo = r.nextDouble() * 256, zo = r.nextDouble() * 256, p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 0; i < 256; i++) { const j = r.nextInt(256 - i), t = p[i]; p[i] = p[i + j]; p[i + j] = t; }
  const P = i => p[i & 255], gd = (h, x, y, z) => { const g = JGRAD[h & 15]; return g[0] * x + g[1] * y + g[2] * z; }, sm = t => t * t * t * (t * (t * 6 - 15) + 10), lp = (t, a, b) => a + t * (b - a);
  return (x, y, z) => {
    const d0 = x + xo, d1 = y + yo, d2 = z + zo, i = Math.floor(d0), j = Math.floor(d1), k = Math.floor(d2), dx = d0 - i, dy = d1 - j, dz = d2 - k;
    const a = P(i), b = P(i + 1), c = P(a + j), d = P(a + j + 1), e = P(b + j), f = P(b + j + 1);
    const v0 = gd(P(c + k), dx, dy, dz), v1 = gd(P(e + k), dx - 1, dy, dz), v2 = gd(P(d + k), dx, dy - 1, dz), v3 = gd(P(f + k), dx - 1, dy - 1, dz);
    const v4 = gd(P(c + k + 1), dx, dy, dz - 1), v5 = gd(P(e + k + 1), dx - 1, dy, dz - 1), v6 = gd(P(d + k + 1), dx, dy - 1, dz - 1), v7 = gd(P(f + k + 1), dx - 1, dy - 1, dz - 1);
    const sx = sm(dx), sy = sm(dy), sz = sm(dz);
    return lp(sz, lp(sy, lp(sx, v0, v1), lp(sx, v2, v3)), lp(sy, lp(sx, v4, v5), lp(sx, v6, v7)));
  };
}
function jPerlin(r, first, amps) {
  const pf = r.forkPositional(), n = amps.length, levels = amps.map((a, k) => a !== 0 ? jImproved(jFromHash(pf, 'octave_' + (first + k))) : null);
  const f0 = Math.pow(2, first), v0 = Math.pow(2, n - 1) / (Math.pow(2, n) - 1), wrap = d => d - Math.floor(d / 33554432 + 0.5) * 33554432;
  return (x, y, z) => { let s = 0, f = f0, v = v0; for (let i = 0; i < n; i++) { const L = levels[i]; if (L) s += amps[i] * L(wrap(x * f), wrap(y * f), wrap(z * f)) * v; f *= 2; v /= 2; } return s; };
}
function jNormal(r, first, amps) {
  const a = jPerlin(r, first, amps), b = jPerlin(r, first, amps); let lo = Infinity, hi = -Infinity; amps.forEach((v, i) => { if (v !== 0) { lo = Math.min(lo, i); hi = Math.max(hi, i); } });
  const vf = (1 / 6) / (0.1 * (1 + 1 / (hi - lo + 1))), k = 1.0181268882175227;
  return (x, y, z) => (a(x, y, z) + b(x * k, y * k, z * k)) * vf;
}
const JNOISE = new Map();
function jClimateFor(seed) {
  let c = JNOISE.get(seed); if (c) return c;
  const pf = JXoro.ofSeed(seed).forkPositional(), mk = (name, first, amps) => jNormal(jFromHash(pf, 'minecraft:' + name), first, amps);
  const T = mk('temperature', -10, [1.5, 0, 1, 0, 0, 0]), H = mk('vegetation', -8, [1, 1, 0, 0, 0, 0]), C = mk('continentalness', -9, [1, 1, 2, 2, 2, 1, 1, 1, 1]);
  const E = mk('erosion', -9, [1, 1, 0, 1, 1]), Wd = mk('ridge', -7, [1, 2, 1, 0, 0, 0]), O = mk('offset', -3, [1, 1, 1, 0]);
  let Jg = null; const jag = (x, z) => (Jg || (Jg = mk('jagged', -16, new Array(16).fill(1))))(x * 1500, 0, z * 1500); // the jagged peaks' noise (block coordinates, xz scale 1500)
  const cache = new Map();
  // the climate of a quart (4x4 block cell), as Java's NoiseSampler.sample reads it
  const at = (qx, qz) => { const key = qx * 1048576 + qz; let v = cache.get(key); if (v) return v; const x = qx + O(qx, 0, qz) * 4, z = qz + O(qz, qx, 0) * 4;
    v = { T: T(x, 0, z), H: H(x, 0, z), C: C(x, 0, z), E: E(x, 0, z), W: Wd(x, 0, z) }; cache.set(key, v); if (cache.size > 60000) cache.clear(); return v; };
  c = { at, jag }; JNOISE.set(seed, c); if (JNOISE.size > 2) JNOISE.delete(JNOISE.keys().next().value); return c;
}
// Java 1.18's OverworldBiomeBuilder (surface biomes): the same climate boxes in the same order; a point takes the first
// box nearest to it. Names are this game's (1.17 names where 1.18 renamed a biome)
const JB_TABLE = (() => {
  const P = (a, b) => [a, b], span = (a, b) => [a[0], b[1]], FULL = [-1, 1];
  const T = [P(-1, -0.45), P(-0.45, -0.15), P(-0.15, 0.2), P(0.2, 0.55), P(0.55, 1)], Hm = [P(-1, -0.35), P(-0.35, -0.1), P(-0.1, 0.1), P(0.1, 0.3), P(0.3, 1)];
  const E = [P(-1, -0.78), P(-0.78, -0.375), P(-0.375, -0.2222), P(-0.2222, 0.05), P(0.05, 0.45), P(0.45, 0.55), P(0.55, 1)];
  const FROZEN = T[0], UNFROZEN = span(T[1], T[4]);
  const mush = P(-1.2, -1.05), deepO = P(-1.05, -0.455), ocean = P(-0.455, -0.19), coast = P(-0.19, -0.11), inland = P(-0.11, 0.55), near = P(-0.11, 0.03), mid = P(0.03, 0.3), far = P(0.3, 1);
  const OCEANS = [['deep_frozen_ocean', 'deep_cold_ocean', 'deep_ocean', 'deep_lukewarm_ocean', 'warm_ocean'], ['frozen_ocean', 'cold_ocean', 'ocean', 'lukewarm_ocean', 'warm_ocean']];
  const MID = [['snowy_tundra', 'snowy_tundra', 'snowy_tundra', 'snowy_taiga', 'taiga'], ['plains', 'plains', 'forest', 'taiga', 'giant_spruce_taiga'], ['flower_forest', 'plains', 'forest', 'birch_forest', 'dark_forest'], ['savanna', 'savanna', 'forest', 'jungle', 'jungle'], ['desert', 'desert', 'desert', 'desert', 'desert']];
  const MIDV = [['ice_spikes', null, 'snowy_taiga', null, null], [null, null, null, null, 'giant_tree_taiga'], ['sunflower_plains', null, null, 'tall_birch_forest', null], [null, null, 'plains', 'jungle_edge', 'bamboo_jungle'], [null, null, null, null, null]];
  const PLAT = [['snowy_tundra', 'snowy_tundra', 'snowy_tundra', 'snowy_taiga', 'snowy_taiga'], ['meadow', 'meadow', 'forest', 'taiga', 'giant_spruce_taiga'], ['meadow', 'meadow', 'meadow', 'meadow', 'dark_forest'], ['savanna_plateau', 'savanna_plateau', 'forest', 'forest', 'jungle'], ['badlands', 'badlands', 'badlands', 'wooded_badlands_plateau', 'wooded_badlands_plateau']];
  const PLATV = [['ice_spikes', null, null, null, null], [null, null, 'meadow', 'meadow', 'giant_tree_taiga'], [null, null, 'forest', 'birch_forest', null], [null, null, null, null, null], ['eroded_badlands', 'eroded_badlands', null, null, null]];
  const SHAT = [['gravelly_mountains', 'gravelly_mountains', 'mountains', 'wooded_mountains', 'wooded_mountains'], ['gravelly_mountains', 'gravelly_mountains', 'mountains', 'wooded_mountains', 'wooded_mountains'], ['mountains', 'mountains', 'mountains', 'wooded_mountains', 'wooded_mountains'], [null, null, null, null, null], [null, null, null, null, null]];
  const neg = w => w[1] < 0;
  const middle = (t, h, w) => neg(w) ? MID[t][h] : MIDV[t][h] || MID[t][h];
  const badlands = (h, w) => h < 2 ? (neg(w) ? 'eroded_badlands' : 'badlands') : h < 3 ? 'badlands' : 'wooded_badlands_plateau';
  const midBad = (t, h, w) => t === 4 ? badlands(h, w) : middle(t, h, w);
  const plateau = (t, h, w) => neg(w) ? PLAT[t][h] : PLATV[t][h] || PLAT[t][h];
  const slope = (t, h, w) => t >= 3 ? plateau(t, h, w) : h <= 1 ? 'snowy_slopes' : 'grove';
  const midBadSlope = (t, h, w) => t === 0 ? slope(t, h, w) : midBad(t, h, w);
  const savannaOr = (t, h, w, u) => t > 1 && h < 4 && !neg(w) ? 'shattered_savanna' : u;
  const beach = (t) => t === 0 ? 'snowy_beach' : t === 4 ? 'desert' : 'beach';
  const shattered = (t, h, w) => SHAT[t][h] || middle(t, h, w);
  const shatCoast = (t, h, w) => savannaOr(t, h, w, !neg(w) ? middle(t, h, w) : beach(t));
  const peak = (t, h, w) => t <= 2 ? (neg(w) ? 'jagged_peaks' : 'frozen_peaks') : t === 3 ? 'stony_peaks' : badlands(h, w);
  const L = [], add = (t, h, c, e, w, b) => L.push([t[0], t[1], h[0], h[1], c[0], c[1], e[0], e[1], w[0], w[1], b]);
  // off the coast
  add(FULL, FULL, mush, FULL, FULL, 'mushroom_fields');
  for (let i = 0; i < 5; i++) { add(T[i], FULL, deepO, FULL, FULL, OCEANS[0][i]); add(T[i], FULL, ocean, FULL, FULL, OCEANS[1][i]); }
  const each = f => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) f(i, j, T[i], Hm[j]); };
  const midSlice = w => {
    add(FULL, FULL, coast, span(E[0], E[2]), w, 'stone_shore'); add(UNFROZEN, FULL, span(near, far), E[6], w, 'swamp');
    each((i, j, t, h) => {
      const m = middle(i, j, w), mb = midBad(i, j, w), mbs = midBadSlope(i, j, w), sh = shattered(i, j, w), pl = plateau(i, j, w), be = beach(i), sv = savannaOr(i, j, w, m), sc = shatCoast(i, j, w), sl = slope(i, j, w);
      add(t, h, span(near, far), E[0], w, sl); add(t, h, span(near, mid), E[1], w, mbs); add(t, h, far, E[1], w, i === 0 ? sl : pl);
      add(t, h, near, E[2], w, m); add(t, h, mid, E[2], w, mb); add(t, h, far, E[2], w, pl);
      add(t, h, span(coast, near), E[3], w, m); add(t, h, span(mid, far), E[3], w, mb);
      if (neg(w)) { add(t, h, coast, E[4], w, be); add(t, h, span(near, far), E[4], w, m); } else add(t, h, span(coast, far), E[4], w, m);
      add(t, h, coast, E[5], w, sc); add(t, h, near, E[5], w, sv); add(t, h, span(mid, far), E[5], w, sh);
      add(t, h, coast, E[6], w, neg(w) ? be : m); if (i === 0) add(t, h, span(near, far), E[6], w, m);
    });
  };
  const highSlice = w => each((i, j, t, h) => {
    const m = middle(i, j, w), mb = midBad(i, j, w), mbs = midBadSlope(i, j, w), pl = plateau(i, j, w), sh = shattered(i, j, w), sv = savannaOr(i, j, w, m), sl = slope(i, j, w), pk = peak(i, j, w);
    add(t, h, coast, span(E[0], E[1]), w, m); add(t, h, near, E[0], w, sl); add(t, h, span(mid, far), E[0], w, pk);
    add(t, h, near, E[1], w, mbs); add(t, h, span(mid, far), E[1], w, sl);
    add(t, h, span(coast, near), span(E[2], E[3]), w, m); add(t, h, span(mid, far), E[2], w, pl); add(t, h, mid, E[3], w, mb); add(t, h, far, E[3], w, pl);
    add(t, h, span(coast, far), E[4], w, m); add(t, h, span(coast, near), E[5], w, sv); add(t, h, span(mid, far), E[5], w, sh); add(t, h, span(coast, far), E[6], w, m);
  });
  const peaks = w => each((i, j, t, h) => {
    const m = middle(i, j, w), mb = midBad(i, j, w), mbs = midBadSlope(i, j, w), pl = plateau(i, j, w), sh = shattered(i, j, w), sv = savannaOr(i, j, w, m), pk = peak(i, j, w);
    add(t, h, span(coast, far), E[0], w, pk); add(t, h, span(coast, near), E[1], w, mbs); add(t, h, span(mid, far), E[1], w, pk);
    add(t, h, span(coast, near), span(E[2], E[3]), w, m); add(t, h, span(mid, far), E[2], w, pl); add(t, h, mid, E[3], w, mb); add(t, h, far, E[3], w, pl);
    add(t, h, span(coast, far), E[4], w, m); add(t, h, span(coast, near), E[5], w, sv); add(t, h, span(mid, far), E[5], w, sh); add(t, h, span(coast, far), E[6], w, m);
  });
  const lowSlice = w => {
    add(FULL, FULL, coast, span(E[0], E[2]), w, 'stone_shore'); add(UNFROZEN, FULL, span(near, far), E[6], w, 'swamp');
    each((i, j, t, h) => {
      const m = middle(i, j, w), mb = midBad(i, j, w), mbs = midBadSlope(i, j, w), be = beach(i), sv = savannaOr(i, j, w, m), sc = shatCoast(i, j, w), sh = shattered(i, j, w);
      add(t, h, near, span(E[0], E[1]), w, mb); add(t, h, span(mid, far), span(E[0], E[1]), w, mbs);
      add(t, h, near, span(E[2], E[3]), w, m); add(t, h, span(mid, far), span(E[2], E[3]), w, mb);
      add(t, h, coast, span(E[3], E[4]), w, be); add(t, h, span(near, far), E[4], w, m);
      add(t, h, coast, E[5], w, sc); add(t, h, near, E[5], w, sv); add(t, h, span(mid, far), E[5], w, sh);
      add(t, h, coast, E[6], w, be); if (i === 0) add(t, h, span(near, far), E[6], w, m);
    });
  };
  const valleys = w => {
    add(FROZEN, FULL, coast, span(E[0], E[1]), w, neg(w) ? 'stone_shore' : 'frozen_river'); add(UNFROZEN, FULL, coast, span(E[0], E[1]), w, neg(w) ? 'stone_shore' : 'river');
    add(FROZEN, FULL, near, span(E[0], E[1]), w, 'frozen_river'); add(UNFROZEN, FULL, near, span(E[0], E[1]), w, 'river');
    add(FROZEN, FULL, span(coast, far), span(E[2], E[5]), w, 'frozen_river'); add(UNFROZEN, FULL, span(coast, far), span(E[2], E[5]), w, 'river');
    add(FROZEN, FULL, coast, E[6], w, 'frozen_river'); add(UNFROZEN, FULL, coast, E[6], w, 'river');
    add(UNFROZEN, FULL, span(inland, far), E[6], w, 'swamp'); add(FROZEN, FULL, span(inland, far), E[6], w, 'frozen_river');
    each((i, j, t, h) => add(t, h, span(mid, far), span(E[0], E[1]), w, midBad(i, j, w)));
  };
  midSlice(P(-1, -0.93333334)); highSlice(P(-0.93333334, -0.7666667)); peaks(P(-0.7666667, -0.56666666)); highSlice(P(-0.56666666, -0.4)); midSlice(P(-0.4, -0.26666668)); lowSlice(P(-0.26666668, -0.05));
  valleys(P(-0.05, 0.05)); lowSlice(P(0.05, 0.26666668)); midSlice(P(0.26666668, 0.4)); highSlice(P(0.4, 0.56666666)); peaks(P(0.56666666, 0.7666667)); highSlice(P(0.7666667, 0.93333334)); midSlice(P(0.93333334, 1));
  return L;
})();
// the biome (this game's key) for a climate point at the surface
function jBiomeKey(c) {
  const v = [c.T, c.H, c.C, c.E, c.W]; let best = null, bd = Infinity;
  for (const e of JB_TABLE) { let d = 0; for (let k = 0; k < 5; k++) { const x = v[k], lo = e[k * 2], hi = e[k * 2 + 1], o = x < lo ? lo - x : x > hi ? x - hi : 0; d += o * o; if (d >= bd) break; } if (d < bd) { bd = d; best = e[10]; if (d === 0) break; } }
  return best;
}
// Java 1.18's TerrainShaper (world generator 5): the cubic splines that turn continentalness, erosion, ridges ("peaks
// and valleys", folded weirdness) and weirdness into the terrain's offset, factor and jaggedness
const TS = (() => {
  const C = 0, E = 1, R = 2, W = 3; // which coordinate a spline reads
  const sp = (coord, pts) => ({ coord, loc: pts.map(p => p[0]), val: pts.map(p => p[1]), der: pts.map(p => p[2] || 0) });
  const ev = (s, P) => {
    if (typeof s === 'number') return s;
    const x = P[s.coord], L = s.loc, n = L.length; let i = -1; for (let k = 0; k < n; k++) { if (L[k] <= x) i = k; else break; }
    const v = j => ev(s.val[j], P);
    if (i < 0) return v(0) + s.der[0] * (x - L[0]);
    if (i === n - 1) return v(n - 1) + s.der[n - 1] * (x - L[n - 1]);
    const x1 = L[i], x2 = L[i + 1], t = (x - x1) / (x2 - x1), y1 = v(i), y2 = v(i + 1), d1 = s.der[i], d2 = s.der[i + 1];
    const a = d1 * (x2 - x1) - (y2 - y1), b = -d2 * (x2 - x1) + (y2 - y1), lp = (t, p, q) => p + t * (q - p);
    return lp(t, y1, y2) + t * (1 - t) * lp(t, a, b);
  };
  const lerp = (t, a, b) => a + t * (b - a), pv = w => -(Math.abs(Math.abs(w) - 0.6666667) - 0.33333334) * 3;
  const mountainC = (ridges, f, f1) => { const f4 = 1 - (1 - f) * 0.5, f5 = 0.5 * (1 - f), f7 = (ridges + 1.17) * 0.46082947 * f4 - f5; return ridges < f1 ? Math.max(f7, -0.2222) : Math.max(f7, 0); };
  const zeroPoint = f => { const f3 = 1 - (1 - f) * 0.5, f4 = 0.5 * (1 - f); return f4 / (0.46082947 * f3) - 1.17; };
  const slope = (y1, y2, x1, x2) => (y2 - y1) / (x2 - x1);
  const mountainRidge = (f, flag) => {
    const pts = [], f3 = mountainC(-1, f, -0.7), f5 = mountainC(1, f, -0.7), f6 = zeroPoint(f);
    if (-0.65 < f6 && f6 < 1) {
      const f8 = mountainC(-0.65, f, -0.7), f10 = mountainC(-0.75, f, -0.7), f11 = slope(f3, f10, -1, -0.75);
      pts.push([-1, f3, f11], [-0.75, f10, 0], [-0.65, f8, 0]);
      const f12 = mountainC(f6, f, -0.7), f13 = slope(f12, f5, f6, 1);
      pts.push([f6 - 0.01, f12, 0], [f6, f12, f13], [1, f5, f13]);
    } else {
      const f15 = slope(f3, f5, -1, 1);
      if (flag) pts.push([-1, Math.max(0.2, f3), 0], [0, lerp(0.5, f3, f5), f15]); else pts.push([-1, f3, f15]);
      pts.push([1, f5, f15]);
    }
    return sp(R, pts);
  };
  const ridgeSpline = (y1, y2, y3, y4, y5, minS) => { const f = Math.max(0.5 * (y2 - y1), minS), f1 = 5 * (y3 - y2); return sp(R, [[-1, y1, f], [-0.4, y2, Math.min(f, f1)], [0, y3, f1], [0.4, y4, 2 * (y4 - y3)], [1, y5, 0.7 * (y5 - y4)]]); };
  const erosionOffset = (f, f1, f2, f3, f4, f5, flag, flag1) => {
    const c0 = mountainRidge(lerp(f3, 0.6, 1.5), flag1), c1 = mountainRidge(lerp(f3, 0.6, 1.0), flag1), c2 = mountainRidge(f3, flag1);
    const c3 = ridgeSpline(f - 0.15, 0.5 * f3, lerp(0.5, 0.5, 0.5) * f3, 0.5 * f3, 0.6 * f3, 0.5), c4 = ridgeSpline(f, f4 * f3, f1 * f3, 0.5 * f3, 0.6 * f3, 0.5);
    const c5 = ridgeSpline(f, f4, f4, f1, f2, 0.5), c6 = ridgeSpline(f, f4, f4, f1, f2, 0.5), c7 = sp(R, [[-1, f], [-0.4, c5], [0, f2 + 0.07]]), c8 = ridgeSpline(-0.02, f5, f5, f1, f2, 0);
    const pts = [[-0.85, c0], [-0.7, c1], [-0.4, c2], [-0.35, c3], [-0.1, c4], [0.2, c5]];
    if (flag) pts.push([0.4, c6], [0.45, c7], [0.55, c7], [0.58, c6]);
    pts.push([0.7, c8]); return sp(E, pts);
  };
  const offset = sp(C, [[-1.1, 0.044], [-1.02, -0.2222], [-0.51, -0.2222], [-0.44, -0.12], [-0.18, -0.12],
    [-0.16, erosionOffset(-0.15, 0, 0, 0.1, 0, -0.03, false, false)], [-0.15, erosionOffset(-0.15, 0, 0, 0.1, 0, -0.03, false, false)],
    [-0.1, erosionOffset(-0.1, 0.03, 0.1, 0.1, 0.01, -0.03, false, false)], [0.25, erosionOffset(-0.1, 0.03, 0.1, 0.7, 0.01, -0.03, true, true)], [1, erosionOffset(-0.05, 0.03, 0.1, 1.0, 0.01, 0.01, true, true)]]);
  const erosionFactor = (f, flag) => {
    const cs = sp(W, [[-0.2, 6.3], [0.2, f]]), pts = [[-0.6, cs], [-0.5, sp(W, [[-0.05, 6.3], [0.05, 2.67]])], [-0.35, cs], [-0.25, cs], [-0.1, sp(W, [[-0.05, 2.67], [0.05, 6.3]])], [0.03, cs]];
    if (flag) { const c4 = sp(W, [[0, f], [0.1, 0.625]]), c5 = sp(R, [[-0.9, f], [-0.69, c4]]); pts.push([0.35, f], [0.45, c5], [0.55, c5], [0.62, f]); }
    else { const c6 = sp(R, [[-0.7, cs], [-0.15, 1.37]]), c7 = sp(R, [[0.45, cs], [0.7, 1.56]]); pts.push([0.05, c7], [0.4, c7], [0.45, c6], [0.55, c6], [0.58, f]); }
    return sp(E, pts);
  };
  const factor = sp(C, [[-0.19, 3.95], [-0.15, erosionFactor(6.25, true)], [-0.1, erosionFactor(5.47, true)], [0.03, erosionFactor(5.08, true)], [0.06, erosionFactor(4.69, false)]]);
  const wJag = f => sp(W, [[-0.01, 0.63 * f], [0.01, 0.3 * f]]);
  const ridgeJag = (f, f1) => { const a = pv(0.4), b = pv(0.56666666), m = (a + b) / 2; return sp(R, [[a, 0], [m, f1 > 0 ? wJag(f1) : 0], [1, f > 0 ? wJag(f) : 0]]); };
  const erosionJag = (f, f1, f2, f3) => { const c = ridgeJag(f, f2), c1 = ridgeJag(f1, f3); return sp(E, [[-1, c], [-0.78, c1], [-0.5775, c1], [-0.375, 0]]); };
  const jagged = sp(C, [[-0.11, 0], [0.03, erosionJag(1, 0.5, 0, 0)], [0.65, erosionJag(1, 1, 1, 0)]]);
  return (c, e, w) => { const P = [c, e, pv(w), w]; return { offset: ev(offset, P) - 0.50375, factor: ev(factor, P), jaggedness: ev(jagged, P) }; };
})();
// ---------- terrain ----------
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
function makeGen(seed) {
  const nC = makeNoise(seed), nM = makeNoise(seed + 1), nD = makeNoise(seed + 2), nT = makeNoise(seed + 3), nH = makeNoise(seed + 4), nR = makeNoise(seed + 5), nX = makeNoise(seed + 6);
  const BM = GENV === 2 ? biomeMapFor(seed) : null;
  // version 2: the biome from Java's layers, the ground from that biome's depth and scale (blended as Java does) with
  // this generator's noise for the shape
  function columnJ(wx, wz) {
    const jb = BM.biome(wx, wz), ds = BM.depthScale(wx, wz), D = ds[0], Sc = ds[1];
    const hills = nD.fbm(wx / 130, wz / 130, 4), detail = nD.n2(wx / 28, wz / 28), ridge = 1 - Math.abs(nM.n2(wx / 160, wz / 160));
    let h = 63 + 17 * D + (hills + detail * 0.15) * (2 + 58 * Sc) + smooth(0.3, 0.5, Sc) * ridge * ridge * 46 * Sc; // mountains: ridges and peaks
    const K = BIOK, v0 = K[JBN[jb]], v = v0 != null ? v0 : K.plains;
    if (jb === 7 || jb === 11) h = Math.min(h, SEA - 3 + detail); // a river holds water
    if (JCAT[jb] === 14 && h > 72) h = 72 + Math.round((h - 72) / 4) * 4; // badlands: terraces up to the plateaus
    if (jb === 165) { const sp = Math.abs(nX.n2(wx / 14, wz / 14)) + Math.abs(nD.n2(wx / 7, wz / 7)) * 0.3; if (sp > 0.55) h += Math.min(40, (sp - 0.55) * 120); } // eroded badlands: hoodoos
    if (jb === 163 || jb === 164) h += Math.max(0, nD.n2(wx / 9, wz / 9)) * 6; // shattered savanna: jagged
    h = Math.max(6, Math.min(CH0 - 6, Math.floor(h)));
    return [h, BB[v], v];
  }
  // version 3 (1.18): the multi-noise climate: temperature, humidity, continentalness (how far inland), erosion (flat
  // or mountainous) and weirdness (whose folding gives peaks and valleys). The ground height follows continentalness,
  // erosion and peaks/valleys as Java's terrain splines do, reaching 250 on the highest peaks; the biome comes from the
  // same tables as Java's OverworldBiomeBuilder (oceans, coasts, middle, plateau, slope and peak biomes)
  const c1 = makeNoise(seed + 101), c2 = makeNoise(seed + 102), c3 = makeNoise(seed + 103), c4 = makeNoise(seed + 104), c5 = makeNoise(seed + 105), c6 = makeNoise(seed + 106);
  const MIDDLE = [['snowy_tundra', 'snowy_tundra', 'snowy_tundra', 'snowy_taiga', 'taiga'], ['plains', 'plains', 'forest', 'taiga', 'giant_spruce_taiga'], ['flower_forest', 'plains', 'forest', 'birch_forest', 'dark_forest'], ['savanna', 'savanna', 'forest', 'jungle', 'jungle'], ['desert', 'desert', 'desert', 'desert', 'desert']];
  const MIDDLE_V = [['ice_spikes', 0, 'snowy_taiga', 0, 0], [0, 0, 0, 0, 'giant_tree_taiga'], ['sunflower_plains', 0, 0, 'tall_birch_forest', 0], [0, 0, 'plains', 'jungle_edge', 'bamboo_jungle'], [0, 0, 0, 0, 0]];
  const PLATEAU = [['snowy_tundra', 'snowy_tundra', 'snowy_tundra', 'snowy_taiga', 'snowy_taiga'], ['meadow', 'meadow', 'forest', 'taiga', 'giant_spruce_taiga'], ['meadow', 'meadow', 'meadow', 'meadow', 'dark_forest'], ['savanna_plateau', 'savanna_plateau', 'forest', 'forest', 'jungle'], ['badlands', 'badlands', 'badlands', 'wooded_badlands_plateau', 'wooded_badlands_plateau']];
  const OCEANS = [['deep_frozen_ocean', 'deep_cold_ocean', 'deep_ocean', 'deep_lukewarm_ocean', 'warm_ocean'], ['frozen_ocean', 'cold_ocean', 'ocean', 'lukewarm_ocean', 'warm_ocean']];
  const lerp = (a, b, t) => a + (b - a) * t, band = (v, th) => { let i = 0; while (i < th.length && v > th[i]) i++; return i; };
  function climate(wx, wz) {
    const qx = wx + c6.n2(wx / 180, wz / 180) * 30, qz = wz + c6.n2(wz / 180 + 50, wx / 180) * 30; // a little shift, as Java's offset noise does
    return { T: c1.fbm(qx / 2600, qz / 2600, 4) * 1.6, Hm: c2.fbm(qx / 2200, qz / 2200, 4) * 1.6, C: c3.fbm(qx / 1600, qz / 1600, 5) * 1.7 + 0.08, E: c4.fbm(qx / 1100, qz / 1100, 4) * 1.6, Wd: c5.fbm(qx / 700, qz / 700, 3) * 1.6 };
  }
  function column18(wx, wz) {
    const { T, Hm, C, E, Wd } = climate(wx, wz), PV = -(Math.abs(Math.abs(Wd) - 0.6667) - 0.3333) * 3; // peaks and valleys: -1 valley .. 1 peak
    const ti = band(T, [-0.45, -0.15, 0.2, 0.55]), hi = band(Hm, [-0.35, -0.1, 0.1, 0.3]);
    const hills = nD.fbm(wx / 130, wz / 130, 4), detail = nD.n2(wx / 28, wz / 28);
    // the ground: continentalness gives the coast and the inland rise, low erosion and high peaks/valleys the mountains
    const inland = smooth(-0.19, 0.25, C), far = smooth(0.1, 0.6, C);
    let base = C < -0.19 ? lerp(30, 58, smooth(-0.9, -0.19, C)) : lerp(60, 70, inland) + far * 14;
    base += hills * lerp(3, 10, inland) + detail * 1.2;
    const mtn = smooth(0.1, -0.6, E) * smooth(-0.05, 0.3, C); // eroded land stays low, uneroded inland rises
    const peak = smooth(-0.2, 0.9, PV), ridge = 1 - Math.abs(nM.n2(wx / 200, wz / 200)), jag = Math.abs(nX.n2(wx / 23, wz / 23)) + Math.abs(nD.n2(wx / 11, wz / 11)) * 0.4;
    let h = base + mtn * (25 + peak * (90 + ridge * ridge * 70) + jag * peak * 22) + smooth(-0.2, 0.3, E) * far * Math.max(0, PV) * 22;
    // rivers run in the valleys (low peaks/valleys) away from the mountains
    const river = C > -0.12 && PV < -0.82 && mtn < 0.5, rk = river ? smooth(-0.82, -0.95, PV) : 0;
    if (river) h = lerp(h, SEA - 3 + detail, rk);
    // swamps lie flat at the water's edge on highly eroded land
    const swampy = E > 0.55 && ti >= 1 && ti <= 3 && hi >= 2 && C > -0.15 && mtn < 0.2;
    if (swampy) h = lerp(h, SEA + 0.5 + detail * 0.8, 0.8);
    if (h > 180) h = 180 + 66 * Math.tanh((h - 180) / 66); // the highest peaks taper below the 250 the generator can hold, never flattened
    const mush = C < -0.85 ? smooth(0.3, 0.42, nX.n2(wx / 520 + 13.7, wz / 520 - 4.1)) : 0; // mushroom fields: rare islands far out at sea
    if (mush > 0) h = lerp(h, SEA + 3 + hills * 4, mush);
    h = Math.max(6, Math.min(CH0 - 6, Math.floor(h)));
    const K = BIOK; let key;
    if (mush > 0.5) key = h > SEA ? 'mushroom_fields' : 'mushroom_field_shore';
    else if (h < SEA - 1 && !(river && rk > 0.5)) key = OCEANS[h < 40 ? 0 : 1][ti];
    else if (river && rk > 0.5) key = ti === 0 ? 'frozen_river' : 'river';
    else if (h <= SEA + 2 && C < -0.09) key = ti === 0 ? 'snowy_beach' : E < -0.3 ? 'stone_shore' : ti === 4 ? 'desert' : 'beach';
    else if (h > 175 && mtn > 0.5) key = ti <= 2 ? (Wd < 0 ? 'jagged_peaks' : 'frozen_peaks') : ti === 3 ? 'stony_peaks' : 'badlands';
    else if (h > 135 && mtn > 0.35) key = ti <= 2 ? (hi <= 1 ? 'snowy_slopes' : 'grove') : PLATEAU[ti][hi];
    else if (swampy) key = 'swamp';
    else if (E > 0.45 && E < 0.55 && Wd > 0 && C > 0) key = ti === 0 ? 'snowy_tundra' : ti <= 2 ? (hi >= 2 ? 'wooded_mountains' : hi === 0 ? 'gravelly_mountains' : 'mountains') : 'shattered_savanna';
    else if (h > 95 && mtn > 0.2) key = PLATEAU[ti][hi];
    else if (ti === 4 && E < 0 && C > 0.1) key = hi >= 3 ? 'wooded_badlands_plateau' : Wd > 0.5 ? 'eroded_badlands' : 'badlands';
    else key = (Wd > 0 && MIDDLE_V[ti][hi]) || MIDDLE[ti][hi];
    let v = K[key]; if (v == null) v = K.plains;
    if (key === 'badlands' || key === 'wooded_badlands_plateau' || key === 'eroded_badlands') { if (h > 72) h = 72 + Math.round((h - 72) / 4) * 4; if (key === 'eroded_badlands') { const sp = Math.abs(nX.n2(wx / 14, wz / 14)) + Math.abs(nD.n2(wx / 7, wz / 7)) * 0.3; if (sp > 0.55) h = Math.min(CH0 - 6, h + Math.min(40, Math.floor((sp - 0.55) * 120))); } }
    if (key === 'shattered_savanna') h = Math.min(CH0 - 6, h + Math.floor(Math.max(0, nD.n2(wx / 9, wz / 9)) * 6));
    return [h, BB[v], v];
  }
  // version 4: Java 1.18's own climate noise and biome table (jClimateFor, JB_TABLE). The ground follows the same
  // climate the way Java's terrain splines do: continentalness sets the coast and how far inland rises, low erosion
  // lifts mountains (the peaks where the ridges peak), middle erosion plateaus, erosion 0.45-0.55 the windswept hills,
  // the highest erosion flat swamps, and the valleys of the ridges carve the rivers
  const JC = GENV >= 4 ? jClimateFor(seed) : null, JZS = GENV >= 4 ? sha256Long(seed) : 0n, JFID = new Map();
  const jFiddle = (x, y, z) => {
    const key = ((x + 2097152) * 4194304 + z + 2097152) * 2 + (y & 1); let f = JFID.get(key); if (f) return f;
    const X = BigInt(x), Y = BigInt(y), Z = BigInt(z), g = l => (Number(((l >> 24n) % 1024n + 1024n) % 1024n) / 1024 - 0.5) * 0.9;
    let l = lnext(JZS, X); l = lnext(l, Y); l = lnext(l, Z); l = lnext(l, X); l = lnext(l, Y); l = lnext(l, Z); const a = g(l); l = lnext(l, JZS); const b = g(l); l = lnext(l, JZS);
    f = [a, b, g(l)]; JFID.set(key, f); if (JFID.size > 40000) JFID.clear(); return f;
  };
  const jCell = (x, z) => { // BiomeManager's fuzzy zoom: which quart's biome a block shows (read at y 64)
    const i = x - 2, j = 62, k = z - 2, l = i >> 2, mm = j >> 2, nn = k >> 2, d = (i & 3) / 4, e = (j & 3) / 4, f = (k & 3) / 4; let best = 0, bd = Infinity;
    for (let p = 0; p < 8; p++) { const bx = (p & 4) === 0, by = (p & 2) === 0, bz = (p & 1) === 0, fd = jFiddle(bx ? l : l + 1, by ? mm : mm + 1, bz ? nn : nn + 1), h = (bx ? d : d - 1) + fd[0], t = (by ? e : e - 1) + fd[1], u = (bz ? f : f - 1) + fd[2], v = h * h + t * t + u * u; if (bd > v) { best = p; bd = v; } }
    return [(best & 4) === 0 ? l : l + 1, (best & 1) === 0 ? nn : nn + 1];
  };
  const JBASE = [[-1.05, 32], [-0.455, 40], [-0.19, 56], [-0.16, 61], [-0.11, 64], [0.03, 67], [0.3, 73], [1, 82]];
  const jBase = c => { if (c <= JBASE[0][0]) return JBASE[0][1]; for (let i = 1; i < JBASE.length; i++) if (c <= JBASE[i][0]) return lerp(JBASE[i - 1][1], JBASE[i][1], (c - JBASE[i - 1][0]) / (JBASE[i][0] - JBASE[i - 1][0])); return JBASE[JBASE.length - 1][1]; };
  function column184(wx, wz) {
    const qxf = (wx - 2) / 4, qzf = (wz - 2) / 4, qx = Math.floor(qxf), qz = Math.floor(qzf), tx = qxf - qx, tz = qzf - qz;
    const a = JC.at(qx, qz), b = JC.at(qx + 1, qz), c = JC.at(qx, qz + 1), d = JC.at(qx + 1, qz + 1), bl = k => (a[k] * (1 - tx) + b[k] * tx) * (1 - tz) + (c[k] * (1 - tx) + d[k] * tx) * tz;
    const C = bl('C'), E = bl('E'), Wd = bl('W'), T = bl('T'), PV = -(Math.abs(Math.abs(Wd) - 0.6667) - 0.3333) * 3;
    const hills = nD.fbm(wx / 130, wz / 130, 4), detail = nD.n2(wx / 28, wz / 28), ridge = 1 - Math.abs(nM.n2(wx / 200, wz / 200)), jag = Math.abs(nX.n2(wx / 23, wz / 23)) + Math.abs(nD.n2(wx / 11, wz / 11)) * 0.4;
    const inland = smooth(-0.11, 0.3, C);
    let h = jBase(C) + hills * lerp(2, 9, inland) + detail * 1.2;
    const mtn = smooth(-0.2, -0.78, E) * smooth(-0.11, 0.1, C), peak = smooth(0, 0.8, PV);
    h += mtn * (20 + peak * (100 + ridge * ridge * 60) + jag * peak * 20);
    h += smooth(-0.15, -0.35, E) * smooth(0.02, 0.25, C) * (1 - mtn) * 18; // plateaus
    const ws = smooth(0.43, 0.47, E) * smooth(0.57, 0.53, E) * smooth(-0.13, 0, C); h += ws * (12 + jag * 25 + Math.max(0, PV) * 20); // windswept hills
    const river = PV < -0.82 && C > -0.19 && !(C > 0.03 && E < -0.375), rk = river ? smooth(-0.82, -0.97, PV) : 0;
    if (river) h = lerp(h, SEA - 3 + detail, rk);
    if (E > 0.55 && C > -0.11 && T > -0.45) h = lerp(h, SEA + 0.5 + detail * 0.8, smooth(0.55, 0.6, E) * 0.85); // swamps lie flat at the water
    if (C < -1.03) h = lerp(h, SEA + 3 + hills * 3, smooth(-1.03, -1.1, C)); // mushroom fields: islands far out at sea
    if (h > 180) h = 180 + 66 * Math.tanh((h - 180) / 66);
    h = Math.max(6, Math.min(CH0 - 6, Math.floor(h)));
    const cell = jCell(wx, wz), q = JC.at(cell[0], cell[1]); let key = jBiomeKey(q);
    const ti = band(q.T, [-0.45, -0.15, 0.2, 0.55]);
    if (h < SEA - 1 && !/ocean|river|swamp|mushroom/.test(key)) key = OCEANS[h < 40 ? 0 : 1][ti]; // under the sea: the ocean of that climate
    else if (/ocean/.test(key) && h >= SEA) key = ti === 0 ? 'snowy_beach' : ti === 4 ? 'desert' : 'beach';
    let v = BIOK[key]; if (v == null) v = BIOK.plains;
    if (key === 'badlands' || key === 'wooded_badlands_plateau' || key === 'eroded_badlands') { if (h > 72) h = 72 + Math.round((h - 72) / 4) * 4; if (key === 'eroded_badlands') { const sp = Math.abs(nX.n2(wx / 14, wz / 14)) + Math.abs(nD.n2(wx / 7, wz / 7)) * 0.3; if (sp > 0.55) h = Math.min(CH0 - 6, h + Math.min(40, Math.floor((sp - 0.55) * 120))); } }
    return [h, BB[v], v];
  }
  // version 5: the ground as Java 1.18 shapes it. At every cell corner (4 blocks apart, as NoiseChunk does) the
  // TerrainShaper gives offset, factor and jaggedness from the climate there; the surface is where the density crosses
  // zero: depth = 1.5 - 3 (y + 64) / 384 + offset + jaggedness x halfNegative(jagged noise), with the 3D noise (here a
  // 2D stand-in) moving it up by 128 b / factor or down by 32 b / factor; between corners it is interpolated
  const JCH = new Map();
  const cornerH = (qx, qz) => {
    const key = qx * 1048576 + qz; let h = JCH.get(key); if (h != null) return h;
    const q = JC.at(qx, qz), t = TS(q.C, q.E, q.W), x = qx * 4, z = qz * 4, J = JC.jag(x, z), hn = J > 0 ? J : J / 2;
    const b = 0.18 * nD.fbm(x / 90, z / 90, 3) + 0.04 * nX.n2(x / 23, z / 23), f = Math.max(0.3, t.factor);
    h = (1.5 + t.offset + t.jaggedness * hn) * 128 - 64 + (b > 0 ? 128 * b / f : 32 * b / f);
    JCH.set(key, h); if (JCH.size > 80000) JCH.clear(); return h;
  };
  function column185(wx, wz) {
    const qx = Math.floor(wx / 4), qz = Math.floor(wz / 4), tx = (wx - qx * 4) / 4, tz = (wz - qz * 4) / 4;
    let h = (cornerH(qx, qz) * (1 - tx) + cornerH(qx + 1, qz) * tx) * (1 - tz) + (cornerH(qx, qz + 1) * (1 - tx) + cornerH(qx + 1, qz + 1) * tx) * tz;
    if (h > 230) h = 230 + 40 * Math.tanh((h - 230) / 40); // Java's top slide
    return jFinish(wx, wz, Math.max(6, Math.min(CH0 - 6, Math.floor(h))));
  }
  // the biome a block shows over ground of height h (the sea floor takes that climate's ocean), and the badlands' steps
  function jFinish(wx, wz, h) {
    const cell = jCell(wx, wz), q = JC.at(cell[0], cell[1]); let key = jBiomeKey(q);
    const ti = band(q.T, [-0.45, -0.15, 0.2, 0.55]);
    if (h < SEA - 1 && !/ocean|river|swamp|mushroom/.test(key)) key = OCEANS[h < 40 ? 0 : 1][ti];
    else if (/ocean/.test(key) && h >= SEA) key = ti === 0 ? 'snowy_beach' : ti === 4 ? 'desert' : 'beach';
    let v = BIOK[key]; if (v == null) v = BIOK.plains;
    if (key === 'badlands' || key === 'wooded_badlands_plateau' || key === 'eroded_badlands') { if (h > 72) h = 72 + Math.round((h - 72) / 4) * 4; if (key === 'eroded_badlands') { const sp = Math.abs(nX.n2(wx / 14, wz / 14)) + Math.abs(nD.n2(wx / 7, wz / 7)) * 0.3; if (sp > 0.55) h = Math.min(CH0 - 6, h + Math.min(40, Math.floor((sp - 0.55) * 120))); } }
    return [h, BB[v], v];
  }
  // version 6: the ground is Java's 3D density, not a height: at the corners of 4 x 8 x 4 cells (as NoiseChunk) the
  // sloped cheese 4 x quarterNegative((depth + jaggedness x halfNegative(jagged)) x factor) plus the 3D base noise, then
  // interpolated through each cell. Where the factor is low the 3D noise wins and the ground hangs over itself: cliffs,
  // overhangs and arches; where it is high the slopes stay smooth
  const JD = new Map(), DS3 = 33;
  const base3 = (x, y, z) => { let t = 0, a = 1, f = 1, s = 0; for (let o = 0; o < 3; o++) { t += nD.n3(x / 90 * f + o * 17.3, y / 32 * f, z / 90 * f - o * 9.1) * a; s += a; a *= 0.5; f *= 2; } return 0.55 * t / s + 0.08 * nX.n3(x / 23, y / 12, z / 23); };
  const cornerD = (qx, qz) => {
    const key = qx * 1048576 + qz; let d = JD.get(key); if (d) return d;
    const q = JC.at(qx, qz), t = TS(q.C, q.E, q.W), x = qx * 4, z = qz * 4, J = JC.jag(x, z), hn = J > 0 ? J : J / 2, f = Math.max(0.3, t.factor), dj = 1.5 + t.offset + t.jaggedness * hn;
    d = new Float32Array(DS3);
    for (let k = 0; k < DS3; k++) { const y = k * 8, v = (dj - (y + 64) / 128) * f, g = 4 * (v > 0 ? v : v / 4);
      d[k] = Math.abs(g) > 1.2 ? g : g + base3(x, y, z); } // far from the surface the noise can't flip it: skipped
    JD.set(key, d); if (JD.size > 60000) JD.clear(); return d;
  };
  const DCOL = new Float32Array(DS3), DROW = new Uint8Array(256);
  // which rows of the column at (wx, wz) are ground (out, 0..255, may be null); returns the height of the top block.
  // Bits of ground under 3 blocks thick with air below them are dropped: no specks floating in the sky
  function solid186(wx, wz, out) {
    const qx = Math.floor(wx / 4), qz = Math.floor(wz / 4), tx = (wx - qx * 4) / 4, tz = (wz - qz * 4) / 4, o = out || DROW;
    const a = cornerD(qx, qz), b = cornerD(qx + 1, qz), c = cornerD(qx, qz + 1), e = cornerD(qx + 1, qz + 1);
    for (let k = 0; k < DS3; k++) DCOL[k] = (a[k] * (1 - tx) + b[k] * tx) * (1 - tz) + (c[k] * (1 - tx) + e[k] * tx) * tz;
    let top = 6, run = 0;
    for (let y = CH0 - 1; y >= 0; y--) {
      let v = -1;
      if (y < 6) v = 1; else if (y <= CH0 - 6) { const k = y >> 3, f = (y & 7) / 8; v = DCOL[k] * (1 - f) + DCOL[k + 1] * f; if (y > 230) v -= (y - 230) / 20; } // Java's top slide
      if (v > 0) { o[y] = 1; run++; }
      else { o[y] = 0; if (run && run < 3) o.fill(0, y + 1, y + 1 + run); run = 0; }
    }
    for (let y = CH0 - 1; y > 6; y--) if (o[y]) { top = y; break; }
    return top;
  }
  function column186(wx, wz) { return jFinish(wx, wz, solid186(wx, wz, null)); }
  // the ground of a column for the chunk maker: rows, with the biome's own top (the badlands' steps) laid over them
  function solidCol(wx, wz, out) {
    const t = solid186(wx, wz, out), r = jFinish(wx, wz, t);
    if (r[0] > t) out.fill(1, t + 1, r[0] + 1); else if (r[0] < t) out.fill(0, r[0] + 1, t + 1);
    for (let y = r[0] + 1; y < CH0; y++) out[y] = 0;
    return r;
  }
  // column: [height, biome]
  function column(wx, wz) {
    if (GENV >= 6) return column186(wx, wz); // (7: the same ground, with Java's outpost rule)
    if (GENV >= 5) return column185(wx, wz);
    if (GENV >= 4) return column184(wx, wz);
    if (GENV >= 3) return column18(wx, wz);
    if (BM) return columnJ(wx, wz);
    const cont = nC.fbm(wx / 900, wz / 900, 4) * 1.6 + 0.12;
    const land = smooth(-0.22, 0.02, cont);
    const mRaw = nM.fbm(wx / 420, wz / 420, 3);
    const temp = nT.fbm(wx / 1100, wz / 1100, 3) * 1.6 + nX.n2(wx / 40, wz / 40) * 0.04;
    const mount = smooth(0.12, 0.5, mRaw) * smooth(0.0, 0.25, cont) * (1 - smooth(0.2, 0.44, temp)); // mountains belong to temperate and cold climates, never beside deserts (Java's climate groups)
    const ridge = 1 - Math.abs(nM.n2(wx / 160, wz / 160));
    const hills = nD.fbm(wx / 130, wz / 130, 4);
    const detail = nD.n2(wx / 28, wz / 28);
    const oceanH = 44 + hills * 8 + cont * 10;
    let landH = 66 + hills * 7 + detail * 1.5 + smooth(0.1, 0.4, cont) * 4 + mount * (28 + ridge * ridge * 64);
    let h = oceanH + (landH - oceanH) * land;
    const rv = Math.abs(nR.fbm(wx / 520, wz / 520, 3));
    let river = false;
    if (land > 0.6 && mount < 0.5 && rv < 0.05) { const k = 1 - rv / 0.05; h = h + (57 - h) * smooth(0, 0.65, k); river = rv < 0.03; }
    // mushroom fields: rare islands far out at sea
    const mush = nX.n2(wx / 640 + 13.7, wz / 640 - 4.1), mk = cont < -0.08 ? smooth(0.8, 0.88, mush) : 0; // about 0.2% of the world, as in Java
    if (mk > 0) h = h + (SEA + 3 + hills * 4 - h) * mk;
    h = Math.max(6, Math.min(CH0 - 6, Math.floor(h)));
    const hum = nH.fbm(wx / 900, wz / 900, 3) * 1.6;
    let b;
    if (h < SEA - 1) b = river ? BIO.RIVER : temp < -0.45 ? BIO.FROZEN_OCEAN : temp < -0.25 ? BIO.COLD_OCEAN : temp > 0.42 ? BIO.WARM_OCEAN : temp > 0.18 ? BIO.LUKEWARM_OCEAN : BIO.OCEAN;
    else if (river && h <= SEA) b = BIO.RIVER;
    else if (h <= SEA + 2 && cont < 0.2 && mount < 0.2) b = temp > 0.5 && hum < -0.1 ? BIO.DESERT : BIO.BEACH;
    else if (mount > 0.45) b = BIO.MOUNTAINS;
    else if (temp < -0.45) b = hum > 0.05 ? BIO.SNOWY_TAIGA : BIO.TUNDRA;
    else if (temp < -0.15) b = BIO.TAIGA;
    else if (temp > 0.45 && hum < 0.05) b = hum < -0.3 && nX.n2(wx / 500, wz / 500) > 0.15 ? BIO.BADLANDS : BIO.DESERT;
    else if (hum > 0.45 && temp > 0.1 && h <= SEA + 6) b = BIO.SWAMP;
    else if (temp > 0.3 && hum > 0.3) b = BIO.JUNGLE;
    else if (temp > 0.3 && hum < 0.2) b = BIO.SAVANNA;
    else if (hum > -0.22) { const f = nX.n2(wx / 300, wz / 300); b = f > 0.3 ? BIO.BIRCH : f < -0.4 ? BIO.DARK_FOREST : BIO.FOREST; } // forests are the commonest temperate land
    else b = BIO.PLAINS;
    if (mk > 0.5 && h >= SEA) b = BIO.MUSHROOM;
    else if (b === BIO.TUNDRA && nX.n2(wx / 420 + 31, wz / 420) > 0.35) b = BIO.ICE_SPIKES;
    else if (b === BIO.JUNGLE && nX.n2(wx / 380 + 91, wz / 380) > 0.3) b = BIO.BAMBOO_JUNGLE;
    else if (b === BIO.FOREST && nX.n2(wx / 320, wz / 320 + 57) > 0.4) b = BIO.FLOWER_FOREST;
    // ---- 1.17 variants: hills, mutated ("M") biomes, deep oceans, edges, plateaus and shores; v is what the world
    // records (F3, colours, adventuring time), b the base biome the rest of the generator works with ----
    const K = BIOK, hillN = nX.fbm(wx / 230 + 41.3, wz / 230 - 17.9, 2), mutN = nX.n2(wx / 260 + 77.1, wz / 260 - 33.7);
    const hill = hillN > 0.3, mut = mutN > 0.45, hillAdd = smooth(0.2, 0.45, hillN) * 16;
    const fade = smooth(SEA + 1, SEA + 7, h) * smooth(0.04, 0.12, rv); // no cliffs at shores and river banks
    let v = b, add = 0;
    switch (b) {
      case BIO.OCEAN: if (h < 42) v = K.deep_ocean; break;
      case BIO.FROZEN_OCEAN: if (h < 42) v = K.deep_frozen_ocean; break;
      case BIO.COLD_OCEAN: if (h < 42) v = K.deep_cold_ocean; break;
      case BIO.LUKEWARM_OCEAN: if (h < 42) v = K.deep_lukewarm_ocean; break; // (deep warm ocean exists but never generates in 1.17)
      case BIO.RIVER: if (temp < -0.45) v = K.frozen_river; break;
      case BIO.BEACH: if (temp < -0.45) v = K.snowy_beach; else if (mount > 0.05 || nX.n2(wx / 150 + 7.7, wz / 150) > 0.45) v = K.stone_shore; break;
      case BIO.PLAINS: if (mut) v = K.sunflower_plains; break;
      case BIO.DESERT: if (hill) { v = K.desert_hills; add = hillAdd; } else if (mut) v = K.desert_lakes; break;
      case BIO.MOUNTAINS: if (h <= SEA + 3) v = K.stone_shore; else if (mount < 0.5) v = K.mountain_edge; else if (mut) v = hill ? K.modified_gravelly_mountains : K.gravelly_mountains; else if (hum > 0.2) v = K.wooded_mountains; break;
      case BIO.TUNDRA: if (hill) { v = K.snowy_mountains; add = hillAdd * 1.6; } break;
      case BIO.SNOWY_TAIGA: if (mut) { v = K.snowy_taiga_mountains; add = hillAdd * 1.3; } else if (hill) { v = K.snowy_taiga_hills; add = hillAdd; } break;
      case BIO.TAIGA: {
        const giant = hum > 0.25 && nX.n2(wx / 340 - 61, wz / 340 + 23) > 0.05;
        if (giant) { v = mut ? (hill ? K.giant_spruce_taiga_hills : K.giant_spruce_taiga) : hill ? K.giant_tree_taiga_hills : K.giant_tree_taiga; if (hill) add = hillAdd; }
        else if (mut) { v = K.taiga_mountains; add = hillAdd * 1.3; } else if (hill) { v = K.taiga_hills; add = hillAdd; }
        break;
      }
      case BIO.FOREST: if (hill) { v = K.wooded_hills; add = hillAdd; } break;
      case BIO.BIRCH: if (mut) v = hill ? K.tall_birch_hills : K.tall_birch_forest; else if (hill) v = K.birch_forest_hills; if (hill) add = hillAdd; break;
      case BIO.DARK_FOREST: if (hill || mut) { v = K.dark_forest_hills; add = hillAdd * 0.8 + (mut ? 6 : 0); } break;
      case BIO.SWAMP: if (hill || mut) { v = K.swamp_hills; add = Math.min(hillAdd, 6) + (mut ? 3 : 0); } break;
      case BIO.JUNGLE: if (hum < 0.36) v = mut ? K.modified_jungle_edge : K.jungle_edge; else if (hill) { v = K.jungle_hills; add = hillAdd; } else if (mut) { v = K.modified_jungle; add = Math.abs(nD.n2(wx / 40, wz / 40)) * 10; } break;
      case BIO.BAMBOO_JUNGLE: if (hill) { v = K.bamboo_jungle_hills; add = hillAdd; } break;
      case BIO.SAVANNA: {
        const pk = smooth(0.15, 0.35, nX.n2(wx / 320 - 9.3, wz / 320 + 5.1));
        if (pk > 0.5) v = mut ? K.shattered_savanna_plateau : K.savanna_plateau; else if (mut) v = K.shattered_savanna;
        add = pk * Math.max(0, 94 + hills * 3 - h);
        if (mut) add += Math.pow(Math.abs(nD.n2(wx / 30, wz / 30)), 1.5) * 45 + Math.max(0, nD.n2(wx / 9, wz / 9)) * 6; // shattered: jagged peaks
        break;
      }
      case BIO.BADLANDS: {
        const pk = smooth(0.1, 0.3, nX.n2(wx / 300 + 19.7, wz / 300 - 3.3));
        if (pk > 0.5) v = hum > -0.45 ? (mut ? K.modified_wooded_badlands_plateau : K.wooded_badlands_plateau) : (mut ? K.modified_badlands_plateau : K.badlands_plateau);
        else if (mut) v = K.eroded_badlands;
        add = pk * Math.max(0, 96 - h); if (pk > 0 && pk < 1) add = Math.floor(add / 4) * 4; // terraced slopes up to the plateau
        if (v === K.eroded_badlands) { const sp = Math.abs(nX.n2(wx / 14, wz / 14)) + Math.abs(nD.n2(wx / 7, wz / 7)) * 0.3; if (sp > 0.55) add += Math.min(40, (sp - 0.55) * 120); } // hoodoos
        if (v === K.modified_badlands_plateau || v === K.modified_wooded_badlands_plateau) add -= Math.max(0, nD.n2(wx / 25, wz / 25)) * 14;
        break;
      }
      case BIO.MUSHROOM: if (h <= SEA + 1) v = K.mushroom_field_shore; break;
    }
    if (add > 0) h = Math.min(CH0 - 6, h + Math.floor(add * fade));
    return [h, b, v];
  }
  return { column, solidCol, nD, nX, biomes: BM, climate };
}
// Cave worms (MC-style carvers) are deterministic per origin chunk, so each origin's
// carve spheres are simulated once and cached; every chunk within 8 reuses them.
const caveCache = new Map();
function caveBlobs(seed, ox, oz) {
  const key = ox * 65536 + oz;
  let bl = caveCache.get(key);
  if (bl && bl.seed === seed) return bl.data;
  const out = [];
  function tunnel(r, px, py, pz, width, yaw, pitch, start, len, yScale) {
    const midBranch = r.int(len / 2) + len / 4; const steep = r.int(6) === 0;
    let dyaw = 0, dpitch = 0;
    for (let i = start; i < len; i++) {
      const rh = 1.5 + Math.sin(Math.PI * i / len) * width, rv = rh * yScale;
      const cp = Math.cos(pitch);
      px += Math.cos(yaw) * cp; py += Math.sin(pitch); pz += Math.sin(yaw) * cp;
      pitch *= steep ? 0.92 : 0.7; pitch += dpitch * 0.1; yaw += dyaw * 0.1;
      dpitch *= 0.9; dyaw *= 0.75; dpitch += (r() - r()) * r() * 2; dyaw += (r() - r()) * r() * 4;
      if (i === midBranch && width > 1 && yScale === 1) {
        tunnel(rng(hash32(seed, px | 0, pz | 0, i)), px, py, pz, r() * 0.5 + 0.5, yaw - Math.PI / 2, pitch / 3, i, len, 1);
        tunnel(rng(hash32(seed, pz | 0, px | 0, i + 7)), px, py, pz, r() * 0.5 + 0.5, yaw + Math.PI / 2, pitch / 3, i, len, 1);
        return;
      }
      if (r.int(4) === 0) continue;
      out.push(px, py, pz, rh, rv);
    }
  }
  const r = rng(hash32(seed, ox, oz, 2));
  if (r.int(7) === 0) {
    const n = r.int(r.int(r.int(15) + 1) + 1);
    for (let k = 0; k < n; k++) {
      const px = ox * 16 + r.int(16), py = r.int(r.int(120) + 8), pz = oz * 16 + r.int(16);
      let tun = 1;
      if (r.int(4) === 0) { out.push(px, py, pz, 1.5 + (1 + r() * 6) * 1.2, (1 + r() * 6) * 0.7); tun += r.int(4); }
      for (let t = 0; t < tun; t++) {
        let w = r() * 2 + r(); if (r.int(10) === 0) w *= r() * r() * 3 + 1;
        tunnel(rng(hash32(seed, ox * 31 + k, oz * 17 + t, 3)), px, py, pz, w, r() * Math.PI * 2, (r() - 0.5) / 4, 0, 112 - r.int(28), 1);
      }
    }
  }
  if (r.int(60) === 0) {
    const px = ox * 16 + r.int(16), py = 20 + r.int(30), pz = oz * 16 + r.int(16);
    tunnel(rng(hash32(seed, ox, oz, 4)), px, py, pz, (r() * 2 + r()) * 2, r() * Math.PI * 2, (r() - 0.5) / 4, 0, 90, 3);
  }
  const data = new Float32Array(out);
  if (caveCache.size > 4000) caveCache.delete(caveCache.keys().next().value);
  caveCache.set(key, { seed, data });
  return data;
}
const ORE_SWAP = { 13: 78, 12: 79, 14: 80, 11: 81, 16: 82, 17: 83, 15: 84 };
// ---------- structures ----------
// Every structure is a pure function of the seed, so each chunk stamps only the part
// of a structure that falls inside it and neighbouring chunks agree without talking.
function oreVein(blocks, R, id, size, y, repl) {
  const I = (x, y, z) => (y << 8) | (z << 4) | x;
  const x = R() * 16, z = R() * 16, a = R() * Math.PI, s8 = size / 8;
  const xa = x + Math.sin(a) * s8, xb = x - Math.sin(a) * s8, za = z + Math.cos(a) * s8, zb = z - Math.cos(a) * s8, ya = y + R.int(3) - 2, yb = y + R.int(3) - 2;
  for (let i = 0; i < size; i++) {
    const t = i / size, px = xa + (xb - xa) * t, py = ya + (yb - ya) * t, pz = za + (zb - za) * t, rr = ((Math.sin(Math.PI * t) + 1) * R() * size / 16 + 1) / 2, r2 = rr * rr;
    for (let bx = Math.max(0, Math.floor(px - rr)); bx <= Math.min(15, Math.floor(px + rr)); bx++)
      for (let by = Math.max(1, Math.floor(py - rr)); by <= Math.min(CH0 - 2, Math.floor(py + rr)); by++)
        for (let bz = Math.max(0, Math.floor(pz - rr)); bz <= Math.min(15, Math.floor(pz + rr)); bz++) {
          const dx = bx + .5 - px, dy = by + .5 - py, dz = bz + .5 - pz; if (dx * dx + dy * dy + dz * dz >= r2) continue;
          const i2 = I(bx, by, bz); if (blocks[i2] === repl) blocks[i2] = id;
        }
  }
}
// a stamp writes world coordinates into one chunk, ignoring everything outside it
function makeStamp(blocks, meta, x0, z0) {
  const st = (wx, y, wz, id, m) => { const x = wx - x0, z = wz - z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 0 || y >= CH0) return; const i = (y << 8) | (z << 4) | x; blocks[i] = id; meta[i] = m || 0; };
  st.get = (wx, y, wz) => { const x = wx - x0, z = wz - z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 0 || y >= CH0) return -1; return blocks[(y << 8) | (z << 4) | x]; };
  st.inside = (ax, az, bx, bz) => bx >= x0 && ax <= x0 + 15 && bz >= z0 && az <= z0 + 15;
  st.x0 = x0; st.z0 = z0;
  return st;
}
// ---- templates: layers bottom-up, rows north (front) to south, authored with the door facing north ----
const TPL = {
  house: { w: 5, d: 5, v: 1, L: [
    ['#####', '#####', '#####', '#####', '#####'],
    ['LPDPL', 'P...P', 'GB..G', 'Pbc.P', 'LPPPL'],
    ['LPdPL', 'PT..P', 'G...G', 'P...P', 'LPGPL'],
    ['LPPPL', 'P...P', 'P...P', 'P...P', 'LPPPL'],
    ['vvvvv', 'PPPPP', 'PPPPP', 'PPPPP', '^^^^^'],
    ['.....', 'vvvvv', 'PPPPP', '^^^^^', '.....'],
    ['.....', '.....', '_____', '.....', '.....']] },
  bighouse: { w: 7, d: 6, v: 2, L: [
    ['#######', '#######', '#######', '#######', '#######', '#######'],
    ['LPPDPPL', 'P.....P', 'G.....G', 'Pe...cP', 'PE...HP', 'LPPPPPL'],
    ['LPPdPPL', 'P.T.T.P', 'G.....G', 'P.....P', 'P.....P', 'LPGGGPL'],
    ['LPPPPPL', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'LPPPPPL'],
    ['vvvvvvv', 'P.....P', 'P.....P', 'P.....P', 'P.....P', '^^^^^^^'],
    ['.......', 'vvvvvvv', 'P.....P', 'P.....P', '^^^^^^^', '.......'],
    ['.......', '.......', 'vvvvvvv', '^^^^^^^', '.......', '.......']] },
  smith: { w: 7, d: 7, v: 1, prof: 'toolsmith', loot: 'smith', L: [
    ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    ['KKKDKKK', 'K.....K', 'Kf...XK', 'Kf...aK', 'K.....K', 'KH...cK', 'KKKKKKK'],
    ['KKKdKKK', 'K.T.T.K', 'G.....G', 'G.....G', 'K.....K', 'K.....K', 'KKGGGKK'],
    ['KKKKKKK', 'K.....K', 'K.....K', 'K.....K', 'K.....K', 'K.....K', 'KKKKKKK'],
    ['SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS']] },
  library: { w: 7, d: 9, v: 1, prof: 'librarian', L: [
    ['#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    ['LPPDPPL', 'P.....P', 'k.....k', 'k.....k', 'k.....k', 'k.....k', 'ke....k', 'PE...cP', 'LPPPPPL'],
    ['LPPdPPL', 'P.T.T.P', 'G.....G', 'k.....k', 'G.....G', 'k.....k', 'G.....G', 'P.....P', 'LPPPPPL'],
    ['LPPPPPL', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'LPPPPPL'],
    ['vvvvvvv', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', '^^^^^^^'],
    ['.......', 'vvvvvvv', 'P.....P', 'P.....P', 'P.....P', 'P.....P', 'P.....P', '^^^^^^^', '.......'],
    ['.......', '.......', 'vvvvvvv', 'vvvvvvv', '_______', '^^^^^^^', '^^^^^^^', '.......', '.......']] },
  farm: { w: 9, d: 7, v: 1, prof: 'farmer', L: [
    ['LLLLLLLLL', 'L=======L', 'L=======L', 'LwwwwwwwL', 'L=======L', 'L=======L', 'LLLLLLLLL'],
    ['.........', '.WWWWWWW.', '.WWWWWWW.', '.........', '.WWWWWWW.', '.WWWWWWW.', '.........']] },
  pen: { w: 7, d: 7, v: 1, prof: 'shepherd', animals: 'sheep', L: [
    ['ggggggg', 'ggggggg', 'ggggggg', 'ggggggg', 'ggggggg', 'ggggggg', 'ggggggg'],
    ['FFF.FFF', 'F.....F', 'F.....F', 'F..h..F', 'F.....F', 'F.....F', 'FFFFFFF'],
    ['.......', '.......', '.......', '.......', '.......', '.......', '.......']] },
  lamp: { w: 1, d: 1, L: [['#'], ['F'], ['F'], ['t']] },
  well: { w: 6, d: 6, base: -2, golem: 1, L: [
    ['      ', ' KKKK ', ' KKKK ', ' KKKK ', ' KKKK ', '      '],
    ['      ', ' KKKK ', ' KwwK ', ' KwwK ', ' KKKK ', '      '],
    ['pppppp', 'pKKKKp', 'pKwwKp', 'pKwwKp', 'pKKKKp', 'pppppp'],
    ['......', '.KKKK.', '.K..K.', '.K..K.', '.KKKK.', '......'],
    ['......', '.F..F.', '......', '......', '.F..F.', '......'],
    ['......', '.F..F.', '..!...', '......', '.F..F.', '......'],
    ['......', '.SSSS.', '.SSSS.', '.SSSS.', '.SSSS.', '......']] },
};
// style palettes per village biome: [floor, planks, log, stairs, fence, slab, wall]
const VSTYLE = {
  plains: { '#': 4, P: 5, L: 19, st: 113, F: 116, _: 109, K: 4, roof: 1 },
  taiga: { '#': 4, P: 6, L: 20, st: 113, F: 116, _: 109, K: 4, roof: 1 },
  snow: { '#': 4, P: 6, L: 20, st: 113, F: 116, _: 109, K: 4, roof: 1 },
  desert: { '#': 26, P: 26, L: 26, st: 0, F: 116, _: 111, K: 26, roof: 0 },
};
const VPROF = ['farmer', 'librarian', 'armorer', 'toolsmith', 'weaponsmith', 'butcher', 'cleric', 'fletcher', 'shepherd', 'mason', 'leatherworker', 'cartographer', 'fisherman'];
const LOOT = {
  smith: [['iron_horse_armor', 1], ['iron_ingot', 5], ['bread', 3], ['apple', 3], ['iron_pickaxe', 1], ['iron_sword', 1], ['iron_helmet', 1], ['iron_chestplate', 1], ['obsidian', 6], ['oak_sapling', 5], ['diamond', 2], ['gold_ingot', 3]],
  house_old: [['bread', 4], ['apple', 3], ['wheat', 7], ['wheat_seeds', 5], ['emerald', 2], ['coal', 4], ['torch', 6], ['oak_sapling', 2], ['potato', 0], ['honeycomb', 3], ['candle', 2]],
  house: [['bread', 4], ['apple', 5], ['wheat', 7], ['wheat_seeds', 5], ['emerald', 4], ['coal', 4], ['torch', 6], ['oak_sapling', 2], ['potato', 7], ['gold_nugget', 3], ['dandelion', 1], ['poppy', 1], ['book', 1], ['feather', 1]], // (Java's village house chests: 3-8 of these)
  stronghold: [['music_disc_otherside', 1, 0.15], ['golden_horse_armor', 1], ['diamond_horse_armor', 1], ['ender_pearl', 1], ['iron_ingot', 5], ['gold_ingot', 3], ['redstone', 9], ['bread', 3], ['apple', 3], ['iron_pickaxe', 1], ['iron_sword', 1], ['diamond', 3], ['saddle', 1], ['golden_apple', 1], ['book', 3]],
  end_city: [['golden_horse_armor', 1], ['diamond_horse_armor', 1], ['diamond', 3], ['iron_ingot', 7], ['gold_ingot', 7], ['emerald', 6], ['saddle', 1], ['diamond_sword', 1], ['diamond_chestplate', 1], ['diamond_pickaxe', 1], ['iron_helmet', 1], ['ender_pearl', 3]],
  mineshaft: [['rail', 8], ['torch', 8], ['bread', 3], ['iron_ingot', 4], ['gold_ingot', 3], ['redstone', 8], ['lapis_lazuli', 8], ['coal', 8], ['diamond', 2], ['melon_seeds', 4], ['pumpkin_seeds', 4], ['beetroot_seeds', 4], ['golden_apple', 1], ['name_tag', 1], ['powered_rail', 4], ['activator_rail', 4], ['detector_rail', 4], ['glow_berries', 6], ['iron_pickaxe', 1]],
  outpost: [['crossbow', 1], ['arrow', 9], ['wheat', 7], ['potato', 4], ['carrot', 4], ['dark_oak_log', 3], ['iron_ingot', 3], ['string', 6], ['experience_bottle', 2], ['tripwire_hook', 2]],
  desert_pyramid: [['bone', 6], ['rotten_flesh', 7], ['gunpowder', 5], ['sand', 8], ['string', 8], ['spider_eye', 3], ['gold_ingot', 5], ['iron_ingot', 5], ['emerald', 3], ['diamond', 2], ['saddle', 1], ['golden_apple', 1], ['enchanted_golden_apple', 1], ['iron_horse_armor', 1], ['golden_horse_armor', 1], ['diamond_horse_armor', 1]],
  jungle_temple: [['bone', 6], ['rotten_flesh', 7], ['gold_ingot', 5], ['iron_ingot', 5], ['emerald', 3], ['diamond', 2], ['saddle', 1], ['iron_horse_armor', 1], ['golden_horse_armor', 1], ['diamond_horse_armor', 1], ['bamboo', 4]],
  mansion: [['lead', 2], ['gold_ingot', 4], ['bread', 4], ['wheat', 4], ['coal', 4], ['redstone', 4], ['beetroot_seeds', 4], ['melon_seeds', 4], ['pumpkin_seeds', 4], ['iron_ingot', 4], ['bucket', 1], ['golden_apple', 1], ['diamond_hoe', 1], ['diamond_chestplate', 1], ['music_disc_13', 1], ['music_disc_cat', 1], ['name_tag', 1], ['chainmail_chestplate', 1], ['enchanted_golden_apple', 1]],
  ruined_portal: [['obsidian', 2], ['flint', 4], ['iron_nugget', 9], ['flint_and_steel', 1], ['fire_charge', 1], ['golden_apple', 1], ['gold_nugget', 18], ['golden_sword', 1], ['golden_axe', 1], ['golden_hoe', 1], ['golden_shovel', 1], ['golden_pickaxe', 1], ['golden_boots', 1], ['golden_chestplate', 1], ['golden_helmet', 1], ['golden_leggings', 1], ['glistering_melon_slice', 6], ['golden_carrot', 6], ['gold_ingot', 6], ['clock', 1], ['bell', 1], ['enchanted_golden_apple', 1], ['gold_block', 1]],
  bastion: [['gold_ingot', 6], ['gold_nugget', 12], ['crying_obsidian', 5], ['gilded_blackstone', 5], ['chain', 6], ['magma_cream', 6], ['golden_carrot', 9], ['cooked_porkchop', 5], ['crossbow', 1], ['arrow', 12], ['iron_nugget', 9], ['lodestone', 1], ['obsidian', 6], ['string', 6], ['leather', 3], ['golden_boots', 1], ['golden_sword', 1], ['netherite_scrap', 1], ['music_disc_pigstep', 1]],
  bastion_treasure: [['netherite_ingot', 1], ['ancient_debris', 2], ['netherite_scrap', 2], ['diamond', 4], ['gold_block', 3], ['gold_ingot', 9], ['enchanted_golden_apple', 1], ['diamond_sword', 1], ['diamond_chestplate', 1], ['diamond_helmet', 1], ['crying_obsidian', 6]],
  igloo: [['apple', 3], ['coal', 4], ['gold_nugget', 3], ['stone_axe', 1], ['rotten_flesh', 3], ['emerald', 1], ['wheat', 3]],
  ship_supply: [['paper', 8], ['potato', 6], ['carrot', 6], ['wheat', 10], ['coal', 6], ['rotten_flesh', 8], ['gunpowder', 5], ['pumpkin', 3], ['leather_helmet', 1], ['leather_boots', 1], ['tnt', 2], ['moss_block', 4], ['poisonous_potato', 4], ['experience_bottle', 0]],
  ship_map: [['paper', 8], ['compass', 1], ['feather', 5], ['book', 2], ['clock', 1], ['map', 1]],
  ship_treasure: [['iron_ingot', 5], ['gold_ingot', 5], ['emerald', 5], ['diamond', 1], ['experience_bottle', 3], ['iron_nugget', 8], ['gold_nugget', 8], ['lapis_lazuli', 8]],
  buried_treasure: [['iron_ingot', 4], ['gold_ingot', 4], ['tnt', 2], ['emerald', 6], ['diamond', 2], ['prismarine_crystals', 5], ['cooked_cod', 4], ['cooked_salmon', 4], ['leather_chestplate', 1], ['iron_sword', 1]],
  ruin_small: [['coal', 4], ['stone_axe', 1], ['rotten_flesh', 5], ['emerald', 1], ['wheat', 3], ['gold_nugget', 3], ['fishing_rod', 1], ['leather_chestplate', 1], ['golden_helmet', 1]],
  ruin_big: [['coal', 4], ['gold_ingot', 3], ['emerald', 2], ['golden_apple', 1], ['wheat', 4], ['fishing_rod', 1], ['leather_chestplate', 1], ['golden_helmet', 1], ['buried_treasure_map', 1]],
  fortress: [['golden_horse_armor', 1], ['diamond_horse_armor', 1], ['diamond', 3], ['iron_ingot', 5], ['gold_ingot', 3], ['golden_sword', 1], ['golden_chestplate', 1], ['flint_and_steel', 1], ['nether_wart', 7], ['saddle', 1], ['obsidian', 4]],
};
// the game's own tables stand in for Java's; with the player's client.jar converted, a structure's chest rolls the real
// loot table instead (the same one Java uses for that chest)
const VANILLA_LOOT = { desert_pyramid: 'desert_pyramid', jungle_temple: 'jungle_temple', stronghold: 'stronghold_corridor', stronghold_library: 'stronghold_library', stronghold_crossing: 'stronghold_crossing',
  mineshaft: 'abandoned_mineshaft', outpost: 'pillager_outpost', buried_treasure: 'buried_treasure', ship_supply: 'shipwreck_supply', ship_treasure: 'shipwreck_treasure', ship_map: 'shipwreck_map',
  ruin_big: 'underwater_ruin_big', ruin_small: 'underwater_ruin_small', igloo: 'igloo_chest', mansion: 'woodland_mansion', ruined_portal: 'ruined_portal', bastion_treasure: 'bastion_treasure', bastion: 'bastion_other',
  fortress: 'nether_bridge', end_city: 'end_city_treasure', dungeon: 'simple_dungeon', jungle_dispenser: 'jungle_temple_dispenser' };
function rollLoot(R, kind, n) { if (LEGACY.loot && kind === 'house') kind = 'house_old'; const vn = VANILLA_LOOT[kind] && 'chests/' + VANILLA_LOOT[kind]; if (vn && STRUCTS && STRUCTS.loot && STRUCTS.loot[vn]) return rollVanillaLoot(R, vn);
  if (!LOOT[kind]) kind = kind.startsWith('stronghold') ? 'stronghold' : kind; if (!LOOT[kind]) return [];
  const pool = LOOT[kind], out = []; out.table = kind; /* which table it came from: the bastion advancement reads it */ for (let k = 0; k < n; k++) { const [it, mx, p] = pool[R.int(pool.length)]; if (mx && !(p && R() > p)) out.push([R.int(27), it, 1 + R.int(mx)]); } return out; } // (a third number: a rare item's chance when picked)
// template cell -> world offset and facing for rotation r (quarter turns clockwise: front north -> east -> south -> west)
function tplPos(t, tx, tz, r) { return r === 0 ? [tx, tz] : r === 1 ? [t.d - 1 - tz, tx] : r === 2 ? [t.w - 1 - tx, t.d - 1 - tz] : [tz, t.w - 1 - tx]; }
function stampTemplate(st, t, ox, oy, oz, r, sty, R, tiles, piece) {
  const fw = r & 1 ? t.d : t.w, fd = r & 1 ? t.w : t.d, base = t.base || 0;
  if (!st.inside(ox, oz, ox + fw - 1, oz + fd - 1)) return;
  const rf = f => (f + r) & 3, roofL = t.L.findIndex(l => l.some(row => row.includes('v')));
  // foundation under the footprint and clearing above it
  if (!t.base) for (let tz = 0; tz < t.d; tz++) for (let tx = 0; tx < t.w; tx++) {
    if (t.L[0][tz][tx] === ' ') continue;
    const [dx, dz] = tplPos(t, tx, tz, r), wx = ox + dx, wz = oz + dz;
    for (let y = oy - 1; y > oy - 9; y--) { const b = st.get(wx, y, wz); if (b < 0 || (b && b !== 27 && !REPL[b])) break; st(wx, y, wz, t === TPL.farm ? 3 : sty['#']); }
    for (let y = oy + t.L.length; y < oy + t.L.length + 6; y++) { const b = st.get(wx, y, wz); if (b > 0) st(wx, y, wz, 0); }
  }
  for (let ly = 0; ly < t.L.length; ly++) {
    const y = oy + base + ly, rows = t.L[ly];
    for (let tz = 0; tz < t.d; tz++) for (let tx = 0; tx < t.w; tx++) {
      let ch = rows[tz][tx]; if (ch === ' ') continue;
      if (!sty.roof && roofL > 0 && ly > roofL) ch = '.'; // desert houses have flat roofs
      const [dx, dz] = tplPos(t, tx, tz, r), wx = ox + dx, wz = oz + dz;
      if (st.get(wx, y, wz) < 0) continue;
      let id = 0, m = 0;
      switch (ch) {
        case '.': id = 0; break;
        case '#': case 'P': case 'K': case 'F': case '_': id = sty[ch]; if (ch === '_') m = 0; break;
        case 'L': id = sty.L; break;
        case 'G': id = 117; break;
        case 'D': id = 96; m = rf(0); break;
        case 'd': id = 96; m = rf(0) | 8; break;
        case 'B': id = 95; m = rf(2); break;
        case 'b': id = 95; m = rf(2) | 4; break;
        case 'E': id = 95; m = rf(0); break;
        case 'e': id = 95; m = rf(0) | 4; break;
        case 'T': id = 45; m = rf(0) + 1; break;
        case 't': id = 45; break;
        case 'c': id = 41; break;
        case 'f': id = 42; m = rf(1); break;
        case 'H': id = 44; m = rf(2); tiles.push({ t: 'chest', i: (y << 8) | ((wz & 15) << 4) | (wx & 15), loot: rollLoot(R, t.loot || 'house', LEGACY.loot ? 3 + R.int(4) : 3 + R.int(6)) }); break;
        case 'X': id = 133; break;
        case 'a': id = 132; m = rf(1); break;
        case 'k': id = 47; break;
        case 'h': id = 112; break;
        case 'w': id = 27; break;
        case '=': id = 57; m = 7; break;
        case 'W': id = 58; m = R.int(8); break;
        case 'S': id = 110; break;
        case 'p': { const b = st.get(wx, y, wz); id = b === 27 ? sty.P : 134; break; }
        case 'g': id = 2; break;
        case '!': id = 1056; m = 1; break; // bell hanging from the roof
        case 'v': case '^': if (!sty.roof) { id = ly === roofL ? sty.P : 0; break; } id = sty.st; m = rf(ch === 'v' ? 2 : 0); break;
        default: continue;
      }
      st(wx, y, wz, id, m);
    }
  }
  // villagers, golems and animals spawn when the chunk holding the piece's centre loads
  const [cxo, czo] = tplPos(t, t.w >> 1, t.d >> 1, r), sx = ox + cxo, sz = oz + czo;
  if (st.get(sx, oy + 1, sz) >= 0) {
    const i = ((oy + 1) << 8) | ((sz & 15) << 4) | (sx & 15);
    for (let k = 0; k < (t.v || 0); k++) tiles.push({ t: 'mob', i, mob: 'villager', vtype: piece.vt, prof: t.prof || VPROF[R.int(VPROF.length)] });
    if (t.golem) tiles.push({ t: 'mob', i: ((oy + 1) << 8) | (((sz + 3) & 15) << 4) | (sx & 15), mob: 'iron_golem' });
    if (t.animals) for (let k = 0; k < 3; k++) tiles.push({ t: 'mob', i, mob: t.animals });
  }
}
// ---- villages ----
const VREG = 32; // Java: one try per 32x32 chunks, at least 8 apart
const villageCache = new Map();
let VILLAGE_BIOMES = null;
function villageAt(seed, G, rx, rz) {
  const key = seed + ':' + rx + ':' + rz; if (villageCache.has(key)) return villageCache.get(key);
  let v = null;
  const r = rng(hash32(seed, rx, rz, 31));
  {
    const vx = (rx * VREG + r.int(VREG - 8)) * 16 + 8, vz = (rz * VREG + r.int(VREG - 8)) * 16 + 8;
    const [h, b, bv] = G.column(vx, vz);
    const VB = VILLAGE_BIOMES || (VILLAGE_BIOMES = new Set(['plains', 'meadow', 'desert', 'savanna', 'taiga', 'snowy_tundra'].map(k => BIOK[k]))); // 1.17: not on hills, plateaus or shattered savannas
    const vt = !VB.has(bv) ? null : b === BIO.PLAINS ? 'plains' : b === BIO.DESERT ? 'desert' : b === BIO.TAIGA ? 'taiga' : b === BIO.TUNDRA || b === BIO.SNOWY_TAIGA ? 'snow' : b === BIO.SAVANNA && STRUCTS ? 'savanna' : null;
    if (vt && STRUCTS && h > SEA && h < 110) { // Mojang's village pieces, grown by jigsaw (2% are zombie villages)
      const jt = vt === 'snow' ? 'snowy' : vt, zombie = r() < 0.02, planks = { plains: 'oak', desert: 'smooth_sandstone_slab', savanna: 'acacia', snowy: 'spruce', taiga: 'spruce' }[jt];
      const jig = assembleJigsaw(G, seed, 'village/' + jt + (zombie ? '/zombie' : '') + '/town_centers', 6, vx, vz, true, true).map(p => ({ ...p, beard: true, vtype: vt, planks: planks.endsWith('slab') ? 'birch' : planks, zombie }));
      if (jig.length) { const bb = jig.reduce((a, p) => [Math.min(a[0], p.box[0]), Math.min(a[1], p.box[2]), Math.max(a[2], p.box[3]), Math.max(a[3], p.box[5])], [vx, vz, vx, vz]); v = { x: vx, z: vz, y: h, vt, jig, roads: [], pieces: [], core: bb, bb }; }
    } else if (vt && h > SEA && h < 110) {
      v = { x: vx, z: vz, y: h, vt, sty: VSTYLE[vt], roads: [], pieces: [] };
      const occ = [[vx - 3, vz - 3, vx + 2, vz + 2]];
      const free = (a) => !occ.some(o => a[0] <= o[2] + 1 && a[2] >= o[0] - 1 && a[1] <= o[3] + 1 && a[3] >= o[1] - 1);
      v.pieces.push({ t: 'well', x: vx - 3, z: vz - 3, y: h, r: 0 });
      const kinds = ['house', 'house', 'bighouse', 'farm', 'farm', 'smith', 'library', 'house', 'pen', 'bighouse', 'house', 'farm'];
      DIRS.forEach(([dx, , dz], a) => {
        const len = 14 + r.int(18);
        const x0 = Math.min(vx + dx * 3, vx + dx * (3 + len)), x1 = Math.max(vx + dx * 3, vx + dx * (3 + len));
        const z0 = Math.min(vz + dz * 3, vz + dz * (3 + len)), z1 = Math.max(vz + dz * 3, vz + dz * (3 + len));
        v.roads.push(dx ? [x0, vz - 1, x1, vz + 1] : [vx - 1, z0, vx + 1, z1]);
        for (let s = 7; s + 3 <= len + 3; s += 7 + r.int(3)) for (const side of [1, -1]) {
          if (r() < 0.12) continue;
          const kind = kinds[r.int(kinds.length)], t = TPL[kind];
          const px = -dz * side, pz = dx * side; // perpendicular, away from the road
          const front = DIRS.findIndex(d => d[0] === -px && d[2] === -pz), fw = front & 1 ? t.d : t.w, fd = front & 1 ? t.w : t.d;
          const cx = vx + dx * s + px * (3 + ((front & 1 ? fw : fd) >> 1)), cz = vz + dz * s + pz * (3 + ((front & 1 ? fw : fd) >> 1));
          const ax = cx - (fw >> 1), az = cz - (fd >> 1), box = [ax, az, ax + fw - 1, az + fd - 1];
          if (!free(box)) continue;
          const [ph] = G.column(cx, cz); if (ph <= SEA || Math.abs(ph - h) > 10) continue;
          occ.push(box); v.pieces.push({ t: kind, x: ax, z: az, y: ph, r: front });
          if (r() < 0.5) { const lx = vx + dx * (s - 3) + px * 2, lz = vz + dz * (s - 3) + pz * 2, lb = [lx, lz, lx, lz]; if (free(lb)) { const [lh] = G.column(lx, lz); if (lh > SEA) { occ.push(lb); v.pieces.push({ t: 'lamp', x: lx, z: lz, y: lh, r: 0 }); } } }
        }
      });
      v.core = occ.reduce((a, o) => [Math.min(a[0], o[0] - 3), Math.min(a[1], o[1] - 3), Math.max(a[2], o[2] + 3), Math.max(a[3], o[3] + 3)], [vx, vz, vx, vz]);
      for (const rd of v.roads) v.core = [Math.min(v.core[0], rd[0]), Math.min(v.core[1], rd[1]), Math.max(v.core[2], rd[2]), Math.max(v.core[3], rd[3])];
      v.bb = occ.reduce((a, o) => [Math.min(a[0], o[0]), Math.min(a[1], o[1]), Math.max(a[2], o[2]), Math.max(a[3], o[3])], [vx, vz, vx, vz]);
      v.bb = [Math.min(v.bb[0], vx - 32), Math.min(v.bb[1], vz - 32), Math.max(v.bb[2], vx + 32), Math.max(v.bb[3], vz + 32)];
    }
  }
  if (villageCache.size > 64) villageCache.clear();
  villageCache.set(key, v); return v;
}
function villagesNear(seed, G, cx, cz) {
  const out = [], rx = Math.floor(cx / VREG), rz = Math.floor(cz / VREG);
  for (let a = rx - 1; a <= rx + 1; a++) for (let b = rz - 1; b <= rz + 1; b++) { const v = villageAt(seed, G, a, b); if (v && v.bb[2] >= cx * 16 - 2 && v.bb[0] <= cx * 16 + 17 && v.bb[3] >= cz * 16 - 2 && v.bb[1] <= cz * 16 + 17) out.push(v); }
  return out;
}
function stampVillage(v, st, blocks, meta, hgt, x0, z0, R, tiles) {
  const I = (x, y, z) => (y << 8) | (z << 4) | x;
  for (const [ax, az, bx, bz] of v.roads) for (let wz = Math.max(az, z0); wz <= Math.min(bz, z0 + 15); wz++) for (let wx = Math.max(ax, x0); wx <= Math.min(bx, x0 + 15); wx++) {
    const x = wx - x0, z = wz - z0; let h = hgt[(z + 1) * 18 + x + 1];
    while (h > 1 && !blocks[I(x, h, z)]) h--;
    const b = blocks[I(x, h, z)];
    if (b === 27) blocks[I(x, h, z)] = v.sty.P; else if (b === 2 || b === 3 || b === 9 || b === 10 || b === 26 || b === 1 || b === 50) blocks[I(x, h, z)] = 134;
    for (let y = h + 1; y < h + 4; y++) { const a = blocks[I(x, y, z)]; if (a && (REPL[a] || a === 51)) { blocks[I(x, y, z)] = 0; meta[I(x, y, z)] = 0; } }
  }
  for (const p of v.pieces) { const t = TPL[p.t]; stampTemplate(st, t, p.x, p.y, p.z, p.r, v.sty, R, tiles, { vt: v.vt }); }
}
// ---- strongholds: three per world on a ring, like Java's first ring but closer ----
// Java's ring placement: 128 strongholds; 3 in the first ring (1280-2816 blocks out), then 6, 10, 15, 21, 28, 36, 9
const SH_CACHE = new Map();
function strongholdsOf(seed) {
  if (SH_CACHE.has(seed)) return SH_CACHE.get(seed);
  const r = rng(hash32(seed, 77, 3, 9)), out = [], DIST = 32, COUNT = 128;
  let angle = r() * Math.PI * 2, ring = 0, inRing = 0, spread = 3;
  for (let i = 0; i < COUNT; i++) {
    const d = 4 * DIST + DIST * ring * 6 + (r() - 0.5) * DIST * 2.5; // chunks
    out.push([Math.round(Math.cos(angle) * d) * 16 + 8, 30, Math.round(Math.sin(angle) * d) * 16 + 8]);
    angle += Math.PI * 2 / spread;
    if (++inRing === spread) { ring++; inRing = 0; spread += Math.floor(2 * spread / (ring + 1)); spread = Math.min(spread, COUNT - i - 1); angle += r() * Math.PI * 2; }
  }
  SH_CACHE.set(seed, out); return out;
}
// ---- pillager outposts: a dark oak watchtower in open biomes, tried in 60% of the 24-chunk regions, kept away
// from villages; pillagers are spawned around it (tiles of type 'mob', and outpostSpawn on the main thread) ----
const OREG = 24, OP_CACHE = new Map();
function outpostAt(seed, G, rx, rz) {
  const key = seed + ':' + rx + ',' + rz; if (OP_CACHE.has(key)) return OP_CACHE.get(key);
  const r = rng(hash32(seed, rx, rz, 71)); let out = null;
  if (r() < 0.6) {
    const cx = rx * OREG + 4 + r.int(OREG - 8), cz = rz * OREG + 4 + r.int(OREG - 8), x = cx * 16 + 8, z = cz * 16 + 8, [h, b] = G.column(x, z);
    // Java 1.18's outpost biomes: desert, plains, savanna, snowy plains, taiga, and the new mountains (meadow, grove,
    // snowy slopes, the three peaks)
    const bk = BIOMES[G.column(x, z)[2]][8], J = GENV >= 7, okB = b === BIO.PLAINS || b === BIO.DESERT || b === BIO.SAVANNA || b === BIO.TAIGA || b === BIO.TUNDRA || b === BIO.SNOWY_TAIGA || (J && /^(meadow|grove|snowy_slopes|jagged_peaks|frozen_peaks|stony_peaks)$/.test(bk)); // (worlds made before generator 7 keep their outposts as they were: no half outposts at the edge of what was explored)
    // as Java: no outpost where a village starts within 10 chunks either way (the same square Java checks)
    let nearVillage = false;
    const RR = J ? 10 : 12; for (let i = Math.floor((cx - RR) / VREG); i <= Math.floor((cx + RR) / VREG) && !nearVillage; i++) for (let j = Math.floor((cz - RR) / VREG); j <= Math.floor((cz + RR) / VREG); j++) { const v = villageAt(seed, G, i, j); if (v && (J ? Math.abs((v.x >> 4) - cx) <= 10 && Math.abs((v.z >> 4) - cz) <= 10 : Math.hypot(v.x - x, v.z - z) < 200)) { nearVillage = true; break; } }
    if (okB && h > SEA + 1 && h < (J ? CH0 - 40 : 100) && !nearVillage) out = { x, y: h, z, seed: r.int(1 << 30) };
  }
  OP_CACHE.set(key, out); return out;
}
function stampOutposts(seed, G, st, cx, cz, tiles) {
  const rx = Math.floor(cx / OREG), rz = Math.floor(cz / OREG);
  for (let i = rx - 1; i <= rx + 1; i++) for (let j = rz - 1; j <= rz + 1; j++) {
    const o = outpostAt(seed, G, i, j); if (!o) continue;
    if (STRUCTS) { // Mojang's outpost: the base plate, the watchtower and its feature plates, grown by jigsaw; pillagers on the tower
      const ps = assembleJigsaw(G, seed, 'pillager_outpost/base_plate', 7, o.x, o.z, true, true), r2 = rng(o.seed), tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
      for (const p of ps) stampPiece(st, G, { ...p, beard: true }, tiles, null, r2, cx * 16, cz * 16);
      const tw = ps.find(p => p.path.includes('watchtower')); if (tw) { const top = tw.box[4], mx = (tw.box[0] + tw.box[3]) >> 1, mz = (tw.box[2] + tw.box[5]) >> 1; for (const [dx, dy, dz] of [[0, -top + tw.box[1] + 1, -4], [2, -top + tw.box[1] + 1, 3], [0, -4, 0], [1, -4, 1]]) if (st.get(mx + dx, top + dy, mz + dz) >= 0) tiles.push({ t: 'mob', i: tl(mx + dx, top + dy, mz + dz), mob: 'pillager' }); }
      continue;
    }
    if (!st.inside(o.x - 5, o.z - 5, o.x + 13, o.z + 5)) continue;
    const { x: ox, y: y0, z: oz } = o, r = rng(o.seed), LOG = BID.dark_oak_log, PLK = BID.dark_oak_planks, tile = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const x = ox + dx, z = oz + dz, edge = Math.abs(dx) === 3 || Math.abs(dz) === 3, corner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
      for (let y = y0 - 4; y <= y0; y++) st(x, y, z, BID.cobblestone);
      for (let y = y0 + 1; y <= y0 + 14; y++) {
        const fl = (y - y0) % 5 === 0, win = !corner && (dx === 0 || dz === 0) && (y - y0) % 5 === 3;
        if (edge) st(x, y, z, corner ? LOG : win ? 0 : PLK);
        else st(x, y, z, fl && !(dx === 2 && dz === 0) ? PLK : 0);
      }
    }
    for (let y = y0 + 1; y <= y0 + 15; y++) st(ox + 2, y, oz, BID.ladder, 1);
    st(ox, y0 + 1, oz - 3, 0); st(ox, y0 + 2, oz - 3, 0); // doorway
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
      const x = ox + dx, z = oz + dz, rim = Math.abs(dx) === 4 || Math.abs(dz) === 4;
      if (!(dx === 2 && dz === 0)) st(x, y0 + 15, z, PLK);
      for (let y = y0 + 16; y <= y0 + 19; y++) st(x, y, z, 0);
      if (rim) st(x, y0 + 16, z, 116);
      if (Math.abs(dx) <= 3 && Math.abs(dz) <= 3) st(x, y0 + 20, z, PLK);
      if (Math.abs(dx) === 3 && Math.abs(dz) === 3) for (let y = y0 + 16; y <= y0 + 19; y++) st(x, y, z, LOG);
    }
    st(ox - 2, y0 + 16, oz + 2, 44, 2); if (st.get(ox - 2, y0 + 16, oz + 2) >= 0) tiles.push({ t: 'chest', i: tile(ox - 2, y0 + 16, oz + 2), loot: rollLoot(r, 'outpost', 6) });
    for (const [dx, dy, dz] of [[0, 1, -5], [3, 1, -5], [0, 16, 0], [-2, 16, -2]]) if (st.get(ox + dx, y0 + dy, oz + dz) >= 0) tiles.push({ t: 'mob', i: tile(ox + dx, y0 + dy, oz + dz), mob: 'pillager' });
    if (hash32(seed, i, j, 81) % 2 === 0) { // a dark oak cage beside the tower with an iron golem shut in it
      const cx0 = ox + 11, cz0 = oz;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        const x = cx0 + dx, z = cz0 + dz, edge = Math.abs(dx) === 2 || Math.abs(dz) === 2, corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
        for (let y = y0 - 3; y <= y0; y++) st(x, y, z, BID.cobblestone);
        for (let y = y0 + 1; y <= y0 + 3; y++) st(x, y, z, corner ? LOG : edge ? 116 : 0);
        st(x, y0 + 4, z, PLK); for (let y = y0 + 5; y <= y0 + 6; y++) st(x, y, z, 0);
      }
      if (st.get(cx0, y0 + 1, cz0) >= 0) tiles.push({ t: 'mob', i: tile(cx0, y0 + 1, cz0), mob: 'iron_golem' });
    }
  }
}
// ---------- the sea: kelp forests, seagrass meadows, coral reefs, icebergs ----------
function oceanDecor(seed, blocks, meta, biome, x0, z0, R) {
  const I = (x, y, z) => (y << 8) | (z << 4) | x, WATER = 27;
  const reef = makeNoise(seed + 9);
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const b = biome[z * 16 + x]; if (!isOceanBio(b) && b !== BIO.RIVER) continue;
    let y = SEA; while (y > 2 && blocks[I(x, y, z)] === WATER) y--;
    const fl = blocks[I(x, y, z)], depth = SEA - y; if (depth < 2 || !OPQ[fl]) continue;
    const wx = x0 + x, wz = z0 + z, v = R(), patch = reef.n2(wx / 24, wz / 24);
    if (b === BIO.WARM_OCEAN && patch > 0.15 && depth >= 3) { // coral reef: coral blocks with corals, fans and sea pickles on top
      const c = Math.floor((reef.n2(wx / 6, wz / 6) + 1) * 2.5) % 5, hgt = 1 + (R() < 0.4 ? 1 : 0) + (R() < 0.15 ? 1 : 0);
      let top = y; for (let k = 1; k <= hgt && top + 1 < SEA - 1; k++) { top++; blocks[I(x, top, z)] = 1077; meta[I(x, top, z)] = c; }
      if (top + 1 < SEA) { const r2 = R(), ab = I(x, top + 1, z); if (r2 < 0.35) { blocks[ab] = 1075; meta[ab] = R.int(5) | 16; } else if (r2 < 0.6) { blocks[ab] = 1076; meta[ab] = R.int(5) | 16; } else if (r2 < 0.66) { blocks[ab] = 1078; meta[ab] = R.int(4) | 16; } }
      continue;
    }
    if ((b === BIO.OCEAN || b === BIO.LUKEWARM_OCEAN || b === BIO.COLD_OCEAN) && patch < -0.25 && v < 0.35 && depth >= 4) { // kelp forest
      const n = Math.min(depth - 2, 2 + R.int(depth));
      for (let k = 1; k < n; k++) blocks[I(x, y + k, z)] = 1072;
      blocks[I(x, y + n, z)] = 1071; meta[I(x, y + n, z)] = R.int(20);
      continue;
    }
    if (b === BIO.FROZEN_OCEAN) continue;
    if (v < 0.3) { blocks[I(x, y + 1, z)] = 1073; }
    else if (v < 0.36 && depth >= 3) { blocks[I(x, y + 1, z)] = 1074; blocks[I(x, y + 2, z)] = 1074; meta[I(x, y + 2, z)] = 8; }
    else if (b === BIO.WARM_OCEAN && v < 0.38) { blocks[I(x, y + 1, z)] = 1078; meta[I(x, y + 1, z)] = R.int(4) | 16; }
  }
  // icebergs in frozen oceans: packed ice with a blue ice core, mostly under water
  if (biome[8 * 16 + 8] === BIO.FROZEN_OCEAN && R() < 0.04) {
    const r = 3 + R.int(4), H = 6 + R.int(9);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 8, z - 8) + R() * 0.8; if (d > r) continue;
      const k = Math.pow(1 - d / r, 1.3), top = SEA + Math.floor(H * k), bot = SEA - Math.floor(H * k * 0.7) - 1;
      for (let y = bot; y <= top; y++) { const i = I(x, y, z); if (blocks[i] === WATER || blocks[i] === 52 || blocks[i] === 0) blocks[i] = d < r * 0.3 && y < top - 1 ? 207 : 206; }
    }
  }
}
// ---------- ocean structures: shipwrecks, buried treasure, ocean ruins, ocean monuments ----------
const OCREG = 24, ORREG = 20, MOREG = 32, OS_CACHE = new Map();
function regionPick(seed, rx, rz, salt, reg, margin) { const r = rng(hash32(seed, rx, rz, salt)); return { r, cx: rx * reg + margin + r.int(reg - margin * 2), cz: rz * reg + margin + r.int(reg - margin * 2) }; }
function oceanSite(seed, G, kind, rx, rz) {
  const key = seed + kind + rx + ',' + rz; if (OS_CACHE.has(key)) return OS_CACHE.get(key);
  let out = null;
  if (kind === 's') { const { r, cx, cz } = regionPick(seed, rx, rz, 51, OCREG, 2); if (r() < 0.8) { const x = cx * 16 + 8, z = cz * 16 + 8, [h, b] = G.column(x, z); if ((isOceanBio(b) && h < SEA - 4) || (b === BIO.BEACH && r() < 0.2)) out = { x, z, h, b, beached: b === BIO.BEACH, ax: r.int(2), dir: r.int(2) ? 1 : -1, wood: [BID.oak_planks, BID.spruce_planks, BID.dark_oak_planks][r.int(3)], log: [BID.oak_log, BID.spruce_log, BID.dark_oak_log][r.int(3)], seed: r.int(1 << 30) }; } }
  if (kind === 'r') { const { r, cx, cz } = regionPick(seed, rx, rz, 53, ORREG, 2); if (r() < 0.75) { const x = cx * 16 + 8, z = cz * 16 + 8, [h, b] = G.column(x, z); if (isOceanBio(b) && h < SEA - 3 && b !== BIO.FROZEN_OCEAN) out = { x, z, b, warm: b === BIO.WARM_OCEAN || b === BIO.LUKEWARM_OCEAN, big: r() < 0.3, extra: r.int(4), seed: r.int(1 << 30) }; } }
  if (kind === 'm') { const { r, cx, cz } = regionPick(seed, rx, rz, 57, MOREG, 4); if (r() < 0.7) { const x = cx * 16 + 8, z = cz * 16 + 8; let ok = true; for (const [dx, dz] of [[0, 0], [-29, -29], [29, -29], [-29, 29], [29, 29], [0, -29], [0, 29]]) { const [h, b] = G.column(x + dx, z + dz); if (!isOceanBio(b) || h > SEA - 15) { ok = false; break; } } if (ok) out = { x, z, seed: r.int(1 << 30) }; } }
  OS_CACHE.set(key, out); return out;
}
const monumentAt = (seed, G, rx, rz) => oceanSite(seed, G, 'm', rx, rz);
// buried treasure: one in a hundred beach chunks has a chest under the sand at block (9, 9)
function treasureAt(seed, G, cx, cz) {
  if (hash32(seed, cx, cz, 93) % 100 !== 0) return null;
  const x = cx * 16 + 9, z = cz * 16 + 9, [h, b] = G.column(x, z);
  return b === BIO.BEACH ? [x, h - 1, z] : null;
}
function stampOceanStructures(seed, G, st, blocks, cx, cz, tiles) {
  const WATER = 27, tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
  const floorY = (x, z) => { const [h] = G.column(x, z); return h; };
  const chest = (x, y, z, f, loot) => { const wet = st.get(x, y, z) === WATER || (y < SEA && st.get(x, y + 1, z) === WATER); st(x, y, z, 44, f | (wet ? 16 : 0)); if (st.get(x, y, z) >= 0) tiles.push({ t: 'chest', i: tl(x, y, z), loot }); };
  const fillW = (x, y, z) => st(x, y, z, y <= SEA ? WATER : 0);
  // buried treasure
  const tr = treasureAt(seed, G, cx, cz);
  if (tr) { const r = rng(hash32(seed, cx, cz, 94)), l0 = rollLoot(r, 'buried_treasure', 5), loot = l0.some(l => l[1] === 'heart_of_the_sea') ? l0 : l0.filter(l => l[0] !== 13); if (loot !== l0) loot.push([13, 'heart_of_the_sea', 1]); chest(tr[0], tr[1], tr[2], r.int(4), loot); }
  // shipwrecks (about 20 x 7 blocks, partly broken; supply, map and treasure chests)
  for (let rx = Math.floor((cx - 2) / OCREG); rx <= Math.floor((cx + 2) / OCREG); rx++) for (let rz = Math.floor((cz - 2) / OCREG); rz <= Math.floor((cz + 2) / OCREG); rz++) {
    const s = oceanSite(seed, G, 's', rx, rz); if (!s || !st.inside(s.x - 12, s.z - 12, s.x + 12, s.z + 12)) continue;
    if (STRUCTS && STRUCTS.t['shipwreck/with_mast']) { // Mojang's shipwrecks: one of 20 hulls, resting on the sea floor (or half buried on a beach)
      const r = rng(s.seed), BEACHED = ['with_mast', 'sideways_full', 'sideways_fronthalf', 'sideways_backhalf', 'rightsideup_full', 'rightsideup_fronthalf', 'rightsideup_backhalf', 'with_mast_degraded', 'rightsideup_full_degraded', 'rightsideup_fronthalf_degraded', 'rightsideup_backhalf_degraded'];
      const ALL = Object.keys(STRUCTS.t).filter(k => k.startsWith('shipwreck/')).map(k => k.slice(10)), name = 'shipwreck/' + (s.beached ? BEACHED : ALL)[r.int((s.beached ? BEACHED : ALL).length)], t = STRUCTS.t[name]; if (!t) continue;
      const ox = s.x - 4, oz = s.z - 15, rot = r.int(4); let sum = 0, mn = 999, n = 0;
      for (let a = 0; a < t.s[0]; a += 3) for (let b = 0; b < t.s[2]; b += 3) { const [dx, dz] = tplXZp(a, b, rot, 4, 15), h = G.column(ox + dx, oz + dz)[0] + 1; sum += h; mn = Math.min(mn, h); n++; }
      const y = s.beached ? mn - (t.s[1] >> 1) - r.int(3) : Math.round(sum / n);
      stampSingle(st, name, ox, y, oz, rot, tiles, r, { pivot: [4, 15], ignoreAir: true });
      continue;
    }
    const r = rng(s.seed), L = 20, y0 = s.h, P = s.wood, LG = s.log;
    const at = (u, w) => { const uu = (u - L / 2) * s.dir; return s.ax ? [s.x + uu, s.z + w] : [s.x + w, s.z + uu]; };
    const hw = u => u < 2 ? 1 : u < 5 ? 2 : u > L - 3 ? 2 : 3, broken = (u, v) => { const k = hash32(s.seed, u, v, 7) % 100; return k < 12 || (u > L * 0.6 && v >= 3 && k < 45); };
    for (let u = 0; u < L; u++) {
      const w0 = hw(u);
      for (let v = 0; v <= 8; v++) for (let w = -w0; w <= w0; w++) { const [x, z] = at(u, w); fillW(x, y0 + v, z); }
      for (let w = -w0 + 1; w <= w0 - 1; w++) { const [x, z] = at(u, w); if (!broken(u, w + 20)) st(x, y0, z, P); }
      for (let v = 1; v <= 3; v++) for (const w of [-w0, w0]) { const [x, z] = at(u, w); if (!broken(u, v * 10 + w)) st(x, y0 + v, z, P); }
      if (u >= 2 && u <= L - 3 && u !== Math.floor(L / 2)) for (let w = -w0; w <= w0; w++) { const [x, z] = at(u, w); if (!broken(u, 40 + w)) st(x, y0 + 4, z, P); }
      if (u >= L - 6 && u <= L - 2) for (let v = 5; v <= 7; v++) for (let w = -2; w <= 2; w++) { const edge = Math.abs(w) === 2 || u === L - 6 || u === L - 2; if (!edge || broken(u, 60 + v * 5 + w) || (u === L - 6 && w === 0 && v < 7)) continue; const [x, z] = at(u, w); st(x, y0 + v, z, P); }
      if (u >= L - 6 && u <= L - 2) for (let w = -2; w <= 2; w++) { const [x, z] = at(u, w); if (!broken(u, 90 + w)) st(x, y0 + 8, z, P); }
    }
    const [mx, mz] = at(Math.floor(L / 2) - 3, 0); for (let v = 1; v <= 12; v++) if (!(v > 8 && broken(3, v))) st(mx, y0 + v, mz, LG);
    { const [x, z] = at(2, 0); chest(x, y0 + 1, z, 0, rollLoot(r, 'ship_supply', 5)); }
    { const [x, z] = at(Math.floor(L / 2) + 1, 0); chest(x, y0 + 1, z, 1, rollLoot(r, 'ship_treasure', 5)); }
    { const [x, z] = at(L - 4, 0); const l0 = rollLoot(r, 'ship_map', 3), has = l0.some(l => l[3] && l[3].map), loot = has ? l0 : l0.filter(l => l[0] !== 13); if (!has) loot.push([13, 'buried_treasure_map', 1]); chest(x, y0 + 5, z, 2, loot); }
  }
  // ocean ruins: stone brick (cold) or sandstone (warm) walls on the sea floor, a chest and drowned
  for (let rx = Math.floor((cx - 2) / ORREG); rx <= Math.floor((cx + 2) / ORREG); rx++) for (let rz = Math.floor((cz - 2) / ORREG); rz <= Math.floor((cz + 2) / ORREG); rz++) {
    const o = oceanSite(seed, G, 'r', rx, rz); if (!o || !st.inside(o.x - 24, o.z - 24, o.x + 24, o.z + 24)) continue;
    const r = rng(o.seed), ruins = [[o.x, o.z, o.big]];
    for (let k = 0; k < o.extra; k++) { const a = r() * Math.PI * 2, d = 9 + r() * 10; ruins.push([Math.round(o.x + Math.cos(a) * d), Math.round(o.z + Math.sin(a) * d), false]); }
    if (STRUCTS && STRUCTS.t['underwater_ruin/brick_1']) { // Mojang's ruins: warm sandstone or cold stone brick sets, a big one with small ones around, 10% of blocks gone
      const set = o.warm ? 'warm' : ['brick', 'cracked', 'mossy'][o.seed % 3];
      ruins.forEach(([rx2, rz2, big], ri) => {
        const rr = rng(hash32(o.seed, ri, 5, 9)), list = Object.keys(STRUCTS.t).filter(k => k.startsWith('underwater_ruin/' + (big ? 'big_' : '') + set + '_')); if (!list.length) return;
        const name = list[rr.int(list.length)], t = STRUCTS.t[name], rot = rr.int(4);
        let mn = 999; for (const [a, b] of [[0, 0], [t.s[0] - 1, 0], [0, t.s[2] - 1], [t.s[0] - 1, t.s[2] - 1]]) { const [dx, dz] = tplXZ(a, b, rot); mn = Math.min(mn, G.column(rx2 + dx, rz2 + dz)[0]); }
        stampSingle(st, name, rx2, mn, rz2, rot, tiles, rr, { ignoreAir: true, loot: big ? 'chests/underwater_ruin_big' : 'chests/underwater_ruin_small', proc: (s2, x, y, z) => hash32(x, y, z, 991) % 10 < (big ? 1 : 2) && !/chest|structure/.test(s2) ? null : s2 });
      });
      continue;
    }
    const mat = k => o.warm ? [26, 26, 200, 200][k] : [90, 171, 172, 90][k], matM = k => o.warm ? [0, 0, 4, 5][k] : 0;
    ruins.forEach(([rx2, rz2, big], ri) => {
      if (!st.inside(rx2 - 7, rz2 - 7, rx2 + 7, rz2 + 7)) return;
      const n = big ? 5 : 2 + (hash32(o.seed, ri, 0, 3) % 2), y0 = floorY(rx2, rz2);
      for (let dx = -n; dx <= n; dx++) for (let dz = -n; dz <= n; dz++) {
        const x = rx2 + dx, z = rz2 + dz, wall = Math.abs(dx) === n || Math.abs(dz) === n, pillar = big && (Math.abs(dx) % 3 === 0) && (Math.abs(dz) % 3 === 0);
        const k = hash32(o.seed, x, z, ri) % 100, fy = floorY(x, z), top = wall || pillar ? 1 + (k % (big ? 6 : 4)) : 0;
        if (k < 15) continue; // gaps
        st(x, Math.min(fy, y0), z, mat(k % 4), matM(k % 4));
        for (let y = 1; y <= top; y++) if (y0 + y < SEA - 1) st(x, y0 + y, z, mat((k + y) % 4), matM((k + y) % 4));
        if (big && !wall && !pillar && Math.abs(dx) < n - 1 && Math.abs(dz) < n - 1 && k > 90) st(x, y0 + 5, z, mat(0), matM(0));
      }
      chest(rx2, y0 + 1, rz2, ri & 3, rollLoot(r, big ? 'ruin_big' : 'ruin_small', big ? 5 : 3));
      if (st.get(rx2 + 1, y0 + 1, rz2) >= 0) tiles.push({ t: 'mob', i: tl(rx2 + 1, y0 + 1, rz2), mob: 'drowned' });
    });
  }
  // ocean monuments: a prismarine fortress of 58 x 58 on the deep sea floor, three elder guardians and a gold core
  for (let rx = Math.floor((cx - 3) / MOREG); rx <= Math.floor((cx + 3) / MOREG); rx++) for (let rz = Math.floor((cz - 3) / MOREG); rz <= Math.floor((cz + 3) / MOREG); rz++) {
    const m = oceanSite(seed, G, 'm', rx, rz); if (!m || !st.inside(m.x - 29, m.z - 29, m.x + 29, m.z + 29)) continue;
    stampMonument(st, m, tiles, tl);
  }
}
// Ocean monument, after vanilla's procedural layout: a 58 x 58 prismarine building whose floor sits at y 39 on a
// foundation filled down to the sea bed. Front: an entrance hall between two wings, each wing an elder guardian's
// chamber. Behind: a grid of 8 x 5 x 8 rooms (6 x 4 cells on the two lower levels, 4 x 3 on the top level) joined by a
// random spanning tree of doorways and shafts from the entrance, some cells merged into double rooms (double-height
// rooms hold the wet sponges), the 2 x 2 x 2 core with its eight gold blocks in the middle, and the penthouse with the
// third elder guardian on the roof. The layout is built once per monument and copied into each chunk it touches.
const MON_CACHE = new Map(), MSX = 58, MSY = 24, MYB = 39;
function monumentLayout(m) {
  if (MON_CACHE.has(m.seed)) return MON_CACHE.get(m.seed);
  const r = rng(m.seed), KEEP = 0xffff, BL = new Uint16Array(MSX * MSX * MSY).fill(KEEP), ML = new Uint8Array(MSX * MSX * MSY), mobs = [];
  const PR = [209, 0], PB = [200, 11], DP = [200, 12], SL = [210, 0], W = [27, 0], GOLD = [61, 0], SP = [212, 0];
  const put = (x, y, z, [id, mm]) => { if (x < 0 || z < 0 || x >= MSX || z >= MSX || y < 0 || y >= MSY) return; const i = (y * MSX + z) * MSX + x; BL[i] = id; ML[i] = mm; };
  const box = (x0, y0, z0, x1, y1, z1, b) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, b); };
  const shell = (x0, y0, z0, x1, y1, z1, b) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1 || y === y0 || y === y1) put(x, y, z, typeof b === 'function' ? b(x, y, z) : b); };
  // the whole footprint is water above a lantern-studded brick floor
  box(0, 1, 0, MSX - 1, MSY - 1, MSX - 1, W);
  for (let z = 0; z < MSX; z++) for (let x = 0; x < MSX; x++) put(x, 0, z, x % 8 === 4 && z % 8 === 4 ? SL : PB);
  const wallMat = (x, y, z) => y % 5 === 0 ? DP : y % 5 === 3 && (x + z) % 4 === 0 ? SL : PB;
  // ---- wings and entrance hall (front, z 0..21) ----
  for (const [x0, x1] of [[0, 21], [36, 57]]) {
    shell(x0, 0, 0, x1, 10, 21, wallMat);
    for (let k = 1; k <= 3; k++) shell(x0 + k * 2, 10 + k, k * 2, x1 - k * 2, 10 + k, 21 - k * 2, k === 3 ? DP : PR); // stepped roof
    box(x0 + 1, 1, 1, x1 - 1, 9, 20, W);
    const cx = (x0 + x1) >> 1, cz = 10;
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { box(cx + dx, 1, cz + dz, cx + dx + 1, 7, cz + dz + 1, DP); put(cx + dx, 8, cz + dz, SL); put(cx + dx + 1, 8, cz + dz + 1, SL); }
    box(cx - 2, 1, cz - 2, cx + 3, 1, cz + 3, DP); put(cx, 1, cz, SL); put(cx + 1, 1, cz + 1, SL);
    mobs.push([cx, 5, cz, 'elder_guardian']);
    box(x0 === 0 ? 8 : 45, 1, 21, x0 === 0 ? 11 : 48, 3, 21, W); // door into the room grid
    box(x0 === 0 ? 21 : 36, 2, 9, x0 === 0 ? 21 : 36, 4, 12, W); // window into the entrance hall
  }
  shell(22, 0, 0, 35, 10, 21, wallMat); box(23, 1, 1, 34, 9, 20, W);
  for (let k = 1; k <= 2; k++) shell(22 + k * 2, 10 + k, k * 2, 35 - k * 2, 10 + k, 21 - k * 2, k === 2 ? DP : PR);
  box(27, 1, 0, 30, 6, 0, W); put(26, 7, 0, SL); put(31, 7, 0, SL); box(27, 7, 0, 30, 7, 0, DP); // the arched front door
  for (let z = 4; z <= 18; z += 4) for (const x of [25, 32]) box(x, 1, z, x, 9, z, PR); // pillars down the hall
  box(27, 1, 21, 30, 3, 21, W);
  // ---- the room grid ----
  const GX = 6, GZ = 4, GY = 3, cellOk = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < GX && j < GZ && k < GY && (k < 2 || (i >= 1 && i <= 4 && j <= 2));
  const isCore = (i, j, k) => i >= 2 && i <= 3 && j >= 1 && j <= 2 && k <= 1, idx = (i, j, k) => (k * GZ + j) * GX + i;
  const cx0 = i => 4 + i * 8, cz0 = j => 21 + j * 8, cy0 = k => k * 5;
  const open = new Set(), link = (a, b) => open.add(a < b ? a + ',' + b : b + ',' + a), linked = (a, b) => open.has(a < b ? a + ',' + b : b + ',' + a);
  const NB6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  // spanning tree from the entrance cells
  const seen = new Uint8Array(GX * GZ * GY), stack = [[2, 0, 0], [3, 0, 0], [0, 0, 0], [5, 0, 0]]; for (const [i, j, k] of stack) seen[idx(i, j, k)] = 1;
  while (stack.length) {
    const top = stack[stack.length - 1], [i, j, k] = top, opts = NB6.map(([a, b, c]) => [i + a, j + b, k + c]).filter(([a, b, c]) => cellOk(a, b, c) && !isCore(a, b, c) && !seen[idx(a, b, c)]);
    if (!opts.length) { stack.pop(); continue; }
    const n = opts[r.int(opts.length)]; seen[idx(...n)] = 1; link(idx(i, j, k), idx(...n)); stack.push(n);
  }
  // a few extra doorways, and one way into the core
  for (let k = 0; k < GY; k++) for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) for (const [a, b, c] of [[1, 0, 0], [0, 0, 1], [0, 1, 0]]) {
    if (!cellOk(i, j, k) || !cellOk(i + a, j + c, k + b) || isCore(i, j, k) || isCore(i + a, j + c, k + b)) continue;
    if (r() < 0.1) link(idx(i, j, k), idx(i + a, j + c, k + b));
  }
  const coreDoors = [[1, 1, 0, 2, 1, 0], [4, 2, 0, 3, 2, 0], [2, 0, 1, 2, 1, 1], [3, 3, 1, 3, 2, 1]], cd = coreDoors[r.int(4)]; link(idx(cd[0], cd[1], cd[2]), idx(cd[3], cd[4], cd[5]));
  // merged rooms: the wall (or floor) between two cells is left out
  const merged = new Set(), mergedWith = new Int16Array(GX * GZ * GY).fill(-1), spongeRoom = new Set();
  for (let k = 0; k < GY; k++) for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const a = idx(i, j, k); if (!cellOk(i, j, k) || isCore(i, j, k) || mergedWith[a] >= 0) continue;
    const roll = r(), cand = roll < 0.22 ? [i + 1, j, k] : roll < 0.4 ? [i, j + 1, k] : roll < 0.55 ? [i, j, k + 1] : null;
    if (!cand || !cellOk(...cand) || isCore(...cand) || mergedWith[idx(...cand)] >= 0) continue;
    const b = idx(...cand); mergedWith[a] = b; mergedWith[b] = a; merged.add(a + ',' + b); link(a, b);
    if (cand[2] > k && r() < 0.6) spongeRoom.add(b);
  }
  const isMerged = (a, b) => merged.has(a < b ? a + ',' + b : b + ',' + a);
  for (let k = 0; k < GY; k++) for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    if (!cellOk(i, j, k) || isCore(i, j, k)) continue;
    const x0 = cx0(i), z0 = cz0(j), y0 = cy0(k), me = idx(i, j, k), outer = (x, y, z) => wallMat(x, y, z);
    // walls on each side: outer walls where the grid ends, doorways or nothing toward linked / merged neighbours
    for (const [a, b, c] of NB6) {
      const n = [i + a, j + b, k + c], nOk = cellOk(...n), ni = nOk ? idx(...n) : -1;
      if (nOk && isMerged(me, ni)) continue;
      const door = nOk && linked(me, ni), mat = nOk ? PB : null;
      if (c) { // floor / ceiling
        const y = c > 0 ? y0 + 5 : y0; if (c < 0 && k === 0) continue;
        for (let z = z0; z <= z0 + 8; z++) for (let x = x0; x <= x0 + 8; x++) put(x, y, z, door && x >= x0 + 3 && x <= x0 + 5 && z >= z0 + 3 && z <= z0 + 5 ? W : !nOk && c > 0 ? (x === x0 || x === x0 + 8 || z === z0 || z === z0 + 8 ? DP : PR) : PB);
        continue;
      }
      const wx = a > 0 ? x0 + 8 : a < 0 ? x0 : -1, wz = b > 0 ? z0 + 8 : b < 0 ? z0 : -1;
      for (let y = y0; y <= y0 + 5; y++) for (let t = 0; t <= 8; t++) {
        const x = wx >= 0 ? wx : x0 + t, z = wz >= 0 ? wz : z0 + t;
        if (door && t >= 3 && t <= 5 && y >= y0 + 1 && y <= y0 + 3) { put(x, y, z, W); continue; }
        if (!nOk && j === 0 && b < 0 && k === 0) continue; // the front wall is the wings' and hall's back wall
        put(x, y, z, mat || outer(x, y, z));
      }
    }
    // furnishings: corner pillars with a lantern, a centre column, or a sponge-lined ceiling in double-height rooms
    const kind = spongeRoom.has(me) ? 'sponge' : (hash32(m.seed, i, j, k) % 3);
    if (kind === 'sponge') { for (let z = z0 + 1; z <= z0 + 7; z++) for (let x = x0 + 1; x <= x0 + 7; x++) if (r() < 0.35) put(x, y0 + 4, z, SP); }
    else if (kind === 0) { for (const [dx, dz] of [[1, 1], [7, 1], [1, 7], [7, 7]]) box(x0 + dx, y0 + 1, z0 + dz, x0 + dx, y0 + 4, z0 + dz, PR); put(x0 + 4, y0 + 4, z0 + 4, SL); }
    else if (kind === 1) { box(x0 + 4, y0 + 1, z0 + 4, x0 + 4, y0 + 3, z0 + 4, PB); put(x0 + 4, y0 + 4, z0 + 4, SL); }
    if (hash32(m.seed, i, j, k + 7) % 3 === 0) mobs.push([x0 + 2, y0 + 2, z0 + 2, 'guardian']);
  }
  // the core: dark prismarine walls and pillars around the eight gold blocks
  const X0 = cx0(2), X1 = cx0(4), Z0 = cz0(1), Z1 = cz0(3);
  shell(X0, 0, Z0, X1, 10, Z1, DP); box(X0 + 1, 1, Z0 + 1, X1 - 1, 9, Z1 - 1, W);
  for (const [dx, dz] of [[3, 3], [13, 3], [3, 13], [13, 13]]) { box(X0 + dx, 1, Z0 + dz, X0 + dx, 9, Z0 + dz, DP); put(X0 + dx, 5, Z0 + dz, SL); }
  box(X0 + 7, 4, Z0 + 7, X0 + 8, 5, Z0 + 8, GOLD);
  { const [i, j, k, i2, j2] = cd, wx = i < i2 ? X0 : i > i2 ? X1 : -1, wz = j < j2 ? Z0 : j > j2 ? Z1 : -1, x = wx >= 0 ? wx : cx0(i) + 3, z = wz >= 0 ? wz : cz0(j) + 3, y = cy0(k) + 1; box(x, y, z, wx >= 0 ? x : x + 2, y + 2, wz >= 0 ? z : z + 2, W); }
  // the penthouse on the roof over the core, reached through a shaft from the top level
  shell(X0 + 2, 15, Z0 + 2, X1 - 2, 21, Z1 - 2, (x, y, z) => y === 18 && (x + z) % 3 === 0 ? SL : DP); box(X0 + 3, 16, Z0 + 3, X1 - 3, 20, Z1 - 3, W);
  box(X0 + 7, 15, Z0 + 7, X0 + 9, 15, Z0 + 9, W); box(X0 + 6, 16, Z0 + 2, X0 + 10, 18, Z0 + 2, W);
  mobs.push([X0 + 8, 17, Z0 + 8, 'elder_guardian']);
  const out = { BL, ML, mobs }; MON_CACHE.set(m.seed, out); return out;
}
function stampMonument(st, m, tiles, tl) {
  const L = monumentLayout(m), ox = m.x - 29, oz = m.z - 29;
  for (let z = 0; z < MSX; z++) for (let x = 0; x < MSX; x++) {
    const wx = ox + x, wz = oz + z; if (st.get(wx, MYB, wz) < 0) continue;
    for (let y = MYB - 1; y > 1; y--) { const b = st.get(wx, y, wz); if (b !== 27 && b !== 0 && !REPL[b] && b !== BID.kelp && b !== BID.kelp_plant) break; st(wx, y, wz, 209, 0); } // foundation down to the sea bed
    for (let y = 0; y < MSY; y++) { const i = (y * MSX + z) * MSX + x; if (L.BL[i] !== 0xffff) st(wx, MYB + y, wz, L.BL[i], L.ML[i]); }
  }
  for (const [x, y, z, t] of L.mobs) if (st.get(ox + x, MYB + y, oz + z) >= 0) tiles.push({ t: 'mob', i: tl(ox + x, MYB + y, oz + z), mob: t });
}
// ---------- temples: desert pyramids, jungle temples, swamp huts, igloos ----------
const TP_CACHE = new Map(), TP_KIND = { pyramid: [32, 61, [BIO.DESERT]], jungle: [32, 63, [BIO.JUNGLE]], hut: [24, 65, [BIO.SWAMP]], igloo: [24, 67, [BIO.TUNDRA, BIO.SNOWY_TAIGA]] };
function templeAt(seed, G, kind, rx, rz) {
  const key = seed + kind + rx + ',' + rz; if (TP_CACHE.has(key)) return TP_CACHE.get(key);
  const [reg, salt, bios] = TP_KIND[kind], { r, cx, cz } = regionPick(seed, rx, rz, salt, reg, 3); let out = null;
  if (r() < 0.7) { const x = cx * 16 + 8, z = cz * 16 + 8, [h, b] = G.column(x, z); if (bios.includes(b) && (kind === 'hut' || h > SEA)) out = { x, z, h, f: r.int(4), seed: r.int(1 << 30), basement: r() < 0.5 }; }
  TP_CACHE.set(key, out); return out;
}
function stampTemples(seed, G, st, cx, cz, tiles) {
  const tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15), B = BID;
  const chest = (x, y, z, f, loot) => { st(x, y, z, 44, f); if (st.get(x, y, z) >= 0) tiles.push({ t: 'chest', i: tl(x, y, z), loot }); };
  const mob = (x, y, z, m, extra) => { if (st.get(x, y, z) >= 0) tiles.push({ t: 'mob', i: tl(x, y, z), mob: m, ...(extra || {}) }); };
  for (const kind of Object.keys(TP_KIND)) {
    const reg = TP_KIND[kind][0];
    for (let rx = Math.floor((cx - 2) / reg); rx <= Math.floor((cx + 2) / reg); rx++) for (let rz = Math.floor((cz - 2) / reg); rz <= Math.floor((cz + 2) / reg); rz++) {
      const o = templeAt(seed, G, kind, rx, rz); if (!o || !st.inside(o.x - 12, o.z - 12, o.x + 12, o.z + 12)) continue;
      const r = rng(o.seed), X = o.x, Z = o.z, y0 = o.h;
      if (kind === 'pyramid') {
        const SS = [26, 0], CUT = [200, 4], CHI = [200, 5], OR = [196, 1], BL = [196, 11], put = (dx, y, dz, [id, m]) => st(X + dx, y, Z + dz, id, m);
        for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) {
          for (let y = y0 - 15; y <= y0; y++) put(dx, y, dz, SS);
          for (let y = y0 + 1; y <= y0 + 20; y++) put(dx, y, dz, [0, 0]);
          const d = Math.max(Math.abs(dx), Math.abs(dz));
          for (let k = 0; k <= 9; k++) { const s = 10 - k, y = y0 + 1 + k; if (d === s || (d < s && k >= 5)) put(dx, y, dz, (k === 2 || k === 6) && d === s ? CUT : SS); }
          if (d <= 4) put(dx, y0, dz, (Math.abs(dx) === Math.abs(dz) || dx === 0 || dz === 0) ? OR : SS);
        }
        put(0, y0, 0, BL);
        for (let y = y0 + 1; y <= y0 + 3; y++) for (let dz = -10; dz <= -5; dz++) put(0, y, dz, [0, 0]); // entrance
        for (const sx of [-8, 8]) for (let dx = -2; dx <= 2; dx++) for (let dz = -10; dz <= -6; dz++) for (let y = y0 + 1; y <= y0 + 11; y++) { const e = Math.abs(dx) === 2 || dz === -10 || dz === -6; put(sx + dx, y, dz, e ? (y % 4 === 0 ? OR : y === y0 + 11 ? CUT : SS) : [0, 0]); }
        // the treasure chamber: a shaft under the blue terracotta, four chests, a pressure plate over nine TNT
        for (let y = y0 - 11; y <= y0 - 1; y++) put(0, y, 0, [0, 0]);
        for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) { for (let y = y0 - 13; y <= y0 - 11; y++) put(dx, y, dz, Math.abs(dx) === 4 || Math.abs(dz) === 4 ? ((dx + dz) % 2 ? CHI : CUT) : [0, 0]); put(dx, y0 - 14, dz, Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? CUT : OR); }
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(dx, y0 - 15, dz, [B.tnt, 0]);
        put(0, y0 - 13, 0, [B.stone_pressure_plate, 0]);
        [[0, -3, 0], [3, 0, 1], [0, 3, 2], [-3, 0, 3]].forEach(([dx, dz, f]) => chest(X + dx, y0 - 13, Z + dz, f, rollLoot(r, 'desert_pyramid', 5)));
      } else if (kind === 'jungle') { // JungleTemplePiece: the temple, its two arrow traps and the lever puzzle over the hidden chest
        jStamp(st, tiles, o.seed, cx, cz, [jungleTemplePiece(o, G)], jtPost);
      } else if (kind === 'hut') {
        const yH = Math.max(SEA, o.h) + 3, put = (dx, y, dz, id, m = 0) => st(X + dx, y, Z + dz, id, m);
        for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 4], [3, 4]]) for (let y = o.h - 1; y < yH; y++) put(dx, y, dz, B.oak_log);
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 5; dz++) {
          put(dx, yH, dz, B.spruce_planks); for (let y = yH + 1; y <= yH + 5; y++) put(dx, y, dz, 0);
          const edge = (Math.abs(dx) === 3 || dz === -2 || dz === 5) && dz >= -2;
          for (let y = yH + 1; y <= yH + 3; y++) if (edge && !(dz === -2 && dx === 0 && y <= yH + 2) && !(y === yH + 2 && Math.abs(dx) === 3 && dz === 1)) put(dx, y, dz, Math.abs(dx) === 3 && (dz === -2 || dz === 5) ? B.oak_log : B.spruce_planks);
          put(dx, yH + 4, dz, B.spruce_planks);
        }
        put(-2, yH + 1, 4, B.crafting_table); put(2, yH + 1, 4, BID.cauldron); put(-2, yH + 1, -1, BID.flower_pot, 5);
        mob(X, yH + 1, Z + 1, 'witch'); mob(X + 1, yH + 1, Z + 2, 'cat', { variant: 10 });
      } else if (kind === 'igloo' && STRUCTS && STRUCTS.t['igloo/top']) { // Mojang's igloo: the dome, and half the time a ladder shaft down to the basement
        const rot = r.int(4), L = { pivot: null, loot: 'chests/igloo_chest' };
        stampSingle(st, 'igloo/top', X, y0, Z, rot, tiles, r, { pivot: [3, 5], loot: L.loot });
        if (o.basement) { const n = 4 + r.int(8); stampSingle(st, 'igloo/bottom', X, y0 - 3 - n * 3, Z - 2, rot, tiles, r, { pivot: [3, 7], loot: L.loot }); for (let j = 0; j < n - 1; j++) stampSingle(st, 'igloo/middle', X + 2, y0 - 3 - j * 3, Z + 4, rot, tiles, r, { pivot: [1, 1] }); }
      } else if (kind === 'igloo') {
        const put = (dx, y, dz, id, m = 0) => st(X + dx, y, Z + dz, id, m), sb = B.snow_block;
        for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 5; dz++) for (let y = y0 + 1; y <= y0 + 5; y++) {
          const d = Math.hypot(dx / 3.6, (y - y0 - 0.5) / 3.6, dz / 3.6); if (d > 1.1) continue;
          put(dx, y, dz, d > 0.82 ? sb : 0);
        }
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) put(dx, y0, dz, sb);
        for (let dz = -5; dz <= -3; dz++) for (let y = y0 + 1; y <= y0 + 3; y++) for (let dx = -1; dx <= 1; dx++) put(dx, y, dz, Math.abs(dx) === 1 || y === y0 + 3 ? sb : 0); // entrance tunnel
        put(0, y0 + 1, -5, 0); put(0, y0 + 2, -5, 0);
        put(-3, y0 + 2, 0, B.ice); put(3, y0 + 2, 0, B.ice);
        put(-2, y0 + 1, 2, B.red_bed, 0); put(-2, y0 + 1, 1, B.red_bed, 4 | 0); put(2, y0 + 1, 2, B.crafting_table); put(2, y0 + 1, 0, B.furnace, 3); put(2, y0 + 2, 1, B.redstone_torch, 2);
        put(0, y0 + 1, 0, 198, 0);
        if (o.basement) { // a trapdoor under the carpet: a ladder down to a lab with a villager and a zombie villager in cells
          put(0, y0 + 1, 0, 0); put(0, y0, 0, B.oak_trapdoor, 0);
          const yb = y0 - 9;
          for (let y = yb + 3; y < y0; y++) { put(0, y, 0, B.ladder, 2); put(0, y, 1, B.stone_bricks); }
          for (let dx = -4; dx <= 4; dx++) for (let dz = -6; dz <= 3; dz++) for (let y = yb - 1; y <= yb + 3; y++) { const e = Math.abs(dx) === 4 || dz === -6 || dz === 3 || y === yb - 1 || y === yb + 3; if (!(dx === 0 && dz === 0 && y === yb + 3)) put(dx, y, dz, e ? (hash32(o.seed, dx, y, dz) % 4 ? B.stone_bricks : 171) : 0); }
          for (const cx2 of [-2, 2]) { for (let y = yb; y <= yb + 1; y++) { put(cx2 - 1, y, -3, B.iron_bars); put(cx2, y, -3, B.iron_bars); put(cx2 + 1, y, -3, B.iron_bars); } }
          put(0, yb, -3, B.stone_bricks); put(0, yb + 1, -3, B.stone_bricks);
          mob(X - 2, yb, Z - 5, 'villager'); mob(X + 2, yb, Z - 5, 'zombie_villager');
          put(-3, yb, 2, BID.brewing_stand, 1); if (st.get(X - 3, yb, Z + 2) >= 0) tiles.push({ t: 'brew', i: tl(X - 3, yb, Z + 2), potion: 'weakness' });
          put(3, yb, 2, BID.cauldron); { const l0 = rollLoot(r, 'igloo', 4); chest(X + 3, yb, Z, 3, l0.some(l => l[1] === 'golden_apple') ? l0 : [[13, 'golden_apple', 1], ...l0.filter(l => l[0] !== 13)]); }
          put(-3, yb, 0, 198, 14); put(-3, yb + 2, -1, B.redstone_torch, 1);
        }
      }
    }
  }
}
// ---------- woodland mansions: rare dark oak mansions in dark forests ----------
// Laid out the way vanilla's mansion grid is: an 11 x 11 grid of 8-block cells per floor. The ground floor's corridors
// start at the front door and branch out at random; the cells around them are packed into rooms of 2 x 2, 2 x 1 and
// 1 x 1 cells, each with a door to a corridor, and the leftover cells that touch no corridor become secret rooms with
// no door at all. The second floor grows its own corridors from the staircase over the ground floor's footprint; the
// third floor covers only the inner part. Hipped dark oak roof with a cobblestone ridge; vindicators in the rooms and
// evokers in the big rooms upstairs. Built once per mansion and copied into each chunk it touches.
const MREG = 64, MN_CACHE = new Map(), MLAY = new Map(), MGN = 11, MFH = 7, MSZ = MGN * 8 + 1, MSH = 6 + 3 * MFH + 6;
function mansionAt(seed, G, rx, rz) {
  const key = seed + ':' + rx + ',' + rz; if (MN_CACHE.has(key)) return MN_CACHE.get(key);
  const { r, cx, cz } = regionPick(seed, rx, rz, 69, MREG, 6); let out = null;
  if (r() < 0.6) { const x = cx * 16 + 8, z = cz * 16 + 8, [h, b] = G.column(x, z); if (b === BIO.DARK_FOREST && h > SEA) out = { x, z, h, seed: r.int(1 << 30) }; }
  MN_CACHE.set(key, out); return out;
}
function mansionLayout(o) {
  if (MLAY.has(o.seed)) return MLAY.get(o.seed);
  const r = rng(o.seed), B = BID, KEEP = 0xffff, BL = new Uint16Array(MSZ * MSZ * MSH).fill(KEEP), ML = new Uint8Array(MSZ * MSZ * MSH), extra = [];
  const put = (x, y, z, id, m = 0) => { if (x < 0 || z < 0 || x >= MSZ || z >= MSZ || y < 0 || y >= MSH) return; const i = (y * MSZ + z) * MSZ + x; BL[i] = id; ML[i] = m; };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], inB = (i, j) => i >= 1 && j >= 1 && i <= 9 && j <= 9;
  // unit[f][j*MGN+i]: 0 empty, 1 corridor, 2+ a room id
  const unit = [new Int16Array(MGN * MGN), new Int16Array(MGN * MGN), new Int16Array(MGN * MGN)], rooms = [], ci = (i, j) => j * MGN + i;
  const stairs = [];
  const corridors = (f, si, sj, foot) => {
    const U = unit[f], ok = (i, j) => inB(i, j) && (!foot || foot[ci(i, j)]) && U[ci(i, j)] === 0;
    const walk = (i, j, dx, dz, len) => { for (let s = 0; s < len; s++) { i += dx; j += dz; if (!ok(i, j)) return; U[ci(i, j)] = 1; if (len > 2 && r() < 0.35) { const sgn = r() < 0.5 ? 1 : -1; walk(i, j, dz * sgn, dx * sgn, len - 2); } } };
    U[ci(si, sj)] = 1;
    if (f === 0) { U[ci(5, 2)] = 1; U[ci(5, 3)] = 1; walk(5, 3, -1, 0, 4); walk(5, 3, 1, 0, 4); walk(5, 3, 0, 1, 3); }
    else for (const [dx, dz] of N4) if (r() < 0.8) walk(si, sj, dx, dz, 3 + r.int(2));
  };
  const packRooms = (f, cand) => {
    const U = unit[f], free = (i, j) => inB(i, j) && cand[ci(i, j)] && U[ci(i, j)] === 0, touchesCor = cells => cells.some(([i, j]) => N4.some(([a, b]) => inB(i + a, j + b) && U[ci(i + a, j + b)] === 1));
    const order = []; for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) if (free(i, j)) order.push([i, j]);
    for (let k = order.length - 1; k > 0; k--) { const t = r.int(k + 1); [order[k], order[t]] = [order[t], order[k]]; }
    for (const [i, j] of order) {
      if (!free(i, j)) continue;
      const shapes = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0]]];
      let placed = false;
      for (let s = 0; s < shapes.length && !placed; s++) {
        if (s < 3 && r() < (s === 0 ? 0.6 : 0.4)) continue;
        const cells = shapes[s].map(([a, b]) => [i + a, j + b]);
        if (!cells.every(([a, b]) => free(a, b)) || !touchesCor(cells)) continue;
        const id = rooms.length + 2; rooms.push({ f, cells, id, secret: false }); for (const [a, b] of cells) U[ci(a, b)] = id; placed = true;
      }
    }
    // cells left over with no corridor beside them: secret rooms
    for (const [i, j] of order) if (free(i, j)) { const id = rooms.length + 2; rooms.push({ f, cells: [[i, j]], id, secret: true }); U[ci(i, j)] = id; }
  };
  // ground floor
  corridors(0, 5, 1, null); unit[0][ci(5, 1)] = 1;
  { const near = new Uint8Array(MGN * MGN); for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) for (let jj = 1; jj <= 9; jj++) for (let ii = 1; ii <= 9; ii++) if (unit[0][ci(ii, jj)] === 1 && Math.abs(ii - i) + Math.abs(jj - j) <= 2) near[ci(i, j)] = 1; near[ci(5, 0)] = 0; packRooms(0, near); }
  // upper floors: the second over the whole ground floor, the third over its inner part; stairs in a corridor cell
  for (let f = 1; f < 3; f++) {
    const below = unit[f - 1], foot = new Uint8Array(MGN * MGN);
    for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) if (below[ci(i, j)]) foot[ci(i, j)] = f === 1 || N4.every(([a, b]) => below[ci(i + a, j + b)]);
    const cors = []; for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) if (below[ci(i, j)] === 1 && foot[ci(i, j)]) cors.push([i, j]);
    if (!cors.length) break;
    const [si, sj] = cors[r.int(cors.length)]; stairs.push([f - 1, si, sj]);
    corridors(f, si, sj, foot); packRooms(f, foot);
  }
  // ---- blocks ----
  const cx0 = i => i * 8, cz0 = j => j * 8, fy = f => 6 + f * MFH; // y 0..5 is the foundation under the ground floor
  const has = (f, i, j) => f >= 0 && f < 3 && i >= 0 && j >= 0 && i < MGN && j < MGN && unit[f][ci(i, j)] !== 0;
  // one door per room (not the secret ones), in a wall shared with a corridor; walls are keyed by their cell boundary
  const wallKey = (f, i, j, a, b) => a ? f + ':x' + (a > 0 ? i + 1 : i) + ',' + j : f + ':z' + i + ',' + (b > 0 ? j + 1 : j), doors = new Set();
  for (const rm of rooms) if (!rm.secret) for (const [i, j] of rm.cells) { const d = N4.find(([a, b]) => has(rm.f, i + a, j + b) && unit[rm.f][ci(i + a, j + b)] === 1); if (d) { doors.add(wallKey(rm.f, i, j, d[0], d[1])); break; } }
  // pass 1: foundation, floors, cleared rooms, ceilings and corridor carpet
  for (let f = 0; f < 3; f++) for (let j = 0; j < MGN; j++) for (let i = 0; i < MGN; i++) {
    if (!has(f, i, j)) continue;
    const u = unit[f][ci(i, j)], x0 = cx0(i), z0 = cz0(j), y0 = fy(f);
    for (let z = z0; z <= z0 + 8; z++) for (let x = x0; x <= x0 + 8; x++) {
      if (f === 0) for (let y = 0; y < y0; y++) put(x, y, z, B.cobblestone);
      put(x, y0, z, f === 0 && u === 1 ? B.cobblestone : B.dark_oak_planks);
      for (let y = y0 + 1; y < y0 + MFH; y++) put(x, y, z, 0);
      if (!has(f + 1, i, j)) put(x, y0 + MFH, z, B.dark_oak_planks);
    }
    if (u === 1) for (let z = z0 + 1; z < z0 + 8; z++) for (let x = x0 + 1; x < x0 + 8; x++) put(x, y0 + 1, z, 198, 7); // grey corridor carpet
  }
  // pass 2: walls toward other units — outer walls with windows and log posts, birch walls inside, doorways
  for (let f = 0; f < 3; f++) for (let j = 0; j < MGN; j++) for (let i = 0; i < MGN; i++) {
    if (!has(f, i, j)) continue;
    const u = unit[f][ci(i, j)], x0 = cx0(i), z0 = cz0(j), y0 = fy(f);
    for (const [a, b] of N4) {
      const nu = has(f, i + a, j + b) ? unit[f][ci(i + a, j + b)] : 0;
      if (nu === u) continue;
      const outside = nu === 0, door = doors.has(wallKey(f, i, j, a, b)), wx = a > 0 ? x0 + 8 : a < 0 ? x0 : -1, wz = b > 0 ? z0 + 8 : b < 0 ? z0 : -1;
      for (let y = y0 + 1; y < y0 + MFH; y++) for (let t = 0; t <= 8; t++) {
        const x = wx >= 0 ? wx : x0 + t, z = wz >= 0 ? wz : z0 + t;
        if (t === 0 || t === 8) put(x, y, z, B.dark_oak_log);
        else if (outside) put(x, y, z, (y === y0 + 2 || y === y0 + 3) && (t === 2 || t === 3 || t === 5 || t === 6) ? B.glass_pane : B.dark_oak_planks);
        else if (door && t >= 3 && t <= 5 && y <= y0 + 3) put(x, y, z, 0);
        else put(x, y, z, B.birch_planks);
      }
    }
  }
  for (let x = cx0(5) + 3; x <= cx0(5) + 5; x++) for (let y = fy(0) + 1; y <= fy(0) + 4; y++) put(x, y, cz0(1), 0); // front door
  // stairs: a log post with a ladder up through the ceiling
  for (const [f, i, j] of stairs) { const x = cx0(i) + 4, z = cz0(j) + 4, y0 = fy(f); for (let y = y0 + 1; y <= y0 + MFH; y++) { put(x, y, z, B.dark_oak_log); put(x, y, z + 1, B.ladder, 0); } }
  // rooms: furniture by size, chests, illagers
  const chest = (x, y, z, f, n) => { put(x, y, z, 44, f); extra.push({ t: 'chest', x, y, z, loot: rollLoot(r, 'mansion', n) }); };
  const mob = (x, y, z, m) => extra.push({ t: 'mob', x, y, z, mob: m });
  for (const rm of rooms) {
    const xs = rm.cells.map(c => cx0(c[0])), zs = rm.cells.map(c => cz0(c[1])), X0 = Math.min(...xs) + 1, Z0 = Math.min(...zs) + 1, X1 = Math.max(...xs) + 7, Z1 = Math.max(...zs) + 7, y = fy(rm.f) + 1;
    const n = rm.cells.length, k = hash32(o.seed, rm.id, rm.f, 3);
    if (rm.secret) { // hidden behind solid walls
      const v = k % 3;
      if (v === 0) { put(X0 + 3, y, Z0 + 3, B.diamond_block); chest(X0 + 1, y, Z0 + 1, 2, 6); }
      else if (v === 1) { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) if ((x + z) % 3 === 0) put(x, y + 3, z, B.cobweb); chest(X0 + 3, y, Z0 + 3, 1, 5); }
      else { for (let x = X0 + 2; x <= X0 + 4; x++) for (let z = Z0 + 2; z <= Z0 + 4; z++) put(x, y - 1, z, B.obsidian); put(X0 + 3, y, Z0 + 3, 59, 15); }
      continue;
    }
    if (n === 1) {
      const v = k % 3;
      if (v === 0) { put(X0 + 1, y, Z0 + 1, B.red_bed, 2); put(X0 + 1, y, Z0 + 2, B.red_bed, 2 | 4); put(X0 + 5, y, Z0 + 1, B.crafting_table); if (k % 2) chest(X0 + 5, y, Z0 + 5, 1, 5); }
      else if (v === 1) { for (let t = 0; t < 3; t++) { chest(X0 + 1 + t * 2, y, Z0 + 5, 2, 4); put(X0 + 1 + t * 2, y, Z0 + 1, B.barrel); } }
      else { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) put(x, y - 1 + 1, z, 198, 13); put(X0 + 3, y, Z0 + 3, B.flower_pot || B.oak_fence); }
    } else if (n === 2) {
      const v = k % 3;
      if (v === 0) for (let x = X0; x <= X1; x++) for (let yy = y; yy <= y + 2; yy++) { put(x, yy, Z0, B.bookshelf); put(x, yy, Z1, B.bookshelf); } // library
      else if (v === 1) for (let x = X0 + 1; x <= X1 - 1; x++) { put(x, y, (Z0 + Z1) >> 1, B.oak_fence); put(x, y + 1, (Z0 + Z1) >> 1, 198, 0); } // dining table
      else { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) put(x, y, z, 198, 14); put((X0 + X1) >> 1, y + 1, (Z0 + Z1) >> 1, 59, 7); put((X0 + X1) >> 1, y + 2, (Z0 + Z1) >> 1, B.carved_pumpkin || B.pumpkin); } // illager statue
      if (k % 4 === 0) chest(X1, y, Z1, 1, 5);
    } else { // 2 x 2: a big library, an arena, or a spider room
      const v = k % 3, cxm = (X0 + X1) >> 1, czm = (Z0 + Z1) >> 1;
      if (v === 0) { for (let x = X0; x <= X1; x += 3) for (let z = Z0 + 1; z <= Z1 - 1; z++) for (let yy = y; yy <= y + 3; yy++) put(x, yy, z, B.bookshelf); }
      else if (v === 1) { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) put(x, y - 1, z, B.cobblestone); mob(cxm - 2, y, czm, 'vindicator'); mob(cxm + 2, y, czm, 'vindicator'); }
      else { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) if (hash32(o.seed, x, z, 11) % 4 === 0) put(x, y + 4, z, B.cobweb); chest(cxm, y, czm, 2, 6); }
      if (rm.f > 0) mob(cxm, y, czm + 2, 'evoker');
    }
    if (k % 10 < 3) mob(X0 + 3, y, Z0 + 3, 'vindicator');
  }
  // hipped roof over every part of a floor with nothing above it; cobblestone along the ridge
  const inF = (f, x, z) => { if (f > 2 || x < 0 || z < 0 || x >= MSZ || z >= MSZ) return false; const i = x >> 3, j = z >> 3, ex = x % 8 === 0, ez = z % 8 === 0; return has(f, i, j) || (ex && has(f, i - 1, j)) || (ez && has(f, i, j - 1)) || (ex && ez && has(f, i - 1, j - 1)); };
  for (let f = 0; f < 3; f++) for (let z = 0; z < MSZ; z++) for (let x = 0; x < MSZ; x++) {
    if (!inF(f, x, z) || inF(f + 1, x, z)) continue;
    let d = 0; while (d < 4 && inF(f, x - d - 1, z) && inF(f, x + d + 1, z) && inF(f, x, z - d - 1) && inF(f, x, z + d + 1)) d++;
    const y0 = fy(f) + MFH; for (let y = y0 + 1; y <= y0 + 1 + d; y++) put(x, y, z, d >= 3 && y === y0 + 1 + d ? B.cobblestone : B.dark_oak_planks);
  }
  const out = { BL, ML, extra }; MLAY.set(o.seed, out); return out;
}
function stampMansions(seed, G, st, cx, cz, tiles) {
  const tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15), H = MSZ >> 1;
  for (let rx = Math.floor((cx - 4) / MREG); rx <= Math.floor((cx + 4) / MREG); rx++) for (let rz = Math.floor((cz - 4) / MREG); rz <= Math.floor((cz + 4) / MREG); rz++) {
    const o = mansionAt(seed, G, rx, rz); if (!o || !st.inside(o.x - H, o.z - H, o.x + H, o.z + H)) continue;
    const L = mansionLayout(o), ox = o.x - H, oz = o.z - H, oy = o.h + 1 - 6; // ground floor level with the site's surface
    for (let z = 0; z < MSZ; z++) for (let x = 0; x < MSZ; x++) {
      const wx = ox + x, wz = oz + z; if (st.get(wx, oy + 6, wz) < 0) continue;
      let any = false;
      for (let y = 0; y < MSH; y++) { const i = (y * MSZ + z) * MSZ + x; if (L.BL[i] !== 0xffff) { st(wx, oy + y, wz, L.BL[i], L.ML[i]); any = true; } }
      if (any && L.BL[(0 * MSZ + z) * MSZ + x] === BID.cobblestone) for (let y = oy - 1; y > oy - 12; y--) { const b = st.get(wx, y, wz); if (OPQ[b] && !LEAF[b]) break; st(wx, y, wz, BID.cobblestone); } // foundation to the ground
    }
    for (const e of L.extra) { const wx = ox + e.x, wy = oy + e.y, wz = oz + e.z; if (st.get(wx, wy, wz) < 0) continue; tiles.push(e.t === 'chest' ? { t: 'chest', i: tl(wx, wy, wz), loot: e.loot } : { t: 'mob', i: tl(wx, wy, wz), mob: e.mob }); }
  }
}
// ---------- ruined portals (overworld and Nether) and bastion remnants ----------
const RPREG = 25, BREG = 27, RP_CACHE = new Map();
function ruinedPortalAt(seed, G, rx, rz, nether) {
  const key = seed + (nether ? 'n' : 'o') + rx + ',' + rz; if (RP_CACHE.has(key)) return RP_CACHE.get(key);
  const { r, cx, cz } = regionPick(seed, rx, rz, nether ? 73 : 71, RPREG, 2); let out = null;
  if (r() < 0.7) { const x = cx * 16 + 8, z = cz * 16 + 8; if (nether) { // vanilla IN_NETHER placement: half on the lava sea, half on a cave floor found from a random height down
      out = { x, z, y: 32, seed: r.int(1 << 30), flat: r() < 0.3, f: r.int(2) };
      if (r() < 0.5) { const top = 34 + r.int(66); for (let y = top; y > 32; y--) if (netherDensityAt(seed, x, y - 1, z) > 0 && netherDensityAt(seed, x, y, z) <= 0) { out.y = y; out.land = true; break; } }
    } else { const [h, b] = G.column(x, z); if (h > SEA - 1) out = { x, z, y: h + 1 - (r() < 0.3 ? 3 : 0), seed: r.int(1 << 30), flat: r() < 0.25, f: r.int(2), cold: BIOMES[b][4] < 0.3 }; } }
  RP_CACHE.set(key, out); return out;
}
function bastionAt(seed, rx, rz) {
  const key = seed + 'b' + rx + ',' + rz; if (RP_CACHE.has(key)) return RP_CACHE.get(key);
  const { r, cx, cz } = regionPick(seed, rx, rz, 79, BREG, 4); let out = null;
  if (r() < 0.6) { const x = cx * 16 + 8, z = cz * 16 + 8, nb = makeNoise(seed + 103); if (netherBiome(nb, x, z) !== NETHER_BIO.BASALT) out = { x, z, y: 33, seed: r.int(1 << 30) }; }
  RP_CACHE.set(key, out); return out;
}
// obsidian frame (parts missing, some crying obsidian), netherrack and magma around it, a gold block and a chest
function stampRuinedPortal(st, o, nether, tiles) {
  const r = rng(o.seed), tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15), y0 = o.y;
  if (STRUCTS && STRUCTS.t['ruined_portal/portal_1']) { // Mojang's ruined portals: 10 small ones and 3 giant (5%), on a patch of netherrack and magma
    const giant = r() < 0.05, list = Object.keys(STRUCTS.t).filter(k => k.startsWith('ruined_portal/' + (giant ? 'giant_portal_' : 'portal_'))), name = list[r.int(list.length)], t = STRUCTS.t[name], rot = r.int(4);
    for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) { const k = hash32(o.seed, dx, dz, 1) % 100; if (dx * dx + dz * dz > 25 || k > 60) continue; st(o.x + dx, y0 - 1, o.z + dz, k < 10 ? BID.magma_block : BID.netherrack); }
    const BLACK = { cobblestone: 'blackstone', stone_bricks: 'polished_blackstone_bricks', cracked_stone_bricks: 'cracked_polished_blackstone_bricks', mossy_stone_bricks: 'polished_blackstone_bricks', stone: 'blackstone', stone_brick_stairs: 'polished_blackstone_brick_stairs', stone_brick_slab: 'polished_blackstone_brick_slab', iron_bars: 'chain' };
    const proc = (s2, x, y, z) => { const nm = s2.split('[')[0], h = hash32(x, y, z, 993) % 100; if (nether && BLACK[nm]) return BLACK[nm] + s2.slice(nm.length); if (!nether && nm === 'stone_bricks' && h < 30) return 'mossy_stone_bricks'; if (nm === 'obsidian' && h < 12) return 'crying_obsidian'; return s2; };
    stampSingle(st, name, o.x - (t.s[0] >> 1), y0 - (giant ? 3 : 1), o.z - (t.s[2] >> 1), rot, tiles, r, { ignoreAir: true, proc });
    return;
  }
  const at = (u, v) => o.flat ? [o.x + u - 1, y0, o.z + v - 2] : o.f ? [o.x + u - 1, y0 + v, o.z] : [o.x, y0 + v, o.z + u - 1];
  if (nether) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) if (dx * dx + dz * dz <= 18) { st(o.x + dx, y0 - 1, o.z + dz, BID.blackstone); for (let y = y0; y <= y0 + 6; y++) st(o.x + dx, y, o.z + dz, 0); }
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    const k = hash32(o.seed, dx, dz, 1) % 100; if (dx * dx + dz * dz > 16 || k > 55) continue;
    const by = nether ? y0 - 1 : y0 - 1; st(o.x + dx, by, o.z + dz, k < 8 ? BID.magma_block : k < 20 && !o.cold ? BID.blackstone : BID.netherrack); // magma, blackstone, netherrack
  }
  for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) {
    if (u > 0 && u < 3 && v > 0 && v < 4) continue; // the opening
    const k = hash32(o.seed, u, v, 2) % 100; if (k < 28) continue; // missing pieces
    const [x, y, z] = at(u, v); st(x, y, z, k < 40 ? BID.crying_obsidian : BID.obsidian);
  }
  st(o.x + 2, y0, o.z + 2, BID.gold_block);
  const cx2 = o.x - 2, cz2 = o.z + 2; st(cx2, y0, cz2, 44, 2); if (st.get(cx2, y0, cz2) >= 0) tiles.push({ t: 'chest', i: tl(cx2, y0, cz2), loot: rollLoot(r, 'ruined_portal', 5) });
}
// bastion remnants come in vanilla's four kinds (picked from the bastion's seed): a bridge over a lava channel to a
// gatehouse, hoglin stables with a ramp spiralling up a central tower, a treasure room whose loot sits on a pillar in a
// lava pit, and housing units stacked around a courtyard. Blackstone-brick walls, gilded blackstone, chains and soul
// lanterns; piglins and brutes everywhere, hoglins in the stables. Built once per bastion, copied into each chunk.
const BAS_CACHE = new Map(), BSX = 44, BSY = 30, BASTION_KIND = ['bridge', 'stables', 'treasure', 'housing'];
function bastionLayout(o) {
  if (BAS_CACHE.has(o.seed)) return BAS_CACHE.get(o.seed);
  const r = rng(o.seed), BL = new Uint16Array(BSX * BSX * BSY).fill(0xffff), ML = new Uint8Array(BSX * BSX * BSY), extra = [], kind = BASTION_KIND[o.seed % 4];
  const BS = [BID.blackstone, 0], PBB = [200, 14], PB = [200, 13], GB = [BID.gilded_blackstone, 0], BA = [BID.basalt, 0], LV = [28, 0], AIR = [0, 0], GOLD = [61, 0], MAG = [BID.magma_block, 0], CHAIN = [BID.chain, 0], LAMP = [BID.soul_lantern, 1], BARS = [BID.iron_bars, 0];
  const put = (x, y, z, [id, m]) => { if (x < 0 || z < 0 || x >= BSX || z >= BSX || y < 0 || y >= BSY) return; const i = (y * BSX + z) * BSX + x; BL[i] = id; ML[i] = m; };
  const brick = (x, y, z) => { const k = hash32(o.seed, x * 64 + z, y, 3) % 100; put(x, y, z, k < 4 ? GB : k < 28 ? BS : PBB); };
  const box = (x0, y0, z0, x1, y1, z1, b) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) b === 'brick' ? brick(x, y, z) : put(x, y, z, b); };
  const walls = (x0, y0, z0, x1, y1, z1) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1) brick(x, y, z); };
  const battlements = (x0, y, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if ((x === x0 || x === x1 || z === z0 || z === z1) && (x + z) % 2 === 0) brick(x, y, z); };
  const chest = (x, y, z, f, table, n) => { put(x, y, z, [44, f]); extra.push({ t: 'chest', x, y, z, loot: rollLoot(r, table, n) }); };
  const mob = (x, y, z, m) => extra.push({ t: 'mob', x, y, z, mob: m });
  const C = BSX >> 1;
  if (kind === 'bridge') {
    // a lava channel crossed by an arched bridge, ending at a two-storey gatehouse
    box(C - 5, 0, 0, C + 5, 0, 26, LV); box(C - 5, 1, 0, C + 5, 12, 26, AIR);
    for (let z = 0; z <= 26; z++) { box(C - 2, 10, z, C + 2, 10, z, z % 6 === 0 ? PB : PBB); brick(C - 3, 11, z); brick(C + 3, 11, z); if (z % 6 === 0) { box(C - 2, 1, z, C - 2, 9, z, BA); box(C + 2, 1, z, C + 2, 9, z, BA); for (let y = 6; y <= 9; y++) { brick(C - 1, y, z); brick(C + 1, y, z); } brick(C, 9, z); put(C - 3, 12, z, LAMP); } }
    walls(C - 10, 0, 27, C + 10, 18, 43); box(C - 9, 1, 28, C + 9, 17, 42, AIR); box(C - 9, 0, 28, C + 9, 0, 42, PB);
    for (const y of [9]) box(C - 9, y, 28, C + 9, y, 42, PBB); box(C - 2, 9, 34, C + 2, 9, 36, AIR); // floor with a drop-hole
    box(C - 2, 10, 27, C + 2, 13, 27, AIR); box(C - 2, 1, 27, C + 2, 4, 27, AIR); battlements(C - 10, 19, 27, C + 10, 43);
    for (let y = 1; y <= 9; y++) put(C - 8 + Math.min(y - 1, 8), y, 41, PB); // a ramp of blocks up to the upper storey
    chest(C - 8, 1, 29, 3, 'bastion', 5); chest(C + 8, 10, 41, 2, 'bastion', 5); chest(C + 8, 1, 41, 2, 'bastion', 4);
    box(C + 6, 10, 30, C + 8, 10, 32, GOLD);
    mob(C, 11, 8, 'piglin'); mob(C, 11, 20, 'piglin'); mob(C - 5, 1, 34, 'piglin_brute'); mob(C + 4, 10, 38, 'piglin'); mob(C, 1, 40, 'piglin');
  } else if (kind === 'stables') {
    // a walled yard with stalls along the walls and a ramp spiralling up a central tower to a lookout
    walls(2, 0, 2, 41, 12, 41); box(3, 1, 3, 40, 26, 40, AIR); box(3, 0, 3, 40, 0, 40, PB); battlements(2, 13, 2, 41, 41);
    box(20, 1, 2, 23, 5, 2, AIR); // gate
    for (let s = 0; s < 6; s++) { const z = 5 + s * 6; for (const x of [3, 36]) { box(x, 1, z, x + 4, 1, z + 4, [BID.soul_soil || BID.soul_sand, 0]); for (let t = 0; t <= 4; t++) { put(x === 3 ? x + 5 : x - 1, 1, z + t, t === 2 ? AIR : BARS); put(x === 3 ? x + 5 : x - 1, 2, z + t, BARS); } if (s % 2 === 0) mob(x + 2, 2, z + 2, 'hoglin'); } }
    box(18, 1, 18, 25, 20, 25, 'brick'); box(19, 21, 19, 24, 21, 24, PB); battlements(18, 22, 18, 25, 25);
    // the ramp: a 2-wide stepped path around the tower, one block up every two steps
    const path = []; for (let x = 16; x <= 27; x++) path.push([x, 16]); for (let z = 17; z <= 27; z++) path.push([27, z]); for (let x = 26; x >= 16; x--) path.push([x, 27]); for (let z = 26; z >= 17; z--) path.push([16, z]);
    for (let k = 0; k < 42; k++) { const [x, z] = path[k % path.length], y = 1 + (k >> 1); if (y > 20) break; put(x, y, z, PBB); const ox = x === 16 ? -1 : x === 27 ? 1 : 0, oz = z === 16 ? -1 : z === 27 ? 1 : 0; put(x + ox, y, z + oz, PBB); }
    put(21, 22, 21, CHAIN); chest(22, 22, 22, 0, 'bastion', 6); chest(5, 1, 39, 0, 'bastion', 4); chest(38, 1, 39, 0, 'bastion', 4);
    mob(12, 1, 12, 'piglin'); mob(30, 1, 30, 'piglin'); mob(21, 22, 23, 'piglin_brute'); mob(12, 1, 30, 'piglin');
  } else if (kind === 'treasure') {
    // a square keep: the treasure on a pillar in the middle of a lava pit, reached by four narrow bridges
    walls(3, 0, 3, 40, 20, 40); box(4, 1, 4, 39, 19, 39, AIR); box(4, 0, 4, 39, 0, 39, PB); battlements(3, 21, 3, 40, 40);
    for (let y = 10; y <= 10; y++) { box(4, y, 4, 39, y, 8, PBB); box(4, y, 35, 39, y, 39, PBB); box(4, y, 4, 8, y, 39, PBB); box(35, y, 4, 39, y, 39, PBB); } // upper gallery
    box(14, -0, 14, 29, 0, 29, LV); for (let x = 14; x <= 29; x++) for (let z = 14; z <= 29; z++) if (x === 14 || x === 29 || z === 14 || z === 29) put(x, 0, z, MAG);
    box(19, 0, 19, 24, 3, 24, 'brick'); box(20, 4, 20, 23, 4, 23, GOLD); put(21, 5, 21, [44, 0]); extra.push({ t: 'chest', x: 21, y: 5, z: 21, loot: rollLoot(r, 'bastion_treasure', 6) });
    put(22, 5, 22, GOLD); put(20, 5, 23, [BID.ancient_debris, 0]);
    for (const [ax, az, bx, bz] of [[21, 4, 22, 18], [21, 25, 22, 39], [4, 21, 18, 22], [25, 21, 39, 22]]) box(ax, 3, az, bx, 3, bz, PB);
    for (let y = 1; y <= 3; y++) put(4 + y, y, 5, PB); // steps up to the bridges
    for (const [x, z] of [[8, 8], [35, 8], [8, 35], [35, 35]]) { box(x, 1, z, x, 9, z, BA); put(x, 11, z, LAMP); }
    for (let y = 12; y <= 19; y++) { put(21, y, 21, CHAIN); put(22, y, 22, CHAIN); }
    chest(6, 11, 6, 1, 'bastion', 5); chest(37, 11, 37, 3, 'bastion', 5);
    mob(21, 4, 10, 'piglin_brute'); mob(10, 4, 22, 'piglin_brute'); mob(33, 4, 21, 'piglin_brute'); mob(20, 11, 6, 'piglin'); mob(6, 1, 30, 'piglin');
  } else {
    // housing units: three storeys of small rooms around a courtyard with a lava pool, joined by block stairs
    walls(4, 0, 4, 39, 18, 39); box(5, 1, 5, 38, 25, 38, AIR); box(5, 0, 5, 38, 0, 38, PB); battlements(4, 19, 4, 39, 39);
    box(16, 0, 16, 27, 0, 27, PB); box(19, 0, 19, 24, 0, 24, LV);
    box(20, 1, 4, 23, 4, 4, AIR); // gate
    for (let f = 0; f < 3; f++) {
      const y0 = f * 6;
      for (let k = 0; k < 4; k++) { // units along each side of the courtyard
        const ux = [6, 31, 6, 31][k], uz = [6, 6, 31, 31][k];
        walls(ux, y0, uz, ux + 7, y0 + 5, uz + 7); box(ux + 1, y0 + 1, uz + 1, ux + 6, y0 + 4, uz + 6, AIR); box(ux, y0, uz, ux + 7, y0, uz + 7, f ? PBB : PB); box(ux, y0 + 6, uz, ux + 7, y0 + 6, uz + 7, PBB);
        const dx = ux < 20 ? ux + 7 : ux, dz = uz + 3; box(dx, y0 + 1, dz, dx, y0 + 3, dz + 1, AIR); // door to the courtyard
        const h = hash32(o.seed, f, k, 5) % 4;
        if (h === 0) chest(ux + 3, y0 + 1, uz + 3, 0, 'bastion', 4); else if (h === 1) { put(ux + 2, y0 + 1, uz + 2, GOLD); put(ux + 5, y0 + 1, uz + 5, GB); } else if (h === 2) mob(ux + 3, y0 + 1, uz + 3, 'piglin');
        put(ux + 3, y0 + 4, uz + 3, LAMP);
      }
      // walkways in front of the upper units, and a stair of blocks up the east side
      if (f > 0) { box(14, y0, 6, 16, y0, 38, PBB); box(27, y0, 6, 29, y0, 38, PBB); }
    }
    for (let k = 0; k < 12; k++) put(28, 1 + k, 8 + k, PB);
    for (let k = 0; k < 12; k++) put(15, 1 + k, 37 - k, PB);
    mob(22, 1, 12, 'piglin'); mob(12, 1, 22, 'piglin_brute'); mob(30, 7, 22, 'piglin'); mob(15, 13, 20, 'piglin');
  }
  const out = { BL, ML, extra }; BAS_CACHE.set(o.seed, out); return out;
}
function stampBastion(st, o, tiles) {
  if (STRUCTS) { // Mojang's bastion remnant: one of the four start pieces, grown by jigsaw at y 33
    const kind = BASTION_KIND[o.seed % 4], start = { bridge: 'bastion/bridge/starting_pieces/entrance_base', stables: 'bastion/hoglin_stable/air_base', treasure: 'bastion/treasure/big_air_full', housing: 'bastion/units/air_base' }[kind];
    const ps = assembleJigsaw(null, o.seed, start, 6, o.x, o.z, false, false), r2 = rng(o.seed ^ 77);
    for (const p of ps) stampPiece(st, null, p, tiles, bastionProc, r2, st.x0, st.z0);
    return;
  }
  const L = bastionLayout(o), tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15), ox = o.x - (BSX >> 1), oz = o.z - (BSX >> 1);
  for (let z = 0; z < BSX; z++) for (let x = 0; x < BSX; x++) {
    const wx = ox + x, wz = oz + z; if (st.get(wx, o.y, wz) < 0) continue;
    let any = false;
    for (let y = 0; y < BSY; y++) { const i = (y * BSX + z) * BSX + x; if (L.BL[i] !== 0xffff) { st(wx, o.y + y, wz, L.BL[i], L.ML[i]); any = true; } }
    if (any) for (let y = o.y - 1; y > o.y - 20; y--) { const b = st.get(wx, y, wz); if (b !== 0 && b !== 28) break; st(wx, y, wz, BID.blackstone); } // foundations down into the lava sea
  }
  for (const e of L.extra) { const wx = ox + e.x, wy = o.y + e.y, wz = oz + e.z; if (st.get(wx, wy, wz) < 0) continue; tiles.push(e.t === 'chest' ? { t: 'chest', i: tl(wx, wy, wz), loot: e.loot } : { t: 'mob', i: tl(wx, wy, wz), mob: e.mob }); }
}
function stampNetherRuins(seed, st, cx, cz, tiles) {
  for (let rx = Math.floor((cx - 1) / RPREG); rx <= Math.floor((cx + 1) / RPREG); rx++) for (let rz = Math.floor((cz - 1) / RPREG); rz <= Math.floor((cz + 1) / RPREG); rz++) { const o = ruinedPortalAt(seed, null, rx, rz, true); if (o && st.inside(o.x - 5, o.z - 5, o.x + 5, o.z + 5)) stampRuinedPortal(st, o, true, tiles); }
  for (let rx = Math.floor((cx - 2) / BREG); rx <= Math.floor((cx + 2) / BREG); rx++) for (let rz = Math.floor((cz - 2) / BREG); rz <= Math.floor((cz + 2) / BREG); rz++) { const o = bastionAt(seed, rx, rz); if (o && st.inside(o.x - 22, o.z - 22, o.x + 22, o.z + 22)) stampBastion(st, o, tiles); }
}
// ---------- the Nether ----------
const NETHER_BIO = { WASTES: 13, CRIMSON: 14, WARPED: 15, SOUL: 16, BASALT: 17 };
function netherBiome(nb, wx, wz) {
  const t = nb.fbm(wx / 260, wz / 260, 2), h = nb.fbm(wx / 260 + 40, wz / 260 - 70, 2);
  if (t > 0.28) return h > 0 ? NETHER_BIO.CRIMSON : NETHER_BIO.BASALT;
  if (t < -0.28) return h > 0.05 ? NETHER_BIO.WARPED : NETHER_BIO.SOUL;
  return h > 0.42 ? NETHER_BIO.CRIMSON : h < -0.42 ? NETHER_BIO.SOUL : NETHER_BIO.WASTES;
}
const FREG = 14;
function fortressAt(seed, rx, rz) {
  const r = rng(hash32(seed, rx, rz, 53)); if (r() > 0.6) return null;
  return { x: (rx * FREG + 2 + r.int(FREG - 4)) * 16 + 8, z: (rz * FREG + 2 + r.int(FREG - 4)) * 16 + 8, y: 64, arms: [18 + r.int(30), 18 + r.int(30), 18 + r.int(30), 18 + r.int(30)] };
}
// the Nether's terrain density at one spot, the way genNether interpolates it (exact on its 4-block columns)
const ND_CACHE = new Map();
function netherDensityAt(seed, x, y, z) {
  let n = ND_CACHE.get(seed); if (!n) { n = [makeNoise(seed + 101), makeNoise(seed + 102)]; ND_CACHE.set(seed, n); }
  const g = gy => { const yy = gy * 8; return n[0].n3(x / 60, yy / 34, z / 60) * 0.68 + n[1].n3(x / 20, yy / 15, z / 20) * 0.32 - 0.12 + Math.max(0, (34 - yy) / 14) + Math.max(0, (yy - 100) / 12); };
  const gy = y >> 3, fy = (y & 7) / 8; return g(gy) * (1 - fy) + g(gy + 1) * fy;
}
function genNether(seed, cx, cz) {
  const blocks = new Uint16Array(CVOL0), meta = new Uint8Array(CVOL0), biome = new Uint8Array(256), tiles = [];
  const nA = makeNoise(seed + 101), nB = makeNoise(seed + 102), nb = makeNoise(seed + 103);
  const x0 = cx * 16, z0 = cz * 16, I = (x, y, z) => (y << 8) | (z << 4) | x, R = rng(hash32(seed, cx, cz, 7));
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) biome[z * 16 + x] = netherBiome(nb, x0 + x, z0 + z);
  // density on a coarse 4x8x4 grid, trilinearly interpolated (as Java does) to keep generation cheap
  const GY = 17, D = new Float32Array(5 * 5 * GY);
  for (let gx = 0; gx < 5; gx++) for (let gz = 0; gz < 5; gz++) for (let gy = 0; gy < GY; gy++) {
    const wx = x0 + gx * 4, wz = z0 + gz * 4, y = gy * 8;
    let v = nA.n3(wx / 60, y / 34, wz / 60) * 0.68 + nB.n3(wx / 20, y / 15, wz / 20) * 0.32 - 0.12;
    v += Math.max(0, (34 - y) / 14) + Math.max(0, (y - 100) / 12);
    D[(gx * 5 + gz) * GY + gy] = v;
  }
  for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
    const gx = x >> 2, gz = z >> 2, fx = (x & 3) / 4, fz = (z & 3) / 4;
    for (let y = 1; y < 127; y++) {
      const gy = y >> 3, fy = (y & 7) / 8;
      const d = (a, b, c) => D[((gx + a) * 5 + gz + b) * GY + gy + c];
      const v0 = (d(0, 0, 0) * (1 - fx) + d(1, 0, 0) * fx) * (1 - fz) + (d(0, 1, 0) * (1 - fx) + d(1, 1, 0) * fx) * fz;
      const v1 = (d(0, 0, 1) * (1 - fx) + d(1, 0, 1) * fx) * (1 - fz) + (d(0, 1, 1) * (1 - fx) + d(1, 1, 1) * fx) * fz;
      const v = v0 * (1 - fy) + v1 * fy;
      blocks[I(x, y, z)] = v > 0 ? 135 : y <= 31 ? 28 : 0;
    }
    blocks[I(x, 0, z)] = 8; blocks[I(x, 127, z)] = 8;
    for (let y = 1; y < 5; y++) if (R() < (5 - y) / 5) blocks[I(x, y, z)] = 8;
    for (let y = 123; y < 127; y++) if (R() < (y - 122) / 5) blocks[I(x, y, z)] = 8;
  }
  // biome surfaces
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const bio = biome[z * 16 + x];
    for (let y = 32; y < 122; y++) {
      const i = I(x, y, z), b = blocks[i]; if (b !== 135) continue;
      const open = blocks[I(x, y + 1, z)] === 0, n = nB.n2((x0 + x) / 9, (z0 + z) / 9 + y * 0.3);
      if (bio === NETHER_BIO.CRIMSON && open) blocks[i] = 145;
      else if (bio === NETHER_BIO.WARPED && open) blocks[i] = 146;
      else if (bio === NETHER_BIO.SOUL) { if (open || blocks[I(x, y + 2, z)] === 0) blocks[i] = n > 0 ? 138 : 139; }
      else if (bio === NETHER_BIO.BASALT) { blocks[i] = n > 0.35 ? 143 : 142; if (open && n < -0.5) blocks[i] = 141; }
      else if (bio === NETHER_BIO.WASTES && open && n > 0.55 && y < 40) blocks[i] = 138;
    }
  }
  // ores and features
  const uni = (lo, hi) => lo + R.int(hi - lo + 1);
  for (let i = 0; i < 16; i++) oreVein(blocks, R, 136, 14, uni(10, 117), 135);
  for (let i = 0; i < 10; i++) oreVein(blocks, R, 137, 10, uni(10, 117), 135);
  for (let i = 0; i < 4; i++) oreVein(blocks, R, 141, 33, uni(27, 36), 135);
  if (R() < 0.7) oreVein(blocks, R, 157, 3, uni(8, 22), 135);
  if (R() < 0.35) oreVein(blocks, R, 157, 2, uni(8, 119), 135);
  // glowstone hanging from ceilings
  for (let k = 0; k < 4; k++) {
    const x = 1 + R.int(14), z = 1 + R.int(14);
    for (let y = 120; y > 40; y--) if (blocks[I(x, y, z)] === 0 && (blocks[I(x, y + 1, z)] === 135 || blocks[I(x, y + 1, z)] === 145 || blocks[I(x, y + 1, z)] === 146)) {
      blocks[I(x, y, z)] = 140;
      for (let n = 0; n < 60; n++) { const px = x + R.int(5) - 2, py = y - R.int(8), pz = z + R.int(5) - 2; if (px < 0 || pz < 0 || px > 15 || pz > 15) continue; const ii = I(px, py, pz); if (blocks[ii] !== 0) continue; let adj = 0; for (const [dx, dy, dz] of DIR6) { const ax = px + dx, az = pz + dz; if (ax >= 0 && az >= 0 && ax < 16 && az < 16 && blocks[I(ax, py + dy, az)] === 140) adj++; } if (adj === 1) blocks[ii] = 140; }
      break;
    }
  }
  // plants, fungi and fire on the floors
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const bio = biome[z * 16 + x];
    for (let y = 32; y < 120; y++) {
      const i = I(x, y, z), b = blocks[i]; if (!b || blocks[I(x, y + 1, z)] !== 0) continue;
      const v = R();
      if (b === 145 || b === 146) {
        const crimson = b === 145;
        if (v < 0.012 && x > 1 && z > 1 && x < 14 && z < 14) { // huge fungus
          const h = 4 + R.int(8), stem = crimson ? 147 : 148, wart = crimson ? 149 : 150;
          for (let k = 1; k <= h && y + k < 122; k++) blocks[I(x, y + k, z)] = stem;
          const top = y + h, rad = 2;
          for (let dy = -2; dy <= 1; dy++) for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
            const ax = x + dx, az = z + dz, ay = top + dy; if (ay >= 122) continue;
            const ring = Math.abs(dx) === rad || Math.abs(dz) === rad;
            if (dy === 1 && ring) continue;
            if (dy < 0 && !ring) continue;
            const ii = I(ax, ay, az); if (blocks[ii] !== 0) continue;
            blocks[ii] = dy < 1 && R() < 0.08 ? 151 : (dy < 0 && R() < 0.25 ? 0 : wart);
          }
        } else if (v < 0.1) blocks[I(x, y + 1, z)] = crimson ? (v < 0.03 ? 152 : 154) : (v < 0.03 ? 153 : 155);
        else if (!crimson && v < 0.115) { const n = 1 + R.int(6); for (let k = 1; k <= n && y + k < 121 && blocks[I(x, y + k, z)] === 0; k++) { blocks[I(x, y + k, z)] = 1091; meta[I(x, y + k, z)] = k === n ? 1 : 0; } }
      } else if (b === 135 && bio === NETHER_BIO.WASTES && v < 0.004) { blocks[I(x, y + 1, z)] = 162; }
      else if (b === 138 && bio === NETHER_BIO.SOUL && v < 0.002) { for (let k = 1; k < 6; k++) blocks[I(x, y + k, z)] = 142; }
      else if (b === 135 && v < 0.002) { blocks[I(x, y + 1, z)] = R() < 0.5 ? 106 : 107; }
    }
  }
  // weeping vines hang from crimson ceilings
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    if (biome[z * 16 + x] !== NETHER_BIO.CRIMSON) continue;
    for (let y = 40; y < 121; y++) {
      const up = blocks[I(x, y + 1, z)]; if (blocks[I(x, y, z)] !== 0 || !(up === 135 || up === 149) || R() > 0.06) continue;
      const n = 1 + R.int(8); let k = 0; for (; k < n && y - k > 32 && blocks[I(x, y - k, z)] === 0; k++) blocks[I(x, y - k, z)] = 1090;
      if (k) meta[I(x, y - k + 1, z)] = 1;
    }
  }
  // nether fossils: arches of bone in soul sand valleys
  if (R() < 0.3 && STRUCTS && STRUCTS.t['nether_fossils/fossil_1']) { const fx = 3 + R.int(10), fz = 3 + R.int(10); // Mojang's nether fossils on the valley floor
    if (biome[fz * 16 + fx] === NETHER_BIO.SOUL) for (let y = 33; y < 100; y++) {
      const b = blocks[I(fx, y, fz)]; if (!(b === 138 || b === 139) || blocks[I(fx, y + 1, fz)] !== 0) continue;
      const k = 1 + R.int(14), st0 = makeStamp(blocks, meta, x0, z0); stampSingle(st0, 'nether_fossils/fossil_' + k, x0 + Math.max(0, fx - 3), y + 1, z0 + Math.max(0, fz - 3), R.int(4), tiles, R, { ignoreAir: true }); break;
    }
  } else if (R() < 0.3) { const fx = 3 + R.int(10), fz = 3 + R.int(10);
    if (biome[fz * 16 + fx] === NETHER_BIO.SOUL) for (let y = 33; y < 100; y++) {
      const b = blocks[I(fx, y, fz)]; if (!(b === 138 || b === 139) || blocks[I(fx, y + 1, fz)] !== 0) continue;
      const ax = R() < 0.5, h = 3 + R.int(4), w = 2 + R.int(3), put = (a, yy, m) => { const x = ax ? fx + a : fx, z = ax ? fz : fz + a; if (x < 0 || z < 0 || x > 15 || z > 15) return; const ii = I(x, yy, z); if (blocks[ii] === 0) { blocks[ii] = BID.bone_block; meta[ii] = m; } };
      for (let k = 1; k <= h; k++) { put(0, y + k, 0); put(w, y + k - (k > h - 1 ? 0 : 0), 0); }
      for (let a = 0; a <= w; a++) put(a, y + h + 1, ax ? 1 : 2);
      break;
    }
  }
  // lava springs (Java's spring_open and spring_closed): a source in a netherrack wall with one side open runs down as a
  // lavafall once the chunk is loaded; closed ones wait inside the rock for someone to dig into them
  // (Java's NetherPlacements: spring_open 8 tries a chunk at y 4-123, spring_closed 16 and spring_closed_double 32 at
  // y 10-117; 40 open tries here once flooded the Nether with lavafalls)
  for (let k = 0; k < 56; k++) {
    const OPEN = LEGACY.springs ? 40 : 8, x = 1 + R.int(14), z = 1 + R.int(14), y = k < OPEN && !LEGACY.springs ? 4 + R.int(120) : 10 + R.int(108), i = I(x, y, z); if (blocks[i] !== 135) continue;
    let rock = 0, air = 0; for (const j of [I(x + 1, y, z), I(x - 1, y, z), I(x, y, z + 1), I(x, y, z - 1), I(x, y - 1, z)]) { if (blocks[j] === 135) rock++; else if (blocks[j] === 0) air++; }
    if (blocks[I(x, y + 1, z)] !== 135) continue;
    if (k < OPEN ? rock === 4 && air === 1 : rock === 5) { blocks[i] = 28; meta[i] = 0; if (k < OPEN) tiles.push({ t: 'flow', i }); }
  }
  // fortresses
  const st = makeStamp(blocks, meta, x0, z0), frx = Math.floor(cx / FREG), frz = Math.floor(cz / FREG);
  for (let a = frx - 1; a <= frx + 1; a++) for (let b = frz - 1; b <= frz + 1; b++) {
    const f = fortressAt(seed, a, b); if (!f) continue;
    jStamp(st, tiles, seed, cx, cz, assembleFortress(seed, f.x - 6, f.z - 6), nfPost); // NetherFortressPieces, grown from the start chunk
  }
  stampNetherRuins(seed, st, cx, cz, tiles);
  fixConnections(blocks, meta);
  return { blocks, meta, biome, tiles };
}
// ---------- the End ----------
const END_PILLARS = (() => { const out = []; for (let i = 0; i < 10; i++) { const a = 2 * (-Math.PI + Math.PI / 10 * i); out.push([Math.floor(42 * Math.cos(a)), Math.floor(42 * Math.sin(a)), 2 + ((i * 7) % 10) / 3 | 0, 76 + ((i * 7) % 10) * 3, ((i * 7) % 10) < 2]); } return out; })();
const END_PORTAL_Y = 63;
// the outer islands as Java 1.18 shapes them (EndIslandDensityFunction.getHeightValue): here and there on the chunk grid,
// more than 64 chunks out, an island centre (a simplex value under a threshold); each raises the ground within about
// 100 / (9..21) eight-block steps of it (40 to 90 blocks), the highest of them counting, so neighbours merge into great
// highlands. That value (up to 80) sets how high the island's top stands and how deep it reaches.
const END_ISL = new Map();
function endIslandPts(seed, cx, cz) { // the island centres near a chunk: [chunk x, chunk z, steepness]
  const k = seed + ':' + cx + ':' + cz; let l = END_ISL.get(k); if (l) return l; l = [];
  const N = END_ISL.noise && END_ISL.noise.s === seed ? END_ISL.noise : (END_ISL.noise = Object.assign(makeNoise(seed + 203), { s: seed }));
  for (let a = cx - 13; a <= cx + 13; a++) for (let b = cz - 13; b <= cz + 13; b++) if (a * a + b * b > 4096 && N.n2(a * 0.87, b * 0.87) < END_ISL_T) l.push([a, b, (Math.abs(a) * 3439 + Math.abs(b) * 147) % 13 + 9]);
  if (END_ISL.size > 4096) END_ISL.clear(); END_ISL.set(k, l); return l;
}
let END_ISL_T = -0.8; // (this noise's values spread wider than Java's simplex: the threshold that gives as many centres)
function endIslandValue(seed, wx, wz) {
  const ex = wx / 8, ez = wz / 8; let f = Math.max(-100, Math.min(80, 100 - Math.hypot(ex, ez) * 8));
  for (const [a, b, st] of endIslandPts(seed, wx >> 4, wz >> 4)) { const g = 100 - Math.hypot(ex - a * 2, ez - b * 2) * st; if (g > f) f = Math.min(80, g); }
  return f;
}
// (the outer islands before they were Java's: kept to tell, in a saved chunk, the old ground from what a player did)
const endIslandTopOld = (nA, nB, wx, wz) => { const v = nA.n2(wx / 70, wz / 70) + nB.n2(wx / 25, wz / 25) * 0.15; return v > 0.5 ? 58 + Math.floor((v - 0.5) / 0.5 * 12) : -1; };
// the top of the outer islands' ground there, or -1
const endIslandTop = (seed, nB, wx, wz) => { const f = endIslandValue(seed, wx, wz); if (f <= 0 || Math.hypot(wx, wz) < 700) return -1; return 52 + Math.floor(f * 0.22 + nB.n2(wx / 24, wz / 24) * 2); };
// an end city in each 20-chunk region (Java: spacing 20, separation 11, a triangular spread over 9 chunks) where the
// island there stands 60 high or more. These outer islands are sparser than Java's, so a low spot tries a few more
// in the region before giving up (Java always finds land nearly everywhere out there). The old rule's cities stand.
// where an end city's base stands (Java's getYPositionForFeature): the lowest of the ground at its start and 5 out
// along its base floor's two sides, one into the ground (Java's first occupied height); it stands only if the ground at
// its start is 60 high or more
function endCityY(seed, a, b, nB, x, z, top) { if (LEGACY.ecy) return top + 1; const [i, , j] = ROT_V(5, 0, 5, rng(hash32(seed, a, b, 64)).int(4));
  return Math.max(60, Math.min(top, endIslandTop(seed, nB, x + i, z), endIslandTop(seed, nB, x, z + j), endIslandTop(seed, nB, x + i, z + j))); } // (never under 60: Java would have no city there; this one is kept)
function endCityAt(seed, a, b, nA, nB) {
  const r = rng(hash32(seed, a, b, 63)), old = r() <= 0.55, ox = (a * 20 + 3 + r.int(14)) * 16 + 8, oz = (b * 20 + 3 + r.int(14)) * 16 + 8, oh = 18 + r.int(8);
  if (LEGACY.endisl) { if (!old || Math.hypot(ox, oz) < 900) return null; const top = endIslandTopOld(nA, nB, ox, oz); return top >= 60 ? { x: ox, z: oz, y: top + 1, h: oh } : null; } // (the old rule on the old ground)
  if (old && Math.hypot(ox, oz) >= 900) { const top = endIslandTop(seed, nB, ox, oz); if (top >= 60) return { x: ox, z: oz, y: endCityY(seed, a, b, nB, ox, oz, top), h: oh }; }
  const q = rng(hash32(seed, a, b, 10387313));
  for (let k = 0; k < 10; k++) {
    const x = (a * 20 + ((q.int(9) + q.int(9)) >> 1)) * 16 + 8, z = (b * 20 + ((q.int(9) + q.int(9)) >> 1)) * 16 + 8;
    if (Math.hypot(x, z) < 900) continue;
    const top = endIslandTop(seed, nB, x, z); if (top >= 60) return { x, z, y: endCityY(seed, a, b, nB, x, z, top), h: 18 + q.int(8) };
  }
  return null;
}
function stampEndCity(c, st, R, tiles) {
  const P = 213, PIL = 214, ROD = 215, SLAB = 250, tileAt = (x, y, z) => ((y << 8) | ((z & 15) << 4) | (x & 15));
  const { x: cx, y: by, z: cz, h } = c;
  for (let x = cx - 4; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) for (let y = by; y <= by + h; y++) {
    const edge = Math.abs(x - cx) === 4 || Math.abs(z - cz) === 4, corner = Math.abs(x - cx) === 4 && Math.abs(z - cz) === 4, floor = (y - by) % 6 === 0;
    let id = 0, m = 0;
    if (corner) id = PIL; else if (edge) { id = P; if ((y - by) % 6 === 3 && (Math.abs(x - cx) === 1 || Math.abs(z - cz) === 1 || x === cx || z === cz)) id = 0; } else if (floor) id = P;
    if (y === by + h) { id = edge ? SLAB : P; m = edge ? 14 << 1 : 0; }
    st(x, y, z, id, m);
  }
  for (let y = by + 1; y < by + h; y += 6) { for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) st(cx + dx, y + 4, cz + dz, ROD, 1); for (let k = 0; k < 5; k++) st(cx + (k % 2 ? 1 : -1) * (k > 2 ? 2 : 1), y + k, cz + k - 2, P); }
  for (let y = by + 1; y < by + h; y++) st(cx, y, cz - 3, 97, 2); // ladder up the inside
  for (let f = 1; f < h; f += 6) if (st.get(cx + 2, by + f, cz + 2) >= 0) tiles.push({ t: 'mob', i: tileAt(cx + 2, by + f, cz + 2), mob: 'shulker' });
  if (st.get(cx, by + h + 1, cz) >= 0) tiles.push({ t: 'mob', i: tileAt(cx, by + h + 1, cz), mob: 'shulker' });
  st(cx - 2, by + 1, cz + 2, 44, 2); if (st.get(cx - 2, by + 1, cz + 2) >= 0) tiles.push({ t: 'chest', i: tileAt(cx - 2, by + 1, cz + 2), loot: rollLoot(R, 'end_city', 6) });
  // the ship: a purpur hull floating beside the tower top
  const sx = cx + 12, sy = by + h + 4, sz = cz;
  for (let x = sx - 6; x <= sx + 6; x++) { const w = x === sx - 6 || x === sx + 6 ? 1 : 2; for (let z = sz - w; z <= sz + w; z++) { st(x, sy, z, P); if (Math.abs(z - sz) === w) st(x, sy + 1, z, P); } st(x, sy - 1, sz, 49); }
  for (let y = sy + 1; y <= sy + 7; y++) st(sx, y, sz, 49);
  st(sx - 4, sy + 1, sz, ROD, 1); st(sx + 4, sy + 1, sz, ROD, 1);
  st(sx + 3, sy + 1, sz, 44, 3);
  if (st.get(sx + 3, sy + 1, sz) >= 0) { const loot = rollLoot(R, 'end_city', 5).filter(l => l[0] !== 13); loot.push([13, 'elytra', 1]); tiles.push({ t: 'chest', i: tileAt(sx + 3, sy + 1, sz), loot }); tiles.push({ t: 'mob', i: tileAt(sx - 2, sy + 1, sz), mob: 'shulker' }); }
  // a bridge from the tower roof to the ship
  for (let x = cx + 5; x < sx - 6; x++) { const y = by + h + Math.round((x - cx - 5) / (sx - 6 - cx - 5) * 4); st(x, y, sz, P); st(x, y, sz - 1, P); }
}
function genEnd(seed, cx, cz) {
  const blocks = new Uint16Array(CVOL0), meta = new Uint8Array(CVOL0), biome = new Uint8Array(256).fill(18), tiles = [];
  const nA = makeNoise(seed + 201), nB = makeNoise(seed + 202);
  const x0 = cx * 16, z0 = cz * 16, I = (x, y, z) => (y << 8) | (z << 4) | x;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = x0 + x, wz = z0 + z, d = Math.hypot(wx, wz);
    let top = -1, bot = 0;
    const r = 82 + nA.n2(wx / 50, wz / 50) * 10;
    if (d < r) { const t = 1 - d / r; top = 56 + Math.floor(t * 9 + nB.n2(wx / 24, wz / 24) * 2); bot = top - Math.floor(Math.sqrt(t) * 44 + 3 + nB.n2(wx / 13, wz / 13) * 3); }
    else if (d > 700 && LEGACY.endisl) { const v = nA.n2(wx / 70, wz / 70) + nB.n2(wx / 25, wz / 25) * 0.15; biome[z * 16 + x] = v > 0.75 ? BIOK.end_highlands : v > 0.6 ? BIOK.end_midlands : v > 0.5 ? BIOK.end_barrens : BIOK.small_end_islands; if (v > 0.5) { const t = (v - 0.5) / 0.5; top = 58 + Math.floor(t * 12); bot = top - Math.floor(t * 34 + 2); } }
    else if (d > 700) { const f = endIslandValue(seed, wx, wz); biome[z * 16 + x] = f > 40 ? BIOK.end_highlands : f >= 0 ? BIOK.end_midlands : f >= -20 ? BIOK.end_barrens : BIOK.small_end_islands; // (Java's TheEndBiomeSource: by the island value)
      if (f > 0) { top = 52 + Math.floor(f * 0.22 + nB.n2(wx / 24, wz / 24) * 2); bot = top - Math.floor(f * 0.45 + 2 + nB.n2(wx / 13, wz / 13) * 3); } }
    for (let y = Math.max(1, bot); y <= top; y++) blocks[I(x, y, z)] = 166;
  }
  const st = makeStamp(blocks, meta, x0, z0), R = rng(hash32(seed, cx, cz, 61));
  // chorus plants on the outer islands
  if (Math.hypot(x0, z0) > 700) for (let k = 0; k < 2; k++) {
    const x = 2 + R.int(12), z = 2 + R.int(12); let y = 120; while (y > 1 && blocks[I(x, y, z)] !== 166) y--;
    if (y > 1 && R() < 0.5) { const h = 3 + R.int(5); for (let j = 1; j < h; j++) blocks[I(x, y + j, z)] = 216; blocks[I(x, y + h, z)] = 217; if (R() < 0.6) { const dx = R() < 0.5 ? 1 : -1; if (x + dx > 0 && x + dx < 15) { blocks[I(x + dx, y + 2, z)] = 216; blocks[I(x + dx, y + 3, z)] = 217; } } }
  }
  // end cities: a purpur tower with shulkers and a floating ship carrying elytra
  const ECR = 20, erx = Math.floor(cx / ECR), erz = Math.floor(cz / ECR);
  for (let a = erx - 1; a <= erx + 1; a++) for (let b = erz - 1; b <= erz + 1; b++) {
    const c = endCityAt(seed, a, b, nA, nB); if (!c) continue;
    if (STRUCTS && STRUCTS.t['end_city/base_floor']) { // the real pieces: grown by EndCityGenerator around the start
      const ps = assembleEndCity(seed, c.x, c.y, c.z, rng(hash32(seed, a, b, 64)).int(4)), R = rng(hash32(seed, cx, cz, 65));
      for (const p of ps) if (st.inside(p.box[0], p.box[2], p.box[3], p.box[5])) stampPiece(st, null, p, tiles, null, R, x0, z0);
      continue;
    }
    if (!st.inside(c.x - 6, c.z - 6, c.x + 26, c.z + 6)) continue;
    stampEndCity(c, st, rng(hash32(seed, a, b, 62)), tiles);
  }
  // obsidian pillars with crystals (and iron-bar cages on the two smallest)
  for (const [px, pz, rad, h, cage] of END_PILLARS) {
    if (!st.inside(px - rad - 2, pz - rad - 2, px + rad + 2, pz + rad + 2)) continue;
    for (let x = px - rad; x <= px + rad; x++) for (let z = pz - rad; z <= pz + rad; z++) if ((x - px) ** 2 + (z - pz) ** 2 <= rad * rad + 1) for (let y = 40; y <= h; y++) st(x, y, z, 49);
    st(px, h + 1, pz, 8); st(px, h + 2, pz, 162);
    if (st.get(px, h + 1, pz) >= 0) tiles.push({ t: 'mob', i: ((h + 1) << 8) | ((pz & 15) << 4) | (px & 15), mob: 'end_crystal' });
    if (cage) for (let x = px - 2; x <= px + 2; x++) for (let z = pz - 2; z <= pz + 2; z++) for (let y = h + 1; y <= h + 4; y++) {
      const side = Math.abs(x - px) === 2 || Math.abs(z - pz) === 2; if (side || y === h + 4) st(x, y, z, 173);
    }
  }
  // the exit portal's bedrock frame (filled with portal blocks once the dragon dies)
  if (st.inside(-4, -4, 4, 4)) {
    const y = END_PORTAL_Y;
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      const d2 = x * x + z * z;
      if (d2 <= 12) { st(x, y - 1, z, 8); for (let k = y; k < y + 5; k++) st(x, k, z, 0); }
      if (d2 > 6 && d2 <= 12) st(x, y, z, 8);
    }
    for (let k = y; k < y + 4; k++) st(0, k, 0, 8);
    st(1, y + 2, 0, 45, 2); st(-1, y + 2, 0, 45, 4); st(0, y + 2, 1, 45, 3); st(0, y + 2, -1, 45, 1);
  }
  // arrival platform
  if (st.inside(98, -2, 102, 2)) for (let x = 98; x <= 102; x++) for (let z = -2; z <= 2; z++) { st(x, 48, z, 49); for (let y = 49; y <= 51; y++) st(x, y, z, 0); }
  fixConnections(blocks, meta);
  return { blocks, meta, biome, tiles };
}
// what a fence (1), pane (2), nether brick fence (3) or wall (4) joins: its own kind, full solid blocks, glass for
// panes, and a fence gate whose bars run that way (FenceBlock / WallBlock.connectsTo)
function connectsTo(k, n, nm, dx) {
  const nd = BLOCKS[n]; if (!nd) return false;
  if (nd.connect) return nd.connect === k; // wooden and nether brick fences don't join each other
  if (k === 2 && (n === 25 || /glass$/.test(nd.key))) return true;
  if (nd.gate) return (k === 1 || k === 4) && ((nm & 1) === 0) === (dx !== 0);
  return OPQ[n] && !nd.leaves;
}
// fences and panes generated by structures get their connection state here (inside the chunk)
function fixConnections(blocks, meta) {
  const I = (x, y, z) => (y << 8) | (z << 4) | x;
  for (let i = 0; i < CVOL0; i++) {
    const b = blocks[i], k = BLOCKS[b] && BLOCKS[b].connect; if (!k) continue;
    const x = i & 15, z = (i >> 4) & 15, y = i >> 8; let m = 0;
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], d) => { const ax = x + dx, az = z + dz; if (ax < 0 || az < 0 || ax > 15 || az > 15) return; const ni = I(ax, y, az); if (connectsTo(k, blocks[ni], meta[ni], dx)) m |= 1 << d; });
    meta[i] = (meta[i] & 0xf0) | m; // (the neighbouring chunks' side is joined up when both are loaded: joinConnections)
  }
}
// ---------- the 1.18 world: y -64..319 ----------
// The 1.17-style generators make a 0..255 column; it is lifted into the tall arrays and, in the overworld, the new
// depths below y 0 are made: deepslate with caves (cheese caverns, spaghetti and noodle tunnels), lava below -54,
// 1.18's deep ores, tuff, and the bedrock floor at -64 (the old floor at y 0..4 becomes deepslate, as when Java
// upgrades a world)
const DEEP_N = new Map();
function deepNoise(seed) { let n = DEEP_N.get(seed); if (!n) { n = [makeNoise(hash32(seed, 18, 1, 1)), makeNoise(hash32(seed, 18, 2, 2)), makeNoise(hash32(seed, 18, 3, 3)), makeNoise(hash32(seed, 18, 4, 4))]; if (DEEP_N.size > 4) DEEP_N.clear(); DEEP_N.set(seed, n); } return n; }
const TI = (x, y, z) => ((y - MINY) << 8) | (z << 4) | x;
const SOLB = new Uint8Array(256); // a column's ground rows (generator 6) // tall-array index of local x, z and world y
// a cave at (x, y, z)? cheese (big rounded caverns), spaghetti (long thin tunnels), noodles (thinner still)
function noiseCave(N, x, y, z) {
  const [a, b, c, d] = N;
  const ch = a.n3(x / 90, y / 45, z / 90) + 0.35 * a.n3(x / 30, y / 18, z / 30); if (ch > 0.62) return true;
  const sp1 = b.n3(x / 48, y / 32, z / 48), sp2 = c.n3(x / 48 + 31.7, y / 32, z / 48 - 17.3); if (sp1 * sp1 + sp2 * sp2 < 0.0055) return true;
  const nd1 = d.n3(x / 22, y / 18, z / 22), nd2 = d.n3(x / 22 + 91.3, y / 18 + 7.7, z / 22 - 55.1); return nd1 * nd1 + nd2 * nd2 < 0.0012 && y < 30;
}
function veinTall(blocks, R, id, size, y, x, z, repl) { // a blob of ore, as Java's OreFeature: along a line, spheres shrinking at the ends
  const a = R() * Math.PI, x0 = x + Math.sin(a) * size / 8, x1 = x - Math.sin(a) * size / 8, z0 = z + Math.cos(a) * size / 8, z1 = z - Math.cos(a) * size / 8, y0 = y + R.int(3) - 1, y1 = y + R.int(3) - 1;
  for (let i = 0; i < size; i++) { const f = i / size, cx = x0 + (x1 - x0) * f, cy = y0 + (y1 - y0) * f, cz = z0 + (z1 - z0) * f, r = ((Math.sin(f * Math.PI) + 1) * (R() * size / 16) + 1) / 2;
    for (let bx = Math.floor(cx - r); bx <= Math.floor(cx + r); bx++) for (let by = Math.floor(cy - r); by <= Math.floor(cy + r); by++) for (let bz = Math.floor(cz - r); bz <= Math.floor(cz + r); bz++) {
      if (bx < 0 || bz < 0 || bx > 15 || bz > 15 || by < MINY + 1 || by >= MAXY) continue; if ((bx + .5 - cx) ** 2 + (by + .5 - cy) ** 2 + (bz + .5 - cz) ** 2 > r * r) continue;
      const i = TI(bx, by, bz), b = blocks[i]; if (repl(b)) blocks[i] = typeof id === 'function' ? id(b) : id; } }
}
// 1.18 ore heights: [ore, deepslate ore, tries per chunk, size, lowest y, highest y, triangle (peak in the middle) or uniform]
// (Java 1.18's placements. Diamonds: a triangle from 80 below the bottom to 80 above it, so the further down the more,
// most at the very bottom - 7 small veins, 4 buried ones and a large one in every ninth chunk. A count under 1 is a chance)
const DEEP_ORES = [['diamond_ore', 'deepslate_diamond_ore', 7, 4, -144, 16, 1], ['diamond_ore', 'deepslate_diamond_ore', 4, 8, -144, 16, 1], ['diamond_ore', 'deepslate_diamond_ore', 1 / 9, 12, -144, 16, 1],
  ['redstone_ore', 'deepslate_redstone_ore', 4, 8, -64, 15, 0], ['redstone_ore', 'deepslate_redstone_ore', 8, 8, -96, -32, 1],
  ['lapis_ore', 'deepslate_lapis_ore', 2, 7, -32, 32, 1], ['lapis_ore', 'deepslate_lapis_ore', 4, 7, -64, 64, 0], ['gold_ore', 'deepslate_gold_ore', 4, 9, -64, 32, 1], ['gold_ore', 'deepslate_gold_ore', 0.5, 9, -64, -48, 0],
  ['iron_ore', 'deepslate_iron_ore', 10, 9, -24, 56, 1], ['iron_ore', 'deepslate_iron_ore', 10, 4, -64, 72, 0], ['copper_ore', 'deepslate_copper_ore', 16, 10, -16, 112, 1]];
function deepFill(blocks, meta, seed, cx, cz) {
  const N = deepNoise(seed), R = rng(hash32(seed, cx, cz, 1818)), x0 = cx * 16, z0 = cz * 16, DS = BID.deepslate, BED = BID.bedrock, LAVA = 28, TUFF = BID.tuff;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = x0 + x, wz = z0 + z;
    for (let y = MINY; y < 5; y++) { const i = TI(x, y, z);
      if (y >= 0) { if (blocks[i] === BED) blocks[i] = DS; continue; } // the old bedrock floor
      const floor = y === MINY || (y < MINY + 5 && R() < (MINY + 5 - y) / 5);
      if (floor) { blocks[i] = BED; continue; }
      blocks[i] = y > MINY + 4 && noiseCave(N, wx, y, wz) ? (y <= -55 ? LAVA : 0) : DS; meta[i] = 0; }
  }
  // tuff blobs and the deep ores
  const deepOre = { [BID.stone]: 1, [DS]: 1, [TUFF]: 1 };
  for (let k = 0; k < 2; k++) veinTall(blocks, R, TUFF, 30, MINY + 5 + R.int(60), R.int(16), R.int(16), b => b === DS);
  for (const [o, d, n, size, lo, hi, tri] of DEEP_ORES) { const O = BID[o], D = BID[d];
    for (let k = Math.floor(n) + (R() < n - Math.floor(n) ? 1 : 0); k > 0; k--) { const y = tri ? Math.round(lo + (R() + R()) / 2 * (hi - lo)) : lo + R.int(hi - lo + 1); if (y >= 0 || y <= MINY) continue; veinTall(blocks, R, b => b === DS || b === TUFF ? D : O, size, y, R.int(16), R.int(16), b => !!deepOre[b]); } }
}
// 1.18's large ore veins (OreVeinSampler): long ribbons where a vein toggle noise is strong and two ridged noises meet;
// copper in granite between y 0 and 50, iron in tuff between -60 and -8, with now and then a block of raw ore
const VEIN_N = new Map();
function oreVeins(blocks, seed, cx, cz) {
  let N = VEIN_N.get(seed); if (!N) { N = [makeNoise(hash32(seed, 118, 1, 1)), makeNoise(hash32(seed, 118, 2, 2)), makeNoise(hash32(seed, 118, 3, 3))]; if (VEIN_N.size > 4) VEIN_N.clear(); VEIN_N.set(seed, N); }
  const [T, A, B] = N, R = rng(hash32(seed, cx, cz, 1180)), x0 = cx * 16, z0 = cz * 16;
  const host = b => b === 1 || b === 76 || b === BID.tuff || b === BID.granite || b === BID.diorite || b === BID.andesite;
  const C = [BID.copper_ore, BID.deepslate_copper_ore, BID.raw_copper_block, BID.granite], I = [BID.iron_ore, BID.deepslate_iron_ore, BID.raw_iron_block, BID.tuff];
  for (let y = -60; y <= 50; y++) { if (y > -8 && y < 0) continue;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = x0 + x, wz = z0 + z, t = T.n3(wx / 110, y / 110, wz / 110), copper = t > 0; if (copper ? y < 0 : y > -8) continue;
      const edge = copper ? Math.min(y, 50 - y) : Math.min(y + 60, -8 - y), need = 0.4 + (edge < 20 ? (20 - edge) / 20 * 0.2 : 0); if (Math.abs(t) < need) continue;
      if (Math.max(Math.abs(A.n3(wx / 24, y / 24, wz / 24)), Math.abs(B.n3(wx / 24 + 51.3, y / 24, wz / 24 - 7.7))) > 0.08) continue;
      const i = TI(x, y, z); if (!host(blocks[i]) || R() > 0.7) continue;
      const S = copper ? C : I, rich = 0.1 + Math.min(1, (Math.abs(t) - 0.4) / 0.2) * 0.2;
      blocks[i] = R() < rich ? (R() < 0.02 ? S[2] : y < 0 ? S[1] : S[0]) : S[3];
    } }
}
// 1.18's aquifers: the caves below a region's own water level are flooded, the level picked per region (warped, so the
// edges wander); where a region's water meets a drier one a wall of stone holds it (as Java's aquifer barriers)
function aquifers(blocks, seed, cx, cz, keep) {
  const N = deepNoise(seed), x0 = cx * 16, z0 = cz * 16, lv = new Int16Array(18 * 18), top = new Int16Array(256);
  const level = (wx, wz) => { const rx = Math.floor((wx + N[1].n2(wx / 40, wz / 40) * 12) / 48), rz = Math.floor((wz + N[2].n2(wx / 40 + 9.1, wz / 40) * 12) / 48), h = hash32(seed, rx, rz, 4242);
    return (h & 1023) < 450 ? -48 + (h >>> 10) % 88 : -999; }; // about 44% of regions hold water, between y -48 and 39
  for (let z = -1; z <= 16; z++) for (let x = -1; x <= 16; x++) lv[(z + 1) * 18 + x + 1] = level(x0 + x, z0 + z);
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { let y = SEA + 80; while (y > MINY && blocks[TI(x, y, z)] === 0) y--; top[z * 16 + x] = y; }
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const L = lv[(z + 1) * 18 + x + 1]; if (L < -54) continue;
    const roof = Math.min(L, top[z * 16 + x] - 10);
    for (let y = -54; y <= roof; y++) { const i = TI(x, y, z); if (blocks[i] !== 0) continue; if (keep && y >= 0 && keep.has((y << 8) | (z << 4) | x)) continue; // (a structure's rooms and halls)
      let wall = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (lv[(z + 1 + dz) * 18 + x + 1 + dx] < y) { wall = true; break; }
      blocks[i] = wall ? (y < 0 ? 76 : 1) : 27; }
  }
}
// 1.18's cave biomes, through every cave from the bottom of the world up to a little under the surface, column by
// column (so their edges follow the biome, not the chunk): lush caves - moss on floors and ceilings in patches, moss
// carpets, grass, azaleas, dripleaves, clay-bottomed pools, cave vines with glow berries and spore blossoms hanging;
// dripstone caves - dripstone blocks in patches with stalactites above and stalagmites below
// 1.18's cave biomes as Java decorates them (its placed features, each tried so many times a chunk at a random spot
// that has to fall in the biome and in a cave; here every feature stays inside its own chunk):
//  - dripstone caves: large_dripstone (10-48: great cones of dripstone blocks from floor and ceiling, often meeting),
//    dripstone_cluster (48-96: the floor and ceiling turned to dripstone 2-4 deep, puddles, stalactites and stalagmites
//    tallest in the middle, meeting tip to tip), pointed_dripstone (256-512: single spikes on a little dripstone patch)
//  - lush caves: moss_patch on the floor (125: moss with grass, moss carpets, azaleas), moss on the ceiling (125, a cave
//    vine now and then), cave_vines (188: up to 20 long, glow berries one in five), clay patches and clay pools with
//    dripleaves (62), spore_blossom (25), vines on the walls (256), and a rooted azalea tree or two: the tree up on the
//    surface, rooted dirt down to the cave and hanging roots under its ceiling
function caveBiomes(blocks, meta, seed, cx, cz) {
  const x0 = cx * 16, z0 = cz * 16, R = rng(hash32(seed, cx, cz, 1881)), TUFF = BID.tuff;
  const rocky = b => b === 1 || b === 76 || b === 3 || b === 10 || b === 91 || b === 92 || b === 93 || b === TUFF || b === 85 || b === 87 || b === 53 || b === 2;
  const inC = (x, z) => x >= 0 && x < 16 && z >= 0 && z < 16;
  const get = (x, y, z) => inC(x, z) && y >= MINY && y < MAXY ? blocks[TI(x, y, z)] : 1;
  const set = (x, y, z, b, m = 0) => { if (!inC(x, z) || y < MINY + 1 || y >= MAXY) return; const i = TI(x, y, z); blocks[i] = b; meta[i] = m; };
  const air = (x, y, z) => get(x, y, z) === 0;
  const tops = new Int16Array(256); for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { let t = SEA + 120; while (t > MINY && blocks[TI(x, t, z)] === 0) t--; tops[z * 16 + x] = t; }
  const lushAt = new Uint8Array(256), dripAt = new Uint8Array(256); let anyL = 0, anyD = 0;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const l = isLushCaves(seed, x0 + x, z0 + z); lushAt[z * 16 + x] = l ? 1 : 0; dripAt[z * 16 + x] = !l && isDripstoneCaves(seed, x0 + x, z0 + z) ? 1 : 0; anyL |= l; anyD |= dripAt[z * 16 + x]; }
  if (!anyL && !anyD) return;
  const ri = (a, b) => a + R.int(b - a + 1);
  // a random spot in a cave in the biome (well under the surface)
  const spot = (want, pad = 0) => { const x = pad + R.int(16 - 2 * pad), z = pad + R.int(16 - 2 * pad), c = z * 16 + x; if (!want[c]) return null; const lim = Math.min(tops[c] - 8, 120); if (lim <= MINY + 8) return null; const y = MINY + 6 + R.int(lim - MINY - 6); return air(x, y, z) ? [x, y, z] : null; };
  // the dripstone features as Java places them: a height anywhere from the bottom of the world to 256, so most tries miss
  const spotJ = (want, pad = 0) => { const x = pad + R.int(16 - 2 * pad), z = pad + R.int(16 - 2 * pad), c = z * 16 + x, y = MINY + R.int(256 - MINY); if (!want[c] || y > tops[c] - 8) return null; return air(x, y, z) ? [x, y, z] : null; };
  const clampedMap = (v, a, b, lo, hi) => lo + (hi - lo) * Math.max(0, Math.min(1, (v - a) / (b - a)));
  const normal = () => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const floorOf = (x, y, z, r) => { for (let k = 0; k <= r; k++) { if (!air(x, y - k, z)) return k ? y - k + 1 : null; } return null; }; // the lowest air cell above solid ground
  const ceilOf = (x, y, z, r) => { for (let k = 0; k <= r; k++) { if (!air(x, y + k, z)) return k ? y + k - 1 : null; } return null; };
  // the floor (air over solid) or ceiling (air under solid) nearest a height, for the columns of a patch
  const floorNear = (x, y0, z, r) => { for (let k = 0; k <= r; k++) for (const y of k ? [y0 - k, y0 + k] : [y0]) if (air(x, y, z) && !air(x, y - 1, z) && get(x, y - 1, z) !== 27) return y; return null; };
  const ceilNear = (x, y0, z, r) => { for (let k = 0; k <= r; k++) for (const y of k ? [y0 + k, y0 - k] : [y0]) if (air(x, y, z) && !air(x, y + 1, z) && get(x, y + 1, z) !== 27) return y; return null; };
  if (anyD && LEGACY.drip) { // (the old dripstone caves, for a saved chunk's fix)
    const DB = 85, PD = 86;
    // large_dripstone
    for (let n = ri(10, 48); n-- > 0;) { const s = spot(dripAt, 3); if (!s) continue; const [ox, oy, oz] = s, fl = floorOf(ox, oy, oz, 30), ce = ceilOf(ox, oy, oz, 30); if (fl == null || ce == null) continue;
      const gap = ce - fl + 1; if (gap < 6) continue; const rad = Math.max(1, Math.min(ri(3, 19), Math.floor(gap * 0.33), Math.min(ox, 15 - ox, oz, 15 - oz) + 1));
      const hs = 0.4 + R() * 1.6, bluntT = 0.3 + R() * 0.6, bluntG = 0.4 + R() * 0.6, Ht = Math.min(gap, rad * hs * 2.2 + 1), Hg = Math.min(gap, rad * hs * 2.0 + 1);
      for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { const d = Math.hypot(dx, dz); if (d > rad + 0.3) continue; const x = ox + dx, z = oz + dz; if (!inC(x, z)) continue;
        const f = 1 - d / (rad + 0.5), cTop = ceilOf(x, oy, z, 30), cBot = floorOf(x, oy, z, 30); if (cTop == null || cBot == null) continue;
        const ht = Math.round(Ht * Math.pow(f, 1 / (1 + bluntT))), hg = Math.round(Hg * Math.pow(f, 1 / (1 + bluntG)));
        for (let k = 0; k < ht; k++) set(x, cTop - k, z, DB); for (let k = 0; k < hg; k++) set(x, cBot + k, z, DB);
        if (rocky(get(x, cTop + 1, z))) set(x, cTop + 1, z, DB); if (rocky(get(x, cBot - 1, z))) set(x, cBot - 1, z, DB); } }
    // dripstone_cluster
    for (let n = ri(48, 96); n-- > 0;) { const s = spot(dripAt, 1); if (!s) continue; const [ox, oy, oz] = s, fl = floorOf(ox, oy, oz, 12), ce = ceilOf(ox, oy, oz, 12); if (fl == null || ce == null) continue;
      const rx = ri(2, 8), rz = ri(2, 8), hBase = ri(3, 6), wet = 0.5 + R() * 0.3, dens = 0.3 + R() * 0.4, layer = ri(2, 4);
      for (let dx = -rx; dx <= rx; dx++) for (let dz = -rz; dz <= rz; dz++) { const x = ox + dx, z = oz + dz; if (!inC(x, z)) continue; const e = Math.hypot(dx / (rx + 0.5), dz / (rz + 0.5)); if (e > 1) continue;
        const cTop = ceilOf(x, oy, z, 12), cBot = floorOf(x, oy, z, 12); if (cTop == null || cBot == null) continue;
        const th = Math.max(1, layer - Math.round(e * 2));
        for (let k = 1; k <= th; k++) { if (rocky(get(x, cTop + k, z))) set(x, cTop + k, z, DB); if (rocky(get(x, cBot - k, z))) set(x, cBot - k, z, DB); }
        // a puddle in the floor where it can't leak
        if (R() < wet * (1 - e) * 0.35 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => inC(x + a, z + c) && !air(x + a, cBot - 1, z + c))) { set(x, cBot - 1, z, 27); continue; }
        if (R() > dens) continue;
        const gapC = cTop - cBot + 1, bias = Math.round((1 - e) * 3), hT = Math.max(0, Math.min(gapC, hBase + bias + ri(-3, 1))), hG = Math.max(0, Math.min(gapC, hT + ri(-1, 1)));
        if (hT + hG >= gapC) { const a = Math.max(1, Math.floor(gapC / 2)); for (let k = 0; k < gapC; k++) set(x, cTop - k, z, PD, k < a ? 0 : 1); } // meeting: hanging half and standing half, tip to tip
        else { for (let k = 0; k < hT; k++) set(x, cTop - k, z, PD, 0); for (let k = 0; k < hG; k++) set(x, cBot + k, z, PD, 1); } } }
    // pointed_dripstone
    for (let n = ri(256, 512); n-- > 0;) { const s = spot(dripAt, 1); if (!s) continue; const [ox, oy, oz] = s, up = R() < 0.5, at = up ? floorOf(ox, oy, oz, 12) : ceilOf(ox, oy, oz, 12); if (at == null) continue;
      const base = up ? at - 1 : at + 1; if (!rocky(get(ox, base, oz))) continue; set(ox, base, oz, DB);
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (R() < 0.7 && rocky(get(ox + a, base, oz + c))) set(ox + a, base, oz + c, DB);
      const len = R() < 0.2 ? 2 : 1; for (let k = 0; k < len; k++) { const y = up ? at + k : at - k; if (!air(ox, y, oz) || !air(ox, y + (up ? 1 : -1), oz) && k + 1 < len) break; set(ox, y, oz, PD, up ? 1 : 0); } }
  }
  else if (anyD) {
    const DB = 85, PD = 86, LAVA = 28, WATER = 27;
    const emptyW = b => b === 0 || b === WATER, emptyWL = b => b === 0 || b === WATER || b === LAVA;
    const stoneB = b => b === 1 || b === 76 || b === 91 || b === 92 || b === 93 || b === TUFF; // (Java's base_stone_overworld: what dripstone may replace)
    const baseB = b => b === DB || stoneB(b);
    // large_dripstone (Java's LargeDripstoneFeature): a cave 4 or more high with its floor and ceiling within 30; the radius
    // 3-19 (no more than a third of the height), one cone down from the ceiling and one up from the floor, each moved back
    // into the rock until its base circle is mostly in stone, the cone's height at each radius by Java's dripstone curve,
    // a lean with the wind on the big blunt ones. (Here each stays in its own chunk: a narrower cone near a chunk's edge.)
    const dripH = (f, rad, scale, blunt) => { if (f < blunt) f = blunt; const d = f / rad * 0.384, v = scale * (0.75 * Math.pow(d, 4 / 3) - Math.pow(d, 2 / 3) - Math.log(d) / 3); return Math.max(v, 0) / 0.384 * rad; };
    const embedded = (x, y, z, rad) => { if (emptyWL(get(x, y, z))) return false; for (let g = 0; g < Math.PI * 2; g += 6 / rad) if (emptyWL(get(x + Math.trunc(Math.cos(g) * rad), y, z + Math.trunc(Math.sin(g) * rad)))) return false; return true; };
    for (let n = ri(10, 48); n-- > 0;) { const s = spotJ(dripAt, 3); if (!s) continue; const [ox, oy, oz] = s, ce = ceilOf(ox, oy, oz, 30), fl = floorOf(ox, oy, oz, 30); if (ce == null || fl == null) continue;
      const H = ce - fl + 1; if (H < 4) continue;
      const j = Math.max(3, Math.min(19, Math.floor(H * 0.33))), k = Math.max(3, Math.min(ri(3, 19), j)), edge = Math.min(ox, 15 - ox, oz, 15 - oz) + 1;
      const scale = 0.4 + R() * 1.6, mk = (up, blunt) => ({ up, x: ox, y: up ? fl : ce, z: oz, rad: Math.min(k, edge), blunt, scale });
      const top = mk(false, 0.3 + R() * 0.6), bot = mk(true, 0.4 + R() * 0.6);
      let wx = 0, wz = 0; if (k >= 4 && top.blunt >= 0.6 && bot.blunt >= 0.6) { const f = R() * 0.3, g = R() * Math.PI; wx = Math.cos(g) * f; wz = Math.sin(g) * f; }
      const wind = (x, y, z) => [Math.floor(x + wx * (oy - y)), Math.floor(z + wz * (oy - y))];
      const settle = D => { while (D.rad > 1) { let y = D.y; const i = Math.min(10, Math.floor(dripH(0, D.rad, D.scale, D.blunt)));
          for (let q = 0; q < i; q++) { if (get(D.x, y, D.z) === LAVA) return false; const [a, c] = wind(D.x, y, D.z); if (embedded(a, y, c, D.rad)) { D.y = y; return true; } y += D.up ? -1 : 1; }
          D.rad = D.rad >> 1; } return false; };
      const build = D => { for (let dx = -D.rad; dx <= D.rad; dx++) for (let dz = -D.rad; dz <= D.rad; dz++) { const f = Math.hypot(dx, dz); if (f > D.rad) continue;
          let h = Math.floor(dripH(f, D.rad, D.scale, D.blunt)); if (h <= 0) continue; if (R() < 0.2) h = Math.floor(h * (0.8 + R() * 0.2));
          let y = D.y, placed = false; const lim = D.up ? tops[Math.max(0, Math.min(15, D.z + dz)) * 16 + Math.max(0, Math.min(15, D.x + dx))] + 1 : 1e9;
          for (let q = 0; q < h && y < lim; q++) { const [a, c] = wind(D.x + dx, y, D.z + dz), b = get(a, y, c);
            if (emptyWL(b)) { placed = true; set(a, y, c, DB); } else if (placed && stoneB(b)) break; y += D.up ? 1 : -1; } } };
      const t1 = settle(top), t2 = settle(bot); if (t1) build(top); if (t2) build(bot); }
    // dripstone_cluster (Java's DripstoneClusterFeature: radius 2-8, height 3-6, density 0.3-0.7, wetness about 0.3,
    // a column's chance 0.1 at the edge up to 1 four in; its spikes half the height at the middle, none 8 out, 3 either way)
    for (let n = ri(48, 96); n-- > 0;) { const s = spotJ(dripAt, 1); if (!s) continue; const [ox, oy, oz] = s, fl = floorOf(ox, oy, oz, 12), ce = ceilOf(ox, oy, oz, 12); if (fl == null || ce == null) continue;
      const rx = ri(2, 8), rz = ri(2, 8), hMax = ri(3, 6), wet = Math.max(0.1, Math.min(0.9, 0.3 + normal() * 0.1)), dens = 0.3 + R() * 0.4, layer = ri(2, 4);
      const spike = (dx, dz) => { if (R() > dens) return 0; const mean = clampedMap(Math.abs(dx) + Math.abs(dz), 0, 8, hMax / 2, 0); return Math.floor(Math.max(0, Math.min(hMax, mean + normal() * 3))); };
      for (let dx = -rx; dx <= rx; dx++) for (let dz = -rz; dz <= rz; dz++) { const x = ox + dx, z = oz + dz; if (!inC(x, z)) continue;
        const chance = clampedMap(Math.min(rx - Math.abs(dx), rz - Math.abs(dz)), 0, 4, 0.1, 1);
        const cTop = ceilOf(x, oy, z, 12), cBot = floorOf(x, oy, z, 12); if (cTop == null || cBot == null) continue;
        const th = Math.max(1, Math.round(layer * chance));
        for (let k = 1; k <= th; k++) { if (stoneB(get(x, cTop + k, z))) set(x, cTop + k, z, DB); if (stoneB(get(x, cBot - k, z))) set(x, cBot - k, z, DB); }
        if (R() >= chance) continue;
        // a puddle in the floor where it can't leak (and no stalagmite in it)
        const pool = R() < wet && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => inC(x + a, z + c) && !air(x + a, cBot - 1, z + c) && get(x + a, cBot - 1, z + c) !== 0);
        if (pool) set(x, cBot - 1, z, WATER);
        const gapC = cTop - cBot + 1, hT = spike(dx, dz), hG = pool ? 0 : Math.max(0, hT + ri(-1, 1)); /* (a stalagmite within one of the stalactite over it) */
        if (hT && hG && hT + hG >= gapC) { const a = Math.max(1, Math.floor(gapC / 2)); for (let k = 0; k < gapC; k++) set(x, cTop - k, z, PD, k < a ? 0 : 1); } // meeting: hanging half and standing half, tip to tip
        else { for (let k = 0; k < Math.min(hT, gapC - 1); k++) set(x, cTop - k, z, PD, 0); for (let k = 0; k < Math.min(hG, gapC - 1 - hT); k++) set(x, cBot + k, z, PD, 1); } } }
    // pointed_dripstone (Java's: 192-256 spots, 1-5 tries scattered about each, every try to the floor or the ceiling within
    // 12; a patch of dripstone blocks spreading from the one it grows from, a spike one high, two one time in five)
    const patchDB = (x, y, z) => { const pl = (a, b, c) => { if (stoneB(get(a, b, c))) set(a, b, c, DB); }; pl(x, y, z);
      const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      for (const [a, c] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) if (R() <= 0.7) { const p = [x + a, y, z + c]; pl(...p); if (R() <= 0.5) { const d = D6[R.int(6)], q = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; pl(...q); if (R() <= 0.5) { const e = D6[R.int(6)]; pl(q[0] + e[0], q[1] + e[1], q[2] + e[2]); } } } };
    const cn = (sd, lo, hi) => Math.max(lo, Math.min(hi, Math.round(normal() * sd)));
    for (let n = ri(192, 256); n-- > 0;) { const x0c = R.int(16), z0c = R.int(16), y0 = MINY + R.int(256 - MINY);
      for (let t = ri(1, 5); t-- > 0;) { const x = x0c + cn(3, -10, 10), z = z0c + cn(3, -10, 10); let y = y0 + cn(0.6, -2, 2); if (!inC(x, z) || !dripAt[z * 16 + x] || y > tops[z * 16 + x] - 8) continue;
        const down = R() < 0.5; if (!emptyW(get(x, y, z))) continue; let q = 0; while (q < 12 && emptyW(get(x, y + (down ? -1 : 1), z))) { y += down ? -1 : 1; q++; } if (q >= 12 && emptyW(get(x, y + (down ? -1 : 1), z))) continue;
        const ab = baseB(get(x, y + 1, z)), be = baseB(get(x, y - 1, z)); if (!ab && !be) continue; const up = ab && be ? R() < 0.5 : be, d = up ? 1 : -1;
        patchDB(x, y - d, z); const len = R() < 0.2 && emptyW(get(x, y + d, z)) ? 2 : 1;
        if (baseB(get(x, y - d, z))) for (let k = 0; k < len; k++) set(x, y + k * d, z, PD, up ? 1 : 0); } }
  }
  if (anyL) {
    const MOSS = 87, CARPET = 1043, VINES = 1044, SPORE = 1045, BDL = 1046, BDS = 1047, SDL = 1048, ROOTED = 1049, HANG = 1050, AZ = 1039, FAZ = 1040;
    const patch = (ox, oz, rad, f) => { for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { const d = Math.hypot(dx, dz); if (d > rad + (R() < 0.3 ? 0.9 : 0)) continue; f(ox + dx, oz + dz, d / (rad + 0.5)); } };
    const veg = (x, y, z) => { const v = R() * 96; if (v < 4) set(x, y, z, FAZ); else if (v < 11) set(x, y, z, AZ); else if (v < 36) set(x, y, z, CARPET); else if (v < 86) set(x, y, z, 29); else if (air(x, y + 1, z)) { set(x, y, z, 1110); set(x, y + 1, z, 1110, 8); } else set(x, y, z, 29); };
    const vine = (x, y, z, max) => { let k = 0; while (k < max && air(x, y - k, z)) { set(x, y - k, z, VINES, R() < 0.2 ? 1 : 0); k++; } };
    // moss on the floor (Java tries 125 times over the whole height; these caves are smaller and lower: more tries
    // give the same cover, most of the floor)
    for (let n = 800; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [ox, oy, oz] = s, fl = floorOf(ox, oy, oz, 12); if (fl == null) continue;
      patch(ox, oz, ri(4, 7), (x, z) => { const f = floorNear(x, fl, z, 5); if (f == null || !rocky(get(x, f - 1, z))) return; set(x, f - 1, z, MOSS); if (R() < 0.8 && air(x, f, z)) veg(x, f, z); }); }
    // moss on the ceiling, a cave vine now and then
    for (let n = 500; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [ox, oy, oz] = s, ce = ceilOf(ox, oy, oz, 12); if (ce == null) continue;
      patch(ox, oz, ri(4, 7), (x, z) => { const c = ceilNear(x, ce, z, 5); if (c == null || !rocky(get(x, c + 1, z))) return; set(x, c + 1, z, MOSS); if (R() < 0.08) vine(x, c, z, ri(1, 4)); }); }
    // cave vines
    for (let n = 188; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [ox, oy, oz] = s, ce = ceilOf(ox, oy, oz, 12); if (ce == null || !rocky(get(ox, ce + 1, oz))) continue; vine(ox, ce, oz, ri(1, 20)); }
    // clay patches and pools with dripleaves
    for (let n = 62; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [ox, oy, oz] = s, fl = floorOf(ox, oy, oz, 12); if (fl == null) continue; const pool = R() < 0.5;
      const drip = (x, y, z) => { if (R() < 0.5 || !air(x, y + 1, z)) set(x, y, z, SDL); else { const h = ri(0, 4); let k = 0; while (k < h && air(x, y + k + 1, z)) { set(x, y + k, z, BDS); k++; } set(x, y + k, z, BDL, R.int(4)); } };
      patch(ox, oz, ri(4, 7), (x, z, e) => { const f = floorNear(x, fl, z, 5); if (f == null || !rocky(get(x, f - 1, z))) return;
        for (let k = 1; k <= (pool ? 3 : 1); k++) if (rocky(get(x, f - k, z))) set(x, f - k, z, 53);
        if (pool && e < 0.75 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => inC(x + a, z + c) && (rocky(get(x + a, f - 1, z + c)) || get(x + a, f - 1, z + c) === 27))) { set(x, f - 1, z, 27); if (R() < 0.1) drip(x, f, z); }
        else if (R() < (pool ? 0.1 : 0.05) && air(x, f, z)) drip(x, f, z); }); }
    // spore blossoms
    for (let n = 25; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [ox, oy, oz] = s, ce = ceilOf(ox, oy, oz, 12); if (ce != null && rocky(get(ox, ce + 1, oz))) set(ox, ce, oz, SPORE); }
    // vines on the walls (meta: the face they hang on)
    for (let n = 256; n-- > 0;) { const s = spot(lushAt); if (!s) continue; const [x, y, z] = s;
      for (const [a, c, m] of [[0, -1, 2], [0, 1, 3], [-1, 0, 4], [1, 0, 5]]) if (rocky(get(x + a, y, z + c)) && inC(x + a, z + c)) { set(x, y, z, 222, m); break; } }
    // rooted azalea trees: up on the surface over the cave, rooted dirt down to it, hanging roots under its ceiling
    for (let n = ri(1, 2); n-- > 0;) { const s = spot(lushAt, 3); if (!s) continue; const [ox, oy, oz] = s, ce = ceilOf(ox, oy, oz, 12); if (ce == null) continue;
      const top = tops[oz * 16 + ox]; if (top - ce > 100 || top < SEA) continue; const g = get(ox, top, oz); if (g !== 2 && g !== 3 && g !== 87) continue;
      for (let y = ce + 1; y < top; y++) { if (rocky(get(ox, y, oz)) || get(ox, y, oz) === 3) set(ox, y, oz, ROOTED); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (R() < 0.25 && (rocky(get(ox + a, y, oz + c)) || get(ox + a, y, oz + c) === 3)) set(ox + a, y, oz + c, ROOTED); }
      set(ox, top, oz, ROOTED);
      for (let k = 0; k < 20; k++) { const x = ox + ri(-3, 3), z = oz + ri(-3, 3), c = ceilOf(x, ce - 2, z, 4); if (c != null && rocky(get(x, c + 1, z)) || c != null && get(x, c + 1, z) === ROOTED) set(x, c, z, HANG); }
      // the tree (Java's azalea tree: a short trunk, a round head of azalea leaves, some in flower)
      const h = ri(3, 4); for (let k = 1; k <= h; k++) set(ox, top + k, oz, 19);
      for (let dy = h - 1; dy <= h + 2; dy++) { const r = dy >= h + 2 ? 1 : 2; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.abs(a) === r && Math.abs(c) === r && R() < 0.6) continue; const y = top + dy; if (get(ox + a, y, oz + c) === 0) set(ox + a, y, oz + c, R() < 0.3 ? 1042 : 1041); } } }
  }
}
function genTall(r, dim, seed, cx, cz) {
  const off = (0 - MINY) << 8, blocks = new Uint16Array(CVOL), meta = new Uint8Array(CVOL);
  blocks.set(r.blocks, off); meta.set(r.meta, off);
  if (dim === 0) deepFill(blocks, meta, seed, cx, cz);
  if (dim === 0 && GENV >= 3) { oreVeins(blocks, seed, cx, cz); aquifers(blocks, seed, cx, cz, r.keep); caveBiomes(blocks, meta, seed, cx, cz); }
  for (const t of r.tiles) if (t.i != null) t.i += off;
  const light = new Uint8Array(CVOL); lightChunk(blocks, light, meta);
  return { blocks, meta, light, biome: r.biome, tiles: r.tiles };
}
function genChunk(seed, cx, cz, dim, exp) { const r = genChunk0(seed, cx, cz, dim, exp); r.keep = J_KEEP; return genTall(r, dim, seed, cx, cz); }
function genChunk0(seed, cx, cz, dim, exp) {
  J_FIX = false; J_KEEP = null;
  if (dim === -1) return genNether(seed, cx, cz);
  if (dim === 1) return genEnd(seed, cx, cz);
  if (GENV >= 3) exp = true; // 1.18: lush caves are a normal part of the world
  const G = makeGen(seed);
  const blocks = new Uint16Array(CVOL0), meta = new Uint8Array(CVOL0);
  const biome = new Uint8Array(256), hgt = new Int16Array(18 * 18), bpad = new Uint8Array(18 * 18), vpad = new Uint8Array(18 * 18), vbio = new Uint8Array(256), K = BIOK;
  const x0 = cx * CW, z0 = cz * CW;
  for (let z = -1; z <= 16; z++) for (let x = -1; x <= 16; x++) { const c = G.column(x0 + x, z0 + z); hgt[(z + 1) * 18 + x + 1] = c[0]; bpad[(z + 1) * 18 + x + 1] = c[1]; vpad[(z + 1) * 18 + x + 1] = c[2]; }
  const I = (x, y, z) => (y << 8) | (z << 4) | x;
  const R = rng(hash32(seed, cx, cz, 1));
  const STONE = 1, WATER = 27, LAVA = 28;
  // 1. base terrain + surface
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const h = hgt[(z + 1) * 18 + x + 1], b = bpad[(z + 1) * 18 + x + 1], v = vpad[(z + 1) * 18 + x + 1];
    biome[z * 16 + x] = b; vbio[z * 16 + x] = v;
    const gN = G.nX.n2((x0 + x) / 11, (z0 + z) / 11), steep = v === K.shattered_savanna || v === K.shattered_savanna_plateau;
    const wx = x0 + x, wz = z0 + z;
    const dsl = 7 + Math.floor(G.nX.n2(wx / 9, wz / 9) * 3);
    const depth = 3 + Math.floor((G.nD.n2(wx / 7, wz / 7) + 1) * 1.2);
    let slope = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) slope = Math.max(slope, Math.abs(hgt[(z + 1 + dz) * 18 + x + 1 + dx] - h));
    const pick = (y, d, h) => { // the block d deep under a surface at height h
      let id = y < dsl ? 76 : STONE;
      if (v >= K.meadow) { // 1.18 mountains: bare stone where steep, snow above, calcite in the stony peaks, powder snow pockets
        const steepS = slope > 3, pw = gN > 0.42 && d < 2 && !steepS;
        if (v === K.stony_peaks) { if (d < 4 && gN > 0.3) id = 74; else if (d < 3 && gN < -0.55) id = 10; }
        else if (v === K.jagged_peaks) { if (!steepS && d < 2) id = 50; }
        else if (v === K.frozen_peaks) { if (d < 2) id = steepS ? (gN > 0 ? 206 : STONE) : gN > 0.25 ? 206 : gN < -0.4 ? 52 : 50; }
        else if (v === K.snowy_slopes) { if (d < 2 && !steepS) id = pw ? 98 : 50; }
        else if (v === K.grove) { if (pw) id = 98; else if (d === 0) id = 2; else if (d < depth) id = 3; }
        else { if (d === 0) id = 2; else if (d < depth) id = 3; } // meadow
      }
      else if (v === K.stone_shore) { if (h < SEA && d < 2 && gN > 0.2) id = 10; } // bare stone (gravel under water)
      else if (b === BIO.DESERT) { if (d < 4) id = 9; else if (d < 7) id = 26; }
      else if (b === BIO.BADLANDS) { // red sand over horizontal bands of coloured terracotta
        if (d < 1 && h < 80) id = 201;
        else if (d < 18 + (h - SEA) * 0.6) { const band = (y + Math.floor(G.nX.n2(wx / 60, wz / 60) * 3) + 64) % 12; id = band === 0 || band === 7 ? 196 : 195; meta[I(x, y, z)] = band === 0 ? 1 : band === 7 ? 14 : 0; if (band === 3 || band === 4) { id = 196; meta[I(x, y, z)] = [4, 12][band - 3]; } if (band === 9) { id = 196; meta[I(x, y, z)] = 8; } }
      }
      else if (b === BIO.BEACH) { if (d < 4) id = 9; else if (d < 6) id = 26; }
      else if ((v === K.wooded_badlands_plateau || v === K.modified_wooded_badlands_plateau) && h > 84 && d < 2) id = d === 0 ? (gN > 0.1 ? 205 : 2) : 3; // coarse dirt and grass on the wooded plateau
      else if (isOceanBio(b) || b === BIO.RIVER) { if (d < 3) id = b === BIO.WARM_OCEAN ? 9 : b === BIO.COLD_OCEAN || b === BIO.FROZEN_OCEAN ? (G.nX.n2(wx / 12, wz / 12) > 0.3 ? 9 : 10) : h < SEA - 12 ? 10 : (G.nX.n2(wx / 12, wz / 12) > 0.55 ? 53 : 9); }
      else if (b === BIO.MOUNTAINS) {
        if ((v === K.gravelly_mountains || v === K.modified_gravelly_mountains) && d < 4 && gN > -0.15) id = 10; // gravel slopes
        else if (h > 92 || slope > 2) { if (d === 0 && h > 98 && slope <= 2) id = 50; }
        else if (d === 0) id = 2; else if (d < depth) id = 3;
      }
      else if (b === BIO.MUSHROOM) { if (d === 0) id = 204; else if (d < depth) id = 3; }
      else if (steep && slope > 3 && d < depth) id = STONE; // shattered savanna: bare stone cliffs
      else if (v >= K.giant_tree_taiga && v <= K.giant_spruce_taiga_hills && d === 0 && h >= SEA) id = gN > 0.25 ? 205 : gN > -0.35 ? 203 : 2; // podzol and coarse dirt
      else { if (d === 0) id = h < SEA ? 3 : 2; else if (d < depth) id = 3; }
      return id;
    };
    if (GENV >= 6) { // 3D ground: every surface (the floor under an overhang too) gets its own layers; pockets under the sea fill with water
      G.solidCol(wx, wz, SOLB); let run = -1, hs = h;
      for (let y = h; y >= 0; y--) { if (!SOLB[y]) { run = -1; if (y <= SEA) blocks[I(x, y, z)] = WATER; continue; } if (run < 0) { run = 0; hs = y; } else run++; blocks[I(x, y, z)] = pick(y, run, hs); }
    } else for (let y = 0; y <= h; y++) blocks[I(x, y, z)] = pick(y, h - y, h);
    for (let y = h + 1; y <= SEA; y++) blocks[I(x, y, z)] = WATER;
    if (GENV >= 6 && b === BIO.SWAMP && h === SEA && G.nX.n2(wx / 18 + 40.5, wz / 18) > 0) blocks[I(x, h, z)] = WATER; // Java's swamp surface: pools at the water line
    if ((isOceanBio(b) || b === BIO.TUNDRA || b === BIO.SNOWY_TAIGA || b === BIO.RIVER) && BIOMES[v][4] <= 0.15 && h < SEA) blocks[I(x, SEA, z)] = 52; // frozen oceans and rivers
    blocks[I(x, 0, z)] = GENV >= 3 ? 76 : 8; // 1.18: the old floor is deepslate the caves cut through (deepFill makes the depths below)
    for (let y = 1; y < 5; y++) if (R() < (5 - y) / 5 && GENV < 3) blocks[I(x, y, z)] = 8;
  }
  // 2. carvers (caves + ravines) seeded from surrounding chunks
  const carvable = id => id === 1 || id === 2 || id === 3 || id === 76 || id === 26 || id === 50 || (id >= 11 && id <= 18) || id === 91 || id === 92 || id === 93 || id === 75 || id === 10 || id === 9;
  function carveBlob(px, py, pz, rh, rv) {
    const minX = Math.max(0, Math.floor(px - x0 - rh) - 1), maxX = Math.min(15, Math.floor(px - x0 + rh) + 1);
    const minZ = Math.max(0, Math.floor(pz - z0 - rh) - 1), maxZ = Math.min(15, Math.floor(pz - z0 + rh) + 1);
    if (minX > maxX || minZ > maxZ) return;
    const minY = Math.max(GENV >= 3 ? 0 : 1, Math.floor(py - rv) - 1), maxY = Math.min(CH0 - 8, Math.floor(py + rv) + 1);
    for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) for (let y = maxY + 1; y >= minY - 1; y--) {
      if (y < 0 || y >= CH0) continue; const b = blocks[I(x, y, z)]; if (b === WATER || b === 52) return;
    }
    for (let x = minX; x <= maxX; x++) {
      const dx = (x + x0 + 0.5 - px) / rh;
      for (let z = minZ; z <= maxZ; z++) {
        const dz = (z + z0 + 0.5 - pz) / rh; if (dx * dx + dz * dz >= 1) continue;
        let grass = false;
        for (let y = maxY; y >= minY; y--) {
          const dy = (y + 0.5 - py) / rv; if (dy <= -0.7 || dx * dx + dy * dy + dz * dz >= 1) continue;
          const i = I(x, y, z), b = blocks[i];
          if (b === 2) grass = true;
          if (!carvable(b)) continue;
          if ((b === 9 || b === 10) && blocks[I(x, Math.min(CH0 - 1, y + 1), z)] === WATER) continue;
          blocks[i] = y <= 10 && GENV < 3 ? LAVA : 0; // 1.18 carvers only leave lava below y -55 (deepFill)
          if (grass && y > 0 && blocks[I(x, y - 1, z)] === 3) blocks[I(x, y - 1, z)] = 2;
        }
      }
    }
  }
  for (let ox = cx - 8; ox <= cx + 8; ox++) for (let oz = cz - 8; oz <= cz + 8; oz++) {
    const bl = caveBlobs(seed, ox, oz);
    for (let i = 0; i < bl.length; i += 5) {
      const px = bl[i], pz = bl[i + 2], rh = bl[i + 3];
      if (px + rh < x0 - 1 || px - rh > x0 + 17 || pz + rh < z0 - 1 || pz - rh > z0 + 17) continue;
      carveBlob(px, bl[i + 1], pz, rh, bl[i + 4]);
    }
  }
  // 2b. 1.18 noise caves: cheese caverns and spaghetti / noodle tunnels through the stone, kept a few blocks under the
  // ground (now and then one breaks the surface, as Java's cave entrances do) and away from the sea floor
  if (GENV >= 3) { const N = deepNoise(seed);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const h = hgt[(z + 1) * 18 + x + 1], wx = x0 + x, wz = z0 + z, open = G.nX.n2(wx / 70 + 3.1, wz / 70 - 8.3) > 0.62, top = h < SEA ? Math.min(h - 8, SEA - 14) : open ? h : h - 6;
      for (let y = GENV >= 3 ? 0 : 1; y <= top; y++) { const i = I(x, y, z), b = blocks[i]; if (!carvable(b) || !noiseCave(N, wx, y, wz)) continue; blocks[i] = 0; }
    } }
  // 3. ores and blobs (start inside chunk, clipped to chunk)
  function vein(id, size, y, onlyStone) {
    const x = R() * 16, z = R() * 16;
    const a = R() * Math.PI, s8 = size / 8;
    const xa = x + Math.sin(a) * s8, xb = x - Math.sin(a) * s8, za = z + Math.cos(a) * s8, zb = z - Math.cos(a) * s8;
    const ya = y + R.int(3) - 2, yb = y + R.int(3) - 2;
    for (let i = 0; i < size; i++) {
      const t = i / size, px = xa + (xb - xa) * t, py = ya + (yb - ya) * t, pz = za + (zb - za) * t;
      const rr = ((Math.sin(Math.PI * t) + 1) * R() * size / 16 + 1) / 2;
      const ax0 = Math.max(0, Math.floor(px - rr)), ax1 = Math.min(15, Math.floor(px + rr));
      const az0 = Math.max(0, Math.floor(pz - rr)), az1 = Math.min(15, Math.floor(pz + rr));
      const ay0 = Math.max(1, Math.floor(py - rr)), ay1 = Math.min(CH0 - 1, Math.floor(py + rr));
      if (ax0 > ax1 || az0 > az1 || ay0 > ay1) continue;
      const r2 = rr * rr;
      for (let bx = ax0; bx <= ax1; bx++) for (let by = ay0; by <= ay1; by++) for (let bz = az0; bz <= az1; bz++) {
        const dx = bx + 0.5 - px, dy = by + 0.5 - py, dz = bz + 0.5 - pz;
        if (dx * dx + dy * dy + dz * dz >= r2) continue;
        const i2 = I(bx, by, bz), cur = blocks[i2];
        if (cur === 1) blocks[i2] = id; else if (cur === 76 && !onlyStone) blocks[i2] = ORE_SWAP[id] || (id === 75 ? 75 : 76);
      }
    }
  }
  const uni = (lo, hi) => lo + R.int(hi - lo + 1);
  const tri = (c, s) => c + R.int(s) - R.int(s);
  // dirt/gravel: 1.17 spreads 10/8 blobs over the full 0..255 height
  for (let i = 0; i < 10; i++) vein(3, 33, uni(0, 255), 1);
  for (let i = 0; i < 8; i++) vein(10, 33, uni(0, 255), 1);
  for (const id of [91, 92, 93]) for (let i = 0; i < 10; i++) vein(id, 33, uni(0, 79), 1);
  for (let i = 0; i < 2; i++) vein(75, 33, uni(0, 16), 0);
  if (GENV >= 3) { // 1.18's ore heights (the part above y 0; the depths get theirs in deepFill): coal and iron high in the mountains too
    const ok = y => y >= 1 && y < CH0 - 1;
    for (let i = 0; i < 30; i++) { const y = uni(136, 320); if (ok(y)) vein(13, 17, y); }
    for (let i = 0; i < 20; i++) { const y = tri(96, 96); if (ok(y)) vein(13, 17, y); }
    for (let i = 0; i < 90; i++) { const y = tri(232, 152); if (ok(y)) vein(12, 9, y); }
    for (let i = 0; i < 10; i++) { const y = tri(16, 40); if (ok(y)) vein(12, 9, y); }
    for (let i = 0; i < 10; i++) vein(12, 4, uni(0, 72));
    for (let i = 0; i < 16; i++) { const y = tri(48, 64); if (ok(y)) vein(14, 10, y); }
    for (let i = 0; i < 4; i++) { const y = tri(-16, 48); if (ok(y)) vein(11, 9, y); }
    if (biome[8 * 16 + 8] === BIO.BADLANDS) for (let i = 0; i < 50; i++) vein(11, 9, uni(32, 250));
    for (let i = 0; i < 4; i++) { const y = uni(-64, 15); if (ok(y)) vein(16, 8, y); }
    for (let i = 0; i < 2; i++) { const y = tri(0, 32); if (ok(y)) vein(17, 7, y); }
    for (let i = 0; i < 4; i++) { const y = uni(-64, 64); if (ok(y)) vein(17, 7, y); }
    for (let i = 0; i < 7; i++) { const y = tri(-64, 80); if (ok(y)) vein(15, 4, y); }
    if (biome[8 * 16 + 8] === BIO.MOUNTAINS || vbio[8 * 16 + 8] >= K.meadow) for (let i = 0; i < 100; i++) { const y = tri(232, 248); if (!ok(y)) continue; const i2 = I(R.int(16), y, R.int(16)); if (blocks[i2] === 1) blocks[i2] = 18; } // emeralds in the mountains
  } else {
  for (let i = 0; i < 20; i++) vein(13, 17, uni(0, 127));
  for (let i = 0; i < 20; i++) vein(12, 9, uni(0, 63));
  for (let i = 0; i < 6; i++) vein(14, 10, tri(48, 48));
  for (let i = 0; i < 2; i++) vein(11, 9, uni(0, 31));
  for (let i = 0; i < 8; i++) vein(16, 8, uni(0, 15));
  vein(15, 8, uni(0, 15));
  vein(17, 7, tri(16, 16));
  if (biome[8 * 16 + 8] === BIO.MOUNTAINS) for (let i = 3 + R.int(6); i > 0; i--) { const i2 = I(R.int(16), uni(4, 31), R.int(16)); if (blocks[i2] === 1) blocks[i2] = 18; }
  }
  // infested stone (silverfish) in mountains: 7 veins of up to 9 blocks below y 64, as vanilla (hashed, so other features keep their random rolls)
  if (biome[8 * 16 + 8] === BIO.MOUNTAINS) for (let v = 0; v < 7; v++) {
    let x = hash32(seed, cx * 16 + v, cz, 401) & 15, y = hash32(seed, cx, cz * 16 + v, 402) % 64, z = hash32(seed, cx + v, cz, 403) & 15;
    for (let k = 0; k < 9; k++) { const i2 = I(x, y, z); if (blocks[i2] === 1) blocks[i2] = 1115; else if (blocks[i2] === 76) { blocks[i2] = 1115; meta[i2] = 6; }
      const d = hash32(seed, v, k, cx * 31 + cz) % 6; x = Math.max(0, Math.min(15, x + (d === 0 ? 1 : d === 1 ? -1 : 0))); y = Math.max(1, Math.min(63, y + (d === 2 ? 1 : d === 3 ? -1 : 0))); z = Math.max(0, Math.min(15, z + (d === 4 ? 1 : d === 5 ? -1 : 0))); }
  }
  const tiles = [];
  // 4. amethyst geode (1.17)
  if (R.int(24) === 0) {
    const gx = 8 + R.int(3) - 1, gz = 8 + R.int(3) - 1, gy = 8 + R.int(32);
    if (gy + 7 < hgt[(gz + 1) * 18 + gx + 1] - 2) {
      const sc = 0.85 + R() * 0.3;
      for (let x = gx - 7; x <= gx + 7; x++) for (let y = gy - 7; y <= gy + 7; y++) for (let z = gz - 7; z <= gz + 7; z++) {
        if (x < 0 || z < 0 || x > 15 || z > 15 || y < 2) continue;
        const d = Math.sqrt((x - gx) ** 2 + (y - gy) ** 2 * 1.1 + (z - gz) ** 2) / sc + G.nX.n3(x * 0.4, y * 0.4, z * 0.4 + cx) * 0.6;
        const i2 = I(x, y, z);
        if (d < 3.3) blocks[i2] = 0;
        else if (d < 4.3) blocks[i2] = R() < 0.083 ? 72 : 71;
        else if (d < 5.3) blocks[i2] = 74;
        else if (d < 6.3) blocks[i2] = 105;
      }
      for (let x = gx - 5; x <= gx + 5; x++) for (let y = gy - 5; y <= gy + 5; y++) for (let z = gz - 5; z <= gz + 5; z++) {
        if (x < 1 || z < 1 || x > 14 || z > 14 || y < 2 || blocks[I(x, y, z)] !== 72) continue;
        for (const [dx, dy, dz, f] of [[1, 0, 0, 5], [-1, 0, 0, 4], [0, 1, 0, 1], [0, -1, 0, 0], [0, 0, 1, 3], [0, 0, -1, 2]]) {
          const j = I(x + dx, y + dy, z + dz); if (blocks[j] === 0 && R() < 0.35) { const s = R.int(4); blocks[j] = s === 3 ? 73 : 1024 + s; meta[j] = 1 + f; }
        }
      }
    }
  }
  // 5. dungeon (monster room)
  if (R.int(3) === 0) {
    const dx = 3 + R.int(10), dz = 3 + R.int(10), dy = 12 + R.int(40), rx = 2 + R.int(2), rz = 2 + R.int(2);
    let ok = true, open = 0;
    for (let x = dx - rx - 1; x <= dx + rx + 1 && ok; x++) for (let z = dz - rz - 1; z <= dz + rz + 1 && ok; z++) for (let y = dy - 1; y <= dy + 4; y++) {
      if (x < 0 || z < 0 || x > 15 || z > 15) { ok = false; break; }
      const b = blocks[I(x, y, z)], sol = b !== 0 && b !== WATER && b !== LAVA;
      if ((y === dy - 1 || y === dy + 4) && !sol) { ok = false; break; }
      if ((x === dx - rx - 1 || x === dx + rx + 1 || z === dz - rz - 1 || z === dz + rz + 1) && y === dy && b === 0 && blocks[I(x, y + 1, z)] === 0) open++;
      if (b === WATER || b === LAVA) ok = false;
    }
    if (ok && open >= 1 && open <= 5) {
      for (let x = dx - rx - 1; x <= dx + rx + 1; x++) for (let z = dz - rz - 1; z <= dz + rz + 1; z++) for (let y = dy + 3; y >= dy - 1; y--) {
        const i2 = I(x, y, z), wall = x === dx - rx - 1 || x === dx + rx + 1 || z === dz - rz - 1 || z === dz + rz + 1;
        if (y === dy - 1) blocks[i2] = R() < 0.75 ? 48 : 4;
        else if (!wall) blocks[i2] = 0;
        else if (blocks[I(x, y - 1, z)] !== 0 && blocks[i2] !== 0) blocks[i2] = 4;
      }
      blocks[I(dx, dy, dz)] = 108;
      tiles.push({ t: 'spawner', i: I(dx, dy, dz), mob: ['zombie', 'zombie', 'skeleton', 'spider'][R.int(4)] });
      for (let c = 0; c < 2; c++) for (let tr = 0; tr < 3; tr++) {
        const x = dx + R.int(rx * 2 + 1) - rx, z = dz + R.int(rz * 2 + 1) - rz, i2 = I(x, dy, z);
        if (blocks[i2] !== 0) continue;
        let walls = 0; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (blocks[I(x + ax, dy, z + az)] !== 0) walls++;
        if (walls !== 1) continue;
        blocks[i2] = 44; meta[i2] = R.int(4);
        const loot = [], pool = [['saddle', 1], ['bread', 1], ['wheat', 4], ['gunpowder', 4], ['string', 4], ['bucket', 1], ['golden_apple', 1], ['enchanted_golden_apple', 1, 0.2], ['music_disc_13', 1], ['music_disc_cat', 1], ['music_disc_otherside', 1, 0.15], ['redstone', 4], ['iron_ingot', 4], ['coal', 4], ['bone', 6], ['rotten_flesh', 6], ['name_tag', 1], ['wheat_seeds', 4]]; // (Java's dungeon chest: saddles and name tags are common, enchanted apples and otherside rare)
        for (let k = 1 + R.int(3) + 2; k > 0; k--) { const [it, mx, p] = pool[R.int(pool.length)]; if (mx && !(p && R() > p)) loot.push([R.int(27), it, 1 + R.int(mx)]); }
        tiles.push({ t: 'chest', i: i2, loot: STRUCTS && STRUCTS.loot && STRUCTS.loot['chests/simple_dungeon'] ? rollVanillaLoot(R, 'chests/simple_dungeon') : loot });
        break;
      }
    }
  }
  // 5b. fossils: a spine with ribs of bone blocks buried deep (some bones are coal ore), more often under deserts and swamps
  { const cb = bpad[9 * 18 + 9];
    if (R() < (cb === BIO.DESERT || cb === BIO.SWAMP ? 1 / 16 : 1 / 64) && STRUCTS && STRUCTS.t['fossil/spine_1']) { // Mojang's fossils: a spine or skull of bone blocks (10% missing) with a coal ore copy (90% missing)
      const base = ['spine_1', 'spine_2', 'spine_3', 'spine_4', 'skull_1', 'skull_2', 'skull_3', 'skull_4'][R.int(8)], t = STRUCTS.t['fossil/' + base], rot = R.int(4), fy = 15 + R.int(30);
      const c = [[0, 0], [t.s[0] - 1, t.s[2] - 1]].map(([a, b]) => tplXZ(a, b, rot)), mnx = Math.min(c[0][0], c[1][0]), mxx = Math.max(c[0][0], c[1][0]), mnz = Math.min(c[0][1], c[1][1]), mxz = Math.max(c[0][1], c[1][1]);
      const ox = x0 + R.int(Math.max(1, 16 - (mxx - mnx))) - mnx, oz = z0 + R.int(Math.max(1, 16 - (mxz - mnz))) - mnz, st0 = makeStamp(blocks, meta, x0, z0); // inside this chunk
      // Java's FossilFeature: not where more than 4 of the box's corners are open (a cave), and never into air or water
      const open = b => b === 0 || b === WATER || b === LAVA; let oc = 0;
      for (const cx of [ox + mnx, ox + mxx]) for (const cz of [oz + mnz, oz + mxz]) for (const cy of [fy, fy + t.s[1] - 1]) { const b = st0.get(cx, cy, cz); if (b >= 0 && open(b)) oc++; }
      if (oc <= 4) {
        const solidAt = (x, y, z) => { const b = st0.get(x, y, z); return b > 0 && !open(b); };
        stampSingle(st0, 'fossil/' + base, ox, fy, oz, rot, tiles, R, { ignoreAir: true, proc: (s2, x, y, z) => hash32(x, y, z, 995) % 10 === 0 || !solidAt(x, y, z) ? null : s2 });
        stampSingle(st0, 'fossil/' + base + '_coal', ox, fy, oz, rot, tiles, R, { ignoreAir: true, proc: (s2, x, y, z) => hash32(x, y, z, 997) % 10 !== 0 || !solidAt(x, y, z) ? null : s2 });
      }
    } else if (R() < (cb === BIO.DESERT || cb === BIO.SWAMP ? 1 / 16 : 1 / 64)) {
      const fx = 4 + R.int(8), fz = 4 + R.int(8), fy = 15 + R.int(30), ax = R() < 0.5, len = 3 + R.int(3);
      const bone = (a, y, b, m) => { const x = ax ? fx + a : fx + b, z = ax ? fz + b : fz + a; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 2) return; const i2 = I(x, y, z); if (!blocks[i2] || blocks[i2] === WATER || blocks[i2] === LAVA) return; blocks[i2] = R() < 0.1 ? (y < 8 ? BID.deepslate_coal_ore : 13) : BID.bone_block; meta[i2] = R() < 0.1 ? 0 : m; };
      for (let a = -len; a <= len; a++) { bone(a, fy, 0, ax ? 1 : 2); if ((a + len) % 2 === 0 && Math.abs(a) < len) for (const sd of [-1, 1]) { bone(a, fy + 1, sd, 0); bone(a, fy + 2, sd * 2, 0); bone(a, fy + 3, sd * 2, 0); bone(a, fy + 4, sd, ax ? 2 : 1); } }
    }
  }
  // 5c. desert wells: a sandstone basin with water, four posts and a roof
  { const wx = 5 + R.int(6), wz = 5 + R.int(6), wh = hgt[(wz + 1) * 18 + wx + 1];
    if (bpad[(wz + 1) * 18 + wx + 1] === BIO.DESERT && wh > SEA && R() < 1 / 300 && blocks[I(wx, wh, wz)] === 9) {
      let flat = true; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(hgt[(wz + dz + 1) * 18 + wx + dx + 1] - wh) > 1) flat = false;
      if (flat) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        const x = wx + dx, z = wz + dz, edge = Math.abs(dx) === 2 || Math.abs(dz) === 2, ring = Math.max(Math.abs(dx), Math.abs(dz)) === 1, corner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
        for (let y = wh - 2; y <= wh; y++) blocks[I(x, y, z)] = 26;
        if (!dx && !dz) { blocks[I(x, wh, z)] = WATER; blocks[I(x, wh - 1, z)] = WATER; }
        for (let y = wh + 1; y <= wh + 5; y++) blocks[I(x, y, z)] = 0;
        if (edge) { blocks[I(x, wh + 1, z)] = 250; meta[I(x, wh + 1, z)] = 2; }
        else if (ring) { blocks[I(x, wh + 1, z)] = 26; if (corner) { blocks[I(x, wh + 2, z)] = 26; blocks[I(x, wh + 3, z)] = 26; } }
        if (!edge) { blocks[I(x, wh + 4, z)] = ring ? 250 : 26; meta[I(x, wh + 4, z)] = ring ? 2 : 0; }
      }
    }
  }
  // 6. dripstone (sparse, 1.17); dripstone caves regions get many more clusters and extra copper ore
  const dripRegion = isDripstoneCaves(seed, x0 + 8, z0 + 8);
  if (dripRegion) for (let i = 0; i < 10; i++) vein(14, 17, uni(0, 95));
  for (let a = 0, na = dripRegion && GENV < 3 ? 60 : 6; a < na; a++) { // (1.18 worlds: the dripstone caves get theirs in caveBiomes, through every cave down to the bottom)
    const x = R.int(16), z = R.int(16), y0 = 12 + R.int(40);
    for (let y = y0; y < y0 + 20 && y < CH0 - 2; y++) {
      if (blocks[I(x, y, z)] === 0 && blocks[I(x, y + 1, z)] === 1) {
        blocks[I(x, y + 1, z)] = 85; blocks[I(x, y, z)] = 86;
        if (R() < 0.5 && y > 2 && blocks[I(x, y - 1, z)] === 0) blocks[I(x, y - 1, z)] = 86;
        // a stalagmite (meta 1: pointing up) often grows on the floor right below
        if (R() < 0.6) for (let fy = y - 2; fy > 2 && fy > y - 14; fy--) {
          const fb = blocks[I(x, fy, z)]; if (fb === 0) continue;
          if (OPQ[fb]) for (let k = 1, n = 1 + R.int(2); k <= n && blocks[I(x, fy + k, z)] === 0 && blocks[I(x, fy + k + 1, z)] === 0; k++) { blocks[I(x, fy + k, z)] = 86; meta[I(x, fy + k, z)] = 1; }
          break;
        }
        break;
      }
    }
  }
  // 7. lush cave patches: in 1.17 these generate only with the experimental "caves & cliffs" option (a world setting
  // here, off by default); otherwise the blocks come from wandering traders and bone meal, as in vanilla.
  // moss floors with azaleas and dripleaves, clay pools, cave vines and spore blossoms on the ceiling
  if (GENV < 3 && exp && (R.int(10) === 0 || isLushCaves(seed, x0 + 8, z0 + 8))) { // (1.18 worlds: caveBiomes)
    const lx = R.int(16), lz = R.int(16), ly = 22 + R.int(26), rad = 6 + R.int(5);
    const rocky = v => v === 1 || v === 3 || v === 2 || v === 91 || v === 92 || v === 93 || v === 75 || v === 76;
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
      if (Math.hypot(x - lx, z - lz) > rad) continue;
      for (let y = Math.max(14, ly - 10); y < Math.min(CH0 - 8, ly + 10); y++) {
        const i = I(x, y, z); if (blocks[i] !== 0) continue;
        const below = blocks[I(x, y - 1, z)], above = blocks[I(x, y + 1, z)];
        if (rocky(below)) {
          const r = R();
          if (r < 0.05 && rocky(blocks[I(x, y - 2, z)]) && x > 0 && x < 15 && z > 0 && z < 15 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => blocks[I(x + dx, y - 1, z + dz)] !== 0)) {
            blocks[I(x, y - 1, z)] = 27; blocks[I(x, y - 2, z)] = 53; continue; // a little clay-bottomed pool (axolotls spawn over clay in the dark)
          }
          blocks[I(x, y - 1, z)] = 87;
          const v = R();
          if (v < 0.25) blocks[i] = 1043; else if (v < 0.45) blocks[i] = 29; else if (v < 0.48) blocks[i] = 1039; else if (v < 0.495) blocks[i] = 1040;
          else if (v < 0.52) { const h = 1 + R.int(3); let k = 0; while (k < h && blocks[I(x, y + k + 1, z)] === 0) { blocks[I(x, y + k, z)] = 1047; k++; } blocks[I(x, y + k, z)] = 1046; meta[I(x, y + k, z)] = R.int(4); }
          else if (v < 0.54 && blocks[I(x, y + 1, z)] === 0) { blocks[i] = 1048; blocks[I(x, y + 1, z)] = 1048; meta[I(x, y + 1, z)] = 8; }
        } else if (rocky(above)) {
          if (R() < 0.5) blocks[I(x, y + 1, z)] = 87;
          const v = R();
          if (v < 0.2) { const n = 1 + R.int(6); for (let k = 0; k < n && y - k > 2 && blocks[I(x, y - k, z)] === 0; k++) { blocks[I(x, y - k, z)] = 1044; meta[I(x, y - k, z)] = R() < 0.15 ? 1 : 0; } }
          else if (v < 0.21) blocks[i] = 1045;
        }
      }
    }
  }
  // glow lichen on cave walls (1.17), only well below the surface
  const LF = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];
  const rocky = b => b === 1 || b === 76 || b === 75 || b === 91 || b === 92 || b === 93;
  for (let z = 1; z < 15; z++) for (let x = 1; x < 15; x++) {
    const top = Math.min(56, hgt[(z + 1) * 18 + x + 1] - 8);
    for (let y = 8; y < top; y++) {
      const i2 = I(x, y, z); if (blocks[i2] !== 0 || R() > 0.12) continue;
      const f = R.int(6), [dx, dy, dz] = LF[f];
      if (rocky(blocks[I(x + dx, y + dy, z + dz)])) { blocks[i2] = 118; meta[i2] = f; }
    }
  }
  // 7. surface features: trees (from this and neighbouring chunks), plants, snow
  const setT = (wx, y, wz, id, m, force) => {
    const x = wx - x0, z = wz - z0; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y >= CH0) return;
    const i2 = I(x, y, z), cur = blocks[i2];
    if (force || cur === 0 || cur === 22 || cur === 23 || cur === 24 || REPL[cur] && !FLUID[cur]) { blocks[i2] = id; meta[i2] = m || 0; }
  };
  const vills = villagesNear(seed, G, cx, cz);
  const inVillage = (wx, wz) => vills.some(v => wx >= v.core[0] && wx <= v.core[2] && wz >= v.core[1] && wz <= v.core[3]);
  for (let ox = cx - 1; ox <= cx + 1; ox++) for (let oz = cz - 1; oz <= cz + 1; oz++) {
    const r = rng(hash32(seed, ox, oz, 5));
    const own = ox === cx && oz === cz;
    const cc = own ? [hgt[9 * 18 + 9], bpad[9 * 18 + 9], vpad[9 * 18 + 9]] : G.column(ox * 16 + 8, oz * 16 + 8);
    const bd = BIOMES[cc[2]];
    let cnt = bd[5] < 1 ? (r() < bd[5] ? 1 : 0) : Math.floor(bd[5] + r() * 3 - 1);
    for (let k = 0; k < cnt; k++) {
      const tx = ox * 16 + r.int(16), tz = oz * 16 + r.int(16), kind = r(), hh = r();
      let h, b, v;
      const lx = tx - x0, lz = tz - z0;
      if (lx >= -1 && lz >= -1 && lx <= 16 && lz <= 16) { h = hgt[(lz + 1) * 18 + lx + 1]; b = bpad[(lz + 1) * 18 + lx + 1]; v = vpad[(lz + 1) * 18 + lx + 1]; } else { const c = G.column(tx, tz); h = c[0]; b = c[1]; v = c[2]; }
      const woodedBad = (v === K.wooded_badlands_plateau || v === K.modified_wooded_badlands_plateau) && h > 84;
      if (h <= SEA || b === BIO.DESERT || (b === BIO.BADLANDS && !woodedBad) || b === BIO.BEACH || b === BIO.RIVER || isOceanBio(b) || (b === BIO.MOUNTAINS && h > 92)) continue;
      if (vills.length && inVillage(tx, tz)) continue;
      if (lx >= 0 && lz >= 0 && lx < 16 && lz < 16) { const top = blocks[I(lx, h, lz)]; if (top !== 2 && top !== 3 && top !== 204 && top !== 203 && top !== 205) continue; }
      let type = BIOMES[v][6];
      if ((type === 9 || type === 10) && kind < 0.33) type = 3; // giant taigas: some ordinary spruces among the giants
      if (type === 12 && kind < 0.25) type = 4; // jungle edge: mostly bushes
      if (type === 1) type = kind < 0.2 ? 2 : 0;
      if (b === BIO.MOUNTAINS) type = kind < 0.6 ? 3 : 0;
      if (b === BIO.JUNGLE && kind < 0.25) type = 0;
      if (b === BIO.DARK_FOREST) type = kind < 0.05 ? 7 : kind < 0.1 ? 8 : kind < 0.2 ? 0 : 6;
      if (b === BIO.SAVANNA && kind < 0.2) type = 0;
      if (b === BIO.MUSHROOM) type = kind < 0.5 ? 7 : 8;
      if (b === BIO.FLOWER_FOREST) type = kind < 0.3 ? 2 : 0;
      growTree(setT, tx, h + 1, tz, type, hh, b === BIO.TUNDRA || b === BIO.SNOWY_TAIGA);
      // bee nests hang off the trunk of some oaks and birches in plains (5%) and forests (0.5%), with three bees
      if ((type === 0 || type === 2) && r() < (b === BIO.PLAINS ? 0.05 : b === BIO.FOREST || b === BIO.BIRCH ? 0.005 : 0)) {
        const f = r.int(4), nx = tx + DIRS[f][0], nz = tz + DIRS[f][2], ny = h + 3, lnx = nx - x0, lnz = nz - z0;
        if (lnx >= 0 && lnz >= 0 && lnx < 16 && lnz < 16 && !blocks[I(lnx, ny, lnz)]) { blocks[I(lnx, ny, lnz)] = 1065; meta[I(lnx, ny, lnz)] = f; tiles.push({ type: 'hive', i: I(lnx, ny, lnz), bees: [{ t: 0 }, { t: 0 }, { t: 0 }] }); }
      }
      if (lx >= 0 && lz >= 0 && lx < 16 && lz < 16) blocks[I(lx, h, lz)] = 3;
    }
  }
  if (vbio[8 * 16 + 8] >= K.giant_tree_taiga && vbio[8 * 16 + 8] <= K.giant_spruce_taiga_hills) for (let k = hash32(seed, cx, cz, 413) % 3; k > 0; k--) { // mossy cobblestone boulders
    const bx = 3 + hash32(seed, cx, cz, 414 + k) % 10, bz = 3 + hash32(seed, cx, cz, 420 + k) % 10, by = hgt[(bz + 1) * 18 + bx + 1];
    for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dy * dy * 1.5 + dz * dz <= 4.5 && by + dy < CH0) blocks[I(bx + dx, by + dy, bz + dz)] = 48;
  }
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const h = hgt[(z + 1) * 18 + x + 1], b = biome[z * 16 + x], vb = vbio[z * 16 + x], top = blocks[I(x, h, z)], above = I(x, h + 1, z);
    if (vb === K.desert_lakes && top === 9 && x > 0 && z > 0 && x < 15 && z < 15 && G.nX.n2((x0 + x) / 13 + 3.1, (z0 + z) / 13) > 0.42 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([ax, az]) => hgt[(z + 1 + az) * 18 + x + 1 + ax] >= h)) { blocks[I(x, h, z)] = WATER; if (G.nX.n2((x0 + x) / 13 + 3.1, (z0 + z) / 13) > 0.55) blocks[I(x, h - 1, z)] = WATER; continue; } // desert lakes
    if (vb === K.sunflower_plains && top === 2 && h + 2 < CH0 && !blocks[above] && !blocks[I(x, h + 2, z)] && hash32(seed, x0 + x, z0 + z, 409) % 100 < 6) { blocks[above] = 1087; meta[above] = 0; blocks[I(x, h + 2, z)] = 1087; meta[I(x, h + 2, z)] = 8; continue; } // sunflowers
    if ((top === 203 || top === 205) && h + 2 < CH0 && !blocks[above]) { const p = hash32(seed, x0 + x, z0 + z, 411) % 100; if (p < 6 && !blocks[I(x, h + 2, z)]) { blocks[above] = 1111; blocks[I(x, h + 2, z)] = 1111; meta[I(x, h + 2, z)] = 8; } else if (p < 14) blocks[above] = 30; else if (p < 15) blocks[above] = 106; continue; } // giant taiga floor: ferns, large ferns, brown mushrooms
    if (b === BIO.SWAMP && h < SEA && blocks[I(x, SEA, z)] === WATER && blocks[I(x, SEA + 1, z)] === 0 && R() < 0.05) blocks[I(x, SEA + 1, z)] = 221; // lily pads
    if (h + 1 >= CH0 || blocks[above] !== 0) continue;
    const v = R();
    // tall grass and large ferns (two blocks tall), chosen by hash so the rolls below stay the same
    if (top === 2 && h + 2 < CH0 && !blocks[I(x, h + 2, z)]) {
      const p = hash32(seed, x0 + x, z0 + z, 405) % 1000, fernB = b === BIO.TAIGA || b === BIO.SNOWY_TAIGA || b === BIO.JUNGLE;
      const rate = b === BIO.PLAINS || b === BIO.SAVANNA ? 25 : fernB ? 20 : b === BIO.FOREST || b === BIO.BIRCH || b === BIO.FLOWER_FOREST || b === BIO.SWAMP || b === BIO.DARK_FOREST ? 8 : b === BIO.MOUNTAINS ? 4 : 0;
      if (p < rate) { const id = fernB && p % 3 ? 1111 : 1110; blocks[above] = id; meta[above] = 0; blocks[I(x, h + 2, z)] = id; meta[I(x, h + 2, z)] = 8; continue; }
    }
    if (top === 2) {
      if (b === BIO.PLAINS) { if (v < 0.22) blocks[above] = 29; else if (v < 0.235) blocks[above] = R() < 0.5 ? 31 : 32; else if (v < 0.245) blocks[above] = R() < 0.5 ? 33 : 34; else if (v < 0.25) { blocks[above] = 199; meta[above] = R.int(7); } else if (v < 0.2503) placePumpkins(x, h, z); }
      else if (b === BIO.JUNGLE) { if (v < 0.25) blocks[above] = R() < 0.5 ? 30 : 29; else if (v < 0.253) blocks[above] = 56; }
      else if (b === BIO.SAVANNA) { if (v < 0.3) blocks[above] = 29; }
      else if (b === BIO.DARK_FOREST) { if (v < 0.04) blocks[above] = 29; else if (v < 0.05) blocks[above] = R() < .5 ? 106 : 107; }
      else if (b === BIO.FOREST || b === BIO.BIRCH) { if (v < 0.1) blocks[above] = 29; else if (v < 0.11) blocks[above] = R() < 0.6 ? 32 : 31; else if (v < 0.112) blocks[above] = R() < .5 ? 106 : 107; }
      else if (b === BIO.TAIGA || b === BIO.SNOWY_TAIGA) { if (v < 0.08) blocks[above] = 30; else if (v < 0.12) blocks[above] = 29; else if (v < 0.126) { blocks[above] = 1069; meta[above] = 3; } }
      else if (b === BIO.SWAMP) { if (v < 0.06) blocks[above] = 29; else if (v < 0.07) blocks[above] = 107; else if (v < 0.075) { blocks[above] = 199; meta[above] = 7; } }
      else if (b === BIO.MOUNTAINS) { if (v < 0.05) blocks[above] = 29; }
      else if (b === BIO.TUNDRA) { if (v < 0.01) blocks[above] = 29; }
      else if (b === BIO.FLOWER_FOREST) { if (v < 0.3) { const k = R.int(14); if (k < 4) blocks[above] = 31 + k; else if (k < 11) { blocks[above] = 199; meta[above] = k - 4; } else if (h + 2 < CH0) { const f = R.int(4); blocks[above] = 1087; meta[above] = f; blocks[I(x, h + 2, z)] = 1087; meta[I(x, h + 2, z)] = f | 8; } } else if (v < 0.36) blocks[above] = 29; }
      else if (b === BIO.BAMBOO_JUNGLE) { if (v < 0.22) { const n = 4 + R.int(9); for (let k = 1; k <= n && h + k < CH0; k++) { blocks[I(x, h + k, z)] = 1086; meta[I(x, h + k, z)] = k === n ? 2 : k === n - 1 ? 1 : 0; } } else if (v < 0.4) blocks[above] = 29; else if (v < 0.42) blocks[above] = 30; }
      else if (b === BIO.PLAINS && v > 0.9985 && h + 2 < CH0) { const f = R.int(2) * 2; blocks[above] = 1087; meta[above] = f; blocks[I(x, h + 2, z)] = 1087; meta[I(x, h + 2, z)] = f | 8; }
      else if (b === BIO.ICE_SPIKES && v < 0.007 && x > 1 && z > 1 && x < 14 && z < 14) { // packed ice spikes
        const tall = R() < 0.1, n = tall ? 20 + R.int(15) : 5 + R.int(8);
        for (let k = 1; k <= n && h + k < CH0 - 1; k++) { blocks[I(x, h + k, z)] = 206; if (k < n * (tall ? 0.6 : 0.4)) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blocks[I(x + dx, h + k, z + dz)] = 206; }
      }
    } else if (top === 204) { if (v < 0.01) blocks[above] = R() < 0.5 ? 106 : 107;
    } else if (b === BIO.BADLANDS && (top === 201 || top === 195 || top === 196)) {
      if (v < 0.01) blocks[above] = 35; else if (v < 0.013 && x > 0 && z > 0 && x < 15 && z < 15) { const n = 1 + R.int(3); for (let k = 1; k <= n && h + k < CH0 && cactusRoom(blocks, x, h + k, z); k++) blocks[I(x, h + k, z)] = 37; }
    } else if (top === 9 && b === BIO.DESERT) {
      if (v < 0.006 && x > 0 && z > 0 && x < 15 && z < 15) { const n = 1 + R.int(3); for (let k = 1; k <= n && h + k < CH0 && cactusRoom(blocks, x, h + k, z); k++) blocks[I(x, h + k, z)] = 37; }
      else if (v < 0.012) blocks[above] = 35;
    }
    if (LEGACY.cane && (top === 2 || top === 9 || top === 3) && h === SEA && R() < 0.25) { // (the old rule: a quarter of every shore block)
      let wet = false; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hgt[(z + 1 + az) * 18 + x + 1 + ax] < SEA) wet = true;
      if (wet) { const n = 1 + R.int(3); for (let k = 1; k <= n; k++) blocks[I(x, h + k, z)] = 36; }
    }
  }
  // sugar cane as Java's patch_sugar_cane: a patch in 1 chunk of 6 (1 of 3 in swamps, every chunk in deserts, 1 of 5 in
  // badlands), 20 tries within 4 blocks of its centre, each a column of 2-4 (biased low) on grass, dirt or sand beside water
  { const cb = biome[8 * 16 + 8], every = cb === BIO.DESERT ? 1 : cb === BIO.SWAMP ? 3 : cb === BIO.BADLANDS ? 5 : 6;
    if (!LEGACY.cane && !isOceanBio(cb) && R.int(every) === 0) {
      const px = R.int(16), pz = R.int(16);
      for (let t = 0; t < 20; t++) {
        const x = px + R.int(5) - R.int(5), z = pz + R.int(5) - R.int(5); if (x < 0 || z < 0 || x > 15 || z > 15) continue;
        const h = hgt[(z + 1) * 18 + x + 1], gb = blocks[I(x, h, z)]; if (h < SEA || h + 4 >= CH0 || blocks[I(x, h + 1, z)] !== 0) continue;
        if (gb !== 2 && gb !== 3 && gb !== 9 && gb !== BID.red_sand && gb !== BID.podzol && gb !== BID.coarse_dirt && gb !== BID.mycelium && gb !== BID.moss_block) continue;
        let wet = false; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, nz = z + az; if (nx >= 0 && nz >= 0 && nx <= 15 && nz <= 15 ? blocks[I(nx, h, nz)] === 27 : hgt[(nz + 1) * 18 + nx + 1] < h) { wet = true; break; } }
        if (!wet) continue;
        const n = 2 + R.int(R.int(3) + 1); for (let k = 1; k <= n && blocks[I(x, h + k, z)] === 0; k++) blocks[I(x, h + k, z)] = 36;
      }
    }
  }
  function placePumpkins(x, h, z) { for (let k = 0; k < 5; k++) { const px = x + R.int(5) - 2, pz = z + R.int(5) - 2; if (px < 0 || pz < 0 || px > 15 || pz > 15) continue; const ph = hgt[(pz + 1) * 18 + px + 1]; if (blocks[I(px, ph, pz)] === 2 && blocks[I(px, ph + 1, pz)] === 0) { blocks[I(px, ph + 1, pz)] = 54; meta[I(px, ph + 1, pz)] = R.int(4); } } }
  oceanDecor(seed, blocks, meta, biome, x0, z0, R);
  stampOceanStructures(seed, G, makeStamp(blocks, meta, x0, z0), blocks, cx, cz, tiles);
  stampTemples(seed, G, makeStamp(blocks, meta, x0, z0), cx, cz, tiles);
  stampMansions(seed, G, makeStamp(blocks, meta, x0, z0), cx, cz, tiles);
  { const st2 = makeStamp(blocks, meta, x0, z0); for (let rx = Math.floor((cx - 1) / RPREG); rx <= Math.floor((cx + 1) / RPREG); rx++) for (let rz = Math.floor((cz - 1) / RPREG); rz <= Math.floor((cz + 1) / RPREG); rz++) { const o = ruinedPortalAt(seed, G, rx, rz, false); if (o && st2.inside(o.x - 5, o.z - 5, o.x + 5, o.z + 5)) stampRuinedPortal(st2, o, false, tiles); } }
  // structures: villages on the surface, strongholds underground
  const stamp = makeStamp(blocks, meta, x0, z0);
  for (const v of vills) { if (v.jig) { const vr = rng(hash32(seed, cx, cz, 33)), pr = villageProc(v.vt, v.jig[0] && v.jig[0].zombie); for (const p of v.jig) stampPiece(stamp, G, p, tiles, pr, vr, x0, z0); } else stampVillage(v, stamp, blocks, meta, hgt, x0, z0, rng(hash32(seed, cx, cz, 33)), tiles); }
  stampMineshaftsJ(seed, G, stamp, cx, cz, tiles);
  stampOutposts(seed, G, stamp, cx, cz, tiles);
  stampStrongholds(seed, stamp, cx, cz, tiles);
  if (vills.length || J_FIX) fixConnections(blocks, meta);
  // snow cover for cold biomes
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const b = biome[z * 16 + x], cold = BIOMES[vbio[z * 16 + x]][4] <= 0.15 || (b === BIO.MOUNTAINS && hgt[(z + 1) * 18 + x + 1] > 95);
    if (!cold) continue;
    for (let y = CH0 - 2; y > 0; y--) {
      const id = blocks[I(x, y, z)]; if (id === 0) continue;
      if (OPQ[id] || id === 22 || id === 23 || id === 24) { if (blocks[I(x, y + 1, z)] === 0) blocks[I(x, y + 1, z)] = 51; }
      else if (REPL[id] && !FLUID[id] && OPQ[blocks[I(x, y - 1, z)]]) blocks[I(x, y, z)] = 51;
      break;
    }
  }
  return { blocks, meta, biome: vbio, tiles };
}
// tree shapes; types 0 oak, 2 birch, 3 spruce
function growTree(set, x, y, z, type, r, snowy) {
  let h = Math.floor(r * 9973) + 7; const rnd = () => (h = (h * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  if (type === 4) { // jungle: tall trunk, round crown, vines down the trunk
    const th = 8 + Math.floor(r * 7), top = y + th;
    for (let yy = top - 2; yy <= top + 1; yy++) { const rad = yy > top ? 1 : 3 - (yy === top ? 1 : 0); for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) if (dx * dx + dz * dz <= rad * rad + 1) set(x + dx, yy, z + dz, 177, 0); }
    for (let i = 0; i < th; i++) { set(x, y + i, z, 175, 0, true); if (i > 1) for (const [dx, dz, m] of [[-1, 0, 5], [1, 0, 4], [0, -1, 3], [0, 1, 2]]) if (rnd() < 0.25) set(x + dx, y + i, z + dz, 222, m); }
    return;
  }
  if (type === 5) { // acacia: trunk that bends sideways, flat umbrella crown
    const th = 4 + Math.floor(r * 3), [bx, bz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r * 37) & 3];
    let cx = x, cz = z, cy = y;
    for (let i = 0; i < th; i++, cy++) { if (i >= th - 2) { cx += bx; cz += bz; } set(cx, cy, cz, 179, 0, true); }
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) + Math.abs(dz) <= 3) set(cx + dx, cy, cz + dz, 181, 0);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) set(cx + dx, cy + 1, cz + dz, 181, 0);
    return;
  }
  if (type === 6) { // dark oak: 2x2 trunk under a wide dome
    const th = 6 + Math.floor(r * 3), top = y + th;
    for (let yy = top - 2; yy <= top + 1; yy++) { const rad = yy === top + 1 ? 2 : 3; for (let dx = -rad; dx <= rad + 1; dx++) for (let dz = -rad; dz <= rad + 1; dz++) { const ex = Math.abs(dx - 0.5) - rad, ez = Math.abs(dz - 0.5) - rad; if (ex + ez > 0) continue; set(x + dx, yy, z + dz, 185, 0); } }
    for (let i = 0; i < th; i++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(x + dx, y + i, z + dz, 183, 0, true);
    return;
  }
  if (type === 7 || type === 8) { // huge brown (flat) / red (dome) mushrooms
    const th = 4 + Math.floor(r * 3), top = y + th, cap = type === 7 ? 218 : 219;
    if (type === 7) { for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (!(Math.abs(dx) === 3 && Math.abs(dz) === 3)) set(x + dx, top, z + dz, cap, 0); }
    else for (let yy = top - 3; yy <= top; yy++) { const rad = yy === top ? 1 : 2; for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { if (yy < top && Math.abs(dx) < rad && Math.abs(dz) < rad) continue; if (Math.abs(dx) === rad && Math.abs(dz) === rad && yy < top) continue; set(x + dx, yy, z + dz, cap, 0); } }
    for (let i = 0; i < th; i++) set(x, y + i, z, 220, 0, true);
    return;
  }
  if (type === 3) {
    const th = 6 + Math.floor(r * 4), top = y + th, leafStart = 1 + Math.floor(r * 2);
    let rad = 0, maxR = 2 + (r > 0.5 ? 1 : 0), step = 0;
    for (let yy = top + 1; yy >= y + leafStart; yy--) {
      for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
        if (rad > 0 && Math.abs(dx) === rad && Math.abs(dz) === rad) continue;
        set(x + dx, yy, z + dz, 23, 0);
        if (snowy && (yy === top + 1 || rad > 0)) set(x + dx, yy + 1, z + dz, 51, 0);
      }
      if (rad >= maxR || (step++ & 1)) rad = rad >= maxR ? 1 : rad + 1; else if (rad === 0) rad = 1;
    }
    for (let i = 0; i < th; i++) set(x, y + i, z, 20, 0, true);
    return;
  }
  if (type === 9 || type === 10) { // giant taiga trees: a 2x2 spruce trunk; pines (9) keep a short crown, spruces (10) a long cone
    const th = 13 + Math.floor(r * 15), top = y + th, cone = type === 9 ? 4 + Math.floor(r * 3) : Math.floor(th * 0.55);
    for (let i = 0; i <= cone; i++) {
      const yy = top + 1 - i, rad = Math.min(type === 9 ? 3 : 4, Math.floor(i / (type === 9 ? 1.5 : 2.5)) + (i & 1));
      for (let dx = -rad; dx <= rad + 1; dx++) for (let dz = -rad; dz <= rad + 1; dz++) if ((dx - 0.5) ** 2 + (dz - 0.5) ** 2 <= rad * rad + 1) { set(x + dx, yy, z + dz, 23, 0); if (snowy) set(x + dx, yy + 1, z + dz, 51, 0); }
    }
    for (let i = 0; i < th; i++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(x + dx, y + i, z + dz, 20, 0, true);
    return;
  }
  if (type === 12) { // jungle bush: one jungle log under a mound of oak leaves
    set(x, y, z, 175, 0, true);
    for (let yy = y; yy <= y + 2; yy++) { const rad = 2 - (yy - y); for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) if (Math.abs(dx) + Math.abs(dz) <= rad + 1 && (dx || dz || yy > y)) set(x + dx, yy, z + dz, 22, 0); }
    return;
  }
  const tall = type === 11; if (tall) type = 2; // tall birch: five blocks more trunk
  const th = (type === 2 ? 5 : 4) + Math.floor(r * 3) + (tall ? 5 : 0), top = y + th, leaf = type === 2 ? 24 : 22, log = type === 2 ? 21 : 19;
  h = Math.floor(r * 9973);
  for (let yy = top - 3; yy <= top; yy++) {
    const d = yy - top, rad = d >= -1 ? 1 : 2;
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
      h = (h * 1103515245 + 12345) & 0x7fffffff;
      if (Math.abs(dx) === rad && Math.abs(dz) === rad && (d === 0 || (h & 1))) continue;
      set(x + dx, yy, z + dz, leaf, 0);
    }
  }
  for (let i = 0; i < th; i++) set(x, y + i, z, log, 0, true);
}

// ---------- lighting (within one chunk) ----------
function lightChunk(blocks, light, meta) {
  const q = new Int32Array(1 << 18); let qh = 0, qt = 0;
  const top = new Int16Array(256);
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    let y = CH - 1;
    for (; y >= 0; y--) { const i = (y << 8) | (z << 4) | x; if (LOP[blocks[i]] > 0) break; light[i] = 0xf0; }
    top[z * 16 + x] = y + 1;
  }
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    let hi = top[z * 16 + x], t = hi;
    if (x > 0) t = Math.max(t, top[z * 16 + x - 1]); if (x < 15) t = Math.max(t, top[z * 16 + x + 1]);
    if (z > 0) t = Math.max(t, top[z * 16 + x - 16]); if (z < 15) t = Math.max(t, top[z * 16 + x + 16]);
    for (let y = hi; y <= Math.min(CH - 1, t); y++) { q[qt] = (y << 8) | (z << 4) | x; qt = (qt + 1) & 0x3ffff; }
  }
  bfs(blocks, light, q, qh, qt, 4);
  qh = qt = 0;
  for (let i = 0; i < CVOL; i++) { const e = meta ? emitOf(blocks[i], meta[i]) : LEM[blocks[i]]; if (e) { light[i] = (light[i] & 0xf0) | e; q[qt++] = i; } }
  bfs(blocks, light, q, qh, qt, 0);
}
function bfs(blocks, light, q, qh, qt, sh) {
  const M = 0x3ffff;
  while (qh !== qt) {
    const i = q[qh]; qh = (qh + 1) & M;
    const l = (light[i] >> sh) & 15; if (l <= 1) continue;
    const x = i & 15, z = (i >> 4) & 15, y = i >> 8;
    for (let k = 0; k < 6; k++) {
      let j;
      if (k === 0) { if (x === 0) continue; j = i - 1; } else if (k === 1) { if (x === 15) continue; j = i + 1; }
      else if (k === 2) { if (z === 0) continue; j = i - 16; } else if (k === 3) { if (z === 15) continue; j = i + 16; }
      else if (k === 4) { if (y === 0) continue; j = i - 256; } else { if (y === CH - 1) continue; j = i + 256; }
      const op = LOP[blocks[j]]; if (op >= 15) continue;
      const nl = l - Math.max(1, op);
      if (((light[j] >> sh) & 15) >= nl) continue;
      light[j] = sh ? (light[j] & 0x0f) | (nl << 4) : (light[j] & 0xf0) | nl;
      q[qt] = j; qt = (qt + 1) & M;
    }
  }
}

// ---------- mesher ----------
// padded volume: x,z in [-1,16], y in [-1,CH] (bottom layer bedrock, top layer open sky)
const PW = 18, PA = PW * PW, PH = CH + 2;
const pidx = (x, y, z) => (y + 1) * PA + (z + 1) * PW + (x + 1);
// face: normal, corner positions (bl, br, tr, tl seen from outside), shade, tile slot
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: 0.6 },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: 0.6 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1.0 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: 0.5 },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: 0.8 },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: 0.8 },
];
// face index of each facing direction (0 north,1 east,2 south,3 west)
const DIR_FACE = [5, 0, 4, 1];
const AO_CURVE = [0.5, 0.66, 0.82, 1.0];
function Buf() { this.n = 0; this.pos = new Uint16Array(4096 * 3); this.uv = new Uint16Array(4096 * 2); this.lt = new Uint8Array(4096 * 4); this.col = new Uint8Array(4096 * 4); }
Buf.prototype.grow = function () {
  const c = this.pos.length / 3 * 2;
  const g = (a, k, T) => { const b = new T(c * k); b.set(a); return b; };
  this.pos = g(this.pos, 3, Uint16Array); this.uv = g(this.uv, 2, Uint16Array); this.lt = g(this.lt, 4, Uint8Array); this.col = g(this.col, 4, Uint8Array);
};
Buf.prototype.out = function (flip) {
  const nq = this.n / 4, idx = this.n > 65535 ? new Uint32Array(nq * 6) : new Uint16Array(nq * 6);
  for (let q = 0; q < nq; q++) {
    const b = q * 4, f = flip[q];
    if (f) { idx[q * 6] = b + 1; idx[q * 6 + 1] = b + 2; idx[q * 6 + 2] = b + 3; idx[q * 6 + 3] = b + 1; idx[q * 6 + 4] = b + 3; idx[q * 6 + 5] = b; }
    else { idx[q * 6] = b; idx[q * 6 + 1] = b + 1; idx[q * 6 + 2] = b + 2; idx[q * 6 + 3] = b; idx[q * 6 + 4] = b + 2; idx[q * 6 + 5] = b + 3; }
  }
  return { pos: this.pos.slice(0, this.n * 3), uv: this.uv.slice(0, this.n * 2), lt: this.lt.slice(0, this.n * 4), col: this.col.slice(0, this.n * 4), idx, count: this.n };
};
function meshChunk(B, M, L, bio, opts) {
  const fancy = opts.fancy, smoothL = opts.smooth;
  // opaque (no alpha test), cutout (alpha-tested: leaves, plants, glass, doors) and translucent buffers
  const O = new Buf(), Cu = new Buf(), Tr = new Buf(), Wt = new Buf(), Dp = new Buf(), oFlip = [], cFlip = [], tFlip = [], wFlip = [], dFlip = []; // Dp: deep cave faces (cave culling) // Wt: water, drawn before the other translucent blocks
  // biome tint per inner column, 3x3 blended
  const tint = new Uint8Array(256 * 3 * 3); // [grass, foliage, water] rgb
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    for (let k = 0; k < 3; k++) {
      let r = 0, g = 0, b = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = BIOMES[bio[(z + 1 + dz) * PW + x + 1 + dx]][1 + k]; r += c >> 16; g += (c >> 8) & 255; b += c & 255; }
      const o = ((z * 16 + x) * 3 + k) * 3; tint[o] = r / 9; tint[o + 1] = g / 9; tint[o + 2] = b / 9;
    }
  }
  const FIX = { 4: [0x80, 0xa7, 0x55], 5: [0x61, 0x99, 0x61] };
  let cr = 255, cg = 255, cb = 255;
  const setTint = (t, x, z, meta) => {
    if (!t) { cr = cg = cb = 255; return; }
    if (t === 6) { const p = (meta & 15) / 15; cr = (p ? p * 0.6 + 0.4 : 0.3) * 255; cg = Math.max(0, p * p * 0.7 - 0.5) * 255; cb = Math.max(0, p * p * 0.6 - 0.7) * 255; return; } // redstone power
    if (t === 7) { const a = meta & 16 ? 7 : meta & 7; cr = a * 32; cg = 255 - a * 8; cb = a * 4; return; } // pumpkin / melon stems grow from green to yellow-brown
    if (t >= 4) { const f = FIX[t]; cr = f[0]; cg = f[1]; cb = f[2]; return; }
    const o = ((z * 16 + x) * 3 + t - 1) * 3; cr = tint[o]; cg = tint[o + 1]; cb = tint[o + 2];
  };
  const blk = (x, y, z) => y < -1 ? 8 : y > CH ? 0 : B[pidx(x, y, z)];
  const lightAt = (x, y, z) => y > CH ? 0xf0 : y < -1 ? 0 : L[pidx(x, y, z)];
  // neighbour and AO sample offsets as flat index deltas
  const NOFF = new Int32Array(6), AOO = new Int32Array(6 * 12);
  for (let f = 0; f < 6; f++) {
    const F = FACES[f]; NOFF[f] = F.n[0] + F.n[2] * PW + F.n[1] * PA;
    for (let k = 0; k < 4; k++) {
      const c = F.c[k]; let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
      if (F.n[0]) { ay = c[1] ? 1 : -1; bz = c[2] ? 1 : -1; } else if (F.n[1]) { ax = c[0] ? 1 : -1; bz = c[2] ? 1 : -1; } else { ax = c[0] ? 1 : -1; by = c[1] ? 1 : -1; }
      const a = ax + az * PW + ay * PA, b = bx + bz * PW + by * PA;
      AOO[f * 12 + k * 3] = a; AOO[f * 12 + k * 3 + 1] = b; AOO[f * 12 + k * 3 + 2] = a + b;
    }
  }
  let maxY = Math.min(CH, opts.h || CH) - 1; // only layers below opts.h were filled
  findTop: for (; maxY > 0; maxY--) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (B[pidx(x, maxY, z)]) break findTop;
  const QU = new Uint16Array(8);
  // emits a quad; uvs given as [u0,v0,u1,v1] px within tile, rot 0..3
  const D6F = [3, 2, 5, 4, 1, 0]; // DIR6 index -> face index
  const isRS = b => b === 1062 || b === 120 || b === 121 || b === 122 || b === 125 || b === 126 || b === 127 || b === 128 || b === 104 || b === 225 || b === 228 || b === 229;
  function quad(buf, flipArr, cs, tile, u0, v0, u1, v1, rot, lights, sh, flip) {
    const tu = (tile % TPR) * 16, tv = ((tile / TPR) | 0) * 16;
    // texture coordinates in 1/16 pixels, pulled 1/16 pixel into the face so the edge never samples the next tile
    // of the atlas (that showed as dark dashed lines across water and other surfaces at a distance)
    const iu = u1 > u0 ? 1 : u1 < u0 ? -1 : 0, iv = v1 > v0 ? 1 : v1 < v0 ? -1 : 0, a0 = (tu + u0) * 16 + iu, a1 = (tu + u1) * 16 - iu, b0 = (tv + v0) * 16 + iv, b1 = (tv + v1) * 16 - iv;
    QU[0] = a0; QU[1] = b1; QU[2] = a1; QU[3] = b1; QU[4] = a1; QU[5] = b0; QU[6] = a0; QU[7] = b0;
    if (buf.n * 3 + 12 >= buf.pos.length) buf.grow();
    const P = buf.pos, U = buf.uv, Lt = buf.lt, Co = buf.col;
    for (let k = 0; k < 4; k++) {
      const q = (k + rot) & 3, c = cs[k], l = lights[k], n = buf.n++;
      P[n * 3] = Math.round((c[0] + 1) * 16); P[n * 3 + 1] = Math.round(c[1] * 16); P[n * 3 + 2] = Math.round((c[2] + 1) * 16); // +1 bias keeps offsets positive
      U[n * 2] = QU[q * 2]; U[n * 2 + 1] = QU[q * 2 + 1];
      Lt[n * 4] = l[0]; Lt[n * 4 + 1] = l[1]; Lt[n * 4 + 2] = sh[k] >= 1 ? 255 : sh[k] * 255; Lt[n * 4 + 3] = 255;
      Co[n * 4] = cr; Co[n * 4 + 1] = cg; Co[n * 4 + 2] = cb; Co[n * 4 + 3] = 255;
    }
    flipArr.push(flip ? 1 : 0);
  }
  // a quad with its own texture coordinate (in tile pixels, 0-16) at each corner: fluids' flow textures
  function quadUV(buf, flipArr, cs, tile, uv, lights, sh) {
    const tu = (tile % TPR) * 16, tv = ((tile / TPR) | 0) * 16;
    if (buf.n * 3 + 12 >= buf.pos.length) buf.grow();
    const P = buf.pos, U = buf.uv, Lt = buf.lt, Co = buf.col;
    for (let k = 0; k < 4; k++) {
      const c = cs[k], l = lights[k], n = buf.n++, u = uv[k * 2], v = uv[k * 2 + 1];
      P[n * 3] = Math.round((c[0] + 1) * 16); P[n * 3 + 1] = Math.round(c[1] * 16); P[n * 3 + 2] = Math.round((c[2] + 1) * 16);
      U[n * 2] = (tu + u) * 16 + (u < 8 ? 1 : u > 8 ? -1 : 0); U[n * 2 + 1] = (tv + v) * 16 + (v < 8 ? 1 : v > 8 ? -1 : 0);
      Lt[n * 4] = l[0]; Lt[n * 4 + 1] = l[1]; Lt[n * 4 + 2] = sh[k] >= 1 ? 255 : sh[k] * 255; Lt[n * 4 + 3] = 255;
      Co[n * 4] = cr; Co[n * 4 + 1] = cg; Co[n * 4 + 2] = cb; Co[n * 4 + 3] = 255;
    }
    flipArr.push(0);
  }
  const UV8 = new Float32Array(8);
  const L4 = [[0, 0], [0, 0], [0, 0], [0, 0]], SH4 = [1, 1, 1, 1], CS = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  function flatLight(x, y, z) { const l = lightAt(x, y, z); const s = (l >> 4) * 17, b = (l & 15) * 17; for (let k = 0; k < 4; k++) { L4[k][0] = s; L4[k][1] = b; } }
  function cubeTile(id, meta, f, x, y, z) {
    if (HASV[id]) return VT[id * 16 + ((meta >> VSH[id]) & 15)];
    if (id === 223 || id === 226 || id === 227) { // facing in all six directions (DIR6 index in meta & 7)
      const fd = meta & 7, front = D6F[fd], back = D6F[fd ^ 1];
      if (id === 223) return f === front ? T.observer_front : f === back ? (meta & 8 ? T.observer_back_on : T.observer_back) : (f === 2 || f === 3) && fd > 1 ? T.observer_top : T.observer_side;
      if (f === front) return fd < 2 ? (id === 226 ? T.dispenser_front_vertical : T.dropper_front_vertical) : FT[id * 4 + 3];
      return f === 2 || f === 3 ? T.furnace_top : T.furnace_side;
    }
    if ((id === 1065 || id === 1066) && (meta >> 2) >= 5 && f === DIR_FACE[meta & 3]) return id === 1065 ? T.bee_nest_front_honey : T.beehive_front_honey;
    if (id === 1096 && f === 2) return meta & 7 ? T.respawn_anchor_top : T.respawn_anchor_top_off;
    if ((id === 235 || id === 236) && (meta & 4) && f === DIR_FACE[meta & 3]) return id === 235 ? T.blast_furnace_front_on : T.smoker_front_on;
    const base = id * 4;
    let slot = f === 2 ? 1 : f === 3 ? 2 : 0;
    if (FACING[id] && f === DIR_FACE[meta & 3]) slot = 3;
    else if (id === 41 && (f === 4 || f === 5)) slot = 3;
    if (LOGAX[id] && meta) { const ax = meta; if (ax === 1) slot = (f === 0 || f === 1) ? 1 : 0; else slot = (f === 4 || f === 5) ? 1 : 0; }
    let t = FT[base + slot];
    if (id === 2 && slot === 0) { const a = blk(x, y + 1, z); if (a === 51 || a === 50) t = T.grass_side_snowed; }
    if (!fancy && LEAF[id]) t = T[BLOCKS[id].key + '_o'];
    return t;
  }
  function logRot(id, meta, f) { if (!LOGAX[id] || !meta) return 0; if (meta === 1) return (f === 2 || f === 3 || f === 4 || f === 5) ? 1 : 0; return (f === 0 || f === 1 || f === 2 || f === 3) ? 1 : 0; }
  // cave culling: an opaque cube face looking into air that no sky light reaches, more than 8 below its column's top,
  // can't be seen from above ground (caves are closed; sky light runs ~15 blocks in from an opening). Those go in their
  // own mesh, drawn only near the player or while the player is underground: a third or more of the terrain's
  // triangles with the 1.18 caves
  let colTop = null;
  { colTop = new Int16Array(256); for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { let t = maxY; while (t > 0 && !OPQ[B[pidx(x, t, z)]]) t--; colTop[z * 16 + x] = t - 8; } }
  for (let y = 0; y <= maxY; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const pi = pidx(x, y, z), id = B[pi]; if (!id) continue;
    const rt = RTYPE[id], meta = fix6(id, M[pi]);
    if (WLOG[id] && isWet(id, meta)) { setTint(TINT[27], x, z, 0); fluid(27, 0, x, y, z); }
    setTint(TINT[id], x, z, meta);
    if (rt === RT.CUBE || rt === RT.CUTOUT || rt === RT.TRANS) {
      const leaves = LEAF[id] === 1, trans = rt === RT.TRANS, cut = rt === RT.CUTOUT && !(leaves && !fancy);
      const buf0 = trans ? Tr : cut ? Cu : O, fl0 = trans ? tFlip : cut ? cFlip : oFlip;
      for (let f = 0; f < 6; f++) {
        const ni = pi + NOFF[f], nb = B[ni];
        if (OPQ[nb]) continue;
        const deep = buf0 === O && (L[ni] >> 4) === 0 && y < colTop[z * 16 + x], buf = deep ? Dp : buf0, fl = deep ? dFlip : fl0; // no sky light, deep: out of sight from above
        const F = FACES[f];
        if (nb === id && (SELFCULL[id] || (leaves && !fancy)) && (!HASV[id] || M[ni] === meta)) continue;
        if (trans && nb && RTYPE[nb] === RT.CUBE) continue;
        const tile = cubeTile(id, meta, f, x, y, z);
        let flip = false;
        if (smoothL) {
          const l0 = L[ni];
          for (let k = 0; k < 4; k++) {
            const ao3 = f * 12 + k * 3, i1 = ni + AOO[ao3], i2 = ni + AOO[ao3 + 1], i3 = ni + AOO[ao3 + 2];
            const o1 = OPQ[B[i1]], o2 = OPQ[B[i2]], o3 = OPQ[B[i3]];
            const ao = o1 && o2 ? 0 : 3 - o1 - o2 - o3;
            let ls = l0 >> 4, lb = l0 & 15, n = 1, l;
            if (!o1) { l = L[i1]; ls += l >> 4; lb += l & 15; n++; }
            if (!o2) { l = L[i2]; ls += l >> 4; lb += l & 15; n++; }
            if (!o3 && !(o1 && o2)) { l = L[i3]; ls += l >> 4; lb += l & 15; n++; }
            L4[k][0] = ls / n * 17; L4[k][1] = lb / n * 17; SH4[k] = F.s * AO_CURVE[ao];
          }
          const a0 = SH4[0] * (L4[0][0] + L4[0][1] + 8), a2 = SH4[2] * (L4[2][0] + L4[2][1] + 8), a1 = SH4[1] * (L4[1][0] + L4[1][1] + 8), a3 = SH4[3] * (L4[3][0] + L4[3][1] + 8);
          flip = a0 + a2 < a1 + a3;
        } else { const l = L[ni], ss = (l >> 4) * 17, bb = (l & 15) * 17; for (let k = 0; k < 4; k++) { L4[k][0] = ss; L4[k][1] = bb; SH4[k] = F.s; } }
        for (let k = 0; k < 4; k++) { const c = F.c[k]; CS[k][0] = x + c[0]; CS[k][1] = y + c[1]; CS[k][2] = z + c[2]; }
        let rot = logRot(id, meta, f);
        quad(buf, fl, CS, tile, 0, 0, 16, 16, rot, L4, SH4, flip);
      }
    } else if (id === 1101) {
      // pumpkin / melon stems (vanilla models): a cross 2px taller per age from 1px below the block, using the top of the
      // texture; once a fruit grows, one bent plane through the middle with the bend (u = 0) toward the fruit
      flatLight(x, y, z); const sh = SH4; sh[0] = sh[1] = sh[2] = sh[3] = 1;
      const mel = meta & 8;
      if (meta & 16) {
        const d = DIRS[(meta >> 5) & 3], tile = mel ? T.attached_melon_stem : T.attached_pumpkin_stem;
        const ax = x + 0.5 + d[0] * 0.5, az = z + 0.5 + d[2] * 0.5, bx = x + 0.5 - d[0] * 0.5, bz = z + 0.5 - d[2] * 0.5;
        const cs = [[ax, y, az], [bx, y, bz], [bx, y + 1, bz], [ax, y + 1, az]];
        quad(Cu, cFlip, cs, tile, 0, 0, 16, 16, 0, L4, sh, false);
        quad(Cu, cFlip, [cs[1], cs[0], cs[3], cs[2]], tile, 16, 0, 0, 16, 0, L4, sh, false);
      } else {
        const hp = ((meta & 7) + 1) * 2, y0 = y - 1 / 16, y1 = y0 + hp / 16, tile = mel ? T.melon_stem : T.pumpkin_stem;
        for (const [a, b] of [[[0.15, 0.15], [0.85, 0.85]], [[0.15, 0.85], [0.85, 0.15]]]) {
          const cs = [[x + a[0], y0, z + a[1]], [x + b[0], y0, z + b[1]], [x + b[0], y1, z + b[1]], [x + a[0], y1, z + a[1]]];
          quad(Cu, cFlip, cs, tile, 0, 0, 16, hp, 0, L4, sh, false);
          quad(Cu, cFlip, [cs[1], cs[0], cs[3], cs[2]], tile, 0, 0, 16, hp, 0, L4, sh, false);
        }
      }
    } else if (rt === RT.CROSS || rt === RT.CROP) {
      const age = meta & 7, stg = age >= 7 ? 3 : age >= 4 ? 2 : age >= 2 ? 1 : 0;
      const tile = id === 1110 || id === 1111 ? T[(id === 1110 ? 'tall_grass' : 'large_fern') + (meta & 8 ? '_top' : '_bottom')] : id === 1090 ? (meta & 1 ? T.weeping_vines : T.weeping_vines_plant) : id === 1091 ? (meta & 1 ? T.twisting_vines : T.twisting_vines_plant) : id === 1087 ? T[['sunflower', 'lilac', 'rose_bush', 'peony'][meta & 3] + (meta & 8 ? '_top' : '_bottom')] : id === 1074 ? (meta & 8 ? T.tall_seagrass_top : T.tall_seagrass_bottom) : id === 1069 ? T['sweet_berry_bush_stage' + (meta & 3)] : id === 1044 ? (meta & 1 ? T.cave_vines_lit : T.cave_vines) : id === 1048 ? (meta & 8 ? T.small_dripleaf_top : T.small_dripleaf) : id === 58 ? T['wheat' + Math.min(7, meta)] : id === 161 ? T['nether_wart' + (meta >= 3 ? 2 : meta >= 1 ? 1 : 0)] : id === 255 ? T[['carrots', 'potatoes', 'beetroots', 'carrots'][(meta >> 3) & 3] + '_stage' + stg] : HASV[id] ? VT[id * 16 + (meta & 15)] : FT[id * 4];
      flatLight(x, y, z);
      const sh = SH4; sh[0] = sh[1] = sh[2] = sh[3] = 1;
      const planes = rt === RT.CROSS
        ? [[[0.15, 0.15], [0.85, 0.85]], [[0.15, 0.85], [0.85, 0.15]]]
        : [[[0.25, 0], [0.25, 1]], [[0.75, 1], [0.75, 0]], [[0, 0.75], [1, 0.75]], [[1, 0.25], [0, 0.25]]];
      const yo = id === 58 ? -1 / 16 : 0;
      let ox = 0, oz = 0;
      if (id === 29 || id === 30 || (id >= 31 && id <= 34)) { const hh = ((x * 3129871) ^ (z * 116129781) ^ y) >>> 0; ox = ((hh & 15) / 15 - 0.5) * 0.4; oz = (((hh >> 4) & 15) / 15 - 0.5) * 0.4; }
      // pointed dripstone by its thickness (Java's calculateDripstoneThickness): the tip, a tip meeting one from the other
      // side, then frustum, middle and base going back to where it grows from
      let tileX = tile;
      if (id === 86) { const up = meta & 1, d = up ? 1 : -1, pd = (yy, u) => blk(x, yy, z) === 86 && (M[pidx(x, yy, z)] & 1) === u;
        const th = pd(y + d, up ^ 1) ? 'tip_merge' : !pd(y + d, up) ? 'tip' : !pd(y + 2 * d, up) ? 'frustum' : !pd(y - d, up) ? 'base' : 'middle';
        const tk = T['pointed_dripstone_' + (up ? 'up' : 'down') + '_' + th]; if (tk != null) tileX = tk; }
      const vflip = false;
      const bf = BUD[id] && meta ? meta - 1 : 1; // amethyst buds and clusters grow out of any face
      const ori = (lx, lh, lz) => bf === 1 ? [x + lx, y + lh, z + lz] : bf === 0 ? [x + lx, y + 1 - lh, z + lz] : bf === 2 ? [x + lx, y + lz, z + 1 - lh] : bf === 3 ? [x + lx, y + lz, z + lh] : bf === 4 ? [x + 1 - lh, y + lx, z + lz] : [x + lh, y + lx, z + lz];
      for (const [a, b] of planes) {
        const p0 = [x + a[0] + ox, y + yo, z + a[1] + oz], p1 = [x + b[0] + ox, y + yo, z + b[1] + oz];
        const cs = BUD[id] ? [ori(a[0], 0, a[1]), ori(b[0], 0, b[1]), ori(b[0], 1, b[1]), ori(a[0], 1, a[1])] : [[p0[0], p0[1], p0[2]], [p1[0], p1[1], p1[2]], [p1[0], p1[1] + 1, p1[2]], [p0[0], p0[1] + 1, p0[2]]];
        const cb2 = [cs[1], cs[0], cs[3], cs[2]];
        quad(Cu, cFlip, cs, tileX, 0, vflip ? 16 : 0, 16, vflip ? 0 : 16, 0, L4, sh, false);
        quad(Cu, cFlip, cb2, tileX, 0, vflip ? 16 : 0, 16, vflip ? 0 : 16, 0, L4, sh, false);
      }
    } else if (rt === RT.TORCH) {
      flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1;
      const tile = FT[id * 4], wall = meta >= 1 && meta <= 4;
      // on a wall (Java's template_torch_wall): its foot against the wall 3.5 up, leaning 22.5 degrees out; drawn on the
      // 1/16 grid as a slanted box, the foot astride the wall's face and the top 4 pixels out from it
      const d = wall ? DIRS[meta - 1] : null, oa = wall ? (d[0] ? 0 : 2) : 0, sg = wall ? d[oa] : 0, plane = sg > 0 ? 1 : 0;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f];
        for (let k = 0; k < 4; k++) { const c = F.c[k];
          if (!wall) { CS[k][0] = x + (c[0] ? 9 : 7) / 16; CS[k][1] = y + (c[1] ? 10 : 0) / 16; CS[k][2] = z + (c[2] ? 9 : 7) / 16; continue; }
          const out = ((c[oa] === 1) === (sg > 0) ? -1 : 1) / 16 + (c[1] ? 4 / 16 : 0), al = (c[2 - oa] ? 9 : 7) / 16; // (out: away from the wall)
          CS[k][oa] = (oa === 0 ? x : z) + plane - sg * out; CS[k][2 - oa] = (oa === 0 ? z : x) + al; CS[k][1] = y + (c[1] ? 13 : 3) / 16; }
        if (f === 2) quad(Cu, cFlip, CS, tile, 7, 6, 9, 8, 0, L4, SH4, false);
        else if (f === 3) quad(Cu, cFlip, CS, tile, 7, 14, 9, 16, 0, L4, SH4, false);
        else quad(Cu, cFlip, CS, tile, 7, 6, 9, 16, 0, L4, SH4, false);
      }
    } else if (rt === RT.BOX) {
      if (id === 1098 && !(meta & 16)) continue; // standing signs are drawn as rotated meshes on the main thread
      if (id === 1084 && ((meta >> 2) & 7) === 3 && !opts.icon) continue; // a dragon head: Java's dragon head model, drawn on the main thread (enchtable.js)
      if ((id === 44 || id === 1102 || id === 1094) && !opts.icon) continue; // chests: drawn on the main thread as Java's chest model (lid, latch, large chests as one), see chests.js
      if (MODEL_ELS[id]) modelFaces(id, meta, x, y, z, MODEL_ELS[id](meta), meta & 3, Cu, cFlip);
      else boxFaces(id, meta, x, y, z, shapes(id, meta), Cu, cFlip);
      if (id === 1081 && meta && POT_PLANTS[meta]) pottedPlant(x, y, z, T[POT_PLANTS[meta][1]]);
      if (id === 1086 && (meta & 3)) crossAt(x, y, z, (meta & 3) === 2 ? T.bamboo_leaves : T.bamboo_small_leaves, 0, 1, 0.05);
    } else if (rt === RT.TBOX) {
      setTint(0); boxFaces(id, meta, x, y, z, shapes(id, meta), Tr, tFlip);
    } else if (rt === RT.WIRE) {
      if (id === 1082) tripwire(x, y, z, meta); else if (id >= 1060) rail(id, meta, x, y, z); else wire(x, y, z, meta);
    } else if (rt === RT.FLUID) {
      fluid(id, meta, x, y, z);
    }
  }
  // texture rotation so that a face's texture "up" points along direction d
  function rotFor(f, d) {
    const c = FACES[f].c, U = [c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]], Rt = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]];
    const du = U[0] * d[0] + U[1] * d[1] + U[2] * d[2], dr = Rt[0] * d[0] + Rt[1] * d[1] + Rt[2] * d[2];
    return du > 0.5 ? 0 : dr > 0.5 ? 1 : du < -0.5 ? 2 : dr < -0.5 ? 3 : 0;
  }
  // redstone dust: flat lines toward connections, climbing up blocks, coloured by power
  function wire(x, y, z, meta) {
    const conn = [0, 0, 0, 0], up = [0, 0, 0, 0], above = OPQ[blk(x, y + 1, z)];
    DIRS.forEach(([dx, , dz], d) => {
      const n = blk(x + dx, y, z + dz);
      if (isRS(n) && ((n !== 128 && n !== 225) || (((M[pidx(x + dx, y, z + dz)] & 3) & 1) === (d & 1)))) conn[d] = 1;
      else if (!OPQ[n] && blk(x + dx, y - 1, z + dz) === 120) conn[d] = 1;
      else if (!above && blk(x + dx, y + 1, z + dz) === 120) { conn[d] = 1; up[d] = 1; }
    });
    flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1;
    const yy = y + 1 / 16, F = FACES[2];
    const flat = (tile, x0, z0, x1, z1, u0, v0, u1, v1, rot) => { for (let k = 0; k < 4; k++) { const c = F.c[k]; CS[k][0] = x + (c[0] ? x1 : x0) / 16; CS[k][1] = yy; CS[k][2] = z + (c[2] ? z1 : z0) / 16; } quad(Cu, cFlip, CS, tile, u0, v0, u1, v1, rot, L4, SH4, false); };
    const ns = conn[0] || conn[2], ew = conn[1] || conn[3];
    if (!ns && !ew) flat(T.redstone_dust_dot, 0, 0, 16, 16, 0, 0, 16, 16, 0);
    else if (ns && !ew) flat(T.redstone_dust_line0, 0, 0, 16, 16, 0, 0, 16, 16, 0);
    else if (ew && !ns) flat(T.redstone_dust_line1, 0, 0, 16, 16, 0, 0, 16, 16, 0);
    else {
      flat(T.redstone_dust_dot, 4, 4, 12, 12, 4, 4, 12, 12, 0);
      if (conn[0]) flat(T.redstone_dust_line0, 0, 0, 16, 5, 0, 0, 16, 5, 0); if (conn[2]) flat(T.redstone_dust_line0, 0, 11, 16, 16, 0, 11, 16, 16, 0);
      if (conn[3]) flat(T.redstone_dust_line1, 0, 0, 5, 16, 0, 0, 5, 16, 0); if (conn[1]) flat(T.redstone_dust_line1, 11, 0, 16, 16, 11, 0, 16, 16, 0);
    }
    DIRS.forEach(([dx, , dz], d) => { // vertical strip on the side of the block the dust climbs
      if (!up[d]) return;
      const Fv = FACES[[4, 1, 5, 0][d]], off = 1 / 16; // the neighbour's face that looks back toward this cell
      for (let k = 0; k < 4; k++) { const c = Fv.c[k]; CS[k][0] = x + dx + c[0]; CS[k][1] = y + c[1]; CS[k][2] = z + dz + c[2]; if (dx) CS[k][0] = x + (dx > 0 ? 1 - off : off); if (dz) CS[k][2] = z + (dz > 0 ? 1 - off : off); }
      quad(Cu, cFlip, CS, T.redstone_dust_line0, 0, 0, 16, 16, 0, L4, SH4, false);
    });
  }
  // crossed planes (bamboo leaves): from y + y0 to y + y1, inset by `inset`
  function crossAt(x, y, z, tile, y0, y1, inset) {
    flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1; const a = inset, b = 1 - inset;
    for (const [p, q] of [[[a, a], [b, b]], [[a, b], [b, a]]]) { const cs = [[x + p[0], y + y0, z + p[1]], [x + q[0], y + y0, z + q[1]], [x + q[0], y + y1, z + q[1]], [x + p[0], y + y1, z + p[1]]]; quad(Cu, cFlip, cs, tile, 0, 0, 16, 16, 0, L4, SH4, false); quad(Cu, cFlip, [cs[1], cs[0], cs[3], cs[2]], tile, 0, 0, 16, 16, 0, L4, SH4, false); }
  }
  // a small plant standing in a flower pot
  function pottedPlant(x, y, z, tile) {
    flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1;
    for (const [a, b] of [[[0.3, 0.3], [0.7, 0.7]], [[0.3, 0.7], [0.7, 0.3]]]) {
      const y0 = y + 4 / 16, y1 = y0 + 0.62, cs = [[x + a[0], y0, z + a[1]], [x + b[0], y0, z + b[1]], [x + b[0], y1, z + b[1]], [x + a[0], y1, z + a[1]]];
      quad(Cu, cFlip, cs, tile, 0, 0, 16, 16, 0, L4, SH4, false); quad(Cu, cFlip, [cs[1], cs[0], cs[3], cs[2]], tile, 0, 0, 16, 16, 0, L4, SH4, false);
    }
  }
  // tripwire string: a thin line a little above the floor along its axis
  function tripwire(x, y, z, meta) {
    flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1;
    const F = FACES[2], yy = y + 1.5 / 16, ew = meta & 1;
    for (let k = 0; k < 4; k++) { const c = F.c[k]; CS[k][0] = x + (ew ? c[0] : (c[0] ? 9 : 7) / 16); CS[k][1] = yy; CS[k][2] = z + (ew ? (c[2] ? 9 : 7) / 16 : c[2]); }
    quad(Cu, cFlip, CS, T.tripwire, 0, 7, 16, 9, ew ? 0 : 1, L4, SH4, false);
    const t2 = [CS[1], CS[0], CS[3], CS[2]]; quad(Cu, cFlip, t2, T.tripwire, 0, 7, 16, 9, ew ? 0 : 1, L4, SH4, false);
  }
  // rails: one quad just above the floor, tilted on slopes; the texture runs north-south (corner: south and east)
  function rail(id, meta, x, y, z) {
    const sh = railShape(id, meta), on = meta & 8;
    const tile = id === 1060 ? (sh >= 6 ? T.rail_corner : T.rail) : id === 1061 ? (on ? T.powered_rail_on : T.powered_rail) : id === 1062 ? (on ? T.detector_rail_on : T.detector_rail) : (on ? T.activator_rail_on : T.activator_rail);
    flatLight(x, y, z); SH4[0] = SH4[1] = SH4[2] = SH4[3] = 1;
    const F = FACES[2], rot = sh >= 6 ? [0, 1, 2, 3][sh - 6] : (sh === 1 || sh === 2 || sh === 3) ? 1 : 0;
    const up = sh === 2 ? [1, 0] : sh === 3 ? [-1, 0] : sh === 4 ? [0, -1] : sh === 5 ? [0, 1] : null;
    for (let k = 0; k < 4; k++) {
      const c = F.c[k]; CS[k][0] = x + c[0]; CS[k][2] = z + c[2];
      let h = 1 / 16; if (up) h += (up[0] ? (up[0] > 0 ? c[0] : 1 - c[0]) : (up[1] > 0 ? c[2] : 1 - c[2]));
      CS[k][1] = y + h;
    }
    quad(Cu, cFlip, CS, tile, 0, 0, 16, 16, rot, L4, SH4, false);
    if (up) { for (let k = 0; k < 4; k++) CS[k][1] -= 1 / 32; const t = CS[1]; CS[1] = CS[3]; CS[3] = t; quad(Cu, cFlip, CS, tile, 0, 0, 16, 16, rot, L4, SH4, false); } // underside of a slope
  }
  // blocks drawn from Java's own model elements (models/block/*.json): boxes with per-face uvs and uv rotation, an
  // optional element rotation (the lectern's sloped top) and the blockstate's y rotation from the facing
  function rotP(v, ax, a, o) { const c = Math.cos(a), s = Math.sin(a), i = ax === 'x' ? 1 : 0, j = ax === 'z' ? 1 : 2, p = v[i] - o[i], q = v[j] - o[j];
    if (ax === 'y') { v[0] = o[0] + p * c + q * s; v[2] = o[2] - p * s + q * c; } else { v[i] = o[i] + p * c - q * s; v[j] = o[j] + p * s + q * c; } }
  function modelFaces(id, meta, x, y, z, els, yRot, OUT, OFL) {
    const ya = -yRot * Math.PI / 2, C8 = [8, 8, 8], Z3 = [0, 0, 0];
    for (const [fr, to, er, faces] of els) for (const fk in faces) {
      const f = FN[fk], F = FACES[f], [tn, u0, v0, u1, v1, ur] = faces[fk];
      NV[0] = F.n[0]; NV[1] = F.n[1]; NV[2] = F.n[2];
      if (er) rotP(NV, er[0], er[1] * Math.PI / 180, Z3); if (yRot) rotP(NV, 'y', ya, Z3);
      const an = [Math.abs(NV[0]), Math.abs(NV[1]), Math.abs(NV[2])], axn = an[0] > an[1] && an[0] > an[2] ? 0 : an[1] > an[2] ? 1 : 2, sgn = NV[axn] > 0 ? 1 : -1;
      const g = axn === 0 ? (sgn > 0 ? 0 : 1) : axn === 1 ? (sgn > 0 ? 2 : 3) : (sgn > 0 ? 4 : 5);
      for (let k = 0; k < 4; k++) { const c = F.c[k]; PV[0] = c[0] ? to[0] : fr[0]; PV[1] = c[1] ? to[1] : fr[1]; PV[2] = c[2] ? to[2] : fr[2];
        if (er) rotP(PV, er[0], er[1] * Math.PI / 180, er[2]); if (yRot) rotP(PV, 'y', ya, C8);
        CS[k][0] = x + PV[0] / 16; CS[k][1] = y + PV[1] / 16; CS[k][2] = z + PV[2] / 16; }
      const G = FACES[g], edge = !er && ((sgn > 0 ? Math.max(CS[0][axn], CS[2][axn]) : Math.min(CS[0][axn], CS[2][axn])) - [x, y, z][axn]) === (sgn > 0 ? 1 : 0);
      if (edge && OPQ[blk(x + G.n[0], y + G.n[1], z + G.n[2])]) continue;
      if (edge) flatLight(x + G.n[0], y + G.n[1], z + G.n[2]); else flatLight(x, y, z);
      SH4[0] = SH4[1] = SH4[2] = SH4[3] = G.s;
      quad(OUT, OFL, CS, T[tn] != null ? T[tn] : FT[id * 4], u0, v0, u1, v1, (4 - ((ur || 0) / 90)) & 3, L4, SH4, false);
    }
  }
  function boxFaces(id, meta, x, y, z, boxes, OUT, OFL) {
    for (let bi = 0; bi < boxes.length; bi++) {
      const bx = boxes[bi];
      for (let f = 0; f < 6; f++) {
        const F = FACES[f];
        const atEdge = (F.n[0] > 0 && bx[3] === 16) || (F.n[0] < 0 && bx[0] === 0) || (F.n[1] > 0 && bx[4] === 16) || (F.n[1] < 0 && bx[1] === 0) || (F.n[2] > 0 && bx[5] === 16) || (F.n[2] < 0 && bx[2] === 0);
        const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
        if (atEdge && OPQ[blk(nx, ny, nz)]) continue;
        if (atEdge && (id === 156 || id === 117 || id === 173 || id === 254) && blk(nx, ny, nz) === id) continue;
        if (atEdge && id === 51 && F.n[1] === 0 && blk(nx, ny, nz) === 51 && M[pidx(nx, ny, nz)] >= meta) continue;
        if (atEdge && F.n[1] === 0 && (id >= 109 && id <= 111 || id === 250 || id === 1116 || id === 1117 || (id >= 1031 && id <= 1034)) && blk(nx, ny, nz) === id && M[pidx(nx, ny, nz)] === meta) continue;
        if (atEdge) flatLight(nx, ny, nz); else flatLight(x, y, z);
        if (atEdge && id !== 51 && id !== 57 && !(id >= 109 && id <= 111) && !(id >= 1031 && id <= 1034)) { const own = lightAt(x, y, z), nl = lightAt(nx, ny, nz); if (((own >> 4) + (own & 15)) > ((nl >> 4) + (nl & 15))) flatLight(x, y, z); }
        SH4[0] = SH4[1] = SH4[2] = SH4[3] = F.s;
        for (let k = 0; k < 4; k++) { const c = F.c[k]; CS[k][0] = x + (c[0] ? bx[3] : bx[0]) / 16; CS[k][1] = y + (c[1] ? bx[4] : bx[1]) / 16; CS[k][2] = z + (c[2] ? bx[5] : bx[2]) / 16; }
        let u0, u1, v0, v1;
        if (F.n[0] > 0) { u0 = 16 - bx[5]; u1 = 16 - bx[2]; } else if (F.n[0] < 0) { u0 = bx[2]; u1 = bx[5]; }
        else if (F.n[2] > 0) { u0 = bx[0]; u1 = bx[3]; } else { u0 = 16 - bx[3]; u1 = 16 - bx[0]; }
        if (F.n[1] > 0) { u0 = bx[0]; u1 = bx[3]; v0 = bx[2]; v1 = bx[5]; }
        else if (F.n[1] < 0) { u0 = bx[0]; u1 = bx[3]; v0 = 16 - bx[5]; v1 = 16 - bx[2]; }
        else { v0 = 16 - bx[4]; v1 = 16 - bx[1]; }
        let tile = HASV[id] ? VT[id * 16 + ((meta >> VSH[id]) & 15)] : FT[id * 4 + (f === 2 ? 1 : f === 3 ? 2 : 0)], rot = 0;
        if (FACING[id] && f === DIR_FACE[meta & 3]) tile = FT[id * 4 + 3];
        if (id === 95) { // bed
          const fac = meta & 3, head = meta & 4;
          const col = (meta >> 4) & 15, sfx = col ? '_' + BED_COLORS[col] : '';
          if (f === 2) { tile = T[(head ? 'bed_head' : 'bed_foot') + sfx]; rot = [2, 3, 0, 1][fac]; u0 = 0; u1 = 16; v0 = 0; v1 = 16; }
          else if (f === 3) { tile = T.oak_planks; }
          else if (bi > 0) tile = T.oak_planks;
          else { // the mattress: long sides run from the head end (tile column 0) to the foot end; each half has its outer end
            const d = DIRS[fac], along = F.n[0] * d[0] + F.n[2] * d[2]; v0 = 3; v1 = 9;
            if (along === 0) { tile = T[(head ? 'bed_side' : 'bed_sidef') + sfx]; const eu = [[0, 0, -1], [0, 0, 1], null, null, [1, 0, 0], [-1, 0, 0]][f], toHead = eu[0] * d[0] + eu[2] * d[2]; if (toHead > 0) { u0 = 16; u1 = 0; } else { u0 = 0; u1 = 16; } }
            else tile = T[(along > 0 ? 'bed_endh' : 'bed_endf') + sfx];
          }
        } else if (DOOR[id]) { const dw = id === 96 ? (meta >> 4) & 7 : 0; tile = id === 96 ? T[WOOD8[dw][0] + (meta & 8 ? '_door_top' : '_door_bottom')] : meta & 8 ? FT[id * 4 + 1] : FT[id * 4]; /* oak too: its block lists only the bottom texture */ if (F.n[1]) { u0 = 0; u1 = 3; v0 = 0; v1 = 16; tile = id === 96 ? T[WOOD8[dw][0] + '_planks'] : FT[id * 4]; } else if ((bx[3] - bx[0]) < 16 && F.n[0] === 0) { u0 = 0; u1 = 3; } else if ((bx[5] - bx[2]) < 16 && F.n[2] === 0) { u0 = 0; u1 = 3; } else { u0 = 0; u1 = 16; } }
        else if (id === 97) { u0 = 0; u1 = 16; v0 = 0; v1 = 16; }
        else if (id === 99 || id === 244) { // lantern pixels
          if (bi === 0) { if (F.n[1]) { u0 = 0; u1 = 6; v0 = 9; v1 = 15; } else { u0 = 0; u1 = 6; v0 = 2; v1 = 9; } }
          else if (bi === 1) { u0 = 1; u1 = 5; v0 = F.n[1] ? 10 : 0; v1 = F.n[1] ? 14 : 2; }
          else { u0 = 11; u1 = 13; v0 = 1; v1 = 7; }
        } else if (id === 37 && F.n[1] === 0) { u0 = 0; u1 = 16; }
        else if ((id === 44 || id === 1102) && F.n[1] === 0 && f !== DIR_FACE[meta & 3]) tile = id === 44 ? T.chest_side : T.trapped_chest_side;
        else if (id === 125 && bi === 1) { tile = T.lever; u0 = 7; u1 = 9; if (F.n[1]) { v0 = 6; v1 = 8; } else { v0 = 6; v1 = 16; } }
        else if (id === 128) {
          if (bi === 0 && f === 2) { tile = meta & 16 ? T.repeater_on : T.repeater; rot = rotFor(2, DIRS[(meta & 3) ^ 2]); }
          else if (bi > 0) { tile = meta & 16 ? T.redstone_torch : T.redstone_torch_off; u0 = 7; u1 = 9; if (F.n[1]) { v0 = 6; v1 = 8; } else { v0 = 6; v1 = 11; } }
        } else if (id === 129 || id === 130) {
          const fd = meta & 7, front = D6F[fd], back = D6F[fd ^ 1];
          if (f === front) tile = meta & 8 ? T.piston_inner : FT[id * 4 + 1];
          else if (f === back) tile = T.piston_bottom;
          else { tile = T.piston_side; rot = rotFor(f, DIR6[fd]); }
        } else if (id === 131) {
          const fd = meta & 7, front = D6F[fd];
          if (bi === 0) { if (f === front) tile = meta & 8 ? T.piston_top_sticky : T.piston_top; else if (f === D6F[fd ^ 1]) tile = T.piston_top; else { tile = T.piston_side; rot = rotFor(f, DIR6[fd]); } }
          else { tile = T.piston_side; rot = rotFor(f, DIR6[fd]) ^ 1; u0 = 0; u1 = 16; v0 = 6; v1 = 10; }
        } else if (id === 132) { tile = bi === 3 && f === 2 ? T[['anvil_top', 'chipped_anvil_top', 'damaged_anvil_top'][(meta >> 2) & 3] || 'anvil_top'] : T.anvil; if (bi === 3 && f === 2) rot = rotFor(2, DIRS[meta & 3]); }
        else if (id === 167 && bi === 1) { tile = T.end_portal_frame_eye; }
        else if (id === 225) { if (bi === 0 && f === 2) { tile = meta & 8 ? T.comparator_on : T.comparator; rot = rotFor(2, DIRS[(meta & 3) ^ 2]); } else if (bi > 0) { tile = (bi === 3 ? meta & 4 : meta & 8) ? T.redstone_torch : T.redstone_torch_off; u0 = 7; u1 = 9; if (F.n[1]) { v0 = 6; v1 = 8; } else { v0 = 6; v1 = 11; } } }
        else if (id === 233 && bi === 5) { tile = (meta & 15) >= 8 ? T.composter_ready : T.composter_compost; }
        else if (id === 233 && bi > 0 && F.n[1] > 0) { tile = T.composter_top; }
        else if (id === 224 && bi === 0 && f === 2) { tile = T.hopper_top; }
        else if (id === 215) { // block/end_rod.json: the base's sides from (2,6)-(6,7), its ends (2,2)-(6,6); the rod's sides (0,0)-(2,15), its tip (2,0)-(4,2)
          const ax = (meta & 7) < 2 ? 1 : (meta & 7) < 4 ? 2 : 0, end = F.n[ax] !== 0;
          if (bi === 0) { u0 = 2; u1 = 6; if (end) { v0 = 2; v1 = 6; } else { v0 = 6; v1 = 7; if (ax !== 1) rot = 1; } }
          else if (end) { u0 = 2; u1 = 4; v0 = 0; v1 = 2; } else { u0 = 0; u1 = 2; v0 = 0; v1 = 15; if (ax !== 1) rot = 1; } }
        else if (id === 240 && bi === 1) { tile = T.stonecutter_saw; u0 = 1; u1 = 15; v0 = 9; v1 = 16; }
        else if (id === 1054 || id === 1055) { // block/template_campfire.json: bark from rows 0-4 of the log texture, the cut ends from 4-8
          if (bi === 4) tile = id === 1055 ? T.soul_campfire_log_lit : T.campfire_log_lit; else if (bi >= 5) { tile = id === 1055 ? T.soul_fire : T.fire; u0 = 0; u1 = 16; v0 = 0; v1 = 16; }
          else { if (meta & 4) tile = id === 1055 ? T.soul_campfire_log_lit : T.campfire_log_lit;
            const alongX = bx[3] - bx[0] === 16;
            if (alongX ? F.n[0] : F.n[2]) { u0 = 0; u1 = 4; v0 = 4; v1 = 8; } else { u0 = 0; u1 = 16; v0 = 0; v1 = 4; if (F.n[1] && !alongX) rot = 1; } } }
        else if (id === 1056) { if (bi >= 2) tile = T.dark_oak_planks; }
        else if (id === 1100) { if (bi === 0) { if (F.n[1] === 0) { v0 = 8; v1 = 16; } } else if (bi === 1) { tile = T[(meta & 31) ? COLORS[(meta & 31) - 1] + '_candle' : 'candle']; u0 = 7; u1 = 9; if (F.n[1]) { v0 = 0; v1 = 2; } } else { tile = meta & 32 ? T.candle_flame : T.candle_wick; u0 = 7; u1 = 9; v0 = 0; v1 = 16; } }
        else if (id === 242 && bi === 3) { tile = T.lectern_book; if (!F.n[1]) { v0 = 15; v1 = 16; } }
        else if (id === 1093) { if (F.n[0] < 0 && (meta & 7)) tile = T.cake_inner; else if (F.n[1] === 0) { v0 = 8; v1 = 16; } }
        else if (id === 1097 && bi > 0) { tile = T.scaffolding_side; u0 = 0; u1 = 2; v0 = 2; v1 = 16; }
        else if (id === 1084) { if (f === DIR_FACE[meta & 3]) tile = T[['skeleton_skull', 'zombie_head', 'creeper_head', 'dragon_head', 'player_head'][(meta >> 2) & 7] + '_front']; }
        else if (id === 1053) tile = bi === 0 ? T.obsidian : bi === 1 ? T.beacon : T.glass;
        else if (id === 1052) { if (bi === 0) tile = F.n[1] ? T.brewing_stand_base : T.brewing_stand_base; else if (bi === 1) { tile = T.brewing_stand; u0 = 7; u1 = 9; } else tile = T.brewing_bottle; }
        else if (id === 1051 && bi > 0) { tile = (meta & 3) === 1 ? T.sculk_sensor_tendril_active : T.sculk_sensor_tendril; u0 = 0; u1 = 16; v0 = 0; v1 = 16; }
        else if ((id === 1039 || id === 1040) && bi === 1) { tile = T.azalea_plant; u0 = 0; u1 = 16; v0 = 8; v1 = 16; }
        else if (id === 1046 && bi === (((meta >> 2) & 3) >= 2 ? 2 : 1)) { tile = T.big_dripleaf_stem; u0 = 6; u1 = 10; }
        else if (id === 1027) {
          if (bi === 4) tile = F.n[1] < 0 ? T.cauldron_bottom : T.cauldron_inner;
          else if (bi >= 5 && bi < 9) tile = F.n[1] < 0 ? T.cauldron_bottom : T.cauldron_side;
          else if (bi === 9) { const k = (meta >> 2) & 3; tile = k === 1 ? T.lava : k === 2 ? T.powder_snow : T.water; }
          else if (F.n[1] === 0 && ((bi === 0 && f === 0) || (bi === 1 && f === 1) || (bi === 2 && f === 4) || (bi === 3 && f === 5))) tile = T.cauldron_inner; // the faces looking into the bowl
        }
        else if (id === 246 || id === 198) {
          const cd = candleOf(id, meta);
          if (cd) tile = bi < cd.n ? (cd.c < 0 ? T.candle : T[COLORS[cd.c] + '_candle']) : cd.lit ? T.candle_flame : T.candle_wick;
          else if (id === 246 && ((meta >> 3) & 15) === 0) { u0 = 0; u1 = 3; v0 = 0; v1 = 16; }
          else if (id === 246 && ((meta >> 3) & 15) === 1) { // block/lightning_rod.json: the head (0,0)-(4,4) all round, the rod's sides (0,4)-(2,16), its end (0,4)-(2,6)
            const ax = (meta & 7) < 2 ? 1 : (meta & 7) < 4 ? 2 : 0, end = F.n[ax] !== 0;
            if (bi === 0) { u0 = 0; u1 = 4; v0 = 0; v1 = 4; } else if (end) { u0 = 0; u1 = 2; v0 = 4; v1 = 6; } else { u0 = 0; u1 = 2; v0 = 4; v1 = 16; if (ax !== 1) rot = 1; } }
        }
        if (id === 57 && f === 2 && (meta & 7) > 0) tile = T.farmland_wet;
        if (id === 51 || id === 57) setTint(0);
        quad(OUT, OFL, CS, tile, u0, v0, u1, v1, rot, L4, SH4, false);
      }
    }
  }
  function bw(x, y, z) { const b = blk(x, y, z); return WLOG[b] && isWet(b, M[pidx(x, y, z)]) ? 27 : b; } // waterlogged cells count as water
  // LiquidBlockRenderer (Java): a fluid's own height is its amount / 9 (a source 8/9), 1 under the same fluid; a corner
  // averages the cell, its two side neighbours and (when one of those holds fluid) the diagonal, a full or nearly full
  // cell (0.8 and up) weighing ten times; an open cell counts as 0, a solid one not at all; a cell next to fluid that
  // reaches the block above stands full
  function own(x, y, z, id) { const b = bw(x, y, z); if (b !== id) return -1; if (b !== blk(x, y, z)) return 8 / 9; const m = M[pidx(x, y, z)]; return (m === 0 || (m & 8) ? 8 : 8 - (m & 7)) / 9; }
  function fh(x, y, z, id) { const b = bw(x, y, z); if (b === id) return bw(x, y + 1, z) === id ? 1 : own(x, y, z, id); return SOLID[b] && !FLUID[b] ? -1 : 0; }
  function cornerH(center, a, c, diag) {
    if (a >= 1 || c >= 1) return 1;
    let s = 0, w = 0; const add = h => { if (h >= 0.8) { s += h * 10; w += 10; } else if (h >= 0) { s += h; w += 1; } };
    if (a > 0 || c > 0) { if (diag >= 1) return 1; add(diag); }
    add(center); add(c); add(a); return w ? s / w : 0;
  }
  // FlowingFluid.getFlow: which way it runs (toward lower neighbours, or over an edge)
  function flowVec(x, y, z, id) {
    const me = own(x, y, z, id); let vx = 0, vz = 0;
    for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nb = bw(x + dx, y, z + dz); let f1 = 0;
      if (nb === id) { const f = own(x + dx, y, z + dz, id); if (f > 0) f1 = me - f; }
      else if (!FLUID[nb] && !SOLID[nb]) { const f = own(x + dx, y - 1, z + dz, id); if (f > 0) f1 = me - (f - 8 / 9); }
      vx += dx * f1; vz += dz * f1;
    }
    const l = Math.hypot(vx, vz); return l < 1e-4 ? null : [vx / l, vz / l];
  }
  function fluid(id, meta, x, y, z) {
    const water = id === 27, buf = water ? Wt : O, fl = water ? wFlip : oFlip, still = FT[id * 4], flowT = T[water ? 'water_flow' : 'lava_flow'];
    const top = bw(x, y + 1, z) === id, c0 = fh(x, y, z, id);
    let h00 = 1, h10 = 1, h11 = 1, h01 = 1;
    if (!top) {
      const n = fh(x, y, z - 1, id), sth = fh(x, y, z + 1, id), e = fh(x + 1, y, z, id), w = fh(x - 1, y, z, id);
      h00 = cornerH(c0, n, w, fh(x - 1, y, z - 1, id)); h10 = cornerH(c0, n, e, fh(x + 1, y, z - 1, id));
      h11 = cornerH(c0, sth, e, fh(x + 1, y, z + 1, id)); h01 = cornerH(c0, sth, w, fh(x - 1, y, z + 1, id));
    }
    const HH = (cx, cz) => cx ? (cz ? h11 : h10) : (cz ? h01 : h00);
    const flow = top ? null : flowVec(x, y, z, id);
    for (let f = 0; f < 6; f++) {
      const F = FACES[f], nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2], nb = bw(nx, ny, nz);
      if (nb === id) continue;
      if (f !== 2 && OPQ[nb]) continue;
      if (f === 2 && top) continue;
      if (water && nb === 52) continue; // under ice the water's surface is hidden (it doubled the blend in rows)
      flatLight(nx, ny, nz);
      const ownL = lightAt(x, y, z); if (f === 2 || ((ownL >> 4) > (lightAt(nx, ny, nz) >> 4))) { const s = (ownL >> 4) * 17, b = (ownL & 15) * 17; for (let k = 0; k < 4; k++) { L4[k][0] = Math.max(L4[k][0], s); L4[k][1] = Math.max(L4[k][1], b); } }
      SH4[0] = SH4[1] = SH4[2] = SH4[3] = F.s;
      for (let k = 0; k < 4; k++) { const c = F.c[k]; CS[k][0] = x + c[0]; CS[k][2] = z + c[2]; CS[k][1] = y + (c[1] ? HH(c[0], c[2]) : 0); }
      if (f === 2 && flow) { // a running surface: the flow texture turned to run along it (Java's atan2 - 90 degrees)
        const a = Math.round((Math.atan2(flow[1], flow[0]) - Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2), f19 = Math.sin(a) * 0.25, f20 = Math.cos(a) * 0.25;
        for (let k = 0; k < 4; k++) { const c = F.c[k], cx = c[0], cz = c[2];
          const E = !cx && !cz ? [-f20 - f19, -f20 + f19] : !cx && cz ? [-f20 + f19, f20 + f19] : cx && cz ? [f20 + f19, f20 - f19] : [f20 - f19, -f20 - f19];
          UV8[k * 2] = 8 + E[0] * 32; UV8[k * 2 + 1] = 8 + E[1] * 32; }
        quadUV(buf, fl, CS, flowT, UV8, L4, SH4);
        if (water) { const tmp = [CS[1], CS[0], CS[3], CS[2]], uv2 = [UV8[2], UV8[3], UV8[0], UV8[1], UV8[6], UV8[7], UV8[4], UV8[5]]; quadUV(buf, fl, tmp, flowT, uv2, L4, SH4); }
        continue;
      }
      if (f !== 2 && f !== 3) { // the sides: the flow texture, its top cut at the surface (Java: (1 - height) * 8 of 16 down)
        for (let k = 0; k < 4; k++) { const c = F.c[k]; UV8[k * 2] = k === 0 || k === 3 ? 0 : 16; UV8[k * 2 + 1] = c[1] ? (1 - HH(c[0], c[2])) * 16 : 16; }
        quadUV(buf, fl, CS, flowT, UV8, L4, SH4);
        continue;
      }
      quad(buf, fl, CS, still, 0, 0, 16, 16, 0, L4, SH4, false);
      if (water && f === 2) { const tmp = [CS[1], CS[0], CS[3], CS[2]]; quad(buf, fl, tmp, still, 0, 0, 16, 16, 0, L4, SH4, false); }
    }
  }
  // translucent blocks (ice, stained glass, slime, honey) after the water under or beside them: without sorting,
  // water drawn over ice darkened whole rows of a frozen ocean
  for (let i = 0; i < Tr.n; i++) { if (Wt.n * 3 + 3 >= Wt.pos.length) Wt.grow(); const n = Wt.n++; Wt.pos.set(Tr.pos.subarray(i * 3, i * 3 + 3), n * 3); Wt.uv.set(Tr.uv.subarray(i * 2, i * 2 + 2), n * 2); Wt.lt.set(Tr.lt.subarray(i * 4, i * 4 + 4), n * 4); Wt.col.set(Tr.col.subarray(i * 4, i * 4 + 4), n * 4); }
  return { o: O.out(oFlip), c: Cu.out(cFlip), t: Wt.out(wFlip.concat(tFlip)), d: Dp.out(dFlip) };
}

// ---------- Mojang structure templates (only when the player has loaded a client.jar: see structnbt.js) ----------
// STRUCTS.t: { "village/plains/houses/plains_small_house_1": { s, p, b, n, e } }, STRUCTS.loot: jar loot tables
let STRUCTS = null;
const NATURAL = (() => { const a = new Uint8Array(65536); for (const id of [1, 2, 3, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 26, 29, 30, 31, 32, 33, 34, 35, 36, 37, 50, 51, 53, 76, 91, 92, 93, 195, 196, 201, 203, 204, 205, 1110, 1111]) a[id] = 1; return a; })();
const TPL_STATE = new Map(), JIG_CACHE = new Map();
function setStructs(d) { STRUCTS = d && d.t ? d : null; villageCache.clear(); TPL_STATE.clear(); JIG_CACHE.clear(); POOL_CACHE.clear(); }
const hasStructs = () => !!STRUCTS;
// block / variant key -> [id, meta]
const SKEY = (() => { const m = {}; for (const b of BLOCKS) if (b) { if (!(b.key in m)) m[b.key] = [b.id, 0]; if (b.vk) b.vk.forEach((k, i) => { if (k && !(k in m)) m[k] = [b.id, i << (VSH[b.id] || 0)]; }); } return m; })();
const FACE4 = { north: 0, east: 1, south: 2, west: 3 }, DIR6N = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };
const F4_6 = [2, 5, 3, 4]; // north east south west -> DIR6 index
const ALIAS = { grass: 'short_grass', cave_air: 'air', void_air: 'air', grass_path: 'dirt_path', redstone_wall_torch: 'redstone_torch', soul_wall_torch: 'soul_torch', wall_torch: 'torch' };
const POT_IDX = (() => { const m = {}; POT_PLANTS.forEach((p, i) => { if (p) m[p[0]] = i; }); return m; })();
const RAIL_ROT = [[0, 1, 0, 1], [1, 0, 1, 0], [2, 5, 3, 4], [3, 4, 2, 5], [4, 2, 5, 3], [5, 3, 4, 2], [6, 7, 8, 9], [7, 8, 9, 6], [8, 9, 6, 7], [9, 6, 7, 8]]; // shape after quarter turns (Java's RailShape.rotate)
// a vanilla block state ("oak_stairs[facing=east,half=bottom,shape=straight]") turned by rot quarter turns -> [id, meta], or null to leave the world block alone
function vanillaState(str, rot) {
  const key = str + '|' + rot; let r = TPL_STATE.get(key); if (r !== undefined) return r;
  r = convertState(str, rot); TPL_STATE.set(key, r); return r;
}
function convertState(str, rot) {
  const i = str.indexOf('['), props = {};
  let name = i < 0 ? str : str.slice(0, i);
  if (i >= 0) for (const kv of str.slice(i + 1, -1).split(',')) { const [k, v] = kv.split('='); props[k] = v; }
  if (name === 'structure_void' || name === 'structure_block' || name === 'jigsaw') return null;
  const wall = name.endsWith('_wall_torch') || name === 'wall_torch';
  const rf = f => (f + rot) & 3, F = props.facing in FACE4 ? rf(FACE4[props.facing]) : 0;
  const d6 = v => v in FACE4 ? F4_6[rf(FACE4[v])] : DIR6N[v];
  // flower pots, stems, signs, heads, cauldrons: other names in this engine
  if (name.startsWith('potted_')) { const p = POT_IDX[name.slice(7)]; return [BID.flower_pot, p || 0]; }
  if (name === 'pumpkin_stem' || name === 'melon_stem') return [BID.stem, Math.min(7, +props.age || 0) | (name[0] === 'm' ? 8 : 0)];
  if (name === 'attached_pumpkin_stem' || name === 'attached_melon_stem') return [BID.stem, 7 | (name[9] === 'm' ? 8 : 0) | 16 | (F << 5)];
  if (name.endsWith('_wall_sign') || name.endsWith('_sign')) { const w = name.endsWith('_wall_sign'), k = SKEY[name.replace('_wall_sign', '_sign')] || SKEY.oak_sign; return w ? [k[0], (k[1] & ~31) | F | 16] : [k[0], (k[1] & ~31) | (((+props.rotation || 0) + rot * 4) & 15)]; }
  if (name === 'water_cauldron') return [BID.cauldron, Math.min(3, +props.level || 3)];
  if (name === 'lava_cauldron') return [BID.cauldron, 3 | 4];
  if (name.endsWith('_wall_head') || name.endsWith('_wall_skull') || name.endsWith('_head') || name.endsWith('_skull')) {
    const kind = { skeleton: 0, zombie: 1, creeper: 2, dragon: 3, player: 4 }[name.split('_')[0]], k = SKEY.mob_head; if (kind == null || !k) return null;
    return [k[0], F | (kind << 2)];
  }
  if (name === 'carrots' || name === 'potatoes' || name === 'beetroots') { const a = +props.age || 0; return [BID.crops2, (name === 'beetroots' ? Math.min(7, a * 2 + (a ? 1 : 0)) : Math.min(7, a)) | (name === 'potatoes' ? 8 : name === 'beetroots' ? 16 : 0)]; }
  if (name === 'farmland') return [BID.farmland, Math.min(7, +props.moisture || 0)];
  if (ALIAS[name]) name = ALIAS[name];
  const base = SKEY[name]; if (!base) return null;
  let [id, meta] = base; const b = BLOCKS[id];
  if (b.stairs || [113, 114, 115, 251, 1035, 1036, 1037, 1038, 1118, 1119].includes(id)) meta |= F | (props.half === 'top' ? 4 : 0);
  else if (b.slab || b.slabv || [250, 1116, 1117].includes(id)) {
    if (props.type === 'double') { const full = b.slab || (b.slabv && b.full && b.full[meta >> (VSH[id] || 1)]); const fk = typeof full === 'string' ? SKEY[full] : full ? [full, 0] : null; if (fk) return fk; }
    meta |= props.type === 'top' ? 1 : 0;
  } else if (LOGAX[id] && props.axis) { const a = props.axis === 'y' ? 0 : (props.axis === 'x') !== (rot & 1 ? true : false) ? 1 : 2; meta |= a; }
  else if (DOOR[id]) meta |= ((F + 2) & 3) | (props.open === 'true' ? 4 : 0) | (props.half === 'upper' ? 8 : 0);
  else if (b.trapdoor) meta |= F | (props.open === 'true' ? 4 : 0) | (props.half === 'top' ? 8 : 0);
  else if (b.gate) meta |= (F & 1) | (props.open === 'true' ? 4 : 0) | (F >= 2 ? 2 : 0);
  else if (id === BID.red_bed) meta |= F | (props.part === 'head' ? 4 : 0);
  else if (id === BID.torch || id === BID.soul_torch || id === BID.redstone_torch) meta = wall ? ((F + 2) & 3) + 1 : 0;
  else if (id === BID.ladder) meta = (F + 2) & 3;
  else if (id === BID.lantern || id === BID.soul_lantern) meta = props.hanging === 'true' ? 1 : 0;
  else if (id === BID.lever || id === BID.stone_button) { const sup = props.face === 'floor' ? 0 : props.face === 'ceiling' ? 1 : F4_6[(F + 2) & 3]; meta = (meta & ~15) | sup | (props.powered === 'true' ? 8 : 0); }
  else if (id === BID.bell) meta = (props.attachment === 'floor' ? 0 : props.attachment === 'ceiling' ? 1 : 2) | (F << 2);
  else if (id === BID.campfire || id === BID.soul_campfire) meta = F | (props.lit === 'false' ? 0 : 4);
  else if (id === BID.end_rod || id === BID.observer || id === BID.dispenser || id === BID.dropper || id === BID.piston || id === BID.sticky_piston || id === BID.barrel || id === BID.hopper) meta = (meta & ~7) | (d6(props.facing) || 0);
  else if (id === BID.repeater || id === BID.comparator) meta = (F + 2) & 3;
  else if (id === BID.wall_banner) meta = (meta & 15) | (F << 4);
  else if (id === BID.banner) meta = (meta & 15) | ((((+props.rotation || 0) + rot * 4) & 15) << 4);
  else if (b.rail || isRail(id)) { const sh = ['north_south', 'east_west', 'ascending_east', 'ascending_west', 'ascending_north', 'ascending_south', 'south_east', 'south_west', 'north_west', 'north_east'].indexOf(props.shape); if (sh >= 0) meta = (meta & ~15) | RAIL_ROT[sh][rot]; }
  else if (id === BID.vine || id === BID.glow_lichen) { const faces = ['up', 'north', 'south', 'west', 'east'].filter(k => props[k] === 'true'); const f0 = faces[0]; meta = !f0 ? 0 : f0 === 'up' ? 1 : d6(f0); }
  else if (id === BID.sea_pickle) meta = Math.max(0, (+props.pickles || 1) - 1) | (props.waterlogged === 'true' ? 16 : 0);
  else if (id === BID.snow) meta = Math.max(0, (+props.layers || 1) - 1);
  else if (props.age != null && b.plant) meta = (meta & ~7) | Math.min(7, +props.age);
  else if (id === BID.composter) meta = +props.level || 0;
  else if (id === BID.brewing_stand) meta = (props.has_bottle_0 === 'true' ? 1 : 0) | (props.has_bottle_1 === 'true' ? 2 : 0) | (props.has_bottle_2 === 'true' ? 4 : 0);
  else if (b.leaves) meta |= 1;
  else if (props.facing in FACE4 && (b.facing || id === BID.anvil || id === BID.glazed_terracotta || id === BID.chest || id === BID.trapped_chest || id === BID.ender_chest)) { meta = (meta & ~3) | F; if (id !== BID.ender_chest && (props.type === 'left' || props.type === 'right')) meta |= props.type === 'left' ? 4 : 8; } // (a large chest's halves: Java's left half has its partner clockwise)
  return [id, meta];
}
// a template's bounding box after quarter turns about its origin (Java's StructureTemplate.transform with pivot 0)
// with a pivot (igloos): Java's rotation formula about (px, pz)
const tplXZp = (x, z, rot, px, pz) => rot === 0 ? [x, z] : rot === 1 ? [px + pz - z, pz - px + x] : rot === 2 ? [px + px - x, pz + pz - z] : [px - pz + z, px + pz - x];
const tplXZ = (x, z, rot) => rot === 0 ? [x, z] : rot === 1 ? [-z, x] : rot === 2 ? [-x, -z] : [z, -x];
function tplBox(t, rot, ox, oy, oz) {
  const [ax, az] = tplXZ(0, 0, rot), [bx, bz] = tplXZ(t.s[0] - 1, t.s[2] - 1, rot);
  return [ox + Math.min(ax, bx), oy, oz + Math.min(az, bz), ox + Math.max(ax, bx), oy + t.s[1] - 1, oz + Math.max(az, bz)];
}
const boxIn = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[2] >= b[2] && a[3] <= b[3] && a[4] <= b[4] && a[5] <= b[5];
const boxHit = (a, b) => a[0] <= b[3] && a[3] >= b[0] && a[1] <= b[4] && a[4] >= b[1] && a[2] <= b[5] && a[5] >= b[2];
// the jigsaw blocks of a template turned by rot: { x, y, z (local, turned), front (0-3 horizontal, 4 up, 5 down), top, name, target, pool, fin, joint }
function tplJigsaws(t, rot) {
  const key = '_jig' + rot; if (t[key]) return t[key];
  const out = [];
  for (const [bi, d] of Object.entries(t.n)) {
    if (!d.j) continue; const k = +bi * 4, st = t.p[t.b[k + 3]], m = /orientation=([a-z]+)_([a-z]+)/.exec(st); if (!m) continue;
    const dir = s => s === 'up' ? 4 : s === 'down' ? 5 : (FACE4[s] + rot) & 3;
    const [x, z] = tplXZ(t.b[k], t.b[k + 2], rot);
    out.push({ x, y: t.b[k + 1], z, front: dir(m[1]), top: dir(m[2]), ...d });
  }
  return t[key] = out;
}
const FRONT_V = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], FRONT_OPP = [2, 3, 0, 1, 5, 4];
const jigFits = (a, b) => FRONT_OPP[a.front] === b.front && a.target === b.name && (a.front < 4 || a.joint === 'rollable' || a.top === b.top);
// pools: every template in the folder named by the pool (weights are equal; houses and decor also roll "empty")
const POOL_CACHE = new Map();
const POOL_ALIAS = {
  'village/common/cats': ['village/common/animals/cat_'], 'village/common/sheep': ['village/common/animals/sheep_'], 'village/common/animals': ['village/common/animals/cows_', 'village/common/animals/pigs_', 'village/common/animals/sheep_', 'village/common/animals/horses_'],
  'village/common/butcher_animals': ['village/common/animals/cows_', 'village/common/animals/pigs_', 'village/common/animals/sheep_'], 'village/common/well_bottoms': ['village/common/well_bottom'],
  'bastion/mobs/piglin': ['bastion/mobs/melee_piglin', 'bastion/mobs/sword_piglin', 'bastion/mobs/crossbow_piglin', 'bastion/mobs/empty'], 'bastion/mobs/piglin_melee': ['bastion/mobs/melee_piglin_always', 'bastion/mobs/melee_piglin', 'bastion/mobs/sword_piglin'],
  'bastion/mobs/hoglin': ['bastion/mobs/hoglin', 'bastion/mobs/empty'],
  'bastion/hoglin_stable/mirrored_starting_pieces': ['bastion/hoglin_stable/starting_pieces/'], 'bastion/hoglin_stable/wall_bases': ['bastion/hoglin_stable/walls/wall_base'],
  'bastion/units/walls/wall_bases': ['bastion/units/walls/wall_base', 'bastion/units/walls/connected_wall'], 'bastion/units/edge_wall_units': ['bastion/units/wall_units/edge_0_large'],
  'bastion/units/large_ramparts': ['bastion/units/ramparts/'], 'bastion/treasure/extensions/houses': ['bastion/treasure/extensions/house_'],
  'bastion/treasure/extensions/large_pool': ['bastion/treasure/extensions/empty', 'bastion/treasure/extensions/fire_room', 'bastion/treasure/extensions/large_bridge_', 'bastion/treasure/extensions/roofed_bridge'],
  'bastion/treasure/extensions/small_pool': ['bastion/treasure/extensions/empty', 'bastion/treasure/extensions/fire_room', 'bastion/treasure/extensions/small_bridge_'],
  'pillager_outpost/towers': ['pillager_outpost/watchtower', 'pillager_outpost/watchtower_overgrown'], 'pillager_outpost/feature_plates': ['pillager_outpost/feature_plate'],
  'pillager_outpost/features': ['pillager_outpost/feature_cage1', 'pillager_outpost/feature_cage2', 'pillager_outpost/feature_logs', 'pillager_outpost/feature_tent1', 'pillager_outpost/feature_tent2', 'pillager_outpost/feature_targets'], 'bastion/blocks/gold': ['bastion/blocks/gold', 'bastion/blocks/air'],
};
function poolEls(pool) {
  let r = POOL_CACHE.get(pool); if (r) return r;
  const keys = Object.keys(STRUCTS.t), under = pre => keys.filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/'));
  let els;
  if (POOL_ALIAS[pool]) els = keys.filter(k => POOL_ALIAS[pool].some(p => k === p || ((p.endsWith('_') || p.endsWith('/')) && k.startsWith(p) && !k.slice(p.length).includes('/'))));
  else { els = under(pool + '/'); if (!els.length && STRUCTS.t[pool]) els = [pool]; if (!els.length) els = keys.filter(k => k.startsWith(pool + '_') && !k.slice(pool.length).includes('/')); } // stage_0 -> stage_0_0, stage_0_1...
  const dm = /^village\/([a-z]+)\/(?:zombie\/)?decor$/.exec(pool); if (dm && !els.length) els = under('village/' + dm[1] + '/'); // lamp posts and the like sit in the type's own folder
  r = els.map(k => [k, /\/villagers\/(unemployed|nitwit|baby)$/.test(k) ? (k.endsWith('unemployed') ? 10 : 1) : 1]); // Java's villager pools: unemployed 10, nitwit 1, baby 1
  const fl = VILLAGE_FEATURES[pool.replace('/zombie/', '/')]; if (fl) for (const [f, w] of fl) r.push(['feature:' + f, w * Math.max(1, els.length >> 1)]); // trees, hay piles... (Java's feature elements)
  const hm = /^village\/([a-z]+)\/(?:zombie\/)?houses$/.exec(pool);
  if (hm && HOUSE_W[hm[1]]) { const W = HOUSE_W[hm[1]]; r = r.map(([k, w]) => [k, W[k.split('/').pop().slice(hm[1].length + 1)] || 2]); r.push([null, W.empty]); } // Java's house weights (most are 2)
  else if (/houses$/.test(pool)) r.push([null, Math.max(1, Math.round(els.length * 0.35))]); // empty: some house slots stay free
  else if (/decor$/.test(pool)) r.push([null, els.length * 3]);
  POOL_CACHE.set(pool, r); return r;
}
// Java's village house pools (PlainsVillageData and the others): the weights that aren't 2, and the empty element's
const HOUSE_W = {
  plains: { cartographer_1: 1, library_1: 5, library_2: 1, large_farm_1: 4, small_farm_1: 4, animal_pen_1: 1, animal_pen_2: 1, animal_pen_3: 5, accessory_1: 1, meeting_point_4: 3, meeting_point_5: 1, empty: 10 },
  desert: { armorer_1: 1, large_farm_1: 11, farm_1: 4, farm_2: 4, empty: 5 },
  savanna: { shepherd_1: 7, armorer_1: 1, fisher_cottage_1: 3, temple_2: 3, large_farm_1: 4, large_farm_2: 6, small_farm: 4, empty: 5 },
  snowy: { shepherds_house_1: 3, armorer_house_1: 1, armorer_house_2: 1, farm_1: 3, farm_2: 3, empty: 6 },
  taiga: { small_house_1: 4, small_house_2: 4, small_house_3: 4, small_house_4: 4, small_house_5: 4, armorer_house_1: 1, armorer_2: 1, fisher_cottage_1: 3, large_farm_1: 6, large_farm_2: 6, small_farm_1: 1, empty: 6 },
};
// the feature elements of the village decor / tree pools: [feature, weight relative to the pool's templates]
const VILLAGE_FEATURES = {
  'village/plains/trees': [['tree:0', 1]], 'village/savanna/trees': [['tree:5', 1]],
  'village/plains/decor': [['tree:0', 1], ['flower', 1], ['hay', 1]], 'village/desert/decor': [['cactus', 2], ['hay', 2]],
  'village/savanna/decor': [['tree:5', 2], ['hay', 2], ['melon', 1]], 'village/snowy/decor': [['tree:3', 2], ['snow', 2], ['ice', 1]],
  'village/taiga/decor': [['tree:3', 2], ['pumpkin', 1], ['grass', 2], ['berry', 1]],
};
const poolFallback = pool => { const m = /^(village\/[a-z]+\/)(?:zombie\/)?(streets|houses)$/.exec(pool); if (!m) return null; const t = m[1] + 'terminators'; return Object.keys(STRUCTS.t).some(k => k.startsWith(t + '/')) ? t : 'village/plains/terminators'; };
function weightedShuffle(R, els) { const l = []; for (const [k, w] of els) for (let i = 0; i < w; i++) l.push(k); for (let i = l.length - 1; i > 0; i--) { const j = R.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const shuffled = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RIGID_POOL = p => !/streets|terminators/.test(p) || p.startsWith('bastion');
// StructurePoolBasedGenerator: grow from a start piece through jigsaw blocks, breadth first, up to maxDepth;
// a piece must fit inside its parent (when the connection is inside it) or inside 80 blocks of the start, without overlapping
function assembleJigsaw(G, seed, start, maxDepth, x0, z0, useHeight, ignoreAir) {
  const key = seed + ':' + start + ':' + x0 + ',' + z0; let res = JIG_CACHE.get(key); if (res) return res;
  const R = rng(hash32(seed, x0, z0, 911)), H = (x, z) => Math.max(G.column(x, z)[0], SEA);
  const sEls = STRUCTS.t[start] ? [[start, 1]] : poolEls(start).filter(e => e[0]); if (!sEls.length) { JIG_CACHE.set(key, []); return []; }
  const sPath = weightedShuffle(R, sEls)[0], sT = STRUCTS.t[sPath], sRot = R.int(4);
  let bx = tplBox(sT, sRot, 0, 0, 0); const cx = x0 - ((bx[0] + bx[3]) >> 1), cz = z0 - ((bx[2] + bx[5]) >> 1);
  const y0 = useHeight ? H(x0, z0) : 33;
  const startP = { path: sPath, t: sT, rot: sRot, ox: cx, oy: y0, oz: cz, rigid: true, box: tplBox(sT, sRot, cx, y0, cz), depth: 0 };
  startP.box[4] += 16;
  const pieces = [startP], globalReg = { box: [x0 - 80, 0, z0 - 80, x0 + 80, CH0 - 1, z0 + 80], used: [startP.box] };
  startP.shape = globalReg; // each piece carries the free space it was placed in (Java's ShapedPoolStructurePiece)
  const queue = [startP];
  while (queue.length) {
    const P = queue.shift(), pBox = P.box; let internal = null;
    for (const J of shuffled(R, tplJigsaws(P.t, P.rot))) {
      if (!J.pool || J.pool === 'empty') continue;
      const jx = P.ox + J.x, jy = P.oy + J.y, jz = P.oz + J.z, fv = FRONT_V[J.front], tx = jx + fv[0], ty = jy + fv[1], tz = jz + fv[2];
      const inside = tx >= pBox[0] && tx <= pBox[3] && ty >= pBox[1] && ty <= pBox[4] && tz >= pBox[2] && tz <= pBox[5];
      const reg = inside ? (internal || (internal = { box: pBox, used: [] })) : P.shape, region = reg.box, used = reg.used;
      const fb = poolFallback(J.pool), cands = [...(P.depth < maxDepth ? weightedShuffle(R, poolEls(J.pool)) : []), ...(fb ? weightedShuffle(R, poolEls(fb).filter(e => e[0])) : [])];
      let placed = false;
      for (const path of cands) {
        if (!path) break; // an empty element: nothing goes here
        if (path.startsWith('feature:')) { // a feature sits on the ground at the jigsaw's target, one block big
          const gy = G.column(tx, tz)[0]; if (gy < SEA) continue;
          const box = [tx, gy + 1, tz, tx, gy + 1, tz]; if (!boxIn(box, region) || used.some(u => boxHit(u, box))) continue;
          used.push(box); pieces.push({ feature: path.slice(8), x: tx, y: gy + 1, z: tz, box, depth: P.depth + 1, vtype: P.vtype }); placed = true; break;
        }
        const T = STRUCTS.t[path]; if (!T) continue;
        const rigid = RIGID_POOL(path.slice(0, path.lastIndexOf('/')));
        for (const rot of shuffled(R, [0, 1, 2, 3])) {
          for (const K of shuffled(R, tplJigsaws(T, rot))) {
            if (!jigFits(J, K)) continue;
            const ox = tx - K.x, oz = tz - K.z;
            const oy = P.rigid && rigid ? ty - K.y : H(jx, jz) + 1 - K.y; // rigid on rigid: exact; otherwise from the ground height at the jigsaw (Java's heightOnGround)
            const box = tplBox(T, rot, ox, oy, oz); if (!rigid) box[4] = box[1] + 40; // a terrain-matching piece claims the air above it: houses and decor are fitted inside it
            if (!boxIn(box, region) || used.some(u => boxHit(u, box))) continue;
            used.push(box);
            const C = { path, t: T, rot, ox, oy, oz, rigid, box, depth: P.depth + 1, shape: reg }; pieces.push(C);
            if (C.depth <= maxDepth) queue.push(C);
            placed = true; break;
          }
          if (placed) break;
        }
        if (placed) break;
      }
    }
  }
  res = pieces.map(p => { const q = { ...p, ignoreAir }; delete q.shape; return q; }); JIG_CACHE.set(key, res); return res;
}
// stamp one piece into the chunk being generated; terrain-matching pieces follow the ground column by column
function stampPiece(st, G, p, tiles, proc, R, x0, z0) {
  if (p.feature) return stampFeature(st, p, R, x0, z0);
  const t = p.t, bl = t.b, n = bl.length, H = (x, z) => Math.max(G.column(x, z)[0], SEA), XZ = p.pivot ? (x, z) => tplXZp(x, z, p.rot, p.pivot[0], p.pivot[1]) : (x, z) => tplXZ(x, z, p.rot);
  if (p.box[3] < x0 || p.box[0] > x0 + 15 || p.box[5] < z0 || p.box[2] > z0 + 15) return;
  const tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
  if (p.beard && p.rigid && t.s[0] * t.s[2] > 4) { // terrain adaptation (Java's beardifier): ground filled up to the piece, terrain inside it dug out
    const top = p.oy + Math.min(t.s[1] - 1, 12);
    const M = 7; // an even slope around the piece instead of a sheer column: up to the piece below it, down to it above
    for (let wx = Math.max(x0, p.box[0] - M); wx <= Math.min(x0 + 15, p.box[3] + M); wx++) for (let wz = Math.max(z0, p.box[2] - M); wz <= Math.min(z0 + 15, p.box[5] + M); wz++) {
      const d = Math.max(p.box[0] - wx, wx - p.box[3], p.box[2] - wz, wz - p.box[5], 0), ft = p.oy - 1 - d;
      const bio = BB[G.column(wx, wz)[2]], sandy = bio === BIO.DESERT || bio === BIO.BADLANDS || bio === BIO.BEACH, topB = sandy ? BID.sand : 2, fillB = sandy ? BID.sand : 3; // (by name: 12 once was sand in the old numbering and is iron ore now)
      for (let y = ft; y > 1 && y >= p.oy - 20; y--) { const b = st.get(wx, y, wz); if (b > 0 && !REPL[b] && !FLUID[b]) break; st(wx, y, wz, d && y === ft ? topB : fillB, 0); }
      const cut = d ? p.oy + d : p.oy; let lowest = -1;
      for (let y = cut; y <= top; y++) { const b = st.get(wx, y, wz); if (b > 0 && NATURAL[b]) { st(wx, y, wz, 0, 0); if (lowest < 0) lowest = y; } }
      if (d && lowest > 0) { const b = st.get(wx, lowest - 1, wz); if (b === 3) st(wx, lowest - 1, wz, topB, 0); } // the cut slope gets its grass back
    }
  }
  let later = null;
  for (let k = 0; k < n; k += 4) {
    const [dx, dz] = XZ(bl[k], bl[k + 2]), wx = p.ox + dx, wz = p.oz + dz;
    if (wx < x0 || wx > x0 + 15 || wz < z0 || wz > z0 + 15) continue;
    let s = t.p[bl[k + 3]]; const nd = t.n[k >> 2];
    if (nd && nd.data) { (later || (later = [])).push([nd.data, wx, p.rigid ? p.oy + bl[k + 1] : H(wx, wz) + bl[k + 1], wz]); continue; } // after the blocks: chests sit under their markers
    if (nd && nd.j) s = nd.fin;
    if (proc) s = proc(s, wx, bl[k + 1], wz, R, p); if (!s) continue;
    let name = s.split('[')[0];
    if (name === 'dirt_path' && !p.rigid && G.column(wx, wz)[0] < SEA) { s = (p.planks || 'oak') + '_planks'; name = s; } // streets cross water on planks
    if (p.ignoreAir && (name === 'air' || name === 'cave_air')) continue;
    const wy = p.rigid ? p.oy + bl[k + 1] : H(wx, wz) + bl[k + 1];
    if (wy < 1 || wy >= CH0) continue;
    const v = vanillaState(s, p.rot); if (!v) continue;
    st(wx, wy, wz, v[0], v[1]);
    if (nd && nd.loot && st.get(wx, wy, wz) >= 0) tiles.push({ t: 'chest', i: tl(wx, wy, wz), loot: rollVanillaLoot(R, nd.loot) });
    if (nd && nd.items && v[0] === BID.brewing_stand && st.get(wx, wy, wz) >= 0) tiles.push({ t: 'brew', i: tl(wx, wy, wz), items: nd.items });
    if (v[0] === BID.red_bed && (v[1] & 4) === 0) { /* beds: the foot claims a villager */ }
  }
  if (later) for (const [d, x, y, z] of later) dataMarker(d, x, y, z, p, tiles, R, st);
  for (const [ex, ey, ez, id] of t.e) {
    const [dx, dz] = XZ(Math.floor(ex), Math.floor(ez)), wx = p.ox + dx, wz = p.oz + dz;
    if (wx < x0 || wx > x0 + 15 || wz < z0 || wz > z0 + 15) continue;
    const wy = p.rigid ? p.oy + Math.floor(ey) : H(wx, wz) + Math.floor(ey);
    const mob = id === 'villager' ? 'villager' : id;
    const tt = { t: 'mob', i: tl(wx, wy, wz), mob };
    if (mob === 'villager') { const nm = p.path.split('/').pop(); tt.vtype = p.vtype || 'plains'; tt.prof = nm === 'nitwit' ? 'nitwit' : 'none'; if (nm === 'baby') tt.baby = true; if (p.path.includes('/zombie/')) tt.mob = 'zombie_villager'; }
    if (mob === 'cat' || mob.startsWith('cat')) tt.mob = 'cat';
    tiles.push(tt);
  }
}
function stampFeature(st, p, R, x0, z0) {
  const { x, y, z } = p; if (x + 4 < x0 || x - 4 > x0 + 15 || z + 4 < z0 || z - 4 > z0 + 15) return;
  const r = rng(hash32(x, y, z, 77)), put = (wx, wy, wz, name, force) => { const b = st.get(wx, wy, wz); if (b < 0 || !(force || b === 0 || REPL[b])) return; const v = vanillaState(name, 0); if (v) st(wx, wy, wz, v[0], v[1]); };
  const ground = (wx, wz) => { for (let yy = y + 3; yy > y - 4; yy--) { const b = st.get(wx, yy, wz); if (b > 0 && !REPL[b] && !FLUID[b]) return yy + 1; } return -1; }; // only meaningful inside this chunk
  const f = p.feature;
  if (f.startsWith('tree:')) { const b = st.get(x, y - 1, z); if (b === BID.grass_block || b === 3 || b < 0) growTree((wx, wy, wz, id, m, force) => { const c = st.get(wx, wy, wz); if (c >= 0 && (force || c === 0 || REPL[c])) st(wx, wy, wz, id, m); }, x, y, z, +f.slice(5), r(), p.vtype === 'snow'); return; }
  const block = { hay: 'hay_block', melon: 'melon', snow: 'snow_block', ice: 'packed_ice' }[f];
  if (block) { // piles (Java's BlockPileFeature): one or two layers around the spot, each block on a full solid one below;
    // hay bales lie in random directions, melon piles have the odd pumpkin, ice piles are mostly packed ice
    // every choice is made first from the spot's own random numbers, so a pile across a chunk border is the same pile
    const a = 2 + r.int(2), c = 2 + r.int(2), picks = [];
    for (let dz = -c; dz <= c; dz++) for (let dy = 0; dy <= 1; dy++) for (let dx = -a; dx <= a; dx++) {
      const on = dx * dx + dz * dz <= r() * 10 - r() * 6 || r() < 0.031, k = r(), path = r() < 0.5; if (on) picks.push([dx, dy, dz, k, path]); }
    for (const [dx, dy, dz, k, path] of picks) {
      const wx = x + dx, wy = y + dy, wz = z + dz, below = st.get(wx, wy - 1, wz); if (below < 0 || (below === BID.dirt_path ? path : !OPQ[below])) continue;
      const cur = st.get(wx, wy, wz); if (cur < 0 || !(cur === 0 || REPL[cur])) continue;
      if (f === 'hay') st(wx, wy, wz, BID.hay_block, Math.floor(k * 3)); // axis y, x or z
      else put(wx, wy, wz, f === 'ice' ? (k < 1 / 6 ? 'blue_ice' : 'packed_ice') : f === 'melon' && k < 0.05 ? 'pumpkin' : block);
    }
    return;
  }
  const plants = { flower: ['dandelion', 'poppy', 'oxeye_daisy', 'azure_bluet', 'cornflower'], grass: ['grass', 'fern', 'grass'], pumpkin: ['pumpkin'], berry: ['sweet_berry_bush[age=3]'], cactus: ['cactus'] }[f]; if (!plants) return;
  for (let k = 0; k < (f === 'cactus' ? 6 : 24); k++) { // random patches around the spot
    const wx = x + r.int(7) - 3, wz = z + r.int(7) - 3, gy = ground(wx, wz); if (gy < 0) continue;
    const below = st.get(wx, gy - 1, wz);
    if (f === 'cactus') { if (below !== BID.red_sand && below !== BID.sand) continue; const hh = 1 + r.int(3); // a cactus only stands where nothing solid is beside it (else it pops off at the first block update)
      for (let i = 0; i < hh; i++) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const n = st.get(wx + dx, gy + i, wz + dz); return n !== 0 && n !== -1 && SOLID[n]; })) break; put(wx, gy + i, wz, 'cactus'); } }
    else { if (below !== BID.grass_block && below !== 3) continue; put(wx, gy, wz, plants[r.int(plants.length)]); }
  }
}
// a jar loot table rolled here: pools, weighted entries, counts, enchanting -> [slot, item key, count, extra]
function rollVanillaLoot(R, name) {
  const tbl = STRUCTS.loot && STRUCTS.loot[name]; if (!tbl) { const k = LOOT_FALLBACK(name); return k ? rollLoot(R, k, 4 + R.int(5)) : []; }
  const out = [], free = shuffled(R, [...Array(27).keys()]); out.table = name;
  const num = v => typeof v === 'number' ? v : v && v.min != null ? v.min + R() * (v.max - v.min) : 1;
  // a whole number the way Java's providers give one: uniform from min to max inclusive (Mth.nextInt), binomial n tries at p
  const numI = v => { if (typeof v === 'number') return Math.floor(v); if (!v) return 1; const t = String(v.type || '');
    if (t.endsWith('binomial')) { let k = 0; const n = numI(v.n), q = num(v.p); for (let i = 0; i < n; i++) if (R() < q) k++; return k; }
    if (v.min != null) { const lo = Math.floor(num(v.min)), hi = Math.floor(num(v.max)); return lo + R.int(Math.max(0, hi - lo) + 1); }
    return v.value != null ? numI(v.value) : 1; };
  for (const pool of tbl.pools || []) {
    const rolls = LEGACY.loot ? Math.floor(num(pool.rolls) + 0.0001) : numI(pool.rolls); // (bonus rolls go with luck: none here)
    const ents = (pool.entries || []).filter(e => e.type === 'minecraft:item' || e.type === 'minecraft:empty' || e.type === 'item' || e.type === 'empty'), tot = ents.reduce((a, e) => a + (e.weight || 1), 0);
    for (let r = 0; r < rolls; r++) {
      let w = R() * tot, e = null; for (const x of ents) { w -= x.weight || 1; if (w < 0) { e = x; break; } }
      if (!e || !e.name) continue;
      let n = 1; const extra = {};
      for (const f of e.functions || []) {
        const fn = (f.function || '').replace('minecraft:', '');
        if (fn === 'set_count') n = Math.max(0, LEGACY.loot ? Math.floor(num(f.count) + 0.0001) : numI(f.count));
        else if (fn === 'set_damage') extra.dmg = num(f.damage);
        else if (fn === 'enchant_randomly' || fn === 'enchant_with_levels') extra.ench = fn === 'enchant_with_levels' ? Math.floor(num(f.levels)) : 1;
        else if (fn === 'exploration_map') extra.map = f.destination || 'buried_treasure';
        else if (fn === 'set_stew_effect') extra.stew = 1;
      }
      if (!n || !free.length) continue;
      out.push([free.pop(), e.name.replace('minecraft:', ''), n, extra]);
    }
  }
  return out;
}
const LOOT_FALLBACK = name => /village/.test(name) ? (/smith|armorer|toolsmith|weaponsmith/.test(name) ? 'smith' : 'house') : /bastion_treasure/.test(name) ? 'bastion_treasure' : /bastion/.test(name) ? 'bastion' : /pillager_outpost/.test(name) ? 'outpost' : /igloo/.test(name) ? 'igloo' : /shipwreck_supply/.test(name) ? 'ship_supply' : /shipwreck_map/.test(name) ? 'ship_map' : /shipwreck_treasure/.test(name) ? 'ship_treasure' : /underwater_ruin_big/.test(name) ? 'ruin_big' : /underwater_ruin/.test(name) ? 'ruin_small' : /ruined_portal/.test(name) ? 'ruined_portal' : /end_city/.test(name) ? 'end_city' : null;
// processors: what Java's processor lists do to the real pieces (mossy stone, crop mixes, zombie village decay, bastion cracks)
function villageProc(type, zombie) {
  return (s, x, y, z, R, p) => {
    const name = s.split('[')[0], path = p.path, h = hash32(x, y, z, 977) % 1000;
    if (name === 'wheat' && /farm/.test(path)) return h < 300 ? (h < 100 ? 'carrots' : h < 200 ? 'potatoes' : 'beetroots') + '[age=' + (h % 4) + ']' : 'wheat[age=' + (h % 8) + ']';
    if (zombie) {
      if (name === 'cobblestone' && h < 300) return 'mossy_cobblestone';
      if ((name === 'glass_pane' || name.endsWith('stained_glass_pane')) && h < 500) return 'air';
      if ((name === 'torch' || name === 'wall_torch' || name === 'lantern') && h < 800) return 'air';
      if (name.endsWith('_door') && h < 300) return 'air';
    } else if (name === 'cobblestone' && h < 100 && !/streets/.test(path)) return 'mossy_cobblestone';
    return s;
  };
}
function bastionProc(s, x, y, z) {
  const name = s.split('[')[0], h = hash32(x, y, z, 983) % 1000;
  if (name === 'polished_blackstone_bricks' && h < 300) return 'cracked_polished_blackstone_bricks';
  if (name === 'gold_block' && h < 300) return 'air';
  if (name === 'blackstone' && h < 10) return 'gilded_blackstone';
  return s;
}

// one whole template as a piece (igloos, shipwrecks, ruins, portals, fossils); rot about pivot when given
function stampSingle(st, path, ox, oy, oz, rot, tiles, R, opts = {}) {
  const t = STRUCTS && STRUCTS.t[path]; if (!t) return false;
  const p = { path, t, rot, ox, oy, oz, rigid: true, ignoreAir: !!opts.ignoreAir, pivot: opts.pivot || null, markerLoot: opts.loot || null };
  const [px, pz] = p.pivot || [0, 0], c = [[0, 0], [t.s[0] - 1, 0], [0, t.s[2] - 1], [t.s[0] - 1, t.s[2] - 1]].map(([x, z]) => p.pivot ? tplXZp(x, z, rot, px, pz) : tplXZ(x, z, rot));
  p.box = [ox + Math.min(...c.map(v => v[0])), oy, oz + Math.min(...c.map(v => v[1])), ox + Math.max(...c.map(v => v[0])), oy + t.s[1] - 1, oz + Math.max(...c.map(v => v[1]))];
  stampPiece(st, null, p, tiles, opts.proc || null, R, st.x0, st.z0);
  return true;
}
// EndCityGenerator: towers, bridges, fat towers and (once) the ship, each part kept only if it doesn't run into another chain
const ROT_V = (x, y, z, r) => r === 0 ? [x, y, z] : r === 1 ? [-z, y, x] : r === 2 ? [-x, y, -z] : [z, y, -x];
const EC_SMALL_BRIDGES = [[0, [1, -1, 0]], [1, [6, -1, 1]], [3, [0, -1, 5]], [2, [5, -1, 6]]], EC_FAT_BRIDGES = [[0, [4, -1, 0]], [1, [12, -1, 4]], [3, [0, -1, 8]], [2, [8, -1, 12]]];
function assembleEndCity(seed, x, y, z, rot) {
  const key = 'ec:' + seed + ':' + x + ',' + z; let res = JIG_CACHE.get(key); if (res) return res;
  const R = rng(hash32(seed, x, z, 641)), pieces = [], gen = { ship: false };
  const make = (path, ox, oy, oz, r, air) => { const t = STRUCTS.t['end_city/' + path]; return t ? { path: 'end_city/' + path, t, rot: r, ox, oy, oz, rigid: true, ignoreAir: !air, box: tplBox(t, r, ox, oy, oz), chain: 0 } : null; };
  const child = (list, par, off, path, r, air) => { const [dx, dy, dz] = ROT_V(off[0], off[1], off[2], par.rot), c = make(path, par.ox + dx, par.oy + dy, par.oz + dz, r === undefined ? par.rot : r, air); if (c) list.push(c); return c || par; };
  const hit = (a, b) => a[0] <= b[3] && a[3] >= b[0] && a[1] <= b[4] && a[4] >= b[1] && a[2] <= b[5] && a[5] >= b[2];
  const part = (fn, depth, par, off, target) => { // createPart: nested parts are checked against (and join) their caller's list
    if (depth > 8) return false; const list = [];
    if (!fn(depth, par, off, list)) return false;
    const chain = R.int(1 << 30);
    for (const p of list) { p.chain = chain; const o = target.find(q => hit(q.box, p.box)); if (o && o.chain !== par.chain) return false; }
    target.push(...list); return true;
  };
  const TOWER = (depth, par, off, L) => {
    let p = child(L, par, [3 + R.int(2), -3, 3 + R.int(2)], 'tower_base', undefined, true); p = child(L, p, [0, 7, 0], 'tower_piece', undefined, true);
    let holder = R.int(3) === 0 ? p : null; const n = 1 + R.int(3);
    for (let k = 0; k < n; k++) { p = child(L, p, [0, 4, 0], 'tower_piece', undefined, true); if (k < n - 1 && R() < 0.5) holder = p; }
    if (holder) { for (const [r, o] of EC_SMALL_BRIDGES) if (R() < 0.5) { const b = child(L, holder, o, 'bridge_end', (par.rot + r) & 3, true); part(BRIDGE, depth + 1, b, null, L); } child(L, p, [-1, 4, -1], 'tower_top', undefined, true); }
    else { if (depth !== 7) return part(FAT, depth + 1, p, null, L); child(L, p, [-1, 4, -1], 'tower_top', undefined, true); }
    return true;
  };
  const BRIDGE = (depth, par, off, L) => {
    const n = R.int(4) + 1; let p = child(L, par, [0, 0, -4], 'bridge_piece', undefined, true), j = 0;
    for (let k = 0; k < n; k++) { if (R() < 0.5) { p = child(L, p, [0, j, -4], 'bridge_piece', undefined, true); j = 0; } else { p = R() < 0.5 ? child(L, p, [0, j, -4], 'bridge_steep_stairs', undefined, true) : child(L, p, [0, j, -8], 'bridge_gentle_stairs', undefined, true); j = 4; } }
    if (!gen.ship && R.int(10 - depth) === 0) { child(L, p, [-8 + R.int(8), j, -70 + R.int(10)], 'ship', undefined, true); gen.ship = true; }
    else if (!part(BUILDING, depth + 1, p, [-3, j + 1, -11], L)) return false;
    child(L, p, [4, j, 0], 'bridge_end', (p.rot + 2) & 3, true);
    return true;
  };
  const BUILDING = (depth, par, off, L) => {
    if (depth > 8) return false;
    let p = child(L, par, off, 'base_floor', undefined, true); const i = R.int(3);
    if (i === 0) child(L, p, [-1, 4, -1], 'base_roof', undefined, true);
    else if (i === 1) { p = child(L, p, [-1, 0, -1], 'second_floor_2', undefined, false); p = child(L, p, [-1, 8, -1], 'second_roof', undefined, false); part(TOWER, depth + 1, p, null, L); }
    else { p = child(L, p, [-1, 0, -1], 'second_floor_2', undefined, false); p = child(L, p, [-1, 4, -1], 'third_floor_2', undefined, false); p = child(L, p, [-1, 8, -1], 'third_roof', undefined, true); part(TOWER, depth + 1, p, null, L); }
    return true;
  };
  const FAT = (depth, par, off, L) => {
    let p = child(L, par, [-3, 4, -3], 'fat_tower_base', undefined, true); p = child(L, p, [0, 4, 0], 'fat_tower_middle', undefined, true);
    for (let i = 0; i < 2 && R.int(3) !== 0; i++) { p = child(L, p, [0, 8, 0], 'fat_tower_middle', undefined, true); for (const [r, o] of EC_FAT_BRIDGES) if (R() < 0.5) { const b = child(L, p, o, 'bridge_end', (par.rot + r) & 3, true); part(BRIDGE, depth + 1, b, null, L); } }
    child(L, p, [-2, 8, -2], 'fat_tower_top', undefined, true);
    return true;
  };
  let p = make('base_floor', x, y, z, rot, true); if (!p) { JIG_CACHE.set(key, []); return []; }
  pieces.push(p);
  for (const [o, path, air] of [[[-1, 0, -1], 'second_floor_1', false], [[-1, 4, -1], 'third_floor_1', false], [[-1, 8, -1], 'third_roof', true]]) { const l = []; p = child(l, p, o, path, undefined, air); pieces.push(...l); }
  part(TOWER, 1, p, null, pieces);
  JIG_CACHE.set(key, pieces); return pieces;
}
// data markers in structure files: the chest sits under the marker; drowned / elder guardians spawn there
function dataMarker(d, x, y, z, p, tiles, R, st) {
  const tl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
  const LT = { chest: p.markerLoot || null, supply_chest: 'chests/shipwreck_supply', map_chest: 'chests/shipwreck_map', treasure_chest: 'chests/shipwreck_treasure' };
  if (d in LT && LT[d]) { const cy = y - 1; if (st.get(x, cy, z) === BID.chest || st.get(x, cy, z) === BID.trapped_chest) tiles.push({ t: 'chest', i: tl(x, cy, z), loot: rollVanillaLoot(R, LT[d]) }); st(x, y, z, 0, 0); return; }
  if (d === 'drowned') { st(x, y, z, 0, 0); tiles.push({ t: 'mob', i: tl(x, y, z), mob: 'drowned' }); return; }
  if (d === 'Chest') { const cy = y - 1; st(x, y, z, 0, 0); if (st.get(x, cy, z) === BID.chest) tiles.push({ t: 'chest', i: tl(x, cy, z), loot: rollVanillaLoot(R, 'chests/end_city_treasure') }); return; }
  if (d === 'Sentry') { st(x, y, z, 0, 0); tiles.push({ t: 'mob', i: tl(x, y, z), mob: 'shulker' }); return; }
  if (d === 'Elytra') { st(x, y, z, 0, 0); tiles.push({ t: 'mob', i: tl(x, y, z), frame: 1, f: [3, 4, 2, 5][p.rot] /* rotation.rotate(SOUTH) */, item: 'elytra' }); return; }
  st(x, y, z, 0, 0);
}

// ---------- Java's structure pieces (StructurePiece and its kin), for the structures Java builds in code rather than from
// files: strongholds (StrongholdPieces), nether fortresses (NetherFortressPieces), mineshafts (MineshaftPieces) and jungle
// temples (JungleTemplePiece). Each structure is grown once (the same pieces, weights, limits and joins as Java) and kept;
// every chunk then builds the parts of the pieces inside it, as Java's postProcess does with the chunk's box. ----------
// Box: [minX, minY, minZ, maxX, maxY, maxZ]. Inside a piece, local +z is "north" and +x "east" in block facings; the
// piece's orientation turns and mirrors both, as setOrientation does.
const JDIRS = ['north', 'east', 'south', 'west'];
const jBoxHit = (a, b) => a[3] >= b[0] && a[0] <= b[3] && a[5] >= b[2] && a[2] <= b[5] && a[4] >= b[1] && a[1] <= b[4];
const jHit = (pieces, b) => { for (const p of pieces) if (jBoxHit(p.box, b)) return p; return null; };
function jOrientBox(x, y, z, ox, oy, oz, sx, sy, sz, d) {
  switch (d) {
    case 'south': return [x + ox, y + oy, z + oz, x + sx - 1 + ox, y + sy - 1 + oy, z + sz - 1 + oz];
    case 'west': return [x - sz + 1 + oz, y + oy, z + ox, x + oz, y + sy - 1 + oy, z + sx - 1 + ox];
    case 'east': return [x + oz, y + oy, z + ox, x + sz - 1 + oz, y + sy - 1 + oy, z + sx - 1 + ox];
    default: return [x + ox, y + oy, z - sz + 1 + oz, x + sx - 1 + ox, y + sy - 1 + oy, z + oz];
  }
}
const jMakeBox = (x, y, z, d, w, h, dp) => d === 'north' || d === 'south' ? [x, y, z, x + w - 1, y + h - 1, z + dp - 1] : [x, y, z, x + dp - 1, y + h - 1, z + w - 1];
const jSpanX = b => b[3] - b[0] + 1, jSpanY = b => b[4] - b[1] + 1, jSpanZ = b => b[5] - b[2] + 1;
const jRandDir = R => JDIRS[R.int(4)];
const jMove = (pieces, dy) => { for (const p of pieces) { p.box[1] += dy; p.box[4] += dy; } };
const jBounds = pieces => pieces.reduce((a, p) => [Math.min(a[0], p.box[0]), Math.min(a[1], p.box[1]), Math.min(a[2], p.box[2]), Math.max(a[3], p.box[3]), Math.max(a[4], p.box[4]), Math.max(a[5], p.box[5])], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
// StructurePiece.getWorldX / Y / Z
function jWX(p, x, z) { const b = p.box; switch (p.ori) { case 'north': case 'south': return b[0] + x; case 'west': return b[3] - z; case 'east': return b[0] + z; default: return x; } }
function jWY(p, y) { return p.ori ? y + p.box[1] : y; }
function jWZ(p, x, z) { const b = p.box; switch (p.ori) { case 'north': return b[5] - z; case 'south': return b[2] + z; case 'west': case 'east': return b[2] + x; default: return z; } }
// mirror, then rotation (south: mirrored north-south; west: mirrored and turned; east: turned)
const JTURN = { north: { north: 'north', east: 'east', south: 'south', west: 'west' }, south: { north: 'south', south: 'north', east: 'east', west: 'west' },
  west: { north: 'west', south: 'east', east: 'south', west: 'north' }, east: { north: 'east', east: 'south', south: 'west', west: 'north' } };
const JSTATE = new Map();
function jState(s, ori) { // 'name[k=v,...]' in the piece's frame -> [id, meta] in the world (or null)
  const key = s + '|' + (ori || ''); let r = JSTATE.get(key); if (r !== undefined) return r;
  const i = s.indexOf('['), name = i < 0 ? s : s.slice(0, i), props = {};
  if (i >= 0) for (const kv of s.slice(i + 1, -1).split(',')) { const [k, v] = kv.split('='); props[k] = v; }
  const T = JTURN[ori || 'north'], o = {};
  for (const k in props) { const v = props[k]; if (k in T) o[T[k]] = v; else if (k === 'facing' && v in T) o.facing = T[v]; else if (k === 'axis' && (ori === 'east' || ori === 'west') && v !== 'y') o.axis = v === 'x' ? 'z' : 'x';
    else if (k === 'shape' && (ori === 'east' || ori === 'west')) o.shape = v === 'north_south' ? 'east_west' : v === 'east_west' ? 'north_south' : v; else if (k === 'hinge' && (ori === 'south' || ori === 'west')) o.hinge = v === 'left' ? 'right' : 'left'; else o[k] = v; }
  if (name === 'air' || name === 'cave_air') r = [0, 0];
  else if (name === 'end_portal_frame') r = [BID.end_portal_frame, FACE4[o.facing || 'north'] | (o.eye === 'true' ? 4 : 0)];
  else if (name === 'tripwire_hook') r = [BID.tripwire_hook_block, FACE4[o.facing || 'north'] | (o.attached === 'true' ? 4 : 0)];
  else { const ks = Object.keys(o); r = vanillaState(ks.length ? name + '[' + ks.map(k => k + '=' + o[k]).join(',') + ']' : name, 0); }
  JSTATE.set(key, r || null); return r || null;
}
// a chunk being built: the stamp, its box, tiles, a random source, the ground height (OCEAN_FLOOR_WG)
function jCtx(st, tiles, R, cx, cz, H) {
  const x0 = cx * 16, z0 = cz * 16;
  return { st, tiles, R, cb: [x0, -1e9, z0, x0 + 15, 1e9, z0 + 15], cx, cz,
    surf(x, z) { const k = x * 4096 + z; let h = H.get(k); if (h != null) return h; h = 0; for (let y = CH0 - 1; y > 0; y--) { const b = st.get(x, y, z); if (b > 0 && !FLUID[b] && !REPL[b] && !(BLOCKS[b] && BLOCKS[b].leaves)) { h = y + 1; break; } } H.set(k, h); return h; } };
}
const jIn = (c, x, y, z) => x >= c.cb[0] && x <= c.cb[3] && z >= c.cb[2] && z <= c.cb[5] && y > 0 && y < CH0;
const jTl = (x, y, z) => (y << 8) | ((z & 15) << 4) | (x & 15);
function jGet(c, p, x, y, z) { const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); return jIn(c, wx, wy, wz) ? c.st.get(wx, wy, wz) : 0; }
const jAir = b => b === 0;
const jLiquid = b => b > 0 && !!FLUID[b];
const jSolid = b => b > 0 && !!SOLID[b] && !FLUID[b];
function jPlace(c, p, s, x, y, z) {
  const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); if (!jIn(c, wx, wy, wz)) return;
  const v = typeof s === 'string' ? jState(s, p.ori) : s; if (!v) return; c.st(wx, wy, wz, v[0], v[1]); c.touched = true;
  if (v[0] === 0) (J_KEEP || (J_KEEP = new Set())).add((wy << 8) | ((wz & 15) << 4) | (wx & 15)); // (the pieces' air stays air: no aquifer fills it later)
}
function jBox(c, p, x0, y0, z0, x1, y1, z1, edge, inner, skipAir) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (skipAir && jAir(jGet(c, p, x, y, z))) continue;
    jPlace(c, p, y === y0 || y === y1 || x === x0 || x === x1 || z === z0 || z === z1 ? edge : inner, x, y, z);
  }
}
function jBoxSel(c, p, x0, y0, z0, x1, y1, z1, skipAir, sel) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (skipAir && jAir(jGet(c, p, x, y, z))) continue;
    jPlace(c, p, sel(c.R, y === y0 || y === y1 || x === x0 || x === x1 || z === z0 || z === z1), x, y, z);
  }
}
function jMaybeBox(c, p, ch, x0, y0, z0, x1, y1, z1, edge, inner, skipAir, interior) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++)
    if (c.R() <= ch && (!skipAir || !jAir(jGet(c, p, x, y, z))) && (!interior || jInterior(c, p, x, y, z)))
      jPlace(c, p, y === y0 || y === y1 || x === x0 || x === x1 || z === z0 || z === z1 ? edge : inner, x, y, z);
}
function jMaybe(c, p, ch, x, y, z, s) { if (c.R() < ch) jPlace(c, p, s, x, y, z); }
function jAirBox(c, p, x0, y0, z0, x1, y1, z1) { jBox(c, p, x0, y0, z0, x1, y1, z1, 'air', 'air', false); }
function jInterior(c, p, x, y, z) { const wx = jWX(p, x, z), wy = jWY(p, y + 1), wz = jWZ(p, x, z); return jIn(c, wx, wy, wz) && wy < c.surf(wx, wz); }
function jColumnDown(c, p, s, x, y, z) {
  const wx = jWX(p, x, z), wz = jWZ(p, x, z); let wy = jWY(p, y); if (!jIn(c, wx, wy, wz)) return; const v = jState(s, p.ori); if (!v) return;
  for (let b = c.st.get(wx, wy, wz); (b === 0 || jLiquid(b)) && wy > 1; b = c.st.get(wx, --wy, wz)) c.st(wx, wy, wz, v[0], v[1]);
}
function jUpperHalfSphere(c, p, x0, y0, z0, x1, y1, z1, s, skipAir) {
  const f = x1 - x0 + 1, f1 = y1 - y0 + 1, f2 = z1 - z0 + 1, f3 = x0 + f / 2, f4 = z0 + f2 / 2;
  for (let y = y0; y <= y1; y++) { const f5 = (y - y0) / f1;
    for (let x = x0; x <= x1; x++) { const f6 = (x - f3) / (f * 0.5);
      for (let z = z0; z <= z1; z++) { const f7 = (z - f4) / (f2 * 0.5); if (!skipAir || !jAir(jGet(c, p, x, y, z))) { if (f6 * f6 + f5 * f5 + f7 * f7 <= 1.05) jPlace(c, p, s, x, y, z); } } } }
}
function jEdgesLiquid(c, p) { // StructurePiece.edgesLiquid, over the part of the piece in this chunk
  const b = p.box, cb = c.cb, i = Math.max(b[0] - 1, cb[0]), j = Math.max(b[1] - 1, 1), k = Math.max(b[2] - 1, cb[2]), l = Math.min(b[3] + 1, cb[3]), i1 = Math.min(b[4] + 1, CH0 - 1), j1 = Math.min(b[5] + 1, cb[5]);
  const L = (x, y, z) => jLiquid(c.st.get(x, y, z));
  for (let x = i; x <= l; x++) for (let z = k; z <= j1; z++) if (L(x, j, z) || L(x, i1, z)) return true;
  for (let x = i; x <= l; x++) for (let y = j; y <= i1; y++) if (L(x, y, k) || L(x, y, j1)) return true;
  for (let z = k; z <= j1; z++) for (let y = j; y <= i1; y++) if (L(i, y, z) || L(l, y, z)) return true;
  return false;
}
// a chest facing away from the one solid block beside it (StructurePiece.reorient); its loot rolled now
function jChest(c, p, x, y, z, loot, n) {
  const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); if (!jIn(c, wx, wy, wz) || c.st.get(wx, wy, wz) === BID.chest) return false;
  let dir = null; for (const [d, dx, dz] of [['north', 0, -1], ['east', 1, 0], ['south', 0, 1], ['west', -1, 0]]) { const b = c.st.get(wx + dx, wy, wz + dz); if (b === BID.chest) { dir = null; break; } if (jSolid(b)) { if (dir) { dir = null; break; } dir = d; } }
  const face = dir ? { north: 'south', south: 'north', east: 'west', west: 'east' }[dir] : 'north', v = vanillaState('chest[facing=' + face + ']', 0) || [BID.chest, 0];
  c.st(wx, wy, wz, v[0], v[1]); c.tiles.push({ t: 'chest', i: jTl(wx, wy, wz), loot: rollLoot(c.R, loot, n || 6) }); return true;
}
function jSpawner(c, p, x, y, z, mob) { const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); if (!jIn(c, wx, wy, wz)) return false; c.st(wx, wy, wz, BID.spawner, 0); c.tiles.push({ t: 'spawner', i: jTl(wx, wy, wz), mob }); return true; }
const jInside = (c, p, x, y, z) => jIn(c, jWX(p, x, z), jWY(p, y), jWZ(p, x, z));
// stamp one structure's pieces into a chunk
let J_FIX = false, J_KEEP = null;
// the generator as it was before a fix (sugar cane, Nether springs, loot numbers): to tell what a saved chunk still holds
// from its first generation, so old worlds get the fix without losing what the player made
let LEGACY = {}; // (a chunk with fences, bars or tripwire from these pieces: its connections are worked out after)
function jStamp(st, tiles, seed, cx, cz, pieces, post) {
  const x0 = cx * 16, z0 = cz * 16, H = st.jH || (st.jH = new Map()); let touched = false; // (the ground heights: one cache for the chunk)
  pieces.forEach((p, k) => { if (p.box[3] < x0 || p.box[0] > x0 + 15 || p.box[5] < z0 || p.box[2] > z0 + 15) return;
    const c = jCtx(st, tiles, rng(hash32(seed + k, cx, cz, 4271)), cx, cz, H); post(c, p); if (c.touched) touched = J_FIX = true; });
  return touched;
}

// ===================== strongholds (StrongholdPieces) =====================
const SH_W = [['Straight', 40, 0], ['PrisonHall', 5, 5], ['LeftTurn', 20, 0], ['RightTurn', 20, 0], ['RoomCrossing', 10, 6], ['StraightStairsDown', 5, 5], ['StairsDown', 5, 5], ['FiveCrossing', 5, 4], ['ChestCorridor', 5, 4], ['Library', 10, 2], ['PortalRoom', 20, 1]];
const shOk = b => b && b[1] > 10;
const shDoor = R => { const i = R.int(5); return i <= 1 ? 'open' : i === 2 ? 'wood' : i === 3 ? 'grates' : 'iron'; };
// the stone selector: cracked 20%, mossy 30%, infested 5%, else stone bricks (edges); air inside
const SH_SEL = (R, edge) => { if (!edge) return 'cave_air'; const f = R(); return f < 0.2 ? 'cracked_stone_bricks' : f < 0.5 ? 'mossy_stone_bricks' : f < 0.55 ? 'infested_stone_bricks' : 'stone_bricks'; };
const SH_MAKE = {
  Straight: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, 7, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), left: R.int(2) === 0, right: R.int(2) === 0, box: b } : null; },
  PrisonHall: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -1, 0, 9, 5, 11, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  LeftTurn: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, 5, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  RightTurn: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, 5, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  RoomCrossing: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -4, -1, 0, 11, 7, 11, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), kind: R.int(5), box: b } : null; },
  StraightStairsDown: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -7, 0, 5, 11, 8, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  StairsDown: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -7, 0, 5, 11, 5, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  FiveCrossing: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -4, -3, 0, 10, 9, 11, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), ll: R() < 0.5, lh: R() < 0.5, rl: R() < 0.5, rh: R.int(3) > 0, box: b } : null; },
  ChestCorridor: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, 7, d); return shOk(b) && !jHit(L, b) ? { door: shDoor(R), box: b } : null; },
  Library: (L, R, x, y, z, d) => { let b = jOrientBox(x, y, z, -4, -1, 0, 14, 11, 15, d); if (!shOk(b) || jHit(L, b)) { b = jOrientBox(x, y, z, -4, -1, 0, 14, 6, 15, d); if (!shOk(b) || jHit(L, b)) return null; } return { door: shDoor(R), tall: jSpanY(b) > 6, box: b }; },
  PortalRoom: (L, R, x, y, z, d) => { const b = jOrientBox(x, y, z, -4, -1, 0, 11, 8, 16, d); return shOk(b) && !jHit(L, b) ? { box: b } : null; },
};
function assembleStronghold(seed, sx, sz) {
  const key = 'sh:' + seed + ':' + sx + ',' + sz; let res = JIG_CACHE.get(key); if (res) return res;
  const R = rng(hash32(seed, sx, sz, 4301));
  for (let attempt = 0; attempt < 30; attempt++) {
    const L = [], S = { prev: null, imposed: null, portal: null, pending: [], minX: sx, minZ: sz };
    let W = SH_W.map(([t, w, m]) => ({ t, w, m, n: 0 })), total = 0;
    const update = () => { let f = false; total = 0; for (const e of W) { if (e.m > 0 && e.n < e.m) f = true; total += e.w; } return f; };
    const doPlace = (e, depth) => (e.m === 0 || e.n < e.m) && (e.t === 'Library' ? depth > 4 : e.t === 'PortalRoom' ? depth > 5 : true);
    const make = (t, x, y, z, d, depth) => { const o = SH_MAKE[t](L, R, x, y, z, d); if (!o) return null; o.type = t; o.ori = d; o.depth = depth; return o; };
    const fromDoor = (x, y, z, d, depth) => {
      if (!update()) return null;
      if (S.imposed) { const p = make(S.imposed, x, y, z, d, depth); S.imposed = null; if (p) return p; }
      for (let i = 0; i < 5; i++) {
        let j = R.int(total);
        for (const e of W) { j -= e.w; if (j < 0) { if (!doPlace(e, depth) || e === S.prev) break; const p = make(e.t, x, y, z, d, depth); if (p) { e.n++; S.prev = e; if (!(e.m === 0 || e.n < e.m)) W = W.filter(q => q !== e); return p; } } }
      }
      // FillerCorridor.findPieceBox: a short corridor up to the piece in the way
      let b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, 4, d); const o = jHit(L, b); if (!o) return null;
      if (o.box[1] === b[1]) for (let i = 3; i >= 1; i--) { b = jOrientBox(x, y, z, -1, -1, 0, 5, 5, i - 1, d); if (!jBoxHit(o.box, b)) { const fb = jOrientBox(x, y, z, -1, -1, 0, 5, 5, i, d); return fb[1] > 1 ? { type: 'Filler', ori: d, depth, box: fb, steps: d === 'north' || d === 'south' ? jSpanZ(fb) : jSpanX(fb) } : null; } }
      return null;
    };
    const add = (x, y, z, d, depth) => { if (depth > 50) return null; if (Math.abs(x - S.minX) > 112 || Math.abs(z - S.minZ) > 112) return null; const p = fromDoor(x, y, z, d, depth + 1); if (p) { L.push(p); S.pending.push(p); } return p; };
    const fwd = (p, xo, yo) => { const b = p.box; switch (p.ori) { case 'north': return add(b[0] + xo, b[1] + yo, b[2] - 1, p.ori, p.depth); case 'south': return add(b[0] + xo, b[1] + yo, b[5] + 1, p.ori, p.depth); case 'west': return add(b[0] - 1, b[1] + yo, b[2] + xo, p.ori, p.depth); default: return add(b[3] + 1, b[1] + yo, b[2] + xo, p.ori, p.depth); } };
    const left = (p, yo, zo) => { const b = p.box; return p.ori === 'north' || p.ori === 'south' ? add(b[0] - 1, b[1] + yo, b[2] + zo, 'west', p.depth) : add(b[0] + zo, b[1] + yo, b[2] - 1, 'north', p.depth); };
    const right = (p, yo, zo) => { const b = p.box; return p.ori === 'north' || p.ori === 'south' ? add(b[3] + 1, b[1] + yo, b[2] + zo, 'east', p.depth) : add(b[0] + zo, b[1] + yo, b[5] + 1, 'south', p.depth); };
    const children = p => {
      switch (p.type) {
        case 'Start': S.imposed = 'FiveCrossing'; fwd(p, 1, 1); break;
        case 'StairsDown': case 'StraightStairsDown': case 'PrisonHall': case 'ChestCorridor': fwd(p, 1, 1); break;
        case 'Straight': fwd(p, 1, 1); if (p.left) left(p, 1, 2); if (p.right) right(p, 1, 2); break;
        case 'LeftTurn': if (p.ori !== 'north' && p.ori !== 'east') right(p, 1, 1); else left(p, 1, 1); break;
        case 'RightTurn': if (p.ori !== 'north' && p.ori !== 'east') left(p, 1, 1); else right(p, 1, 1); break;
        case 'RoomCrossing': fwd(p, 4, 1); left(p, 1, 4); right(p, 1, 4); break;
        case 'FiveCrossing': { let i = 3, j = 5; if (p.ori === 'west' || p.ori === 'north') { i = 8 - i; j = 8 - j; } fwd(p, 5, 1); if (p.ll) left(p, i, 1); if (p.lh) left(p, j, 7); if (p.rl) right(p, i, 1); if (p.rh) right(p, j, 7); break; }
        case 'PortalRoom': S.portal = p; break;
      }
    };
    const d0 = jRandDir(R), start = { type: 'Start', ori: d0, depth: 0, door: 'open', box: jMakeBox(sx, 64, sz, d0, 5, 11, 5) };
    L.push(start); children(start);
    while (S.pending.length) { const p = S.pending.splice(R.int(S.pending.length), 1)[0]; children(p); }
    if (!S.portal) continue;
    // StructurePiecesBuilder.moveBelowSeaLevel(63, 0, random, 10)
    const B = jBounds(L), top = 63 - 10; let j = jSpanY(B) + 0 + 1; if (j < top) j += R.int(top - j); jMove(L, j - B[4]);
    res = L; break;
  }
  res = res || []; JIG_CACHE.set(key, res); return res;
}
function shSmallDoor(c, p, type, x, y, z) {
  const SB = 'stone_bricks';
  if (type === 'open') jBox(c, p, x, y, z, x + 2, y + 2, z, 'cave_air', 'cave_air', false);
  else if (type === 'wood' || type === 'iron') {
    for (const [a, b] of [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0]]) jPlace(c, p, SB, x + a, y + b, z);
    const dn = type === 'wood' ? 'oak_door' : 'iron_door'; jPlace(c, p, dn + '[facing=north,half=lower,hinge=left]', x + 1, y, z); jPlace(c, p, dn + '[facing=north,half=upper,hinge=left]', x + 1, y + 1, z);
    if (type === 'iron') { jPlace(c, p, 'stone_button[face=wall,facing=north]', x + 2, y + 1, z + 1); jPlace(c, p, 'stone_button[face=wall,facing=south]', x + 2, y + 1, z - 1); }
  } else if (type === 'grates') {
    jPlace(c, p, 'cave_air', x + 1, y, z); jPlace(c, p, 'cave_air', x + 1, y + 1, z);
    for (const [a, b] of [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0]]) jPlace(c, p, 'iron_bars', x + a, y + b, z);
  }
}
function shPost(c, p) {
  const sel = SH_SEL, SB = 'stone_bricks', SL = 'smooth_stone_slab', B = (...a) => jBox(c, p, ...a), S = (...a) => jBoxSel(c, p, ...a), P = (s, x, y, z) => jPlace(c, p, s, x, y, z);
  switch (p.type) {
    case 'Start': case 'StairsDown':
      S(0, 0, 0, 4, 10, 4, true, sel); shSmallDoor(c, p, p.door, 1, 7, 0); shSmallDoor(c, p, 'open', 1, 1, 4);
      for (const [s, x, y, z] of [[SB, 2, 6, 1], [SB, 1, 5, 1], [SL, 1, 6, 1], [SB, 1, 5, 2], [SB, 1, 4, 3], [SL, 1, 5, 3], [SB, 2, 4, 3], [SB, 3, 3, 3], [SL, 3, 4, 3], [SB, 3, 3, 2], [SB, 3, 2, 1], [SL, 3, 3, 1], [SB, 2, 2, 1], [SB, 1, 1, 1], [SL, 1, 2, 1], [SB, 1, 1, 2], [SL, 1, 1, 3]]) P(s, x, y, z);
      break;
    case 'Straight':
      S(0, 0, 0, 4, 4, 6, true, sel); shSmallDoor(c, p, p.door, 1, 1, 0); shSmallDoor(c, p, 'open', 1, 1, 6);
      jMaybe(c, p, 0.1, 1, 2, 1, 'wall_torch[facing=east]'); jMaybe(c, p, 0.1, 3, 2, 1, 'wall_torch[facing=west]'); jMaybe(c, p, 0.1, 1, 2, 5, 'wall_torch[facing=east]'); jMaybe(c, p, 0.1, 3, 2, 5, 'wall_torch[facing=west]');
      if (p.left) B(0, 1, 2, 0, 3, 4, 'cave_air', 'cave_air', false); if (p.right) B(4, 1, 2, 4, 3, 4, 'cave_air', 'cave_air', false);
      break;
    case 'Filler':
      for (let i = 0; i < p.steps; i++) { for (let x = 0; x <= 4; x++) { P(SB, x, 0, i); P(SB, x, 4, i); } for (let j = 1; j <= 3; j++) { P(SB, 0, j, i); P('cave_air', 1, j, i); P('cave_air', 2, j, i); P('cave_air', 3, j, i); P(SB, 4, j, i); } }
      break;
    case 'ChestCorridor':
      S(0, 0, 0, 4, 4, 6, true, sel); shSmallDoor(c, p, p.door, 1, 1, 0); shSmallDoor(c, p, 'open', 1, 1, 6);
      B(3, 1, 2, 3, 1, 4, SB, SB, false); P('stone_brick_slab', 3, 1, 1); P('stone_brick_slab', 3, 1, 5); P('stone_brick_slab', 3, 2, 2); P('stone_brick_slab', 3, 2, 4);
      for (let i = 2; i <= 4; i++) P('stone_brick_slab', 2, 1, i);
      if (jInside(c, p, 3, 2, 3)) jChest(c, p, 3, 2, 3, 'stronghold', 6);
      break;
    case 'LeftTurn': case 'RightTurn': {
      S(0, 0, 0, 4, 4, 4, true, sel); shSmallDoor(c, p, p.door, 1, 1, 0);
      const flip = p.ori !== 'north' && p.ori !== 'east'; if ((p.type === 'LeftTurn') === flip) B(4, 1, 1, 4, 3, 3, 'cave_air', 'cave_air', false); else B(0, 1, 1, 0, 3, 3, 'cave_air', 'cave_air', false);
      break; }
    case 'StraightStairsDown':
      S(0, 0, 0, 4, 10, 7, true, sel); shSmallDoor(c, p, p.door, 1, 7, 0); shSmallDoor(c, p, 'open', 1, 1, 7);
      for (let i = 0; i < 6; i++) { for (let x = 1; x <= 3; x++) { P('cobblestone_stairs[facing=south]', x, 6 - i, 1 + i); if (i < 5) P(SB, x, 5 - i, 1 + i); } }
      break;
    case 'PrisonHall':
      S(0, 0, 0, 8, 4, 10, true, sel); shSmallDoor(c, p, p.door, 1, 1, 0); B(1, 1, 10, 3, 3, 10, 'cave_air', 'cave_air', false);
      S(4, 1, 1, 4, 3, 1, false, sel); S(4, 1, 3, 4, 3, 3, false, sel); S(4, 1, 7, 4, 3, 7, false, sel); S(4, 1, 9, 4, 3, 9, false, sel);
      for (let i = 1; i <= 3; i++) { P('iron_bars', 4, i, 4); P('iron_bars', 4, i, 5); P('iron_bars', 4, i, 6); P('iron_bars', 5, i, 5); P('iron_bars', 6, i, 5); P('iron_bars', 7, i, 5); }
      P('iron_bars', 4, 3, 2); P('iron_bars', 4, 3, 8);
      for (const z of [2, 8]) { P('iron_door[facing=west,half=lower,hinge=left]', 4, 1, z); P('iron_door[facing=west,half=upper,hinge=left]', 4, 2, z); }
      break;
    case 'RoomCrossing':
      S(0, 0, 0, 10, 6, 10, true, sel); shSmallDoor(c, p, p.door, 4, 1, 0);
      B(4, 1, 10, 6, 3, 10, 'cave_air', 'cave_air', false); B(0, 1, 4, 0, 3, 6, 'cave_air', 'cave_air', false); B(10, 1, 4, 10, 3, 6, 'cave_air', 'cave_air', false);
      if (p.kind === 0) {
        P(SB, 5, 1, 5); P(SB, 5, 2, 5); P(SB, 5, 3, 5);
        P('wall_torch[facing=west]', 4, 3, 5); P('wall_torch[facing=east]', 6, 3, 5); P('wall_torch[facing=south]', 5, 3, 4); P('wall_torch[facing=north]', 5, 3, 6);
        for (const [x, z] of [[4, 4], [4, 5], [4, 6], [6, 4], [6, 5], [6, 6], [5, 4], [5, 6]]) P(SL, x, 1, z);
      } else if (p.kind === 1) {
        for (let i = 0; i < 5; i++) { P(SB, 3, 1, 3 + i); P(SB, 7, 1, 3 + i); P(SB, 3 + i, 1, 3); P(SB, 3 + i, 1, 7); }
        P(SB, 5, 1, 5); P(SB, 5, 2, 5); P(SB, 5, 3, 5); P('water', 5, 4, 5);
      } else if (p.kind === 2) {
        for (let j = 1; j <= 9; j++) { P('cobblestone', 1, 3, j); P('cobblestone', 9, 3, j); P('cobblestone', j, 3, 1); P('cobblestone', j, 3, 9); }
        for (const [x, y, z] of [[5, 1, 4], [5, 1, 6], [5, 3, 4], [5, 3, 6], [4, 1, 5], [6, 1, 5], [4, 3, 5], [6, 3, 5]]) P('cobblestone', x, y, z);
        for (let k = 1; k <= 3; k++) { P('cobblestone', 4, k, 4); P('cobblestone', 6, k, 4); P('cobblestone', 4, k, 6); P('cobblestone', 6, k, 6); }
        P('torch', 5, 3, 5);
        for (let l = 2; l <= 8; l++) { P('oak_planks', 2, 3, l); P('oak_planks', 3, 3, l); if (l <= 3 || l >= 7) { P('oak_planks', 4, 3, l); P('oak_planks', 5, 3, l); P('oak_planks', 6, 3, l); } P('oak_planks', 7, 3, l); P('oak_planks', 8, 3, l); }
        for (let y = 1; y <= 3; y++) P('ladder[facing=west]', 9, y, 3);
        jChest(c, p, 3, 4, 8, 'stronghold_crossing', 5);
      }
      break;
    case 'FiveCrossing':
      S(0, 0, 0, 9, 8, 10, true, sel); shSmallDoor(c, p, p.door, 4, 3, 0);
      if (p.ll) B(0, 3, 1, 0, 5, 3, 'cave_air', 'cave_air', false); if (p.rl) B(9, 3, 1, 9, 5, 3, 'cave_air', 'cave_air', false);
      if (p.lh) B(0, 5, 7, 0, 7, 9, 'cave_air', 'cave_air', false); if (p.rh) B(9, 5, 7, 9, 7, 9, 'cave_air', 'cave_air', false);
      B(5, 1, 10, 7, 3, 10, 'cave_air', 'cave_air', false);
      S(1, 2, 1, 8, 2, 6, false, sel); S(4, 1, 5, 4, 4, 9, false, sel); S(8, 1, 5, 8, 4, 9, false, sel); S(1, 4, 7, 3, 4, 9, false, sel); S(1, 3, 5, 3, 3, 6, false, sel);
      B(1, 3, 4, 3, 3, 4, SL, SL, false); B(1, 4, 6, 3, 4, 6, SL, SL, false); S(5, 1, 7, 7, 1, 8, false, sel); B(5, 1, 9, 7, 1, 9, SL, SL, false); B(5, 2, 7, 7, 2, 7, SL, SL, false);
      B(4, 5, 7, 4, 5, 9, SL, SL, false); B(8, 5, 7, 8, 5, 9, SL, SL, false); B(5, 5, 7, 7, 5, 9, 'smooth_stone_slab[type=double]', 'smooth_stone_slab[type=double]', false);
      P('wall_torch[facing=south]', 6, 5, 6);
      break;
    case 'Library': {
      const h = p.tall ? 11 : 6, PL = 'oak_planks', BS = 'bookshelf';
      S(0, 0, 0, 13, h - 1, 14, true, sel); shSmallDoor(c, p, p.door, 4, 1, 0);
      jMaybeBox(c, p, 0.07, 2, 1, 1, 11, 4, 13, 'cobweb', 'cobweb', false, false);
      for (let l = 1; l <= 13; l++) {
        const s = (l - 1) % 4 === 0 ? PL : BS;
        B(1, 1, l, 1, 4, l, s, s, false); B(12, 1, l, 12, 4, l, s, s, false);
        if (s === PL) { P('wall_torch[facing=east]', 2, 3, l); P('wall_torch[facing=west]', 11, 3, l); }
        if (p.tall) { B(1, 6, l, 1, 9, l, s, s, false); B(12, 6, l, 12, 9, l, s, s, false); }
      }
      for (let l = 3; l < 12; l += 2) { B(3, 1, l, 4, 3, l, BS, BS, false); B(6, 1, l, 7, 3, l, BS, BS, false); B(9, 1, l, 10, 3, l, BS, BS, false); }
      if (p.tall) {
        B(1, 5, 1, 3, 5, 13, PL, PL, false); B(10, 5, 1, 12, 5, 13, PL, PL, false); B(4, 5, 1, 9, 5, 2, PL, PL, false); B(4, 5, 12, 9, 5, 13, PL, PL, false);
        P(PL, 9, 5, 11); P(PL, 8, 5, 11); P(PL, 9, 5, 10);
        const F = 'oak_fence'; B(3, 6, 3, 3, 6, 11, F, F, false); B(10, 6, 3, 10, 6, 9, F, F, false); B(4, 6, 2, 9, 6, 2, F, F, false); B(4, 6, 12, 7, 6, 12, F, F, false);
        P(F, 3, 6, 2); P(F, 3, 6, 12); P(F, 10, 6, 2);
        for (let i = 0; i <= 2; i++) { P(F, 8 + i, 6, 12 - i); if (i !== 2) P(F, 8 + i, 6, 11 - i); }
        for (let y = 1; y <= 7; y++) P('ladder[facing=south]', 10, y, 13);
        for (const y of [7, 8, 9]) { P(F, 6, y, 7); P(F, 7, y, 7); }
        for (const [x, z] of [[5, 7], [8, 7], [6, 6], [6, 8], [7, 6], [7, 8]]) { P(F, x, 7, z); P('torch', x, 8, z); }
      }
      jChest(c, p, 3, 3, 5, 'stronghold_library', 6);
      if (p.tall) { P('cave_air', 12, 9, 1); jChest(c, p, 12, 8, 1, 'stronghold_library', 6); }
      break; }
    case 'PortalRoom': {
      S(0, 0, 0, 10, 7, 15, false, sel); shSmallDoor(c, p, 'grates', 4, 1, 0);
      S(1, 6, 1, 1, 6, 14, false, sel); S(9, 6, 1, 9, 6, 14, false, sel); S(2, 6, 1, 8, 6, 2, false, sel); S(2, 6, 14, 8, 6, 14, false, sel);
      S(1, 1, 1, 2, 1, 4, false, sel); S(8, 1, 1, 9, 1, 4, false, sel); B(1, 1, 1, 1, 1, 3, 'lava', 'lava', false); B(9, 1, 1, 9, 1, 3, 'lava', 'lava', false);
      S(3, 1, 8, 7, 1, 12, false, sel); B(4, 1, 9, 6, 1, 11, 'lava', 'lava', false);
      for (let j = 3; j < 14; j += 2) { B(0, 3, j, 0, 4, j, 'iron_bars', 'iron_bars', false); B(10, 3, j, 10, 4, j, 'iron_bars', 'iron_bars', false); }
      for (let i = 2; i < 9; i += 2) B(i, 3, 15, i, 4, 15, 'iron_bars', 'iron_bars', false);
      S(4, 1, 5, 6, 1, 7, false, sel); S(4, 2, 6, 6, 2, 7, false, sel); S(4, 3, 7, 6, 3, 7, false, sel);
      for (let k = 4; k <= 6; k++) { P('stone_brick_stairs[facing=north]', k, 1, 4); P('stone_brick_stairs[facing=north]', k, 2, 5); P('stone_brick_stairs[facing=north]', k, 3, 6); }
      if (!p.eyes) { const r = rng(hash32(p.box[0], p.box[1], p.box[2], 4313)); p.eyes = []; for (let l = 0; l < 12; l++) p.eyes.push(r() > 0.9); } // (the same eyes whichever chunk builds it)
      const E = p.eyes, fr = (f, k, x, z) => P('end_portal_frame[facing=' + f + ',eye=' + E[k] + ']', x, 3, z);
      fr('north', 0, 4, 8); fr('north', 1, 5, 8); fr('north', 2, 6, 8); fr('south', 3, 4, 12); fr('south', 4, 5, 12); fr('south', 5, 6, 12);
      fr('east', 6, 3, 9); fr('east', 7, 3, 10); fr('east', 8, 3, 11); fr('west', 9, 7, 9); fr('west', 10, 7, 10); fr('west', 11, 7, 11);
      if (E.every(Boolean)) for (let x = 4; x <= 6; x++) for (let z = 9; z <= 11; z++) P('end_portal', x, 3, z);
      jSpawner(c, p, 5, 3, 6, 'silverfish');
      break; }
  }
}
function stampStrongholds(seed, st, cx, cz, tiles) {
  let any = false;
  for (const [x, , z] of strongholdsOf(seed)) { if (Math.abs(x - cx * 16) > 180 || Math.abs(z - cz * 16) > 180) continue; // (a stronghold reaches 112 out from its start, and its pieces a little more)
    if (jStamp(st, tiles, seed, cx, cz, assembleStronghold(seed, x - 6, z - 6), shPost)) any = true; }
  return any;
}

// ===================== mineshafts (MineshaftPieces) =====================
function assembleMineshaft(seed, ccx, ccz, mesa) {
  const key = 'ms:' + seed + ':' + ccx + ',' + ccz; let res = JIG_CACHE.get(key); if (res) return res;
  const R = rng(hash32(seed, ccx, ccz, 4401)), L = [], x = ccx * 16 + 2, z = ccz * 16 + 2;
  const room = { type: 'Room', ori: null, depth: 0, box: [x, 50, z, x + 7 + R.int(6), 54 + R.int(6), z + 7 + R.int(6)], doors: [] };
  L.push(room);
  const shaft = (x, y, z, d, depth) => {
    const i = R.int(100);
    if (i >= 80) { const h = R.int(4) === 0 ? 6 : 2, b0 = d === 'south' ? [-1, 0, 0, 3, h, 4] : d === 'west' ? [-4, 0, -1, 0, h, 3] : d === 'east' ? [0, 0, -1, 4, h, 3] : [-1, 0, -4, 3, h, 0], b = [b0[0] + x, b0[1] + y, b0[2] + z, b0[3] + x, b0[4] + y, b0[5] + z];
      return jHit(L, b) ? null : { type: 'Crossing', ori: null, dir: d, depth, box: b, two: jSpanY(b) > 3 }; }
    if (i >= 70) { const b0 = d === 'south' ? [0, -5, 0, 2, 2, 8] : d === 'west' ? [-8, -5, 0, 0, 2, 2] : d === 'east' ? [0, -5, 0, 8, 2, 2] : [0, -5, -8, 2, 2, 0], b = [b0[0] + x, b0[1] + y, b0[2] + z, b0[3] + x, b0[4] + y, b0[5] + z];
      return jHit(L, b) ? null : { type: 'Stairs', ori: d, depth, box: b }; }
    for (let k = R.int(3) + 2; k > 0; k--) { const j = k * 5, b0 = d === 'south' ? [0, 0, 0, 2, 2, j - 1] : d === 'west' ? [-(j - 1), 0, 0, 0, 2, 2] : d === 'east' ? [0, 0, 0, j - 1, 2, 2] : [0, 0, -(j - 1), 2, 2, 0], b = [b0[0] + x, b0[1] + y, b0[2] + z, b0[3] + x, b0[4] + y, b0[5] + z];
      if (!jHit(L, b)) { const rails = R.int(3) === 0, spider = !rails && R.int(23) === 0; return { type: 'Corridor', ori: d, depth, box: b, rails, spider, n: d === 'north' || d === 'south' ? Math.floor(jSpanZ(b) / 5) : Math.floor(jSpanX(b) / 5) }; } }
    return null;
  };
  const gen = (x, y, z, d, depth) => { if (depth > 8) return null; if (Math.abs(x - room.box[0]) > 80 || Math.abs(z - room.box[2]) > 80) return null; const p = shaft(x, y, z, d, depth + 1); if (p) { L.push(p); children(p); } return p; };
  const children = p => {
    const b = p.box, i = p.depth;
    if (p.type === 'Room') {
      let j = jSpanY(b) - 3 - 1; if (j <= 0) j = 1;
      for (let k = 0; k < jSpanX(b); k += 4) { k += R.int(jSpanX(b)); if (k + 3 > jSpanX(b)) break; const c = gen(b[0] + k, b[1] + R.int(j) + 1, b[2] - 1, 'north', i); if (c) p.doors.push([c.box[0], c.box[1], b[2], c.box[3], c.box[4], b[2] + 1]); }
      for (let k = 0; k < jSpanX(b); k += 4) { k += R.int(jSpanX(b)); if (k + 3 > jSpanX(b)) break; const c = gen(b[0] + k, b[1] + R.int(j) + 1, b[5] + 1, 'south', i); if (c) p.doors.push([c.box[0], c.box[1], b[5] - 1, c.box[3], c.box[4], b[5]]); }
      for (let k = 0; k < jSpanZ(b); k += 4) { k += R.int(jSpanZ(b)); if (k + 3 > jSpanZ(b)) break; const c = gen(b[0] - 1, b[1] + R.int(j) + 1, b[2] + k, 'west', i); if (c) p.doors.push([b[0], c.box[1], c.box[2], b[0] + 1, c.box[4], c.box[5]]); }
      for (let k = 0; k < jSpanZ(b); k += 4) { k += R.int(jSpanZ(b)); if (k + 3 > jSpanZ(b)) break; const c = gen(b[3] + 1, b[1] + R.int(j) + 1, b[2] + k, 'east', i); if (c) p.doors.push([b[3] - 1, c.box[1], c.box[2], b[3], c.box[4], c.box[5]]); }
    } else if (p.type === 'Corridor') {
      const j = R.int(4), d = p.ori, y = () => b[1] - 1 + R.int(3);
      if (d === 'north') { if (j <= 1) gen(b[0], y(), b[2] - 1, d, i); else if (j === 2) gen(b[0] - 1, y(), b[2], 'west', i); else gen(b[3] + 1, y(), b[2], 'east', i); }
      else if (d === 'south') { if (j <= 1) gen(b[0], y(), b[5] + 1, d, i); else if (j === 2) gen(b[0] - 1, y(), b[5] - 3, 'west', i); else gen(b[3] + 1, y(), b[5] - 3, 'east', i); }
      else if (d === 'west') { if (j <= 1) gen(b[0] - 1, y(), b[2], d, i); else if (j === 2) gen(b[0], y(), b[2] - 1, 'north', i); else gen(b[0], y(), b[5] + 1, 'south', i); }
      else { if (j <= 1) gen(b[3] + 1, y(), b[2], d, i); else if (j === 2) gen(b[3] - 3, y(), b[2] - 1, 'north', i); else gen(b[3] - 3, y(), b[5] + 1, 'south', i); }
      if (i < 8) {
        if (d !== 'north' && d !== 'south') { for (let k = b[0] + 3; k + 3 <= b[3]; k += 5) { const l = R.int(5); if (l === 0) gen(k, b[1], b[2] - 1, 'north', i + 1); else if (l === 1) gen(k, b[1], b[5] + 1, 'south', i + 1); } }
        else { for (let k = b[2] + 3; k + 3 <= b[5]; k += 5) { const l = R.int(5); if (l === 0) gen(b[0] - 1, b[1], k, 'west', i + 1); else if (l === 1) gen(b[3] + 1, b[1], k, 'east', i + 1); } }
      }
    } else if (p.type === 'Crossing') {
      const d = p.dir;
      if (d === 'south') { gen(b[0] + 1, b[1], b[5] + 1, 'south', i); gen(b[0] - 1, b[1], b[2] + 1, 'west', i); gen(b[3] + 1, b[1], b[2] + 1, 'east', i); }
      else if (d === 'west') { gen(b[0] + 1, b[1], b[2] - 1, 'north', i); gen(b[0] + 1, b[1], b[5] + 1, 'south', i); gen(b[0] - 1, b[1], b[2] + 1, 'west', i); }
      else if (d === 'east') { gen(b[0] + 1, b[1], b[2] - 1, 'north', i); gen(b[0] + 1, b[1], b[5] + 1, 'south', i); gen(b[3] + 1, b[1], b[2] + 1, 'east', i); }
      else { gen(b[0] + 1, b[1], b[2] - 1, 'north', i); gen(b[0] - 1, b[1], b[2] + 1, 'west', i); gen(b[3] + 1, b[1], b[2] + 1, 'east', i); }
      if (p.two) { if (R() < 0.5) gen(b[0] + 1, b[1] + 4, b[2] - 1, 'north', i); if (R() < 0.5) gen(b[0] - 1, b[1] + 4, b[2] + 1, 'west', i); if (R() < 0.5) gen(b[3] + 1, b[1] + 4, b[2] + 1, 'east', i); if (R() < 0.5) gen(b[0] + 1, b[1] + 4, b[5] + 1, 'south', i); }
    } else if (p.type === 'Stairs') {
      const d = p.ori; if (d === 'south') gen(b[0], b[1], b[5] + 1, d, i); else if (d === 'west') gen(b[0] - 1, b[1], b[2], d, i); else if (d === 'east') gen(b[3] + 1, b[1], b[2], d, i); else gen(b[0], b[1], b[2] - 1, d, i);
    }
  };
  children(room);
  // StructurePiecesBuilder.moveBelowSeaLevel(63, 0, random, 10) (a badlands mineshaft instead stays near the surface)
  const B = jBounds(L);
  if (mesa) { const top = 63 + 30 - 1, j = 63 + R.int(top - 63 + 1); jMove(L, j - B[4]); }
  else { const top = 63 - 10; let j = jSpanY(B) + 0 + 1; if (j < top) j += R.int(top - j); jMove(L, j - B[4]); }
  for (const p of L) p.mesa = mesa;
  res = L; JIG_CACHE.set(key, res); return res;
}
function msPost(c, p) {
  if (jEdgesLiquid(c, p)) return;
  const PL = p.mesa ? 'dark_oak_planks' : 'oak_planks', FE = p.mesa ? 'dark_oak_fence' : 'oak_fence', B = (...a) => jBox(c, p, ...a), A = 'cave_air';
  const planksAt = (x, y, z) => { if (!jInterior(c, p, x, y, z)) return; const b = jGet(c, p, x, y, z); if (!jSolid(b)) jPlace(c, p, PL, x, y, z); };
  if (p.type === 'Room') {
    const b = p.box;
    B(b[0], b[1], b[2], b[3], b[1], b[5], 'dirt', A, true);
    B(b[0], b[1] + 1, b[2], b[3], Math.min(b[1] + 3, b[4]), b[5], A, A, false);
    for (const d of p.doors) B(d[0], d[4] - 2, d[2], d[3], d[4], d[5], A, A, false);
    jUpperHalfSphere(c, p, b[0], b[1] + 4, b[2], b[3], b[4], b[5], A, false);
  } else if (p.type === 'Stairs') {
    B(0, 5, 0, 2, 7, 1, A, A, false); B(0, 0, 7, 2, 2, 8, A, A, false);
    for (let i = 0; i < 5; i++) B(0, 5 - i - (i < 4 ? 1 : 0), 2 + i, 2, 7 - i, 2 + i, A, A, false);
  } else if (p.type === 'Crossing') {
    const b = p.box;
    if (p.two) { B(b[0] + 1, b[1], b[2], b[3] - 1, b[1] + 2, b[5], A, A, false); B(b[0], b[1], b[2] + 1, b[3], b[1] + 2, b[5] - 1, A, A, false); B(b[0] + 1, b[4] - 2, b[2], b[3] - 1, b[4], b[5], A, A, false); B(b[0], b[4] - 2, b[2] + 1, b[3], b[4], b[5] - 1, A, A, false); B(b[0] + 1, b[1] + 3, b[2] + 1, b[3] - 1, b[1] + 3, b[5] - 1, A, A, false); }
    else { B(b[0] + 1, b[1], b[2], b[3] - 1, b[4], b[5], A, A, false); B(b[0], b[1], b[2] + 1, b[3], b[4], b[5] - 1, A, A, false); }
    for (const [x, z] of [[b[0] + 1, b[2] + 1], [b[0] + 1, b[5] - 1], [b[3] - 1, b[2] + 1], [b[3] - 1, b[5] - 1]]) if (!jAir(jGet(c, p, x, b[4] + 1, z))) B(x, b[1], z, x, b[4], z, PL, A, false);
    for (let x = b[0]; x <= b[3]; x++) for (let z = b[2]; z <= b[5]; z++) planksAt(x, b[1] - 1, z);
  } else if (p.type === 'Corridor') {
    const i1 = p.n * 5 - 1, R = c.R, pr = rng(hash32(p.box[0], p.box[1], p.box[2], 4413)), spSec = pr.int(Math.max(1, p.n)), spOff = pr.int(3);
    B(0, 0, 0, 2, 1, i1, A, A, false);
    jMaybeBox(c, p, 0.8, 0, 2, 0, 2, 2, i1, A, A, false, false);
    if (p.spider) jMaybeBox(c, p, 0.6, 0, 0, 0, 2, 1, i1, 'cobweb', A, false, true);
    const web = (ch, x, y, z) => { if (!jInterior(c, p, x, y, z) || !(R() < ch)) return; let n = 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (jSolid(jGet(c, p, x + dx, y + dy, z + dz))) n++; if (n >= 2) jPlace(c, p, 'cobweb', x, y, z); };
    const cart = (x, y, z) => { // MineShaftCorridor.createChest: a chest minecart on a rail, on a floor
      const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); if (!jIn(c, wx, wy, wz) || c.st.get(wx, wy, wz) !== 0 || c.st.get(wx, wy - 1, wz) === 0) return;
      jPlace(c, p, 'rail[shape=' + (R() < 0.5 ? 'north_south' : 'east_west') + ']', x, y, z); c.tiles.push({ t: 'mob', i: jTl(wx, wy, wz), cart: 'chest', loot: rollLoot(R, 'mineshaft', 5) });
    };
    for (let j1 = 0; j1 < p.n; j1++) {
      const k1 = 2 + j1 * 5;
      // placeSupport: posts and a beam where the ceiling holds
      let held = true; for (let x = 0; x <= 2; x++) if (jAir(jGet(c, p, x, 3, k1))) held = false;
      if (held) { B(0, 0, k1, 0, 1, k1, FE, A, false); B(2, 0, k1, 2, 1, k1, FE, A, false);
        if (R.int(4) === 0) { B(0, 2, k1, 0, 2, k1, PL, A, false); B(2, 2, k1, 2, 2, k1, PL, A, false); }
        else { B(0, 2, k1, 2, 2, k1, PL, A, false); jMaybe(c, p, 0.05, 1, 2, k1 - 1, 'wall_torch[facing=south]'); jMaybe(c, p, 0.05, 1, 2, k1 + 1, 'wall_torch[facing=north]'); } }
      web(0.1, 0, 2, k1 - 1); web(0.1, 2, 2, k1 - 1); web(0.1, 0, 2, k1 + 1); web(0.1, 2, 2, k1 + 1); web(0.05, 0, 2, k1 - 2); web(0.05, 2, 2, k1 - 2); web(0.05, 0, 2, k1 + 2); web(0.05, 2, 2, k1 + 2);
      if (R.int(100) === 0) cart(2, 0, k1 - 1);
      if (R.int(100) === 0) cart(0, 0, k1 + 1);
      if (p.spider && j1 === spSec) { const i2 = k1 - 1 + spOff; if (jInside(c, p, 1, 0, i2) && jInterior(c, p, 1, 0, i2)) jSpawner(c, p, 1, 0, i2, 'cave_spider'); } // (one spawner: the section and spot fixed by the piece, whichever chunk builds it)
    }
    for (let x = 0; x <= 2; x++) for (let z = 0; z <= i1; z++) planksAt(x, -1, z);
    // 1.18: over a gap, a post down to the ground (or a chain up to the ceiling) under the floor's ends
    const prop = z => { for (const x of [0, 2]) { const wx = jWX(p, x, z), wz = jWZ(p, x, z); let wy = jWY(p, -2); if (!jIn(c, wx, wy, wz) || !jAir(c.st.get(wx, wy, wz))) continue;
      let y = wy, ok = false; for (let k = 0; k < 24 && y > 1; k++, y--) { const b = c.st.get(wx, y, wz); if (jSolid(b)) { ok = true; break; } if (jLiquid(b)) break; }
      if (ok) { const v = jState(FE, p.ori); for (let yy = wy; yy > y; yy--) c.st(wx, yy, wz, v[0], v[1]); } } };
    prop(2); if (p.n > 1) prop(i1 - 2);
    if (p.rails) for (let k3 = 0; k3 <= i1; k3++) { const below = jGet(c, p, 1, -1, k3); if (jSolid(below)) jMaybe(c, p, jInterior(c, p, 1, 0, k3) ? 0.7 : 0.9, 1, 0, k3, 'rail[shape=north_south]'); }
  }
}
function stampMineshaftsJ(seed, G, st, cx, cz, tiles) {
  for (let a = cx - 6; a <= cx + 6; a++) for (let b = cz - 6; b <= cz + 6; b++) {
    if (rng(hash32(seed, a, b, 4407))() >= 0.004) continue; // Java: a mineshaft starts in 0.4% of chunks
    const mesa = G ? BB[G.column(a * 16 + 8, b * 16 + 8)[1]] === BIO.BADLANDS : false;
    jStamp(st, tiles, seed, cx, cz, assembleMineshaft(seed, a, b, mesa), msPost);
  }
}

// ===================== nether fortresses (NetherFortressPieces) =====================
const NF_BRIDGE = [['BridgeStraight', 30, 0, true], ['BridgeCrossing', 10, 4], ['RoomCrossing', 10, 4], ['StairsRoom', 10, 3], ['MonsterThrone', 5, 2], ['CastleEntrance', 5, 1]];
const NF_CASTLE = [['CastleSmallCorridor', 25, 0, true], ['CastleSmallCorridorCrossing', 15, 5], ['CastleSmallCorridorRightTurn', 5, 10], ['CastleSmallCorridorLeftTurn', 5, 10], ['CastleCorridorStairs', 10, 3, true], ['CastleCorridorTBalcony', 7, 2], ['CastleStalkRoom', 5, 2]];
const NF_SIZE = { BridgeStraight: [-1, -3, 0, 5, 10, 19], BridgeCrossing: [-8, -3, 0, 19, 10, 19], RoomCrossing: [-2, 0, 0, 7, 9, 7], StairsRoom: [-2, 0, 0, 7, 11, 7], MonsterThrone: [-2, 0, 0, 7, 8, 9], CastleEntrance: [-5, -3, 0, 13, 14, 13],
  CastleSmallCorridor: [-1, 0, 0, 5, 7, 5], CastleSmallCorridorCrossing: [-1, 0, 0, 5, 7, 5], CastleSmallCorridorRightTurn: [-1, 0, 0, 5, 7, 5], CastleSmallCorridorLeftTurn: [-1, 0, 0, 5, 7, 5], CastleCorridorStairs: [-1, -7, 0, 5, 14, 10], CastleCorridorTBalcony: [-3, 0, 0, 9, 7, 9], CastleStalkRoom: [-5, -3, 0, 13, 14, 13], BridgeEndFiller: [-1, -3, 0, 5, 10, 8] };
function assembleFortress(seed, fx, fz) {
  const key = 'nf:' + seed + ':' + fx + ',' + fz; let res = JIG_CACHE.get(key); if (res) return res;
  const R = rng(hash32(seed, fx, fz, 4501)), L = [], S = { prev: null, pending: [], bridge: NF_BRIDGE.map(([t, w, m, row]) => ({ t, w, m, row: !!row, n: 0 })), castle: NF_CASTLE.map(([t, w, m, row]) => ({ t, w, m, row: !!row, n: 0 })) };
  const make = (t, x, y, z, d, depth) => { const [ox, oy, oz, sx, sy, sz] = NF_SIZE[t], b = jOrientBox(x, y, z, ox, oy, oz, sx, sy, sz, d); if (!(b[1] > 10) || jHit(L, b)) return null;
    const p = { type: t, ori: d, depth, box: b }; if (t === 'BridgeEndFiller') p.seed = R.int(1 << 30); if (t === 'CastleSmallCorridorLeftTurn' || t === 'CastleSmallCorridorRightTurn') p.chest = R.int(3) === 0; return p; };
  const piece = (list, x, y, z, d, depth) => {
    let tot = 0, f = false; for (const e of list) { if (e.m > 0 && e.n < e.m) f = true; tot += e.w; } const i = f ? tot : -1;
    let ok = i > 0 && depth <= 30;
    for (let j = 0; j < 5 && ok; j++) { let k = R.int(i);
      for (const e of list) { k -= e.w; if (k < 0) { if (!(e.m === 0 || e.n < e.m) || (e === S.prev && !e.row)) break; const p = make(e.t, x, y, z, d, depth); if (p) { e.n++; S.prev = e; if (!(e.m === 0 || e.n < e.m)) list.splice(list.indexOf(e), 1); return p; } } } }
    return make('BridgeEndFiller', x, y, z, d, depth);
  };
  const add = (x, y, z, d, depth, castle) => {
    if (Math.abs(x - start.box[0]) <= 112 && Math.abs(z - start.box[2]) <= 112) { const p = piece(castle ? S.castle : S.bridge, x, y, z, d, depth + 1); if (p) { L.push(p); S.pending.push(p); } return p; }
    return null; // (Java makes an end filler here but never adds it)
  };
  const fwd = (p, xo, yo, c) => { const b = p.box; switch (p.ori) { case 'north': return add(b[0] + xo, b[1] + yo, b[2] - 1, p.ori, p.depth, c); case 'south': return add(b[0] + xo, b[1] + yo, b[5] + 1, p.ori, p.depth, c); case 'west': return add(b[0] - 1, b[1] + yo, b[2] + xo, p.ori, p.depth, c); default: return add(b[3] + 1, b[1] + yo, b[2] + xo, p.ori, p.depth, c); } };
  const left = (p, yo, zo, c) => { const b = p.box; return p.ori === 'north' || p.ori === 'south' ? add(b[0] - 1, b[1] + yo, b[2] + zo, 'west', p.depth, c) : add(b[0] + zo, b[1] + yo, b[2] - 1, 'north', p.depth, c); };
  const right = (p, yo, zo, c) => { const b = p.box; return p.ori === 'north' || p.ori === 'south' ? add(b[3] + 1, b[1] + yo, b[2] + zo, 'east', p.depth, c) : add(b[0] + zo, b[1] + yo, b[5] + 1, 'south', p.depth, c); };
  const children = p => {
    switch (p.type) {
      case 'BridgeStraight': fwd(p, 1, 3, false); break;
      case 'BridgeCrossing': fwd(p, 8, 3, false); left(p, 3, 8, false); right(p, 3, 8, false); break;
      case 'RoomCrossing': fwd(p, 2, 0, false); left(p, 0, 2, false); right(p, 0, 2, false); break;
      case 'StairsRoom': right(p, 6, 2, false); break;
      case 'CastleEntrance': fwd(p, 5, 3, true); break;
      case 'CastleSmallCorridor': fwd(p, 1, 0, true); break;
      case 'CastleSmallCorridorCrossing': fwd(p, 1, 0, true); left(p, 0, 1, true); right(p, 0, 1, true); break;
      case 'CastleSmallCorridorLeftTurn': left(p, 0, 1, true); break;
      case 'CastleSmallCorridorRightTurn': right(p, 0, 1, true); break;
      case 'CastleCorridorStairs': fwd(p, 1, 0, true); break;
      case 'CastleCorridorTBalcony': { const i = p.ori === 'west' || p.ori === 'north' ? 5 : 1; left(p, 0, i, R.int(8) > 0); right(p, 0, i, R.int(8) > 0); break; }
      case 'CastleStalkRoom': fwd(p, 5, 3, true); fwd(p, 5, 11, true); break;
    }
  };
  const d0 = jRandDir(R), start = { type: 'BridgeCrossing', ori: d0, depth: 0, box: jMakeBox(fx, 64, fz, d0, 19, 10, 19) };
  L.push(start); children(start);
  while (S.pending.length) { const p = S.pending.splice(R.int(S.pending.length), 1)[0]; children(p); }
  // moveInsideHeights(random, 48, 70)
  const B = jBounds(L), i = 70 - 48 + 1 - jSpanY(B), j = i > 1 ? 48 + R.int(i) : 48; jMove(L, j - B[1]);
  res = L; JIG_CACHE.set(key, res); return res;
}
function nfPost(c, p) {
  const NB = 'nether_bricks', F = 'nether_brick_fence', A = 'air', B = (x0, y0, z0, x1, y1, z1, s) => jBox(c, p, x0, y0, z0, x1, y1, z1, s, s, false), P = (s, x, y, z) => jPlace(c, p, s, x, y, z), D = (x, y, z) => jColumnDown(c, p, NB, x, y, z);
  const castleTop = () => { // the walls and roof railings shared by the entrance and the stalk room
    B(0, 3, 0, 12, 4, 12, NB); B(0, 5, 0, 12, 13, 12, A); B(0, 5, 0, 1, 12, 12, NB); B(11, 5, 0, 12, 12, 12, NB); B(2, 5, 11, 4, 12, 12, NB); B(8, 5, 11, 10, 12, 12, NB); B(5, 9, 11, 7, 12, 12, NB);
    B(2, 5, 0, 4, 12, 1, NB); B(8, 5, 0, 10, 12, 1, NB); B(5, 9, 0, 7, 12, 1, NB); B(2, 11, 2, 10, 12, 10, NB);
    for (let i = 1; i <= 11; i += 2) { B(i, 10, 0, i, 11, 0, F); B(i, 10, 12, i, 11, 12, F); B(0, 10, i, 0, 11, i, F); B(12, 10, i, 12, 11, i, F); P(NB, i, 13, 0); P(NB, i, 13, 12); P(NB, 0, 13, i); P(NB, 12, 13, i); if (i !== 11) { P(F, i + 1, 13, 0); P(F, i + 1, 13, 12); P(F, 0, 13, i + 1); P(F, 12, 13, i + 1); } }
    P(F, 0, 13, 0); P(F, 0, 13, 12); P(F, 12, 13, 12); P(F, 12, 13, 0);
    for (let j = 3; j <= 9; j += 2) { B(1, 7, j, 1, 8, j, F); B(11, 7, j, 11, 8, j, F); }
  };
  const castleBase = () => { B(4, 2, 0, 8, 2, 12, NB); B(0, 2, 4, 12, 2, 8, NB); B(4, 0, 0, 8, 1, 3, NB); B(4, 0, 9, 8, 1, 12, NB); B(0, 0, 4, 3, 1, 8, NB); B(9, 0, 4, 12, 1, 8, NB);
    for (let k = 4; k <= 8; k++) for (let l = 0; l <= 2; l++) { D(k, -1, l); D(k, -1, 12 - l); } for (let k = 0; k <= 2; k++) for (let l = 4; l <= 8; l++) { D(k, -1, l); D(12 - k, -1, l); } };
  const small = () => { B(0, 0, 0, 4, 1, 4, NB); B(0, 2, 0, 4, 5, 4, A); };
  const smallEnd = () => { B(0, 6, 0, 4, 6, 4, NB); for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) D(i, -1, j); };
  switch (p.type) {
    case 'BridgeStraight':
      B(0, 3, 0, 4, 4, 18, NB); B(1, 5, 0, 3, 7, 18, A); B(0, 5, 0, 0, 5, 18, NB); B(4, 5, 0, 4, 5, 18, NB); B(0, 2, 0, 4, 2, 5, NB); B(0, 2, 13, 4, 2, 18, NB); B(0, 0, 0, 4, 1, 3, NB); B(0, 0, 15, 4, 1, 18, NB);
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) { D(i, -1, j); D(i, -1, 18 - j); }
      B(0, 1, 1, 0, 4, 1, F); B(0, 3, 4, 0, 4, 4, F); B(0, 3, 14, 0, 4, 14, F); B(0, 1, 17, 0, 4, 17, F); B(4, 1, 1, 4, 4, 1, F); B(4, 3, 4, 4, 4, 4, F); B(4, 3, 14, 4, 4, 14, F); B(4, 1, 17, 4, 4, 17, F);
      break;
    case 'BridgeCrossing':
      B(7, 3, 0, 11, 4, 18, NB); B(0, 3, 7, 18, 4, 11, NB); B(8, 5, 0, 10, 7, 18, A); B(0, 5, 8, 18, 7, 10, A);
      B(7, 5, 0, 7, 5, 7, NB); B(7, 5, 11, 7, 5, 18, NB); B(11, 5, 0, 11, 5, 7, NB); B(11, 5, 11, 11, 5, 18, NB); B(0, 5, 7, 7, 5, 7, NB); B(11, 5, 7, 18, 5, 7, NB); B(0, 5, 11, 7, 5, 11, NB); B(11, 5, 11, 18, 5, 11, NB);
      B(7, 2, 0, 11, 2, 5, NB); B(7, 2, 13, 11, 2, 18, NB); B(7, 0, 0, 11, 1, 3, NB); B(7, 0, 15, 11, 1, 18, NB);
      for (let i = 7; i <= 11; i++) for (let j = 0; j <= 2; j++) { D(i, -1, j); D(i, -1, 18 - j); }
      B(0, 2, 7, 5, 2, 11, NB); B(13, 2, 7, 18, 2, 11, NB); B(0, 0, 7, 3, 1, 11, NB); B(15, 0, 7, 18, 1, 11, NB);
      for (let i = 0; i <= 2; i++) for (let j = 7; j <= 11; j++) { D(i, -1, j); D(18 - i, -1, j); }
      break;
    case 'BridgeEndFiller': {
      const r = rng(p.seed);
      for (let i = 0; i <= 4; i++) for (let j = 3; j <= 4; j++) B(i, j, 0, i, j, r.int(8), NB);
      B(0, 5, 0, 0, 5, r.int(8), NB); B(4, 5, 0, 4, 5, r.int(8), NB);
      for (let l = 0; l <= 4; l++) B(l, 2, 0, l, 2, r.int(5), NB);
      for (let l = 0; l <= 4; l++) for (let j = 0; j <= 1; j++) B(l, j, 0, l, j, r.int(3), NB);
      break; }
    case 'RoomCrossing':
      B(0, 0, 0, 6, 1, 6, NB); B(0, 2, 0, 6, 7, 6, A); B(0, 2, 0, 1, 6, 0, NB); B(0, 2, 6, 1, 6, 6, NB); B(5, 2, 0, 6, 6, 0, NB); B(5, 2, 6, 6, 6, 6, NB); B(0, 2, 0, 0, 6, 1, NB); B(0, 2, 5, 0, 6, 6, NB); B(6, 2, 0, 6, 6, 1, NB); B(6, 2, 5, 6, 6, 6, NB);
      B(2, 6, 0, 4, 6, 0, NB); B(2, 5, 0, 4, 5, 0, F); B(2, 6, 6, 4, 6, 6, NB); B(2, 5, 6, 4, 5, 6, F); B(0, 6, 2, 0, 6, 4, NB); B(0, 5, 2, 0, 5, 4, F); B(6, 6, 2, 6, 6, 4, NB); B(6, 5, 2, 6, 5, 4, F);
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) D(i, -1, j);
      break;
    case 'StairsRoom':
      B(0, 0, 0, 6, 1, 6, NB); B(0, 2, 0, 6, 10, 6, A); B(0, 2, 0, 1, 8, 0, NB); B(5, 2, 0, 6, 8, 0, NB); B(0, 2, 1, 0, 8, 6, NB); B(6, 2, 1, 6, 8, 6, NB); B(1, 2, 6, 5, 8, 6, NB);
      B(0, 3, 2, 0, 5, 4, F); B(6, 3, 2, 6, 5, 2, F); B(6, 3, 4, 6, 5, 4, F); P(NB, 5, 2, 5); B(4, 2, 5, 4, 3, 5, NB); B(3, 2, 5, 3, 4, 5, NB); B(2, 2, 5, 2, 5, 5, NB); B(1, 2, 5, 1, 6, 5, NB);
      B(1, 7, 1, 5, 7, 4, NB); B(6, 8, 2, 6, 8, 4, A); B(2, 6, 0, 4, 8, 0, NB); B(2, 5, 0, 4, 5, 0, F);
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) D(i, -1, j);
      break;
    case 'MonsterThrone':
      B(0, 2, 0, 6, 7, 7, A); B(1, 0, 0, 5, 1, 7, NB); B(1, 2, 1, 5, 2, 7, NB); B(1, 3, 2, 5, 3, 7, NB); B(1, 4, 3, 5, 4, 7, NB); B(1, 2, 0, 1, 4, 2, NB); B(5, 2, 0, 5, 4, 2, NB); B(1, 5, 2, 1, 5, 3, NB); B(5, 5, 2, 5, 5, 3, NB); B(0, 5, 3, 0, 5, 8, NB); B(6, 5, 3, 6, 5, 8, NB); B(1, 5, 8, 5, 5, 8, NB);
      P(F, 1, 6, 3); P(F, 5, 6, 3); B(0, 6, 3, 0, 6, 8, F); B(6, 6, 3, 6, 6, 8, F); B(1, 6, 8, 5, 6, 8, F); P(F, 1, 7, 8); B(2, 7, 8, 4, 7, 8, F); P(F, 5, 7, 8); P(F, 2, 8, 8); P(F, 3, 8, 8); P(F, 4, 8, 8);
      jSpawner(c, p, 3, 5, 5, 'blaze');
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) D(i, -1, j);
      break;
    case 'CastleEntrance':
      castleTop(); B(5, 8, 0, 7, 8, 0, F); castleBase();
      B(5, 5, 5, 7, 5, 7, NB); B(6, 1, 6, 6, 4, 6, A); P(NB, 6, 0, 6); P('lava', 6, 5, 6);
      break;
    case 'CastleStalkRoom':
      castleTop();
      for (let k = 0; k <= 6; k++) { const l = k + 4; for (let i = 5; i <= 7; i++) P('nether_brick_stairs[facing=north]', i, 5 + k, l); if (l >= 5 && l <= 8) B(5, 5, l, 7, k + 4, l, NB); else if (l >= 9 && l <= 10) B(5, 8, l, 7, k + 4, l, NB); if (k >= 1) B(5, 6 + k, l, 7, 9 + k, l, A); }
      for (let i = 5; i <= 7; i++) P('nether_brick_stairs[facing=north]', i, 12, 11);
      B(5, 6, 7, 5, 7, 7, F); B(7, 6, 7, 7, 7, 7, F); B(5, 13, 12, 7, 13, 12, A);
      B(2, 5, 2, 3, 5, 3, NB); B(2, 5, 9, 3, 5, 10, NB); B(9, 5, 2, 10, 5, 3, NB); B(9, 5, 9, 10, 5, 10, NB); B(10, 5, 4, 10, 5, 8, NB);
      for (const z of [2, 3, 9, 10]) { P('nether_brick_stairs[facing=west]', 4, 5, z); P('nether_brick_stairs[facing=east]', 8, 5, z); }
      B(3, 4, 4, 4, 4, 8, 'soul_sand'); B(8, 4, 4, 9, 4, 8, 'soul_sand'); B(3, 5, 4, 4, 5, 8, 'nether_wart'); B(8, 5, 4, 9, 5, 8, 'nether_wart');
      castleBase();
      break;
    case 'CastleSmallCorridor':
      small(); B(0, 2, 0, 0, 5, 4, NB); B(4, 2, 0, 4, 5, 4, NB); B(0, 3, 1, 0, 4, 1, F); B(0, 3, 3, 0, 4, 3, F); B(4, 3, 1, 4, 4, 1, F); B(4, 3, 3, 4, 4, 3, F); smallEnd();
      break;
    case 'CastleSmallCorridorCrossing':
      small(); B(0, 2, 0, 0, 5, 0, NB); B(4, 2, 0, 4, 5, 0, NB); B(0, 2, 4, 0, 5, 4, NB); B(4, 2, 4, 4, 5, 4, NB); smallEnd();
      break;
    case 'CastleSmallCorridorLeftTurn':
      small(); B(4, 2, 0, 4, 5, 4, NB); B(4, 3, 1, 4, 4, 1, F); B(4, 3, 3, 4, 4, 3, F); B(0, 2, 0, 0, 5, 0, NB); B(0, 2, 4, 3, 5, 4, NB); B(1, 3, 4, 1, 4, 4, F); B(3, 3, 4, 3, 4, 4, F);
      if (p.chest) jChest(c, p, 3, 2, 3, 'fortress', 5);
      smallEnd(); break;
    case 'CastleSmallCorridorRightTurn':
      small(); B(0, 2, 0, 0, 5, 4, NB); B(0, 3, 1, 0, 4, 1, F); B(0, 3, 3, 0, 4, 3, F); B(4, 2, 0, 4, 5, 0, NB); B(1, 2, 4, 4, 5, 4, NB); B(1, 3, 4, 1, 4, 4, F); B(3, 3, 4, 3, 4, 4, F);
      if (p.chest) jChest(c, p, 1, 2, 3, 'fortress', 5);
      smallEnd(); break;
    case 'CastleCorridorStairs':
      for (let i = 0; i <= 9; i++) { const j = Math.max(1, 7 - i), k = Math.min(Math.max(j + 5, 14 - i), 13);
        B(0, 0, i, 4, j, i, NB); B(1, j + 1, i, 3, k - 1, i, A); if (i <= 6) for (let x = 1; x <= 3; x++) P('nether_brick_stairs[facing=north]', x, j + 1, i);
        B(0, k, i, 4, k, i, NB); B(0, j + 1, i, 0, k - 1, i, NB); B(4, j + 1, i, 4, k - 1, i, NB); if ((i & 1) === 0) { B(0, j + 2, i, 0, j + 3, i, F); B(4, j + 2, i, 4, j + 3, i, F); }
        for (let x = 0; x <= 4; x++) D(x, -1, i); }
      break;
    case 'CastleCorridorTBalcony':
      B(0, 0, 0, 8, 1, 8, NB); B(0, 2, 0, 8, 5, 8, A); B(0, 6, 0, 8, 6, 5, NB); B(0, 2, 0, 2, 5, 0, NB); B(6, 2, 0, 8, 5, 0, NB); B(1, 3, 0, 1, 4, 0, F); B(7, 3, 0, 7, 4, 0, F);
      B(0, 2, 4, 8, 2, 8, NB); B(1, 1, 4, 2, 2, 4, A); B(6, 1, 4, 7, 2, 4, A); B(1, 3, 8, 7, 3, 8, F); P(F, 0, 3, 8); P(F, 8, 3, 8); B(0, 3, 6, 0, 3, 7, F); B(8, 3, 6, 8, 3, 7, F);
      B(0, 3, 4, 0, 5, 5, NB); B(8, 3, 4, 8, 5, 5, NB); B(1, 3, 5, 2, 5, 5, NB); B(6, 3, 5, 7, 5, 5, NB); B(1, 4, 5, 1, 5, 5, F); B(7, 4, 5, 7, 5, 5, F);
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 8; j++) D(j, -1, i);
      break;
  }
}
function fortressPieces(seed, a, b) { const f = fortressAt(seed, a, b); return f ? assembleFortress(seed, f.x - 6, f.z - 6) : null; }
// is (x, y, z) inside one of a fortress's pieces? (where its blazes and wither skeletons spawn, as Java's spawn overrides)
function inFortressPieces(seed, x, y, z) {
  const rx = Math.floor((x >> 4) / FREG), rz = Math.floor((z >> 4) / FREG);
  for (let i = rx - 1; i <= rx + 1; i++) for (let j = rz - 1; j <= rz + 1; j++) { const L = fortressPieces(seed, i, j); if (L) for (const p of L) { const b = p.box; if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return true; } }
  return false;
}
function inStrongholdPieces(seed, x, y, z) {
  for (const [sx, , sz] of strongholdsOf(seed)) { if (Math.abs(sx - x) > 200 || Math.abs(sz - z) > 200) continue;
    for (const p of assembleStronghold(seed, sx - 6, sz - 6)) { const b = p.box; if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return true; } }
  return false;
}

// ===================== jungle temples (JungleTemplePiece) =====================
const JT_SEL = R => R() < 0.4 ? 'cobblestone' : 'mossy_cobblestone';
function jungleTemplePiece(o, G) {
  if (o.jt) return o.jt;
  const r = rng(hash32(o.seed, 5, 5, 4601)), d = jRandDir(r), x = o.x - 8, z = o.z - 8, box = jMakeBox(x, 64, z, d, 12, 10, 15);
  let sum = 0, n = 0; for (let a = box[0]; a <= box[3]; a++) for (let b = box[2]; b <= box[5]; b++) { sum += Math.max(G.column(a, b)[0] + 1, SEA + 1); n++; } // updateAverageGroundHeight
  const avg = Math.round(sum / n); box[1] = avg; box[4] = avg + 9;
  o.jt = { type: 'Jungle', ori: d, box }; return o.jt;
}
function jtPost(c, p) {
  const S = (x0, y0, z0, x1, y1, z1) => jBoxSel(c, p, x0, y0, z0, x1, y1, z1, false, JT_SEL), A = (...a) => jAirBox(c, p, ...a), P = (s, x, y, z) => jPlace(c, p, s, x, y, z);
  S(0, -4, 0, 11, 0, 14); S(2, 1, 2, 9, 2, 2); S(2, 1, 12, 9, 2, 12); S(2, 1, 3, 2, 2, 11); S(9, 1, 3, 9, 2, 11);
  S(1, 3, 1, 10, 6, 1); S(1, 3, 13, 10, 6, 13); S(1, 3, 2, 1, 6, 12); S(10, 3, 2, 10, 6, 12); S(2, 3, 2, 9, 3, 12); S(2, 6, 2, 9, 6, 12); S(3, 7, 3, 8, 7, 11); S(4, 8, 4, 7, 8, 10);
  A(3, 1, 3, 8, 2, 11); A(4, 3, 6, 7, 3, 9); A(2, 4, 2, 9, 5, 12); A(4, 6, 5, 7, 6, 9); A(5, 7, 6, 6, 7, 8); A(5, 1, 2, 6, 2, 2); A(5, 2, 12, 6, 2, 12); A(5, 5, 1, 6, 5, 1); A(5, 5, 13, 6, 5, 13);
  P('air', 1, 5, 5); P('air', 10, 5, 5); P('air', 1, 5, 9); P('air', 10, 5, 9);
  for (let i = 0; i <= 14; i += 14) { S(2, 4, i, 2, 5, i); S(4, 4, i, 4, 5, i); S(7, 4, i, 7, 5, i); S(9, 4, i, 9, 5, i); }
  S(5, 6, 0, 6, 6, 0);
  for (let l = 0; l <= 11; l += 11) { for (let j = 2; j <= 12; j += 2) S(l, 4, j, l, 5, j); S(l, 6, 5, l, 6, 5); S(l, 6, 9, l, 6, 9); }
  S(2, 7, 2, 2, 9, 2); S(9, 7, 2, 9, 9, 2); S(2, 7, 12, 2, 9, 12); S(9, 7, 12, 9, 9, 12); S(4, 9, 4, 4, 9, 4); S(7, 9, 4, 7, 9, 4); S(4, 9, 10, 4, 9, 10); S(7, 9, 10, 7, 9, 10); S(5, 9, 7, 6, 9, 7);
  const st = f => 'cobblestone_stairs[facing=' + f + ']';
  P(st('north'), 5, 9, 6); P(st('north'), 6, 9, 6); P(st('south'), 5, 9, 8); P(st('south'), 6, 9, 8);
  for (let x = 4; x <= 7; x++) P(st('north'), x, 0, 0);
  P(st('north'), 4, 1, 8); P(st('north'), 4, 2, 9); P(st('north'), 4, 3, 10); P(st('north'), 7, 1, 8); P(st('north'), 7, 2, 9); P(st('north'), 7, 3, 10);
  S(4, 1, 9, 4, 1, 9); S(7, 1, 9, 7, 1, 9); S(4, 1, 10, 7, 2, 10); S(5, 4, 5, 6, 4, 5); P(st('east'), 4, 4, 5); P(st('west'), 7, 4, 5);
  for (let k = 0; k < 4; k++) { P(st('south'), 5, -k, 6 + k); P(st('south'), 6, -k, 6 + k); A(5, -k, 7 + k, 6, -k, 9 + k); }
  A(1, -3, 12, 10, -1, 13); A(1, -3, 1, 3, -1, 13); A(1, -3, 1, 9, -1, 5);
  for (let i = 1; i <= 13; i += 2) S(1, -3, i, 1, -2, i);
  for (let j = 2; j <= 12; j += 2) S(1, -1, j, 3, -1, j);
  S(2, -2, 1, 5, -2, 1); S(7, -2, 1, 9, -2, 1); S(6, -3, 1, 6, -3, 1); S(6, -1, 1, 6, -1, 1);
  // the first trap: a tripwire across the stairs' foot, wired to a dispenser in the wall
  P('tripwire_hook[attached=true,facing=east]', 1, -3, 8); P('tripwire_hook[attached=true,facing=west]', 4, -3, 8); P('tripwire[attached=true,east=true,west=true]', 2, -3, 8); P('tripwire[attached=true,east=true,west=true]', 3, -3, 8);
  for (const z of [7, 6, 5, 4, 3, 2, 1]) P('redstone_wire[north=side,south=side]', 5, -3, z);
  P('redstone_wire[east=side,west=side]', 4, -3, 1); P('mossy_cobblestone', 3, -3, 1);
  jDispenser(c, p, 3, -2, 1, 'north');
  P('vine[south=true]', 3, -2, 2);
  // the second: along the corridor to the main chest
  P('tripwire_hook[attached=true,facing=north]', 7, -3, 1); P('tripwire_hook[attached=true,facing=south]', 7, -3, 5);
  for (const z of [2, 3, 4]) P('tripwire[attached=true,north=true,south=true]', 7, -3, z);
  P('redstone_wire[east=side,west=side]', 8, -3, 6); P('redstone_wire[west=side,south=side]', 9, -3, 6); P('redstone_wire[north=side,south=up]', 9, -3, 5); P('mossy_cobblestone', 9, -3, 4); P('redstone_wire[north=side,south=side]', 9, -2, 4);
  jDispenser(c, p, 9, -2, 3, 'west');
  P('vine[east=true]', 8, -1, 3); P('vine[east=true]', 8, -2, 3);
  jChest(c, p, 8, -3, 3, 'jungle_temple', 5);
  for (const [x, y, z] of [[9, -3, 2], [8, -3, 1], [4, -3, 5], [5, -2, 5], [5, -1, 5], [6, -3, 5], [7, -2, 5], [7, -1, 5], [8, -3, 5]]) P('mossy_cobblestone', x, y, z);
  S(9, -1, 1, 9, -1, 5);
  // the lever puzzle: three levers, sticky pistons that pull back the wall in front of the hidden chest
  A(8, -3, 8, 10, -1, 10);
  P('chiseled_stone_bricks', 8, -2, 11); P('chiseled_stone_bricks', 9, -2, 11); P('chiseled_stone_bricks', 10, -2, 11);
  for (const x of [8, 9, 10]) P('lever[face=wall,facing=north]', x, -2, 12);
  S(8, -3, 8, 8, -3, 10); S(10, -3, 8, 10, -3, 10);
  P('mossy_cobblestone', 10, -2, 9); P('redstone_wire[north=side,south=side]', 8, -2, 9); P('redstone_wire[north=side,south=side]', 8, -2, 10); P('redstone_wire[north=side,south=side,east=side,west=side]', 10, -1, 9);
  P('sticky_piston[facing=up]', 9, -2, 8); P('sticky_piston[facing=west]', 10, -2, 8); P('sticky_piston[facing=west]', 10, -1, 8); P('repeater[facing=north]', 10, -2, 10);
  jChest(c, p, 9, -3, 10, 'jungle_temple', 5);
}
function jDispenser(c, p, x, y, z, face) {
  const wx = jWX(p, x, z), wy = jWY(p, y), wz = jWZ(p, x, z); if (!jIn(c, wx, wy, wz) || c.st.get(wx, wy, wz) === BID.dispenser) return false;
  jPlace(c, p, 'dispenser[facing=' + face + ']', x, y, z);
  const da = rollLoot(c.R, 'jungle_dispenser', 1); c.tiles.push({ t: 'dispenser', i: jTl(wx, wy, wz), loot: da.length ? da.map(l => [l[0] % 9, l[1], l[2]]) : [[0, 'arrow', 2 + c.R.int(6)]] });
  return true;
}

// a saved chunk brought up to today's generator: what is still exactly as the old generator made it (its sugar cane, its
// Nether springs and their running lava) becomes what the generator makes now; the chests are compared on the main thread
function fixSaved(m) {
  const B = m.blocks, M = m.meta, fx = m.fx || 0; let changed = 0; const srcs = [];
  const gen = L => { LEGACY = L; try { return genChunk(m.seed, m.cx, m.cz, m.dim, m.exp); } finally { LEGACY = {}; } };
  const chests = r => r.tiles.filter(t => t.t === 'chest').map(t => [t.i, t.loot, t.loot.table || null]);
  // every cell still as the old rules made it takes what the new ones make; what a player changed stays
  const cells = (O, N) => { for (let i = 0; i < B.length; i++) if (B[i] === O.blocks[i] && M[i] === O.meta[i] && (B[i] !== N.blocks[i] || M[i] !== N.meta[i])) { B[i] = N.blocks[i]; M[i] = N.meta[i]; changed++; } };
  if (m.dim === 1) { // 2: the outer islands as Java's; 3: end cities standing on the lowest of their ground, as Java's
    if (Math.hypot(m.cx * 16 + 8, m.cz * 16 + 8) <= 640) return { blocks: B, meta: M, changed, srcs, oldChests: [], newChests: [] };
    const O = gen(fx < 2 ? { endisl: 1, ecy: 1 } : { ecy: 1 }), N = gen({}); cells(O, N);
    return { blocks: B, meta: M, changed, srcs, oldChests: chests(O), newChests: chests(N), addChests: changed ? chests(N).filter(([i]) => !O.tiles.some(t => t.t === 'chest' && t.i === i) && B[i] === N.blocks[i]) : [] };
  }
  const neu = gen({}); let old = null;
  if (fx < 1) { // 1: sugar cane, Nether springs, loot tables
    old = gen({ cane: 1, springs: 1, loot: 1 });
    if (m.dim === 0) for (let i = 0; i < B.length; i++) { if (B[i] === 36 && old.blocks[i] === 36 && neu.blocks[i] !== 36) { B[i] = neu.blocks[i]; M[i] = neu.meta[i]; changed++; } }
    if (m.dim === -1) {
      for (let i = 0; i < B.length; i++) { if (B[i] !== 28) continue;
        if (M[i] !== 0 && neu.blocks[i] !== 28) { B[i] = 0; M[i] = 0; changed++; } // (running lava: it runs again from the sources that stay)
        else if (M[i] === 0 && old.blocks[i] === 28 && neu.blocks[i] !== 28) { B[i] = neu.blocks[i]; M[i] = neu.meta[i]; changed++; } } // (a spring the old count added)
      for (let i = 0; i < B.length; i++) if (B[i] === 28 && M[i] === 0) { const x = i & 15, z = (i >> 4) & 15; if ((x > 0 && B[i - 1] === 0) || (x < 15 && B[i + 1] === 0) || (z > 0 && B[i - 16] === 0) || (z < 15 && B[i + 16] === 0) || (i >= 256 && B[i - 256] === 0)) srcs.push(i); }
    }
  }
  if (m.dim === 0 && fx < 3) cells(gen(fx < 1 ? { cane: 1, springs: 1, loot: 1, drip: 1 } : { drip: 1 }), neu); // 3: dripstone caves as Java's
  return { blocks: B, meta: M, changed, srcs, oldChests: old ? chests(old) : [], newChests: old ? chests(neu) : [] };
}
const tileFor = (id, meta, slot) => HASV[id] ? VT[id * 16 + ((meta >> VSH[id]) & 15)] : FT[id * 4 + slot];
return { rollLoot, isLushCaves, isDripstoneCaves, vanillaState, jMd5, jBiomeKey, jClimateFor, connectsTo, assembleEndCity, setStructs, hasStructs, outpostAt, OREG, oceanSite, TP_KIND, RPREG, ruinedPortalAt, BB, BIOK, caveBiomeAt, SLABS3, SLABS4, STAIRS34, WALLS2, WOOD8, BED_COLORS, bastionAt, BREG, BASTION_KIND, mansionAt, MREG, POT_PLANTS, templeAt, WLOG, isWet, isOceanBio, treasureAt, monumentAt, OCREG, RAIL_ENDS, isRail, railShape, NB, NEWB, CW, CH, SEA, CVOL, MINY, MAXY, CH0, CVOL0, TI, deepFill, noiseCave, ATL, TPR, RT, TOOL, TILES, T, BLOCKS, BID, RTYPE, OPQ, LOP, LEM, SOLID, TINT, FLUID, REPL, FACING, LOGAX, FT, BIOMES, BIO, DIRS, DIR6,
  COLORS, COLKO, VT, VSH, HASV, LEAF, DOOR, BUD, tileFor, candleOf, candleBlock, isRod, emitOf,
  shapes, collide, hash32, rng, makeNoise, endIslandValue, setEndIslT: t => { END_ISL_T = t; END_ISL.clear(); }, makeGen, setGenVersion, makeBiomeMap, JBN, genChunk, strongholdsOf, fixSaved, setLegacy: o => { LEGACY = o || {}; }, inStrongholdPieces, inFortressPieces, assembleStronghold, assembleFortress, assembleMineshaft, endCityAt, villageAt, VREG, outpostAt, OREG, fortressAt, FREG, END_PILLARS, END_PORTAL_Y, NETHER_BIO, growTree, lightChunk, meshChunk, pidx, PW, PA, PH };
};

function workerMain(S) {
  self.onmessage = e => {
    const m = e.data;
    if (m.type === 'fix') { S.setGenVersion(m.gen); const r = S.fixSaved(m); self.postMessage({ type: 'fix', id: m.id, ...r }, [r.blocks.buffer, r.meta.buffer]); return; }
    if (m.type === 'gen') {
      S.setGenVersion(m.gen); const r = S.genChunk(m.seed, m.cx, m.cz, m.dim, m.exp);
      self.postMessage({ type: 'gen', id: m.id, cx: m.cx, cz: m.cz, blocks: r.blocks, meta: r.meta, light: r.light, biome: r.biome, tiles: r.tiles }, [r.blocks.buffer, r.meta.buffer, r.light.buffer, r.biome.buffer]);
    } else if (m.type === 'structs') S.setStructs(m.data);
    else if (m.type === 'mesh') {
      const r = S.meshChunk(m.B, m.M, m.L, m.bio, m.opts);
      const tr = [m.B.buffer, m.M.buffer, m.L.buffer];
      for (const k of ['o', 'c', 't', 'd']) tr.push(r[k].pos.buffer, r[k].uv.buffer, r[k].lt.buffer, r[k].col.buffer, r[k].idx.buffer);
      self.postMessage({ type: 'mesh', id: m.id, cx: m.cx, cz: m.cz, ver: m.ver, o: r.o, c: r.c, t: r.t, d: r.d, B: m.B, M: m.M, L: m.L }, tr);
    }
  };
}
