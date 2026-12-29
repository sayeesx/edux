"use client";

/**
 * EduX Modern Open-Source Course SaaS Icon System.
 *
 * Replaces generic `lucide-react` and `bootstrap-icons` globally with:
 * - `@solar-icons/react` (MIT, github.com/saoudi-h/solar-icons) — BoldDuotone tactile SaaS glyphs
 * - `iconoir-react` (MIT, github.com/iconoir-icons/iconoir) — refined architectural craft strokes
 * - Bespoke botanical & scientific SVG glyphs for stomata, chloroplasts, solar corona & 3D specimens
 *
 * Complies with Modern Web Guidance (`icons` & `accessibility`):
 * - Decorative icons default to `aria-hidden="true"` and `shrink-0`.
 * - Single-color fills follow `currentColor` for crisp >= 3:1 light/dark contrast.
 */
import React from "react";
import { PlayIcon as SolarPlay } from "@solar-icons/react/bold-duotone/play";
import { PauseIcon as SolarPause } from "@solar-icons/react/bold-duotone/pause";
import { LeafIcon as SolarLeaf } from "@solar-icons/react/bold-duotone/leaf";
import { Sun2Icon as SolarSun2 } from "@solar-icons/react/bold-duotone/sun-2";
import { MagnifierIcon as SolarSearch } from "@solar-icons/react/bold-duotone/magnifier";
import { WaterdropIcon as SolarDrop } from "@solar-icons/react/bold-duotone/waterdrop";
import { PieChart2Icon as SolarPie } from "@solar-icons/react/bold-duotone/pie-chart-2";
import { PresentationGraphIcon as SolarEasel } from "@solar-icons/react/bold-duotone/presentation-graph";
import { SquareAcademicCapIcon as SolarCap } from "@solar-icons/react/bold-duotone/square-academic-cap";
import { CloseIcon as SolarClose } from "@solar-icons/react/bold-duotone/close";
import { MinimizeSquareMinimalisticIcon as SolarMinimize } from "@solar-icons/react/bold-duotone/minimize-square-minimalistic";
import { MaximizeSquareMinimalisticIcon as SolarMaximize } from "@solar-icons/react/bold-duotone/maximize-square-minimalistic";
import { CloudCrossIcon as SolarWifiOff } from "@solar-icons/react/bold-duotone/cloud-cross";
import { UsersGroupRoundedIcon as SolarUsers } from "@solar-icons/react/bold-duotone/users-group-rounded";
import { UserPlusIcon as SolarUserPlus } from "@solar-icons/react/bold-duotone/user-plus";
import { VideocameraIcon as SolarVideo } from "@solar-icons/react/bold-duotone/videocamera";
import { VolumeLoudIcon as SolarVolLoud } from "@solar-icons/react/bold-duotone/volume-loud";
import { VolumeCrossIcon as SolarVolMute } from "@solar-icons/react/bold-duotone/volume-cross";
import { SubtitlesIcon as SolarCaptions } from "@solar-icons/react/bold-duotone/subtitles";
import { Tuning2Icon as SolarSliders } from "@solar-icons/react/bold-duotone/tuning-2";
import { SidebarMinimalisticIcon as SolarPanelRight } from "@solar-icons/react/bold-duotone/sidebar-minimalistic";
import { PenNewSquareIcon as SolarPenEdit } from "@solar-icons/react/bold-duotone/pen-new-square";
import { ShieldCheckIcon as SolarShieldCheck } from "@solar-icons/react/bold-duotone/shield-check";
import { CheckCircleIcon as SolarCheckCircle } from "@solar-icons/react/bold-duotone/check-circle";
import { CloseCircleIcon as SolarXCircle } from "@solar-icons/react/bold-duotone/close-circle";
import { ClipboardCheckIcon as SolarClipboardCheck } from "@solar-icons/react/bold-duotone/clipboard-check";
import { GraphUpIcon as SolarGraphUp } from "@solar-icons/react/bold-duotone/graph-up";
import { Chart2Icon as SolarChart } from "@solar-icons/react/bold-duotone/chart-2";
import { ChatRoundLineIcon as SolarChat } from "@solar-icons/react/bold-duotone/chat-round-line";
import { ChatRoundDotsIcon as SolarChatAdd } from "@solar-icons/react/bold-duotone/chat-round-dots";
import { DocumentTextIcon as SolarDoc } from "@solar-icons/react/bold-duotone/document-text";
import { Book2Icon as SolarBook } from "@solar-icons/react/bold-duotone/book-2";
import { BoxMinimalisticIcon as SolarBox } from "@solar-icons/react/bold-duotone/box-minimalistic";
import { AtomIcon as SolarAtom } from "@solar-icons/react/bold-duotone/atom";
import { FlaskIcon as SolarFlask } from "@solar-icons/react/bold-duotone/flask";
import { FireIcon as SolarFlame } from "@solar-icons/react/bold-duotone/fire";
import { SnowflakeIcon as SolarSnow } from "@solar-icons/react/bold-duotone/snowflake";
import { WindIcon as SolarWind } from "@solar-icons/react/bold-duotone/wind";
import { RefreshIcon as SolarRefresh } from "@solar-icons/react/bold-duotone/refresh";
import { RestartIcon as SolarRestart } from "@solar-icons/react/bold-duotone/restart";
import { SkipNextIcon as SolarSkipNext } from "@solar-icons/react/bold-duotone/skip-next";
import { LightbulbIcon as SolarBulb } from "@solar-icons/react/bold-duotone/lightbulb";
import { BoltIcon as SolarBolt } from "@solar-icons/react/bold-duotone/bolt";
import { StarsMinimalisticIcon as SolarSparkles } from "@solar-icons/react/bold-duotone/stars-minimalistic";
import { StarIcon as SolarStar } from "@solar-icons/react/bold-duotone/star";
import { CupStarIcon as SolarTrophy } from "@solar-icons/react/bold-duotone/cup-star";
import { MedalRibbonStarIcon as SolarAward } from "@solar-icons/react/bold-duotone/medal-ribbon-star";
import { TargetIcon as SolarTarget } from "@solar-icons/react/bold-duotone/target";
import { EyeIcon as SolarEye } from "@solar-icons/react/bold-duotone/eye";
import { EyeClosedIcon as SolarEyeOff } from "@solar-icons/react/bold-duotone/eye-closed";
import { LayersMinimalisticIcon as SolarLayers } from "@solar-icons/react/bold-duotone/layers-minimalistic";
import { CpuIcon as SolarCpu } from "@solar-icons/react/bold-duotone/cpu";
import { HistoryIcon as SolarHistory } from "@solar-icons/react/bold-duotone/history";
import { MapPointIcon as SolarMapPin } from "@solar-icons/react/bold-duotone/map-point";
import { ClockCircleIcon as SolarClock } from "@solar-icons/react/bold-duotone/clock-circle";
import { Home2Icon as SolarHome } from "@solar-icons/react/bold-duotone/home-2";
import { Buildings2Icon as SolarBuilding } from "@solar-icons/react/bold-duotone/buildings-2";
import { CompassIcon as SolarCompass } from "@solar-icons/react/bold-duotone/compass";
import { CalculatorIcon as SolarCalc } from "@solar-icons/react/bold-duotone/calculator";
import { GlobeIcon as SolarGlobe } from "@solar-icons/react/bold-duotone/globe";
import { Login2Icon as SolarLogin } from "@solar-icons/react/bold-duotone/login-2";
import { Logout2Icon as SolarLogout } from "@solar-icons/react/bold-duotone/logout-2";
import { AddIcon as SolarPlus } from "@solar-icons/react/bold-duotone/add";
import { CopyIcon as SolarCopy } from "@solar-icons/react/bold-duotone/copy";
import { ArchiveIcon as SolarArchive } from "@solar-icons/react/bold-duotone/archive";
import { DisketteIcon as SolarSave } from "@solar-icons/react/bold-duotone/diskette";
import { UploadIcon as SolarUpload } from "@solar-icons/react/bold-duotone/upload";
import { TrashBinTrashIcon as SolarTrash } from "@solar-icons/react/bold-duotone/trash-bin-trash";
import { InfoCircleIcon as SolarInfo } from "@solar-icons/react/bold-duotone/info-circle";
import { QuestionCircleIcon as SolarHelp } from "@solar-icons/react/bold-duotone/question-circle";
import { DangerTriangleIcon as SolarAlert } from "@solar-icons/react/bold-duotone/danger-triangle";
import { HamburgerMenuIcon as SolarMenu } from "@solar-icons/react/bold-duotone/hamburger-menu";
import { TextSquareIcon as SolarType } from "@solar-icons/react/bold-duotone/text-square";
import { Rocket2Icon as SolarRocket } from "@solar-icons/react/bold-duotone/rocket-2";
import { AltArrowLeftIcon as SolarChevLeft } from "@solar-icons/react/bold-duotone/alt-arrow-left";
import { AltArrowRightIcon as SolarChevRight } from "@solar-icons/react/bold-duotone/alt-arrow-right";
import { AltArrowUpIcon as SolarChevUp } from "@solar-icons/react/bold-duotone/alt-arrow-up";
import { AltArrowDownIcon as SolarChevDown } from "@solar-icons/react/bold-duotone/alt-arrow-down";
import { ArrowLeftIcon as SolarArrowLeft } from "@solar-icons/react/bold-duotone/arrow-left";
import { ArrowRightIcon as SolarArrowRight } from "@solar-icons/react/bold-duotone/arrow-right";
import { ArrowUpIcon as SolarArrowUp } from "@solar-icons/react/bold-duotone/arrow-up";
import { ArrowDownIcon as SolarArrowDown } from "@solar-icons/react/bold-duotone/arrow-down";
import { ArrowRightUpIcon as SolarArrowUpRight } from "@solar-icons/react/bold-duotone/arrow-right-up";
import { Widget4Icon as SolarGrid } from "@solar-icons/react/bold-duotone/widget-4";
import { Microphone2Icon as SolarMic } from "@solar-icons/react/bold-duotone/microphone-2";
import { Microphone2OffIcon as SolarMicOff } from "@solar-icons/react/bold-duotone/microphone-2-off";
import { GamepadIcon as SolarGamepad } from "@solar-icons/react/bold-duotone/gamepad";
import { AddFolderIcon as SolarFolderPlus } from "@solar-icons/react/bold-duotone/add-folder";
import { ShieldIcon as SolarShield } from "@solar-icons/react/bold-duotone/shield";
import { SquareTopUpIcon as SolarExternalLink } from "@solar-icons/react/bold-duotone/square-top-up";
import { StopIcon as SolarSquare } from "@solar-icons/react/bold-duotone/stop";
import { EndCallIcon as SolarPhoneOff } from "@solar-icons/react/bold-duotone/end-call";
import { DashboardSpeed as IconoirGauge, List as IconoirList, Expand as IconoirExpand, Microscope as IconoirMicroscope, Dna as IconoirDna, Send as IconoirSend, Check as IconoirCheck, SwitchOn as IconoirPower, ZoomIn as IconoirZoomIn, Translate as IconoirTranslate, EditPencil as IconoirPenTool, Tree as IconoirTrees, Activity as IconoirActivity, CinemaOld as IconoirFilm } from "iconoir-react";

export interface EduxIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  size?: number | string;
}

function wrap(Comp: React.ComponentType<any>) {
  return function EduxIcon({ className = "h-4 w-4", size, ...rest }: EduxIconProps) {
    return (
      <Comp
        aria-hidden="true"
        size={size}
        className={`shrink-0 ${className}`}
        {...rest}
      />
    );
  };
}

// --- Minimal Tailless Half-Arrow Back Chevron (zero stem/tail) ---
export function BackChevron({ className = "h-4 w-4", ...rest }: EduxIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...rest}
    >
      <path
        d="M15 5.5L8.5 12L15 18.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// --- Solar BoldDuotone SaaS & Video Icons ---
export const Play = wrap(SolarPlay);
export const Pause = wrap(SolarPause);
export const Leaf = wrap(SolarLeaf);
export const Sun = wrap(SolarSun2);
export const Search = wrap(SolarSearch);
export const Droplets = wrap(SolarDrop);
export const PieChart = wrap(SolarPie);
export const Presentation = wrap(SolarEasel);
export const GraduationCap = wrap(SolarCap);
export const X = wrap(SolarClose);
export const Minimize2 = wrap(SolarMinimize);
export const Maximize2 = wrap(SolarMaximize);
export const WifiOff = wrap(SolarWifiOff);
export const Users = wrap(SolarUsers);
export const UserPlus = wrap(SolarUserPlus);
export const Video = wrap(SolarVideo);
export const Volume2 = wrap(SolarVolLoud);
export const VolumeX = wrap(SolarVolMute);
export const Captions = wrap(SolarCaptions);
export const SlidersHorizontal = wrap(SolarSliders);
export const PanelRight = wrap(SolarPanelRight);
export const PenSquare = wrap(SolarPenEdit);
export const ShieldCheck = wrap(SolarShieldCheck);
export const CheckCircle2 = wrap(SolarCheckCircle);
export const XCircle = wrap(SolarXCircle);
export const ClipboardCheck = wrap(SolarClipboardCheck);
export const TrendingUp = wrap(SolarGraphUp);
export const BarChart3 = wrap(SolarChart);
export const MessageSquare = wrap(SolarChat);
export const MessageSquarePlus = wrap(SolarChatAdd);
export const FileText = wrap(SolarDoc);
export const BookOpen = wrap(SolarBook);
export const Box = wrap(SolarBox);
export const Atom = wrap(SolarAtom);
export const Beaker = wrap(SolarFlask);
export const FlaskConical = wrap(SolarFlask);
export const Flame = wrap(SolarFlame);
export const Snowflake = wrap(SolarSnow);
export const Wind = wrap(SolarWind);
export const RefreshCw = wrap(SolarRefresh);
export const RotateCcw = wrap(SolarRestart);
export const SkipForward = wrap(SolarSkipNext);
export const Lightbulb = wrap(SolarBulb);
export const Zap = wrap(SolarBolt);
export const Sparkles = wrap(SolarSparkles);
export const Star = wrap(SolarStar);
export const Trophy = wrap(SolarTrophy);
export const Award = wrap(SolarAward);
export const Target = wrap(SolarTarget);
export const Eye = wrap(SolarEye);
export const EyeOff = wrap(SolarEyeOff);
export const Layers = wrap(SolarLayers);
export const Cpu = wrap(SolarCpu);
export const History = wrap(SolarHistory);
export const MapPin = wrap(SolarMapPin);
export const Clock = wrap(SolarClock);
export const Home = wrap(SolarHome);
export const School = wrap(SolarBuilding);
export const Building = wrap(SolarBuilding);
export const Compass = wrap(SolarCompass);
export const Calculator = wrap(SolarCalc);
export const Globe = wrap(SolarGlobe);
export const LogIn = wrap(SolarLogin);
export const LogOut = wrap(SolarLogout);
export const Plus = wrap(SolarPlus);
export const Copy = wrap(SolarCopy);
export const Archive = wrap(SolarArchive);
export const Save = wrap(SolarSave);
export const Upload = wrap(SolarUpload);
export const Trash2 = wrap(SolarTrash);
export const Info = wrap(SolarInfo);
export const HelpCircle = wrap(SolarHelp);
export const AlertTriangle = wrap(SolarAlert);
export const Menu = wrap(SolarMenu);
export const Type = wrap(SolarType);
export const Rocket = wrap(SolarRocket);
export const ChevronLeft = wrap(SolarChevLeft);
export const ChevronRight = wrap(SolarChevRight);
export const ChevronUp = wrap(SolarChevUp);
export const ChevronDown = wrap(SolarChevDown);
export const ArrowLeft = BackChevron;
export const ArrowRight = wrap(SolarArrowRight);
export const ArrowUp = wrap(SolarArrowUp);
export const ArrowDown = wrap(SolarArrowDown);
export const ArrowUpRight = wrap(SolarArrowUpRight);
export const LayoutGrid = wrap(SolarGrid);
export const Mic = wrap(SolarMic);
export const MicOff = wrap(SolarMicOff);
export const Gamepad2 = wrap(SolarGamepad);
export const FolderPlus = wrap(SolarFolderPlus);
export const Shield = wrap(SolarShield);
export const ExternalLink = wrap(SolarExternalLink);
export const Square = wrap(SolarSquare);
export const PhoneOff = wrap(SolarPhoneOff);

// --- Iconoir Precision Craft Icons ---
export const Gauge = wrap(IconoirGauge);
export const ListOrdered = wrap(IconoirList);
export const Expand = wrap(IconoirExpand);
export const Microscope = wrap(IconoirMicroscope);
export const Dna = wrap(IconoirDna);
export const Send = wrap(IconoirSend);
export const Check = wrap(IconoirCheck);
export const Power = wrap(IconoirPower);
export const ZoomIn = wrap(IconoirZoomIn);
export const Languages = wrap(IconoirTranslate);
export const PenTool = wrap(IconoirPenTool);
export const Trees = wrap(IconoirTrees);
export const Activity = wrap(IconoirActivity);
export const Film = wrap(IconoirFilm);

// --- Bespoke Botanical & Scientific Duotone SVG Glyphs ---
export function StomataIcon({ className = "h-4 w-4", ...rest }: EduxIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`} {...rest}>
      <path d="M12 3C7.2 3 4 7.1 4 12s3.2 9 8 9c-.7-2.8-1.4-5.7-1.4-9S11.3 5.8 12 3Z" fill="currentColor" opacity="0.32" />
      <path d="M12 3c4.8 0 8 4.1 8 9s-3.2 9-8 9c.7-2.8 1.4-5.7 1.4-9S12.7 5.8 12 3Z" fill="currentColor" opacity="0.72" />
      <ellipse cx="12" cy="12" rx="1.6" ry="5.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function ChloroplastIcon({ className = "h-4 w-4", ...rest }: EduxIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`} {...rest}>
      <ellipse cx="12" cy="12" rx="9.5" ry="6" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.5 10.5h3M7.5 12.5h3M13.5 9.5h3M13.5 11.5h3M13.5 13.5h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SolarCoronaIcon({ className = "h-4 w-4", ...rest }: EduxIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`} {...rest}>
      <circle cx="12" cy="12" r="5" fill="currentColor" opacity="0.9" />
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 2.5" opacity="0.55" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Legacy glyph-key mapper so data-driven menus, cards, and sections seamlessly render
 * modern Solar/Iconoir/Botanical glyphs instead of `bootstrap-icons` font classes.
 */
const GLYPH_MAP: Record<string, React.ComponentType<EduxIconProps>> = {
  "bi-grid-1x2-fill": LayoutGrid,
  "bi-flower1": ChloroplastIcon,
  "bi-chat-left-text": MessageSquare,
  "bi-sliders": SlidersHorizontal,
  "bi-sliders2": SlidersHorizontal,
  "bi-easel2": Presentation,
  "bi-easel2-fill": Presentation,
  "bi-shield-check": ShieldCheck,
  "bi-arrow-up-right": ArrowUpRight,
  "bi-arrow-right": ArrowRight,
  "bi-arrow-down-circle-fill": ArrowDown,
  "bi-search": Search,
  "bi-play-fill": Play,
  "bi-play-circle-fill": Play,
  "bi-eye": Eye,
  "bi-box-arrow-right": LogOut,
  "bi-box-arrow-in-right": LogIn,
  "bi-x-lg": X,
  "bi-list": Menu,
  "bi-pie-chart": PieChart,
  "bi-pie-chart-fill": PieChart,
  "bi-box": Box,
  "bi-box-fill": Box,
  "bi-123": Calculator,
  "bi-calculator-fill": Calculator,
  "bi-droplet": Droplets,
  "bi-droplet-fill": Droplets,
  "bi-book": BookOpen,
  "bi-book-fill": BookOpen,
  "bi-book-half": BookOpen,
  "bi-journal-bookmark-fill": BookOpen,
  "bi-stars": Sparkles,
  "bi-star-fill": Star,
  "bi-trophy-fill": Trophy,
  "bi-award-fill": Award,
  "bi-bullseye": Target,
  "bi-lightbulb-fill": Lightbulb,
  "bi-lightning-charge-fill": Zap,
  "bi-check-circle": CheckCircle2,
  "bi-check-circle-fill": CheckCircle2,
  "bi-exclamation-triangle-fill": AlertTriangle,
  "bi-question-circle": HelpCircle,
  "bi-question-circle-fill": HelpCircle,
  "bi-house-door": Home,
  "bi-house-door-fill": Home,
  "bi-house-heart-fill": Home,
  "bi-building-fill": Building,
  "bi-tree-fill": Trees,
  "bi-globe-americas": Globe,
  "bi-compass-fill": Compass,
  "bi-mic-fill": Mic,
  "bi-mic-mute-fill": MicOff,
  "bi-badge-cc-fill": Captions,
  "bi-translate": Languages,
  "bi-robot": Cpu,
  "bi-layers-fill": Layers,
  "bi-person-video3": Video,
  "bi-person-plus-fill": UserPlus,
  "bi-people": Users,
  "bi-people-fill": Users,
  "bi-pencil": PenSquare,
  "bi-pencil-square": PenSquare,
  "bi-camera-video": Video,
  "bi-film": Film,
  "bi-copy": Copy,
  "bi-archive": Archive,
  "bi-trash3-fill": Trash2,
  "bi-graph-up-arrow": TrendingUp,
  "bi-bar-chart-line": BarChart3,
  "bi-activity": Activity,
  "bi-clock": Clock,
  "bi-clock-history": History,
  "bi-file-earmark-text": FileText,
  "bi-folder-plus": Plus,
  "bi-plus-lg": Plus,
  "bi-mortarboard-fill": GraduationCap,
  "bi-backpack2-fill": BookOpen,
  "bi-rocket-takeoff-fill": Rocket,
  "bi-hand-index-thumb-fill": Target,
  "bi-hand-thumbs-up-fill": CheckCircle2,
  "bi-zoom-in": ZoomIn,
  "bi-shuffle": RefreshCw,
  "bi-circle": StomataIcon,
};

export function Glyph({
  name,
  className = "h-4 w-4",
  style,
}: {
  name?: string | null;
  className?: string;
  style?: React.CSSProperties;
}) {
  const tokens = (name || "").trim().split(/\s+/);
  const clean = tokens.find((tok) => tok.startsWith("bi-")) || tokens.find((tok) => tok !== "bi") || "";
  const Comp = GLYPH_MAP[clean] ?? SolarSparkles;
  return <Comp className={className} style={style} aria-hidden="true" />;
}
