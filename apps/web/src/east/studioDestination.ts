import {
  parsePrimaryTabAndSubView,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { StudioTierMode, StudioWorkspaceView } from '../components/studio/StudioShell';

export type Destination = Exclude<StudioWorkspaceView, 'agents'> | InspectorTabId | 'plain' | 'chung';

export type BaziLiuyaoSection = 'bat-tu' | 'gieo-que';

export interface StudioDestinationState {
  primaryTab: PrimaryTabId;
  toolSubTab: ToolSubTabId;
  section: BaziLiuyaoSection;
  inspectorTab: InspectorTabId;
  isInspectorFocused: boolean;
  studioTier: StudioTierMode;
}

export function readDestination(search: string, hash: string): Destination {
  const query = new URLSearchParams(search);
  const data = new URLSearchParams(hash.replace(/^#/, ''));
  const raw = query.get('tab') || data.get('view') || data.get('tab');
  const sub = query.get('sub') || data.get('sub');
  const realm = query.get('realm') || data.get('realm');
  const value =
    raw ||
    (data.get('step') === '2' || query.get('step') === '2'
      ? 'khao-gio'
      : realm);
  switch (value) {
    case 'plain':
    case 'chung':
    case 'la-so':
    case 'tong-quan':
    case 'hoi-chuyen-gia':
    case 'chon-ngay':
    case 'ky-mon':
    case 'gieo-que':
    case 'bat-tu':
    case 'hop-ban':
    case 'khao-gio':
      return value;
    case 'bazi-liuyao':
      return sub === 'gieo-que' || realm === 'gieo-que' ? 'gieo-que' : 'bat-tu';
    case 'bat-mach':
      return 'tong-quan';
    case 'chuyen-gia':
    case 'sau-chuong':
    case 'cung':
      return 'plain';
    default: {
      const { primaryTab, toolSubTab } = parsePrimaryTabAndSubView(search, hash);
      if (toolSubTab === 'bazi-liuyao') {
        return sub === 'gieo-que' || realm === 'gieo-que' ? 'gieo-que' : 'bat-tu';
      }
      if (
        toolSubTab === 'hoi-chuyen-gia' ||
        toolSubTab === 'chon-ngay' ||
        toolSubTab === 'ky-mon' ||
        toolSubTab === 'hop-ban' ||
        toolSubTab === 'khao-gio'
      ) {
        return toolSubTab;
      }
      if (primaryTab === 'la-so') {
        return 'la-so';
      }
      const explicitTab = query.get('tab') || data.get('tab');
      if (primaryTab === 'tong-quan' && (explicitTab === 'tong-quan' || explicitTab === 'bat-mach')) {
        return 'tong-quan';
      }
      return 'plain';
    }
  }
}

export function studioState(view: Destination): StudioDestinationState {
  const toolSubTab: ToolSubTabId =
    view === 'hoi-chuyen-gia' ||
    view === 'chon-ngay' ||
    view === 'ky-mon' ||
    view === 'hop-ban' ||
    view === 'khao-gio'
      ? view
      : 'bazi-liuyao';
  const isTool =
    view === 'hoi-chuyen-gia' ||
    view === 'chon-ngay' ||
    view === 'ky-mon' ||
    view === 'gieo-que' ||
    view === 'bat-tu' ||
    view === 'hop-ban' ||
    view === 'khao-gio';
  return {
    primaryTab: isTool ? 'cong-cu' : view === 'tong-quan' ? 'tong-quan' : 'la-so',
    toolSubTab,
    section: view === 'gieo-que' ? 'gieo-que' : 'bat-tu',
    inspectorTab: 'tong-quan',
    isInspectorFocused: false,
    studioTier: view === 'la-so' ? 'board' : 'plain',
  };
}
