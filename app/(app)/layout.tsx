import HomeApp from "@/components/home/home-app";

// Every public page shares the same interactive portal; it stays mounted while moving between pages.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <HomeApp>{children}</HomeApp>;
}
