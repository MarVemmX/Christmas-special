export type MediaKind = "image" | "video" | "note";

export interface MemoryMedia {
  id: string;
  /**
   * Path relative to `/public` (leave empty string `""` for `type: "note"` slides).
   */
  src: string;
  /**
   * Optional explicit media type. `.mp4`, `.webm`, `.mov`, and `.m4v` paths
   * are automatically detected and played as silent videos.
   */
  type?: MediaKind;
  /** Optional eyebrow label for `type: "note"` story cards */
  noteEyebrow?: string;
  /** Optional headline for `type: "note"` story cards */
  noteTitle?: string;
  /** Optional poster frame path for video slides */
  poster?: string;
  /** Optional slide duration override in milliseconds */
  durationMs?: number;
  caption: string;
  location?: string;
  dateLabel?: string;
}

export type MemoryPhoto = MemoryMedia;

const VIDEO_EXTENSION_REGEX = /\.(mp4|webm|mov|m4v|ogv)(?:$|[?#])/i;

export function getMediaKind(item: Pick<MemoryMedia, "src" | "type">): MediaKind {
  if (item.type) {
    return item.type;
  }
  if (!item.src) {
    return "note";
  }
  return VIDEO_EXTENSION_REGEX.test(item.src) ? "video" : "image";
}

export interface MonthMemory {
  index: number;
  id: string;
  shortLabel: string;
  monthName: string;
  coordinates: {
    x: number;
    y: number;
  };
  accentColor: string;
  secondaryAccent: string;
  badge?: string;
  floatDuration: number;
  floatDelay: number;
  photos: MemoryMedia[];
}

/**
 * Closing message shown on the Christmas Finale card.
 */
export const CHRISTMAS_FINALE_COPY = {
  eyebrow: "Christmas 2026",
  headline: "What a year you've had.",
  body: " I'm really glad our paths crossed in April, and I hope this brought back some good memories. -Ogonna Marvelous",
  signOff: "Merry Christmas Kelly ❤️",
} as const;

export const MEMORIES_2026: MonthMemory[] = [
  {
    index: 0,
    id: "jan",
    shortLabel: "JAN",
    monthName: "January",
    coordinates: { x: 50, y: 23 },
    accentColor: "#7dd3fc",
    secondaryAccent: "#38bdf8",
    badge: "Life Before Me 😒",
    floatDuration: 4.2,
    floatDelay: 0.1,
    photos: [
      {
        id: "jan-note-1",
        src: "",
        type: "note",
        noteEyebrow: "January",
        noteTitle: "We didn't even know each other yet.",
        caption:
          "Kinda funny looking back at the start of the year knowing we were out there living completely separate lives.",
        dateLabel: "January 2026",
      },
      {
        id: "jan-note-2",
        src: "",
        type: "note",
        noteEyebrow: "Nothing Here Yet",
        noteTitle: "Empty camera roll for now.",
        caption:
          "You were probably deep into planning your Europe trip while winter dragged on. .",
        dateLabel: "Late January",
      },
    ],
  },
  {
    index: 1,
    id: "feb",
    shortLabel: "FEB",
    monthName: "February",
    coordinates: { x: 37, y: 34 },
    accentColor: "#fda4af",
    secondaryAccent: "#fb7185",
    badge: "Still Strangers",
    floatDuration: 4.8,
    floatDelay: 0.5,
    photos: [
      {
        id: "feb-note-1",
        src: "",
        type: "note",
        noteEyebrow: "February",
        noteTitle: "Still hadn't met you yet.",
        caption:
          "No pictures from February either, obviously. Just another winter month ticking by while April got a little closer.",
        dateLabel: "February 2026",
      },
    ],
  },
  {
    index: 2,
    id: "mar",
    shortLabel: "MAR",
    monthName: "March",
    coordinates: { x: 63, y: 35 },
    accentColor: "#6ee7b7",
    secondaryAccent: "#10b981",
    badge: "Almost April",
    floatDuration: 4.5,
    floatDelay: 0.9,
    photos: [
      {
        id: "mar-note-1",
        src: "",
        type: "note",
        noteEyebrow: "March",
        noteTitle: "One month out.",
        caption:
          "Bags were getting ready for Europe, and things were about to pick up right after this.",
        dateLabel: "March 2026",
      },
    ],
  },
  {
    index: 3,
    id: "apr",
    shortLabel: "APR",
    monthName: "April",
    coordinates: { x: 49, y: 46 },
    accentColor: "#c4b5fd",
    secondaryAccent: "#8b5cf6",
    badge: "Hello April",
    floatDuration: 5.1,
    floatDelay: 0.3,
    photos: [
      {
        id: "apr-1",
        src: "/media/months/apr/Snapchat-1477440231.jpg",
        caption:
          "Out in Amsterdam soaking up the sun. And April is finally where you came into the picture.",
        dateLabel: "April 2026",
      },
      {
        id: "apr-2",
        src: "/media/months/apr/Snapchat-998957892.jpg",
        caption:
          "Came through with the fit check like you promised..",
        dateLabel: "April 2026",
      },
    ],
  },
  {
    index: 4,
    id: "may",
    shortLabel: "MAY",
    monthName: "May",
    coordinates: { x: 30, y: 52 },
    accentColor: "#fde68a",
    secondaryAccent: "#f59e0b",
    badge: "Solo Travel",
    floatDuration: 4.4,
    floatDelay: 0.7,
    photos: [
      {
        id: "may-1",
        src: "/media/months/may/Snapchat-191274600.jpg",
        caption:
          // "Solo travel isn't always easy. Hyping yourself up on an off day just to get dressed and go grab dinner at a pub takes real guts.",
          "and you did",
        dateLabel: "May 2026",
      },
    ],
  },
  {
    index: 5,
    id: "jun",
    shortLabel: "JUN",
    monthName: "June",
    coordinates: { x: 70, y: 53 },
    accentColor: "#fdba74",
    secondaryAccent: "#f97316",
    badge: "Europe Trip",
    floatDuration: 4.9,
    floatDelay: 0.2,
    photos: [
      {
        id: "jun-1",
        src: "/media/months/jun/Snapchat-1030553755.jpg",
        caption: "Looking so much happier here. Back outside and exploring for the day.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-2",
        src: "/media/months/jun/Snapchat-1204053601.jpg",
        caption: "Casually touring castles across Europe.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-3",
        src: "/media/months/jun/Snapchat-84178681.jpg",
        caption: "Rainy weather outside and you're still all smiles.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-4",
        src: "/media/months/jun/Snapchat-1746675036.jpg",
        caption: "still out there exploring.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-5",
        src: "/media/months/jun/Snapchat-1288988969.jpg",
        caption: "foggy shots you sent 😂.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-6",
        src: "/media/months/jun/Snapchat-1971518497.jpg",
        caption: "Right on the edge of the cliffs in thick mist.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-7",
        src: "/media/months/jun/Snapchat-1669333254.jpg",
        caption: "That water color in Switzerland doesn't even look real.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-8",
        src: "/media/months/jun/Snapchat-1673365076.jpg",
        caption: "Amazing view too.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-9",
        src: "/media/months/jun/Snapchat-329315553.jpg",
        caption: "Riding the cable car straight up into nowhere.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-10",
        src: "/media/months/jun/Snapchat-441498527.jpg",
        caption: "Up on the cliff walk. still foggy.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-11",
        src: "/media/months/jun/Snapchat-1731381212.jpg",
        caption:
          "",
        dateLabel: "June 2026",
      },
      {
        id: "jun-12",
        src: "/media/months/jun/Snapchat-428675220.mp4",
        caption: "A little clip from the trip.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-13",
        src: "/media/months/jun/Snapchat-1628348195.jpg",
        caption: "option one andd... .",
        dateLabel: "June 2026",
      },
      {
        id: "jun-14",
        src: "/media/months/jun/Snapchat-811928666.jpg",
        caption: "option two. and you went with a shirt😂.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-15",
        src: "/media/months/jun/Snapchat-183821764.jpg",
        caption: "Safe to say it was a very good night out.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-16",
        src: "/media/months/jun/Snapchat-2031218264.jpg",
        caption: "Gorgeous eyes lol.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-17",
        src: "/media/months/jun/Snapchat-694380358.jpg",
        caption: "trying to enchant who here?.",
        dateLabel: "June 2026",
      },
      {
        id: "jun-18",
        src: "/media/months/jun/Snapchat-1805828424.jpg",
        caption: "Finally off your feet and recharging.",
        dateLabel: "June 2026",
      },
    ],
  },
  {
    index: 6,
    id: "jul",
    shortLabel: "JUL",
    monthName: "July",
    coordinates: { x: 42, y: 63 },
    accentColor: "#f9a8d4",
    secondaryAccent: "#ec4899",
    badge: "Back Home",
    floatDuration: 4.3,
    floatDelay: 0.8,
    photos: [
      {
        id: "jul-1",
        src: "/media/months/jul/Snapchat-684742810.jpg",
        caption: "Back to the US after one hell of a trip.",
        dateLabel: "July 2026",
      },
      {
        id: "jul-2",
        src: "/media/months/jul/Snapchat-43538210.jpg",
        caption: "",
        dateLabel: "July 2026",
      },
      {
        id: "jul-3",
        src: "/media/months/jul/Snapchat-1530157569.jpg",
        caption:
          "Straight back into real life, packing boxes and moving.",
        dateLabel: "July 2026",
      },
      {
        id: "jul-4",
        src: "/media/months/jul/Snapchat-1460370614.jpg",
        caption: "Cleaned up really nice in the middle of a hectic month. i'm staring 🍒",
        dateLabel: "July 2026",
      },
      {
        id: "jul-5",
        src: "/media/months/jul/Snapchat-2058236167.jpg",
        caption: "Red suits you, and i'm still staring at them yes..",
        dateLabel: "July 2026",
      },
    ],
  },
  {
    index: 7,
    id: "aug",
    shortLabel: "AUG",
    monthName: "August",
    coordinates: { x: 61, y: 65 },
    accentColor: "#fcd34d",
    secondaryAccent: "#eab308",
    badge: "Settling In",
    floatDuration: 5.0,
    floatDelay: 0.4,
    photos: [
      {
        id: "aug-1",
        src: "/media/months/aug/Snapchat-1121655517.jpg",
        caption: "Saturday runs.",
        dateLabel: "August 2026",
      },
      {
        id: "aug-2",
        src: "/media/months/aug/Snapchat-1906367628.jpg",
        caption: "Hair blowing everywhere and still cute.",
        dateLabel: "August 2026",
      },
      {
        id: "aug-3",
        src: "/media/months/aug/Snapchat-207954760.jpg",
        caption: "messy hair morning.",
        dateLabel: "August 2026",
      },
      {
        id: "aug-4",
        src: "/media/months/aug/Snapchat-2707900.jpg",
        caption: "🥲",
        dateLabel: "August 2026",
      },
      {
        id: "aug-5",
        src: "/media/months/aug/Snapchat-654662205.jpg",
        caption:
          "Concert timee.",
        dateLabel: "August 2026",
      },
    ],
  },
  {
    index: 8,
    id: "sep",
    shortLabel: "SEP",
    monthName: "September",
    coordinates: { x: 23, y: 72 },
    accentColor: "#5eead4",
    secondaryAccent: "#14b8a6",
    badge: "Good Energy",
    floatDuration: 4.6,
    floatDelay: 0.6,
    photos: [
      {
        id: "sep-1",
        src: "/media/months/sep/Snapchat-1908303550.jpg",
        caption: "From when i was working out.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-2",
        src: "/media/months/sep/Snapchat-460935232.jpg",
        caption: "Giving Miss Lawyer.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-3",
        src: "/media/months/sep/Snapchat-506524448.jpg",
        caption: "As you should.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-4",
        src: "/media/months/sep/Snapchat-551052860.jpg",
        caption: "Concert number twoo",
        dateLabel: "September 2026",
      },
      {
        id: "sep-5",
        src: "/media/months/sep/Snapchat-1115298281.mp4",
        caption: "Cute.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-6",
        src: "/media/months/sep/Snapchat-1453500318.mp4",
        caption: "Wedding ready.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-7",
        src: "/media/months/sep/Snapchat-1651482006.jpg",
        caption: "Post-nap selfie.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-8",
        src: "/media/months/sep/Snapchat-251200995.jpg",
        caption: "Fresh out the shower, hair all wavyy.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-9",
        src: "/media/months/sep/Snapchat-628123642.jpg",
        caption: "Mmhh, staring at them so hard.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-10",
        src: "/media/months/sep/Snapchat-996766073.jpg",
        caption: "Always trouble.",
        dateLabel: "September 2026",
      },
      {
        id: "sep-11",
        src: "/media/months/sep/Snapchat-826323414.jpg",
        caption: "Late night goodnight snap.",
        dateLabel: "September 2026",
      },
    ],
  },
  {
    index: 9,
    id: "oct",
    shortLabel: "OCT",
    monthName: "October",
    coordinates: { x: 78, y: 75 },
    accentColor: "#fb923c",
    secondaryAccent: "#ea580c",
    badge: "New Job & Weddings",
    floatDuration: 4.7,
    floatDelay: 0.15,
    photos: [
      {
        id: "oct-1",
        src: "/media/months/oct/Snapchat-2079240759.jpg",
        caption:
          "Wedding Fit.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-2",
        src: "/media/months/oct/Snapchat-227802981.jpg",
        caption: "All dressed up for the wedding. That dress looked great on you.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-3",
        src: "/media/months/oct/Snapchat-1426678708.jpg",
        caption:
          "Team Bride. Always showing up.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-4",
        src: "/media/months/oct/Snapchat-1031633669.jpg",
        caption: "All smiles at the table. Your people are lucky to have you.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-5",
        src: "/media/months/oct/Snapchat-1489626250.mp4",
        caption: "From the Onions LMAOAO.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-6",
        src: "/media/months/oct/Snapchat-700920601.jpg",
        caption: "Just Beautiful.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-7",
        src: "/media/months/oct/Snapchat-1316447172.jpg",
        caption: "",
        dateLabel: "October 2026",
      },
      {
        id: "oct-8",
        src: "/media/months/oct/Snapchat-1408306932.jpg",
        caption: "Afternoon sun hitting just right.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-9",
        src: "/media/months/oct/Snapchat-844425282.jpg",
        caption: "Quiet fall Sunday with the leaves turning bright red.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-10",
        src: "/media/months/oct/Snapchat-894241322.jpg",
        caption: "Golden trees.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-11",
        src: "/media/months/oct/Snapchat-1985316453.jpg",
        caption: "Cozy fall layers for Monday at the office.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-12",
        src: "/media/months/oct/Snapchat-1974411500.jpg",
        caption:
          "Wrapping up from a long workday.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-13",
        src: "/media/months/oct/Snapchat-1803194041.jpg",
        caption: "Full blanket, sick day.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-14",
        src: "/media/months/oct/Snapchat-548334160.jpg",
        caption: "Meow.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-15",
        src: "/media/months/oct/Snapchat-476358944.jpg",
        caption: "Can't relate, same timezone everywhere, every year LOL.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-16",
        src: "/media/months/oct/Snapchat-1176996611.jpg",
        caption: "Halloweeeen.",
        dateLabel: "October 2026",
      },
      {
        id: "oct-17",
        src: "/media/months/oct/Snapchat-2020283926.jpg",
        caption: "Wrapping up October.",
        dateLabel: "October 31, 2026",
      },
    ],
  },
  {
    index: 10,
    id: "nov",
    shortLabel: "NOV",
    monthName: "November",
    coordinates: { x: 38, y: 83 },
    accentColor: "#a5b4fc",
    secondaryAccent: "#6366f1",
    badge: "NOVEMBERRRRRRRR",
    floatDuration: 5.2,
    floatDelay: 0.55,
    photos: [
      {
        id: "nov-1",
        src: "/media/months/nov/Snapchat-1885185536.jpg",
        caption:
          "Need me some of that",
        dateLabel: "November 2026",
      },
      {
        id: "nov-2",
        src: "/media/months/nov/Snapchat-1402134076.jpg",
        caption: "😂😂",
        dateLabel: "November 2026",
      },
      {
        id: "nov-3",
        src: "/media/months/nov/Snapchat-645818847.mp4",
        caption: "Cutee.",
        dateLabel: "November 2026",
      },
      {
        id: "nov-4",
        src: "/media/months/nov/Snapchat-301558219.jpg",
        caption:
          "",
        dateLabel: "November 2026",
      },
      {
        id: "nov-5",
        src: "/media/months/nov/Snapchat-378833268.jpg",
        caption: "",
        dateLabel: "November 2026",
      },
    ],
  },
  {
    index: 11,
    id: "dec",
    shortLabel: "DEC",
    monthName: "December",
    coordinates: { x: 62, y: 84 },
    accentColor: "#fca5a5",
    secondaryAccent: "#ef4444",
    badge: "December",
    floatDuration: 4.5,
    floatDelay: 0.35,
    photos: [
      {
        id: "dec-1",
        src: "/media/months/dec/Snapchat-1335792073.jpg",
        caption: "Checking em off the list.",
        dateLabel: "December 2026",
      },
      {
        id: "dec-2",
        src: "/media/months/dec/Snapchat-2132713195.mp4",
        caption: "Yayy snow finally.",
        dateLabel: "December 2026",
      },
      {
        id: "dec-3",
        src: "/media/months/dec/Snapchat-912372823.jpg",
        caption: "Heyya :)",
        dateLabel: "December 2026",
      },
      {
        id: "dec-finale-note",
        src: "",
        type: "note",
        noteEyebrow: "December 2026",
        noteTitle: "Merry Christmas Kelly ❤️",
        caption:
          "You really took on a lot this year. Solo traveling Europe, coming home to figure life out, moving, starting a new job, and still always showing up for the people around you. Really glad April brought you into my year.",
        dateLabel: "Christmas 2026",
      },
    ],
  },
];
