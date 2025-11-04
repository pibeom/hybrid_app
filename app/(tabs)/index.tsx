import * as Audio from "expo-av";
import * as Camera from "expo-camera";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import * as ScreenOrientation from "expo-screen-orientation";
import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

export default function WebViewPage() {
  const webviewRef = useRef(null);

  // 🔽 웹뷰로 응답을 보내는 함수
  const sendResponseToWebview = (message) => {
    if (webviewRef.current) {
      // 웹뷰의 JS에서 window.addEventListener('message', ...)로 수신 가능
      webviewRef.current.postMessage(JSON.stringify(message));
    }
  };

  // 🔽 웹뷰로부터 메시지를 수신하고 처리하는 핸들러 (핵심)
  const handleWebViewMessage = async (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log("웹뷰 메시지 수신:", data);

      // 🚨 저장소 접근 요청인지 확인
      if (data.type === "SAVE_FILE_TO_DEVICE") {
        const { fileName, fileContentBase64 } = data.payload;

        if (!fileName || !fileContentBase64) {
          return sendResponseToWebview({
            type: "STORAGE_RESULT",
            success: false,
            error: "파일 이름 또는 Base64 내용이 누락되었습니다.",
          });
        }

        // 1. 저장소 권한 다시 확인 (필수)
        const { status: mediaStatus } =
          await MediaLibrary.requestPermissionsAsync();
        if (mediaStatus !== "granted") {
          return sendResponseToWebview({
            type: "STORAGE_RESULT",
            success: false,
            error: "디바이스 저장소 접근 권한이 거부되었습니다.",
          });
        }

        // 2. 임시 파일 경로 설정 (앱 내부)
        const fileUri = FileSystem.documentDirectory + fileName;

        try {
          // 3. Base64 데이터를 파일로 저장
          await FileSystem.writeAsStringAsync(fileUri, fileContentBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          // 4. 저장된 파일을 공용 미디어 라이브러리(갤러리)에 노출
          const asset = await MediaLibrary.createAssetAsync(fileUri);

          // 5. 웹뷰로 성공 응답 전송
          sendResponseToWebview({
            type: "STORAGE_RESULT",
            success: true,
            message: `${fileName}이(가) 디바이스에 저장되었습니다.`,
            uri: asset.uri,
          });
        } catch (e) {
          console.error("파일 저장 오류:", e);
          sendResponseToWebview({
            type: "STORAGE_RESULT",
            success: false,
            error: `파일 저장 중 오류 발생: ${e.message}`,
          });
        }
      }
    } catch (e) {
      console.warn("웹뷰 메시지 파싱 오류:", e);
    }
  };

  useEffect(() => {
    ScreenOrientation.unlockAsync();

    async function requestPermissions() {
      try {
        // 카메라 마이크 권한 요청
        const { status: cameraStatus } =
          await Camera.requestCameraPermissionsAsync();
        const { status: micStatus } = await Audio.requestPermissionsAsync();

        // 미디어 라이브러리 권한 요청 (저장소 접근을 위해 추가)
        const { status: mediaStatus } =
          await MediaLibrary.requestPermissionsAsync();

        console.log(
          "📸 Camera:",
          cameraStatus,
          "🎤 Mic:",
          micStatus,
          "💾 Media:",
          mediaStatus
        );
      } catch (err) {
        console.warn("권한 요청 중 오류:", err);
      }
    }

    requestPermissions();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={webviewRef}
        source={{ uri: "https://test.huliac.com/camera_test.html" }}
        style={{ flex: 1 }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        originWhitelist={["*"]}
        geolocationEnabled={true}
        allowsFullscreenVideo={true}
        mixedContentMode="always"
        onMessage={handleWebViewMessage} // postMessage 수신 핸들러 연결
        onPermissionRequest={(event) => {
          console.log("🔓 WebView 권한 요청:", event.resources);
          // 웹뷰의 HTML5 미디어(카메라, 마이크) 요청을 승인!
          event.grant(event.resources);
        }}
      />
    </View>
  );
}

// import { Image } from 'expo-image';
// import { Platform, StyleSheet } from 'react-native';

// import { HelloWave } from '@/components/hello-wave';
// import ParallaxScrollView from '@/components/parallax-scroll-view';
// import { ThemedText } from '@/components/themed-text';
// import { ThemedView } from '@/components/themed-view';
// import { Link } from 'expo-router';

// export default function HomeScreen() {
//   return (
//     <ParallaxScrollView
//       headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
//       headerImage={
//         <Image
//           source={require('@/assets/images/partial-react-logo.png')}
//           style={styles.reactLogo}
//         />
//       }>
//       <ThemedView style={styles.titleContainer}>
//         <ThemedText type="title">Welcome!</ThemedText>
//         <HelloWave />y
//       </ThemedView>
//       <ThemedView style={styles.stepContainer}>
//         <ThemedText type="subtitle">Step 1: Try it</ThemedText>
//         <ThemedText>
//           Edit <ThemedText type="defaultSemiBold">app/(tabs)/index.tsx</ThemedText> to see changes.
//           Press{' '}
//           <ThemedText type="defaultSemiBold">
//             {Platform.select({
//               ios: 'cmd + d',
//               android: 'cmd + m',
//               web: 'F12',
//             })}
//           </ThemedText>{' '}
//           to open developer tools.
//         </ThemedText>
//       </ThemedView>
//       <ThemedView style={styles.stepContainer}>
//         <Link href="/modal">
//           <Link.Trigger>
//             <ThemedText type="subtitle">Step 2: Explore</ThemedText>
//           </Link.Trigger>
//           <Link.Preview />
//           <Link.Menu>
//             <Link.MenuAction title="Action" icon="cube" onPress={() => alert('Action pressed')} />
//             <Link.MenuAction
//               title="Share"
//               icon="square.and.arrow.up"
//               onPress={() => alert('Share pressed')}
//             />
//             <Link.Menu title="More" icon="ellipsis">
//               <Link.MenuAction
//                 title="Delete"
//                 icon="trash"
//                 destructive
//                 onPress={() => alert('Delete pressed')}
//               />
//             </Link.Menu>
//           </Link.Menu>
//         </Link>

//         <ThemedText>
//           {`Tap the Explore tab to learn more about what's included in this starter app.`}
//         </ThemedText>
//       </ThemedView>
//       <ThemedView style={styles.stepContainer}>
//         <ThemedText type="subtitle">Step 3: Get a fresh start</ThemedText>
//         <ThemedText>
//           {`When you're ready, run `}
//           <ThemedText type="defaultSemiBold">npm run reset-project</ThemedText> to get a fresh{' '}
//           <ThemedText type="defaultSemiBold">app</ThemedText> directory. This will move the current{' '}
//           <ThemedText type="defaultSemiBold">app</ThemedText> to{' '}
//           <ThemedText type="defaultSemiBold">app-example</ThemedText>.
//         </ThemedText>
//       </ThemedView>
//     </ParallaxScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   titleContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   stepContainer: {
//     gap: 8,
//     marginBottom: 8,
//   },
//   reactLogo: {
//     height: 178,
//     width: 290,
//     bottom: 0,
//     left: 0,
//     position: 'absolute',
//   },
// });
