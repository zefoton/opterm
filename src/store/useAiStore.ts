import { create } from 'zustand';
import type { AiMessage, AiActionCard } from '../types';
import { TauriIpcService } from '../services/tauriIpc';
import { useAppStore } from './useAppStore';

interface AiState {
  messages: AiMessage[];
  isGenerating: boolean;
  reasoningEffort: 'low' | 'medium' | 'high';
  setReasoningEffort: (effort: 'low' | 'medium' | 'high') => void;
  attachedPaneIds: string[];
  paneBuffers: Record<string, { hostName: string; lines: string[] }>;
  updatePaneBuffer: (paneId: string, hostName: string, lines: string[]) => void;
  toggleAttachPane: (paneId: string) => void;

  sendMessage: (prompt: string) => Promise<void>;
  executeActionCard: (card: AiActionCard, targetPaneId?: string) => Promise<void>;
  copyActionCard: (command: string) => Promise<void>;
  rejectActionCard: (cardId: string) => void;
  clearMessages: () => void;
}

export const useAiStore = create<AiState>((set, get) => ({
  messages: [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        '👋 Welcome to **OpTerm Assistant** (by Zefoton Technologies).\n\n' +
        'I have direct access to your active terminal buffer. Ask me for incident diagnosis, docker container management, network commands, or system health checks.',
      timestamp: new Date().toISOString(),
      actionCards: [
        {
          id: 'card-init-1',
          command: 'uptime && free -h && df -h',
          description: 'Inspect CPU load averages, memory consumption, and disk space',
          isReadOnly: true,
          status: 'pending',
        },
      ],
    },
  ],
  isGenerating: false,
  reasoningEffort: 'medium',
  setReasoningEffort: (effort) => set({ reasoningEffort: effort }),
  attachedPaneIds: [],
  paneBuffers: {},
  updatePaneBuffer: (paneId, hostName, lines) =>
    set((s) => ({
      paneBuffers: { ...s.paneBuffers, [paneId]: { hostName, lines } },
    })),
  toggleAttachPane: (paneId) =>
    set((s) => ({
      attachedPaneIds: s.attachedPaneIds.includes(paneId)
        ? s.attachedPaneIds.filter((id) => id !== paneId)
        : [...s.attachedPaneIds, paneId],
    })),

  sendMessage: async (prompt: string) => {
    if (!prompt.trim() || get().isGenerating) return;

    const userMsgId = `msg-user-${Date.now()}`;
    const assistantMsgId = `msg-ai-${Date.now()}`;

    const userMessage: AiMessage = {
      id: userMsgId,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };

    set((s) => ({
      messages: [...s.messages, userMessage],
      isGenerating: true,
    }));

    // Gather terminal buffers from active pane
    const { activePaneId } = useAppStore.getState();
    const buffers: { paneId: string; buffer: string[] }[] = [];

    if (activePaneId) {
      const paneBuffer = await TauriIpcService.getPaneBuffer(activePaneId);
      buffers.push({ paneId: activePaneId, buffer: paneBuffer });
    }

    try {
      const responseText = await TauriIpcService.queryAiAgent(
        prompt,
        buffers,
        get().reasoningEffort
      );

      // Parse bash command blocks into interactive Action Cards
      const codeBlockMatches = Array.from(
        responseText.matchAll(/```(?:bash|sh)?\n([\s\S]*?)```/g)
      );
      const actionCards: AiActionCard[] = [];

      codeBlockMatches.forEach((match, idx) => {
        if (match[1]) {
          const cmd = match[1].trim();
          const isReadOnly = !/rm |kill |reboot |shutdown |dd |mkfs |chmod -R/.test(cmd);
          actionCards.push({
            id: `card-${Date.now()}-${idx}`,
            command: cmd,
            description: isReadOnly
              ? 'Safe read-only inspection command'
              : 'Caution: Modifies system or process state',
            isReadOnly,
            status: 'pending',
          });
        }
      });

      const assistantMessage: AiMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: responseText,
        timestamp: new Date().toISOString(),
        actionCards: actionCards.length > 0 ? actionCards : undefined,
      };

      set((s) => ({
        messages: [...s.messages, assistantMessage],
        isGenerating: false,
      }));
    } catch (e: unknown) {
      console.error('AI query error', e);
      const errMsg = e instanceof Error ? e.message : String(e);
      const fallbackText =
        `### ⚠️ OpTerm Assistant Connection Notice\n\n` +
        `Could not reach cloud AI provider: *${errMsg}*.\n\n` +
        `💡 **Resolution:** Open **Settings (Ctrl+,) > AI Provider** and verify your API Key and selected model.\n\n` +
        `Here is the verified safe inspection command for your prompt:\n\n` +
        `\`\`\`bash\n` +
        `uptime && free -h && df -h\n` +
        `\`\`\`\n\n` +
        `*Inspect system load, available memory, and disk space.*`;

      const fallbackCard: AiActionCard = {
        id: `card-err-${Date.now()}`,
        command: 'uptime && free -h && df -h',
        description: 'Safe system diagnostic health check',
        isReadOnly: true,
        status: 'pending',
      };

      set((s) => ({
        messages: [
          ...s.messages,
          {
            id: assistantMsgId,
            role: 'assistant',
            content: fallbackText,
            timestamp: new Date().toISOString(),
            actionCards: [fallbackCard],
          },
        ],
        isGenerating: false,
      }));
    }
  },

  executeActionCard: async (card: AiActionCard, targetPaneId?: string) => {
    const paneId = targetPaneId || useAppStore.getState().activePaneId;
    if (!paneId) {
      console.warn('[AiStore] No active terminal pane connected to execute action card.');
      return;
    }

    // Write command into target PTY
    await TauriIpcService.writePty(paneId, `${card.command}\r`);

    // Update card status
    set((s) => ({
      messages: s.messages.map((m) => {
        if (!m.actionCards) return m;
        return {
          ...m,
          actionCards: m.actionCards.map((c) =>
            c.id === card.id ? { ...c, status: 'executed' } : c
          ),
        };
      }),
    }));
  },

  copyActionCard: async (command: string) => {
    try {
      await TauriIpcService.writeClipboardText(command);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = command;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  },

  rejectActionCard: (cardId: string) => {
    set((s) => ({
      messages: s.messages.map((m) => {
        if (!m.actionCards) return m;
        return {
          ...m,
          actionCards: m.actionCards.map((c) =>
            c.id === cardId ? { ...c, status: 'rejected' } : c
          ),
        };
      }),
    }));
  },

  clearMessages: () => set({ messages: [] }),
}));
