// Load environment variables from .env file
require('dotenv').config();

export default {
  expo: {
    name: "Remi",
    slug: "Remi",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/Remi_logo.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/Remi_logo.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/Remi_logo.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false
    },
    web: {
      favicon: "./assets/Remi_logo.png"
    },
    extra: {
      openaiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
    },
  },
};

