// app/(dashboard)/page.tsx
// Default home — shows the empty chat state (no chat selected)

import { WelcomeScreen } from "@/components/chat/welcome-screen";

export default function HomePage() {
  return <WelcomeScreen />;
}
