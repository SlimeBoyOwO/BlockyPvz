// Almanac copy and zombie counter references. Stats are read from the live
// plant/zombie definitions and wave threat table, so only prose lives here.

export const PLANT_ABOUT: Record<string, string> = {
  boomerang: 'Whirls a returning blade that slices through several zombies in a line before flying back.',
  sniper: 'Long-range precision shooter. Its fast piercing pea deals 400 damage, then 30% less to each zombie after the first, with a red laser sight before every shot.',
  bean: 'A one-bite trap. When eaten it releases a stunning cloud that deals 1800 damage and lingers for eight seconds.',
  stack: 'Builds up to five pods on one tile. Each pod adds one more pea to every volley.',
  split: 'Twin-headed shooter that fires forward and backward, sometimes hitting both directions in the same burst.',
  frostmelon: 'An icy melon-pult whose splash freezes and slows zombies and snuffs out torches.',
  reed: 'Calls down chain lightning that jumps through up to four zombies and ignores screen doors.',
  pea: 'The dependable starter. Fires a single pea down its lane whenever a zombie steps into view.',
  sun: 'Banks sunlight for the garden, dropping 25 sun at a steady pace. Keep it behind the front line.',
  wall: 'A stubborn barricade that soaks up bites. Cheap enough to buy a lane the time it needs.',
  potato: 'Needs 12 seconds to arm. Once its light rises, the next zombie to step on it is blown away for 1800 damage.',
  ice: 'Free instant freeze. The first zombie to touch it, and everything close by, is locked in ice for ten seconds.',
  cherry: 'Fuse-lit area bomb. After a short countdown it clears a wide circle for 1800 damage.',
  repeater: 'Twin-barrel upgrade to the Peashooter. Each volley fires two peas in quick succession.',
  snowpea: 'Fires frosty peas that chill zombies, slowing their movement and snuffing out torches.',
  chomp: 'Devours the first zombie within reach, armored or not, then chews for 18 seconds while defenseless.',
  sunshroom: 'A cheap sun producer that starts small, then grows after 45 seconds to make 25 sun instead of 15.',
  puff: 'Free, short-range spore shooter. Great value for early waves and filling spare tiles.',
  fume: 'Sprays a long cloud down its lane that damages every zombie and gravestone, even through shields.',
  scare: 'Hides whenever a zombie comes within two tiles, then pops back up and fires spores when the lane is safe.',
  sweet: 'Pulls zombies from neighboring lanes into its own row and pins them there while it is being eaten.',
  hypno: 'Mind-control on a stem. Any zombie that eats it is charmed and walks back to fight the horde.',
  icebomb: 'Flash-freezes every zombie on the lawn and snuffs torches. Submerged divers are chilled too.',
  doom: 'A huge one-shot blast. After a 1.5-second fuse it deals 3000 damage in a wide radius and leaves a 3x3 crater for five minutes.',
  gravebuster: 'Slowly eats the gravestone underneath it. Removes the grave, then vanishes.',
  dragon: 'Short-range flame bloom that scorches every zombie in the three lanes directly ahead.',
  coconut: 'Tap it to fire a heavy coconut with a 15-second reload. Deals 1500 damage to the target and 750 splash in a 3x3 area.',
  spike: 'Unbitable ground spikes that hurt zombies walking over them. Rolling barrels destroy them on contact.',
  steelspike: 'Armored ground spikes that deal double damage and survive up to nine rolling barrels.',
  bonk: 'A rapid melee fighter that punches zombies and gravestones in front of it every 0.3 seconds.',
  cabbage: 'Lobs cabbages in an arc over obstacles to hit the first target in its lane.',
  kernel: 'Lobs kernels; one in four is butter that deals extra damage and stuns the target for 4.5 seconds.',
  melon: 'Lobs a heavy melon that deals 80 damage and splashes 40 damage around the impact.',
  gatling: 'Fires a four-pea burst every 1.45 seconds. Expensive, but a powerhouse in a defended lane.',
  lily: 'Turns an empty pool tile into plantable ground. Only water plants can enter open water.',
  squash: 'Leaps at a nearby zombie and crushes it for 1800 damage, then is consumed.',
  threepeater: 'Every volley sends one pea down its own lane and one down each neighboring lane.',
  tallnut: 'A towering eight-thousand-health wall. Also stops pole vaulters, pogo riders and dolphins.',
  kelp: 'Drags the first zombie in its water tile or adjacent tiles under, destroying it outright. One use.',
  jalapeno: 'After a one-second fuse it burns every zombie in its entire row for 1800 damage and melts ice trails.',
  torchwood: 'Ignites peas passing through it, doubling their damage and adding a burning splash; it melts snow peas.',
  seashroom: 'A free spore shooter that can be planted straight onto open water. Short range but very cheap.',
  plantern: 'Lights up nearby water, exposing hidden divers so they can be targeted.',
  cactus: 'Fires high-speed needles that pierce straight through an entire line of zombies.',
  blover: 'One gust blows every airborne zombie off the field and clears night fog for 30 seconds.',
  starfruit: 'Fires five star bullets in a cross pattern, covering lanes in several directions at once.',
  pumpkin: 'Layered over another plant as a 4000-health shell that absorbs bites before the plant inside.',
  magnemush: 'Pulls metal helmets and shields off nearby zombies, yanks pogo sticks away, steals ladders whether carried or propped on plants, and rips umbrellas from umbrella gentlemen, then needs time to digest.',
  umbrella: 'Its canopy fans away airborne zombies and swats basketballs within a 5x5 area.',
  garlic: 'Any zombie that bites it is shuffled into an adjacent lane, buying time for the rest of the garden.',
  flowerpot: 'Required to plant on roof tiles. Every roof plant must sit in a flower pot.',
};

export interface ZombieAlmanacEntry {
  name: string;
  desc: string;
  /** Plant ids that counter this zombie. */
  weak: string[];
}

export const ZOMBIE_ABOUT: Record<string, ZombieAlmanacEntry> = {
  slab: {
    name: 'SANDSTONE SLAB',
    desc: 'A heavy slab of sandstone carried as living cover. Slabs arrive in connected lane-spanning formations.',
    weak: ['fume', 'melon', 'jalapeno'],
  },
  piano: {
    name: 'PIANO ZOMBIE',
    desc: 'A slow pianist pushing an upright that crushes plants. Its music makes nearby zombies dance and shuffle lanes.',
    weak: ['sniper', 'spike', 'squash'],
  },
  flock: {
    name: 'FLOCK KEEPER',
    desc: 'A chicken keeper. The first hit releases fast little chicks into the neighboring lanes.',
    weak: ['melon', 'fume', 'jalapeno'],
  },
  chick: {
    name: 'CHICK',
    desc: 'A tiny, quick chicken released by the flock keeper. Low health, but easy to slip past defenses.',
    weak: ['spike', 'melon', 'fume'],
  },
  miner: {
    name: 'MINER',
    desc: 'Tunnels under the lawn to the far side, pops up stunned, then walks back through the garden from behind.',
    weak: ['squash', 'chomp', 'spike'],
  },
  bull: {
    name: 'BULL RIDER',
    desc: 'A charging bull carrying an imp. Throws the imp over the first plant it meets, then slows down.',
    weak: ['spike', 'squash', 'snowpea'],
  },
  revolver: {
    name: 'GUNSLINGER',
    desc: 'A cigar-chomping gunslinger in a wide sombrero and striped serape. Every ten seconds it stops to mark up to eight plants with red crosshairs, then after five seconds fires at them one per second for 150 damage each.',
    weak: ['coconut', 'sniper', 'tallnut'],
  },
  carthelm: {
    name: 'CART HELMET',
    desc: 'A bucket-hat bruiser wearing a heavy mine cart as armor.',
    weak: ['magnemush', 'squash', 'cherry'],
  },
  pirate: {
    name: 'PIRATE BOARDER',
    desc: 'Swings onto your ship from across the water; one in ten misses the jump and falls into the sea.',
    weak: ['spike', 'snowpea', 'coconut'],
  },
  gull: {
    name: 'SEAGULL',
    desc: 'A seagull mount that flies low over the deck, ignoring ground spikes.',
    weak: ['blover', 'umbrella', 'snowpea'],
  },
  impcannon: {
    name: 'IMP CANNON',
    desc: 'Stays out on the open sea and lobs imps onto your ship with a cannon.',
    weak: ['blover', 'umbrella', 'coconut'],
  },
  barrel: {
    name: 'ROLLING BARREL',
    desc: 'Rolls a 600-health barrel ahead as a shield. When the barrel breaks, imps spring into adjacent lanes.',
    weak: ['spike', 'steelspike', 'coconut'],
  },
  imp: {
    name: 'IMP',
    desc: 'A small, quick imp launched over your defenses. Blover and Umbrella Leaf blow it out of the air.',
    weak: ['blover', 'umbrella', 'squash'],
  },
  barrelhelm: {
    name: 'BARREL HELMET',
    desc: 'A sturdy zombie wearing a heavy oak barrel as a helmet.',
    weak: ['magnemush', 'squash', 'jalapeno'],
  },
  giant: {
    name: 'GIANT',
    desc: 'A towering giant that smashes plants to dust instead of eating them. Very high health.',
    weak: ['hypno', 'chomp', 'squash'],
  },
  dolphin: {
    name: 'DOLPHIN RIDER',
    desc: 'Rides a mechanical dolphin across the pool and leaps over the first plant it meets. Tall-nut stops the jump.',
    weak: ['kelp', 'tallnut', 'snowpea'],
  },
  diver: {
    name: 'DIVER',
    desc: 'Swims submerged and unseen until it attacks. Plantern reveals it; kelp and jalapeno still reach it.',
    weak: ['kelp', 'plantern', 'jalapeno'],
  },
  brickhelm: {
    name: 'BRICK HELMET',
    desc: 'A brick-helmeted zombie; its heavy masonry headgear absorbs a lot of damage.',
    weak: ['magnemush', 'squash', 'coconut'],
  },
  icecar: {
    name: 'ICE CRAWLER',
    desc: 'An ice crawler that flattens plants in its path and leaves frozen ground behind. Jalapeno melts the trail.',
    weak: ['jalapeno', 'potato', 'squash'],
  },
  basic: {
    name: 'BASIC ZOMBIE',
    desc: 'An ordinary walker. Slow, unarmored and easy to stop with a steady stream of peas.',
    weak: ['potato', 'squash', 'chomp'],
  },
  cone: {
    name: 'CONEHEAD',
    desc: 'Wears a traffic cone that soaks up 370 extra damage before the zombie is exposed.',
    weak: ['cabbage', 'melon', 'squash'],
  },
  bucket: {
    name: 'BUCKETHEAD',
    desc: 'A metal bucket adds 1100 armor. Magnet-shroom can pull it right off.',
    weak: ['magnemush', 'squash', 'coconut'],
  },
  pole: {
    name: 'POLE VAULTER',
    desc: 'Runs in and vaults over the first plant in its lane, then limps on at reduced speed. Tall-nut blocks it.',
    weak: ['tallnut', 'squash', 'melon'],
  },
  torch: {
    name: 'TORCH BEARER',
    desc: 'Its torch incinerates any plant it bites in one chomp. Ice attacks and Ice-shroom extinguish it.',
    weak: ['icebomb', 'snowpea', 'frostmelon'],
  },
  paper: {
    name: 'NEWSPAPER ZOMBIE',
    desc: 'Holds a newspaper as a frontal shield. Tearing it away sends the zombie into a fast rage.',
    weak: ['fume', 'kernel', 'melon'],
  },
  door: {
    name: 'SCREEN DOOR ZOMBIE',
    desc: 'Carries a screen door that blocks straight shots from the front. Lobbed shots and fume go around or through it.',
    weak: ['fume', 'cabbage', 'melon'],
  },
  football: {
    name: 'FOOTBALL ZOMBIE',
    desc: 'Fast and heavily padded with a 900-health helmet. Magnet-shroom strips the helmet clean off.',
    weak: ['magnemush', 'tallnut', 'squash'],
  },
  skeleton: {
    name: 'SKELETON',
    desc: 'A fast, brittle skeleton raised from the graveyard. Low health but quick on its feet.',
    weak: ['spike', 'puff', 'squash'],
  },
  dog: {
    name: 'JACKAL',
    desc: 'A jackal handler that stops to throw bones at plants from a distance.',
    weak: ['spike', 'kernel', 'sniper'],
  },
  necro: {
    name: 'NECROMANCER',
    desc: 'Stays near gravestones and raises skeletons and walkers from them. Grave Buster cuts off its supply.',
    weak: ['gravebuster', 'sniper', 'coconut'],
  },
  dancer: {
    name: 'DANCER',
    desc: 'Breaks into a dance that summons backup dancers and shuffles the whole group between lanes.',
    weak: ['sniper', 'melon', 'squash'],
  },
  backup: {
    name: 'BACKUP DANCER',
    desc: 'A summoned backup dancer that mirrors its leader across the lanes. Only appears alongside a dancer.',
    weak: ['spike', 'fume', 'melon'],
  },
  ra: {
    name: 'SUN THIEF',
    desc: 'Carries a sun staff that steals sun from the lawn. Returns what it stole when defeated.',
    weak: ['sniper', 'squash', 'chomp'],
  },
  pharaoh: {
    name: 'PHARAOH',
    desc: 'A mummified pharaoh behind a golden mask with 1600 armor.',
    weak: ['squash', 'chomp', 'jalapeno'],
  },
  balloon: {
    name: 'BALLOON ZOMBIE',
    desc: 'Floats over your plants at double speed. Pop the balloon to ground it and halve its speed.',
    weak: ['blover', 'umbrella', 'cactus'],
  },
  clown: {
    name: 'JESTER',
    desc: 'Carries a jack-in-the-box that explodes after a random 10-35 seconds or upon reaching your house, wrecking a 3x3 area.',
    weak: ['sniper', 'coconut', 'icebomb'],
  },
  pogo: {
    name: 'POGO ZOMBIE',
    desc: 'Bounces across the lawn and vaults over plants. Tall-nut blocks it; Magnet-shroom steals the pogo stick.',
    weak: ['magnemush', 'tallnut', 'snowpea'],
  },
  knight: {
    name: 'KNIGHT',
    desc: 'A heavily armored knight with a 2000-health helm. Slow, but very hard to bring down.',
    weak: ['magnemush', 'squash', 'chomp'],
  },
  joust: {
    name: 'JOUST LANCER',
    desc: 'A lance rider at high speed. The first plant it hits is crushed and the knight is thrown clear.',
    weak: ['tallnut', 'magnemush', 'squash'],
  },
  ladder: {
    name: 'LADDER ZOMBIE',
    desc: 'Carries a ladder as a shield, then props it on any plant with over 1800 health so walkers climb over it.',
    weak: ['magnemush', 'melon', 'cabbage', 'fume'],
  },
  bungee: {
    name: 'BUNGEE ZOMBIE',
    desc: 'Drops from the sky onto a random plant and yanks it away after five seconds. Umbrella Leaf blocks the grab.',
    weak: ['umbrella', 'blover', 'coconut'],
  },
  basketball: {
    name: 'BASKETBALL CART',
    desc: 'Parks near the house and lobs 35 basketballs at your rearmost plant, then drives down the lane crushing everything.',
    weak: ['umbrella', 'coconut', 'sniper'],
  },
  gentleman: {
    name: 'UMBRELLA GENTLEMAN',
    desc: 'A dapper zombie whose umbrella swats lobbed shots for itself and nearby allies. Straight shooters ignore it.',
    weak: ['magnemush', 'gatling', 'repeater', 'fume'],
  },
};
