function lin(v: number) {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function C(hex: number, mul = 1): number[] {
  return [lin((hex >> 16) & 255) * mul, lin((hex >> 8) & 255) * mul, lin(hex & 255) * mul];
}

export function mixC(a: number[], b: number[], t: number): number[] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function mulC(a: number[], k: number): number[] {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export const COL = {
  grass: C(0x6f9c3e), grassB: C(0x628c36), grassD: C(0x46672a),
  earth: C(0x5a4330), earthD: C(0x3e2d20),
  stone: C(0x8d897b), stoneD: C(0x615e54), stoneL: C(0xb2ac99),
  plaster: C(0xd6c6a0), plasterD: C(0xb3a17e),
  wood: C(0x6d4c30), woodD: C(0x4a3220), woodL: C(0x8e6842),
  roof: C(0x5b4a41), roofD: C(0x3f322c), roofL: C(0x755e50),
  asphalt: C(0x42454a), asphaltD: C(0x33363a), line: C(0xd6b45a),
  iron: C(0x3c4047), ironL: C(0x6c727c),
  stem: C(0x5a8a34), leaf: C(0x4f7c2e), leafD: C(0x3a5e22), leafL: C(0x74a544),
  peaHead: C(0x86c84a), peaDark: C(0x558d2c), pea: C(0x9ad65a),
  ice: C(0x9fe0ff), iceDeep: C(0x5fb8e8), cherry: C(0xd8323a), cherryD: C(0x8f1d22),
  potato: C(0xc08c52), potatoD: C(0x8a5f33),
  petal: C(0xe9b43c), petalL: C(0xf4ce60), center: C(0x7b4f28), centerL: C(0x94653a),
  sun: C(0xffcf4a), sunHot: C(0xffeda0),
  window: C(0xffbb62), windowGlow: 0xffa850,
  skin: C(0x9fb08a), skinD: C(0x76875f), skinL: C(0xb9c6a2), mouth: C(0x3a1a18),
  shirt: C(0x5c4a3c), shirtD: C(0x46372c), shirtL: C(0xd8d0b8),
  trouser: C(0x3c4660), trouserD: C(0x2b3448),
  shoe: C(0x2a2420), tie: C(0xb0282a), eye: C(0xe8e2c8), pupil: C(0x15130f), hair: C(0x5b5040),
  white: C(0xf2ead6),
  bone: C(0xe6ddc4), boneD: C(0xb4aa8e),
  dog: C(0x8a7058), dogD: C(0x5e4a3a),
  robe: C(0x3a2e4e), robeD: C(0x241b33),
  mushStem: C(0xd8d0b8), mushSpot: C(0xfff4e0), spore: C(0xc8a0ff), fume: C(0xb48ce0),
  charm: C(0xff7ad8), doom: C(0x8a4ad0), necro: C(0x7ef29a),
  linen: C(0xd9c9a2), linenD: C(0xb7a47a), linenDD: C(0x8c7a55),
  sand: C(0xd8b878), sandL: C(0xf0d9a0), sandD: C(0xa9854f),
  gold: C(0xe8b04a), goldD: C(0xa87a22), teal: C(0x3e8e8a), tealD: C(0x26605e),
  ember: C(0xffb050),
  kernel: C(0xf2c94c), butter: C(0xffe08a), cabbage: C(0x7fb84a), melon: C(0x5e9b3a),
  water: C(0x3f9ec6), waterD: C(0x1f6f96), waterL: C(0x6cc6df), foam: C(0xe8f6f4),
};
