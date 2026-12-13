import { parsePrimaryTabAndSubView } from '../lib/urlState';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { StudioWorkspaceView } from '../components/studio/StudioShell';

export type Destination = Exclude<StudioWorkspaceView, 'agents'> | InspectorTabId | 'plain' | 'chung';

export function readDestination(search: string, hash: string): Destination {
  const query = new URLSearchParams(search);
  const data = new URLSearchParams(hash.replace(/^#/, ''));
  const raw = query.get('tab') || data.get('view') || data.get('tab');
  const value = raw || (data.get('step') === '2' || query.get('step') === '2'
    ? 'khao-gio' : query.get('realm') || data.get('realm'));
  switch (value) {
    case 'tong-quan':
      return (query.get('sub') || data.get('sub')) === 'chuyen-gia' ? 'sau-chuong' : 'tong-quan';
    case 'plain': case 'chung': case 'la-so': case 'cung': case 'sau-chuong':
    case 'hoi-chuyen-gia': case 'chon-ngay': case 'hop-ban': case 'khao-gio':
    case 'bat-tu': case 'gieo-que': return value;
    case 'bat-mach': return 'tong-quan';
    case 'chuyen-gia': return 'sau-chuong';
    default: {
      const { toolSubTab } = parsePrimaryTabAndSubView(search, hash);
      return toolSubTab === 'bazi-liuyao' ? 'bat-tu' : toolSubTab ?? 'plain';
    }
  }
}

export function studioState(view: Destination) {
  const panel = view === 'bat-tu' || view === 'gieo-que' ? 'bazi-liuyao'
    : view === 'chon-ngay' || view === 'hop-ban' || view === 'khao-gio' ? view : null;
  const inspector = view === 'tong-quan' || view === 'cung' || view === 'sau-chuong' || view === 'hoi-chuyen-gia' ? view : null;
  return {
    primaryTab: panel ? 'cong-cu' : inspector ? 'tong-quan' : 'la-so',
    toolSubTab: panel ?? 'hoi-chuyen-gia',
    inspectorTab: inspector ?? 'tong-quan',
    isInspectorFocused: !!inspector,
    studioTier: view === 'la-so' ? 'board' : 'plain',
  } as const;
}
