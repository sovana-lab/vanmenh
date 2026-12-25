import type { WebExpertQaTopicId } from '../../types/viewModels';

export const OPEN_FLOATING_AI_CHAT_EVENT = 'vm:open-floating-ai-chat';

export interface OpenFloatingAiChatDetail {
  prefillQuestion?: string;
  topicId?: WebExpertQaTopicId;
  autoSend?: boolean;
  chapterTitleVi?: string;
}

let activeFloatingChatListeners = 0;
let pendingFloatingChatDetail: OpenFloatingAiChatDetail | null = null;

export function openFloatingAiChat(detail?: OpenFloatingAiChatDetail): void {
  if (typeof window === 'undefined') return;
  const payload: OpenFloatingAiChatDetail = detail ? { ...detail } : {};
  if (activeFloatingChatListeners === 0) {
    pendingFloatingChatDetail = payload;
  }
  window.dispatchEvent(
    new CustomEvent<OpenFloatingAiChatDetail>(OPEN_FLOATING_AI_CHAT_EVENT, {
      detail: payload,
    }),
  );
}

export function subscribeFloatingAiChat(
  handler: (detail: OpenFloatingAiChatDetail) => void,
): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  activeFloatingChatListeners += 1;
  const onEvent = (ev: Event) => {
    const detail = (ev as CustomEvent<OpenFloatingAiChatDetail>).detail ?? {};
    handler(detail);
  };
  window.addEventListener(OPEN_FLOATING_AI_CHAT_EVENT, onEvent);

  if (pendingFloatingChatDetail !== null) {
    const pending = pendingFloatingChatDetail;
    pendingFloatingChatDetail = null;
    handler(pending);
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    window.removeEventListener(OPEN_FLOATING_AI_CHAT_EVENT, onEvent);
    activeFloatingChatListeners = Math.max(0, activeFloatingChatListeners - 1);
  };
}

export function clearPendingFloatingAiChatDetail(): void {
  pendingFloatingChatDetail = null;
}
