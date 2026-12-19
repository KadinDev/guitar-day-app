import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
// Call only after the user selects a photo. No original camera image is uploaded.
export async function prepareAvatar(
  uri: string,
  width: number,
  height: number,
) {
  if (width <= 0 || height <= 0 || width * height > 40000000)
    throw new Error("Choose a smaller image.");
  const side = Math.min(width, height);
  const context = ImageManipulator.manipulate(uri);
  context
    .crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: 256, height: 256 });
  const image = await context.renderAsync();
  try {
    const result = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.75,
    });
    const file = new File(result.uri);
    if (file.size > 102400) {
      file.delete();
      throw new Error("Choose a simpler or smaller image.");
    }
    return result.uri;
  } finally {
    image.release();
    context.release();
  }
}
