import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";

export const metadata: Metadata = {
  title: "PrepMate AI — Prepare Smarter. Practice Better. Get Placement Ready.",
  description:
    "Your personal AI-powered workspace to organize learning, master coding, practice interviews, and track your placement journey.",
};

export default function HomePage() {
  return <Landing />;
}
