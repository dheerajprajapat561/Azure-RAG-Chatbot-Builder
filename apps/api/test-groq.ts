// Quick test to verify your Groq API key works
import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function testGroqConnection() {
  try {
    console.log("🧪 Testing Groq API connection...");
    console.log(`📍 Using model: ${process.env.GROQ_MODEL}`);
    
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: "Say 'Hello! Groq is working perfectly!' in exactly those words.",
        },
      ],
      model: process.env.GROQ_MODEL || "llama-3.1-70b-versatile",
      temperature: 0.5,
      max_tokens: 50,
    });

    const response = completion.choices[0]?.message?.content;
    
    console.log("\n✅ SUCCESS! Groq API is working!\n");
    console.log("📝 Response:", response);
    console.log("\n📊 Stats:");
    console.log(`   - Tokens used: ${completion.usage?.total_tokens}`);
    console.log(`   - Model: ${completion.model}`);
    console.log(`   - Finish reason: ${completion.choices[0]?.finish_reason}`);
    
  } catch (error: any) {
    console.error("\n❌ ERROR: Groq API test failed!\n");
    console.error("Error message:", error.message);
    
    if (error.status === 401) {
      console.error("\n🔑 Your API key might be invalid. Please check:");
      console.error("   1. Copy the key again from https://console.groq.com");
      console.error("   2. Make sure it starts with 'gsk_'");
      console.error("   3. Update .env file with the correct key");
    }
  }
}

testGroqConnection();
