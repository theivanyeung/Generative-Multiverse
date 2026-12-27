// Worlds are data. Adding one should never need new engine code.
export const forest = {
  id: "forest-fire",
  size: 60,
  neighbours: 4, // fire passes up, down, left and right, never diagonally
};

export const diagonal = { ...forest, id: "diagonal-spread", neighbours: 8 };
