import {Chatbot} from "@/features/Chatbot";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col items-center bg-background font-sans">
      <main className="flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <Chatbot />
      </main>
    </div>
  );
}
