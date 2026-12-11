// MP4 export (H.264/VP9 via the browser's WebCodecs) using mediabunny. 1280x720 at 30 fps by default.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, getFirstEncodableVideoCodec, QUALITY_HIGH } from "mediabunny";
import { draw } from "./draw";
import { frameAt } from "./blend";

export const BOIL_RATE = 12; // line-wobble changes per second

export async function exportMp4({ frames, fps, smooth, outFps = 30, width = 1280, height = 720, onProgress }) {
  const format = new Mp4OutputFormat();
  const codec = await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(), { width, height });
  if (!codec) throw new Error("This browser cannot encode MP4. Use a recent Chrome or Edge.");

  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.scale(width / 800, height / 450);

  const output = new Output({ format, target: new BufferTarget() });
  const source = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: outFps });
  await output.start();

  const count = Math.max(1, Math.round((frames.length / fps) * outFps));
  for (let k = 0; k < count; k++) {
    const pos = Math.min(frames.length - 1, (k * fps) / outFps);
    draw(ctx, frameAt(frames, pos, smooth), 0, Math.floor((k / outFps) * BOIL_RATE));
    await source.add(k / outFps, 1 / outFps);
    onProgress?.(k + 1, count);
  }
  source.close();
  await output.finalize();
  return new Blob([output.target.buffer], { type: "video/mp4" });
}
