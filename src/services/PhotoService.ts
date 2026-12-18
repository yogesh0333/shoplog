import { Alert } from "react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
export async function getPhoto(camera: boolean) {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
    Alert.alert(
      "Camera access needed",
      "Allow camera access in Settings or choose an existing photo.",
    );
    return;
  }
  const pick = camera
    ? Picker.launchCameraAsync
    : Picker.launchImageLibraryAsync;
  const result = await pick({ mediaTypes: ["images"], quality: 1 });
  if (result.canceled) return;
  const { uri, width, height } = result.assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 1024)
    context.resize(width >= height ? { width: 1024 } : { height: 1024 });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.72,
    base64: true,
  });
  if (!base64) throw new Error("Missing JPEG");
  return "data:image/jpeg;base64," + base64;
}
