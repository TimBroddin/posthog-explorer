import hedgehog from "data-base64:~assets/icon.png"
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bug,
  ChevronDown,
  Clock3,
  Database,
  FileText,
  Flag,
  FlaskConical,
  FolderClosed,
  Globe,
  LayoutDashboard,
  MessageSquareText,
  MousePointer2,
  Notebook,
  PlaySquare,
  RefreshCw,
  Search,
  Settings,
  Star,
  Terminal,
  UserRound,
  UsersRound,
  X
} from "lucide-react"

const icons = {
  star: Star,
  search: Search,
  refresh: RefreshCw,
  settings: Settings,
  project: FolderClosed,
  dashboard: LayoutDashboard,
  insight: BarChart3,
  tool: ArrowUpRight,
  clock: Clock3,
  down: ChevronDown,
  close: X,
  arrow: ArrowRight
}

export function Icon({
  name,
  size = 18
}: {
  name: keyof typeof icons
  size?: number
}) {
  const Glyph = icons[name]
  return <Glyph size={size} aria-hidden="true" />
}

const tools = {
  dashboards: LayoutDashboard,
  insights: BarChart3,
  web: Globe,
  replay: PlaySquare,
  error_tracking: Bug,
  experiments: FlaskConical,
  feature_flags: Flag,
  surveys: FileText,
  notebooks: Notebook,
  sql: Terminal,
  persons: UserRound,
  cohorts: UsersRound,
  events: Activity,
  "data-management": Database,
  annotations: MessageSquareText,
  toolbar: MousePointer2
}

export function ToolIcon({ id }: { id: string | number }) {
  const Glyph = tools[id] ?? ArrowUpRight
  return <Glyph size={16} aria-hidden="true" />
}

export function Avatar({ id, name }: { id: number; name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join("")
    .toUpperCase()
  return (
    <b aria-hidden="true" className={`avatar color${id % 5}`}>
      {initials}
    </b>
  )
}

function Pines({ trees }: { trees: number[][] }) {
  return (
    <>
      {trees.map(([x, y, height]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${height / 100})`}
          d="M-3 5v-15h-23l15-22h-10l13-23h-8L0-100l16 45H8l13 23H11l15 22H3V5Z"
        />
      ))}
    </>
  )
}

export function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="-1440 0 4320 220"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true">
      <path
        className="ridge"
        d="M-1440 90H-400L0 85V220H-1440ZM1440 71L1700 100H2880V220H1440Z"
      />
      <path
        className="near"
        d="M-1440 137H-200L0 152V220H-1440ZM1440 126L1750 170H2880V220H1440Z"
      />
      <path
        className="ground"
        d="M-1440 175H-200L0 184V220H-1440ZM1440 159L1600 183H2880V220H1440Z"
      />
      <circle className="sun" cx="946" cy="127" r="77" />
      <g className="clouds">
        <path d="M714 94q4-11 23-10c9-25 43-21 49-7q24-2 26 10 19-1 24 7Z" />
        <path d="M1190 106q5-10 18-9c4-17 33-16 37-3q17-1 22 12ZM81 70q6-10 28-11c5-18 40-20 49-3q19-1 23 7 11 0 15 7Z" />
      </g>
      <path
        className="peaks"
        d="M0 94 52 64 131 120 175 103 262 155 528 170 679 142 757 110 799 129 877 91 986 155 1130 94 1211 142 1333 73 1440 106V220H0Z"
      />
      <path
        className="ridge"
        d="M0 85Q111 114 194 147T456 175Q615 170 770 134Q865 110 955 169Q1048 112 1124 133T1299 128L1440 71V220H0Z"
      />
      <g className="grove">
        <Pines
          trees={[
            [15, 167, 90],
            [52, 173, 68],
            [85, 186, 49],
            [655, 183, 42],
            [679, 180, 51],
            [696, 173, 31],
            [746, 174, 36],
            [773, 165, 57],
            [799, 173, 40],
            [1142, 165, 48],
            [1173, 160, 52],
            [1194, 172, 40],
            [1251, 173, 58],
            [1270, 162, 72],
            [1291, 149, 44],
            [1364, 153, 82]
          ]}
        />
        <path d="M0 109Q193 172 399 183Q628 198 757 150T1026 178Q1264 147 1440 98V220H0Z" />
      </g>
      <g className="near">
        <Pines
          trees={[
            [3, 201, 156],
            [47, 200, 119],
            [97, 189, 78],
            [128, 192, 109],
            [162, 202, 64],
            [714, 210, 63],
            [748, 195, 84],
            [796, 187, 69],
            [839, 191, 107],
            [871, 188, 68],
            [1077, 196, 63],
            [1116, 188, 106],
            [1156, 201, 82],
            [1211, 207, 54],
            [1310, 187, 77],
            [1376, 167, 112],
            [1424, 191, 145]
          ]}
        />
        <path d="M0 152Q183 172 317 220H1440V126Q1267 209 1109 175T789 176Q667 204 557 220H0Z" />
      </g>
      <g className="birds" fill="none" strokeWidth="2.4" strokeLinecap="round">
        <path d="M822 64q7 0 11 6 3-6 10-6m12-21q5 0 8 4 2-4 8-4m169 26q6 0 9 5 4-5 9-5" />
      </g>
      <image href={hedgehog} x="900" y="55" width="135" height="135" />
      <path
        className="ground"
        d="M0 184Q223 205 330 220H770Q880 173 996 199T1199 197L1440 159V220H0Z"
      />
    </svg>
  )
}

export { hedgehog }
