import Constants from "expo-constants";
import { RealtimeClient } from "openai/realtime";

const createClient = () => {
  const client = new RealtimeClient({
    apiKey: Constants.expoConfig.extra.openaiKey,
    model: "gpt-4o-realtime-preview",
  });

  return client;
};

export default createClient;

