// Hand-made sample scene so 3D mode can be tried and tested without any AI call.
const CAPTIONS = ["A quiet street at sunset", "A car drives by", "Something appears in the sky", "A UFO hovers over the street"];

export function sampleFrames3d(n = 10) {
  return Array.from({ length: n }, (_, k) => {
    const t = k / (n - 1);
    return {
      sky: "sunset",
      caption: CAPTIONS[Math.min(CAPTIONS.length - 1, Math.floor(t * CAPTIONS.length))],
      camera: { pos: [-2 + 6 * t, 5 - t, 22 - 4 * t], look: [0, 2 + 2 * t, 0], fov: 45 },
      objects: [
        { id: "mountain", model: "mountain", pos: [-10, 0, -45], scale: 2 },
        { id: "road", model: "road", pos: [0, 0, 2] },
        { id: "house", model: "house", pos: [-9, 0, -6], ry: -90, color: "#e8d9b5" },
        { id: "tree", model: "tree", pos: [11, 0, -7], scale: 1.3 },
        { id: "car", model: "car", pos: [-24 + 48 * t, 0, 2], color: "#c0392b" },
        { id: "ufo", model: "ufo", pos: [6, 34 - 26 * t, -6], ry: 600 * t },
      ],
    };
  });
}
