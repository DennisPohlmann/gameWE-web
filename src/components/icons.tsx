// Pictures for places that used emoji: emoji look different on every system
// (or are missing), these look the same everywhere. Twemoji graphics
// (public/emoji, CC-BY 4.0, see THIRD-PARTY-LICENSES.md). Always decorative:
// the text beside them, or the label of the element around them, says what
// they mean.
import { basePath } from "@/lib/base-path";

export type IconName = "servers" | "players" | "clans" | "star" | "trophy" | "weapons" | "actions" | "maps" | "teams" | "events" | "chat" | "misc" | "bans" | "lock";

export function Icon({ name }: { name: IconName }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="ico" src={`${basePath}/emoji/${name}.svg`} alt="" width={16} height={16} aria-hidden="true" />;
}
