const Groq = require("groq-sdk").default;

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  throw new Error("Missing GROQ_API_KEY environment variable.");
}

const groq = new Groq({
  apiKey,
});

async function testGroq() {
  try {
    console.log("🧪 Testing Groq API connection...\n");
    
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: "Say 'Groq is working!' in exactly those words.",
        },
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.5,
      max_tokens: 50,
    });

    const response = completion.choices[0]?.message?.content;
    
    console.log("✅ SUCCESS! Groq API is working!\n");
    console.log("📝 Response:", response);
    console.log("\n📊 Stats:");
    console.log(`   - Tokens: ${completion.usage?.total_tokens}`);
    console.log(`   - Model: ${completion.model}`);
    
  } catch (error) {
    console.error("\n❌ ERROR:", error.message);
  }
}

testGroq();
