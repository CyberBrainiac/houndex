import { NavLinks } from "@/components/nav-links";
import { paths } from "@/lib/routes";

const ITEMS = [
  { href: paths.settings, label: "Account" },
  { href: paths.notifications, label: "Notifications" },
  { href: paths.agentAccess, label: "Agent access" },
];

/** The navigation of the settings pages (openspec change 261222-0652, PS3). */
export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 pt-4">
        <NavLinks label="Settings" items={ITEMS} />
      </div>
      {children}
    </>
  );
}
