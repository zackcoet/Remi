// Temporarily disabled to avoid bundler errors with openai/realtime import
// Will be replaced with fetch-based implementation

// import Constants from "expo-constants";
// import { RealtimeClient } from "openai/realtime";

const createClient = () => {
  // TODO: Implement using fetch instead of openai/realtime
  throw new Error("RealtimeClient is not yet implemented with fetch");
  
  // const client = new RealtimeClient({
  //   apiKey: Constants.expoConfig.extra.openaiKey,
  //   model: "gpt-4o-realtime-preview",
  // });

  // return client;
};

export default createClient;

