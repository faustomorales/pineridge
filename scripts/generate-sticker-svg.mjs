// Generates standalone vector artwork; no raster images or linked clones.
import { readFile, writeFile } from "node:fs/promises";

const ink = "#404752", green = "#66845b", blue = "#27aaf3";
const logo = (await readFile(new URL("../src/assets/logo.svg", import.meta.url), "utf8"))
  .replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "");
let prefix = "", serial = 0;
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
function group(label, body, transform = "", layer = false) {
  return `<g id="${prefix}-${slug(label)}-${serial++}" inkscape:label="${esc(label)}"${layer ? ' inkscape:groupmode="layer"' : ""}${transform ? ` transform="${transform}"` : ""}>${body}</g>`;
}
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const line = (d, color = ink, width = 1.3) => path(d, "none", `stroke="${color}" stroke-width="${width}"`);
const starPoints = (cx, cy, outer, inner) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer;
  return `${(cx + r * Math.cos(a)).toFixed(3)},${(cy + r * Math.sin(a)).toFixed(3)}`;
}).join(" ");
const smallStar = (x, y, r, color) => `<polygon points="${starPoints(x, y, r, r * .45)}" fill="${color}"/>`;
const leaf = (x, y, angle, size = 1) => group("Leaf", path("M0 0Q-6-12 0-18Q7-8 0 0Z", green) + line("M0-2V-14", "#45603e", .7), `translate(${x} ${y}) rotate(${angle}) scale(${size})`);
function sprig(x, y, angle = 0, size = 1) {
  return group("Leafy stem", line("M0 0Q-4-12 2-25", green, 1.4) + leaf(0, -3, -45, .55) + leaf(-1, -9, 55, .6) + leaf(1, -15, -25, .45), `translate(${x} ${y}) rotate(${angle}) scale(${size})`);
}
function flower(kind, color) {
  if (kind === "tulip") return group("Tulip petals", path("M-8-1L-9-13L-3-9L0-16L4-9L9-12L8-1Q0 9-8-1Z", color) + line("M-3-9Q-5 0 0 5", "#bf5671", .7));
  if (kind === "bluebell") return group("Bluebell petals", path("M-6-8Q0-14 6-8L7 1L10 4Q5 8 1 5Q-3 8-9 4L-6 0Z", color) + line("M-1-7L0 3", "#f1f3ff", 1));
  const n = kind === "cosmos" ? 8 : kind === "pansy" ? 5 : kind === "poppy" ? 5 : 9;
  const petals = Array.from({ length: n }, (_, i) => ellipse(0, -7, kind === "poppy" ? 6 : 3.5, kind === "pansy" ? 7 : 5.8, color, `transform="rotate(${i * 360 / n})"`)).join("");
  return group(`${kind} petals`, petals + circle(0, 0, kind === "poppy" ? 3.5 : 3, kind === "pansy" ? "#ffd84d" : "#e7aa23"));
}
const eyes = (x = 0, y = 0, gap = 4) => group("Eyes", circle(x - gap, y, 1.4, ink, 'stroke="none"') + circle(x + gap, y, 1.4, ink, 'stroke="none"') + circle(x - gap + .35, y - .4, .35, "white", 'stroke="none"') + circle(x + gap + .35, y - .4, .35, "white", 'stroke="none"'));
function animal(kind) {
  if (["fox", "cat", "dog", "rabbit"].includes(kind)) {
    const color = { fox: "#ee923b", cat: "#aab4c1", dog: "#be8a61", rabbit: "#fff1d6" }[kind];
    const ears = kind === "rabbit" ? ellipse(-5, -15, 3, 10, color) + ellipse(5, -14, 3, 9, color)
      : kind === "dog" ? ellipse(-10, -7, 4, 8, "#895735") + ellipse(10, -7, 4, 8, "#895735")
      : path("M-10-6L-10-19L-2-11M10-6L10-19L2-11", color);
    const tail = kind === "fox" ? path("M-6 9Q-23 10-18-5Q-16 5-7 3Z", color) + path("M-18-5Q-17-1-14 1L-17 4Z", "#fff3da") : "";
    return group(kind, group("Tail", tail) + group("Body", ellipse(0, 9, 8, 10, color) + ellipse(-5, 17, 4, 2, color) + ellipse(5, 17, 4, 2, color)) + group("Ears", ears) + group("Face", ellipse(0, -5, 11, 10, color) + ellipse(0, -1, 7, 5, "#fff3df") + eyes(0, -6) + path("M-2-1L2-1L0 1Z", ink) + line("M-3 2Q0 5 3 2", ink, .8)) + (kind === "cat" ? group("Stripes", line("M-4-13L-2-9M1-14L1-10M5-12L4-9", "#687582", 1.8)) : ""));
  }
  if (kind === "owl") return group("Owl", group("Body", ellipse(0, 3, 11, 15, "#b7824c") + ellipse(-9, 5, 4, 9, "#8f653a") + ellipse(9, 5, 4, 9, "#8f653a")) + group("Face", circle(-5, -3, 6, "#fff0cc") + circle(5, -3, 6, "#fff0cc") + eyes(0, -3, 5) + path("M-2 1L2 1L0 5Z", "#e5a836")) + line("M-5 14L-5 18M5 14L5 18", "#e5a836", 2));
  if (kind === "bird") return group("Bird", group("Body", ellipse(0, 2, 11, 8, "#db8e47") + ellipse(-2, 5, 6, 4, "#ef6544") + path("M-9 0L-17-4L-15 5Z", "#99663e")) + group("Head", circle(7, -3, 6, "#ab7849") + circle(9, -4, 1, ink) + path("M12-3L18-1L12 1Z", "#e6a42b")) + line("M0 10L0 14M5 10L5 14", ink));
  if (kind === "butterfly") return group("Butterfly", ellipse(-7, -4, 7, 9, "#55c3ec", 'transform="rotate(-20)"') + ellipse(7, -4, 7, 9, "#8dd075", 'transform="rotate(20)"') + ellipse(-5, 6, 5, 5, "#8dd075") + ellipse(5, 6, 5, 5, "#55c3ec") + ellipse(0, 0, 2, 10, ink) + line("M-1-8Q-6-17-7-12M1-8Q6-17 7-12"));
  if (kind === "bee") return group("Bee", ellipse(-4, -6, 5, 7, "#d8f3fc") + ellipse(4, -6, 5, 7, "#d8f3fc") + ellipse(0, 2, 8, 6, "#ffd84d") + line("M-3-3V7M2-3V7", ink, 2) + circle(8, 1, 4, "#ffd84d") + circle(9, 0, .7, ink));
  return group("Ladybug", ellipse(0, 0, 8, 10, "#eb5e50") + circle(0, -9, 4, ink) + line("M0-7V9") + [-4, 4].map(x => circle(x, -2, 1.5, ink) + circle(x, 4, 1.5, ink)).join(""));
}
function ball(kind) {
  const fill = { soccer: "#fffdf6", basketball: "#f59a41", tennis: "#b7d94f", baseball: "#fffdf4", softball: "#e7df59", volleyball: "#fffdf6", football: "#b97744" }[kind] || "#fffdf6";
  if (kind === "football") return group("Football", ellipse(0, 0, 13, 8, fill) + line("M-6 0H6M-4-2V2M0-2V2M4-2V2", "white", 1.3));
  let seams = "";
  if (kind === "soccer") seams = path("M0-4L4-1L2 4H-2L-4-1Z", ink) + line("M0-4V-10M4-1L9-4M2 4L5 9M-2 4L-5 9M-4-1L-9-4");
  if (kind === "basketball") seams = line("M-10 0H10M0-10V10M-7-7Q3 0-7 7M7-7Q-3 0 7 7");
  if (kind === "tennis") seams = line("M-6-8Q4 0-6 8M6-8Q-4 0 6 8", "white", 1.3);
  if (["baseball", "softball"].includes(kind)) seams = line("M-6-8Q0 0-6 8M6-8Q0 0 6 8", "#cf5652", 1.4) + line("M-7-4L-4-3M-6 0L-3 1M-7 4L-4 5M7-4L4-3M6 0L3 1M7 4L4 5", "#cf5652", .9);
  if (kind === "volleyball") seams = line("M0 0L-3-9M0 0L9 4M0 0L-7 7M-3-9Q8-4 9 4M9 4Q0 10-7 7M-7 7Q-9-4-3-9", blue, 2);
  return group(`${kind} ball`, circle(0, 0, 10, fill) + seams);
}
function racket() {
  return group("Tennis racket", ellipse(0, -5, 8, 11, "#d4ebec", 'stroke="#278abb" stroke-width="2"') + [-5, 0, 5].map(x => line(`M${x}-14V4`, "#8ebac0", .5)).join("") + [-11, -6, -1, 3].map(y => line(`M-7 ${y}H7`, "#8ebac0", .5)).join("") + rect(-2, 6, 4, 15, ink, 1));
}
const shuttle = () => group("Shuttlecock", path("M-8-12H8L3 2H-3Z", "white") + line("M-4-12L-1 2M0-12V2M4-12L1 2", "#96a6b3", .7) + ellipse(0, 3, 4, 3, "#dfbba0"));
const hoop = () => group("Basketball hoop", rect(-13, -18, 26, 19, "#d1edfa", 2) + rect(-5, -11, 10, 7, "white") + path("M-10 0L-5 15H5L10 0Z", "white") + line("M-8 3L5 14M8 3L-5 14M-7 8L7 8", "#a3b3bf", .7) + ellipse(0, 0, 11, 2.5, "#ea7048"));
const goggles = () => group("Swim goggles", line("M-17 0Q0-13 17 0", blue, 2) + rect(-14, -3, 12, 8, "#b8eaff", 3) + rect(2, -3, 12, 8, "#b8eaff", 3) + line("M-2 0H2"));
const bat = () => group("Baseball bat", path("M-3-19Q0-24 3-19L2 12L1 19H-1L-2 12Z", "#d5a264") + line("M-1-16L0 10", "#edc48d", .8));
const cap = () => group("Baseball cap", path("M-11 4Q-12-14 0-14Q12-14 11 4Z", blue) + path("M-11 4H14Q18 9 9 9H-11Z", "#198dc4") + line("M0-13V3", "#d4effa", .8));
const glove = () => group("Baseball glove", path("M-8 11Q-15 0-10-5Q-8-8-6-3V-12Q-3-17-1-11L1-14Q4-16 5-10Q10-14 11-8L12 2Q12 15-1 15Z", "#b37a44") + line("M-6 1Q0-4 6 1Q10 9 0 11Q-6 10-6 1", "#e0b77e", 1.4));
const helmet = () => group("Football helmet", path("M-12 5Q-13-14 1-14Q13-13 13 0L4 2V9H-7Z", blue) + line("M7 1L17 2V9H3M10 2V8", ink, 1.4));
const hockey = () => group("Hockey stick and puck", path("M-2-19H2V11H13V15H-2Z", "#90bbd8") + line("M-2-11H2M-2-6H2", "white", 2) + ellipse(12, 20, 7, 3, ink));
const shoe = () => group("Soccer cleat", path("M-11-4L-3-10L2-3L12 0Q16 5 11 6H-12Z", green) + line("M-12 7H12M-8 7V10M0 7V10M8 7V10") + line("M-5-3L2-2M-3 0L4 1", "white", 1));
const kickboard = () => group("Kickboard", rect(-7, -13, 14, 26, "#f49c5e", 5) + rect(-4, -8, 8, 4, "#ffd4a1", 2));
function space(kind) {
  if (kind === "rocket" || kind === "shuttle") return group(kind, group("Flame", path("M-3 9Q-6 17 0 24Q6 17 3 9Z", "#f59a3e") + path("M-1 12L0 19L2 12Z", "#ffe27b")) + group("Fins", path("M-5 2L-10 11L-5 9M5 2L10 11L5 9", blue)) + group("Body", path("M0-19Q9-8 5 9H-5Q-9-8 0-19Z", "#f6f8fa") + path("M0-19Q3-15 4-11H-4Q-3-15 0-19Z", "#e9755b") + circle(0, -4, 3, blue)));
  if (kind === "planet" || kind === "earth" || kind === "mars" || kind === "moon") {
    const fill = { planet: "#75bfac", earth: "#45b8e0", mars: "#ed965e", moon: "#c6e5f4" }[kind];
    const surface = kind === "earth" ? path("M-7-6L-2-8L0-4L5-3L3 2L0 2L-2 7L-5 3L-4-1L-8-2Z", green, 'stroke="none"')
      : kind === "planet" ? line("M-10-3Q0 0 10-3M-10 3Q0 6 10 3", "#3f947e", 2)
      : circle(-4, -3, 3, kind === "moon" ? "#9fc9df" : "#c77445") + circle(5, 3, 2, kind === "moon" ? "#9fc9df" : "#c77445");
    return group(kind, circle(0, 0, 11, fill) + surface + (kind === "planet" ? ellipse(0, 0, 17, 4, "none", 'transform="rotate(-25)" stroke="#b7dfed" stroke-width="3"') : ""));
  }
  if (kind === "satellite" || kind === "station") return group(kind, rect(-21, -6, 13, 12, blue) + rect(8, -6, 13, 12, blue) + line("M-17-6V6M-12-6V6M12-6V6M17-6V6M-21 0H-8M8 0H21", "#d6f2ff", .6) + rect(-6, -8, 12, 16, "#edf1f6", 2) + line("M0-8V-15", ink) + circle(0, -15, 1.5, "#d4eaf5"));
  if (kind === "comet") return group("Comet", path("M4-4L26-18L13 0L28-4L8 8Z", "#83d6e7") + circle(0, 2, 7, "#def7fa"));
  if (kind === "rover") return group("Mars rover", line("M-10 7H10M0-2V-12H6") + rect(-10, -2, 20, 9, "#e1e8ed", 2) + rect(3, -15, 8, 5, blue, 1) + [-9, 0, 9].map(x => circle(x, 9, 3, ink) + circle(x, 9, 1, "#cad6e0")).join(""));
  if (kind === "lander") return group("Lunar lander", path("M-5-8H5L9 2H-9Z", "#cbd8e2") + rect(-7, 2, 14, 8, "#efc163", 1) + line("M-6 9L-12 16H-16M6 9L12 16H16") + circle(0, -3, 2, blue));
  if (kind === "astronaut") return group("Astronaut", group("Suit", rect(-7, -1, 14, 16, "#edf3f7", 3) + path("M-7 1L-14-4L-17 0L-8 8M7 1L15 5L13 10L7 8M-5 13L-8 23H-2L1 15M3 13L7 23H12L8 12", "#edf3f7")) + group("Helmet", circle(0, -8, 10, "#f1f5f9") + ellipse(0, -9, 7, 5, "#27688e")) + rect(-3, 3, 6, 5, blue, 1));
  return group("Asteroid", path("M-8-5L-2-10L7-7L11 1L4 9L-5 7L-10 0Z", "#aaa0ae") + circle(-3, -1, 2, "#827888") + circle(5, 3, 1.5, "#827888"));
}
function ocean(kind) {
  if (kind === "shell" || kind === "clam") return group(kind, path("M-3 9L-12-4Q-13-9-7-9Q-4-15 0-11Q5-15 8-9Q14-9 12-3L3 9Z", "#f3bd9c") + line("M0 8V-10M-1 8L-7-8M1 8L8-8", "#ce9774", .7) + (kind === "clam" ? circle(0, 3, 4, "#fffaf3") : ""));
  if (kind === "spiral") return group("Spiral shell", ellipse(0, 0, 11, 9, "#f2c8a6") + line("M8 0Q9-9-2-6Q-10-3-4 4Q3 9 5 2Q5-3 0-2Q-3 0 0 2", "#c78c65", 1));
  if (kind === "starfish") return group("Starfish", `<polygon points="${starPoints(0, 0, 14, 6)}" fill="#eda875"/>` + [-6, 0, 6].map(x => circle(x, 0, .7, "#ffe8bb", 'stroke="none"')).join(""));
  if (kind === "coral") return group("Coral", line("M0 15V-12M0 6L-8-2V-10M-8-2L-13-7M0 1L8-5V-12M8-5L13-10M0-7L-4-13", "#db827f", 4));
  if (kind === "kelp") return group("Sea grass", path("M0 15Q-11 3-8-10Q-5-5-1 4Q-4-12 4-19Q8-11 3 3Q9-9 13-7Q14 5 0 15Z", "#6da879"));
  if (kind === "turtle") return group("Sea turtle", group("Flippers", ellipse(-10, -6, 5, 3, "#8eb46c", 'transform="rotate(25)"') + ellipse(10, -6, 5, 3, "#8eb46c", 'transform="rotate(-25)"') + ellipse(-8, 9, 4, 3, "#8eb46c") + ellipse(8, 9, 4, 3, "#8eb46c")) + group("Shell", ellipse(0, 1, 10, 12, green) + path("M0-7L6-2L5 6L-4 6L-6-2Z", "#93bd72")) + group("Head", ellipse(0, -13, 5, 6, "#a9c985") + eyes(0, -14, 2)));
  if (kind === "fish") return group("Tropical fish", path("M-8 0L-17-7V7Z", "#f3a95c") + ellipse(0, 0, 12, 8, "#f3a95c") + line("M-4-7V7M3-7V7", "#fff3d5", 2.4) + circle(8, -2, 1.2, ink));
  if (kind === "dolphin" || kind === "whale") return group(kind, group("Body", path(kind === "whale" ? "M-9 0Q-10-13 5-10Q18-10 19 1Q24 0 26-6L30-3Q28 8 19 8Q-4 14-9 0Z" : "M-11 4Q-14-6-3-11Q9-15 14-6L23-3L14 0Q10 10-5 9L-15 14L-13 7Z", blue) + path("M-6 4Q4 9 13 3Q12 11 2 10Z", "#d5f4fc")) + group("Face", circle(kind === "whale" ? 1 : 8, -4, 1.2, ink) + line("M5 2Q9 5 12 1", ink, .7)));
  if (kind === "jellyfish") return group("Jellyfish", group("Tentacles", [-7, -2, 3, 7].map((x, i) => line(`M${x} 2Q${x - 5} 10 ${x + 1} 16Q${x + 5} 20 ${x} ${22 + i % 2 * 3}`, "#ab8bc5", 1.8)).join("")) + path("M-12 3Q-12-14 0-14Q12-14 12 3Q8 6 5 3Q0 6-4 3Q-8 6-12 3Z", "#ceb0e0") + eyes(0, -2, 3));
  if (kind === "seahorse") return group("Seahorse", path("M2-11Q12-12 11-3L17-1L11 3Q6 7 6 14Q8 20 1 23Q-6 24-5 17Q-4 13 0 16Q-4 19 1 19Q4 17 0 11Q-7 3-3-5Q-5-11 2-11Z", "#efa567") + circle(6, -5, 1, ink) + line("M-2 1L-8 5L-2 8", "#e48754", 1.2));
  if (kind === "octopus") return group("Octopus", group("Arms", path("M-9 4Q-18 14-18 6Q-21 1-23 7Q-24 20-10 12Q-15 25-5 20L0 12Q5 27 11 20Q13 17 8 16L4 10Q22 20 22 10Q21 5 18 8Q20 13 9 5Z", "#bb9ad7")) + ellipse(0, -2, 12, 13, "#bb9ad7") + eyes(0, -2, 4) + line("M-3 3Q0 6 3 3", ink, .8));
  return group("Crab", group("Legs", line("M-8 1L-16-3M-8 5L-16 8M8 1L16-3M8 5L16 8", "#dd7653", 2) + path("M-9-2Q-19-2-18-11L-14-8L-12-13Q-6-7-9-2M9-2Q19-2 18-11L14-8L12-13Q6-7 9-2", "#ef9970")) + ellipse(0, 2, 11, 7, "#ef9970") + circle(-4, -5, 2.2, "#fff3d5") + circle(4, -5, 2.2, "#fff3d5") + eyes(0, -5, 4));
}
function award(kind) {
  if (kind === "van") return group("Greenhouse van", group("White body", path("M16 67V49Q16 43 23 43H64Q70 43 74 49L81 57L88 60V70H16Z", "#fafcfd")) + group("Blue windows", rect(21, 47, 17, 11, "#a4dffc", 2) + rect(41, 47, 12, 11, "#a4dffc", 2) + path("M57 47H64L73 58H57Z", "#a4dffc")) + group("Door lines", line("M39 45V68M55 44V68M75 60V67", "#a8b7c2", .8) + line("M48 61H51M60 61H63", ink, 1.2)) + group("Door logo", logo, "translate(58 62) scale(.19)") + group("Bumpers and lamps", rect(14, 65, 8, 5, ink, 1) + rect(82, 65, 8, 5, ink, 1) + rect(82, 60, 4, 4, "#ffc85a", 1)) + group("Rear wheel", circle(29, 70, 7, ink) + circle(29, 70, 4, "#d0d8df") + circle(29, 70, 1.3, ink)) + group("Front wheel", circle(76, 70, 7, ink) + circle(76, 70, 4, "#d0d8df") + circle(76, 70, 1.3, ink)));
  if (kind === "memory-verse") return group("Open Bible", group("Cover", path("M19 40Q34 32 50 39Q66 32 81 40L85 70Q67 65 50 74Q32 65 15 70Z", "#bb895d")) + group("Left pages", path("M21 38Q35 32 50 39V70Q36 62 18 67Z", "#fff6dc") + [44, 50, 56, 62].map(y => line(`M25 ${y}Q35 ${y - 3} 44 ${y}`, "#d6be96", .8)).join("")) + group("Right pages", path("M50 39Q65 32 79 38L82 67Q64 62 50 70Z", "#fff6dc")) + group("Cross", path("M64 43H69V49H75V54H69V63H64V54H58V49H64Z", "#eac154", 'stroke="#b28c35" stroke-width=".8"')) + group("Blue bookmark", path("M48 38H53L55 76L51 72L47 76Z", blue)));
  if (kind === "prayer") {
    const hand = path("M49 33Q48 28 46 31L44 42L42 34Q40 30 39 35L37 47L34 43Q31 40 30 44L28 57Q29 64 42 72L49 66Z", "#edbd92") + line("M44 42L42 54M37 47L36 56M49 35V63", "#c9916d", .8);
    return group("Praying hands", group("Left hand", hand) + group("Right hand", hand, "translate(100 0) scale(-1 1)") + group("Left cuff", path("M26 63L42 70L47 77L32 81L22 72Z", green)) + group("Right cuff", path("M74 63L58 70L53 77L68 81L78 72Z", green)));
  }
  if (kind === "tutoring") return group("Books and pencil", group("Green book", path("M22 53L65 48L81 61L39 72L22 64Z", green) + path("M25 57L38 64L78 55V62L38 71L25 64Z", "#fff0ce")) + group("Blue book", path("M21 40L62 35L80 47L38 58L21 50Z", blue) + path("M24 44L38 51L77 41V48L38 57L24 50Z", "#fff0ce")) + group("Pencil", path("M29 66L66 26L74 33L37 73L25 78Z", "#ffd45c") + path("M25 78L29 66L37 73Z", "#ddb989") + path("M25 78L28 71L31 75Z", ink) + path("M66 26L70 22Q74 21 77 27L74 33Z", "#ee9eae") + path("M63 29L71 36L74 33L66 26Z", "#c9d5df") + line("M36 64L63 35", "#fff1a6", 1.1)));
  return group("OKAY heart and check", group("Heart", path("M50 76L24 52Q11 33 31 30Q42 28 50 38Q58 28 69 30Q89 33 76 52Z", "#81b565")) + group("Checkmark", path("M31 48L43 60L69 37L74 42L43 70L25 53Z", "#fff7d7")));
}
function placed(label, markup, x, y, size = 1, angle = 0) {
  return group(label, markup, `translate(${x} ${y}) rotate(${angle}) scale(${size})`);
}
const motif = (name, x, y, size = .65, angle = 0) => {
  let markup;
  if (["fox", "cat", "dog", "rabbit", "owl", "bird", "butterfly", "bee", "ladybug"].includes(name)) markup = animal(name);
  else if (["soccer", "basketball", "tennis", "baseball", "softball", "volleyball", "football"].includes(name)) markup = ball(name);
  else if (["rocket", "shuttle", "planet", "earth", "mars", "moon", "satellite", "station", "comet", "rover", "lander", "astronaut", "asteroid"].includes(name)) markup = space(name);
  else if (["shell", "clam", "spiral", "starfish", "coral", "kelp", "turtle", "fish", "dolphin", "whale", "jellyfish", "seahorse", "octopus", "crab"].includes(name)) markup = ocean(name);
  else markup = { racket, shuttlecock: shuttle, hoop, goggles, bat, cap, glove, helmet, hockey, shoe, kickboard }[name]();
  return placed(name, markup, x, y, size, angle);
};
const designs = {
  animals: [
    [["fox", 23, 69, .65], ["bird", 44, 23, .6, -8], ["ladybug", 76, 75, .42, 25]],
    [["owl", 30, 26, .65], ["bird", 78, 67, .65, -20]],
    [["rabbit", 77, 67, .62], ["ladybug", 25, 34, .4, -25], ["butterfly", 66, 23, .5, 22]],
    [["cat", 30, 26, .62], ["bee", 76, 31, .55, -15]],
    [["dog", 25, 68, .65], ["butterfly", 74, 28, .53, 20]],
  ],
  sports: [
    [["hoop", 30, 29, .62, -12], ["basketball", 25, 76, .75], ["soccer", 74, 29, .6], ["shoe", 76, 78, .62, -12]],
    [["racket", 28, 27, .72, 25], ["tennis", 22, 35, .6], ["shuttlecock", 77, 72, .65, 30], ["tennis", 28, 79, .5]],
    [["volleyball", 24, 57, .82], ["goggles", 76, 32, .63, 12], ["kickboard", 74, 76, .6, 20]],
    [["bat", 28, 27, .73, 38], ["cap", 76, 33, .65], ["glove", 77, 75, .7, -15], ["baseball", 66, 77, .62], ["softball", 26, 78, .62]],
    [["football", 31, 25, .75, -20], ["helmet", 25, 69, .68], ["hockey", 76, 60, .73, 15]],
  ],
  space: [
    [["rocket", 36, 25, .65, 25], ["planet", 73, 80, .72, -5], ["mars", 24, 80, .5], ["asteroid", 78, 34, .4, 20]],
    [["moon", 74, 29, .83], ["satellite", 29, 27, .52, -20], ["comet", 24, 78, .5, 160], ["lander", 77, 77, .62]],
    [["comet", 30, 27, .7, -40], ["planet", 23, 66, .65], ["asteroid", 78, 55, .42], ["mars", 74, 79, .45]],
    [["mars", 27, 27, .85], ["shuttle", 77, 31, .6, 42], ["rover", 76, 80, .62], ["asteroid", 24, 78, .45]],
    [["earth", 28, 30, .78], ["astronaut", 78, 64, .65, 15], ["station", 27, 78, .53, 20], ["planet", 70, 23, .4]],
  ],
  ocean: [
    [["turtle", 36, 25, .72, 35], ["fish", 78, 32, .48, -10], ["shell", 27, 80, .68, -15], ["coral", 76, 76, .55]],
    [["dolphin", 31, 25, .78, -12], ["coral", 76, 26, .58], ["fish", 76, 78, .67], ["spiral", 23, 79, .65]],
    [["seahorse", 78, 37, .68], ["jellyfish", 24, 31, .66], ["shell", 25, 79, .54, -10], ["fish", 76, 78, .56, -20]],
    [["octopus", 27, 27, .75], ["fish", 77, 33, .48, 15], ["starfish", 75, 79, .7, 15], ["spiral", 22, 78, .6]],
    [["whale", 63, 25, .75, -12], ["crab", 26, 75, .72], ["clam", 78, 79, .75, -10]],
  ],
};
function decorations(theme, row) {
  if (theme === "flowers") {
    const species = ["cosmos", "tulip", "pansy", "daisy", "poppy"][row];
    const color = ["#ef9bab", "#eea0b6", "#b59bd4", "#fff9e8", "#eea26a"][row];
    const points = [[29, 25, .68, -10], [73, 34, .45, 23], [23, 75, .48, -23], [74, 78, .62, 15]];
    let out = sprig(44, 33, 8, .85) + sprig(24, 47, -48, .8) + sprig(80, 69, 30, .75) + sprig(31, 84, -38, .65) + sprig(66, 85, 45, .6);
    for (const [x, y, size, angle] of points) out += placed(`${species} bloom`, flower(species, color), x, y, size, angle);
    if (row === 1) out += placed("Bluebell spray", flower("bluebell", "#9eb8e8"), 77, 70, .53, 20) + placed("Bluebell", flower("bluebell", "#9eb8e8"), 34, 79, .42, -12);
    else out += placed("Small companion bloom", flower("cosmos", row === 4 ? "#a9d7ed" : "#f3bac9"), 48, 80, .35, 15);
    return out;
  }
  let out = designs[theme][row].map(args => motif(...args)).join("");
  if (theme === "animals") {
    out = sprig(48, 32, -12, .8) + sprig(20, 57, -35, .68) + sprig(75, 83, 25, .7) + sprig(36, 85, -25, .5) + out;
    if (row === 3) out += group("Yarn", line("M27 80Q39 72 52 80Q64 88 76 79", "#cf8d89", 1.2) + circle(78, 80, 5, "#eda9a6") + line("M74 78L82 82M75 82L81 77", "#ce7d7a", .7));
    if (row === 4) out += group("Dog toy ball", ball("tennis"), "translate(76 80) scale(.45)");
  }
  if (theme === "sports") out += group("Motion accents", line("M45 17Q54 26 57 30M80 42Q87 46 88 49M34 82Q43 77 46 80", blue, 1.5) + smallStar(52, 25, 3, green) + smallStar(15, 43, 2.5, blue) + smallStar(65, 85, 2.7, green));
  if (theme === "space") out += group("Orbit and starlight", line("M39 20Q55 12 63 25M20 49Q13 55 17 61M40 81Q51 86 61 82", "#8fc2db", 1) + smallStar(51, 19, 3, "#fff0b6") + smallStar(86, 44, 2.6, blue) + smallStar(41, 85, 2, blue) + circle(17, 39, 1.3, "#bfdce8") + circle(83, 67, 1, "#d6c2e6"));
  if (theme === "ocean") out = motif("kelp", 20, 60, .55, -10) + motif("kelp", 43, 83, .45, 35) + motif("kelp", 79, 59, .45, 15) + out + group("Currents and bubbles", line("M47 18Q54 20 50 25M84 48Q89 53 85 57M39 80Q50 74 61 82", "#75c8e5", 1.8) + circle(58, 25, 2.3, "#ddf4fa") + circle(15, 44, 1.7, "#ddf4fa") + circle(86, 67, 1.5, "#ddf4fa"));
  return out;
}

const themes = ["flowers", "animals", "sports", "space", "ocean"];
const awards = ["van", "memory-verse", "prayer", "tutoring", "okay"];
const labels = { van: "Van", "memory-verse": "Memory Verse", prayer: "Prayer", tutoring: "Tutoring", okay: "OKAY" };
const points = starPoints(50, 50, 46, 21);
const sheetWidth = 850, sheetHeight = 1100, size = 126, gapX = 24, gapY = 45;
const originX = (sheetWidth - size * 5 - gapX * 4) / 2;
const originY = (sheetHeight - size * 5 - gapY * 4) / 2;
prefix = "sheet";
let content = group("Paper — hide for transparent export", rect(0, 0, sheetWidth, sheetHeight, "white", 0, 'stroke="none"'), "", true);
for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
  const theme = themes[col], kind = awards[row];
  prefix = `${theme}-${kind}`; serial = 0;
  const star = group("Star", group("White cut border", `<polygon points="${points}" fill="white" stroke="white" stroke-width="7"/>`) + group("Gold star", `<polygon points="${points}" fill="#ffd84d" stroke="${ink}" stroke-width="2"/>`) + group("Highlight", line("M49 10L43 26", "#fff1b4", 2.5)), "", true);
  const decor = group("Theme decorations", decorations(theme, row), "", true);
  const symbol = group("Award symbol", award(kind), "", true);
  content += group(`${theme[0].toUpperCase() + theme.slice(1)} — ${labels[kind]}`, star + decor + symbol, `translate(${originX + col * (size + gapX)} ${originY + row * (size + gapY)}) scale(1.26)`, true);
}
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="8.5in" height="11in" viewBox="0 0 850 1100" stroke="${ink}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
<title>Greenhouse student award stickers — editable vector sheet</title>
<desc>US Letter portrait. Twenty-five individually layered vector stickers in five rows of awards and five columns of themes. Each sticker canvas is 1.26 inches square. All shapes are local and editable; no raster images or clones.</desc>
<sodipodi:namedview id="namedview" inkscape:document-units="in" pagecolor="#ffffff"/>
${content}
</svg>
`;
await writeFile(new URL("../public/stickers/student-stars-editable.svg", import.meta.url), svg);
console.log("Created public/stickers/student-stars-editable.svg — 25 vector stickers, Letter 5 × 5 sheet.");
