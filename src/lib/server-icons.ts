import { basePath } from "./base-path";

// Small icons of the server lists and the map: the game server's operating
// system and its VAC state (hlstats_Servers.server_os, server_vac, filled by
// the collector's features.server_info). Drawn for gameWE (no logo files),
// 1em high and coloured with currentColor, so they fit every skin. Plain
// SVG strings: the map's hover boxes are HTML strings, the tables render
// the same markup.

// Tux (Larry Ewing's penguin in Garrett LeSage's drawing, CC0) and the
// FreeBSD orb (drawn for gameWE) are pictures in full colour, as people know
// them; the others are drawn in the text colour.
const LINUX = `<img class="os-icon os-img" src="${basePath}/os/linux.png" alt="" width="13" height="16">`;

// Four panes of a window, slightly in perspective.
const WINDOWS =
  '<svg class="os-icon" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true">' +
  '<path fill="currentColor" d="M1.5 3.1l5.3-.8v5.1H1.5zM7.8 2.2l6.7-1v6.2H7.8zM1.5 8.5h5.3v5.1l-5.3-.8zM7.8 8.5h6.7v6.2l-6.7-1z"/>' +
  "</svg>";

const FREEBSD = `<img class="os-icon os-img" src="${basePath}/os/freebsd.svg" alt="" width="16" height="16">`;

// An apple with a leaf (macOS).
const MACOS =
  '<svg class="os-icon" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true">' +
  '<path fill="currentColor" d="M8 5.3c1-.9 2.2-1.2 3.3-.9 1.8.5 2.7 2.1 2.7 4.1 0 3.3-2.2 6.5-4.3 6.5-.7 0-1.1-.4-1.7-.4s-1 .4-1.7.4C4.2 15 2 11.8 2 8.5c0-2 .9-3.6 2.7-4.1 1.1-.3 2.3 0 3.3.9z' +
  'M8.4 4.3c0-1.8 1.1-3.1 3-3.3.1 1.9-1.1 3.2-3 3.3z"/>' +
  "</svg>";

// The OS icon and its name for a server's operating system, as the
// collector (linux, windows, mac) or TeamSpeak (Linux, Windows, FreeBSD,
// macOS) writes it; null when unknown.
export function osIcon(os: string): { html: string; name: string } | null {
  switch (os.toLowerCase()) {
    case "linux":
      return { html: LINUX, name: "Linux" };
    case "windows":
      return { html: WINDOWS, name: "Windows" };
    case "freebsd":
      return { html: FREEBSD, name: "FreeBSD" };
    case "mac":
    case "macos":
      return { html: MACOS, name: "macOS" };
    default:
      return null;
  }
}

// The VAC state: a filled shield with a check mark (VAC-secured) or a cross
// (not VAC-secured) cut out, so the row's background shows through on every
// skin; the word "VAC" follows as text (vacStateHtml), in normal text size.
const SHIELD = "M12 1l10 3.5v7.7c0 6.3-4.3 10.8-10 12.8C6.3 23 2 18.5 2 12.2V4.5z";
const CHECK = "M6.6 12.9l2.1-2.1 2.1 2.1 4.5-4.5 2.1 2.1-6.6 6.6z";
const CROSS = "M14.2 8.3l2.1 2.1-2.2 2.2 2.2 2.2-2.1 2.1-2.2-2.2-2.2 2.2-2.1-2.1 2.2-2.2-2.2-2.2 2.1-2.1 2.2 2.2z";

export const VAC_SECURE_SVG =
  '<svg class="vac-icon" viewBox="0 0 24 26" width="1em" height="1.1em" aria-hidden="true">' +
  `<path fill="currentColor" fill-rule="evenodd" d="${SHIELD}${CHECK}"/>` +
  "</svg>";

export const VAC_INSECURE_SVG =
  '<svg class="vac-icon" viewBox="0 0 24 26" width="1em" height="1.1em" aria-hidden="true">' +
  `<path fill="currentColor" fill-rule="evenodd" d="${SHIELD}${CROSS}"/>` +
  "</svg>";

// The inner markup of a VAC state mark: the shield and the word.
export function vacStateHtml(secure: boolean): string {
  return `${secure ? VAC_SECURE_SVG : VAC_INSECURE_SVG}VAC`;
}
