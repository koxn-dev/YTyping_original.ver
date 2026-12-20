import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/ui/button";
import { cn } from "@/utils/cn";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { LEFT_LINKS, LEFT_MENU_LINK_ITEMS } from "./menu-items";

export const SiteLogo = () => {
  const isHome = usePathname() === "/";
  return (
    <Link
      href="/"
      onClick={() => {
        if (isHome) {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
      }}
      className="group flex h-9 items-center gap-2 px-2 font-bold tracking-[0.12em] text-header-foreground transition-colors duration-200 hover:bg-secondary/30"
    >
      <span className="flex size-6 items-center justify-center border border-[#ff963f] bg-[#ff963f]/10 text-xs font-black text-[#ff963f]">F</span>
      <span className="text-[15px] font-black">FORGE<span className="text-[#ff963f]"> TYPE</span></span>
    </Link>
  );
};

export const LeftMenus = () => {
  const t = useTranslations("header.menu");
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="hidden select-none items-center gap-1 text-header-foreground/70 md:flex">
      <LinksDropdownMenu pathname={pathname} />
      {LEFT_LINKS.map((link) => {
        const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.labelKey}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={buttonVariants({
              variant: "unstyled",
              size: "sm",
              className: cn(
                "relative h-9 px-3 text-sm transition-colors after:absolute after:right-3 after:bottom-0 after:left-3 after:h-0.5 after:origin-center after:scale-x-0 after:bg-primary after:transition-transform hover:text-header-foreground",
                isActive
                  ? "bg-white/[0.04] text-header-foreground after:scale-x-100"
                  : "hover:bg-white/[0.03]",
              ),
            })}
          >
            {t(link.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
};

const LinksDropdownMenu = ({ pathname }: { pathname: string }) => {
  const t = useTranslations("header.menu");
  const isActive = LEFT_MENU_LINK_ITEMS.some(
    (item) => item.href.startsWith("/") && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="unstyled"
            size="sm"
            className={cn(
              "h-9 px-3 text-sm transition-colors hover:bg-white/[0.03] hover:text-header-foreground",
              isActive && "bg-white/[0.04] text-header-foreground",
            )}
          >
            Menu <ChevronDown className="relative top-px size-4" />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="min-w-fit">
        {LEFT_MENU_LINK_ITEMS.map((menuItem) => (
          <Link href={menuItem.href} key={menuItem.labelKey}>
            <DropdownMenuItem>{t(menuItem.labelKey)}</DropdownMenuItem>
          </Link>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
