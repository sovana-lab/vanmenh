import { parsePrimaryTabAndSubView } from '../lib/urlState';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { StudioWorkspaceView } from '../components/studio/StudioShell';

export type Destination = Exclude<StudioWorkspaceView, 'agents'> | InspectorTabId | 'plain' | 'chung';

export function readDestination(search: string, hash: string): Destination {
  const query = new URLSearchParams(search);
  const data = new URLSearchParams(hash.replace(/^#/, ''));
  const raw = query.get('tab') || data.get('view') || data.get('tab');
  const value =
    raw ||
    (data.get('step') === '2' || query.get('step') === '2'
      ? 'khao-gio'
      : query.get('realm') || data.get('realm'));
  switch (value) {
    case 'plain':
    case 'chung':
    case 'la-so':
    case 'hop-ban':
    case 'khao-gio':
    case 'bat-tu':
      return value;
    case 'tong-quan':
    case 'bat-mach':
    case 'chuyen-gia':
    case 'sau-chuong':
    case 'cung':
    case 'hoi-chuyen-gia':
    case 'chon-ngay':
    case 'gieo-que':
      // Web v1: hidden legacy views redirect safely to Luận giải.
      return 'plain';
    default: {
      const { toolSubTab } = parsePrimaryTabAndSubView(search, hash);
      if (toolSubTab === 'bazi-liuyao') return 'bat-tu';
      if (toolSubTab === 'hop-ban' || toolSubTab === 'khao-gio') return toolSubTab;
      return 'plain';
    }
  }
}

export function studioState(view: Destination) {
  const panel =
    view === 'bat-tu'
      ? 'bazi-liuyao'
      : view === 'hop-ban' || view === 'khao-gio'
        ? view
        : null;
  return {
    primaryTab: panel ? 'cong-cu' : 'la-so',
    toolSubTab: panel ?? 'bazi-liuyao',
    inspectorTab: 'tong-quan' as InspectorTabId,
    isInspectorFocused: false,
    studioTier: view === 'la-so' ? 'board' : 'plain',
  } as const;
}
