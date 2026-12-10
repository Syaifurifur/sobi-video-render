export type ThemeId =
  | 'cobalt-pro'
  | 'emerald-growth'
  | 'sunset-creator'
  | 'violet-ai'
  | 'editorial-paper';

export type BackdropId =
  | 'midnight-navy'
  | 'warm-campus'
  | 'ice-arch'
  | 'cobalt-studio'
  | 'dark-grid'
  | 'soft-mesh';

export type SceneArchetype =
  | 'RecruiterInbox'
  | 'WindingRoadmap'
  | 'FlipDeck3D'
  | 'SkillRadarChart'
  | 'BeforeAfterWipe'
  | 'BentoGrid'
  | 'SobiStageOutro'
  | 'StatCounterHero'
  | 'ChatMythBuster'
  | 'TerminalCommand'
  | 'PodiumRanking'
  | 'ChecklistTicket';

export type CaptionEmphasis = 'plain' | 'figma-box' | 'serif-italic';

export interface CaptionWord {
  text: string;
  startFrame: number;
  endFrame: number;
  emphasis: CaptionEmphasis;
}

export interface StoryboardScene {
  id: string;
  archetype: SceneArchetype;
  backdrop: BackdropId;
  captionText: string;
  ttsText: string;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
  captionWords: CaptionWord[];
  data: Record<string, unknown>;
}

export interface RenderProps extends Record<string, unknown> {
  meta: {
    title: string;
    brand: string;
    campusName?: string;
    campusCity?: string;
    theme?: ThemeId;
    fps: number;
    width: number;
    height: number;
    totalFrames: number;
  };
  audioUrl?: string;
  showMascot: boolean;
  amplitudes: number[];
  scenes: StoryboardScene[];
}

export const DEFAULT_PROPS: RenderProps = {
  meta: {
    title: 'Kuliahbsiaja Demo',
    brand: 'Kuliahbsiaja',
    campusName: 'UBSI Kampus Margonda',
    theme: 'cobalt-pro',
    fps: 30,
    width: 1080,
    height: 1920,
    totalFrames: 120,
  },
  showMascot: true,
  amplitudes: new Array(120).fill(0.35),
  scenes: [
    {
      id: 'preview-1',
      archetype: 'RecruiterInbox',
      backdrop: 'midnight-navy',
      captionText: 'Contoh pratinjau dynamic worker dengan Sobi.',
      ttsText: 'Contoh pratinjau dynamic worker dengan Sobi.',
      startFrame: 0,
      endFrame: 120,
      durationFrames: 120,
      captionWords: [
        { text: 'Contoh', startFrame: 0, endFrame: 20, emphasis: 'plain' },
        { text: 'pratinjau', startFrame: 20, endFrame: 42, emphasis: 'serif-italic' },
        { text: 'dynamic', startFrame: 42, endFrame: 65, emphasis: 'figma-box' },
        { text: 'worker', startFrame: 65, endFrame: 90, emphasis: 'figma-box' },
        { text: 'dengan', startFrame: 90, endFrame: 105, emphasis: 'plain' },
        { text: 'Sobi.', startFrame: 105, endFrame: 120, emphasis: 'serif-italic' },
      ],
      data: {
        headerText: 'Inbox Karier · 2 pesan baru',
        notifications: [
          {
            sender: 'HRD Tech Corp',
            time: 'baru saja',
            message: '"Maaf, skill praktik belum sesuai kebutuhan tim kami."',
            icon: 'mail',
            tone: 'red',
          },
          {
            sender: 'Hiring Manager',
            time: '3m lalu',
            message: '"Portofolio proyek nyata masih kosong."',
            icon: 'briefcase',
            tone: 'amber',
          },
        ],
        stampText: '4 TAHUN ≠ OTOMATIS SIAP KERJA',
      },
    },
  ],
};
