// prisma/seed.ts
// Run: npm run db:seed
// Creates a demo user and sample chats for local development

import { PrismaClient, MessageRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create demo user
  const hashedPassword = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      name: "Demo User",
      email: "demo@example.com",
      password: hashedPassword,
      image: "https://ui-avatars.com/api/?name=Demo+User&background=10a37f&color=fff",
    },
  });

  console.log(`✅ Created user: ${user.email}`);

  // Create sample chats
  const chatData = [
    {
      title: "How does React's useEffect work?",
      messages: [
        {
          role: MessageRole.user,
          content: "Can you explain how React's useEffect hook works? I'm confused about the dependency array.",
        },
        {
          role: MessageRole.assistant,
          content: `Great question! \`useEffect\` is one of React's most important hooks. Here's a breakdown:\n\n## What is useEffect?\n\n\`useEffect\` lets you perform **side effects** in function components — things like:\n- Fetching data from an API\n- Setting up subscriptions or event listeners\n- Directly manipulating the DOM\n- Starting timers\n\n## The Dependency Array\n\nThe second argument to \`useEffect\` controls *when* the effect runs:\n\n\`\`\`jsx\n// Runs after EVERY render\nuseEffect(() => {\n  console.log('runs every time');\n});\n\n// Runs ONCE on mount (empty array)\nuseEffect(() => {\n  console.log('runs once on mount');\n}, []);\n\n// Runs when 'count' changes\nuseEffect(() => {\n  console.log('count changed:', count);\n}, [count]);\n\`\`\`\n\n## Cleanup Function\n\nYou can return a cleanup function to avoid memory leaks:\n\n\`\`\`jsx\nuseEffect(() => {\n  const subscription = someAPI.subscribe();\n  return () => {\n    // This runs before the next effect, or on unmount\n    subscription.unsubscribe();\n  };\n}, []);\n\`\`\`\n\nThe key rule: **always include every reactive value used inside the effect in the dependency array**.`,
        },
      ],
    },
    {
      title: "Python data processing script",
      messages: [
        {
          role: MessageRole.user,
          content: "Write me a Python script that reads a CSV file and outputs the top 5 rows sorted by a numeric column.",
        },
        {
          role: MessageRole.assistant,
          content: `Here's a clean Python script using \`pandas\`:\n\n\`\`\`python\nimport pandas as pd\nimport sys\nfrom pathlib import Path\n\ndef get_top_rows(\n    file_path: str,\n    sort_column: str,\n    n: int = 5,\n    ascending: bool = False\n) -> pd.DataFrame:\n    """\n    Read a CSV file and return the top N rows sorted by a column.\n    \n    Args:\n        file_path: Path to the CSV file\n        sort_column: Column name to sort by\n        n: Number of rows to return (default: 5)\n        ascending: Sort order (default: False = highest first)\n    \"\"\"\n    path = Path(file_path)\n    if not path.exists():\n        raise FileNotFoundError(f"File not found: {file_path}")\n    \n    df = pd.read_csv(path)\n    \n    if sort_column not in df.columns:\n        available = ', '.join(df.columns.tolist())\n        raise ValueError(\n            f"Column '{sort_column}' not found.\\nAvailable: {available}"\n        )\n    \n    return df.sort_values(sort_column, ascending=ascending).head(n)\n\n\nif __name__ == "__main__":\n    if len(sys.argv) < 3:\n        print("Usage: python script.py <file.csv> <column_name> [n] [asc]")\n        sys.exit(1)\n    \n    file = sys.argv[1]\n    column = sys.argv[2]\n    n = int(sys.argv[3]) if len(sys.argv) > 3 else 5\n    asc = sys.argv[4].lower() == "true" if len(sys.argv) > 4 else False\n    \n    result = get_top_rows(file, column, n, asc)\n    print(f"\\nTop {n} rows by '{column}':")\n    print(result.to_string(index=False))\n\`\`\`\n\n**Usage:**\n\`\`\`bash\npip install pandas\npython script.py data.csv price 10\n\`\`\`\n\nThis will output the top 10 rows sorted by the \`price\` column in descending order.`,
        },
      ],
    },
  ];

  for (const chatInfo of chatData) {
    const chat = await prisma.chat.create({
      data: {
        userId: user.id,
        title: chatInfo.title,
        model: "gpt-4o",
        lastMsgAt: new Date(),
      },
    });

    for (const msg of chatInfo.messages) {
      await prisma.message.create({
        data: {
          chatId: chat.id,
          role: msg.role,
          content: msg.content,
          model: "gpt-4o",
        },
      });
    }

    console.log(`✅ Created chat: "${chatInfo.title}"`);
  }

  console.log("\n🎉 Seed complete!");
  console.log("   Login with: demo@example.com / password123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
