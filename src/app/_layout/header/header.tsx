import type { getSession } from "@/auth/server";
import { HydrateClient, orpc, prefetchAsync } from "@/orpc/server";
import { cn } from "@/utils/cn";
import { LeftNav, RightNav } from "./navs/navs";

interface HeaderProps {
  className: string;
  session: Awaited<ReturnType<typeof getSession>>;
}

export const Header = async ({ className, session }: HeaderProps) => {
  if (session?.user?.id) {
    await prefetchAsync(orpc.ranking.pp.getRankByUserId.queryOptions({ input: session.user.id }));
  }

  return (
    <HydrateClient>
      <header id="header" className={cn("relative border-b border-white/10 bg-header-background/95 shadow-lg shadow-black/10 backdrop-blur-md after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-primary/60 after:to-transparent", className)}>
        <nav className="mx-3 flex h-full items-center justify-between md:mx-8 lg:mx-32">
          <LeftNav />
          <RightNav />
        </nav>
      </header>
    </HydrateClient>
  );
};
